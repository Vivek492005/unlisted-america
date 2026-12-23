/* PRACTICE DEMO — a 3D ring of the 20 business-type panels above the Collections list.
   - CSS 3D only (no WebGL, no library); about 5 KB unminified.
   - It drifts slowly and turns with scroll while the section is on screen.
   - Hover or keyboard-focus a collection row and the ring swings that type's panel to the
     front: the list stays the real control, the ring just answers it.
   - aria-hidden and not clickable, so screen readers and keyboards use the list as today.
   Needs the rows app.js renders into #collectionsGrid and window.CATEGORIES/SHOWCASE. */
(function () {
  "use strict";
  var list = document.getElementById("collectionsGrid");
  var CATS = window.CATEGORIES || [], DATA = window.SHOWCASE || [];
  if (!list || CATS.length < 3 || !("IntersectionObserver" in window)) return;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STEP = 360 / CATS.length;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  var stage = document.createElement("div");
  stage.className = "ring-stage";
  stage.setAttribute("aria-hidden", "true");
  stage.innerHTML = '<div class="ring">' + CATS.map(function (c, i) {
    var n = DATA.filter(function (d) { return d.category === c; }).length;
    return '<div class="ring-panel tint-' + i + '" style="--i:' + i + '">' +
      '<span class="rp-initial">' + esc(c.charAt(0)) + "</span>" +
      '<span class="rp-name">' + esc(c) + "</span>" +
      '<span class="rp-count">' + n + " designs</span></div>";
  }).join("") + "</div>";
  list.parentNode.insertBefore(stage, list);

  var ring = stage.firstChild, panels = [].slice.call(ring.children);
  // radius so neighbouring panels just touch: (width / 2) / tan(half the step angle)
  function layout() {
    var pw = panels[0].offsetWidth;
    var r = (pw / 2) / Math.tan((STEP / 2) * Math.PI / 180) * 1.06;
    ring.style.setProperty("--r", r.toFixed(1) + "px");
  }
  layout();
  addEventListener("resize", layout, { passive: true });

  var angle = 0, target = null, picked = -1, visible = false, raf = 0, last = 0;

  function paint() {
    ring.style.setProperty("--ring-a", angle.toFixed(2) + "deg");
    // fade panels by how much they face the viewer; hide text on the far side
    for (var i = 0; i < panels.length; i++) {
      var facing = Math.cos(((i * STEP + angle) * Math.PI) / 180);   // 1 = straight at you
      panels[i].style.opacity = (0.22 + 0.78 * Math.max(0, (facing + 0.25) / 1.25)).toFixed(3);
      panels[i].classList.toggle("is-back", facing < 0);
    }
  }
  function scrollAngle() {
    // the ring turns up to 120° across the time the section crosses the screen
    var r = stage.getBoundingClientRect();
    var p = 1 - (r.top + r.height) / (innerHeight + r.height);
    return Math.max(0, Math.min(1, p)) * -120;
  }
  var drift = 0, baseScroll = 0;
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(64, now - last) : 16; last = now;
    if (target !== null) {
      angle += (target - angle) * 0.1;                          // swing to the picked panel
    } else {
      drift -= dt * 0.004;                                       // about 4° per second
      var goal = drift + scrollAngle() + baseScroll;
      angle += (goal - angle) * 0.08;
    }
    paint();
    if (visible) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf && !reduced) raf = requestAnimationFrame(frame); }

  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible) kick();
  }, { rootMargin: "120px 0px" }).observe(stage);

  // ---- the list drives the ring ----
  function pick(row) {
    var i = row ? CATS.indexOf(row.getAttribute("data-collection")) : -1;
    if (i === picked) return;
    if (picked >= 0) panels[picked].classList.remove("is-picked");
    [].forEach.call(list.querySelectorAll(".is-ringed"), function (r) { r.classList.remove("is-ringed"); });
    picked = i;
    if (i < 0) {
      // let go: carry on drifting from where the ring is now, with no jump
      baseScroll = angle - drift - scrollAngle();
      target = null;
    } else {
      panels[i].classList.add("is-picked");
      row.classList.add("is-ringed");
      // shortest way round to bring panel i to the front (its angle + ring angle = 0)
      var want = -i * STEP, diff = ((want - angle) % 360 + 540) % 360 - 180;
      target = angle + diff;
      if (reduced) { angle = target; paint(); }
    }
    kick();
  }
  list.addEventListener("pointerover", function (e) { pick(e.target.closest("[data-collection]")); });
  // when the mouse leaves, fall back to the keyboard-focused row (if any) rather than nothing
  list.addEventListener("pointerleave", function () {
    var f = document.activeElement;
    pick(f && list.contains(f) ? f.closest("[data-collection]") : null);
  });
  list.addEventListener("focusin", function (e) { pick(e.target.closest("[data-collection]")); });
  list.addEventListener("focusout", function (e) { if (!list.contains(e.relatedTarget)) pick(null); });

  paint();
})();
