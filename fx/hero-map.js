// Particle map hero — practice build.
// A dot-matrix map (light theme) whose pins switch from ink-grey ("unlisted") to glowing red ("listed"),
// with a light ripple spreading into nearby dots, a scanning sweep, and pointer parallax.
//
// Design decisions worth studying:
//  - ALL animation happens in shaders, driven by one uniform (uTime). JS never touches the
//    per-dot buffers after setup, so the CPU cost per frame is ~constant no matter how many dots.
//  - Two draw calls total (dots + pins). A naive version with one Mesh per dot would be thousands.
//  - The render loop only runs while the hero is on screen AND the tab is visible.
//  - prefers-reduced-motion renders a single static "everything listed" frame.
import { US_OUTLINE, TOWNS } from "./us-shape.js";

const COLORS = {
  grey: [0.23, 0.24, 0.26],             // ink-grey dots ("unlisted") on cream
  red: [200 / 255, 16 / 255, 46 / 255], // brand #C8102E ("listed")
  gold: [1.0, 0.42, 0.36],              // warm coral highlight in the centre of a lit pin
};

// ---------- helpers ----------
function mulberry32(seed) { // tiny seeded RNG → same layout on every load
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPolygon([x, y], poly) { // classic even-odd ray casting
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Cheap "pseudo-conic" projection: squeeze longitude by cos(latitude) so the
// northern border curves a little like a real map, instead of a flat plate carrée.
const LON0 = -96, LAT0 = 38, SCALE = 0.19;
function project(lon, lat) {
  return [(lon - LON0) * Math.cos((lat * Math.PI) / 180) * SCALE, (lat - LAT0) * SCALE];
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}

// ---------- shaders ----------
const dotVert = /* glsl */ `
  uniform float uTime, uPR, uSize, uMotion;
  attribute float aSeed, aNearLit, aNearAmt;
  varying float vLit, vSweep, vAlpha;
  void main() {
    vec3 p = position;
    // slow breathing wave across the map
    p.z += sin(uTime * 0.7 + p.x * 0.9 + aSeed * 6.2831) * 0.04 * uMotion;
    // this dot warms up shortly after its nearest pin lights (ripple delay is baked into aNearLit)
    vLit = smoothstep(aNearLit, aNearLit + 0.9, uTime) * aNearAmt;
    // scanning sweep moving left → right
    float sx = mod(uTime * 0.85, 18.0) - 9.0;
    vSweep = exp(-pow((p.x - sx) * 1.3, 2.0)) * uMotion;
    p.z += vSweep * 0.08;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (1.0 + vLit * 0.9 + vSweep * 0.5) * (9.0 / -mv.z);
    vAlpha = 0.45 + 0.55 * aSeed;
  }
`;
const dotFrag = /* glsl */ `
  uniform vec3 uGrey, uRed;
  varying float vLit, vSweep, vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.18, d);          // soft round dot, no texture needed
    // Light theme → NORMAL alpha blending: dots are ink on paper, lit dots are red ink.
    // (Additive blending only brightens, so it would vanish on a cream background.)
    vec3 col = mix(uGrey, uRed, max(vLit, vSweep * 0.55));
    float alpha = a * (0.30 + 0.30 * vAlpha + vLit * 0.5 + vSweep * 0.3);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;
const pinVert = /* glsl */ `
  uniform float uTime, uPR, uPinSize;
  attribute float aLitAt, aSeed;
  varying float vT, vSeed;
  void main() {
    vT = uTime - aLitAt; vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPinSize * uPR * (9.0 / -mv.z);
  }
`;
const pinFrag = /* glsl */ `
  uniform vec3 uGrey, uRed, uGold;
  uniform float uMotion;
  varying float vT, vSeed;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;           // 0 centre → 1 edge
    float lit = step(0.0, vT);
    float pop = lit * (1.0 - smoothstep(0.0, 0.5, vT));    // flash at the moment of lighting
    float coreR = mix(0.09, 0.14, lit) + pop * 0.10;
    float core = smoothstep(coreR, coreR * 0.45, d);
    float halo = exp(-d * d * 10.0) * lit * (0.5 + pop * 1.5);
    float rt = clamp(vT / 1.6, 0.0, 1.0);                  // one-shot shockwave ring
    float ring = lit * smoothstep(0.05, 0.0, abs(d - rt * 0.95)) * (1.0 - rt) * 1.2;
    float pt = fract((vT + vSeed * 5.0) / 5.0);            // gentle repeating pulse afterwards
    float pulse = uMotion * step(1.6, vT) * smoothstep(0.045, 0.0, abs(d - pt * 0.7)) * (1.0 - pt) * 0.5;
    vec3 coreCol = mix(uGrey, mix(uRed, uGold, smoothstep(0.08, 0.0, d) * pop), lit);
    // composite core over glow by hand, then output straight (non-premultiplied) alpha
    float aCore = core * mix(0.55, 1.0, lit);
    float aGlow = clamp(halo * 0.32 + ring * 0.85 + pulse * 0.8, 0.0, 1.0);
    float a = aCore + aGlow * (1.0 - aCore);
    vec3 col = (coreCol * aCore + uRed * aGlow * (1.0 - aCore)) / max(a, 1e-4);
    gl_FragColor = vec4(col, a);
  }
`;

// ---------- main ----------
/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ heroEl: HTMLElement, onReady?: () => void,
 *           band?: { top: Element, bottom: Element } }} opts
 *   band (phones): the map is centred in the gap between band.top's bottom edge and
 *   band.bottom's top edge, so it is never hidden behind stacked content.
 */
export async function initHeroMap(canvas, { heroEl, onReady, band } = {}) {
  const THREE = await import("three"); // resolved by the import map in index.html
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 820px)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const rand = mulberry32(1776);

  // --- build dot positions (fill the outline with a jittered grid) ---
  const step = small ? 0.78 : 0.52; // degrees between dots → ~1.4k dots on phones, ~3.2k on desktop
  const lonLat = [];
  for (let lat = 24.6; lat < 49.4; lat += step) {
    for (let lon = -125; lon < -66.5; lon += step / Math.cos((lat * Math.PI) / 180) * 0.8) {
      const p = [lon + (rand() - 0.5) * step * 0.35, lat + (rand() - 0.5) * step * 0.35];
      if (pointInPolygon(p, US_OUTLINE)) lonLat.push(p);
    }
  }

  // --- pins: shuffled lighting order, staggered timing ---
  const order = TOWNS.map((_, i) => i).sort(() => rand() - 0.5);
  const pinXY = TOWNS.map(([lon, lat]) => project(lon, lat));
  const pinLitAt = new Float32Array(TOWNS.length);
  order.forEach((townIdx, k) => { pinLitAt[townIdx] = 1.4 + k * 0.42 + rand() * 0.2; });

  const n = lonLat.length;
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  const nearLit = new Float32Array(n), nearAmt = new Float32Array(n);
  const R = 0.62; // ripple radius in scene units
  for (let i = 0; i < n; i++) {
    const [x, y] = project(lonLat[i][0], lonLat[i][1]);
    pos.set([x, y, (rand() - 0.5) * 0.03], i * 3);
    seed[i] = rand();
    // nearest pin within R → when (and how strongly) this dot warms up
    let best = Infinity, bestPin = -1;
    for (let p = 0; p < pinXY.length; p++) {
      const dx = x - pinXY[p][0], dy = y - pinXY[p][1], d = Math.hypot(dx, dy);
      if (d < best) { best = d; bestPin = p; }
    }
    if (best < R) {
      nearLit[i] = pinLitAt[bestPin] + 0.15 + best * 1.1; // farther dots light later → ripple
      nearAmt[i] = Math.pow(1 - best / R, 1.6);
    } else {
      nearLit[i] = 1e6; nearAmt[i] = 0;
    }
  }

  // --- three.js scene ---
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "default" });
  let pr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(pr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const group = new THREE.Group();
  scene.add(group);
  const baseTilt = -0.42; // lay the map back like a table top

  const shared = {
    uTime: { value: reduced ? 1000 : 0 },
    uPR: { value: pr },
    uMotion: { value: reduced ? 0 : 1 },
    uGrey: { value: new THREE.Color(...COLORS.grey) },
    uRed: { value: new THREE.Color(...COLORS.red) },
    uGold: { value: new THREE.Color(...COLORS.gold) },
  };

  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  dotGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  dotGeo.setAttribute("aNearLit", new THREE.BufferAttribute(nearLit, 1));
  dotGeo.setAttribute("aNearAmt", new THREE.BufferAttribute(nearAmt, 1));
  const dotMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSize: { value: small ? 4.2 : 3.6 } },
    vertexShader: dotVert, fragmentShader: dotFrag,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  });
  group.add(new THREE.Points(dotGeo, dotMat));

  const pinPos = new Float32Array(TOWNS.length * 3), pinSeed = new Float32Array(TOWNS.length);
  pinXY.forEach(([x, y], i) => { pinPos.set([x, y, 0.03], i * 3); pinSeed[i] = rand(); });
  const pinGeo = new THREE.BufferGeometry();
  pinGeo.setAttribute("position", new THREE.BufferAttribute(pinPos, 3));
  pinGeo.setAttribute("aLitAt", new THREE.BufferAttribute(pinLitAt, 1));
  pinGeo.setAttribute("aSeed", new THREE.BufferAttribute(pinSeed, 1));
  const pinMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uPinSize: { value: small ? 64 : 58 } },
    vertexShader: pinVert, fragmentShader: pinFrag,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  });
  group.add(new THREE.Points(pinGeo, pinMat));

  // --- layout: map sits right of the copy on wide screens, centred & smaller behind it on phones ---
  const MAP_W = 11.2; // approx projected width of the outline
  let layoutX = 0, layoutY = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const visH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
    const visW = visH * camera.aspect;
    if (camera.aspect > 1.15) {
      const s = Math.min(1.25, (visW * 1.0) / MAP_W); // big: the map IS the background
      group.scale.setScalar(s);
      layoutX = visW * 0.06; layoutY = 0.05;
    } else {
      // Phones: find the empty band between two elements and centre the map in it.
      const unitsPerPx = visH / h;
      let centerPx = h * 0.66, bandPx = h * 0.3;
      if (band && band.top && band.bottom) {
        const c = canvas.getBoundingClientRect();
        const top = band.top.getBoundingClientRect().bottom - c.top;
        const bottom = band.bottom.getBoundingClientRect().top - c.top;
        if (bottom - top > 80) { centerPx = (top + bottom) / 2; bandPx = bottom - top; }
      }
      // fit width, but also fit the band's height (the tilted map is ~0.45× as tall as wide)
      const s = Math.min(1, (visW * 1.08) / MAP_W, (bandPx * unitsPerPx * 1.5) / (MAP_W * 0.45));
      group.scale.setScalar(s);
      layoutX = 0; layoutY = (0.5 - centerPx / h) * visH;
    }
    group.position.set(layoutX, layoutY, 0);
    // gl_PointSize is in pixels and ignores group.scale → shrink sprites with the map by hand
    const k = Math.min(1.15, Math.max(0.55, group.scale.x / 0.85));
    dotMat.uniforms.uSize.value = (small ? 4.2 : 3.6) * Math.sqrt(k);
    pinMat.uniforms.uPinSize.value = (small ? 64 : 58) * k;
    if (reduced) render(0);
  }

  // --- input: pointer parallax (desktop), slow auto-drift (touch) ---
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  function onPointer(e) {
    target.x = e.clientX / window.innerWidth - 0.5;
    target.y = e.clientY / window.innerHeight - 0.5;
  }
  if (!reduced && !coarse) window.addEventListener("pointermove", onPointer, { passive: true });

  let scrollP = 0;
  function onScroll() {
    const h = heroEl ? heroEl.offsetHeight : window.innerHeight;
    scrollP = Math.min(1, Math.max(0, window.scrollY / h));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // --- loop with visibility gating + adaptive quality ---
  let running = false, raf = 0, last = 0, clock = 0;
  let frames = 0, slowAccum = 0, downgraded = false;

  function render(dt) {
    if (coarse && !reduced) { target.x = Math.sin(clock * 0.25) * 0.35; target.y = Math.cos(clock * 0.18) * 0.2; }
    const k = 1 - Math.exp(-dt * 3.5); // frame-rate-independent easing
    cur.x += (target.x - cur.x) * k;
    cur.y += (target.y - cur.y) * k;
    group.rotation.y = cur.x * 0.32;
    group.rotation.x = baseTilt + cur.y * 0.14 + scrollP * 0.35;
    group.position.y = layoutY + scrollP * 0.6 * group.scale.x;
    renderer.render(scene, camera);
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    clock += dt;
    shared.uTime.value = clock;
    render(dt);

    // after warm-up, if the average frame is slower than ~40fps, drop resolution once
    frames++;
    if (frames > 30 && frames <= 150) slowAccum += dt;
    if (frames === 150 && !downgraded && slowAccum / 120 > 1 / 40) {
      downgraded = true;
      pr = 1; renderer.setPixelRatio(pr); shared.uPR.value = pr; resize();
    }
  }
  function start() { if (!running && !reduced) { running = true; last = 0; raf = requestAnimationFrame(tick); } }
  function stop() { running = false; cancelAnimationFrame(raf); }

  let onScreen = true;
  const io = new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; onScreen && !document.hidden ? start() : stop(); });
  io.observe(heroEl || canvas);
  const onVis = () => (document.hidden || !onScreen ? stop() : start());
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  resize();
  render(0);
  start();
  onReady && onReady();

  return {
    destroy() {
      stop(); io.disconnect(); ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      dotGeo.dispose(); pinGeo.dispose(); dotMat.dispose(); pinMat.dispose(); renderer.dispose();
    },
  };
}
