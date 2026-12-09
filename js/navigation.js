/* =========================================================
   JANDÍ NAVIGACIYA (navigation.js) — taksi qosımshası sıyaqlı
   1) OSRM arqalı eń jaqın avtomobil jolın tabadı hám sızadı
   2) watchPosition menen ornın úzliksiz baqlaydı
   3) Qalǵan aralıq, waqıt, jetip barıw saatı, progress,
      keyingi burılıs hám strelkanı jańalap turadı
   4) Joldan 120 m den kóp shıqsa — jańa jol izleydi
   5) 60 m qalǵanda — "Jetip keldińiz!"
   6) Dawıslı kórsetpe hám "Demo: jolda júriw" rejimi
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);
  const S = window.APP_SETTINGS;
  const map = MapView.map;

  /* ---- Jaǵday (state) ---- */
  let place = null;           // barılatuǵın orın
  let route = null;           // {coords, cum, total, duration, steps, fallback}
  let layers = [];            // kartadaǵı sızıqlar
  let passedLine = null, remainLine = null, connector = null;
  let watchId = null, demoTimer = null, demoAlong = 0;
  let lastPos = null, heading = null, lastAlong = 0, minOff = Infinity;
  let rerouting = false, lastRerouteAt = 0;
  let arrived = false, follow = true, followTimer = null;
  let spoken = {};            // qaysı kórsetpeler aytılǵanın eslew
  let gpsWarned = false;
  let voiceOn = true;
  try { voiceOn = localStorage.getItem("qgo_voice") !== "off"; } catch (e) {}

  /* ================= GEOMETRIYA ================= */
  // Kishi aralıqta jer betin tegis dep esaplaymız (metr)
  function toXY(p, lat0) {
    const k = Math.cos(lat0 * Math.PI / 180);
    return { x: p[1] * 111320 * k, y: p[0] * 110540 };
  }
  // Noqattı marshrut sızıǵına proekciyalaw: eń jaqın noqat, joldan qashıqlıq, júrilgen aralıq
  function project(pos) {
    const c = route.coords, lat0 = pos.lat;
    const P = toXY([pos.lat, pos.lng], lat0);
    let best = { off: Infinity, idx: 0, t: 0 };
    for (let i = 0; i < c.length - 1; i++) {
      const A = toXY(c[i], lat0), B = toXY(c[i + 1], lat0);
      const dx = B.x - A.x, dy = B.y - A.y, len2 = dx * dx + dy * dy;
      let t = len2 ? ((P.x - A.x) * dx + (P.y - A.y) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const X = A.x + t * dx, Y = A.y + t * dy;
      const d = Math.hypot(P.x - X, P.y - Y);
      if (d < best.off - 0.5) best = { off: d, idx: i, t };
    }
    const segLen = route.cum[best.idx + 1] - route.cum[best.idx];
    const a = c[best.idx], b = c[best.idx + 1] || a;
    best.along = route.cum[best.idx] + best.t * segLen;
    best.point = [a[0] + (b[0] - a[0]) * best.t, a[1] + (b[1] - a[1]) * best.t];
    return best;
  }
  // Marshrut boyınsha berilgen aralıqtaǵı noqat (demo ushın)
  function pointAt(along) {
    const c = route.coords, cum = route.cum;
    if (along <= 0) return { lat: c[0][0], lng: c[0][1] };
    if (along >= route.total) { const e = c[c.length - 1]; return { lat: e[0], lng: e[1] }; }
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= along) lo = mid; else hi = mid; }
    const t = (along - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
    return { lat: c[lo][0] + (c[hi][0] - c[lo][0]) * t, lng: c[lo][1] + (c[hi][1] - c[lo][1]) * t };
  }
  // Eki noqat arasındaǵı baǵıt (gradus, 0 = arqa)
  function bearing(a, b) {
    const r = Math.PI / 180;
    const y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r);
    const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r);
    return (Math.atan2(y, x) / r + 360) % 360;
  }
  function cumulative(coords) {
    const cum = [0];
    for (let i = 1; i < coords.length; i++) {
      cum.push(cum[i - 1] + App.dist({ lat: coords[i - 1][0], lng: coords[i - 1][1] }, { lat: coords[i][0], lng: coords[i][1] }));
    }
    return cum;
  }

  /* ================= OSRM ARQALÍ JOL TABÍW ================= */
  async function fetchRoute(from, to) {
    const url = `${S.osrmUrl}${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson&steps=true`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (data.code !== "Ok" || !data.routes || !data.routes.length) throw new Error(data.code);
      const r = data.routes[0];
      const coords = r.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      const cum = cumulative(coords);
      const total = cum[cum.length - 1] || 1;
      // Hár qádem (burılıs) marshruttıń qay jerinde ekenin esaplaymız
      const scale = total / (r.distance || total);
      const steps = [];
      let acc = 0;
      r.legs.forEach((leg) => leg.steps.forEach((st) => {
        steps.push({ cum: acc * scale, type: st.maneuver.type, modifier: st.maneuver.modifier, exit: st.maneuver.exit, name: st.name });
        acc += st.distance;
      }));
      return { coords, cum, total, duration: r.duration, steps, fallback: false };
    } catch (e) {
      // Server islemese — tuwrı sızıq (shama menen 40 km/saat)
      console.warn("OSRM qátesi:", e);
      App.toast(I18N.t("nav.routeError"), 4500);
      const coords = [[from.lat, from.lng], [to.lat, to.lng]];
      const cum = cumulative(coords), total = cum[1] || 1;
      return { coords, cum, total, duration: total / (40 / 3.6), steps: [{ cum: 0, type: "depart" }, { cum: total, type: "arrive" }], fallback: true };
    }
  }

  /* ================= KARTADA SÍZÍW ================= */
  function clearLayers() { layers.forEach((l) => l.remove()); layers = []; }
  function drawRoute() {
    clearLayers();
    const casing = L.polyline(route.coords, { color: "#fff", weight: 12, opacity: 0.9, lineCap: "round", lineJoin: "round" });
    remainLine = L.polyline(route.coords, { color: "#ef6f45", weight: 7, lineCap: "round", lineJoin: "round", dashArray: route.fallback ? "10 12" : null });
    passedLine = L.polyline([], { color: "#a39a8f", weight: 7, opacity: 0.9, lineCap: "round", lineJoin: "round" });
    connector = L.polyline([], { color: "#2578eb", weight: 3, dashArray: "4 8", opacity: 0.8 });
    layers = [casing, remainLine, passedLine, connector];
    layers.forEach((l) => l.addTo(map));
  }

  /* ================= FORMATLAW ================= */
  function fmtTime(sec) {
    const m = Math.max(1, Math.round(sec / 60));
    if (m < 60) return `${m} ${I18N.t("nav.min")}`;
    return `${Math.floor(m / 60)} ${I18N.t("nav.hour")} ${String(m % 60).padStart(2, "0")} ${I18N.t("nav.min")}`;
  }
  function fmtClock(d) { return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
  // Kórsetpe ushın aralıqtı dóńgeleklew: 287 → 300 m
  function roundDist(m) {
    if (m >= 1000) return App.fmtDist(m);
    const step = m > 300 ? 100 : 50;
    return Math.max(step, Math.round(m / step) * step) + " m";
  }

  /* ================= BURÍLÍSLAR ================= */
  const ANGLES = { straight: 0, "slight right": 45, right: 90, "sharp right": 135, uturn: 180, "sharp left": -135, left: -90, "slight left": -45 };
  function actionText(step) {
    if (!step) return I18N.t("man.straight");
    if (step.type === "arrive") return I18N.t("man.arrive");
    if (step.type === "depart") return I18N.t("man.depart");
    if ((step.type === "roundabout" || step.type === "rotary") && step.exit) return I18N.t("man.roundabout", { n: step.exit });
    const mod = step.modifier && ANGLES[step.modifier] != null ? step.modifier : "straight";
    return I18N.t("man." + mod);
  }
  function instruction(step, d) {
    const a = actionText(step);
    const s = d <= 60 ? I18N.t("nav.now", { a }) : I18N.t("nav.in", { d: roundDist(d), a });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function setArrow(step) {
    const el = $("#turnArrow");
    if (step && step.type === "arrive") {
      el.innerHTML = '<svg viewBox="0 0 48 48" width="40" height="40"><path d="M14 42V8M14 9h20l-5 7 5 7H14" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return;
    }
    if (step && (step.type === "roundabout" || step.type === "rotary")) {
      el.innerHTML = '<svg viewBox="0 0 48 48" width="42" height="42"><circle cx="24" cy="26" r="9" fill="none" stroke="#fff" stroke-width="4.5"/><path d="M24 44v-9M31 19l7-9M33 10h5v5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return;
    }
    const angle = step && step.modifier && ANGLES[step.modifier] != null ? ANGLES[step.modifier] : 0;
    el.innerHTML = `<svg viewBox="0 0 48 48" width="44" height="44" style="transform:rotate(${angle}deg)"><path d="M24 40V12M12 22l12-12 12 12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  /* ================= DAWÍSLÍ KÓRSETPE ================= */
  const VOICE_LANG = { qq: "kk-KZ", uz: "uz-UZ", ru: "ru-RU", en: "en-US" };
  function speak(text) {
    if (!voiceOn || !("speechSynthesis" in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const want = VOICE_LANG[I18N.lang];
      const voices = speechSynthesis.getVoices();
      // Qaraqalpaq dawısı bolmasa — qazaq, ózbek yamasa rus dawısın izleymiz
      const order = I18N.lang === "qq" ? ["kk", "uz", "ru"] : [want.slice(0, 2)];
      const v = order.map((p) => voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(p))).find(Boolean);
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = want; }
      u.rate = 1;
      speechSynthesis.speak(u);
    } catch (e) { /* dawıs islemese — únsiz dawam etemiz */ }
  }
  function updateVoiceBtn() {
    $("#voiceBtn").setAttribute("aria-pressed", String(voiceOn));
  }

  /* ================= PANELDI JAŃALAW ================= */
  function update(pos) {
    if (!route || arrived) return;
    lastPos = pos;
    const pr = project(pos);
    minOff = Math.min(minOff, pr.off);

    // Joldan shıǵıp ketse — jańa jol (eń kóbi 10 sekundta bir ret)
    const limit = Math.max(S.offRouteMeters, minOff + S.offRouteMeters);
    if (!route.fallback && pr.off > limit && !rerouting && Date.now() - lastRerouteAt > 10000) {
      reroute(pos);
      return;
    }

    // Qozǵalıs baǵıtı
    if (window._navPrev && App.dist(window._navPrev, pos) > 3) heading = bearing(window._navPrev, pos);
    window._navPrev = pos;

    const along = Math.max(lastAlong - 30, pr.along); // GPS sekiriwinde artqa ketpesin
    lastAlong = along;
    const remaining = Math.max(0, route.total - along);
    const toDest = App.dist(pos, place);

    // Jetip keldi me?
    if (toDest <= S.arriveMeters || remaining <= 25) return onArrive();

    // Sanlar
    const secs = route.duration * (remaining / route.total);
    $("#navDist").textContent = App.fmtDist(remaining);
    $("#navTime").textContent = fmtTime(secs);
    $("#navEta").textContent = fmtClock(new Date(Date.now() + secs * 1000));
    const pct = Math.min(100, Math.round((along / route.total) * 100));
    $("#navBar").style.width = pct + "%";
    $("#navProgress").textContent = I18N.t("nav.progress", { p: pct });

    // Keyingi burılıs
    const idx = route.steps.findIndex((s) => s.cum > along + 8 && s.type !== "depart");
    const step = idx >= 0 ? route.steps[idx] : route.steps[route.steps.length - 1];
    const dStep = Math.max(0, (step ? step.cum : route.total) - along);
    $("#turnDist").textContent = App.fmtDist(dStep);
    $("#turnText").textContent = (step && step.name && step.type !== "arrive" ? step.name + " · " : "") + actionText(step);
    setArrow(step);

    // Dawıs: jańa burılısta hám oǵan jaqınlaǵanda
    if (idx >= 0 && !spoken[idx + "a"]) { spoken[idx + "a"] = true; speak(instruction(step, dStep)); }
    else if (idx >= 0 && dStep < 120 && !spoken[idx + "b"] && step.type !== "arrive") { spoken[idx + "b"] = true; speak(instruction(step, dStep)); }

    // Júrilgen jol — kúl reń, qalǵanı — qızǵısh
    const c = route.coords;
    passedLine.setLatLngs(c.slice(0, pr.idx + 1).concat([pr.point]));
    remainLine.setLatLngs([pr.point].concat(c.slice(pr.idx + 1)));
    connector.setLatLngs(pr.off > 25 ? [[pos.lat, pos.lng], pr.point] : []);

    MapView.setUserMarker(pos, { nav: true, heading });
    if (follow) map.setView([pos.lat, pos.lng], Math.max(map.getZoom(), demoTimer ? 14 : 15), { animate: true, duration: 0.4 });
  }

  async function reroute(pos) {
    rerouting = true;
    lastRerouteAt = Date.now();
    $("#turnText").textContent = I18N.t("nav.rerouting");
    speak(I18N.t("nav.rerouting"));
    route = await fetchRoute(pos, place);
    lastAlong = 0; minOff = Infinity; spoken = {};
    drawRoute();
    rerouting = false;
    update(pos);
  }

  function onArrive() {
    arrived = true;
    stopDemo();
    stopWatch();
    passedLine.setLatLngs(route.coords);
    remainLine.setLatLngs([]);
    connector.setLatLngs([]);
    $("#navBar").style.width = "100%";
    document.querySelector(".nav-turn").hidden = true;
    document.querySelector(".nav-body").hidden = true;
    $("#arrivedText").textContent = I18N.t("nav.arrivedText", { name: I18N.pick(place.name) });
    $("#arrivedBox").hidden = false;
    map.setView([place.lat, place.lng], 16, { animate: true });
    speak(I18N.t("nav.arrived") + " " + I18N.t("nav.arrivedText", { name: I18N.pick(place.name) }));
  }

  /* ================= GPS BAQLAW ================= */
  function startWatch() {
    if (!navigator.geolocation || App.userPosSource === "manual") return; // qolda belgilense — demo arqalı
    watchId = navigator.geolocation.watchPosition(
      (g) => {
        if (demoTimer) return; // demo waqtında haqıyqıy GPS esapqa alınbaydı
        if (g.coords.accuracy > 500) { if (!gpsWarned) { gpsWarned = true; App.toast(I18N.t("nav.gpsLost")); } return; }
        const pos = { lat: g.coords.latitude, lng: g.coords.longitude };
        if (g.coords.heading != null && !isNaN(g.coords.heading)) heading = g.coords.heading;
        App.userPos = pos;
        update(pos);
      },
      () => { if (!gpsWarned) { gpsWarned = true; App.toast(I18N.t("nav.gpsLost")); } },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    );
  }
  function stopWatch() {
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }

  /* ================= DEMO: JOLDA JÚRIW ================= */
  // Belgi marshrut boyınsha óz-ózinen júredi (shama menen 70 sekundta jetedi)
  function startDemo() {
    if (!route || arrived) return;
    demoAlong = lastAlong;
    const speed = Math.min(400, Math.max(14, route.total / 70)); // metr/sekund
    follow = true;
    demoTimer = setInterval(() => {
      demoAlong += speed * 0.2;
      update(pointAt(demoAlong));
    }, 200);
    $("#demoBtn").classList.add("on");
    $("#demoLabel").textContent = I18N.t("nav.demoStop");
  }
  function stopDemo() {
    clearInterval(demoTimer);
    demoTimer = null;
    $("#demoBtn").classList.remove("on");
    $("#demoLabel").textContent = I18N.t("nav.demo");
  }

  /* ================= BASLAW / TOQTATÍW ================= */
  async function begin(p, from) {
    place = p;
    Nav.active = true;
    arrived = false; spoken = {}; lastAlong = 0; minOff = Infinity; heading = null; gpsWarned = false;
    window._navPrev = null;

    // Panel hám tolıq ekran
    document.body.classList.add("navigating");
    $("#navPanel").hidden = false;
    $("#arrivedBox").hidden = true;
    document.querySelector(".nav-turn").hidden = false;
    document.querySelector(".nav-body").hidden = false;
    $("#navDestImg").src = ICONS.image(p);
    $("#navDestName").textContent = I18N.pick(p.name);
    $("#gmapsBtn").href = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`;
    $("#turnText").textContent = I18N.t("nav.routing");
    $("#turnDist").textContent = "…";
    ["#navDist", "#navTime", "#navEta"].forEach((s) => { $(s).textContent = "—"; });
    $("#navBar").style.width = "0";
    $("#navProgress").textContent = "";
    updateVoiceBtn();
    setTimeout(() => map.invalidateSize(), 50);

    route = await fetchRoute(from, p);
    if (!Nav.active || place !== p) return; // usı arada toqtatılǵan bolsa
    drawRoute();
    map.fitBounds(L.latLngBounds(route.coords).extend([from.lat, from.lng]).pad(0.15));
    // Aldın ulıwma kórinis, keyin paydalanıwshınıń artınan júriw
    follow = false;
    clearTimeout(followTimer);
    followTimer = setTimeout(() => { follow = true; }, 2500);
    update(from);
    startWatch();
  }

  function start(p) {
    if (!p) return;
    if (Nav.active) stop();
    if (App.userPos) return begin(p, App.userPos);
    App.toast(I18N.t("nav.needLocation"));
    MapView.requestLocation((pos) => begin(p, pos));
  }

  function stop() {
    Nav.active = false;
    stopDemo();
    stopWatch();
    clearLayers();
    clearTimeout(followTimer);
    route = null;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    document.body.classList.remove("navigating");
    $("#navPanel").hidden = true;
    setTimeout(() => map.invalidateSize(), 50);
    // Paydalanıwshı belgisin ápiwayı kók noqatqa qaytarıw (demo ornı emes, haqıyqıy orın)
    if (App.userPos) { MapView.setUserMarker(App.userPos, { nav: false }); App.setUserPos(App.userPos, App.userPosSource); }
  }

  /* ================= TÚYMELER ================= */
  $("#stopNavBtn").addEventListener("click", stop);
  $("#arrivedClose").addEventListener("click", stop);
  $("#readHistoryBtn").addEventListener("click", () => App.openDetail(place));
  $("#demoBtn").addEventListener("click", () => (demoTimer ? stopDemo() : startDemo()));
  $("#voiceBtn").addEventListener("click", () => {
    voiceOn = !voiceOn;
    try { localStorage.setItem("qgo_voice", voiceOn ? "on" : "off"); } catch (e) {}
    updateVoiceBtn();
    if (!voiceOn && "speechSynthesis" in window) speechSynthesis.cancel();
  });
  // Paydalanıwshı kartanı jılıstırsa — 10 sekund avtomatik júriw toqtaydı
  map.on("dragstart", () => {
    if (!Nav.active) return;
    follow = false;
    clearTimeout(followTimer);
    followTimer = setTimeout(() => { follow = true; }, 10000);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && Nav.active && document.getElementById("detailModal").hidden) stop();
  });
  document.addEventListener("langchange", () => {
    if (!Nav.active) return;
    $("#navDestName").textContent = I18N.pick(place.name);
    $("#demoLabel").textContent = I18N.t(demoTimer ? "nav.demoStop" : "nav.demo");
    if (arrived) $("#arrivedText").textContent = I18N.t("nav.arrivedText", { name: I18N.pick(place.name) });
    else if (lastPos) update(lastPos);
  });
  // Ayırım brauzerlerde dawıslar keyinirek júklenedi
  if ("speechSynthesis" in window) speechSynthesis.getVoices();

  const Nav = { active: false, start, stop };
  window.Nav = Nav;
})();
