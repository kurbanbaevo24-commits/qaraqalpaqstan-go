/* =========================================================
   TILLER (i18n): qaraqalpaqsha, ózbekshe, orıssha, inglisshe
   HTML'de:  data-i18n="kilt"        → tekst
             data-i18n-html="kilt"   → HTML (mısalı <em>)
             data-i18n-ph="kilt"     → placeholder
   JS'te:    I18N.t("kilt", {n: 5})  → awdarma
             I18N.pick(place.name)   → obyektten tańlanǵan tildegi mán
   ========================================================= */
(function () {
  const LANGS = ["qq", "uz", "ru", "en"];

  const STR = {
    /* ---- Menyu ---- */
    "nav.home": { qq: "Bas bet", uz: "Bosh sahifa", ru: "Главная", en: "Home" },
    "nav.places": { qq: "Tariyxıy orınlar", uz: "Tarixiy joylar", ru: "Исторические места", en: "Historic sites" },
    "nav.map": { qq: "Karta", uz: "Xarita", ru: "Карта", en: "Map" },
    "nav.report": { qq: "Xabar beriw", uz: "Xabar berish", ru: "Сообщить", en: "Report" },
    "nav.openMap": { qq: "Kartanı ashıw", uz: "Xaritani ochish", ru: "Открыть карту", en: "Open the map" },

    /* ---- Hero ---- */
    "hero.eyebrow": { qq: "Qaraqalpaqstan boylap sayaxat", uz: "Qoraqalpog'iston bo'ylab sayohat", ru: "Путешествие по Каракалпакстану", en: "Travel across Karakalpakstan" },
    "hero.title": {
      qq: "Qaraqalpaqstannıń <em>tariyxın</em> óz kózińiz benen kóriń",
      uz: "Qoraqalpog'iston <em>tarixini</em> o'z ko'zingiz bilan ko'ring",
      ru: "Откройте <em>историю</em> Каракалпакстана своими глазами",
      en: "See the <em>history</em> of Karakalpakstan with your own eyes"
    },
    "hero.text": {
      qq: "Áyyemgi qalalar, muqaddes orınlar hám Aral esteligi — barlıǵı bir kartada. Orındı tańlań, GPS sizdi tuwrı sol jerge alıp baradı.",
      uz: "Qadimiy qal'alar, muqaddas joylar va Orol yodgorligi — barchasi bitta xaritada. Joyni tanlang, GPS sizni to'g'ri o'sha yerga olib boradi.",
      ru: "Древние крепости, святые места и память Арала — всё на одной карте. Выберите место, и GPS приведёт вас прямо туда.",
      en: "Ancient fortresses, sacred sites and the memory of the Aral — all on one map. Pick a place and GPS will guide you right there."
    },
    "hero.cta": { qq: "Sayaxattı baslaw", uz: "Sayohatni boshlash", ru: "Начать путешествие", en: "Start exploring" },
    "hero.stat.places": { qq: "tariyxıy orın", uz: "tarixiy joy", ru: "исторических мест", en: "historic sites" },
    "hero.stat.langs": { qq: "til", uz: "til", ru: "языка", en: "languages" },
    "hero.stat.years": { qq: "jıllıq tariyx", uz: "yillik tarix", ru: "лет истории", en: "years of history" },
    "hero.badge": { qq: "Jandı navigaciya", uz: "Jonli navigatsiya", ru: "Живая навигация", en: "Live navigation" },
    "hero.badge2": { qq: "km — eń jaqın orın", uz: "km — eng yaqin joy", ru: "км — ближайшее место", en: "km — nearest site" },

    /* ---- Kategoriyalar ---- */
    "cat.all": { qq: "Barlıǵı", uz: "Barchasi", ru: "Все", en: "All" },
    "cat.museum": { qq: "Muzey", uz: "Muzey", ru: "Музей", en: "Museum" },
    "cat.fortress": { qq: "Áyyemgi qala", uz: "Qadimiy qal'a", ru: "Древняя крепость", en: "Ancient fortress" },
    "cat.sacred": { qq: "Muqaddes orın", uz: "Muqaddas joy", ru: "Святое место", en: "Sacred site" },
    "cat.nature": { qq: "Tábiyat", uz: "Tabiat", ru: "Природа", en: "Nature" },

    /* ---- Orınlar bólimi ---- */
    "places.eyebrow": { qq: "Tariyxıy orınlar", uz: "Tarixiy joylar", ru: "Исторические места", en: "Historic sites" },
    "places.title": { qq: "Qay jerge baramız?", uz: "Qayerga boramiz?", ru: "Куда отправимся?", en: "Where shall we go?" },
    "places.text": {
      qq: "Kategoriyanı tańlań hám orınnıń tariyxı menen tanısıń.",
      uz: "Toifani tanlang va joyning tarixi bilan tanishing.",
      ru: "Выберите категорию и познакомьтесь с историей места.",
      en: "Choose a category and get to know the story of each place."
    },
    "places.empty": { qq: "Bul kategoriyada házirshe orın joq.", uz: "Bu toifada hozircha joy yo'q.", ru: "В этой категории пока нет мест.", en: "No places in this category yet." },

    /* ---- Qalay isleydi ---- */
    "how.eyebrow": { qq: "Qalay isleydi", uz: "Qanday ishlaydi", ru: "Как это работает", en: "How it works" },
    "how.title": { qq: "Úsh ápiwayı qádem", uz: "Uchta oddiy qadam", ru: "Три простых шага", en: "Three simple steps" },
    "how.1t": { qq: "Orındı tańlań", uz: "Joyni tanlang", ru: "Выберите место", en: "Pick a place" },
    "how.1d": { qq: "Kartadan yamasa dizimnen ózińizge unaǵan esteliktı tabıń.", uz: "Xaritadan yoki ro'yxatdan o'zingizga yoqqan yodgorlikni toping.", ru: "Найдите памятник на карте или в списке.", en: "Find a monument on the map or in the list." },
    "how.2t": { qq: "«Barıw»dı basıń", uz: "«Borish»ni bosing", ru: "Нажмите «Маршрут»", en: "Tap “Go”" },
    "how.2d": { qq: "Sayt eń jaqın avtomobil jolın tawıp, kartada sızıp beredi.", uz: "Sayt eng yaqin avtomobil yo'lini topib, xaritada chizib beradi.", ru: "Сайт найдёт кратчайший автомобильный путь и нарисует его.", en: "The site finds the shortest driving route and draws it." },
    "how.3t": { qq: "Tariyxtı oqıń", uz: "Tarixni o'qing", ru: "Читайте историю", en: "Read the story" },
    "how.3d": { qq: "Jetip barǵanıńızda sayt xabar beredi hám orın tariyxın kórsetedi.", uz: "Yetib borganingizda sayt xabar beradi va joy tarixini ko'rsatadi.", ru: "По прибытии сайт сообщит об этом и покажет историю места.", en: "When you arrive, the site tells you and shows the story." },

    /* ---- Karta ---- */
    "map.eyebrow": { qq: "Interaktiv karta", uz: "Interaktiv xarita", ru: "Интерактивная карта", en: "Interactive map" },
    "map.title": { qq: "Barlıq orınlar bir kartada", uz: "Barcha joylar bitta xaritada", ru: "Все места на одной карте", en: "Every site on one map" },
    "map.locate": { qq: "Meniń ornım", uz: "Mening joylashuvim", ru: "Моё местоположение", en: "My location" },
    "map.locating": { qq: "Anıqlanbaqta…", uz: "Aniqlanmoqda…", ru: "Определяем…", en: "Locating…" },
    "map.pickHint": {
      qq: "Ornıńızdı anıqlaw múmkin bolmadı. Kartanı basıp, ózińiz turǵan jerdi belgileń.",
      uz: "Joylashuvni aniqlab bo'lmadi. Xaritani bosib, turgan joyingizni belgilang.",
      ru: "Не удалось определить местоположение. Нажмите на карту, чтобы отметить, где вы.",
      en: "Couldn't detect your location. Tap the map to mark where you are."
    },
    "map.pickNow": { qq: "Kartanı basıp ornıńızdı belgileń", uz: "Xaritani bosib joyingizni belgilang", ru: "Нажмите на карту, чтобы отметить себя", en: "Tap the map to mark yourself" },
    "map.found": { qq: "Ornıńız anıqlandı", uz: "Joylashuvingiz aniqlandi", ru: "Местоположение определено", en: "Location found" },
    "map.you": { qq: "Siz usı jerdesiz", uz: "Siz shu yerdasiz", ru: "Вы здесь", en: "You are here" },
    "map.search": { qq: "Orın izlew…", uz: "Joy qidirish…", ru: "Поиск места…", en: "Search places…" },
    "map.listTitle": { qq: "Orınlar dizimi", uz: "Joylar ro'yxati", ru: "Список мест", en: "List of places" },
    "map.sortedHint": { qq: "Eń jaqınınan baslap", uz: "Eng yaqinidan boshlab", ru: "Сначала ближайшие", en: "Nearest first" },
    "map.legend": { qq: "Belgiler", uz: "Belgilar", ru: "Обозначения", en: "Legend" },
    "map.noGeo": { qq: "Brauzerińiz GPS'ti qollamaydı", uz: "Brauzeringiz GPS'ni qo'llamaydi", ru: "Браузер не поддерживает GPS", en: "Your browser doesn't support GPS" },

    /* ---- Túymeler ---- */
    "btn.details": { qq: "Tolıǵıraq", uz: "Batafsil", ru: "Подробнее", en: "Details" },
    "btn.go": { qq: "Barıw", uz: "Borish", ru: "Маршрут", en: "Go" },
    "btn.close": { qq: "Jabıw", uz: "Yopish", ru: "Закрыть", en: "Close" },
    "btn.report": { qq: "Qáte taptım", uz: "Xato topdim", ru: "Нашёл ошибку", en: "Report an error" },

    /* ---- Tolıq maǵlıwmat ---- */
    "detail.category": { qq: "Kategoriya", uz: "Toifa", ru: "Категория", en: "Category" },
    "detail.district": { qq: "Rayon", uz: "Tuman", ru: "Район", en: "District" },
    "detail.period": { qq: "Dáwiri", uz: "Davri", ru: "Период", en: "Period" },
    "detail.history": { qq: "Tariyxı", uz: "Tarixi", ru: "История", en: "History" },
    "detail.source": { qq: "Derek", uz: "Manba", ru: "Источник", en: "Source" },
    "detail.distance": { qq: "Sizden aralıq", uz: "Sizdan masofa", ru: "Расстояние от вас", en: "Distance from you" },

    /* ---- Navigaciya ---- */
    "nav.remaining": { qq: "Qaldı", uz: "Qoldi", ru: "Осталось", en: "Left" },
    "nav.time": { qq: "Waqıt", uz: "Vaqt", ru: "Время", en: "Time" },
    "nav.eta": { qq: "Jetip barıw", uz: "Yetib borish", ru: "Прибытие", en: "Arrival" },
    "nav.progress": { qq: "{p}% jol júrildi", uz: "{p}% yo'l bosildi", ru: "пройдено {p}%", en: "{p}% of the way done" },
    "nav.to": { qq: "Manzil", uz: "Manzil", ru: "Пункт назначения", en: "Destination" },
    "nav.voice": { qq: "Dawıs", uz: "Ovoz", ru: "Голос", en: "Voice" },
    "nav.demo": { qq: "Demo: jolda júriw", uz: "Demo: yo'lda yurish", ru: "Демо: поехать", en: "Demo: drive the route" },
    "nav.demoStop": { qq: "Demonı toqtatıw", uz: "Demoni to'xtatish", ru: "Остановить демо", en: "Stop demo" },
    "nav.gmaps": { qq: "Google Maps'ta ashıw", uz: "Google Maps'da ochish", ru: "Открыть в Google Maps", en: "Open in Google Maps" },
    "nav.stop": { qq: "Toqtatıw", uz: "To'xtatish", ru: "Завершить", en: "End" },
    "nav.arrived": { qq: "Jetip keldińiz!", uz: "Yetib keldingiz!", ru: "Вы прибыли!", en: "You have arrived!" },
    "nav.arrivedText": { qq: "{name} — sizdiń aldıńızda.", uz: "{name} — sizning oldingizda.", ru: "{name} — прямо перед вами.", en: "{name} is right in front of you." },
    "nav.readHistory": { qq: "Tariyxın oqıw", uz: "Tarixini o'qish", ru: "Читать историю", en: "Read its story" },
    "nav.routing": { qq: "Jol izlenbekte…", uz: "Yo'l qidirilmoqda…", ru: "Строим маршрут…", en: "Finding a route…" },
    "nav.rerouting": { qq: "Siz joldan shıǵıp kettińiz. Jańa jol izlenbekte…", uz: "Siz yo'ldan chiqib ketdingiz. Yangi yo'l qidirilmoqda…", ru: "Вы сошли с маршрута. Строим новый…", en: "You left the route. Finding a new one…" },
    "nav.routeError": { qq: "Jol serverine ulanıp bolmadı — tuwrı sızıq kórsetildi.", uz: "Yo'l serveriga ulanib bo'lmadi — to'g'ri chiziq ko'rsatildi.", ru: "Сервер маршрутов недоступен — показана прямая линия.", en: "Routing server unavailable — showing a straight line." },
    "nav.needLocation": { qq: "Aldın ornıńızdı anıqlaymız…", uz: "Avval joylashuvingizni aniqlaymiz…", ru: "Сначала определим ваше местоположение…", en: "First, let's find where you are…" },
    "nav.gpsLost": { qq: "GPS signalı álsiz", uz: "GPS signali kuchsiz", ru: "Слабый сигнал GPS", en: "Weak GPS signal" },
    "nav.min": { qq: "min", uz: "daq", ru: "мин", en: "min" },
    "nav.hour": { qq: "saat", uz: "soat", ru: "ч", en: "h" },
    "nav.in": { qq: "{d} den keyin {a}", uz: "{d} dan keyin {a}", ru: "Через {d} {a}", en: "In {d}, {a}" },
    "nav.now": { qq: "Házir {a}", uz: "Hozir {a}", ru: "Сейчас {a}", en: "Now {a}" },
    "man.left": { qq: "shepke burılıń", uz: "chapga buriling", ru: "поверните налево", en: "turn left" },
    "man.right": { qq: "ońǵa burılıń", uz: "o'ngga buriling", ru: "поверните направо", en: "turn right" },
    "man.slight left": { qq: "sál shepke burılıń", uz: "biroz chapga buriling", ru: "держитесь левее", en: "bear left" },
    "man.slight right": { qq: "sál ońǵa burılıń", uz: "biroz o'ngga buriling", ru: "держитесь правее", en: "bear right" },
    "man.sharp left": { qq: "keskin shepke burılıń", uz: "keskin chapga buriling", ru: "резко поверните налево", en: "turn sharp left" },
    "man.sharp right": { qq: "keskin ońǵa burılıń", uz: "keskin o'ngga buriling", ru: "резко поверните направо", en: "turn sharp right" },
    "man.straight": { qq: "tuwrı júriń", uz: "to'g'riga yuring", ru: "двигайтесь прямо", en: "go straight" },
    "man.uturn": { qq: "keyin qaytıń", uz: "orqaga qayting", ru: "развернитесь", en: "make a U-turn" },
    "man.roundabout": { qq: "aylanbadan {n}-shıǵıwǵa shıǵıń", uz: "aylanma yo'ldan {n}-chiqishga chiqing", ru: "на круге съезд {n}", en: "at the roundabout take exit {n}" },
    "man.arrive": { qq: "manzilge jetesiz", uz: "manzilga yetasiz", ru: "вы прибудете", en: "you will arrive" },
    "man.depart": { qq: "jolǵa shıǵıń", uz: "yo'lga chiqing", ru: "начните движение", en: "start driving" },

    /* ---- Xabar beriw ---- */
    "report.eyebrow": { qq: "Birge jaqsılayıq", uz: "Birga yaxshilaylik", ru: "Улучшим вместе", en: "Let's improve it together" },
    "report.title": { qq: "Qáte taptıńız ba yamasa jańa orın bilesiz be?", uz: "Xato topdingizmi yoki yangi joy bilasizmi?", ru: "Нашли ошибку или знаете новое место?", en: "Found a mistake or know a new place?" },
    "report.text": {
      qq: "Xabarıńız moderatorǵa baradı. Sayaxatshılar maǵlıwmattı ózleri ózgerte almaydı — onı tek tekserilgen adamlar jarıyalaydı.",
      uz: "Xabaringiz moderatorga boradi. Sayyohlar ma'lumotni o'zlari o'zgartira olmaydi — uni faqat tekshirilgan odamlar joylashtiradi.",
      ru: "Ваше сообщение получит модератор. Посетители не могут менять данные сами — их публикуют только проверенные люди.",
      en: "Your message goes to a moderator. Visitors can't change the data themselves — only trusted people publish it."
    },
    "report.type": { qq: "Xabar túri", uz: "Xabar turi", ru: "Тип сообщения", en: "Message type" },
    "report.typeError": { qq: "Qáte taptım", uz: "Xato topdim", ru: "Нашёл ошибку", en: "I found a mistake" },
    "report.typeNew": { qq: "Jańa orın bilemen", uz: "Yangi joy bilaman", ru: "Знаю новое место", en: "I know a new place" },
    "report.place": { qq: "Orın", uz: "Joy", ru: "Место", en: "Place" },
    "report.newPlace": { qq: "— Dizimde joq jańa orın —", uz: "— Ro'yxatda yo'q yangi joy —", ru: "— Нового места нет в списке —", en: "— A new place not on the list —" },
    "report.name": { qq: "Atıńız (májbúriy emes)", uz: "Ismingiz (majburiy emas)", ru: "Ваше имя (необязательно)", en: "Your name (optional)" },
    "report.contact": { qq: "Telefon yamasa e-mail (májbúriy emes)", uz: "Telefon yoki e-mail (majburiy emas)", ru: "Телефон или e-mail (необязательно)", en: "Phone or e-mail (optional)" },
    "report.message": { qq: "Xabarıńız", uz: "Xabaringiz", ru: "Ваше сообщение", en: "Your message" },
    "report.messagePh": { qq: "Nede qáte bar yamasa jańa orın qay jerde ekenin jazıń…", uz: "Nimada xato borligini yoki yangi joy qayerdaligini yozing…", ru: "Опишите ошибку или где находится новое место…", en: "Describe the mistake or where the new place is…" },
    "report.send": { qq: "Xabardı jiberiw", uz: "Xabarni yuborish", ru: "Отправить", en: "Send message" },
    "report.sent": { qq: "Raxmet! Xabarıńız jiberildi.", uz: "Rahmat! Xabaringiz yuborildi.", ru: "Спасибо! Сообщение отправлено.", en: "Thank you! Your message was sent." },
    "report.short": { qq: "Xabar keminde 10 belgiden ibarat bolıwı kerek.", uz: "Xabar kamida 10 belgidan iborat bo'lishi kerak.", ru: "Сообщение должно быть не короче 10 символов.", en: "The message must be at least 10 characters." },
    "report.fail": { qq: "Jiberiw múmkin bolmadı. Qayta urınıp kóriń.", uz: "Yuborib bo'lmadi. Qayta urinib ko'ring.", ru: "Не удалось отправить. Попробуйте ещё раз.", en: "Couldn't send. Please try again." },

    /* ---- Qarańǵı blok hám footer ---- */
    "cta.eyebrow": { qq: "Qaraqalpaqstan GO", uz: "Qaraqalpaqstan GO", ru: "Qaraqalpaqstan GO", en: "Qaraqalpaqstan GO" },
    "cta.title": { qq: "Shól, qalalar hám juldızlar sizdi kútpekte", uz: "Cho'l, qal'alar va yulduzlar sizni kutmoqda", ru: "Пустыня, крепости и звёзды ждут вас", en: "The desert, the fortresses and the stars await" },
    "cta.text": {
      qq: "Ellikqalanıń qızıl qorǵanlarınan Aral jaǵasındaǵı kemelerge shekem — saparıńızdı házir baslań.",
      uz: "Ellikqal'aning qizil qo'rg'onlaridan Orol bo'yidagi kemalargacha — sayohatingizni hozir boshlang.",
      ru: "От красных крепостей Элликкалы до кораблей на берегу Арала — начните путь прямо сейчас.",
      en: "From the red fortresses of Ellikkala to the ships on the Aral shore — start your journey now."
    },
    "footer.about": {
      qq: "Qaraqalpaqstannıń tariyxıy orınların kartada kórsetetuǵın hám GPS arqalı jol kórsetetuǵın mektep joybarı.",
      uz: "Qoraqalpog'iston tarixiy joylarini xaritada ko'rsatuvchi va GPS orqali yo'l ko'rsatuvchi maktab loyihasi.",
      ru: "Школьный проект: исторические места Каракалпакстана на карте и GPS-навигация к ним.",
      en: "A school project that maps the historic sites of Karakalpakstan and guides you there by GPS."
    },
    "footer.explore": { qq: "Sayt", uz: "Sayt", ru: "Сайт", en: "Site" },
    "footer.categories": { qq: "Kategoriyalar", uz: "Toifalar", ru: "Категории", en: "Categories" },
    "footer.project": { qq: "Joybar", uz: "Loyiha", ru: "Проект", en: "Project" },
    "footer.admin": { qq: "Admin panel", uz: "Admin panel", ru: "Админ-панель", en: "Admin panel" },
    "footer.sources": { qq: "Kartalar: © OpenStreetMap, jollar: OSRM", uz: "Xaritalar: © OpenStreetMap, yo'llar: OSRM", ru: "Карты: © OpenStreetMap, маршруты: OSRM", en: "Maps: © OpenStreetMap, routes: OSRM" },
    "footer.rights": { qq: "Mektep joybarı", uz: "Maktab loyihasi", ru: "Школьный проект", en: "School project" }
  };

  /* Til tanlawdı brauzer yadında saqlaymız */
  let lang = "qq";
  try { const saved = localStorage.getItem("qgo_lang"); if (LANGS.includes(saved)) lang = saved; } catch (e) {}

  const I18N = {
    LANGS,
    get lang() { return lang; },

    // Kilt boyınsha awdarma; {n} sıyaqlı orınlardı almastıradı
    t(key, vars) {
      const row = STR[key];
      let s = row ? (row[lang] || row.qq) : key;
      if (vars) Object.keys(vars).forEach((k) => { s = s.split("{" + k + "}").join(vars[k]); });
      return s;
    },

    // {qq:"..", uz:".."} obyektinen tańlanǵan tildegi mándi alıw (bos bolsa — qaraqalpaqshası)
    pick(obj) {
      if (!obj) return "";
      return obj[lang] || obj.qq || obj.uz || obj.ru || obj.en || "";
    },

    // Bettegi barlıq data-i18n elementlerin jańalaw
    apply(root = document) {
      root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = I18N.t(el.dataset.i18n); });
      root.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = I18N.t(el.dataset.i18nHtml); });
      root.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = I18N.t(el.dataset.i18nPh); });
      document.documentElement.lang = lang === "qq" ? "kaa" : lang;
    },

    // Tildi almastırıw: saqlaw, betti jańalaw hám "langchange" waqıyasın jiberiw
    set(newLang) {
      if (!LANGS.includes(newLang)) return;
      lang = newLang;
      try { localStorage.setItem("qgo_lang", lang); } catch (e) {}
      I18N.apply();
      document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
    }
  };

  window.I18N = I18N;
})();
