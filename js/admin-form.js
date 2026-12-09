/* =========================================================
   ORÍN QOSÍW / ÓZGERTIW FORMASÍ (admin-form.js)
   - 4 til ushın tablar: atı, rayonı, dáwiri, tariyxı
   - Kategoriya, koordinata (kishi kartadan tańlaw), súwret
     (júklewden aldın kishireytiledi), derek (májbúriy)
   - Tekseriwler: qaraqalpaqsha at hám tekst májbúriy,
     koordinata Qaraqalpaqstan aymaǵında bolıwı kerek
   - Redaktor saqlasa → "Tekseriwde"; bas admin saqlasa → birden
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const LANGS = ["qq", "uz", "ru", "en"];
  const LANG_NAMES = { qq: "Qaraqalpaqsha", uz: "Ózbekshe", ru: "Orıssha", en: "Inglisshe" };
  const B = window.APP_SETTINGS.bounds;

  let editing = null;        // ózgertilip atırǵan orın (jańa bolsa null)
  let imageUrl = "";         // házirgi súwret siltemesi
  let pendingImage = null;   // jańa tańlanǵan súwret {blob, dataUrl}
  let dirty = false;         // saqlanbaǵan ózgeris bar ma
  let miniMap = null, miniMarker = null;
  let saving = false;

  /* ================= TIL PANELLERI ================= */
  $("#langPanels").innerHTML = LANGS.map((l) => `
    <div class="lang-panel" data-panel="${l}" ${l === "qq" ? "" : "hidden"}>
      <label class="field" data-f="name-${l}"><span>Atı${l === "qq" ? " *" : ""} <small class="muted">— ${LANG_NAMES[l]}</small></span><input id="f-name-${l}" maxlength="120"></label>
      <div class="field-row">
        <label class="field"><span>Rayonı</span><input id="f-district-${l}" maxlength="80"></label>
        <label class="field"><span>Dáwiri</span><input id="f-period-${l}" maxlength="80" placeholder="${l === "qq" ? "b.e.sh. IV ásir" : ""}"></label>
      </div>
      <label class="field" data-f="history-${l}"><span>Tariyxı${l === "qq" ? " *" : ""}</span><textarea id="f-history-${l}" rows="9" maxlength="5000"></textarea></label>
    </div>`).join("");

  function showLang(l) {
    $$("#langTabs button").forEach((b) => b.classList.toggle("active", b.dataset.l === l));
    $$(".lang-panel").forEach((p) => { p.hidden = p.dataset.panel !== l; });
  }
  $("#langTabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showLang(b.dataset.l); });

  // Qaysı tiller toltırılǵanın tablarda noqat penen kórsetiw
  function updateLangDots() {
    LANGS.forEach((l) => {
      const ok = $(`#f-name-${l}`).value.trim() && $(`#f-history-${l}`).value.trim();
      const dot = $(`#langTabs button[data-l="${l}"] i`);
      dot.className = ok ? "ok" : (l === "qq" ? "req" : "");
    });
  }

  /* ================= KISHI KARTA ================= */
  function ensureMap() {
    if (miniMap) return;
    miniMap = L.map("miniMap", { zoomControl: true }).setView([42.4, 60.0], 7);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap" }).addTo(miniMap);
    // Qaraqalpaqstan shegarası (shama menen) — punktir tórtmúyesh
    L.rectangle([[B.minLat, B.minLng], [B.maxLat, B.maxLng]], { color: "#ef6f45", weight: 1.5, dashArray: "6 6", fill: false, interactive: false }).addTo(miniMap);
    miniMarker = L.marker([42.4, 60.0], { draggable: true }).addTo(miniMap);
    miniMarker.on("dragend", () => setCoords(miniMarker.getLatLng(), false));
    miniMap.on("click", (e) => setCoords(e.latlng, false));
  }
  function markerIcon() {
    return L.divIcon({ className: "pin-icon", html: ICONS.markerHtml($("#pfCategory").value), iconSize: [44, 54], iconAnchor: [22, 52] });
  }
  // Koordinatanı ornatıw: kartadan → maydanlarǵa yamasa kerisinshe
  function setCoords(ll, pan) {
    const lat = Number(ll.lat), lng = Number(ll.lng);
    if (isNaN(lat) || isNaN(lng)) return;
    $("#pfLat").value = lat.toFixed(5);
    $("#pfLng").value = lng.toFixed(5);
    miniMarker.setLatLng([lat, lng]);
    if (pan) miniMap.setView([lat, lng], Math.max(miniMap.getZoom(), 9));
    dirty = true;
  }
  ["#pfLat", "#pfLng"].forEach((s) => $(s).addEventListener("change", () => {
    const lat = parseFloat($("#pfLat").value.replace(",", ".")), lng = parseFloat($("#pfLng").value.replace(",", "."));
    if (!isNaN(lat) && !isNaN(lng)) setCoords({ lat, lng }, true);
  }));
  $("#pfCategory").addEventListener("change", () => miniMarker && miniMarker.setIcon(markerIcon()));

  /* ================= SÚWRET ================= */
  // Súwretti kishireytiw: eń úlken tárepi max px, JPEG formatında
  function resizeImage(file, max, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * k), h = Math.round(img.height * k);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        const dataUrl = c.toDataURL("image/jpeg", quality);
        c.toBlob((blob) => resolve({ blob, dataUrl, w, h }), "image/jpeg", quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Súwret oqılmadı")); };
      img.src = url;
    });
  }
  async function takeFile(file) {
    if (!file || !file.type.startsWith("image/")) return Admin.toast("Tek súwret faylın tańlań", true);
    try {
      // Demo rejimde brauzer yadı kishi — súwretti kóbirek kishireytemiz
      const demo = DB.mode === "demo";
      pendingImage = await resizeImage(file, demo ? 900 : 1400, demo ? 0.72 : 0.82);
      showPreview(pendingImage.dataUrl);
      dirty = true;
      Admin.toast(`Súwret kishireytildi: ${pendingImage.w}×${pendingImage.h}, ${Math.round(pendingImage.blob.size / 1024)} KB`);
    } catch (e) { Admin.toast(e.message, true); }
  }
  function showPreview(src) {
    const img = $("#pfImgPreview");
    if (src) img.src = src; else img.removeAttribute("src");
    $("#uploadBox").classList.toggle("has-img", !!src);
    $("#pfImgRemove").hidden = !src;
  }
  $("#pfImage").addEventListener("change", (e) => { takeFile(e.target.files[0]); e.target.value = ""; });
  const box = $("#uploadBox");
  ["dragenter", "dragover"].forEach((ev) => box.addEventListener(ev, (e) => { e.preventDefault(); box.classList.add("drag"); }));
  ["dragleave", "drop"].forEach((ev) => box.addEventListener(ev, (e) => { e.preventDefault(); box.classList.remove("drag"); }));
  box.addEventListener("drop", (e) => takeFile(e.dataTransfer.files[0]));
  $("#pfImgRemove").addEventListener("click", () => { pendingImage = null; imageUrl = ""; showPreview(""); dirty = true; });

  /* ================= FORMANÍ TOLTÍRÍW ================= */
  function fill(data) {
    LANGS.forEach((l) => {
      ["name", "district", "period", "history"].forEach((f) => { $(`#f-${f}-${l}`).value = (data[f] && data[f][l]) || ""; });
    });
    $("#pfCategory").value = data.category || "fortress";
    $("#pfSource").value = data.source || "";
    $("#pfVerify").checked = !!data.verify;
    imageUrl = data.image || "";
    pendingImage = null;
    showPreview(imageUrl);
    ensureMap();
    miniMarker.setIcon(markerIcon());
    if (data.lat != null) setCoords({ lat: data.lat, lng: data.lng }, true);
    else { $("#pfLat").value = ""; $("#pfLng").value = ""; miniMap.setView([42.4, 60.0], 7); }
  }

  function setNotice(text, danger) {
    const n = $("#pfNotice");
    n.textContent = text || "";
    n.hidden = !text;
    n.classList.toggle("danger", !!danger);
  }

  /* ================= OYNANÍ ASHÍW ================= */
  function open(place) {
    editing = place ? JSON.parse(JSON.stringify(place)) : null;
    const isAdmin = Admin.isAdmin;
    const d = editing && editing.draft;
    const data = editing ? Object.assign({}, editing, d ? d.data : {}) : {};

    $("#pfTitle").textContent = editing ? "Orındı ózgertiw" : "Jańa orın qosıw";
    $("#pfSub").textContent = editing
      ? `Sońǵı ózgeris: ${editing.updatedBy || "—"} · ${Admin.fmtDate(editing.updatedAt)}`
      : (isAdmin ? "Bas admin qosqan orın birden jarıyalanıwı múmkin." : "Siz qosqan orın bas admin tastıyıqlaǵannan keyin jarıyalanadı.");

    // Eskertpeler
    if (d && d.state === "review") setNotice(`Bul — ${d.byName || "redaktor"} jibergen ózgeris (${Admin.fmtDate(d.at)}). Saytta házir eski versiya kórinip tur.`);
    else if (d && d.state === "returned") setNotice("Qaytarıldı: " + (d.reason || ""), true);
    else if (editing && editing.status === "returned") setNotice("Qaytarıldı: " + (editing.returnReason || ""), true);
    else if (!isAdmin && editing && (editing.status === "published" || editing.status === "hidden")) setNotice("Siz kirgizgen ózgerisler bas admin tastıyıqlaǵansha saytta kórinbeydi.");
    else setNotice("");

    // Jaǵday tek bas admin ushın
    $("#pfStatus").value = editing ? (editing.status === "returned" ? "review" : editing.status) : "published";

    // Túymeler
    const pending = editing && Admin.isPending(editing);
    $("#pfApprove").hidden = !(isAdmin && pending);
    $("#pfReturn").hidden = !(isAdmin && pending);
    $("#pfSave").textContent = isAdmin ? "Saqlaw" : "Tekseriwge jiberiw";

    $("#pfErrors").innerHTML = "";
    $$(".field.invalid").forEach((f) => f.classList.remove("invalid"));
    $("#placeModal").hidden = false;
    showLang("qq");
    fill(data);
    updateLangDots();
    dirty = false;
    setTimeout(() => { miniMap.invalidateSize(); if (data.lat != null) miniMap.setView([data.lat, data.lng], 10); $("#f-name-qq").focus(); }, 80);
  }

  async function close(force) {
    if (!force && dirty) {
      const ok = await Admin.confirm({ title: "Saqlanbaǵan ózgerisler", text: "Formadaǵı ózgerisler joǵaladı. Jabasız ba?", okText: "Jabıw" });
      if (!ok) return;
    }
    $("#placeModal").hidden = true;
    editing = null;
  }
  $$("#placeModal [data-close], #placeModal .modal-backdrop").forEach((b) => b.addEventListener("click", () => close(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#placeModal").hidden && $("#confirmModal").hidden) close(false); });
  $("#placeForm").addEventListener("input", () => { dirty = true; updateLangDots(); });

  /* ================= TEKSERIW ================= */
  function collect() {
    const obj = (f) => LANGS.reduce((o, l) => { o[l] = $(`#f-${f}-${l}`).value.trim(); return o; }, {});
    return {
      name: obj("name"), district: obj("district"), period: obj("period"), history: obj("history"),
      category: $("#pfCategory").value,
      lat: parseFloat(String($("#pfLat").value).replace(",", ".")),
      lng: parseFloat(String($("#pfLng").value).replace(",", ".")),
      verify: $("#pfVerify").checked,
      source: $("#pfSource").value.trim(),
      image: imageUrl
    };
  }
  function validate(d) {
    const errs = [];
    $$(".field.invalid").forEach((f) => f.classList.remove("invalid"));
    const bad = (sel) => { const el = $(sel); const f = el && el.closest(".field"); if (f) f.classList.add("invalid"); };
    if (!d.name.qq) { errs.push("Qaraqalpaqsha atı májbúriy."); bad("#f-name-qq"); }
    if (d.history.qq.length < 20) { errs.push("Qaraqalpaqsha tariyxı májbúriy (keminde 20 belgi)."); bad("#f-history-qq"); }
    if (isNaN(d.lat) || isNaN(d.lng)) { errs.push("Koordinatanı kiritiń (kartanı basıń)."); bad("#pfLat"); }
    else if (d.lat < B.minLat || d.lat > B.maxLat || d.lng < B.minLng || d.lng > B.maxLng) {
      errs.push(`Koordinata Qaraqalpaqstan aymaǵınan tısta (${B.minLat}–${B.maxLat}° k.k., ${B.minLng}–${B.maxLng}° sh.u.).`);
      bad("#pfLat");
    }
    if (d.source.length < 3) { errs.push("Derek májbúriy: qaysı kitap yamasa muzeyden alınǵanın jazıń."); bad("#pfSource"); }
    $("#pfErrors").innerHTML = errs.length ? "<ul>" + errs.map((e) => `<li>${e}</li>`).join("") + "</ul>" : "";
    if (errs.length && (!d.name.qq || d.history.qq.length < 20)) showLang("qq");
    return errs.length === 0;
  }

  // Jańa orın ushın id: atınan + tosınnan
  function makeId(name) {
    const base = (name || "orin").toLowerCase()
      .replace(/[áà]/g, "a").replace(/[óò]/g, "o").replace(/[úù]/g, "u").replace(/ı/g, "i").replace(/ǵ/g, "g").replace(/ń/g, "n")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "orin";
    return base + "-" + Date.now().toString(36).slice(-5);
  }

  /* ================= SAQLAW ================= */
  async function save(mode) { // mode: "save" yamasa "approve"
    if (saving) return;
    const data = collect();
    if (!validate(data)) return;
    saving = true;
    $$("#placeForm .pf-foot button").forEach((b) => { b.disabled = true; });
    try {
      const now = Date.now();
      const id = editing ? editing.id : makeId(data.name.qq);
      // Súwret: jańası tańlanǵan bolsa — aldın júkleymiz
      if (pendingImage) data.image = await DB.uploadImage(pendingImage.blob, pendingImage.dataUrl, id);

      const base = editing || { id, createdAt: now, createdBy: Admin.user.name };
      let next, action;

      if (Admin.isAdmin) {
        // Bas admin: ózgeris birden kúshke kiredi
        const status = mode === "approve" ? "published" : $("#pfStatus").value;
        next = Object.assign({}, base, data, { id, status, draft: null, returnReason: null, updatedAt: now, updatedBy: Admin.user.name });
        action = mode === "approve" ? "approve" : (editing ? "update" : "create");
      } else if (editing && (editing.status === "published" || editing.status === "hidden")) {
        // Redaktor jarıyalanǵan orındı ózgertse: eski versiya saytta qaladı, jańası "draft" bolıp tekseriwge túsedi
        next = Object.assign({}, editing, {
          draft: { data, state: "review", reason: null, by: Admin.user.uid, byName: Admin.user.name, at: now },
          updatedAt: now, updatedBy: Admin.user.name
        });
        action = "submit";
      } else {
        // Redaktor jańa orın qosadı yamasa qaytarılǵandı dúzetedi → "Tekseriwde"
        next = Object.assign({}, base, data, { id, status: "review", draft: null, returnReason: null, updatedAt: now, updatedBy: Admin.user.name });
        action = "submit";
      }

      await DB.savePlace(next);
      await Admin.log(action, next);
      Admin.toast(Admin.isAdmin ? (mode === "approve" ? "Tastıyıqlandı hám jarıyalandı" : "Saqlandı") : "Tekseriwge jiberildi — bas admin tastıyıqlawın kútiń");
      dirty = false;
      await close(true);
      await Admin.reload();
    } catch (e) {
      console.error(e);
      $("#pfErrors").innerHTML = "<ul><li>Saqlaw múmkin bolmadı: " + Admin.esc(e.message) + "</li></ul>";
    } finally {
      saving = false;
      $$("#placeForm .pf-foot button").forEach((b) => { b.disabled = false; });
    }
  }

  $("#placeForm").addEventListener("submit", (e) => { e.preventDefault(); save("save"); });
  $("#pfApprove").addEventListener("click", async () => {
    const ok = await Admin.confirm({ title: "Tastıyıqlaw", text: "Formadaǵı maǵlıwmat sayaxatshılar saytında jarıyalanadı.", okText: "Jarıyalaw", danger: false });
    if (ok) save("approve");
  });
  $("#pfReturn").addEventListener("click", async () => {
    const p = Admin.places.find((x) => x.id === editing.id);
    if (await Admin.returnPlace(p)) { dirty = false; close(true); }
  });

  window.PlaceForm = { open, close };
})();
