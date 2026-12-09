/* =========================================================
   ADMIN PANEL (admin.js)
   Kiriw, rollar, orınlar kestesi, tekseriw, sayaxatshı
   xabarları hám ózgerisler tariyxı.
   Rollar:
     admin  — bas admin: hámme nárse (jarıyalaw, jasırıw, óshiriw)
     editor — redaktor: qosadı hám ózgertedi, biraq jarıyalay almaydı
   ========================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const STATUS = {
    published: "Jarıyalanǵan",
    review: "Tekseriwde",
    returned: "Qaytarılǵan",
    hidden: "Jasırın"
  };
  const CATS = { museum: "Muzey", fortress: "Áyyemgi qala", sacred: "Muqaddes orın", nature: "Tábiyat" };
  const ACTIONS = {
    create: "Qostı", update: "Ózgertti", submit: "Tekseriwge jiberdi", approve: "Tastıyıqladı",
    return: "Qaytardı", hide: "Jasırdı", show: "Kórsetti", delete: "Óshirdi",
    resolve: "Xabardı sheshti", reopen: "Xabardı qayta ashtı", seed: "Baslanǵısh maǵlıwmat júkledi"
  };
  const VIEWS = {
    places: ["Orınlar", "Barlıq tariyxıy orınlar hám olardıń jaǵdayı"],
    review: ["Tekseriwde", "Redaktorlar jibergen hám bas admin tastıyıqlawın kútip turǵan ózgerisler"],
    reports: ["Sayaxatshı xabarları", "Sayaxatshılar tapqan qáteler hám usınǵan jańa orınlar"],
    history: ["Ózgerisler tariyxı", "Kim, qashan, neni ózgertkeni"]
  };

  const Admin = {
    user: null,
    places: [],
    reports: [],
    history: [],
    view: "places",
    reportFilter: "new",
    get isAdmin() { return Admin.user && Admin.user.role === "admin"; },

    esc(s) {
      return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    },
    fmtDate(ms) {
      if (!ms) return "—";
      const d = new Date(ms), p = (n) => String(n).padStart(2, "0");
      return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
    },
    toast(msg, isErr) {
      const t = $("#toast");
      t.textContent = msg;
      t.classList.toggle("err", !!isErr);
      t.classList.add("show");
      clearTimeout(t._tm);
      t._tm = setTimeout(() => t.classList.remove("show"), 3200);
    },
    // Orın tekseriwdi kútip tur ma? (jańa orın yamasa jarıyalanǵan orınnıń ózgerisi)
    isPending(p) { return p.status === "review" || (p.draft && p.draft.state === "review"); },
    isReturned(p) { return p.status === "returned" || (p.draft && p.draft.state === "returned"); },

    /* ---- Ózgerisler tariyxına jazıw ---- */
    async log(action, place, note) {
      try {
        await DB.addHistory({
          uid: Admin.user.uid, userName: Admin.user.name, role: Admin.user.role, action,
          placeId: place ? place.id : null,
          placeName: place && place.name ? place.name.qq : "",
          note: note || ""
        });
      } catch (e) { console.warn("Tariyxqa jazılmadı", e); }
    },

    /* ---- Tastıyıqlaw oynası: Promise<true | text | false> ---- */
    confirm({ title, text, okText = "Awa", danger = true, input = false, placeholder = "" }) {
      return new Promise((resolve) => {
        const m = $("#confirmModal"), inp = $("#confirmInput"), err = $("#confirmError");
        $("#confirmTitle").textContent = title;
        $("#confirmText").textContent = text || "";
        $("#confirmYes").textContent = okText;
        $("#confirmYes").className = "btn " + (danger ? "btn-danger" : "btn-ok");
        $("#confirmIcon").className = "confirm-icon" + (danger ? "" : " ok");
        $("#confirmIcon").textContent = danger ? "!" : "✓";
        inp.hidden = !input; inp.value = ""; inp.placeholder = placeholder; err.textContent = "";
        m.hidden = false;
        setTimeout(() => (input ? inp : $("#confirmNo")).focus(), 50);
        const done = (val) => { m.hidden = true; off(); resolve(val); };
        const yes = () => {
          if (input) {
            const v = inp.value.trim();
            if (v.length < 3) { err.textContent = "Sebebin jazıń (keminde 3 belgi)."; inp.focus(); return; }
            return done(v);
          }
          done(true);
        };
        const no = () => done(false);
        const key = (e) => { if (e.key === "Escape") no(); };
        $("#confirmYes").addEventListener("click", yes);
        $("#confirmNo").addEventListener("click", no);
        $(".modal-backdrop", m).addEventListener("click", no);
        document.addEventListener("keydown", key);
        function off() {
          $("#confirmYes").removeEventListener("click", yes);
          $("#confirmNo").removeEventListener("click", no);
          $(".modal-backdrop", m).removeEventListener("click", no);
          document.removeEventListener("keydown", key);
        }
      });
    },

    /* ---- Maǵlıwmatlardı qayta júklew ---- */
    async reload() {
      try {
        const [places, reports, history] = await Promise.all([DB.getPlaces(true), DB.getReports(), DB.getHistory()]);
        Admin.places = places.sort((a, b) => (a.name && a.name.qq || "").localeCompare(b.name && b.name.qq || ""));
        Admin.reports = reports;
        Admin.history = history;
      } catch (e) {
        console.error(e);
        Admin.toast("Maǵlıwmatlardı júklew múmkin bolmadı: " + e.message, true);
      }
      renderAll();
    },

    /* ---- Tastıyıqlaw (tek bas admin) ---- */
    async approve(p) {
      let next;
      if (p.draft) {
        next = Object.assign({}, p, p.draft.data, { draft: null, status: "published", returnReason: null });
      } else {
        next = Object.assign({}, p, { status: "published", returnReason: null });
      }
      next.updatedAt = Date.now();
      next.updatedBy = Admin.user.name;
      await DB.savePlace(next);
      await Admin.log("approve", next);
      Admin.toast("Tastıyıqlandı hám jarıyalandı");
      await Admin.reload();
    },

    /* ---- Redaktorǵa qaytarıw (sebebi menen) ---- */
    async returnPlace(p) {
      const reason = await Admin.confirm({ title: "Redaktorǵa qaytarıw", text: `«${p.name.qq}» — neni dúzetiw kerek?`, okText: "Qaytarıw", input: true, placeholder: "Mısalı: derek kórsetilmegen, koordinata qáte…" });
      if (!reason) return false;
      const next = JSON.parse(JSON.stringify(p));
      if (next.draft) { next.draft.state = "returned"; next.draft.reason = reason; }
      else { next.status = "returned"; next.returnReason = reason; }
      next.updatedAt = Date.now();
      next.updatedBy = Admin.user.name;
      await DB.savePlace(next);
      await Admin.log("return", next, reason);
      Admin.toast("Redaktorǵa qaytarıldı");
      await Admin.reload();
      return true;
    }
  };
  window.Admin = Admin;

  /* ================= KIRIW ================= */
  function showLogin() {
    $("#appView").hidden = true;
    $("#loginView").hidden = false;
    $("#loginArt").src = ICONS.illustration("fortress", "admin-login");
    // Demo rejimde test paydalanıwshılardı kórsetiw (basqanda — login toltırıladı)
    if (DB.mode === "demo") {
      $("#demoUsers").hidden = false;
      $("#demoUserList").innerHTML = (window.DEMO_USERS || []).map((u) => `
        <button type="button" class="demo-user" data-email="${u.email}" data-pass="${u.password}">
          <span class="avatar ${u.role === "editor" ? "editor" : ""}">${u.name[0]}</span>
          <span><b>${u.name}</b><small>${u.email}</small></span>
          <code>${u.password}</code>
        </button>`).join("");
    }
  }
  $("#demoUserList").addEventListener("click", (e) => {
    const b = e.target.closest(".demo-user");
    if (!b) return;
    $("#loginEmail").value = b.dataset.email;
    $("#loginPass").value = b.dataset.pass;
    $("#loginForm").requestSubmit();
  });
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#loginError");
    err.textContent = "";
    const btn = $("#loginForm button[type=submit]");
    btn.disabled = true;
    try {
      await DB.login($("#loginEmail").value, $("#loginPass").value);
    } catch (ex) {
      const code = ex.code || "";
      err.textContent = code.includes("invalid") || code.includes("wrong") || code.includes("not-found")
        ? "Login yamasa parol qáte." : (ex.message || "Kiriw múmkin bolmadı.");
    } finally {
      btn.disabled = false;
    }
  });
  $("#logoutBtn").addEventListener("click", async () => {
    if (await Admin.confirm({ title: "Shıǵıw", text: "Admin paneldan shıǵasız ba?", okText: "Shıǵıw", danger: false })) DB.logout();
  });

  async function showApp(u) {
    Admin.user = u;
    $("#loginView").hidden = true;
    $("#appView").hidden = false;
    $("#meName").textContent = u.name;
    $("#meRole").textContent = u.role === "admin" ? "Bas admin" : "Redaktor";
    $("#meAvatar").textContent = (u.name || "?")[0].toUpperCase();
    $("#meAvatar").classList.toggle("editor", u.role !== "admin");
    $("#modePill").className = "mode-pill " + (DB.mode === "demo" ? "demo" : "fb");
    $("#modePill").textContent = DB.mode === "demo" ? "Demo rejim · maǵlıwmat brauzerde" : "Firebase ulanǵan";
    $("#pfStatusWrap").hidden = u.role !== "admin";
    await Admin.reload();
  }

  /* ================= BÓLIMLER ================= */
  function setView(v) {
    Admin.view = v;
    $$(".side-nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    $$(".view").forEach((s) => { s.hidden = s.id !== "view-" + v; });
    $("#viewTitle").textContent = VIEWS[v][0];
    $("#viewSub").textContent = VIEWS[v][1];
    $("#sidebar").classList.remove("open");
  }
  $$(".side-nav button").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#addBtn").addEventListener("click", () => PlaceForm.open(null));

  function renderAll() {
    renderPlaces();
    renderReview();
    renderReports();
    renderHistory();
    const pending = Admin.places.filter(Admin.isPending).length;
    const returned = Admin.places.filter(Admin.isReturned).length;
    const newReports = Admin.reports.filter((r) => r.status !== "done").length;
    $("#cntPlaces").textContent = Admin.places.length;
    const cr = $("#cntReview");
    cr.textContent = Admin.isAdmin ? pending : pending + returned;
    cr.classList.toggle("zero", cr.textContent === "0");
    $("#cntReports").textContent = newReports;
    $("#cntReports").classList.toggle("zero", newReports === 0);
    // Firebase bos bolsa — bas admin baslanǵısh 9 orındı júkley aladı
    $("#seedBtn").hidden = !(DB.mode === "firebase" && Admin.isAdmin && Admin.places.length === 0);
  }

  /* ---- Ortaq bólekler ---- */
  const catChip = (c) => `<span class="cat-chip"><i style="--c:${ICONS.COLORS[c]}">${ICONS.glyph(c, 15)}</i>${CATS[c] || c}</span>`;
  const langDots = (p) => `<div class="langs">${["qq", "uz", "ru", "en"].map((l) => {
    const ok = p.name && p.name[l] && p.history && p.history[l];
    return `<span class="${ok ? "ok" : ""}" title="${ok ? "Awdarılǵan" : "Awdarılmaǵan"}">${l.toUpperCase()}</span>`;
  }).join("")}</div>`;
  const emptyBox = (text) => `<div class="empty"><svg viewBox="0 0 24 24" width="40" height="40"><path d="M12 2c-3.9 0-7 3-7 6.8C5 14 12 22 12 22s7-8 7-13.2C19 5 15.9 2 12 2z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><div>${text}</div></div>`;

  /* ================= ORÍNLAR KESTESI ================= */
  function renderPlaces() {
    const q = $("#placeSearch").value.trim().toLowerCase();
    const st = $("#statusFilter").value;
    const list = Admin.places.filter((p) => {
      if (st && p.status !== st && !(st === "review" && Admin.isPending(p))) return false;
      if (!q) return true;
      const hay = [p.name, p.district].map((o) => Object.values(o || {}).join(" ")).join(" ") + " " + (p.source || "");
      return hay.toLowerCase().includes(q);
    });
    if (!list.length) {
      $("#placesBody").innerHTML = `<tr><td colspan="7">${emptyBox("Orın tabılmadı")}</td></tr>`;
      return;
    }
    $("#placesBody").innerHTML = list.map((p) => {
      const draftNote = p.draft ? `<span class="sub-status">${p.draft.state === "review" ? "● Ózgeris tekseriwde" : "● Ózgeris qaytarılǵan"}</span>` : "";
      const admin = Admin.isAdmin;
      const vis = p.status === "hidden"
        ? `<button class="icon-btn" data-act="show" title="Kórsetiw"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg></button>`
        : `<button class="icon-btn" data-act="hide" title="Jasırıw"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 5.4-1.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
      return `<tr data-id="${p.id}">
        <td><img class="thumb" src="${ICONS.image(p)}" alt=""></td>
        <td class="t-name"><b>${Admin.esc(p.name && p.name.qq)}</b><small>${Admin.esc(p.district && p.district.qq)}</small></td>
        <td>${catChip(p.category)}</td>
        <td class="coords">${Number(p.lat).toFixed(4)}, ${Number(p.lng).toFixed(4)}${p.verify ? '<br><span class="warn-tag">tekseriw kerek</span>' : ""}</td>
        <td><span class="status st-${p.status}">${STATUS[p.status] || p.status}</span>${draftNote}</td>
        <td>${langDots(p)}</td>
        <td><div class="row-actions">
          <button class="icon-btn" data-act="edit" title="Ózgertiw"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
          ${admin ? vis : ""}
          ${admin ? `<button class="icon-btn danger" data-act="delete" title="Óshiriw"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ""}
        </div></td>
      </tr>`;
    }).join("");
  }
  $("#placeSearch").addEventListener("input", renderPlaces);
  $("#statusFilter").addEventListener("change", renderPlaces);

  $("#placesBody").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const p = Admin.places.find((x) => x.id === b.closest("tr").dataset.id);
    const act = b.dataset.act;
    if (act === "edit") return PlaceForm.open(p);
    if (!Admin.isAdmin) return;
    try {
      if (act === "delete") {
        const ok = await Admin.confirm({ title: "Orındı óshiriw", text: `«${p.name.qq}» birotala óshiriledi. Bul ámeldi qaytarıp bolmaydı.`, okText: "Óshiriw" });
        if (!ok) return;
        await DB.deletePlace(p.id);
        await Admin.log("delete", p);
        Admin.toast("Orın óshirildi");
      }
      if (act === "hide") {
        const ok = await Admin.confirm({ title: "Orındı jasırıw", text: `«${p.name.qq}» sayaxatshılar saytınan alıp taslanadı (maǵlıwmat saqlanadı).`, okText: "Jasırıw" });
        if (!ok) return;
        await DB.savePlace(Object.assign({}, p, { status: "hidden", updatedAt: Date.now(), updatedBy: Admin.user.name }));
        await Admin.log("hide", p);
        Admin.toast("Orın jasırıldı");
      }
      if (act === "show") {
        await DB.savePlace(Object.assign({}, p, { status: "published", updatedAt: Date.now(), updatedBy: Admin.user.name }));
        await Admin.log("show", p);
        Admin.toast("Orın qayta jarıyalandı");
      }
      await Admin.reload();
    } catch (ex) {
      Admin.toast("Qáte: " + ex.message, true);
    }
  });

  /* ================= TEKSERIWDE ================= */
  function renderReview() {
    const pending = Admin.places.filter(Admin.isPending);
    // Redaktor óziniń qaytarılǵan jazıwların da kóredi
    const returned = Admin.isAdmin ? [] : Admin.places.filter(Admin.isReturned);
    const items = pending.concat(returned);
    if (!items.length) {
      $("#reviewList").innerHTML = emptyBox(Admin.isAdmin ? "Tekseriwdi kútip turǵan ózgeris joq" : "Siz jibergen ózgerisler hámmesi qarap shıǵılǵan");
      return;
    }
    $("#reviewList").innerHTML = items.map((p) => {
      const d = p.draft;
      const data = d ? Object.assign({}, p, d.data) : p;
      const isRet = Admin.isReturned(p);
      const reason = d ? d.reason : p.returnReason;
      const who = d ? d.byName : p.updatedBy;
      const when = d ? d.at : p.updatedAt;
      const kind = d ? "Jarıyalanǵan orınnıń ózgerisi" : (p.createdAt === p.updatedAt ? "Jańa orın" : "Jańa orın (dúzetilgen)");
      return `<article class="item-card" data-id="${p.id}">
        <img class="thumb" src="${ICONS.image(data)}" alt="">
        <div>
          <h3>${Admin.esc(data.name && data.name.qq)}</h3>
          <div class="item-meta">
            <span class="status ${isRet ? "st-returned" : "st-review"}">${isRet ? "Qaytarılǵan" : "Tekseriwde"}</span>
            <span>${kind}</span>
            ${catChip(data.category)}
            <span>✎ ${Admin.esc(who || "—")} · ${Admin.fmtDate(when)}</span>
          </div>
          ${isRet && reason ? `<div class="item-reason">Qaytarıw sebebi: ${Admin.esc(reason)}</div>` : ""}
        </div>
        <div class="item-actions">
          <button class="btn btn-ghost btn-sm" data-act="open">${Admin.isAdmin ? "Kóriw" : "Dúzetiw"}</button>
          ${Admin.isAdmin && !isRet ? `<button class="btn btn-danger-ghost btn-sm" data-act="return">Qaytarıw</button><button class="btn btn-ok btn-sm" data-act="approve">Tastıyıqlaw</button>` : ""}
        </div>
      </article>`;
    }).join("");
  }
  $("#reviewList").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const p = Admin.places.find((x) => x.id === b.closest(".item-card").dataset.id);
    if (b.dataset.act === "open") return PlaceForm.open(p);
    if (!Admin.isAdmin) return;
    try {
      if (b.dataset.act === "approve") {
        const ok = await Admin.confirm({ title: "Tastıyıqlaw", text: `«${p.name.qq}» sayaxatshılar saytında jarıyalanadı.`, okText: "Jarıyalaw", danger: false });
        if (ok) await Admin.approve(p);
      }
      if (b.dataset.act === "return") await Admin.returnPlace(p);
    } catch (ex) { Admin.toast("Qáte: " + ex.message, true); }
  });

  /* ================= SAYAXATSHÍ XABARLARÍ ================= */
  function renderReports() {
    const f = Admin.reportFilter;
    const list = Admin.reports.filter((r) => !f || (f === "done" ? r.status === "done" : r.status !== "done"));
    if (!list.length) { $("#reportsList").innerHTML = emptyBox("Xabar joq"); return; }
    $("#reportsList").innerHTML = list.map((r) => {
      const p = Admin.places.find((x) => x.id === r.placeId);
      const isNew = r.type === "new";
      const done = r.status === "done";
      return `<article class="item-card ${done ? "done" : ""}" data-id="${r.id}">
        <div class="report-icon ${isNew ? "new" : "error"}">${isNew
          ? '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
          : '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 3 2 20h20zM12 10v4M12 17v.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</div>
        <div>
          <h3>${isNew ? "Jańa orın usınısı" : "Qáte haqqında xabar"}${p ? " · " + Admin.esc(p.name.qq) : (r.placeName ? " · " + Admin.esc(r.placeName) : "")}</h3>
          <div class="item-meta">
            <span>${Admin.fmtDate(r.createdAt)}</span>
            ${r.name ? `<span>👤 ${Admin.esc(r.name)}</span>` : ""}
            ${r.contact ? `<span>✆ ${Admin.esc(r.contact)}</span>` : ""}
            ${r.lang ? `<span>Til: ${Admin.esc(String(r.lang).toUpperCase())}</span>` : ""}
            ${done ? `<span class="status st-published">Sheshilgen</span>` : `<span class="status st-review">Jańa</span>`}
          </div>
          <div class="item-msg">${Admin.esc(r.message)}</div>
        </div>
        <div class="item-actions">
          ${p ? `<button class="btn btn-ghost btn-sm" data-act="open">Orındı ashıw</button>` : ""}
          ${isNew && !p ? `<button class="btn btn-ghost btn-sm" data-act="add">Orın qosıw</button>` : ""}
          <button class="btn ${done ? "btn-ghost" : "btn-ok"} btn-sm" data-act="toggle">${done ? "Qayta ashıw" : "Sheshildi"}</button>
        </div>
      </article>`;
    }).join("");
  }
  $("#reportFilter").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    Admin.reportFilter = b.dataset.f;
    $$("#reportFilter button").forEach((x) => x.classList.toggle("active", x === b));
    renderReports();
  });
  $("#reportsList").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const r = Admin.reports.find((x) => x.id === b.closest(".item-card").dataset.id);
    if (b.dataset.act === "open") return PlaceForm.open(Admin.places.find((x) => x.id === r.placeId));
    if (b.dataset.act === "add") return PlaceForm.open(null);
    if (b.dataset.act === "toggle") {
      const done = r.status !== "done";
      try {
        await DB.updateReport(r.id, { status: done ? "done" : "new", resolvedBy: done ? Admin.user.name : null, resolvedAt: done ? Date.now() : null });
        await Admin.log(done ? "resolve" : "reopen", Admin.places.find((x) => x.id === r.placeId), r.message.slice(0, 80));
        Admin.toast(done ? "Xabar sheshildi dep belgilendi" : "Xabar qayta ashıldı");
        await Admin.reload();
      } catch (ex) { Admin.toast("Qáte: " + ex.message, true); }
    }
  });

  /* ================= ÓZGERISLER TARIYXÍ ================= */
  function renderHistory() {
    if (!Admin.history.length) { $("#historyBody").innerHTML = `<tr><td colspan="5">${emptyBox("Házirshe ózgeris joq")}</td></tr>`; return; }
    $("#historyBody").innerHTML = Admin.history.map((h) => `<tr>
      <td style="white-space:nowrap">${Admin.fmtDate(h.at)}</td>
      <td><b>${Admin.esc(h.userName)}</b><br><small class="muted">${h.role === "admin" ? "Bas admin" : "Redaktor"}</small></td>
      <td><span class="action-tag act-${h.action}">${ACTIONS[h.action] || h.action}</span></td>
      <td>${Admin.esc(h.placeName || "—")}</td>
      <td class="muted">${Admin.esc(h.note || "")}</td>
    </tr>`).join("");
  }

  /* ================= BASLANǴÍSH MAǴLÍWMAT (Firebase) ================= */
  $("#seedBtn").addEventListener("click", async () => {
    const ok = await Admin.confirm({ title: "Baslanǵısh maǵlıwmat", text: "9 tariyxıy orın Firestore'ǵa jazıladı.", okText: "Júklew", danger: false });
    if (!ok) return;
    try { await DB.seedFirebase(); await Admin.log("seed", null); Admin.toast("Júklendi"); await Admin.reload(); }
    catch (ex) { Admin.toast("Qáte: " + ex.message, true); }
  });

  /* ================= ISKE TÚSIRIW ================= */
  (async function start() {
    await DB.init();
    DB.onAuth(async (u) => {
      if (!u) return showLogin();
      if (u.role !== "admin" && u.role !== "editor") {
        showLogin();
        $("#loginError").textContent = "Bul paydalanıwshıǵa rol berilmegen. Bas admin Firestore'daǵı «users» kolleksiyasına rol qosıwı kerek.";
        return DB.logout();
      }
      showApp(u);
    });
  })();
})();
