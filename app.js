(function () {
  "use strict";
  var DATA = window.SHOWCASE || [];
  var CATEGORIES = window.CATEGORIES || [];
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function catIndex(cat) { var i = CATEGORIES.indexOf(cat); return i < 0 ? 0 : i; }
  /* Real homepage screenshot via WordPress mShots, derived from the entry's
     own url. Fades in over the tint panel; if it errors or is still
     generating, the tint + initial underneath remains the visual. */
  function shotURL(item, w) {
    return "https://s0.wp.com/mshots/v1/" + encodeURIComponent(item.url || "") + "?w=" + (w || 800);
  }
  function panelHTML(item, big) {
    var initial = esc((item.name || "?").trim().charAt(0).toUpperCase());
    return '<div class="panel tint-' + catIndex(item.category) + '" role="img" aria-label="Homepage of ' +
      esc(item.name) + ' by ' + esc(item.credit) + ' — reference design">' +
      '<img class="panel-shot" src="' + esc(shotURL(item, big ? 1200 : 800)) + '" alt="" aria-hidden="true" ' +
      'loading="lazy" decoding="async" width="800" height="500" ' +
      'onload="if(this.naturalWidth<=400)this.remove();else this.classList.add(\'is-loaded\')" onerror="this.remove()">' +
      '<span class="panel-initial" aria-hidden="true">' + initial + "</span>" +
      '<span class="panel-cat">' + esc(item.category) + "</span>" +
      '<span class="panel-name">' + esc(item.name) + "</span></div>";
  }
  function creditLine(item) {
    return item.credit && item.credit !== "credit not publicly listed"
      ? 'by <strong>' + esc(item.credit) + "</strong>"
      : "studio credit not publicly listed";
  }

  /* ---------- Marquee ---------- */
  var marqueeItems = ["Food Trucks","Bakeries","Barber Shops","Taquerias","Auto Repair","Salons","Home Services","Boutiques","McAllen","Syracuse","Rochester","Cape Coral","Brownsville","Fayetteville"];
  var track = $("#marqueeTrack");
  if (track) {
    var seq = marqueeItems.map(function (t) { return "<span>" + esc(t) + '</span><span class="dot">✦</span>'; }).join("");
    track.innerHTML = seq + seq;
  }

  /* ---------- Hero featured ---------- */
  var featured = null;
  for (var i = 0; i < DATA.length; i++) { if (DATA[i].featured) { featured = DATA[i]; break; } }
  if (!featured && DATA.length) featured = DATA[0];
  var heroBox = $("#heroFeature");
  if (heroBox && featured) {
    heroBox.innerHTML =
      '<article class="feature-card">' + panelHTML(featured) +
      '<div class="feature-meta"><span class="chip chip-ref">Reference</span>' +
      "<h3>" + esc(featured.name) + "</h3>" +
      '<p class="credit">' + creditLine(featured) + " · " + esc(featured.category) + "</p>" +
      '<div class="card-actions"><a class="visit-link" href="' + esc(featured.url) + '" target="_blank" rel="noopener">Visit site ↗</a>' +
      '<button type="button" class="want-btn" data-want="' + esc(featured.name) + '" data-cat="' + esc(featured.category) + '">I want one like this →</button></div>' +
      "</div></article>";
  }
  var statRefs = $("#statRefs");
  if (statRefs && DATA.length) statRefs.textContent = String(DATA.length);

  /* cardHTML kept from the previous showcase block: snippet [A] uses it but does not define it */
  function cardHTML(item, idx) {
    var tags = (item.styles || []).map(function (s) { return '<span class="tag">' + esc(s) + "</span>"; }).join("");
    return '<article class="card" data-category="' + esc(item.category) + '" data-idx="' + idx + '" tabindex="0" role="button" aria-label="View reference: ' + esc(item.name) + '">' +
      panelHTML(item) +
      '<div class="card-body"><span class="chip chip-ref">Reference</span>' +
      "<h3>" + esc(item.name) + "</h3>" +
      '<p class="credit">' + creditLine(item) + "</p>" +
      '<div class="tags"><span class="tag">' + esc(item.category) + "</span>" + tags + "</div>" +
      '<div class="card-actions"><a class="visit-link" href="' + esc(item.url) + '" target="_blank" rel="noopener">Visit site ↗</a>' +
      '<button type="button" class="want-btn" data-want="' + esc(item.name) + '" data-cat="' + esc(item.category) + '">I want one like this →</button></div>' +
      "</div></article>";
  }

  /* ---------- [A] Showcase, split into pages ---------- */
  var grid = $("#showcaseGrid"), filterBar = $("#filterBar"), countEl = $("#showcaseCount");
  var PAGE = "showcase.html";               // the one template page
  var PREVIEW_PER_DOMAIN = 3;                // references shown per domain on the home page

  // Domains from data/domains.js; any business type not listed there goes into "More".
  var DOMAIN_LIST = (window.DOMAINS || []).map(function (d) {
    return { name: d.name, categories: d.categories.filter(function (c) { return CATEGORIES.indexOf(c) >= 0; }) };
  }).filter(function (d) { return d.categories.length; });
  var mapped = [].concat.apply([], DOMAIN_LIST.map(function (d) { return d.categories; }));
  var leftover = CATEGORIES.filter(function (c) { return mapped.indexOf(c) < 0; });
  if (leftover.length) DOMAIN_LIST.push({ name: DOMAIN_LIST.length ? "More" : "All business types", categories: leftover });

  // "Food & Drink" -> "food-drink", "Cafés & Coffee Bars" -> "cafes-coffee-bars"
  function slug(s) {
    return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function domainOf(cat) {
    for (var i = 0; i < DOMAIN_LIST.length; i++) if (DOMAIN_LIST[i].categories.indexOf(cat) >= 0) return DOMAIN_LIST[i];
    return null;
  }
  function pageURL(domain, cat) {
    return PAGE + "?d=" + slug(domain.name) + (cat ? "&type=" + slug(cat) : "");
  }
  function itemsIn(domain) {             // a domain's references, in business-type order
    var out = [];
    domain.categories.forEach(function (c) {
      DATA.forEach(function (item, idx) { if (item.category === c) out.push({ item: item, idx: idx }); });
    });
    return out;
  }
  function pickPreview(domain) {         // one per business type first, so the row shows variety
    var rows = itemsIn(domain), picks = [], seen = {};
    rows.forEach(function (x) { if (picks.length < PREVIEW_PER_DOMAIN && !seen[x.item.category]) { seen[x.item.category] = 1; picks.push(x); } });
    rows.forEach(function (x) { if (picks.length < PREVIEW_PER_DOMAIN && picks.indexOf(x) < 0) picks.push(x); });
    return picks;
  }
  function popIn() {
    $$(".card", grid).forEach(function (c, n) { c.classList.add("pop"); c.style.animationDelay = Math.min(n * 40, 400) + "ms"; });
  }
  function domainNav(current) {          // the 6 domain pages, as real links
    return DOMAIN_LIST.map(function (d) {
      var on = current && d.name === current.name;
      return '<a class="filter-btn domain-btn' + (on ? " active" : "") + '" href="' + pageURL(d) + '"' + (on ? ' aria-current="page"' : "") + ">" +
        esc(d.name) + ' <span class="n">' + itemsIn(d).length + "</span></a>";
    }).join("");
  }

  // Home page, or showcase.html without a valid ?d=: 3 references per domain + "See all"
  function renderOverview() {
    if (filterBar) {
      filterBar.classList.add("has-domains");
      filterBar.innerHTML = '<nav class="filter-row domain-row" aria-label="Showcase pages">' + domainNav(null) + "</nav>";
    }
    var html = "", shown = 0;
    DOMAIN_LIST.forEach(function (d) {
      var all = itemsIn(d); if (!all.length) return;
      html += '<h3 class="domain-heading" data-key="domain:' + esc(d.name) + '">' +
        '<a class="domain-name" href="' + pageURL(d) + '">' + esc(d.name) + "</a>" +
        '<span class="domain-count">' + all.length + " references · " + d.categories.length + " business types</span>" +
        '<a class="domain-all" href="' + pageURL(d) + '">See all ' + all.length + ' <span aria-hidden="true">→</span></a></h3>';
      html += pickPreview(d).map(function (x) { shown++; return cardHTML(x.item, x.idx); }).join("");
    });
    grid.innerHTML = html; popIn();
    if (countEl) countEl.textContent = "A taste of each domain: " + shown + " of " + DATA.length + " reference designs. Open a domain to see all of it.";
  }

  // showcase.html?d=<domain>: one domain, filterable by business type, type headings in "All"
  function renderDomainPage(domain) {
    var params = new URLSearchParams(location.search);
    var activeType = "All";
    domain.categories.forEach(function (c) { if (slug(c) === params.get("type")) activeType = c; });
    var title = $("#pageTitle"), lede = $("#pageLede"), crumb = $("#pageCrumb"), nav = $("#domainNav");
    var all = itemsIn(domain);
    document.title = domain.name + " — Showcase · Unlisted America";
    if (title) title.textContent = domain.name;
    if (crumb) crumb.textContent = domain.name;
    if (lede) lede.textContent = all.length + " reference designs across " + domain.categories.length + " business types. Every one is a reference by its credited studio, not our work.";
    if (nav) nav.innerHTML = domainNav(domain);

    if (filterBar) {
      filterBar.classList.add("has-domains");
      filterBar.innerHTML = '<div class="filter-row domain-row type-row" role="group" aria-label="Business types in ' + esc(domain.name) + '">' +
        '<button type="button" class="filter-btn" data-filter="All">All <span class="n">' + all.length + "</span></button>" +
        domain.categories.map(function (c) {
          return '<button type="button" class="filter-btn" data-filter="' + esc(c) + '">' + esc(c) +
            ' <span class="n">' + all.filter(function (x) { return x.item.category === c; }).length + "</span></button>";
        }).join("") + "</div>";
      filterBar.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest(".filter-btn") : null;
        if (!btn) return;
        activeType = btn.getAttribute("data-filter");
        draw();
        // keep the address shareable: showcase.html?d=food-drink&type=food-trucks
        var url = pageURL(domain, activeType === "All" ? null : activeType);
        if (history.replaceState) history.replaceState(null, "", url);
      });
    }
    function draw() {
      $$(".filter-btn", filterBar).forEach(function (b) {
        var on = b.getAttribute("data-filter") === activeType;
        b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on));
      });
      var html = "", shown = 0;
      domain.categories.forEach(function (c) {
        if (activeType !== "All" && c !== activeType) return;
        var rows = all.filter(function (x) { return x.item.category === c; });
        if (!rows.length) return;
        if (activeType === "All") {
          html += '<h3 class="domain-heading type-heading" data-key="type:' + esc(c) + '"><span class="domain-name">' + esc(c) +
            '</span><span class="domain-count">' + rows.length + " reference" + (rows.length === 1 ? "" : "s") + "</span></h3>";
        }
        html += rows.map(function (x) { shown++; return cardHTML(x.item, x.idx); }).join("");
      });
      grid.innerHTML = html; popIn();
      if (countEl) countEl.textContent = activeType === "All"
        ? "Showing all " + shown + " reference designs in " + domain.name + "."
        : "Showing " + shown + " reference designs for " + activeType + ".";
    }
    draw();
  }

  if (grid) {
    var isPage = document.body.getAttribute("data-page") === "showcase";
    var wanted = isPage ? new URLSearchParams(location.search).get("d") : null;
    var current = null;
    DOMAIN_LIST.forEach(function (d) { if (slug(d.name) === wanted) current = d; });
    if (current) renderDomainPage(current); else renderOverview();
    // an unknown ?d= (old or mistyped link) shows the overview; drop the bad address too
    if (isPage && wanted && !current && history.replaceState) history.replaceState(null, "", location.pathname);
  }

  /* ---------- Lightbox ---------- */
  var lightbox = $("#lightbox"), lbBody = $("#lbBody"), lastFocus = null;
  function openLightbox(item) {
    if (!lightbox || !lbBody) return;
    lastFocus = document.activeElement;
    var bullets = (item.teardown || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    var tags = (item.styles || []).map(function (s) { return '<span class="tag">' + esc(s) + "</span>"; }).join("");
    lbBody.innerHTML = panelHTML(item, true) +
      '<div class="lightbox-body"><span class="chip chip-ref">Reference</span>' +
      '<h3 id="lbTitle">' + esc(item.name) + "</h3>" +
      '<p class="credit">' + creditLine(item) + " · " + esc(item.category) + "</p>" +
      '<div class="tags">' + tags + "</div>" +
      "<p><strong>Why this works</strong></p><ul>" + bullets + "</ul>" +
      '<div class="lb-actions"><a class="btn btn-ink" href="' + esc(item.url) + '" target="_blank" rel="noopener">Visit site ↗</a>' +
      '<button type="button" class="btn btn-red" data-want="' + esc(item.name) + '" data-cat="' + esc(item.category) + '">I want one like this →</button></div></div>';
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    var close = $("#lbClose"); if (close) close.focus();
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (grid) {
    grid.addEventListener("click", function (e) {
      if (e.target.closest && (e.target.closest(".want-btn") || e.target.closest(".visit-link"))) return;
      var card = e.target.closest ? e.target.closest(".card") : null;
      if (card) openLightbox(DATA[Number(card.getAttribute("data-idx"))]);
    });
    grid.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var card = e.target.closest ? e.target.closest(".card") : null;
      if (card && e.target === card) { e.preventDefault(); openLightbox(DATA[Number(card.getAttribute("data-idx"))]); }
    });
  }
  var lbClose = $("#lbClose"), lbBackdrop = $("#lbBackdrop");
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbBackdrop) lbBackdrop.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });

  /* ---------- Form + prefill ---------- */
  var form = $("#previewForm"), typeSelect = $("#f-type"), msgField = $("#f-message");
  if (typeSelect) {
    CATEGORIES.forEach(function (c) {
      var o = document.createElement("option"); o.value = c; o.textContent = c; typeSelect.appendChild(o);
    });
    var other = document.createElement("option"); other.value = "Something else"; other.textContent = "Something else";
    typeSelect.appendChild(other);
  }
  function prefill(name, cat) {
    // [B] no form on this page (showcase.html): carry the choice to the form on the home page
    if (!form) {
      location.href = "index.html?want=" + encodeURIComponent(name) + "&cat=" + encodeURIComponent(cat) + "#preview";
      return;
    }
    if (typeSelect && CATEGORIES.indexOf(cat) >= 0) typeSelect.value = cat;
    if (msgField) msgField.value = "I liked the " + name + " reference in " + cat + " — make mine feel like that.";
    closeLightbox();
    var target = $("#preview");
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth" });
    var nameField = $("#f-name");
    if (nameField) setTimeout(function () { nameField.focus({ preventScroll: true }); }, 450);
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-want]") : null;
    if (btn) prefill(btn.getAttribute("data-want"), btn.getAttribute("data-cat"));
  });
  // [B] arriving from a showcase page: index.html?want=<name>&cat=<type>#preview
  (function () {
    var p = new URLSearchParams(location.search);
    if (!form || !p.get("want")) return;
    prefill(p.get("want"), p.get("cat") || "");
    if (history.replaceState) history.replaceState(null, "", location.pathname + "#preview");  // tidy the address
    // the smooth scroll started above runs while the page is still being built and gets lost;
    // jump again once fonts, images and the other scripts have settled
    window.addEventListener("load", function () {
      var t = $("#preview");
      if (t) t.scrollIntoView({ behavior: "instant", block: "start" });  // "auto" would follow html{scroll-behavior:smooth}
    });
  })();
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("#formError");
      var required = ["f-name", "f-business", "f-city", "f-phone", "f-type"];
      var missing = required.filter(function (id) {
        var el = document.getElementById(id);
        return !el || !String(el.value || "").trim();
      });
      if (missing.length) {
        if (err) { err.textContent = "Please fill in the starred fields so we can design your preview."; err.hidden = false; }
        var first = document.getElementById(missing[0]);
        if (first) first.focus();
        return;
      }
      if (err) err.hidden = true;
      /* Web3Forms: JSON POST to api.web3forms.com/submit.
         Success is shown ONLY after Web3Forms confirms (success:true) —
         never claim a lead arrived when it did not. */
      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      var payload = {};
      new FormData(form).forEach(function (v, k) { payload[k] = v; });
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || data.success !== true) throw new Error("form post failed: " + res.status);
        });
      }).then(function () {
        form.hidden = true;
        var success = $("#formSuccess");
        if (success) { success.hidden = false; success.focus(); }
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.textContent = "Send my free preview request"; }
        if (err) {
          err.textContent = "That didn't go through — please try again, or message us on WhatsApp at +91 70883 43390 and we'll pick it up there.";
          err.hidden = false;
        }
      });
    });
  }


  /* ---------- Featured standards (Winners slot) + Collections ---------- */
  var featuredGrid = $("#featuredGrid");
  if (featuredGrid) {
    var picks = DATA.filter(function (d) { return d.featured; }).slice(0, 3);
    if (picks.length < 3) picks = picks.concat(DATA.filter(function (d) { return picks.indexOf(d) < 0; }).slice(0, 3 - picks.length));
    featuredGrid.innerHTML = picks.map(function (item) { return cardHTML(item, DATA.indexOf(item)); }).join("");
  }
  /* ---------- [C] Collections: links into the domain pages ---------- */
  var collectionsGrid = $("#collectionsGrid");
  if (collectionsGrid) {
    collectionsGrid.innerHTML = CATEGORIES.map(function (c) {
      var n = DATA.filter(function (d) { return d.category === c; }).length, d = domainOf(c);
      return '<a class="collection-row" data-collection="' + esc(c) + '" href="' + (d ? pageURL(d, c) : PAGE) + '">' +
        '<span class="c-name">' + esc(c) + '</span>' +
        '<span class="c-count">' + n + ' reference designs</span>' +
        '<span class="c-arrow" aria-hidden="true">→</span></a>';
    }).join("");
  }
  /* Lightbox from featured grid too */
  if (featuredGrid) {
    featuredGrid.addEventListener("click", function (e) {
      if (e.target.closest && (e.target.closest(".want-btn") || e.target.closest(".visit-link"))) return;
      var card = e.target.closest ? e.target.closest(".card") : null;
      if (card) openLightbox(DATA[Number(card.getAttribute("data-idx"))]);
    });
  }

  /* ---------- Quiz ---------- */
  var QUESTIONS = [
    { q: "Does your business have its own website?", fix: "No website means Google has almost nothing to show when nearby customers search for you." },
    { q: "When you Google your business name + city, do you show up on the first page?", fix: "If you can't find yourself, new customers can't either — a website built for search fixes that." },
    { q: "Can customers see your menu or services online, without calling?", fix: "People decide before they arrive. A menu or service list online turns browsers into buyers." },
    { q: "Can customers book, order, or get directions online in one tap?", fix: "Every extra step loses people. One-tap call, booking and directions keep them moving toward you." },
    { q: "Are your hours and location correct on Google Maps?", fix: "Wrong hours send customers to a locked door — and to your competitor next time." },
    { q: "Do your best reviews live somewhere besides Facebook?", fix: "Your five-star proof deserves a home you own, front and center on your homepage." }
  ];
  var qStep = $("#quizStep"), qText = $("#quizQuestion"), qBar = $("#quizBar"),
      qYes = $("#quizYes"), qNo = $("#quizNo"), qResult = $("#quizResult"), qActions = $(".quiz-actions");
  var qi = 0, answers = [];
  function renderQuestion() {
    if (!qText) return;
    if (qi >= QUESTIONS.length) return renderResult();
    qStep.textContent = "Question " + (qi + 1) + " of " + QUESTIONS.length;
    qText.textContent = QUESTIONS[qi].q;
    if (qBar) qBar.style.width = (qi / QUESTIONS.length * 100) + "%";
  }
  function renderResult() {
    var yes = answers.filter(Boolean).length;
    var findings = QUESTIONS.filter(function (_, i) { return !answers[i]; }).slice(0, 3);
    var headline = yes === 6 ? "You're listed — and it shows."
      : yes >= 4 ? "Mostly visible, with gaps worth fixing."
      : yes >= 2 ? "Half-hidden. Customers are missing you."
      : "You're unlisted. Let's fix that.";
    if (qBar) qBar.style.width = "100%";
    if (qStep) qStep.textContent = "Your result";
    if (qText) qText.textContent = headline;
    if (qActions) qActions.hidden = true;
    if (qResult) {
      qResult.innerHTML = '<p class="score">' + yes + " / 6</p>" +
        (findings.length
          ? "<p>Here's what's costing you customers:</p><ul>" + findings.map(function (f) { return "<li>" + esc(f.fix) + "</li>"; }).join("") + "</ul>"
          : "<p>Strong presence. A sharper homepage can still turn more of that visibility into bookings and orders.</p>") +
        '<a class="btn btn-red" href="#preview">Get my free preview</a> ' +
        '<button type="button" class="btn btn-ghost" id="quizRestart">Retake the check</button>';
      qResult.hidden = false;
      var restart = $("#quizRestart");
      if (restart) restart.addEventListener("click", function () {
        qi = 0; answers = []; qResult.hidden = true;
        if (qActions) qActions.hidden = false;
        renderQuestion();
      });
    }
  }
  function answer(v) { answers[qi] = v; qi++; renderQuestion(); }
  if (qYes) qYes.addEventListener("click", function () { answer(true); });
  if (qNo) qNo.addEventListener("click", function () { answer(false); });
  renderQuestion();

  /* ---------- Before/after ---------- */
  var baRange = $("#baRange"), baAfter = $("#baAfter"), baHandle = $("#baHandle");
  function setBA(v) {
    if (baAfter) baAfter.style.clipPath = "inset(0 0 0 " + v + "%)";
    if (baHandle) baHandle.style.left = v + "%";
  }
  if (baRange) {
    baRange.addEventListener("input", function () { setBA(Number(baRange.value)); });
    setBA(Number(baRange.value || 50));
  }

  /* ---------- Reveal + WhatsApp float ---------- */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }
  var wa = $("#waFloat");
  function onScroll() {
    if (wa) wa.classList.toggle("show", (window.scrollY || 0) > 420);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
