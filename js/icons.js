/* =========================================================
   BELGILER HÁM ILLYUSTRACIYALAR
   - ICONS.glyph(cat)        → kategoriya belgisi (SVG)
   - ICONS.markerHtml(cat)   → kartadaǵı túyreysh-belgi (HTML)
   - ICONS.illustration(cat, seed) → súwret joq orınlar ushın
     avtomatik sızılatuǵın SVG manzara (data: URL)
   - ICONS.image(place)      → orınnıń súwreti yamasa illyustraciyası
   ========================================================= */
(function () {
  /* Kategoriya reńleri */
  const COLORS = {
    museum: "#3d5a98",   // kók — muzey
    fortress: "#c2542d", // kerpish-qızıl — qala
    sacred: "#1f8a78",   // firuza — muqaddes orın
    nature: "#d39a1c"    // sarı — tábiyat
  };

  /* Kategoriya belgileri (24x24, aq sızıqlar) */
  const GLYPHS = {
    // Muzey: ústinli imarat
    museum: '<path d="M3 9.5 12 4l9 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 9.5h16" stroke="currentColor" stroke-width="1.8"/><path d="M6.5 11v6.5M10 11v6.5M14 11v6.5M17.5 11v6.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3.5 20h17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    // Áyyemgi qala: qorǵan diywalı tisleri menen
    fortress: '<path d="M3 20V8h3v2h2.5V8h3v2H14V8h3v2h2.5V8H21v12z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-4a2 2 0 0 1 4 0v4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    // Muqaddes orın: gúmbezli maqbara
    sacred: '<path d="M12 3.2v1.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6.5 11a5.5 5.5 0 0 1 11 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 11h14v9H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-3.5a2 2 0 0 1 4 0V20" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    // Tábiyat (Moynaq): keme
    nature: '<path d="M12 3v10M12 4l5.5 8H12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 14h18l-2.5 4.5h-13z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 21c2 0 2-1 4.5-1s2.5 1 4.5 1 2-1 4.5-1 2.5 1 4.5 1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
  };

  function glyph(cat, size = 24) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${GLYPHS[cat] || GLYPHS.fortress}</svg>`;
  }

  /* Kartadaǵı belgi: tamshı formasındaǵı túyreysh, ishinde kategoriya belgisi */
  function markerHtml(cat) {
    const c = COLORS[cat] || "#ef6f45";
    return `<div class="pin" style="--pin:${c}">
      <svg class="pin-shape" viewBox="0 0 44 54" width="44" height="54" aria-hidden="true">
        <path d="M22 52c-1.2 0-2-.8-2.7-1.7C13 42 4 32.5 4 21.5 4 11.3 12 3 22 3s18 8.3 18 18.5C40 32.5 31 42 24.7 50.3c-.7.9-1.5 1.7-2.7 1.7z" fill="${c}" stroke="#fff" stroke-width="3"/>
      </svg>
      <span class="pin-glyph">${glyph(cat, 20)}</span>
    </div>`;
  }

  /* ---------- Illyustraciyalar ---------- */
  // Kishi tosınnan (seed) turaqlı "tosınnan" san shıǵaradı
  function rnd(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Hár kategoriyanıń aspan reńleri (joqarı → tómen): bir neshe variant — tań, kún, keshki waqıt
  const SKY = {
    fortress: [["#f6b98a", "#fbe3c4", "#fff3df"], ["#f08a6c", "#f8c9a0", "#fde9cf"], ["#9cc7e0", "#e6eef0", "#fbefdc"], ["#c8a0d8", "#f4cdb8", "#fde9d4"]],
    sacred: [["#9fd6cf", "#e4f1ea", "#fbf1df"], ["#f3b58e", "#fbe0c4", "#fdf1de"]],
    museum: [["#b9c8ea", "#e8ecf6", "#fbf1e3"]],
    nature: [["#f4c46a", "#f9dfaa", "#fdf0d6"], ["#e98d5f", "#f6c491", "#fbe6c8"]]
  };

  // Uzaqtaǵı qum tóbeler
  function dunes(r, colors) {
    let s = "";
    colors.forEach((col, i) => {
      const y = 330 + i * 45;
      const a = 20 + r() * 30, b = 20 + r() * 30;
      s += `<path d="M0 ${y} C 90 ${y - a}, 170 ${y + 10}, 250 ${y - b} S 360 ${y - 10}, 400 ${y - a / 2} V 500 H 0 Z" fill="${col}"/>`;
    });
    return s;
  }

  // Áyyemgi qala: tisli diywallar hám minaralar
  function fortressArt(r) {
    // Hár qala ózgeshe: diywal biyikligi, minaralar sanı hám ornı tosınnan
    const tones = [["#c98a55", "#a96a3c", "#dca472"], ["#b8764a", "#8f5634", "#cf9466"], ["#d39a62", "#b07444", "#e3b07c"]];
    const [wall, dark, light] = tones[Math.floor(r() * tones.length)];
    const left = 40 + r() * 40, right = 300 + r() * 60, top = 220 + r() * 40;
    let teeth = "";
    for (let x = left + 10; x < right - 10; x += 22) teeth += `<rect x="${x.toFixed(0)}" y="${top - 14}" width="12" height="16" fill="${wall}"/>`;
    const tower = (x, h) => `<path d="M${x} 340 V ${340 - h} q 20 -14 40 0 V 340 z" fill="${light}"/><path d="M${x + 20} ${340 - h - 7} q 20 7 20 7 V 340 h -20z" fill="${dark}" opacity=".35"/>`;
    const n = 2 + Math.floor(r() * 3);
    let towers = "";
    for (let i = 0; i < n; i++) {
      const x = left - 20 + (i / (n - 1)) * (right - left);
      towers += tower(x.toFixed(0), (340 - top) + 20 + r() * 40);
    }
    const slits = [0.2, 0.4, 0.6, 0.8].map((f) => `<rect x="${(left + f * (right - left)).toFixed(0)}" y="${(top + 24 + r() * 20).toFixed(0)}" width="5" height="16" rx="2.5" fill="${dark}"/>`).join("");
    const gx = left + (right - left) * (0.35 + r() * 0.3);
    return `<g>
      <path d="M${left} 340 V ${top} H ${right} V 340 Z" fill="${wall}"/>
      ${teeth}
      <path d="M${(left + right) / 2} ${top} H ${right} V 340 H ${(left + right) / 2} Z" fill="${dark}" opacity=".22"/>
      ${towers}
      ${slits}
      <path d="M${gx.toFixed(0)} 340 v -38 a 12 12 0 0 1 24 0 v 38z" fill="#7d4a28"/>
    </g>`;
  }

  // Muqaddes orın: gúmbezli maqbara (peshtaq hám firuza gúmbez)
  function sacredArt(r) {
    // Gúmbez reńi hár orında hár túrli: firuza yamasa kók
    const domes = [["#2fa58f", "#1f8a78", "#7fd3c2"], ["#3f7fc4", "#2d64a3", "#9cc3ec"], ["#4bb3a6", "#2f8f84", "#a8e2d9"]];
    const [d1, d2, d3] = domes[Math.floor(r() * domes.length)];
    return `<g>
      <ellipse cx="200" cy="198" rx="64" ry="70" fill="${d1}"/>
      <path d="M200 128 a 64 70 0 0 1 64 70 h -64 z" fill="${d2}"/>
      <path d="M150 140 q 50 -30 100 0" fill="none" stroke="${d3}" stroke-width="3" opacity=".6"/>
      <rect x="196" y="108" width="8" height="24" rx="3" fill="#e0b54a"/>
      <circle cx="200" cy="104" r="7" fill="#e0b54a"/>
      <rect x="132" y="196" width="136" height="20" fill="#d9b483"/>
      <rect x="110" y="214" width="180" height="128" fill="#e8c99b"/>
      <rect x="200" y="214" width="90" height="128" fill="#d3ae7d"/>
      <path d="M155 342 V 262 a 45 45 0 0 1 90 0 V 342 z" fill="#c79b63"/>
      <path d="M170 342 V 268 a 30 32 0 0 1 60 0 V 342 z" fill="#6c4a2c"/>
      <path d="M110 214 h 180" stroke="#1f8a78" stroke-width="8"/>
      <path d="M118 226 h 164" stroke="#2fa58f" stroke-width="3" stroke-dasharray="6 5"/>
      <rect x="92" y="180" width="18" height="162" rx="4" fill="#d9b483"/>
      <rect x="290" y="180" width="18" height="162" rx="4" fill="#c39d6c"/>
      <circle cx="101" cy="176" r="10" fill="#2fa58f"/><circle cx="299" cy="176" r="10" fill="#1f8a78"/>
    </g>`;
  }

  // Muzey: ústinli imarat
  function museumArt() {
    let cols = "";
    for (let i = 0; i < 6; i++) {
      const x = 102 + i * 38;
      cols += `<rect x="${x}" y="226" width="20" height="100" rx="3" fill="${i > 2 ? "#e3dccd" : "#f4efe4"}"/><rect x="${x - 4}" y="222" width="28" height="7" rx="2" fill="#d7cfbd"/>`;
    }
    return `<g>
      <path d="M70 214 L 200 150 L 330 214 Z" fill="#efe8da"/>
      <path d="M200 150 L 330 214 H 200 Z" fill="#ddd3c0"/>
      <circle cx="200" cy="192" r="11" fill="#3d5a98"/>
      <rect x="74" y="212" width="252" height="12" fill="#d7cfbd"/>
      ${cols}
      <rect x="80" y="326" width="240" height="10" fill="#d7cfbd"/>
      <rect x="66" y="336" width="268" height="10" fill="#c9c0ab"/>
      <rect x="184" y="276" width="32" height="50" rx="3" fill="#3d5a98"/>
    </g>`;
  }

  // Tábiyat (Moynaq): qumlıqta qalǵan zeńgir keme
  function natureArt() {
    return `<g transform="rotate(-6 200 300)">
      <path d="M70 280 H 330 L 300 336 H 104 Z" fill="#8a4b2f"/>
      <path d="M200 280 H 330 L 300 336 H 200 Z" fill="#6f3a24"/>
      <path d="M70 280 H 330 l -4 10 H 74 Z" fill="#b4643b"/>
      <circle cx="130" cy="304" r="6" fill="#4f2818"/><circle cx="165" cy="306" r="6" fill="#4f2818"/>
      <path d="M118 316 l 18 8 M 240 310 l 26 -4 M 280 320 l 8 10" stroke="#c97c4c" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <rect x="220" y="238" width="70" height="42" fill="#c9b59a"/>
      <rect x="228" y="248" width="14" height="12" fill="#6f3a24"/><rect x="250" y="248" width="14" height="12" fill="#6f3a24"/><rect x="272" y="248" width="10" height="12" fill="#6f3a24"/>
      <rect x="160" y="160" width="6" height="120" fill="#5b3420"/>
      <path d="M163 170 L 210 250 H 163 Z" fill="none" stroke="#5b3420" stroke-width="2"/>
      <path d="M163 180 L 120 250" stroke="#5b3420" stroke-width="2"/>
    </g>`;
  }

  const ART = { fortress: fortressArt, sacred: sacredArt, museum: museumArt, nature: natureArt };
  const cache = {};

  function illustration(cat, seed = "x") {
    const key = cat + "|" + seed;
    if (cache[key]) return cache[key];
    const r = rnd(seed);
    const skies = SKY[cat] || SKY.fortress;
    const sky = skies[Math.floor(r() * skies.length)];
    const sunX = 80 + r() * 240, sunY = 90 + r() * 50;
    const duneCols = cat === "sacred" ? ["#ecd3a8", "#e3c08c", "#d9ae73"]
      : cat === "museum" ? ["#e9d7b9", "#dfc59e", "#d3b383"]
      : cat === "nature" ? ["#efcf95", "#e5b874", "#d9a45d"]
      : ["#f0c895", "#e6b277", "#d99c5d"];
    // Moynaq ushın tómende qurıǵan teńiz túbi (jarıqlar)
    const cracks = cat === "nature"
      ? `<path d="M30 430 l 40 -10 l 20 18 l 50 -12 M 220 450 l 30 -20 l 40 12 l 60 -8 M 120 470 l 30 -12 l 40 10" stroke="#c48a47" stroke-width="2" fill="none" opacity=".7"/>`
      : `<path d="M40 440 q 30 -6 60 0 M 260 455 q 40 -8 80 0" stroke="#c98d50" stroke-width="2" fill="none" opacity=".5"/>`;
    const birds = r() > 0.4 ? `<path d="M${60 + r() * 80} 70 q 6 -6 12 0 q 6 -6 12 0 M ${250 + r() * 60} 110 q 5 -5 10 0 q 5 -5 10 0" stroke="#5d4a3a" stroke-width="2" fill="none" opacity=".55"/>` : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${sky[0]}"/><stop offset=".55" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[2]}"/>
      </linearGradient></defs>
      <rect width="400" height="500" fill="url(#s)"/>
      <circle cx="${sunX}" cy="${sunY}" r="46" fill="#fff6e0" opacity=".9"/>
      <circle cx="${sunX}" cy="${sunY}" r="70" fill="#fff6e0" opacity=".25"/>
      ${birds}
      <path d="M0 300 C 80 270 140 290 210 272 S 340 262 400 280 V 500 H 0 Z" fill="${duneCols[0]}" opacity=".7"/>
      ${(ART[cat] || fortressArt)(r)}
      ${dunes(r, duneCols.slice(1))}
      ${cracks}
    </svg>`;
    cache[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    return cache[key];
  }

  /* Orınnıń súwreti: júklengen bolsa sonı, bolmasa illyustraciyanı qaytaradı */
  function image(place) {
    return (place && place.image) || illustration(place ? place.category : "fortress", place ? (place.id || "x") : "x");
  }

  window.ICONS = { COLORS, glyph, markerHtml, illustration, image, CATS: ["museum", "fortress", "sacred", "nature"] };
})();
