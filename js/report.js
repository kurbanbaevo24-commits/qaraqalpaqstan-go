/* =========================================================
   XABAR BERIW FORMASÍ (report.js)
   Sayaxatshı "qáte taptım" yamasa "jańa orın bilemen" dep jazadı.
   Xabar "reports" kolleksiyasına túsedi — admin panelde kórinedi.
   Sayaxatshı orınlar maǵlıwmatın ÓZGERTE ALMAYDÍ.
   ========================================================= */
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $("#reportForm");
  const select = $("#reportPlace");
  const status = $("#reportStatus");

  /* Orınlar dizimin select'ke toltırıw */
  function fillPlaces() {
    const cur = select.value;
    select.innerHTML = App.places.map((p) => `<option value="${p.id}">${App.esc(I18N.pick(p.name))}</option>`).join("")
      + `<option value="__new">${I18N.t("report.newPlace")}</option>`;
    if (cur) select.value = cur;
  }
  // "Jańa orın bilemen" tańlansa — select avtomatik "jańa orın"ǵa ótedi
  form.addEventListener("change", (e) => {
    if (e.target.name !== "rtype") return;
    if (e.target.value === "new") select.value = "__new";
    else if (select.value === "__new" && App.places[0]) select.value = App.places[0].id;
  });

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = "form-msg " + (kind || "");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("#reportMsg").value.trim();
    if (msg.length < 10) { setStatus(I18N.t("report.short"), "err"); $("#reportMsg").focus(); return; }
    const type = form.querySelector('input[name="rtype"]:checked').value;
    const placeId = select.value === "__new" ? null : select.value;
    const p = App.places.find((x) => x.id === placeId);
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await DB.addReport({
        type,                                   // "error" yamasa "new"
        placeId,
        placeName: p ? p.name.qq : "",
        name: $("#reportName").value.trim().slice(0, 80),
        contact: $("#reportContact").value.trim().slice(0, 80),
        message: msg.slice(0, 2000),
        lang: I18N.lang,
        userPos: App.userPos || null
      });
      form.reset();
      fillPlaces();
      setStatus(I18N.t("report.sent"), "ok");
      App.toast(I18N.t("report.sent"));
    } catch (err) {
      console.error(err);
      setStatus(I18N.t("report.fail"), "err");
    } finally {
      btn.disabled = false;
    }
  });

  /* "Tolıǵıraq" oynasındaǵı "Qáte taptım" túymesinen keledi */
  function prefill(p) {
    form.querySelector('input[value="error"]').checked = true;
    if (p) select.value = p.id;
    setStatus("", "");
    document.getElementById("report").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("#reportMsg").focus({ preventScroll: true }), 600);
  }

  document.addEventListener("places:ready", fillPlaces);
  document.addEventListener("langchange", fillPlaces);
  window.Report = { prefill };
})();
