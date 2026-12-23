/* PRACTICE DEMO — a thin "journey" rail at the side of the page.
   Five stops on existing sections tell the page's story as one route:
   Unlisted → References → The check → How it works → Free preview.
   The red line fills as the visitor scrolls; the stop being read is marked.
   Decorative (aria-hidden, no clicks): the real navigation stays in the header.
   Hidden below 1100px wide, where the side margin is too narrow and phones already
   have the sticky bottom bar. */
(function () {
  "use strict";
  var STOPS = [
    { label: "Unlisted", find: function () { var h = document.getElementById("problem-title"); return h && h.closest("section"); } },
    { label: "References", find: function () { return document.getElementById("showcase-teaser") || document.getElementById("showcase"); } },
    { label: "The check", find: function () { return document.getElementById("quiz"); } },
    { label: "How it works", find: function () { return document.getElementById("how"); } },
    { label: "Free preview", find: function () { return document.getElementById("preview"); } }
  ];
  var stopDefs = STOPS;
  if (document.body.getAttribute("data-page") === "showcase") {
    stopDefs = [
      { label: "Categories", find: function () { return document.getElementById("showcase"); } },
      { label: "Food & Drink", find: function () { return document.getElementById("food-trucks"); } },
      { label: "Beauty", find: function () { return document.getElementById("barber-shops"); } },
      { label: "More types", find: function () { return document.getElementById("pet-grooming-vets"); } },
      { label: "Free preview", find: function () { return document.querySelector(".section-dark"); } }
    ];
  }
  var stops = stopDefs.map(function (s) { return { label: s.label, el: s.find() }; }).filter(function (s) { return s.el; });
  if (stops.length < 2) return;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var rail = document.createElement("div");
  rail.className = "j-rail";
  rail.setAttribute("aria-hidden", "true");
  rail.innerHTML = '<span class="j-track"></span><span class="j-fill"></span>' + stops.map(function (s, i) {
    return '<span class="j-stop" style="top:' + (i / (stops.length - 1) * 100).toFixed(2) + '%"><span class="j-label">' + s.label + "</span></span>";
  }).join("");
  document.body.appendChild(rail);
  var dots = [].slice.call(rail.querySelectorAll(".j-stop"));

  var tops = [], endY = 0;
  function measure() {
    tops = stops.map(function (s) { return s.el.getBoundingClientRect().top + scrollY; });
    var last = stops[stops.length - 1].el;
    endY = last.getBoundingClientRect().bottom + scrollY;
    tick();
  }

  var raf = 0, nowIdx = -2;
  function tick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    var y = scrollY + innerHeight * 0.45;              // the "reading line", a bit above centre
    var n = tops.length, i = -1;
    while (i + 1 < n && y >= tops[i + 1]) i++;
    // fraction of the way from stop i to stop i+1
    var frac = i < 0 || i >= n - 1 ? 0 : (y - tops[i]) / Math.max(1, tops[i + 1] - tops[i]);
    var p = i < 0 ? 0 : Math.min(1, (i + frac) / (n - 1));
    rail.style.setProperty("--jp", p.toFixed(4));
    rail.classList.toggle("is-on", i >= 0 && y < endY);
    if (i !== nowIdx) {
      nowIdx = i;
      dots.forEach(function (d, k) { d.classList.toggle("is-past", k < i); d.classList.toggle("is-now", k === i); });
    }
    // on a dark section (e.g. the final CTA) switch the rail to light marks
    var under = i >= 0 ? stops[i].el : null;
    rail.classList.toggle("on-dark", !!(under && under.classList.contains("section-dark") && y < endY));
  }

  addEventListener("scroll", tick, { passive: true });
  addEventListener("resize", measure, { passive: true });
  addEventListener("load", measure);
  if (document.fonts) document.fonts.ready.then(measure);
  // content above can change height (filters, the quiz result, images): re-measure then
  if ("ResizeObserver" in window) new ResizeObserver(function () { measure(); }).observe(document.body);
  measure();
  if (reduced) rail.style.transition = "none";
})();
