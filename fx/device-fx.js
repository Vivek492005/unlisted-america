/* PRACTICE DEMO — "unlisted → listed" device mock for the How it works section.
   A CSS-3D phone (no WebGL, no library) sits beside the three steps. As you scroll
   the steps, the phone turns toward you and its screen moves through three states:
     0  a local search where your business has no website   (step 01)
     1  your free preview being drawn                       (step 02)
     2  the finished, listed homepage                       (step 03)
   Everything on the screen is a CONCEPT drawing, badged as such.
   Additive: the device is injected and aria-hidden; the steps' markup and text are
   untouched. Without JS the section looks exactly like today. */
(function () {
  "use strict";
  var section = document.getElementById("how");
  var steps = section && section.querySelector(".steps");
  if (!section || !steps) return;
  var articles = [].slice.call(steps.querySelectorAll("article"));
  if (articles.length < 3) return;

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wideMQ = matchMedia("(min-width: 821px)");

  // ---------- build the phone ----------
  var stage = document.createElement("div");
  stage.className = "device-stage";
  stage.setAttribute("aria-hidden", "true");
  stage.innerHTML =
    '<div class="device" data-state="0">' +
      '<div class="device-edge"></div>' +
      '<div class="device-body"><div class="device-notch"></div><div class="device-screen">' +
        '<span class="dev-badge">CONCEPT</span>' +
        '<div class="scr scr-0">' +
          '<div class="s-search">bakery near me</div>' +
          '<div class="s-map"><i></i><i></i><i></i><i class="you"></i></div>' +
          '<div class="s-res"><b>Placeholder Bakery A</b><span>★ 4.6 · Website · Directions</span></div>' +
          '<div class="s-res"><b>Placeholder Café B</b><span>★ 4.4 · Website · Menu</span></div>' +
          '<div class="s-res you"><b>Your business</b><span><em>No website</em> · hours unknown</span></div>' +
        "</div>" +
        '<div class="scr scr-1">' +
          '<div class="w-block w-hero"></div><span class="w-label">Your free preview</span>' +
          '<div class="w-block w-line"></div><div class="w-block w-line short"></div>' +
          '<div class="w-row"><div class="w-block"></div><div class="w-block"></div><div class="w-block"></div></div>' +
        "</div>" +
        '<div class="scr scr-2">' +
          '<div class="l-hero"><b>Your Business</b><span>Fresh every morning · Open now</span></div>' +
          '<span class="l-pin">NOW LISTED</span>' +
          '<div class="l-cta"><i>Call</i><i>Order</i><i>Map</i></div>' +
          '<div class="l-tiles"><i></i><i></i><i></i><i></i></div>' +
        "</div>" +
      "</div></div>" +
    "</div>" +
    '<p class="device-caption"><span class="on">Unlisted</span><span>Preview</span><span>Listed</span></p>';

  // Put the steps and the phone side by side without touching the steps' own markup.
  var grid = document.createElement("div");
  grid.className = "device-grid";
  steps.parentNode.insertBefore(grid, steps);
  grid.appendChild(steps);
  grid.appendChild(stage);
  section.classList.add("has-device");

  var device = stage.querySelector(".device");
  var chips = [].slice.call(stage.querySelectorAll(".device-caption span"));
  var state = -1;
  function setState(i) {
    if (i === state) return;
    state = i;
    device.setAttribute("data-state", String(i));
    chips.forEach(function (c, k) { c.classList.toggle("on", k === i); });
    articles.forEach(function (a, k) { a.classList.toggle("dev-active", k === i); });
  }
  setState(0);

  // ---------- desktop: scroll drives turn + screen ----------
  var cur = { ry: -24, rx: 6 }, target = { ry: -24, rx: 6 }, raf = 0, visible = false;
  function progress() {
    // 0 when the phone starts sticking, 1 when it is about to scroll away:
    // the turn uses exactly the stretch where the phone stays on screen.
    var g = grid.getBoundingClientRect();
    var stickTop = parseFloat(getComputedStyle(stage).top) || 0;
    var span = Math.max(1, g.height - stage.offsetHeight);
    return Math.min(1, Math.max(0, (stickTop - g.top) / span));
  }
  function readingStep() {
    // the step whose middle is nearest the middle of the screen is the one being read
    var mid = innerHeight / 2, best = 0, bestD = Infinity;
    articles.forEach(function (a, k) {
      var r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = k; }
    });
    return Math.min(2, best);
  }
  function frame() {
    raf = 0;
    var p = progress();
    setState(readingStep());
    if (reduced) return;                               // no turning, just the states
    // turn from -24° to +14°, flattening out in the middle where the preview is drawn
    target.ry = -24 + 38 * p;
    target.rx = 6 - 5 * p;
    // ease toward the target (a spring-like lerp) so it feels physical, not glued
    cur.ry += (target.ry - cur.ry) * 0.12;
    cur.rx += (target.rx - cur.rx) * 0.12;
    device.style.setProperty("--dry", cur.ry.toFixed(2) + "deg");
    device.style.setProperty("--drx", cur.rx.toFixed(2) + "deg");
    device.style.setProperty("--dry-n", (cur.ry / 24).toFixed(3));   // moves the glass glare
    if (Math.abs(target.ry - cur.ry) > 0.05) raf = requestAnimationFrame(frame);
  }
  function onScroll() { if (visible && wideMQ.matches && !raf) raf = requestAnimationFrame(frame); }

  // ---------- phones: the three states play on a loop while in view ----------
  var loop = 0;
  function startLoop() {
    if (loop || reduced) return;
    loop = setInterval(function () { setState((state + 1) % 3); }, 2400);
  }
  function stopLoop() { clearInterval(loop); loop = 0; }

  var io = new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (wideMQ.matches) { stopLoop(); onScroll(); }
    else if (visible) startLoop(); else stopLoop();
  }, { rootMargin: "100px 0px" });
  io.observe(section);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll, { passive: true });

  function applyMode() {
    if (wideMQ.matches) {
      stopLoop();
      onScroll();
    } else {
      // a gentle fixed angle on phones; reduced motion shows the finished site
      device.style.setProperty("--dry", "-14deg");
      device.style.setProperty("--drx", "4deg");
      if (reduced) setState(2); else if (visible) startLoop();
    }
    if (reduced) {                       // reduced motion: face-on, never turning
      device.style.setProperty("--dry", "0deg");
      device.style.setProperty("--drx", "0deg");
    }
  }
  wideMQ.addEventListener ? wideMQ.addEventListener("change", applyMode) : wideMQ.addListener(applyMode);
  applyMode();
})();
