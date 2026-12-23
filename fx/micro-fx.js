/* PRACTICE DEMO — micro-interactions layer. Additive: reads the live markup, never edits
   app.js. Every part checks for its own elements and quits quietly if they are missing. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- 1. Preloader: end it as soon as the page is really ready ---------- */
  // The CSS ends it by itself at 1.6s; this only makes it shorter on fast loads.
  if (root.classList.contains("pl")) {
    var finish = function () {
      root.classList.add("pl-done");
      setTimeout(function () { root.classList.remove("pl", "pl-done"); }, 500);
    };
    var ready = Promise.all([
      new Promise(function (r) { document.readyState === "complete" ? r() : addEventListener("load", r); }),
      document.fonts ? document.fonts.ready : Promise.resolve()
    ]);
    // at least 0.7s so the "U" fill reads as intentional rather than a flicker
    Promise.all([ready, new Promise(function (r) { setTimeout(r, 1150); })]).then(finish);
  }

  /* ---------- 2. Custom cursor ---------- */
  if (fine && !reduced) {
    var dot = document.createElement("div"), ring = document.createElement("div");
    dot.className = "cur-dot"; ring.className = "cur-ring";
    dot.setAttribute("aria-hidden", "true"); ring.setAttribute("aria-hidden", "true");
    ring.innerHTML = "<span></span>";
    document.body.append(dot, ring);
    root.classList.add("has-cursor", "cur-hidden");
    var label = ring.firstChild;
    var mx = -100, my = -100, rx = -100, ry = -100, raf = 0;

    var tick = function () {
      // the ring eases toward the pointer (a lerp); the dot is exact
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.setProperty("--x", rx.toFixed(1) + "px");
      ring.style.setProperty("--y", ry.toFixed(1) + "px");
      raf = Math.abs(mx - rx) + Math.abs(my - ry) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY;
      dot.style.setProperty("--x", mx + "px");
      dot.style.setProperty("--y", my + "px");
      root.classList.remove("cur-hidden");
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener("pointerleave", function () { root.classList.add("cur-hidden"); });
    addEventListener("pointerdown", function () { ring.classList.add("is-down"); });
    addEventListener("pointerup", function () { ring.classList.remove("is-down"); });

    // What is under the pointer decides the ring's shape. data-cursor="Label" wins.
    document.addEventListener("pointerover", function (e) {
      var t = e.target;
      var field = t.closest("input, textarea, select, [contenteditable]");
      var labelled = t.closest("[data-cursor]");
      var card = t.closest(".card");
      var link = t.closest("a, button, [role='button'], label, summary");
      ring.classList.remove("is-link", "is-label", "is-text");
      root.classList.toggle("cur-hidden", !!field);   // native caret takes over in fields
      if (field) return;
      if (labelled || (card && !link)) {
        label.textContent = labelled ? labelled.getAttribute("data-cursor") : "View";
        ring.classList.add("is-label");
      } else if (link || card) {
        ring.classList.add("is-link");
      }
    });
  }

  /* ---------- 3. Quiz as a game level ---------- */
  var box = document.getElementById("quizBox");
  var stepEl = document.getElementById("quizStep");
  var qEl = document.getElementById("quizQuestion");
  var resultEl = document.getElementById("quizResult");
  if (box && stepEl && qEl && resultEl) {
    var TOTAL = 6;
    var pins = document.createElement("div");
    pins.className = "quiz-pins";
    pins.setAttribute("aria-hidden", "true");          // the text "Question N of 6" stays the accessible source
    for (var i = 0; i < TOTAL; i++) { var p = document.createElement("i"); p.style.setProperty("--i", i); pins.appendChild(p); }
    var bar = box.querySelector(".quiz-progress");
    bar ? bar.after(pins) : box.prepend(pins);

    var current = function () { var m = /(\d+)\s+of/.exec(stepEl.textContent); return m ? +m[1] - 1 : -1; };
    var paint = function () {
      var c = current();
      if (c === 0) [].forEach.call(pins.children, function (el) { el.className = ""; });   // new attempt
      [].forEach.call(pins.children, function (el, k) { el.classList.toggle("is-current", k === c); });
      box.classList.toggle("is-done", !resultEl.hidden);
    };

    // Record the answer BEFORE app.js moves on: capture phase runs first.
    box.addEventListener("click", function (e) {
      var btn = e.target.closest("#quizYes, #quizNo");
      if (!btn) return;
      var c = current(), pin = pins.children[c];
      if (!pin) return;
      var yes = btn.id === "quizYes";
      pin.classList.add(yes ? "is-yes" : "is-no", "pop");
      if (!reduced) burst(btn, yes);
    }, true);

    function burst(btn, yes) {
      var b = box.getBoundingClientRect(), r = btn.getBoundingClientRect();
      var cx = r.left + r.width / 2 - b.left, cy = r.top + r.height / 2 - b.top;
      var n = yes ? 12 : 5;
      for (var k = 0; k < n; k++) {
        var s = document.createElement("span");
        s.className = "spark";
        s.style.left = cx + "px"; s.style.top = cy + "px";
        s.style.background = yes ? (k % 3 ? "#C8102E" : "#E0A526") : "#B9AE9C";
        box.appendChild(s);
        var a = (Math.PI * 2 * k) / n + Math.random() * 0.5, d = yes ? 50 + Math.random() * 40 : 24;
        s.animate([
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
          { transform: "translate(calc(-50% + " + Math.cos(a) * d + "px), calc(-50% + " + (Math.sin(a) * d + (yes ? 0 : 30)) + "px)) scale(0)", opacity: 0 }
        ], { duration: yes ? 650 : 500, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
        setTimeout(s.remove.bind(s), 800);   // timer, not onfinish: background tabs pause animations
      }
    }

    // React to app.js's own updates instead of changing it.
    new MutationObserver(function () {
      paint();
      if (!reduced) { qEl.classList.remove("swap"); void qEl.offsetWidth; qEl.classList.add("swap"); }
    }).observe(qEl, { childList: true, characterData: true, subtree: true });
    new MutationObserver(paint).observe(stepEl, { childList: true, characterData: true, subtree: true });
    new MutationObserver(function () {
      paint();
      var score = resultEl.querySelector(".score");
      if (!score || resultEl.hidden || reduced) return;
      var m = /(\d+)/.exec(score.textContent); if (!m) return;
      var end = +m[1], t0 = performance.now(), rest = score.textContent.replace(/^\s*\d+/, "");
      (function step(now) {
        var k = Math.min(1, (now - t0) / 700);
        score.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + rest;
        if (k < 1) requestAnimationFrame(step);
      })(t0);
      setTimeout(function () { score.textContent = end + rest; }, 760);   // always land on the true score
    }).observe(resultEl, { attributes: true, attributeFilter: ["hidden"], childList: true });
    paint();
  }

  /* ---------- 4. Founder card tilt ---------- */
  if (fine && !reduced) {
    document.querySelectorAll(".founder").forEach(function (card) {
      card.classList.add("fx-tilt");
      var rect = null, pending = null, queued = false;
      card.addEventListener("pointerenter", function () { rect = card.getBoundingClientRect(); card.classList.add("is-hot"); });
      card.addEventListener("pointermove", function (e) {
        if (!rect) return;
        pending = e;                       // keep only the latest event…
        if (queued) return;                // …and handle it once per frame
        queued = true;
        requestAnimationFrame(function () {
          queued = false;
          if (!rect) return;
          var x = (pending.clientX - rect.left) / rect.width, y = (pending.clientY - rect.top) / rect.height;
          card.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
          card.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
          card.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
          card.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        });
      });
      card.addEventListener("pointerleave", function () {
        rect = null; card.classList.remove("is-hot");
        card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
      });
    });
  }
})();
