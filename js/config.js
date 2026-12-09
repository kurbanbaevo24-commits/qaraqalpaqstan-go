/* =========================================================
   FIREBASE SAZLAMALARI
   Firebase konsolınan alınǵan config obyektin usı jerge qoyıń.
   Eger FIREBASE_CONFIG = null bolıp qalsa, sayt "demo rejimde"
   isleydi: barlıq maǵlıwmat brauzerdiń localStorage'ında saqlanadı.
   ========================================================= */
window.FIREBASE_CONFIG = null;

/* Mısalı (óz maǵlıwmatlarıńız benen almastırıń):
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "qaraqalpaqstan-go.firebaseapp.com",
  projectId: "qaraqalpaqstan-go",
  storageBucket: "qaraqalpaqstan-go.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/

/* Joybar sazlamaları */
window.APP_SETTINGS = {
  // OSRM jol tabıw serveri (bepul, gilt kerek emes)
  osrmUrl: "https://router.project-osrm.org/route/v1/driving/",
  // Jolǵa shekem neshe metr shıǵıp ketse, jańa jol izlenedi
  offRouteMeters: 120,
  // Manzilge neshe metr qalǵanda "Jetip keldińiz" shıǵadı
  arriveMeters: 60,
  // Qaraqalpaqstan shegarası (shama menen, tekseriw ushın)
  bounds: { minLat: 41.0, maxLat: 45.6, minLng: 55.9, maxLng: 62.4 }
};
