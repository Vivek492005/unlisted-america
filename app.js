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
  function panelHTML(item) {
    var initial = esc((item.name || "?").trim().charAt(0).toUpperCase());
    return '<div class="panel tint-' + catIndex(item.category) + '" role="img" aria-label="Homepage of ' +
      esc(item.name) + ' by ' + esc(item.credit) + ' — reference design">' +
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

  /* ---------- Showcase (grouped by domain) ----------
     CHANGED from the live app.js: two-level filter (domain → business type) and
     domain headings in the "All" view. cardHTML(), lightbox and prefill are unchanged.
     Needs window.DOMAINS from data/domains.js; without it, it falls back to one flat list. */
  var grid = $("#showcaseGrid"), filterBar = $("#filterBar"), countEl = $("#showcaseCount");
  var activeDomain = "All", activeFilter = "All";

  // Build the domain list; any category not in data/domains.js goes into "More".
  var DOMAIN_LIST = (window.DOMAINS || []).map(function (d) {
    return { name: d.name, categories: d.categories.filter(function (c) { return CATEGORIES.indexOf(c) >= 0; }) };
  }).filter(function (d) { return d.categories.length; });
  var mapped = [].concat.apply([], DOMAIN_LIST.map(function (d) { return d.categories; }));
  var leftover = CATEGORIES.filter(function (c) { return mapped.indexOf(c) < 0; });
  if (leftover.length) DOMAIN_LIST.push({ name: DOMAIN_LIST.length ? "More" : "All business types", categories: leftover });

  function domainOf(cat) {
    for (var i = 0; i < DOMAIN_LIST.length; i++) if (DOMAIN_LIST[i].categories.indexOf(cat) >= 0) return DOMAIN_LIST[i].name;
    return "";
  }
  function countIn(test) { return DATA.filter(function (d) { return test(d.category); }).length; }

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

  function renderGrid() {
    if (!grid) return;
    var shown = 0, html = "";
    var indexed = DATA.map(function (item, idx) { return { item: item, idx: idx }; });
    if (activeDomain === "All") {
      // grouped view: one heading per domain, cards in domain + category order
      DOMAIN_LIST.forEach(function (d) {
        var rows = [];
        d.categories.forEach(function (c) {
          rows = rows.concat(indexed.filter(function (x) { return x.item.category === c; }));
        });
        if (!rows.length) return;
        html += '<h3 class="domain-heading" data-key="domain:' + esc(d.name) + '"><span class="domain-name">' + esc(d.name) +
          '</span> <span class="domain-count">' + rows.length + " references · " + d.categories.length + " business types</span></h3>";
        html += rows.map(function (x) { shown++; return cardHTML(x.item, x.idx); }).join("");
      });
    } else {
      html = indexed.filter(function (x) {
        return domainOf(x.item.category) === activeDomain && (activeFilter === "All" || x.item.category === activeFilter);
      }).map(function (x) { shown++; return cardHTML(x.item, x.idx); }).join("");
    }
    grid.innerHTML = html;
    $$(".card", grid).forEach(function (c, n) {
      c.classList.add("pop");
      c.style.animationDelay = Math.min(n * 40, 400) + "ms";
    });
    if (countEl) {
      var d = DOMAIN_LIST.filter(function (x) { return x.name === activeDomain; })[0];
      countEl.textContent = activeDomain === "All"
        ? "Showing all " + shown + " reference designs across " + CATEGORIES.length + " business types, grouped into " + DOMAIN_LIST.length + " domains."
        : activeFilter === "All"
          ? "Showing " + shown + " reference designs in " + activeDomain + " (" + d.categories.length + " business types)."
          : "Showing " + shown + " reference designs for " + activeFilter + " (" + activeDomain + ").";
    }
  }

  function syncBar() {
    $$(".domain-btn", filterBar).forEach(function (b) {
      var on = b.getAttribute("data-domain") === activeDomain;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    var sub = $(".sub-row", filterBar);
    if (!sub) return;
    sub.hidden = activeDomain === "All";
    sub.setAttribute("aria-label", "Business types in " + activeDomain);
    $$(".filter-btn", sub).forEach(function (b) {
      var f = b.getAttribute("data-filter");
      var inDomain = f === "All" || domainOf(f) === activeDomain;
      b.hidden = !inDomain;                 // hidden, not removed: Collections still clicks these
      var on = f === activeFilter && inDomain;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    var allBtn = $('.sub-row [data-filter="All"]', filterBar);
    if (allBtn) allBtn.innerHTML = "All in " + esc(activeDomain) + ' <span class="n">' + countIn(function (c) { return domainOf(c) === activeDomain; }) + "</span>";
  }

  if (filterBar) {
    filterBar.classList.add("has-domains");
    filterBar.innerHTML =
      '<div class="filter-row domain-row" role="group" aria-label="Browse by domain">' +
        '<button type="button" class="filter-btn domain-btn active" data-domain="All" aria-pressed="true">All <span class="n">' + DATA.length + "</span></button>" +
        DOMAIN_LIST.map(function (d) {
          return '<button type="button" class="filter-btn domain-btn" data-domain="' + esc(d.name) + '" aria-pressed="false">' + esc(d.name) +
            ' <span class="n">' + countIn(function (c) { return d.categories.indexOf(c) >= 0; }) + "</span></button>";
        }).join("") +
      "</div>" +
      '<div class="filter-row sub-row" role="group" aria-label="Business types" hidden>' +
        '<button type="button" class="filter-btn" data-filter="All" aria-pressed="true">All</button>' +
        CATEGORIES.map(function (c) {
          return '<button type="button" class="filter-btn" data-filter="' + esc(c) + '" aria-pressed="false" hidden>' + esc(c) +
            ' <span class="n">' + countIn(function (x) { return x === c; }) + "</span></button>";
        }).join("") +
      "</div>";
    filterBar.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".filter-btn") : null;
      if (!btn) return;
      if (btn.hasAttribute("data-domain")) {
        activeDomain = btn.getAttribute("data-domain");
        activeFilter = "All";
      } else {
        var f = btn.getAttribute("data-filter");
        if (f !== "All") activeDomain = domainOf(f) || activeDomain; // Collections can jump straight to any type
        activeFilter = f;
      }
      syncBar();
      renderGrid();
    });
  }
  renderGrid();

  /* ---------- Lightbox ---------- */
  var lightbox = $("#lightbox"), lbBody = $("#lbBody"), lastFocus = null;
  function openLightbox(item) {
    if (!lightbox || !lbBody) return;
    lastFocus = document.activeElement;
    var bullets = (item.teardown || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    var tags = (item.styles || []).map(function (s) { return '<span class="tag">' + esc(s) + "</span>"; }).join("");
    lbBody.innerHTML = panelHTML(item) +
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
  var collectionsGrid = $("#collectionsGrid");
  if (collectionsGrid) {
    collectionsGrid.innerHTML = CATEGORIES.map(function (c) {
      var n = DATA.filter(function (d) { return d.category === c; }).length;
      return '<button type="button" class="collection-row" data-collection="' + esc(c) + '">' +
        '<span class="c-name">' + esc(c) + '</span>' +
        '<span class="c-count">' + n + ' reference designs</span>' +
        '<span class="c-arrow" aria-hidden="true">→</span></button>';
    }).join("");
    collectionsGrid.addEventListener("click", function (e) {
      var row = e.target.closest ? e.target.closest("[data-collection]") : null;
      if (!row) return;
      var cat = row.getAttribute("data-collection");
      var btn = filterBar ? filterBar.querySelector('[data-filter="' + cat.replace(/"/g, "") + '"]') : null;
      if (btn) btn.click();
      var target = $("#showcase");
      if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth" });
    });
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
