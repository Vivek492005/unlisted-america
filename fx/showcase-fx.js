// Showcase 3D layer — plain script, no libraries, loaded AFTER app.js.
// It never edits app.js: it listens *around* app.js's own handlers.
//   1. Sliding filter indicator      (runs after app.js toggles .active)
//   2. FLIP filter transitions       (snapshot BEFORE app.js re-renders, replay AFTER)
//   3. 3D tilt + magnet + glare + inner parallax on cards (event delegation)
//   4. Cinematic lightbox: zooms out of the clicked card, animates closed
// If this file fails, the showcase works exactly as it does today.
(function () {
  "use strict";
  var grid = document.getElementById("showcaseGrid");
  var bar = document.getElementById("filterBar");
  var lb = document.getElementById("lightbox");
  if (!grid || !("animate" in Element.prototype)) return;

  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer: fine)").matches;
  var EASE = "cubic-bezier(.2,.8,.2,1)";
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  document.documentElement.classList.add("fx-3d");

  /* ---------- 1. Sliding filter indicator ---------- */
  var ind = null;
  // with domain grouping the pill lives in the domain row; otherwise in the bar itself
  var pillRow = bar && (bar.querySelector(".domain-row") || bar);
  function moveIndicator(instant) {
    var active = pillRow && pillRow.querySelector(".filter-btn.active");
    if (!active || !ind) return;
    ind.style.transition = instant || reduced ? "none" : "";
    // measured from real boxes, not offsetLeft/Top: those are relative to the nearest
    // positioned ancestor, which isn't always the row the pill lives in
    var a = active.getBoundingClientRect(), r = pillRow.getBoundingClientRect();
    var x = a.left - r.left - pillRow.clientLeft + pillRow.scrollLeft;
    var y = a.top - r.top - pillRow.clientTop + pillRow.scrollTop;
    ind.style.width = a.width + "px";
    ind.style.height = a.height + "px";
    ind.style.transform = "translate(" + x + "px," + y + "px)";
  }
  if (pillRow && pillRow.querySelector(".filter-btn")) {
    ind = document.createElement("span");
    ind.className = "filter-ind";
    ind.setAttribute("aria-hidden", "true");
    pillRow.insertBefore(ind, pillRow.firstChild);
    pillRow.classList.add("has-ind");
    moveIndicator(true);
    // registered after app.js's listener on the same element → runs after .active moved
    bar.addEventListener("click", function (e) {
      var btn = e.target.closest(".filter-btn");
      if (!btn) return;
      moveIndicator(false);
      // keep the chosen chip in view on phones (each row scrolls sideways)
      var row = btn.parentElement;
      var target = btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2;
      row.scrollTo({ left: target, behavior: reduced ? "auto" : "smooth" });
    });
    window.addEventListener("resize", function () { moveIndicator(true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveIndicator(true); });
  }

  /* ---------- 2. FLIP filter transitions ----------
     app.js rebuilds the grid with innerHTML, so old card elements are destroyed.
     First:  a CAPTURE listener on the filter bar records every card's rect just before
             app.js's click handler runs.
     Last:   a MutationObserver fires right after the new cards are inserted (before paint).
     Invert + Play: cards that survived animate from their old spot; new cards rise in;
             removed cards are re-inserted as inert "ghosts" that fade out, then vanish. */
  var snap = null;
  var ITEMS = ".card, .domain-heading";                       // everything FLIP tracks
  function keyOf(el) { return el.getAttribute("data-idx") || el.getAttribute("data-key"); }
  function snapshot() {
    each(grid.querySelectorAll(".fx-ghost"), function (g) { g.remove(); });
    snap = { gridRect: grid.getBoundingClientRect(), cards: {} };
    each(grid.querySelectorAll(ITEMS), function (c) {
      snap.cards[keyOf(c)] = { rect: c.getBoundingClientRect(), node: c };
    });
  }
  if (bar && !reduced) {
    bar.addEventListener("click", function (e) { if (e.target.closest(".filter-btn")) snapshot(); }, true);
  }

  var mo = new MutationObserver(function () {
    if (!snap) return;
    var s = snap; snap = null;
    grid.classList.add("fx-flip");                 // turns off app.js's .pop keyframes
    var cards = grid.querySelectorAll(ITEMS), seen = {}, enter = 0;

    each(cards, function (c) {
      var id = keyOf(c), old = s.cards[id], now = c.getBoundingClientRect();
      seen[id] = true;
      if (old) {
        var dx = old.rect.left - now.left, dy = old.rect.top - now.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        c.animate(
          [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "translate(0,0)" }],
          { duration: 700, easing: EASE }
        );
      } else if (c.classList.contains("domain-heading")) {
        c.animate([{ opacity: 0, transform: "translateX(-24px)" }, { opacity: 1, transform: "none" }],
          { duration: 600, delay: Math.min(enter * 50, 500), easing: EASE, fill: "backwards" });
      } else {
        c.animate(
          [{ opacity: 0, transform: "perspective(900px) translateY(48px) rotateX(-16deg) scale(.94)" },
           { opacity: 1, transform: "perspective(900px) translateY(0) rotateX(0) scale(1)" }],
          { duration: 760, delay: Math.min(enter++ * 50, 500), easing: EASE, fill: "backwards" }
        );
      }
    });

    // ghosts for removed cards (inert, hidden from assistive tech, not clickable)
    var g = grid.getBoundingClientRect();
    Object.keys(s.cards).forEach(function (id) {
      if (seen[id]) return;
      var o = s.cards[id], ghost = o.node;
      ghost.classList.remove("pop", "is-tilt");
      ghost.classList.add("fx-ghost");
      ghost.setAttribute("aria-hidden", "true");
      ghost.removeAttribute("tabindex");
      ghost.inert = true;
      ghost.style.cssText = "position:absolute;margin:0;pointer-events:none;left:" + (o.rect.left - g.left) +
        "px;top:" + (o.rect.top - g.top) + "px;width:" + o.rect.width + "px;height:" + o.rect.height + "px";
      grid.appendChild(ghost);
      ghost.animate(
        [{ opacity: 1, transform: "none" },
         { opacity: 0, transform: "perspective(900px) translateY(-14px) rotateX(12deg) scale(.9)" }],
        { duration: 420, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
      ).onfinish = function () { ghost.remove(); };
    });
    mo.takeRecords();                               // ignore the mutations we just made ourselves

    // smooth the grid's height change so content below glides instead of jumping
    var oldH = s.gridRect.height, newH = g.height;
    if (Math.abs(oldH - newH) > 2) {
      grid.animate([{ height: oldH + "px" }, { height: newH + "px" }], { duration: 600, easing: EASE });
    }
  });
  mo.observe(grid, { childList: true });

  /* ---------- 3. Tilt + magnetic pull + glare + inner parallax ---------- */
  if (fine && !reduced) {
    var cur = null, rect = null, lastE = null, raf = 0;
    function reset(c) {
      ["--rx", "--ry", "--tx", "--ty", "--px", "--py"].forEach(function (p) { c.style.removeProperty(p); });
      c.classList.remove("is-tilt");
    }
    grid.addEventListener("pointermove", function (e) {
      lastE = e;
      if (raf) return;                               // at most one update per frame
      raf = requestAnimationFrame(function () {
        raf = 0;
        var c = lastE.target.closest(".card");
        if (c && c.classList.contains("fx-ghost")) c = null;
        if (c !== cur) {
          if (cur) reset(cur);
          cur = c;
          rect = c ? c.getBoundingClientRect() : null; // measure once on enter: tilted rects wobble
        }
        if (!c) return;
        var px = (lastE.clientX - rect.left) / rect.width, py = (lastE.clientY - rect.top) / rect.height;
        var st = c.style;
        st.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
        st.setProperty("--rx", ((0.5 - py) * 9).toFixed(2) + "deg");
        st.setProperty("--tx", ((px - 0.5) * 10).toFixed(1) + "px");      // magnetic drift
        st.setProperty("--ty", ((py - 0.5) * 10 - 8).toFixed(1) + "px");  // ...plus lift
        st.setProperty("--gx", (px * 100).toFixed(1) + "%");
        st.setProperty("--gy", (py * 100).toFixed(1) + "%");
        st.setProperty("--px", (px - 0.5).toFixed(3));
        st.setProperty("--py", (py - 0.5).toFixed(3));
        c.classList.add("is-tilt");
      });
    });
    grid.addEventListener("pointerleave", function () { if (cur) reset(cur); cur = null; });
    window.addEventListener("scroll", function () { if (cur) rect = cur.getBoundingClientRect(); }, { passive: true });
  }

  /* ---------- 4. Cinematic lightbox ---------- */
  if (lb && !reduced) {
    var card = lb.querySelector(".lightbox-card"), backdrop = lb.querySelector(".lightbox-backdrop");
    var origin = null;
    function remember(c) { origin = (c.querySelector(".panel") || c).getBoundingClientRect(); }
    // capture phase: runs before app.js opens the lightbox
    grid.addEventListener("click", function (e) {
      if (e.target.closest(".want-btn, .visit-link")) return;
      var c = e.target.closest(".card"); if (c) remember(c);
    }, true);
    grid.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("card")) remember(e.target);
    }, true);

    function stopAll() { [card, backdrop].concat([].slice.call(card.querySelectorAll(".lightbox-body > *"))).forEach(function (el) { el.getAnimations().forEach(function (a) { a.cancel(); }); }); }

    // OPEN: app.js flips `hidden` off → morph the card out of the thumbnail it came from
    new MutationObserver(function () {
      if (lb.hidden) return;
      stopAll();
      card.scrollTop = 0;
      var to = card.getBoundingClientRect();
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
      if (origin && to.width) {
        var s = origin.width / to.width;
        var dx = origin.left - to.left, dy = origin.top - to.top;
        var clipBottom = Math.max(0, to.height - origin.height / s); // show only the panel at first
        card.style.transformOrigin = "0 0";
        card.animate([
          { transform: "translate(" + dx + "px," + dy + "px) scale(" + s + ")", clipPath: "inset(0 0 " + clipBottom + "px 0 round " + (18 / s) + "px)", boxShadow: "none" },
          { transform: "translate(0,0) scale(1)", clipPath: "inset(0 0 0px 0 round 18px)" }
        ], { duration: 720, easing: "cubic-bezier(.7,0,.15,1)" });
      } else {
        card.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "scale(1)" }], { duration: 420, easing: EASE });
      }
      each(card.querySelectorAll(".lightbox-body > *"), function (el, i) {
        el.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
          { duration: 600, delay: 380 + i * 60, easing: EASE, fill: "backwards" });
      });
      origin = null;
    }).observe(lb, { attributes: true, attributeFilter: ["hidden"] });

    // CLOSE: intercept close/backdrop/Escape, play the exit, then let app.js close it
    // (so app.js still restores focus and scrolling exactly as before).
    var bypass = false, closing = false;
    var lbClose = document.getElementById("lbClose"), lbBackdrop = document.getElementById("lbBackdrop");
    function animatedClose() {
      if (closing) return; closing = true;
      stopAll();
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      card.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(24px) scale(.95)" }],
        { duration: 300, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
      ).onfinish = function () {
        bypass = true; lbClose.click(); bypass = false; // → app.js closeLightbox()
        stopAll(); closing = false;
      };
    }
    function intercept(e) {
      if (bypass || lb.hidden) return;
      e.stopImmediatePropagation();                  // app.js's handler waits for our exit animation
      animatedClose();
    }
    if (lbClose) lbClose.addEventListener("click", intercept, true);
    if (lbBackdrop) lbBackdrop.addEventListener("click", intercept, true);
    window.addEventListener("keydown", function (e) { if (e.key === "Escape") intercept(e); }, true);
  }
})();
