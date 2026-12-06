// Säsongsgrejer för skärmen: adventsljusstake och lördagsgodis. Ren svart/vit SVG.
import { dayKey } from './time.js';

const DAY = 86400000;

// Datumdelar → "dagnummer" (UTC-midnatt), så att vi kan räkna hela dagar utan tidszonsstrul
const dayNum = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
};

/** Dagnummer för advent 1–4 det år som `now` ligger i. Fjärde advent = söndagen närmast före julafton (eller julafton själv). */
function adventDays(year) {
  const eve = Date.UTC(year, 11, 24) / DAY;
  const dow = new Date(eve * DAY).getUTCDay(); // 0 = söndag
  const fourth = eve - dow;
  return [fourth - 21, fourth - 14, fourth - 7, fourth];
}

/**
 * Adventsljusstaken: visas från första advent till och med annandag jul.
 * Ett nytt ljus tänds varje advent, och tända ljus brinner ner ungefär
 * 2,5 % av höjden per dag, så att första ljuset är rejält nedbrunnet på julafton.
 */
export function adventCandles(now) {
  const key = dayKey(now);
  const year = Number(key.slice(0, 4));
  const today = dayNum(key);
  const days = adventDays(year);
  if (today < days[0] || today > Date.UTC(year, 11, 26) / DAY) return '';

  const W = 150, H = 96;
  const full = 58, baseY = 82, candleW = 14;
  const xs = [26, 58, 92, 124];

  const candles = days
    .map((litDay, i) => {
      const lit = today >= litDay;
      const burnt = lit ? Math.min(0.75, (today - litDay) * 0.025) : 0;
      const h = Math.round(full * (1 - burnt));
      const x = xs[i] - candleW / 2;
      const top = baseY - h;
      const wick = `<line x1="${xs[i]}" y1="${top}" x2="${xs[i]}" y2="${top - 5}" stroke="#000" stroke-width="2.5" stroke-linecap="round"/>`;
      // Lågan: en droppe med ett vitt hål i mitten, så att den läses som eld och inte som en klump
      const fy = top - 6;
      const flame = lit
        ? `<path fill="#000" d="M${xs[i]} ${fy - 17} C${xs[i] + 9} ${fy - 6} ${xs[i] + 8} ${fy + 1} ${xs[i]} ${fy + 1} C${xs[i] - 8} ${fy + 1} ${xs[i] - 9} ${fy - 6} ${xs[i]} ${fy - 17} Z"/>
           <ellipse cx="${xs[i]}" cy="${fy - 4}" rx="2.4" ry="4" fill="#fff"/>`
        : '';
      return `<rect x="${x}" y="${top}" width="${candleW}" height="${h}" rx="2" fill="#fff" stroke="#000" stroke-width="3"/>${wick}${flame}`;
    })
    .join('');

  // Ljusstaken: en låg bricka med fyra hållare och små fötter
  const holder = `
    ${xs.map((x) => `<rect x="${x - 11}" y="${baseY - 2}" width="22" height="7" rx="2" fill="#000"/>`).join('')}
    <rect x="6" y="${baseY + 4}" width="138" height="7" rx="3.5" fill="#000"/>
    <rect x="18" y="${baseY + 10}" width="10" height="5" rx="1.5" fill="#000"/>
    <rect x="122" y="${baseY + 10}" width="10" height="5" rx="1.5" fill="#000"/>`;

  return `<svg class="advent" width="${Math.round(W * 0.85)}" height="${Math.round(H * 0.85)}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${candles}${holder}</svg>`;
}

/** true om `now` är en lördag (svensk tid) */
export const isSaturday = (now) => new Date(dayNum(dayKey(now)) * DAY).getUTCDay() === 6;

/** Godispåse till lördagen */
export function candyBag(size = 64) {
  return `<svg class="candy" width="${size}" height="${size}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <!-- påsen -->
    <path d="M17 22 L12 58 Q12 61 15 61 H49 Q52 61 52 58 L47 22 Z" fill="#fff" stroke="#000" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- prassligt krås ovanför knuten -->
    <path d="M22 18 L18 6 L25 11 L29 3 L32 11 L36 3 L39 11 L46 6 L42 18 Z" fill="#fff" stroke="#000" stroke-width="3" stroke-linejoin="round"/>
    <!-- knuten och rosetten -->
    <rect x="19" y="17" width="26" height="6" rx="3" fill="#000"/>
    <path d="M32 20 L22 27 L24 20 Z M32 20 L42 27 L40 20 Z" fill="#000"/>
    <!-- godis som syns genom påsen: en klubba, en karamell och några bitar -->
    <circle cx="25" cy="36" r="5" fill="#000"/>
    <circle cx="25" cy="36" r="2" fill="#fff"/>
    <g transform="rotate(-20 40 42)">
      <rect x="35" y="39" width="10" height="7" rx="2" fill="#000"/>
      <path d="M35 42.5 L31 39.5 L31 45.5 Z M45 42.5 L49 39.5 L49 45.5 Z" fill="#000"/>
    </g>
    <rect x="20" y="47" width="7" height="7" rx="1.5" fill="none" stroke="#000" stroke-width="2.5"/>
    <circle cx="33" cy="53" r="3.5" fill="#000"/>
    <path d="M38 52 l6 -3 l1 6 z" fill="#000"/>
  </svg>`;
}
