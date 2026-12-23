// Scroll storytelling layer — GSAP + ScrollTrigger (CDN), loaded after app.js.
// Every effect sets its starting state from JS, so if GSAP fails to load the page is
// simply the normal, fully visible page. Nothing here edits app.js.
//
//  1. Eyebrows "type in"                 5. Before/after: scroll drives the wipe
//  2. Problem heading: words ink in      6. Steps: a progress line draws, steps light up
//  3. Stats count up; "1 in 6" visual    7. Ambient glow that drifts with page progress
//  4. Column rules draw, text rises
(function () {
  "use strict";
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // gsap.matchMedia(): each block runs only while its query matches, and everything it
  // created is reverted automatically when the query stops matching (e.g. the user turns
  // on reduced motion, or rotates a tablet across the breakpoint).
  var mm = gsap.matchMedia();

  mm.add({
    motion: "(prefers-reduced-motion: no-preference)",
    wide: "(min-width: 821px)",
  }, function (ctx) {
    if (!ctx.conditions.motion) return;               // reduced motion: page stays static
    var wide = ctx.conditions.wide;
    var cleanups = [];                                // run when this media query stops matching
    document.documentElement.classList.add("story-on");

    /* 1 — eyebrows type in (clip-path steps: the real text never changes, so it stays accessible) */
    $$(".section .eyebrow").forEach(function (el) {
      var n = Math.max(8, el.textContent.trim().length);
      gsap.from(el, {
        clipPath: "inset(0 100% 0 0)", duration: n * 0.028, ease: "steps(" + n + ")",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });

    /* 2 — problem heading: each word inks in as you scroll (scrubbed = tied to scroll position) */
    var h2 = $("#problem-title");
    if (h2) {
      var words = splitWords(h2);
      gsap.fromTo(words, { opacity: 0.12 }, {
        opacity: 1, ease: "none", stagger: 0.12,
        scrollTrigger: { trigger: h2, start: "top 82%", end: "top 38%", scrub: true },
      });
    }

    /* 3 — stats */
    $$(".stats .stat strong").forEach(function (el) {
      var txt = el.textContent.trim();
      if (/^\d+$/.test(txt)) {                        // plain numbers count up from 0
        var target = +txt, o = { v: 0 };
        gsap.to(o, {
          v: target, duration: 1.6, ease: "power3.out",
          onUpdate: function () { el.textContent = Math.round(o.v); },
          onComplete: function () { el.textContent = txt; },   // always end on the real text
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
          onStart: function () { el.textContent = "0"; },
        });
      } else if (/^1 in 6$/i.test(txt)) {             // "1 in 6": five lit, one stays unlisted
        var row = document.createElement("span");
        row.className = "one-in-six"; row.setAttribute("aria-hidden", "true");
        for (var i = 0; i < 6; i++) row.appendChild(document.createElement("i"));
        el.parentNode.insertBefore(row, el.nextSibling);
        var dots = $$("i", row);
        gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } })
          .from(dots, { scale: 0, duration: 0.4, stagger: 0.06, ease: "back.out(2)" })
          .to(dots.slice(0, 5), { backgroundColor: "#C8102E", borderColor: "#C8102E", duration: 0.25, stagger: 0.12 })
          .add(function () { dots[5].classList.add("unlisted"); });
      } else {                                         // words like "Free": stamp in
        gsap.from(el, {
          scale: 1.6, rotate: -8, opacity: 0, duration: 0.7, ease: "back.out(2.2)",
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
      }
    });

    /* 4 — three-column articles: top rule draws, text rises (CSS var --draw drives the rule) */
    $$(".cols-3").forEach(function (cols) {
      var arts = $$("article", cols);
      gsap.timeline({ scrollTrigger: { trigger: cols, start: "top 82%", once: true } })
        .fromTo(arts, { "--draw": 0 }, { "--draw": 1, duration: 0.9, stagger: 0.15, ease: "power3.inOut" })
        // .steps numbers are left out: they have their own CSS transition + highlight,
        // and a CSS transition on a property GSAP also animates leaves it stuck part-way
        .from($$(cols.classList.contains("steps") ? "h3, p" : "h3, p, .num", cols), { y: 24, opacity: 0, duration: 0.7, stagger: 0.05, ease: "power3.out" }, 0.25);
    });

    /* 5 — before/after: scroll drives the wipe by setting the real range input.
       app.js's own "input" listener does the clipping, so its slider code is untouched.
       Synthetic events have isTrusted === false; the first REAL drag hands control to the user. */
    var ba = $("#baSlider"), range = $("#baRange");
    if (ba && range) {
      var userOwns = false;
      var onUser = function (e) { if (e.isTrusted) userOwns = true; };
      range.addEventListener("input", onUser);
      range.addEventListener("pointerdown", onUser);
      var set = function (p) {
        ba.style.setProperty("--p", p.toFixed(3));
        if (userOwns) return;
        range.value = String(Math.round(98 - p * 96));  // 98 → 2: feed → front door
        range.dispatchEvent(new Event("input", { bubbles: true }));
      };
      set(0);
      ScrollTrigger.create({
        trigger: ba,
        start: wide ? "center center" : "top 78%",
        end: wide ? "+=110%" : "bottom 35%",
        pin: wide,                                     // pinning on phones fights the address bar
        scrub: 0.6,
        onUpdate: function (st) { set(st.progress); },
      });
      // NB: ctx.add(fn) would RUN fn immediately — cleanup goes in the returned function instead
      cleanups.push(function () {
        range.removeEventListener("input", onUser);
        range.removeEventListener("pointerdown", onUser);
      });
    }

    /* 6 — steps: a progress line draws across (vertical on phones), each step lights up */
    $$(".steps").forEach(function (steps) {
      var line = document.createElement("span");
      line.className = "steps-line"; line.setAttribute("aria-hidden", "true");
      steps.appendChild(line);
      var arts = $$("article", steps);
      gsap.fromTo(steps, { "--p": 0 }, {
        "--p": 1, ease: "none",
        scrollTrigger: {
          trigger: steps, start: "top 75%", end: wide ? "top 30%" : "bottom 55%", scrub: true,
          onUpdate: function (st) {
            arts.forEach(function (a, i) { a.classList.toggle("is-on", st.progress >= (i + 0.35) / arts.length); });
          },
        },
      });
      cleanups.push(function () { line.remove(); arts.forEach(function (a) { a.classList.remove("is-on"); }); });
    });

    /* 7 — ambient glow: one fixed layer, moved with transforms only (no repaint of the page) */
    var glow = document.createElement("div");
    glow.className = "scroll-glow"; glow.setAttribute("aria-hidden", "true");
    document.body.insertBefore(glow, document.body.firstChild);
    gsap.to(glow, {
      xPercent: -40, yPercent: 30, rotate: 25, ease: "none",
      scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 1 },
    });

    return function () {                               // cleanup when the media query stops matching
      cleanups.forEach(function (fn) { fn(); });
      glow.remove();
      $$(".one-in-six").forEach(function (r) { r.remove(); });
      document.documentElement.classList.remove("story-on");
    };
  });

  // Fonts change text metrics → recompute trigger positions once they load.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  function splitWords(el) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement("span"); s.className = "ink-word"; s.textContent = part;
            out.push(s); frag.appendChild(s);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
      });
    })(el);
    return out;
  }
})();
