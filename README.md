# Qaraqalpaqstan GO

Qoraqalpog'istondagi tarixiy joylarni xaritada ko'rsatadigan va sayyohni GPS orqali o'sha joyga olib boradigan maktab loyihasi.

Loyiha 2 ta saytdan iborat. Ikkalasi bitta ma'lumotlar bazasidan foydalanadi.

| Sayt | Fayl | Kim uchun |
|---|---|---|
| Sayyohlar sayti | `index.html` | Hamma. 4 til, xarita, jonli navigatsiya, xabar yuborish |
| Admin panel | `admin.html` | Faqat bosh admin va redaktorlar. Qoraqalpoq tilida |

Texnologiyalar: HTML, CSS va oddiy JavaScript (framework yo'q). Xarita uchun Leaflet + OpenStreetMap, yo'l topish uchun OSRM, ma'lumot, login va rasmlar uchun Firebase.

---

## Fayl tuzilmasi

```
index.html          sayyohlar sayti
admin.html          admin panel
css/style.css       sayyoh sayti dizayni
css/admin.css       admin panel dizayni
js/config.js        Firebase sozlamalari (bo'sh bo'lsa, demo rejim)
js/db.js            ma'lumot qatlami: Firebase YOKI localStorage
js/seed-data.js     9 ta boshlang'ich joy (4 tilda) va demo foydalanuvchilar
js/i18n.js          interfeys matnlari (QQ, UZ, RU, EN)
js/icons.js         kategoriya belgilari va avtomatik SVG illyustratsiyalar
js/app.js           bosh sahifa: menyu, hero, kartochkalar, "Batafsil" oynasi
js/map.js           xarita, legend, joylashuvni aniqlash, joylar ro'yxati
js/navigation.js    "Borish": OSRM yo'li, jonli kuzatish, ovoz, demo yurish
js/report.js        sayyohning xabar berish formasi
js/admin.js         admin: login, rollar, jadval, tekshiruv, xabarlar, tarix
js/admin-form.js    admin: joy qo'shish/o'zgartirish formasi
firestore.rules     Firestore xavfsizlik qoidalari
storage.rules       Storage (rasmlar) xavfsizlik qoidalari
```

Kodning har bir bo'limiga qoraqalpoq tilida izoh yozilgan.

---

## 1. Kompyuterda ishga tushirish (VS Code Live Server)

1. VS Code'da **File → Open Folder** orqali loyiha papkasini oching.
2. Kengaytmalar (Extensions) bo'limidan **Live Server** kengaytmasini o'rnating (muallifi Ritwick Dey).
3. `index.html` faylini o'ng tugma bilan bosib, **Open with Live Server** ni tanlang.
4. Brauzerda `http://127.0.0.1:5500/index.html` ochiladi. Admin panel manzili: `http://127.0.0.1:5500/admin.html`.

> Faylni ikki marta bosib (`file://...` ko'rinishida) ochmang. Xarita va GPS faqat server orqali to'g'ri ishlaydi. `localhost` va `127.0.0.1` da GPS ishlaydi, internetda esa faqat `https` bo'lsa ishlaydi.

### Demo rejim

`js/config.js` faylida `FIREBASE_CONFIG = null` turgan bo'lsa, sayt **demo rejimda** ishlaydi:

- barcha ma'lumot brauzerning `localStorage` xotirasida saqlanadi;
- birinchi ochilganda 9 ta boshlang'ich joy avtomatik yoziladi;
- ikkala sayt bir manzildan ochilgani uchun admin paneldagi o'zgarish sayyoh saytida darhol ko'rinadi (bitta brauzer ichida).

Demo ma'lumotni boshlang'ich holatga qaytarish uchun brauzer konsoliga (F12 → Console) quyidagini yozing:

```js
DB.resetDemo()
```

### Demo loginlar (faqat demo rejimda ishlaydi)

| Rol | Login | Parol | Nima qila oladi |
|---|---|---|---|
| Bosh admin | `admin@demo.local` | `admin123` | Hamma narsa: nashr qilish, tasdiqlash, qaytarish, yashirish, o'chirish |
| Redaktor | `redaktor@demo.local` | `redaktor123` | Joy qo'shish va o'zgartirish. O'zgarishlari "Tekseriwde" holatiga tushadi |

Demo rejimda kirish sahifasida bu foydalanuvchilar ko'rinib turadi. Ustiga bossangiz, avtomatik kiradi.

### Sinfda ko'rsatish uchun

1. **Xarita** bo'limida **Meniń ornım** tugmasini bosing. GPS ishlamasa, xaritani bosib o'z joyingizni belgilang.
2. Ro'yxat eng yaqin joydan boshlab tartiblanadi va har biriga masofa yoziladi.
3. Biror belgini bosib, **Barıw** tugmasini tanlang. Xarita to'liq ekranga ochiladi va yo'l chiziladi.
4. **Demo: jolda júriw** tugmasini bosing. Belgi yo'l bo'ylab o'zi harakatlanadi (taxminan 70 soniyada yetib boradi). Masofa, vaqt, yetib borish soati, progress va burilishlar yangilanib turadi.
5. Manzilga yetganda **Jetip keldińiz!** xabari va **Tariyxın oqıw** tugmasi chiqadi.

---

## 2. Firebase'ni ulash

1. https://console.firebase.google.com ga kiring → **Add project** → loyihaga nom bering (masalan, `qaraqalpaqstan-go`).
2. Loyiha sahifasida **Web** belgisini (`</>`) bosing va ilovani ro'yxatdan o'tkazing. Chiqqan `firebaseConfig` obyektini nusxalab, `js/config.js` fayliga qo'ying:
   ```js
   window.FIREBASE_CONFIG = {
     apiKey: "...",
     authDomain: "....firebaseapp.com",
     projectId: "...",
     storageBucket: "....appspot.com",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
   Bu kalitni saytda ochiq turishi normal holat. Haqiqiy himoyani 6-qadamdagi qoidalar beradi.
3. **Authentication → Sign-in method** bo'limida **Email/Password** usulini yoqing. Keyin **Users** bo'limida admin va redaktorlar uchun foydalanuvchi qo'shing. Har birining **User UID** qiymatini nusxalab oling.
4. **Firestore Database → Create database** ni bosing (production mode). So'ng `users` nomli kolleksiya yarating va har bir foydalanuvchi uchun hujjat qo'shing:
   - **Document ID** = foydalanuvchining UID qiymati
   - maydonlar: `role` (string): `admin` yoki `editor`, `name` (string): masalan `Aziza Qudaybergenova`

   Rol berilmagan foydalanuvchi admin panelga kira olmaydi.
5. **Storage → Get started** orqali rasmlar uchun omborni yoqing.
   > Yangi Firebase loyihalarida Storage uchun **Blaze** tarifi talab qilinishi mumkin. Storage yoqilmasa ham sayt ishlaydi: kichraytirilgan rasm to'g'ridan-to'g'ri Firestore hujjatiga yoziladi (taxminan 500 KB gacha).
6. **Qoidalar:**
   - `firestore.rules` fayli mazmunini **Firestore → Rules** bo'limiga qo'yib, **Publish** ni bosing;
   - `storage.rules` fayli mazmunini **Storage → Rules** bo'limiga qo'yib, **Publish** ni bosing.

   Bu qoidalar quyidagilarni ta'minlaydi:
   - sayyoh faqat nashr qilingan joylarni o'qiy oladi va faqat xabar yubora oladi;
   - redaktor nashr qila olmaydi;
   - o'zgarishlar tarixini o'zgartirib bo'lmaydi.
7. Admin panelga bosh admin sifatida kiring. Baza bo'sh bo'lsa, **Baslanǵısh maǵlıwmatlardı júklew** tugmasi chiqadi. U 9 ta joyni Firestore'ga yozadi.
8. Sayt GitHub Pages'ga joylashtirilgach, **Authentication → Settings → Authorized domains** bo'limiga `SIZNING-LOGIN.github.io` manzilini qo'shing.

---

## 3. GitHub Pages'ga joylash (https)

GPS faqat `https` orqali ishlaydi. GitHub Pages bepul `https` beradi.

1. https://github.com da yangi **public** repository yarating (masalan, `qaraqalpaqstan-go`).
2. **Add file → Upload files** orqali loyihadagi barcha fayl va papkalarni yuklang. `index.html` repository'ning bosh papkasida turishi kerak. Keyin **Commit changes** ni bosing.

   Git bilan ishlasangiz:
   ```powershell
   git init
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Qaraqalpaqstan GO"
   ```
   ```powershell
   git branch -M main
   ```
   ```powershell
   git remote add origin https://github.com/SIZNING-LOGIN/qaraqalpaqstan-go.git
   ```
   ```powershell
   git push -u origin main
   ```
3. Repository'da **Settings → Pages** bo'limiga o'ting. **Source** sifatida **Deploy from a branch** ni tanlang, so'ng `main` va `/ (root)` ni tanlab, **Save** ni bosing.
4. 1–2 daqiqadan keyin sayt quyidagi manzilda ochiladi:
   - `https://SIZNING-LOGIN.github.io/qaraqalpaqstan-go/`
   - admin panel: `https://SIZNING-LOGIN.github.io/qaraqalpaqstan-go/admin.html`

> Firebase ulanmagan bo'lsa, GitHub Pages'da ham sayt demo rejimda ishlayveradi. Bunda har bir foydalanuvchining ma'lumoti faqat o'z brauzerida saqlanadi. Ma'lumot hamma uchun umumiy bo'lishi uchun Firebase'ni ulang.

---

## Tekshirish kerak bo'lgan narsalar

- **Koordinatalar taxminiy.** Kodda `verify: true // TEKSERIW KEREK` deb belgilangan, admin panelda esa "tekseriw kerek" yorlig'i bilan ko'rinadi. Ayniqsa **Mizdaxqan** (42.398, 60.625) xaritada Xo'jayli yonida emas, sharqdagi cho'lda chiqyapti. Xo'jayli taxminan 59.45° uzunlikda joylashgan, shuning uchun bu nuqtani albatta tekshiring. Chilpiq tumani ham taxminiy yozilgan. Koordinatani admin panelda mini-xaritadagi belgini surib to'g'rilash mumkin.
- **Matnlar va manbalar.** Joylar tarixi 4 tilda qisqa yozilgan. Qoraqalpoqcha matnlarni o'qituvchi yoki tilni yaxshi biladigan odam tekshirib chiqishi kerak.
- **Ovozli ko'rsatma.** Brauzerlarda qoraqalpoq tilidagi ovoz deyarli yo'q. Shuning uchun QQ tilida qozoq, o'zbek yoki rus ovozi tanlanadi (qaysi biri bor bo'lsa).
- **OSRM.** Ommaviy server (`router.project-osrm.org`) bepul, lekin so'rovlar soni cheklangan. Server javob bermasa, xaritada to'g'ri chiziq ko'rsatiladi.
