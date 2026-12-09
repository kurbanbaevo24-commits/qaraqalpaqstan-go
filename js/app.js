/* =========================================================
   BAS BET (app.js)
   Menyu, til, hero, kategoriya tabları, kartochkalar,
   "Tolıǵıraq" oynası hám ulıwma járdemshi funkciyalar.
   Basqa fayllar (map.js, navigation.js) "App" obyektin paydalanadı.
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const App = {
    places: [],          // jarıyalanǵan orınlar
    userPos: null,       // {lat, lng} — paydalanıwshı ornı
    category: "all",     // tańlanǵan kategoriya
    currentDetail: null,

    /* ---- Aralıq (metr) — haversine formulası ---- */
    dist(a, b) {
      const R = 6371000, toR = Math.PI / 180;
      const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
      const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
      return 2 * R * Math.asin(Math.sqrt(x));
    },
    /* 1234 → "1,2 km", 340 → "340 m" */
    fmtDist(m) {
      if (m == null || isNaN(m)) return "—";
      if (m < 1000) return Math.max(0, Math.round(m / 10) * 10) + " m";
      const km = m / 1000;
      return (km < 10 ? km.toFixed(1) : Math.round(km)).toString().replace(".", ",") + " km";
    },
    /* HTML'ge qáwipsiz tekst qoyıw */
    esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    },
    catBadge(cat) {
      return `<i style="--c:${ICONS.COLORS[cat]}">${ICONS.glyph(cat, 14)}</i>`;
    },
    placeDist(p) {
      return App.userPos ? App.dist(App.userPos, p) : null;
    },

    /* ---- Qısqa xabar (toast) ---- */
    toast(msg, ms = 3200) {
      const t = $("#toast");
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(t._timer);
      t._timer = setTimeout(() => t.classList.remove("show"), ms);
    },

    /* ---- Paydalanıwshı ornı ózgergende ---- */
    // source: "gps" (GPS arqalı) yamasa "manual" (kartanı basıp belgilengen)
    userPosSource: null,
    setUserPos(pos, source) {
      App.userPos = pos;
      if (source) App.userPosSource = source;
      document.dispatchEvent(new CustomEvent("userpos", { detail: pos }));
    }
  };
  window.App = App;

  /* ================= TIL ================= */
  function markLang() {
    $$(".lang-switch button").forEach((b) => b.classList.toggle("active", b.dataset.lang === I18N.lang));
  }
  $$(".lang-switch button").forEach((b) => b.addEventListener("click", () => I18N.set(b.dataset.lang)));
  document.addEventListener("langchange", () => {
    markLang();
    renderTabs();
    renderCards();
    if (App.currentDetail) App.openDetail(App.currentDetail);
  });

  /* ================= MENYU ================= */
  const burger = $("#burger"), nav = $("#mainNav");
  burger.addEventListener("click", () => {
    burger.classList.toggle("open");
    nav.classList.toggle("open");
  });
  $$("#mainNav a").forEach((a) => a.addEventListener("click", () => { burger.classList.remove("open"); nav.classList.remove("open"); }));
  window.addEventListener("scroll", () => $(".topbar").classList.toggle("scrolled", window.scrollY > 10), { passive: true });

  /* ================= NOQATLÍ DÚNYA KARTASÍ ================= */
  // Hár qatar = 6° keńlik (78° dan -54° qa shekem), hár baǵana = 5,625° uzınlıq.
  // Sanlar — qurǵaqlıq bar baǵanalar aralıǵı [baslanıw, aqır].
  const WORLD = [
    [[14, 19], [21, 28], [34, 34], [42, 51]],
    [[4, 7], [10, 19], [22, 28], [35, 37], [41, 63]],
    [[3, 7], [7, 21], [23, 26], [29, 29], [34, 37], [37, 63]],
    [[4, 7], [8, 20], [33, 37], [37, 61]],
    [[9, 21], [31, 31], [32, 39], [39, 56], [60, 60]],
    [[9, 20], [31, 40], [40, 55]],
    [[10, 19], [30, 32], [33, 37], [37, 40], [41, 55], [57, 57]],
    [[11, 18], [31, 33], [38, 42], [42, 53], [56, 57]],
    [[11, 17], [30, 37], [38, 41], [44, 53]],
    [[12, 14], [29, 38], [39, 42], [44, 47], [49, 53]],
    [[14, 16], [18, 18], [29, 39], [39, 41], [45, 46], [48, 51], [53, 53]],
    [[16, 16], [29, 39], [40, 41], [45, 45], [49, 51], [53, 53]],
    [[18, 22], [30, 40], [46, 46], [49, 53]],
    [[18, 23], [33, 39], [49, 56]],
    [[18, 25], [34, 39], [50, 56], [57, 58]],
    [[18, 25], [34, 39], [40, 40], [55, 57]],
    [[19, 24], [34, 38], [40, 40], [53, 58]],
    [[19, 24], [34, 38], [52, 59]],
    [[19, 23], [35, 37], [52, 59]],
    [[19, 21], [56, 58], [63, 63]],
    [[19, 20], [57, 57], [62, 62]],
    [[19, 20]],
    [[19, 19]]
  ];
  function drawWorld() {
    const svg = $("#worldDots");
    const step = 12, cols = 64, rows = WORLD.length;
    svg.setAttribute("viewBox", `0 0 ${cols * step} ${rows * step}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    let s = "";
    WORLD.forEach((ranges, r) => ranges.forEach(([a, b]) => {
      for (let c = a; c <= b; c++) s += `<circle cx="${c * step + 6}" cy="${r * step + 6}" r="3.3"/>`;
    }));
    // Qaraqalpaqstan ornı (~43° keńlik, 59° uzınlıq)
    const x = ((59 + 180) / 5.625) * step, y = ((78 - 43) / 6) * step + 6;
    s += `<circle class="here-ring" cx="${x}" cy="${y}" r="7"/><circle class="here" cx="${x}" cy="${y}" r="5.5"/>`;
    svg.innerHTML = s;
  }

  /* Qarańǵı bloktaǵı juldızlar */
  function drawStars() {
    const g = $("#stars");
    let s = "";
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * 1200, y = Math.random() * 240, r = Math.random() * 1.4 + 0.3;
      s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" style="animation-delay:${(Math.random() * 3).toFixed(2)}s;opacity:${(0.4 + Math.random() * 0.6).toFixed(2)}"/>`;
    }
    g.innerHTML = s;
  }

  /* ================= HERO SÚWRETLERI ================= */
  function heroImages() {
    // Hár kategoriyadan bir orın tańlaymız (súwret júklengen bolsa — sol súwret)
    const pick = (cat, fallbackSeed) => App.places.find((p) => p.category === cat && p.image) || App.places.find((p) => p.category === cat) || { category: cat, id: fallbackSeed };
    $("#heroImg1").src = ICONS.image(pick("sacred", "h1"));
    $("#heroImg2").src = ICONS.image(pick("fortress", "h2"));
    $("#heroImg3").src = ICONS.image(pick("nature", "h3"));
    $("#statPlaces").textContent = App.places.length;
  }

  /* ================= KATEGORIYA TABLARÍ ================= */
  function renderTabs() {
    const cats = ["all"].concat(ICONS.CATS);
    $("#catTabs").innerHTML = cats.map((c) => {
      const n = c === "all" ? App.places.length : App.places.filter((p) => p.category === c).length;
      const icon = c === "all"
        ? '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
        : ICONS.glyph(c, 18);
      return `<button class="tab ${App.category === c ? "active" : ""}" role="tab" aria-selected="${App.category === c}" data-cat="${c}" style="--tc:${ICONS.COLORS[c] || "var(--accent)"}">${icon}<span>${I18N.t("cat." + c)}</span><span class="count">${n}</span></button>`;
    }).join("");
  }
  $("#catTabs").addEventListener("click", (e) => {
    const b = e.target.closest(".tab");
    if (!b) return;
    App.category = b.dataset.cat;
    renderTabs();
    renderCards();
  });
  // Footerdegi kategoriya siltemeleri
  $$("[data-cat-link]").forEach((a) => a.addEventListener("click", () => {
    App.category = a.dataset.catLink; renderTabs(); renderCards();
  }));

  /* ================= KARTOCHKALAR ================= */
  function sortedPlaces(list) {
    if (!App.userPos) return list;
    return list.slice().sort((a, b) => App.placeDist(a) - App.placeDist(b));
  }
  function renderCards() {
    const list = sortedPlaces(App.places.filter((p) => App.category === "all" || p.category === App.category));
    if (!list.length) {
      $("#cards").innerHTML = `<div class="cards-empty">${I18N.t("places.empty")}</div>`;
      return;
    }
    $("#cards").innerHTML = list.map((p, i) => {
      const d = App.placeDist(p);
      return `<article class="place-card" data-id="${p.id}" style="animation-delay:${i * 60}ms" tabindex="0">
        <div class="pc-media">
          <img src="${ICONS.image(p)}" alt="${App.esc(I18N.pick(p.name))}" loading="lazy">
          <span class="pc-cat">${App.catBadge(p.category)}<span>${I18N.t("cat." + p.category)}</span></span>
          ${d != null ? `<span class="pc-dist">${App.fmtDist(d)}</span>` : ""}
          <span class="pc-go" data-go="${p.id}" title="${I18N.t("btn.go")}">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2 4 20l8-4 8 4z" fill="currentColor"/></svg>
          </span>
        </div>
        <div class="pc-body">
          <h3>${App.esc(I18N.pick(p.name))}</h3>
          <p><svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 2c-3.9 0-7 3-7 6.8C5 14 12 22 12 22s7-8 7-13.2C19 5 15.9 2 12 2zm0 9.3a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg>${App.esc(I18N.pick(p.district))}</p>
        </div>
      </article>`;
    }).join("");
  }
  $("#cards").addEventListener("click", (e) => {
    const card = e.target.closest(".place-card");
    if (!card) return;
    const p = App.places.find((x) => x.id === card.dataset.id);
    if (e.target.closest("[data-go]")) return window.Nav && Nav.start(p);
    App.openDetail(p);
  });
  $("#cards").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("place-card")) e.target.click();
  });
  App.renderCards = renderCards;

  /* ================= "TOLÍǴÍRAQ" OYNASÍ ================= */
  const modal = $("#detailModal");
  App.openDetail = function (p) {
    if (!p) return;
    App.currentDetail = p;
    $("#detailImg").src = ICONS.image(p);
    $("#detailImg").alt = I18N.pick(p.name);
    $("#detailCat").innerHTML = App.catBadge(p.category) + I18N.t("cat." + p.category);
    $("#detailTitle").textContent = I18N.pick(p.name);
    $("#detailDistrict").textContent = I18N.pick(p.district);
    $("#detailPeriod").textContent = I18N.pick(p.period);
    $("#detailHistory").textContent = I18N.pick(p.history);
    $("#detailSource").textContent = p.source || "—";
    const d = App.placeDist(p);
    $("#detailDistWrap").hidden = d == null;
    $("#detailDist").textContent = App.fmtDist(d);
    if (modal.hidden) {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      setTimeout(() => $(".modal-x", modal).focus(), 50);
    }
  };
  App.closeDetail = function () {
    modal.hidden = true;
    App.currentDetail = null;
    if (!document.body.classList.contains("navigating")) document.body.style.overflow = "";
  };
  modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) App.closeDetail(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) App.closeDetail(); });
  $("#detailGo").addEventListener("click", () => { const p = App.currentDetail; App.closeDetail(); Nav.start(p); });
  $("#detailReport").addEventListener("click", () => {
    const p = App.currentDetail; App.closeDetail();
    window.Report && Report.prefill(p);
  });

  /* Paydalanıwshı ornı anıqlanǵanda — kartochkalardı aralıq boyınsha tártiplew */
  document.addEventListener("userpos", renderCards);

  /* ================= ISKE TÚSIRIW ================= */
  async function start() {
    I18N.apply();
    markLang();
    drawWorld();
    drawStars();
    $("#year").textContent = new Date().getFullYear();
    renderTabs();
    try {
      await DB.init();
      App.places = await DB.getPlaces(false);
    } catch (e) {
      console.error(e);
      App.toast("Maǵlıwmatlardı júklew múmkin bolmadı");
    }
    heroImages();
    renderTabs();
    renderCards();
    document.dispatchEvent(new CustomEvent("places:ready"));
  }
  // Barlıq skriptler (map.js, navigation.js...) júklengennen keyin baslaymız
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start, 0);
})();
