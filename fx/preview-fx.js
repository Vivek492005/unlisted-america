/* PRACTICE DEMO — live site preview on card hover.
   Hover a showcase card for a moment and the real reference site loads inside its
   coloured panel, scaled down like a mini desktop browser, and slowly "scrolls".

   Rules it follows:
   - Only sites listed in window.PREVIEW_OK (data/previews.js, made by
     tools/check-previews.mjs) get a frame. A site that forbids framing would show an
     error box, and JavaScript cannot detect that, so we never guess.
   - Only on devices with a real mouse, no reduced motion and no data-saver.
   - One preview at a time; the iframe is removed on leave, so memory and network
     stay flat no matter how many cards there are.
   - The frame is inert: no pointer events, not focusable, hidden from screen readers,
     sandboxed (no popups, forms or top-level navigation). The card's own REFERENCE
     chip, credit and Visit site link are untouched.
   Needs nothing else: no change to app.js. */
(function () {
  "use strict";
  var OK = window.PREVIEW_OK || {};
  var grid = document.getElementById("showcaseGrid");
  var DATA = window.SHOWCASE || [];
  if (!grid || !Object.keys(OK).length) return;

  var conn = navigator.connection || {};
  var canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!canHover || reduced || conn.saveData) return;

  var VIEW_W = 1280, VIEW_H = 2400;   // the "desktop" the site is rendered at
  var INTENT_MS = 450;                // hover this long before loading anything
  var GIVE_UP_MS = 7000;              // slow site: quietly stop waiting
  var active = null;                  // { card, layer, timers }

  function itemFor(card) {
    var i = +card.getAttribute("data-idx");
    return isNaN(i) ? null : DATA[i];
  }
  function host(url) {
    try { return new URL(url, location.href).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
  }

  function clear() {
    if (!active) return;
    var a = active; active = null;
    a.timers.forEach(clearTimeout);
    if (!a.layer) return;
    a.layer.classList.remove("is-live", "is-loading");
    a.layer.classList.add("is-leaving");
    setTimeout(function () {             // let the fade finish, then free the frame
      a.layer.remove();
      a.panel.classList.remove("has-preview");
    }, 260);
  }

  function start(card) {
    var item = itemFor(card);
    if (!item || !OK[item.url]) return;
    if (grid.classList.contains("is-list")) return;   // no previews in the compact List view
    var panel = card.querySelector(".panel");
    if (!panel) return;
    active = { card: card, panel: panel, layer: null, timers: [] };
    var me = active;

    me.timers.push(setTimeout(function () {
      if (active !== me) return;
      var layer = document.createElement("div");
      layer.className = "live-preview is-loading";
      layer.setAttribute("aria-hidden", "true");
      layer.innerHTML =
        '<span class="lp-bar"><i></i><i></i><i></i><b>' + host(item.url) + "</b></span>" +
        '<span class="lp-status">Loading live site…</span>';

      var frame = document.createElement("iframe");
      frame.title = "";                          // hidden from AT via aria-hidden on the layer
      frame.tabIndex = -1;
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
      frame.setAttribute("referrerpolicy", "no-referrer");
      frame.setAttribute("allow", "");           // no camera, mic, geolocation, autoplay…
      frame.width = VIEW_W; frame.height = VIEW_H;
      frame.style.setProperty("--lp-w", VIEW_W + "px");
      frame.style.setProperty("--lp-h", VIEW_H + "px");

      // Scale the 1280px "desktop" down to the panel's width.
      var scale = panel.clientWidth / VIEW_W;
      layer.style.setProperty("--lp-scale", scale.toFixed(4));
      // How far the fake scroll travels: the frame's height minus what the panel shows.
      var travel = Math.max(0, VIEW_H * scale - panel.clientHeight + 18);
      layer.style.setProperty("--lp-travel", (-travel).toFixed(1) + "px");

      frame.addEventListener("load", function () {
        if (active !== me) return;
        layer.classList.remove("is-loading");
        layer.classList.add("is-live");
      });
      me.timers.push(setTimeout(function () {    // never leave a spinner hanging
        if (active === me && layer.classList.contains("is-loading")) clear();
      }, GIVE_UP_MS));

      layer.appendChild(frame);
      panel.classList.add("has-preview");
      panel.appendChild(layer);
      me.layer = layer;
      frame.src = item.url;                       // set last, so nothing loads before it's in place
    }, INTENT_MS));
  }

  // Event delegation: works for cards that app.js re-renders on every filter change.
  grid.addEventListener("pointerover", function (e) {
    var card = e.target.closest && e.target.closest(".card");
    if (!card || card.classList.contains("fx-ghost") || (active && active.card === card)) return;
    clear();
    start(card);
  });
  grid.addEventListener("pointerleave", clear);
  grid.addEventListener("pointerout", function (e) {
    if (!active) return;
    var to = e.relatedTarget;
    if (!to || !active.card.contains(to)) clear();
  });
  // Opening the lightbox or filtering replaces the cards: drop any preview first.
  grid.addEventListener("click", clear, true);
  document.addEventListener("visibilitychange", function () { if (document.hidden) clear(); });
})();
