/* PRACTICE DEMO — motion-fx.js: three extra motion touches, no libraries.
   1. Section labels (.eyebrow) "decode" from random characters when they scroll in.
   2. The hero's red marquee speeds up, reverses and leans with your scroll speed.
   3. Buttons outside the hero pull toward the pointer (hero-fx.js already does the hero).
   All three are skipped when the visitor prefers reduced motion. */
(function () {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  /* ---------- 1. Decoding labels ---------- */
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>";
  function prepare(el) {
    var text = "";
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) { text += n.textContent; el.removeChild(n); }
    });
    if (!text.trim()) return null;
    var sr = document.createElement("span"); sr.className = "sr-only"; sr.textContent = text;       // what screen readers read
    var vis = document.createElement("span"); vis.className = "ua-decode"; vis.setAttribute("aria-hidden", "true"); vis.textContent = text;
    el.appendChild(sr); el.appendChild(vis);
    return { vis: vis, text: text };
  }
  function decode(job) {
    var t0 = performance.now(), len = job.text.length, dur = Math.min(900, 280 + len * 22), last = 0;
    (function frame(now) {
      if (now - last > 38) {                           // swap glyphs ~25 times a second, not every frame
        last = now;
        var p = (now - t0) / dur, html = "";
        for (var i = 0; i < len; i++) {
          var ch = job.text.charAt(i);
          if (ch === " " || i / len < p) html += ch.replace(/&/g, "&amp;").replace(/</g, "&lt;");
          else html += '<span class="ua-g">' + GLYPHS.charAt((Math.random() * GLYPHS.length) | 0) + "</span>";
        }
        job.vis.innerHTML = html;
        if (p >= 1) { job.vis.textContent = job.text; return; }
      }
      requestAnimationFrame(frame);
    })(t0);
  }
  var labels = [].slice.call(document.querySelectorAll(".eyebrow"));
  if ("IntersectionObserver" in window) {
    var lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        lio.unobserve(en.target);
        var job = prepare(en.target); if (job) decode(job);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    labels.forEach(function (el) { lio.observe(el); });
  }

  /* ---------- 2. Scroll-reactive marquee ---------- */
  var band = document.querySelector(".hero .marquee"), track = band && band.querySelector(".marquee-track");
  if (track && track.getAnimations) {
    var anim = null, lastY = scrollY, lastT = performance.now(), vel = 0, running = false, onScreen = true;
    function getAnim() { return anim || (anim = track.getAnimations()[0] || null); }
    function tick() {
      vel *= 0.9;                                      // ease back to normal speed
      var a = getAnim();
      if (a) {
        var rate = 1 + Math.min(Math.abs(vel) * 0.012, 5);
        a.playbackRate = vel < -0.05 ? -rate : rate;   // scrolling up runs it backwards
      }
      band.style.setProperty("--mq-skew", Math.max(-7, Math.min(7, vel * 0.08)).toFixed(2) + "deg");
      if (Math.abs(vel) > 0.05 && onScreen) requestAnimationFrame(tick);
      else { running = false; band.style.setProperty("--mq-skew", "0deg"); if (a) a.playbackRate = 1; }
    }
    addEventListener("scroll", function () {
      var now = performance.now(), dt = Math.max(16, now - lastT);
      vel = vel * 0.6 + ((scrollY - lastY) / dt) * 16 * 0.4;  // px per frame, smoothed
      lastY = scrollY; lastT = now;
      if (!running && onScreen) { running = true; requestAnimationFrame(tick); }
    }, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; }).observe(band);
    }
  }

  /* ---------- 3. Magnetic buttons ---------- */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    [].slice.call(document.querySelectorAll(".btn")).forEach(function (btn) {
      if (btn.closest(".hero") || btn.classList.contains("btn-block")) return;
      btn.classList.add("mag");
      var raf = 0;
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * 0.22, y = (e.clientY - (r.top + r.height / 2)) * 0.32;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          btn.style.setProperty("--mx", x.toFixed(1) + "px"); btn.style.setProperty("--my", y.toFixed(1) + "px");
        });
      });
      btn.addEventListener("pointerleave", function () {
        cancelAnimationFrame(raf); btn.style.removeProperty("--mx"); btn.style.removeProperty("--my");
      });
    });
  }
})();
