/* PRACTICE DEMO — Grid / List switch for the showcase.
   Grid is today's cards. List is compact rows (name, studio, type, Visit site) that are
   faster to scan through 89 references. The REFERENCE chip and credit stay in both.
   - Only a class changes (#showcaseGrid.is-list); app.js renders the cards as before.
   - The cards on screen glide from their old place to their new one (FLIP), and the
     page keeps the switch under the visitor's pointer so they don't lose their place.
   - The choice is remembered for the next visit. */
(function () {
  "use strict";
  var grid = document.getElementById("showcaseGrid");
  if (!grid) return;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var KEY = "showcase-view";

  var bar = document.createElement("div");
  bar.className = "view-toggle";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Showcase layout");
  bar.innerHTML =
    '<button type="button" data-view="grid" aria-pressed="true"><i class="vt-ico vt-grid" aria-hidden="true"></i>Grid</button>' +
    '<button type="button" data-view="list" aria-pressed="false"><i class="vt-ico vt-list" aria-hidden="true"></i>List</button>';
  grid.parentNode.insertBefore(bar, grid);
  var buttons = [].slice.call(bar.querySelectorAll("button"));

  function rectsOnScreen() {
    // only cards near the viewport are animated: off-screen ones would be wasted work
    var map = new Map(), top = -200, bottom = innerHeight + 200;
    grid.querySelectorAll(".card, .domain-heading").forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom > top && r.top < bottom) map.set(el, r);
    });
    return map;
  }

  function setView(view, animate) {
    var list = view === "list";
    if (grid.classList.contains("is-list") === list) return paint(view);
    var anchor = bar.getBoundingClientRect().top;
    var before = animate && !reduced ? rectsOnScreen() : null;

    grid.classList.toggle("is-list", list);
    paint(view);
    try { localStorage.setItem(KEY, view); } catch (e) {}

    // keep the switch where it was on screen, so the visitor stays in place
    var shift = bar.getBoundingClientRect().top - anchor;
    if (Math.abs(shift) > 1) scrollBy(0, shift);
    if (!before) return;

    var i = 0;
    before.forEach(function (old, el) {
      var now = el.getBoundingClientRect();
      var dx = old.left - now.left, dy = old.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      el.animate(
        [{ transform: "translate(" + dx + "px," + dy + "px)", opacity: 0.35 }, { transform: "none", opacity: 1 }],
        { duration: 480, delay: Math.min(i++, 14) * 14, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }
      );
    });
  }
  function paint(view) {
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === view)); });
  }

  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-view]");
    if (b) setView(b.getAttribute("data-view"), true);
  });
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  setView(saved === "list" ? "list" : "grid", false);
})();
