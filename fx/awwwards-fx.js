/* Awwwards signature-animation layer — original code recreating the
   techniques/feel of six nominees, adapted to Unlisted America:
     DISC™ 3D CD Archive ....... elastic overscroll wordmark, card wave
     Agence Norry .............. giant outlined brand text, scroll fill
     Crusoe Tokenomics ......... rising orbs, pulsing map hotspots
     Shah Studios .............. gooey accent word, dynamic magnetic grid
     Media Gremlin ............. living headline letters, case-study stack
     Frantz Lamothe ............ curved-wall ring, drag to rotate
   Enhancement only: if this file fails, the site works exactly as before.
   Rollback: remove the awwwards.css <link> and this script tag. */
(function () {
  "use strict";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var modules = [];
  window.__awwwardsFx = { modules: modules };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function onVisible(el, cb) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); },
      { rootMargin: "80px 0px" }).observe(el);
  }


  /* ==================================================================
     0. Animated logo-artwork intro (skyline, plane, split-flap board).
     Runs only on the home page, only when the head script set html.pl
     (first visit this session + motion allowed). Tiles flip through
     characters and settle on UNLISTED / AMERICA, then the board
     curtains up into the hero. Click/tap/key skips. Safety timeout
     force-hides by 4.4s; if this file fails, CSS reveals the page.
     ================================================================== */
  (function splitFlapIntro() {
    var root = document.documentElement;
    if (!root.classList.contains("pl") || reduced) return;
    if (!document.querySelector(".hero")) { root.classList.remove("pl"); return; }
    modules.push("split-flap-intro");
    /* Animated version of the logo artwork: skyline rises, plane flies
       in with its contrail, split-flap board flips to UNLISTED /
       AMERICA★, tagline lands, curtain lifts into the hero. */
    var WORDS = ["UNLISTED", "AMERICA★"];
    var CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ★·";
    var overlay = document.createElement("div");
    overlay.className = "sf-intro";
    overlay.setAttribute("role", "presentation");
    overlay.setAttribute("aria-hidden", "true");
    var rows = WORDS.map(function (w, r) {
      return '<div class="sf-row sf-row-' + (r + 1) + '">' + w.split("").map(function () {
        return '<span class="sf-tile"><b>·</b></span>';
      }).join("") + "</div>";
    }).join("");
    overlay.innerHTML =
      '<div class="sf-stage">' +
      '<img class="sf-skyline" src="img/intro-skyline.webp" alt="">' +
      '<img class="sf-plane" src="img/intro-plane.webp" alt="">' +
      '<div class="sf-board">' + rows + "</div>" +
      '<div class="sf-line"><span class="sf-wing"></span>Now boarding<span class="sf-dot">:</span> <em>your business</em>' +
      '<svg class="sf-paper" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" fill="currentColor"/></svg>' +
      '<span class="sf-wing sf-wing-r"></span></div>' +
      "</div>" +
      '<div class="sf-skip">Skip intro</div>';
    document.body.appendChild(overlay);
    var tiles = Array.prototype.slice.call(overlay.querySelectorAll(".sf-tile"));
    var line = overlay.querySelector(".sf-line");
    var done = false, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function finish() {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      tiles.forEach(function (t, i) {
        t.firstChild.textContent = (WORDS[0] + WORDS[1])[i];
        t.classList.remove("sf-flip");
      });
      line.classList.add("sf-on");
      root.classList.add("sf-reveal");
      requestAnimationFrame(function () { overlay.classList.add("sf-lift"); });
      setTimeout(function () {
        overlay.remove();
        root.classList.remove("pl", "sf-reveal");
      }, 650);
      removeEventListener("keydown", finish);
    }
    overlay.addEventListener("pointerdown", finish);
    addEventListener("keydown", finish);
    later(finish, 3350);            /* settle ~2.45s + tagline + hold → curtain */
    later(function () {             /* absolute safety */
      if (overlay.isConnected) { overlay.remove(); root.classList.remove("pl", "sf-reveal"); }
    }, 4400);
    var flat = WORDS.join("");
    tiles.forEach(function (tile, i) {
      var settleAt = 850 + i * 105; /* wave L→R, last tile settles ~2.43s */
      var iv = setInterval(function () {
        tile.firstChild.textContent = CHARS[Math.floor(Math.random() * CHARS.length)];
        tile.classList.remove("sf-flip"); void tile.offsetWidth; tile.classList.add("sf-flip");
      }, 90);
      later(function () {
        clearInterval(iv);
        tile.firstChild.textContent = flat[i];
        tile.classList.remove("sf-flip"); void tile.offsetWidth; tile.classList.add("sf-flip");
        if (i === tiles.length - 1) later(function () { line.classList.add("sf-on"); }, 260);
      }, settleAt);
      timers.push(iv);
    });
  })();

  /* ==================================================================
     1a. DISC — elastic overscroll wordmark in the footer.
     A giant UNLISTED AMERICA that stretches when you push past the
     bottom of the page and springs back with a wobble.
     ================================================================== */
  (function wordmark() {
    var footer = document.querySelector(".site-footer");
    if (!footer) return;
    var wrap = document.createElement("div");
    wrap.className = "aw-wordmark-wrap";
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML = '<div class="aw-wordmark">UNLISTED AMERICA</div>';
    var base = footer.querySelector(".footer-base");
    if (base) footer.insertBefore(wrap, base); else footer.appendChild(wrap);
    modules.push("wordmark");
    if (reduced) return;
    var el = wrap.firstChild;
    var s = 0, v = 0, raf = 0;               // stretch + velocity (spring)
    function frame() {
      raf = 0;
      v += -0.034 * s - 0.052 * v;           // under-damped: long, visible wobble
      s += v;
      if (Math.abs(s) < 0.0006 && Math.abs(v) < 0.0006) {
        s = 0; v = 0; el.style.transform = ""; return;
      }
      el.style.transform = "scaleY(" + (1 + s).toFixed(4) + ") scaleX(" +
        (1 - 0.12 * s).toFixed(4) + ") skewX(" + clamp(v * 160, -6, 6).toFixed(2) + "deg)";
      raf = requestAnimationFrame(frame);
    }
    function kick(impulse) {
      v = clamp(v + impulse, -0.16, 0.16);
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function atBottom() {
      return scrollY + innerHeight >= document.documentElement.scrollHeight - 48;
    }
    addEventListener("wheel", function (e) {
      if (e.deltaY > 0 && atBottom()) {
        s = clamp(s + Math.min(e.deltaY, 220) * 0.00035, 0, 0.42);  // immediate stretch
        kick(Math.min(e.deltaY, 220) * 0.0009);
      }
    }, { passive: true });
    var lastY = scrollY, lastT = performance.now();
    addEventListener("scroll", function () {
      var now = performance.now(), vel = (scrollY - lastY) / Math.max(16, now - lastT);
      lastY = scrollY; lastT = now;
      if (vel > 0.9 && atBottom()) kick(Math.min(vel * 0.024, 0.10));  // slam into the end
    }, { passive: true });
    var touchY = null;
    addEventListener("touchstart", function (e) { touchY = e.touches[0].clientY; }, { passive: true });
    addEventListener("touchmove", function (e) {
      if (touchY === null || !atBottom()) return;
      var pull = touchY - e.touches[0].clientY;      // dragging up past the end
      if (pull > 0) { s = clamp(pull / 380, 0, 0.42); v = 0; if (!raf) raf = requestAnimationFrame(frame); }
    }, { passive: true });
    addEventListener("touchend", function () { touchY = null; if (s > 0.01) kick(0.004); }, { passive: true });
  })();

  /* ==================================================================
     1b + 4b. DISC wave + Shah dynamic grid.
     Cards around the cursor tilt toward it, lift and swell in a wave,
     and drift magnetically; the hovered card keeps its showcase-fx tilt.
     ================================================================== */
  (function waveGrid() {
    var grid = document.getElementById("showcaseGrid");
    if (!grid || reduced || !fine) return;
    modules.push("wave-grid");
    var states = new Map(), centers = null, pointer = null, hovered = null, raf = 0, visible = true;
    function measure() {
      centers = [];
      grid.querySelectorAll(".card:not(.fx-ghost)").forEach(function (c) {
        var r = c.getBoundingClientRect();
        centers.push({ el: c, cx: r.left + scrollX + r.width / 2, cy: r.top + scrollY + r.height / 2 });
        if (!states.has(c)) states.set(c, { ry: 0, y: 0, s: 1, mx: 0, my: 0 });
      });
    }
    function frame() {
      raf = 0;
      if (!centers) measure();
      var listView = grid.classList.contains("is-list"), settled = true;
      centers.forEach(function (c) {
        var st = states.get(c.el), t = { ry: 0, y: 0, s: 1, mx: 0, my: 0 };
        if (pointer && !listView && c.el !== hovered && c.el.isConnected) {
          var dx = pointer.x - c.cx, dy = pointer.y - c.cy;
          var inf = Math.exp(-(dx * dx + dy * dy) / (2 * 300 * 300));
          if (inf > 0.01) {
            t.ry = 20 * Math.tanh(dx / 190) * Math.min(1, inf * 1.6);
            t.y = -26 * inf;
            t.s = 1 + 0.06 * inf;
            t.mx = clamp(dx * 0.034, -12, 12) * inf;
            t.my = clamp(dy * 0.024, -9, 9) * inf;
          }
        }
        ["ry", "y", "mx", "my"].forEach(function (k) { st[k] += (t[k] - st[k]) * 0.16; });
        st.s += (t.s - st.s) * 0.16;
        if (Math.abs(st.ry) > 0.02 || Math.abs(st.y) > 0.05 || Math.abs(st.s - 1) > 0.0005) settled = false;
        var el = c.el;
        el.style.setProperty("--aw-ry", st.ry.toFixed(2) + "deg");
        el.style.setProperty("--aw-y", st.y.toFixed(1) + "px");
        el.style.setProperty("--aw-s", st.s.toFixed(4));
        el.style.setProperty("--aw-mx", st.mx.toFixed(1) + "px");
        el.style.setProperty("--aw-my", st.my.toFixed(1) + "px");
      });
      if (!settled || pointer) { if (visible) raf = requestAnimationFrame(frame); }
      else grid.classList.remove("aw-live");
    }
    function kick() {
      grid.classList.add("aw-live");
      if (!raf && visible) raf = requestAnimationFrame(frame);
    }
    grid.addEventListener("pointermove", function (e) {
      pointer = { x: e.pageX, y: e.pageY };
      var c = e.target.closest ? e.target.closest(".card") : null;
      hovered = c && !c.classList.contains("fx-ghost") ? c : null;
      kick();
    }, { passive: true });
    grid.addEventListener("pointerleave", function () { pointer = null; hovered = null; kick(); });
    new MutationObserver(function () { centers = null; }).observe(grid, { childList: true });
    addEventListener("resize", function () { centers = null; }, { passive: true });
    onVisible(grid, function (v) { visible = v; if (v && pointer) kick(); });
  })();

  /* ==================================================================
     5a + 4a. Gremlin living letters + Shah gooey accent word.
     Headline letters lean/scale toward the cursor and spring back;
     hovering "Yet." melts it through an SVG goo (blur + alpha contrast)
     filter. Letters are aria-hidden; the h1 carries an aria-label.
     ================================================================== */
  (function headline() {
    var h1 = document.querySelector(".hero h1");
    // goo filter defs exist even when motion is off (harmless, inspectable)
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "aw-goo-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<defs><filter id="aw-goo" x="-25%" y="-40%" width="150%" height="180%">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="0" result="blur"/>' +
      '<feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"/>' +
      "</filter></defs>";
    document.body.appendChild(svg);
    modules.push("goo-filter");
    if (!h1 || reduced) return;

    h1.setAttribute("aria-label", h1.textContent.replace(/\s+/g, " ").trim());
    (function letterize(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split("").forEach(function (ch) {
            if (ch === " " || ch === "\n") { frag.appendChild(document.createTextNode(" ")); return; }
            var s = document.createElement("span");
            s.className = "aw-ch"; s.setAttribute("aria-hidden", "true"); s.textContent = ch;
            frag.appendChild(s);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1) letterize(child);
      });
    })(h1);
    modules.push("living-letters");
    // entrance masks (.w overflow) lift once the split rise has finished
    setTimeout(function () { h1.classList.add("aw-free"); }, 1750);

    /* goo melt on the accent word */
    var em = h1.querySelector("em"), blur = svg.querySelector("feGaussianBlur");
    if (em && fine) {
      var gooRaf = 0, gooTimer = 0;
      // The goo filter must NEVER linger: it is removed on finish, on
      // pointerleave, and by a hard safety timeout even if rAF stalls.
      function endGoo() {
        if (gooRaf) cancelAnimationFrame(gooRaf);
        gooRaf = 0;
        clearTimeout(gooTimer); gooTimer = 0;
        blur.setAttribute("stdDeviation", "0");
        em.classList.remove("aw-gooing");
        em.style.removeProperty("filter");
      }
      em.addEventListener("pointerenter", function () {
        if (gooRaf || !h1.classList.contains("aw-free")) return;
        em.classList.add("aw-gooing");
        gooTimer = setTimeout(endGoo, 950);   // safety: force-clean
        var t0 = performance.now();
        (function step(now) {
          var p = (now - t0) / 680;
          if (p >= 1) { endGoo(); return; }
          var melt = 6.5 * Math.sin(Math.PI * p) * (1 + 0.35 * Math.sin(p * Math.PI * 4));
          blur.setAttribute("stdDeviation", Math.max(0, melt).toFixed(2));
          gooRaf = requestAnimationFrame(step);
        })(t0);
      });
      em.addEventListener("pointerleave", endGoo);
    }

    /* letters react to cursor proximity */
    if (!fine) return;
    var hero = h1.closest(".hero") || h1;
    var letters = [], pointer = null, raf = 0, visible = true;
    function measure() {
      letters = Array.prototype.map.call(h1.querySelectorAll(".aw-ch"), function (el) {
        var r = el.getBoundingClientRect();
        return { el: el, cx: r.left + scrollX + r.width / 2, cy: r.top + scrollY + r.height / 2,
                 s: 1, r: 0, y: 0 };
      });
    }
    function frame() {
      raf = 0;
      var settled = true;
      letters.forEach(function (L) {
        var t = { s: 1, r: 0, y: 0 };
        if (pointer && h1.classList.contains("aw-free")) {
          var dx = pointer.x - L.cx, dy = pointer.y - L.cy;
          var inf = Math.exp(-(dx * dx + dy * dy) / (2 * 105 * 105));
          if (inf > 0.01) {
            t.s = 1 + 0.24 * inf;
            t.r = clamp(dx * 0.07, -11, 11) * inf;
            t.y = -9 * inf;
          }
        }
        L.s += (t.s - L.s) * 0.18; L.r += (t.r - L.r) * 0.18; L.y += (t.y - L.y) * 0.18;
        if (Math.abs(L.s - 1) > 0.002 || Math.abs(L.r) > 0.05 || Math.abs(L.y) > 0.05) settled = false;
        L.el.style.transform = settled && !pointer ? "" :
          "translateY(" + L.y.toFixed(1) + "px) rotate(" + L.r.toFixed(2) + "deg) scale(" + L.s.toFixed(3) + ")";
      });
      if ((!settled || pointer) && visible) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
    hero.addEventListener("pointermove", function (e) {
      if (!letters.length) measure();
      pointer = { x: e.pageX, y: e.pageY }; kick();
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { pointer = null; kick(); });
    addEventListener("resize", function () { letters = []; }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { letters = []; });
    onVisible(hero, function (v) { visible = v; if (v && pointer) kick(); });
  })();

  /* ==================================================================
     2. Norry — giant outlined UNLISTED behind the page, filling with
     red as you scroll; eyebrows slide/rotate in as sections arrive.
     ================================================================== */
  (function norry() {
    var giant = document.createElement("div");
    giant.className = "aw-giant";
    giant.setAttribute("aria-hidden", "true");
    giant.innerHTML = '<span class="aw-giant-line">UNLISTED</span>' +
                      '<span class="aw-giant-fill">UNLISTED</span>';
    document.body.insertBefore(giant, document.body.firstChild);
    modules.push("giant-fill");
    if (!reduced) {
      var fill = giant.querySelector(".aw-giant-fill"), raf = 0;
      function frame() {
        raf = 0;
        var max = document.documentElement.scrollHeight - innerHeight;
        var p = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
        fill.style.clipPath = "inset(" + ((1 - p) * 100).toFixed(2) + "% 0 0 0)";
      }
      function kick() { if (!raf) raf = requestAnimationFrame(frame); }
      addEventListener("scroll", kick, { passive: true });
      addEventListener("resize", kick, { passive: true });
      frame();
    }
    var eyebrows = document.querySelectorAll(".eyebrow");
    if (reduced || !eyebrows.length) return;
    modules.push("eyebrow-in");
    eyebrows.forEach(function (el) { el.classList.add("aw-pre"); });
    if (!("IntersectionObserver" in window)) {
      eyebrows.forEach(function (el) { el.classList.add("aw-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add("aw-in");
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    eyebrows.forEach(function (el) { io.observe(el); });
  })();

  /* ==================================================================
     3a. Crusoe — ambient rising orbs in the hero and the finale.
     Soft red/amber/rose bubbles, light-theme friendly, paused off-screen.
     ================================================================== */
  (function orbs() {
    if (reduced) return;
    var hosts = [];
    var hero = document.querySelector(".hero");
    if (hero) hosts.push(hero);
    document.querySelectorAll(".section-dark").forEach(function (s) {
      s.classList.add("aw-orbs-host"); hosts.push(s);
    });
    if (!hosts.length) return;
    modules.push("orbs");
    var COLORS = ["217,4,41", "255,138,0", "255,77,109"];
    hosts.forEach(function (host) {
      var canvas = document.createElement("canvas");
      canvas.className = "aw-orbs";
      canvas.setAttribute("aria-hidden", "true");
      host.insertBefore(canvas, host.firstChild);
      var ctx = canvas.getContext && canvas.getContext("2d");
      if (!ctx) { canvas.remove(); return; }
      var W = 0, H = 0, parts = [], raf = 0, visible = false;
      function resize() {
        var r = host.getBoundingClientRect();
        var dpr = Math.min(devicePixelRatio || 1, 1.5);
        W = Math.max(1, r.width); H = Math.max(1, r.height);
        canvas.width = W * dpr; canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = clamp(Math.round(W * H / 42000), 10, 40);
        parts = Array.from({ length: n }, function () { return spawn(true); });
      }
      function spawn(anywhere) {
        return {
          x: Math.random() * W,
          y: anywhere ? Math.random() * H : H + 24,
          r: 3 + Math.random() * 12,
          v: 0.18 + Math.random() * 0.5,
          sway: Math.random() * Math.PI * 2,
          swayV: 0.004 + Math.random() * 0.01,
          c: COLORS[(Math.random() * COLORS.length) | 0],
          a: 0.10 + Math.random() * 0.14,
          ring: Math.random() < 0.35
        };
      }
      function frame() {
        raf = 0;
        ctx.clearRect(0, 0, W, H);
        parts.forEach(function (p, i) {
          p.y -= p.v; p.sway += p.swayV;
          if (p.y < -28) parts[i] = p = spawn(false);
          var x = p.x + Math.sin(p.sway) * 16;
          var fade = clamp(Math.min(p.y, H - p.y) / 90, 0, 1);
          if (p.ring) {
            ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283);
            ctx.strokeStyle = "rgba(" + p.c + "," + (p.a * 1.7 * fade).toFixed(3) + ")";
            ctx.lineWidth = 1.6; ctx.stroke();
          } else {
            var g = ctx.createRadialGradient(x - p.r * 0.3, p.y - p.r * 0.3, 0, x, p.y, p.r);
            g.addColorStop(0, "rgba(" + p.c + "," + (p.a * fade).toFixed(3) + ")");
            g.addColorStop(1, "rgba(" + p.c + ",0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
          }
        });
        if (visible) raf = requestAnimationFrame(frame);
      }
      resize();
      addEventListener("resize", resize, { passive: true });
      onVisible(host, function (v) {
        visible = v;
        if (v && !raf) raf = requestAnimationFrame(frame);
      });
    });
  })();

  /* ==================================================================
     3b. Crusoe — pulsing hotspot pins over the hero map.
     Labels are generic city + business type only (illustrative, never a
     client claim). Hover/focus/tap shows the tooltip.
     ================================================================== */
  (function hotspots() {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    var PINS = [
      { x: 57, y: 24, label: "<b>Bakery</b> · Syracuse, NY" },
      { x: 88, y: 30, label: "<b>Food truck</b> · Cape Coral, FL" },
      { x: 66, y: 46, label: "<b>Barber shop</b> · Rochester, NY" },
      { x: 80, y: 64, label: "<b>Taqueria</b> · McAllen, TX" },
      { x: 52, y: 72, label: "<b>Salon</b> · Fayetteville, NC" }
    ];
    var box = document.createElement("div");
    box.className = "aw-hotspots";
    box.innerHTML = PINS.map(function (p) {
      var plain = p.label.replace(/<[^>]+>/g, "");
      return '<button type="button" class="aw-pin" style="left:' + p.x + "%;top:" + p.y +
        '%" aria-label="' + plain + '"><i></i><span class="aw-tip">' + p.label + "</span></button>";
    }).join("");
    hero.appendChild(box);
    modules.push("hotspots");
    function pinOf(e) { return e.target.closest ? e.target.closest(".aw-pin") : null; }
    box.addEventListener("mouseover", function (e) {
      var pin = pinOf(e); if (pin) pin.classList.add("aw-open");
    });
    box.addEventListener("mouseout", function (e) {
      var pin = pinOf(e);
      if (pin && !(e.relatedTarget && pin.contains(e.relatedTarget)))
        pin.classList.remove("aw-open");
    });
    box.addEventListener("focusin", function (e) {
      var pin = pinOf(e); if (pin) pin.classList.add("aw-open");
    });
    box.addEventListener("focusout", function (e) {
      var pin = pinOf(e); if (pin) pin.classList.remove("aw-open");
    });
    box.addEventListener("click", function (e) {
      var pin = e.target.closest(".aw-pin");
      box.querySelectorAll(".aw-open").forEach(function (p) { if (p !== pin) p.classList.remove("aw-open"); });
      if (pin) pin.classList.toggle("aw-open");
    });
  })();

  /* ==================================================================
     5b. Gremlin — case-study stack: Featured standards cards stick
     and pile up as you scroll, earlier cards scaling/dimming beneath.
     ================================================================== */
  (function stack() {
    var grid = document.getElementById("featuredGrid");
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    if (cards.length < 2) return;
    grid.classList.add("aw-stack");
    cards.forEach(function (c, i) { c.style.setProperty("--i", i); });
    modules.push("stack");
    if (reduced) return;
    var raf = 0, visible = true;
    function frame() {
      raf = 0;
      cards.forEach(function (card, i) {
        if (i === cards.length - 1) return;
        var next = cards[i + 1].getBoundingClientRect();
        var stickTop = card.getBoundingClientRect().top;
        // progress: how far the next card has travelled over this one
        var p = clamp(1 - (next.top - stickTop) / Math.max(1, card.offsetHeight), 0, 1);
        card.style.setProperty("--aw-stack-s", (1 - 0.055 * p).toFixed(4));
        card.style.setProperty("--aw-stack-b", (1 - 0.13 * p).toFixed(3));
      });
      if (visible) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick, { passive: true });
    onVisible(grid, function (v) { visible = v; if (v) kick(); });
    kick();
  })();

  /* ==================================================================
     6. Lamothe — drag the collections ring around its curved wall.
     Adds a drag offset on top of ring-fx's own angle (drift, scroll and
     row-hover swing keep working), with inertia and a spring settle to
     the nearest panel. Vertical page scroll is untouched (pan-y).
     ================================================================== */
  (function ringDrag() {
    var stage = document.querySelector(".ring-stage");
    if (!stage) return;
    var ring = stage.querySelector(".ring");
    var panels = ring ? ring.children.length : 0;
    if (!ring || panels < 3) return;
    var STEP = 360 / panels;
    var hint = document.createElement("span");
    hint.className = "aw-ring-hint";
    hint.textContent = "Drag to spin";
    stage.appendChild(hint);
    modules.push("ring-drag");

    var drag = 0, vel = 0, dragging = false, lastX = 0, raf = 0, settling = false;
    function paint() { ring.style.setProperty("--aw-ring-drag", drag.toFixed(2) + "deg"); }
    function settle() {
      raf = 0;
      if (dragging) return;
      if (!settling) {                       // inertia phase
        drag += vel; vel *= 0.94;
        if (Math.abs(vel) < 0.06) settling = true;
      } else {                               // spring to nearest panel
        var target = Math.round(drag / STEP) * STEP;
        vel += (target - drag) * 0.09 - vel * 0.22;
        drag += vel;
        if (Math.abs(target - drag) < 0.02 && Math.abs(vel) < 0.02) {
          drag = target; vel = 0; settling = false; paint(); return;
        }
      }
      paint();
      raf = requestAnimationFrame(settle);
    }
    stage.addEventListener("pointerdown", function (e) {
      dragging = true; settling = false; vel = 0; lastX = e.clientX;
      stage.classList.add("aw-dragging");
      if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX; lastX = e.clientX;
      drag += dx * 0.28;
      vel = clamp(vel * 0.7 + dx * 0.28 * 0.3, -2.4, 2.4);  // cap flick velocity
      paint();
    });
    function release() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("aw-dragging");
      if (reduced) {                          // direct manipulation only, no autonomous motion
        drag = Math.round(drag / STEP) * STEP; vel = 0; paint(); return;
      }
      if (!raf) raf = requestAnimationFrame(settle);
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    paint();
  })();

})();
