/* =========================================================
   KARTA (map.js) — Leaflet + OpenStreetMap
   Belgiler, legend, popup, orınlar dizimi, izlew,
   "Meniń ornım" (GPS) hám kartanı basıp ornın belgilew.
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);

  /* ---- Kartanı jaratıw ---- */
  const map = L.map("map", { zoomControl: false, scrollWheelZoom: false }).setView([42.4, 60.3], 8);
  L.control.zoom({ position: "topright" }).addTo(map); // shep joqarıda navigaciya paneli turadı
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  // Tıshqan dóńgelegi menen úlkeytiw — tek karta basılǵannan keyin (bet aylanıwına kesent bermesin)
  map.on("click focus", () => map.scrollWheelZoom.enable());
  map.getContainer().addEventListener("mouseleave", () => map.scrollWheelZoom.disable());

  const markers = {};      // id → Leaflet belgisi
  let userMarker = null;
  let pickMode = false;    // kartanı basıp ornın belgilew rejimi
  let pickCallbacks = [];

  /* ---- Legend (belgiler túsindirmesi) ---- */
  const legend = L.control({ position: "bottomleft" });
  legend.onAdd = function () {
    this._div = L.DomUtil.create("div", "legend");
    L.DomEvent.disableClickPropagation(this._div);
    this.update();
    return this._div;
  };
  legend.update = function () {
    if (!this._div) return;
    this._div.innerHTML = `<b>${I18N.t("map.legend")}</b>` + ICONS.CATS.map((c) =>
      `<div><i style="--c:${ICONS.COLORS[c]}">${ICONS.glyph(c, 16)}</i>${I18N.t("cat." + c)}</div>`).join("");
  };
  legend.addTo(map);

  /* ---- Popup mazmunı ---- */
  function popupHtml(p) {
    return `<img class="pop-img" src="${ICONS.image(p)}" alt="">
      <div class="pop-body" style="--c:${ICONS.COLORS[p.category]}">
        <span class="pop-cat">${I18N.t("cat." + p.category)}</span>
        <h4>${App.esc(I18N.pick(p.name))}</h4>
        <p>${App.esc(I18N.pick(p.period))}</p>
        <div class="pop-actions">
          <button class="btn btn-ghost" data-act="details" data-id="${p.id}">${I18N.t("btn.details")}</button>
          <button class="btn btn-accent" data-act="go" data-id="${p.id}">${I18N.t("btn.go")}</button>
        </div>
      </div>`;
  }

  /* ---- Belgilerdi sızıw ---- */
  function renderMarkers() {
    Object.values(markers).forEach((m) => m.remove());
    App.places.forEach((p) => {
      const icon = L.divIcon({ className: "pin-icon", html: ICONS.markerHtml(p.category), iconSize: [44, 54], iconAnchor: [22, 52], popupAnchor: [0, -48] });
      const m = L.marker([p.lat, p.lng], { icon, title: I18N.pick(p.name), riseOnHover: true })
        .bindPopup(() => popupHtml(p), { maxWidth: 260, minWidth: 250 })
        .addTo(map);
      m.on("popupopen", () => highlight(p.id));
      markers[p.id] = m;
    });
  }

  // Popup ishindegi túymeler
  map.getContainer().addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const p = App.places.find((x) => x.id === b.dataset.id);
    map.closePopup();
    if (b.dataset.act === "details") App.openDetail(p);
    else Nav.start(p);
  });

  /* ---- Orınlar dizimi (shep tárepte) ---- */
  function renderList() {
    const q = ($("#searchInput").value || "").trim().toLowerCase();
    let list = App.places.filter((p) => !q || ["qq", "uz", "ru", "en"].some((l) => (p.name[l] || "").toLowerCase().includes(q)) || I18N.pick(p.district).toLowerCase().includes(q));
    if (App.userPos) list.sort((a, b) => App.placeDist(a) - App.placeDist(b));
    $("#sortedHint").hidden = !App.userPos;
    $("#placeList").innerHTML = list.map((p, i) => {
      const d = App.placeDist(p);
      return `<li data-id="${p.id}">
        <img src="${ICONS.image(p)}" alt="" loading="lazy">
        <div><div class="pl-name">${App.esc(I18N.pick(p.name))}</div>
          <div class="pl-sub" style="--c:${ICONS.COLORS[p.category]}"><i></i>${App.esc(I18N.pick(p.district))}</div></div>
        ${d != null ? `<span class="pl-dist ${i === 0 ? "near" : ""}">${App.fmtDist(d)}</span>` : ""}
      </li>`;
    }).join("") || `<li style="display:block;color:var(--muted)">${I18N.t("places.empty")}</li>`;
  }
  $("#searchInput").addEventListener("input", renderList);
  $("#placeList").addEventListener("click", (e) => {
    const li = e.target.closest("li[data-id]");
    if (!li) return;
    const m = markers[li.dataset.id];
    if (!m) return;
    if (window.innerWidth <= 960) document.getElementById("mapWrap").scrollIntoView({ behavior: "smooth", block: "center" });
    map.flyTo(m.getLatLng(), 13, { duration: 0.8 });
    setTimeout(() => m.openPopup(), 850);
  });
  function highlight(id) {
    document.querySelectorAll("#placeList li").forEach((li) => li.classList.toggle("active", li.dataset.id === id));
  }

  /* ---- Paydalanıwshı belgisi ---- */
  const ME_HTML = `<div class="me"><span class="me-dot"></span>
    <svg class="me-arrow" viewBox="0 0 38 38"><circle cx="19" cy="19" r="16" fill="#2578eb" stroke="#fff" stroke-width="3"/><path d="M19 8.5l7 17-7-4-7 4z" fill="#fff"/></svg></div>`;
  function setUserMarker(pos, opts = {}) {
    if (!userMarker) {
      userMarker = L.marker([pos.lat, pos.lng], {
        icon: L.divIcon({ className: "me-icon", html: ME_HTML, iconSize: [26, 26], iconAnchor: [13, 13] }),
        zIndexOffset: 1000, interactive: false
      }).addTo(map);
    } else {
      userMarker.setLatLng([pos.lat, pos.lng]);
    }
    const el = userMarker.getElement() && userMarker.getElement().querySelector(".me");
    if (el) {
      el.classList.toggle("nav", !!opts.nav);
      if (opts.heading != null) el.querySelector(".me-arrow").style.transform = `rotate(${opts.heading}deg)`;
    }
  }

  /* ---- Kartada qısqa kórsetpe ---- */
  function showHint(text) {
    const h = $("#mapHint");
    h.textContent = text;
    h.hidden = !text;
  }

  /* ---- Ornın anıqlaw: aldın GPS, bolmasa kartanı basıw ---- */
  function requestLocation(onDone) {
    const btn = $("#locateBtn");
    const label = btn.querySelector("span");
    if (!navigator.geolocation) {
      App.toast(I18N.t("map.noGeo"));
      return startPick(onDone);
    }
    btn.disabled = true;
    label.textContent = I18N.t("map.locating");
    navigator.geolocation.getCurrentPosition(
      (g) => {
        btn.disabled = false; label.textContent = I18N.t("map.locate");
        const pos = { lat: g.coords.latitude, lng: g.coords.longitude };
        App.setUserPos(pos, "gps");
        App.toast(I18N.t("map.found"));
        onDone && onDone(pos);
      },
      () => {
        btn.disabled = false; label.textContent = I18N.t("map.locate");
        App.toast(I18N.t("map.pickHint"), 5000);
        startPick(onDone);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }
  function startPick(onDone) {
    pickMode = true;
    if (onDone) pickCallbacks.push(onDone);
    map.getContainer().style.cursor = "crosshair";
    showHint("📍 " + I18N.t("map.pickNow"));
    document.getElementById("mapWrap").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  map.on("click", (e) => {
    if (!pickMode) return;
    pickMode = false;
    map.getContainer().style.cursor = "";
    showHint("");
    const pos = { lat: e.latlng.lat, lng: e.latlng.lng };
    App.setUserPos(pos, "manual");
    const cbs = pickCallbacks; pickCallbacks = [];
    cbs.forEach((cb) => cb(pos));
  });

  $("#locateBtn").addEventListener("click", () => requestLocation((pos) => {
    // Paydalanıwshı hám eń jaqın orındı birge kórsetiw
    const nearest = App.places.slice().sort((a, b) => App.dist(pos, a) - App.dist(pos, b))[0];
    if (nearest) map.flyToBounds(L.latLngBounds([pos, [nearest.lat, nearest.lng]]).pad(0.3), { duration: 0.9 });
    else map.flyTo([pos.lat, pos.lng], 12);
  }));

  /* ---- Waqıyalar ---- */
  document.addEventListener("places:ready", () => {
    renderMarkers();
    renderList();
    if (App.places.length) map.fitBounds(L.latLngBounds(App.places.map((p) => [p.lat, p.lng])).pad(0.15));
  });
  document.addEventListener("userpos", (e) => {
    if (!window.Nav || !Nav.active) setUserMarker(e.detail);
    renderList();
  });
  document.addEventListener("langchange", () => {
    legend.update();
    renderMarkers();
    renderList();
    if ($("#locateBtn span")) $("#locateBtn span").textContent = I18N.t("map.locate");
    if (pickMode) showHint("📍 " + I18N.t("map.pickNow"));
  });

  /* Basqa fayllar ushın */
  window.MapView = { map, setUserMarker, requestLocation, showHint, markers };
})();
