/* =========================================================
   MAǴLÍWMATLAR QATLAMÍ (DB)
   Eki sayt ta (index.html hám admin.html) tek usı funkciyalardı
   shaqıradı. Eger config.js'te Firebase sazlaması bolsa — Firebase
   (Firestore, Authentication, Storage) isletiledi, bolmasa —
   brauzerdiń localStorage'ı ("demo rejim").
   ========================================================= */
(function () {
  const FB_VERSION = "10.12.2";
  const KEYS = { places: "qgo_places", reports: "qgo_reports", history: "qgo_history", session: "qgo_session" };

  let mode = "demo";            // "demo" yamasa "firebase"
  let fs = null, auth = null, storage = null;
  let currentUser = null;       // {uid, email, name, role}
  let authKnown = false;
  const authListeners = [];
  let initPromise = null;

  /* ---------- Járdemshi funkciyalar ---------- */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Skript júklenbedi: " + src));
      document.head.appendChild(s);
    });
  }
  function lsGet(key, def) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
    catch (e) { return def; }
  }
  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (e) { throw new Error("Brauzer yadı tolıp qaldı (localStorage). Kishirek súwret júkleń yamasa Firebase'ti ulań."); }
  }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const docsToArray = (snap) => snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
  function notifyAuth() {
    authKnown = true;
    authListeners.forEach((cb) => cb(currentUser));
  }

  /* Demo rejimde orınlar dizimi (birinshi ret ashılǵanda baslanǵısh maǵlıwmat jazıladı) */
  function demoPlaces() {
    let list = lsGet(KEYS.places, null);
    if (!list) {
      const now = Date.now();
      list = clone(window.SEED_PLACES || []).map((p) => Object.assign(p, { createdAt: now, updatedAt: now, updatedBy: "Baslanǵısh maǵlıwmat" }));
      lsSet(KEYS.places, list);
    }
    return list;
  }

  /* ---------- Firebase'ti iske qosıw ---------- */
  async function initFirebase(cfg) {
    const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
    await loadScript(base + "firebase-app-compat.js");
    await Promise.all([
      loadScript(base + "firebase-auth-compat.js"),
      loadScript(base + "firebase-firestore-compat.js"),
      loadScript(base + "firebase-storage-compat.js")
    ]);
    firebase.initializeApp(cfg);
    fs = firebase.firestore();
    auth = firebase.auth();
    storage = firebase.storage();
    mode = "firebase";

    // Kirgen paydalanıwshınıń rolin "users" kolleksiyasınan alamız
    auth.onAuthStateChanged(async (u) => {
      if (!u) { currentUser = null; return notifyAuth(); }
      try {
        const doc = await fs.collection("users").doc(u.uid).get();
        const d = doc.exists ? doc.data() : {};
        currentUser = { uid: u.uid, email: u.email, name: d.name || u.email, role: d.role || null };
      } catch (e) {
        currentUser = { uid: u.uid, email: u.email, name: u.email, role: null };
      }
      notifyAuth();
    });
  }

  /* ---------- Sırtqı API ---------- */
  const DB = {
    get mode() { return mode; },

    /* Bir ret shaqırıladı: Firebase yamasa demo rejimdi tańlaydı */
    init() {
      if (initPromise) return initPromise;
      initPromise = (async () => {
        const cfg = window.FIREBASE_CONFIG;
        if (cfg && cfg.apiKey) {
          try { await initFirebase(cfg); return mode; }
          catch (e) { console.warn("Firebase ulanbadı, demo rejimge ótildi:", e); mode = "demo"; }
        }
        demoPlaces();
        currentUser = lsGet(KEYS.session, null);
        setTimeout(notifyAuth, 0);
        return mode;
      })();
      return initPromise;
    },

    /* ===== ORÍNLAR ===== */
    // all=false: tek jarıyalanǵan orınlar (sayaxatshılar sayti ushın)
    async getPlaces(all = false) {
      if (mode === "firebase") {
        const ref = fs.collection("places");
        const snap = all ? await ref.get() : await ref.where("status", "==", "published").get();
        return docsToArray(snap);
      }
      const list = demoPlaces();
      return all ? list : list.filter((p) => p.status === "published");
    },

    async getPlace(id) {
      if (mode === "firebase") {
        const d = await fs.collection("places").doc(id).get();
        return d.exists ? Object.assign({ id: d.id }, d.data()) : null;
      }
      return demoPlaces().find((p) => p.id === id) || null;
    },

    // Orındı saqlaw (jańa bolsa id payda boladı). Qaytaradı: saqlanǵan orın
    async savePlace(place) {
      const data = clone(place);
      const id = data.id || newId();
      delete data.id;
      if (mode === "firebase") {
        await fs.collection("places").doc(id).set(data);
      } else {
        const list = demoPlaces();
        const i = list.findIndex((p) => p.id === id);
        const full = Object.assign({ id }, data);
        if (i >= 0) list[i] = full; else list.push(full);
        lsSet(KEYS.places, list);
      }
      return Object.assign({ id }, data);
    },

    async deletePlace(id) {
      if (mode === "firebase") return fs.collection("places").doc(id).delete();
      lsSet(KEYS.places, demoPlaces().filter((p) => p.id !== id));
    },

    /* ===== SAYAXATSHÍ XABARLARÍ ===== */
    async addReport(report) {
      const data = Object.assign({}, report, { status: "new", createdAt: Date.now() });
      if (mode === "firebase") return fs.collection("reports").add(data);
      const list = lsGet(KEYS.reports, []);
      list.push(Object.assign({ id: newId() }, data));
      lsSet(KEYS.reports, list);
    },
    async getReports() {
      const list = mode === "firebase" ? docsToArray(await fs.collection("reports").get()) : lsGet(KEYS.reports, []);
      return list.sort((a, b) => b.createdAt - a.createdAt);
    },
    async updateReport(id, patch) {
      if (mode === "firebase") return fs.collection("reports").doc(id).update(patch);
      const list = lsGet(KEYS.reports, []).map((r) => (r.id === id ? Object.assign(r, patch) : r));
      lsSet(KEYS.reports, list);
    },

    /* ===== ÓZGERISLER TARIYXÍ ===== */
    async addHistory(entry) {
      const data = Object.assign({ at: Date.now() }, entry);
      if (mode === "firebase") return fs.collection("history").add(data);
      const list = lsGet(KEYS.history, []);
      list.push(Object.assign({ id: newId() }, data));
      lsSet(KEYS.history, list.slice(-500)); // eń kóbi 500 jazıw saqlanadı
    },
    async getHistory() {
      const list = mode === "firebase"
        ? docsToArray(await fs.collection("history").orderBy("at", "desc").limit(300).get())
        : lsGet(KEYS.history, []);
      return list.sort((a, b) => b.at - a.at);
    },

    /* ===== SÚWRET JÚKLEW ===== */
    // blob — kishireytilgen JPEG, dataUrl — sonıń base64 kórinisi
    async uploadImage(blob, dataUrl, placeId) {
      if (mode === "firebase") {
        try {
          const ref = storage.ref(`places/${placeId || "new"}/${Date.now()}.jpg`);
          await ref.put(blob, { contentType: "image/jpeg" });
          return await ref.getDownloadURL();
        } catch (e) {
          // Storage qosılmaǵan bolsa (mısalı, Blaze tarifi joq) — kishi súwretti Firestore'dıń ózine jazamız
          console.warn("Storage'qa júklenbedi:", e);
          if (dataUrl && dataUrl.length < 700000) return dataUrl;
          throw new Error("Súwret júklenbedi. Firebase Storage'tı qosıń yamasa kishirek súwret tańlań.");
        }
      }
      return dataUrl; // demo rejimde súwret tuwrıdan-tuwrı localStorage'qa jazıladı
    },

    /* ===== KIRIW / SHÍǴÍW ===== */
    async login(email, password) {
      email = (email || "").trim().toLowerCase();
      if (mode === "firebase") {
        await auth.signInWithEmailAndPassword(email, password);
        // rol onAuthStateChanged ishinde júklenedi
        return new Promise((resolve) => {
          let done = false, off = null;
          off = DB.onAuth((u) => {
            if (done || !u || u.email !== email) return;
            done = true; resolve(u);
            setTimeout(() => off && off(), 0);
          });
        });
      }
      const u = (window.DEMO_USERS || []).find((x) => x.email === email && x.password === password);
      if (!u) throw new Error("Login yamasa parol qáte.");
      currentUser = { uid: u.uid, email: u.email, name: u.name, role: u.role };
      lsSet(KEYS.session, currentUser);
      notifyAuth();
      return currentUser;
    },
    async logout() {
      if (mode === "firebase") return auth.signOut();
      localStorage.removeItem(KEYS.session);
      currentUser = null;
      notifyAuth();
    },
    get user() { return currentUser; },
    // Kiriw jaǵdayı ózgergende cb shaqırıladı. Qaytaradı: tıńlawdı toqtatatuǵın funkciya
    onAuth(cb) {
      authListeners.push(cb);
      if (authKnown) cb(currentUser);
      return () => { const i = authListeners.indexOf(cb); if (i >= 0) authListeners.splice(i, 1); };
    },

    /* ===== Qosımsha ===== */
    // Firestore bos bolsa, baslanǵısh 9 orındı júklew (tek bas admin)
    async seedFirebase() {
      const batch = fs.batch();
      const now = Date.now();
      (window.SEED_PLACES || []).forEach((p) => {
        const d = clone(p); const id = d.id; delete d.id;
        Object.assign(d, { createdAt: now, updatedAt: now, updatedBy: "Baslanǵısh maǵlıwmat" });
        batch.set(fs.collection("places").doc(id), d);
      });
      return batch.commit();
    },
    // Demo maǵlıwmatlardı baslanǵısh jaǵdayǵa qaytarıw
    resetDemo() {
      [KEYS.places, KEYS.reports, KEYS.history].forEach((k) => localStorage.removeItem(k));
      demoPlaces();
    }
  };

  window.DB = DB;
})();
