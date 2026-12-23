// Hero micro-interactions — plain script, no libraries.
// Every effect is an enhancement: if this file fails to load, the hero is still fully readable.
(function () {
  "use strict";
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(pointer: fine)").matches;

  // 1) Split headline into word spans (keeps <em> and other inline tags intact).
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span"); w.className = "w";
            var inner = document.createElement("span"); inner.textContent = part;
            inner.style.setProperty("--i", i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1) walk(child);
      });
    })(el);
    el.classList.add("split");
    // double rAF: make sure the "from" state is painted before transitioning to "in"
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("in"); }); });
  }
  var h1 = document.querySelector(".hero h1");
  if (h1 && !reduced) splitWords(h1);

  // 2) Button text roll-over: duplicate label into two stacked spans.
  Array.prototype.forEach.call(document.querySelectorAll(".hero .btn"), function (b) {
    var label = b.textContent.trim();
    b.setAttribute("aria-label", label);           // screen readers hear the label once
    b.innerHTML = '<span class="roll" aria-hidden="true"><span></span><span></span></span>';
    var spans = b.querySelectorAll(".roll > span");
    spans[0].textContent = label; spans[1].textContent = label;
  });

  if (reduced || !finePointer) return; // pointer effects below are desktop-only

  // 3) Magnetic buttons: drift toward the cursor within a radius, spring back on leave.
  Array.prototype.forEach.call(document.querySelectorAll(".hero .btn"), function (b) {
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) * 0.25;
      var y = (e.clientY - (r.top + r.height / 2)) * 0.35;
      b.style.setProperty("--mx", x.toFixed(1) + "px");
      b.style.setProperty("--my", y.toFixed(1) + "px");
    });
    b.addEventListener("pointerleave", function () { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
  });

  // 4) Featured card 3D tilt + glare. Works on cards injected later (event delegation).
  var box = document.querySelector(".hero-feature");
  if (box) {
    var pending = null;
    box.addEventListener("pointermove", function (e) {
      var card = e.target.closest(".feature-card"); if (!card) return;
      if (pending) return;                         // throttle to one update per frame
      pending = requestAnimationFrame(function () {
        pending = null;
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((px - 0.5) * 14).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - py) * 10).toFixed(2) + "deg");
        card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      });
    });
    box.addEventListener("pointerleave", function () {
      var card = box.querySelector(".feature-card"); if (!card) return;
      card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
    });
  }
})();
