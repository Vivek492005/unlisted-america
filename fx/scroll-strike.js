/* PRACTICE DEMO — "unlisted" gets struck through as you scroll; the word after it is marked.
   Works on the existing headings, so no copy changes: for each target heading it wraps the
   word "unlisted" and the last word in spans. The text a screen reader hears is unchanged,
   and the strike is decoration (a CSS line), not a <del>, so it doesn't change the meaning. */
(function () {
  "use strict";
  var TARGETS = ["#process-title", "#how-title"];   // headings that contain "unlisted"
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var heads = [];

  function wrap(node, start, end, cls) {
    // split a text node so [start, end) sits in its own span
    var mid = node.splitText(start);
    mid.splitText(end - start);
    var span = document.createElement("span");
    span.className = cls;
    mid.parentNode.replaceChild(span, mid);
    span.appendChild(mid);
    return span;
  }
  function lastWordAfter(heading, after) {
    // the last word of the heading that comes after the struck word
    var walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT), n, found = null;
    var passed = false;
    while ((n = walker.nextNode())) {
      if (after.contains(n)) { passed = true; continue; }
      if (!passed) continue;
      var re = /[A-Za-z][\w'-]*/g, m;
      while ((m = re.exec(n.data))) found = { node: n, start: m.index, end: m.index + m[0].length };
    }
    return found;
  }

  TARGETS.forEach(function (sel) {
    var h = document.querySelector(sel);
    if (!h) return;
    var walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), n;
    while ((n = walker.nextNode())) {
      var m = /\bunlisted\b/i.exec(n.data);
      if (!m) continue;
      var struck = wrap(n, m.index, m.index + m[0].length, "strike-word");
      var last = lastWordAfter(h, struck);
      if (last) wrap(last.node, last.start, last.end, "gain-word");
      h.classList.add("strike-on");
      heads.push(h);
      break;
    }
  });
  if (!heads.length) return;
  if (reduced) {                                      // reduced motion: show the finished state, no scroll link
    heads.forEach(function (h) { h.style.setProperty("--p", "1"); });
    return;
  }

  var raf = 0, live = new Set();
  function frame() {
    raf = 0;
    var vh = innerHeight;
    live.forEach(function (h) {
      // 0 when the heading's top is at 85% of the screen, 1 when it reaches 35%
      var top = h.getBoundingClientRect().top;
      var p = Math.min(1, Math.max(0, (vh * 0.85 - top) / (vh * 0.5)));
      h.style.setProperty("--p", p.toFixed(3));
    });
  }
  function onScroll() { if (live.size && !raf) raf = requestAnimationFrame(frame); }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.isIntersecting ? live.add(e.target) : live.delete(e.target); });
    onScroll();
  });
  heads.forEach(function (h) { io.observe(h); });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll, { passive: true });
})();
