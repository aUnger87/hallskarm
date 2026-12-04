// Väderikoner som ren SVG i svart/vitt: kraftiga streck så att de överlever 1-bitskonverteringen.
const S = 'fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';

const sun = (cx = 50, cy = 50, r = 16) => {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const [x1, y1, x2, y2] = [cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8), cx + Math.cos(a) * (r + 17), cy + Math.sin(a) * (r + 17)];
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }).join('');
  return `<g ${S}><circle cx="${cx}" cy="${cy}" r="${r}"/>${rays}</g>`;
};
const moon = (cx = 50, cy = 50) =>
  `<path ${S} d="M${cx + 10} ${cy - 24} a26 26 0 1 0 14 34 a20 20 0 0 1 -14 -34 z"/>`;
const cloud = (dy = 0, fill = '#fff') =>
  `<path ${S} fill="${fill}" d="M28 ${74 + dy} h46 a14 14 0 0 0 0 -28 a20 20 0 0 0 -38 -4 a13 13 0 0 0 -8 32 z"/>`;
const drops = `<g ${S}><line x1="36" y1="84" x2="31" y2="96"/><line x1="52" y1="84" x2="47" y2="96"/><line x1="68" y1="84" x2="63" y2="96"/></g>`;
const flakes = `<g fill="#000"><circle cx="34" cy="90" r="5"/><circle cx="52" cy="94" r="5"/><circle cx="70" cy="90" r="5"/></g>`;

const ICONS = {
  sun: sun(),
  moon: moon(),
  partly: `${sun(36, 36, 12)}${cloud(8)}`,
  partlyNight: `<g transform="translate(-14 -14) scale(.8)">${moon()}</g>${cloud(8)}`,
  cloud: cloud(),
  fog: `<g ${S}><line x1="18" y1="40" x2="82" y2="40"/><line x1="26" y1="56" x2="74" y2="56"/><line x1="18" y1="72" x2="82" y2="72"/></g>`,
  rain: `${cloud(-10)}${drops}`,
  snow: `${cloud(-10)}${flakes}`,
  sleet: `${cloud(-10)}<g ${S}><line x1="38" y1="84" x2="33" y2="96"/><line x1="66" y1="84" x2="61" y2="96"/></g><circle cx="52" cy="92" r="5" fill="#000"/>`,
  thunder: `${cloud(-10)}<path fill="#000" d="M54 66 L38 88 H50 L44 104 L66 78 H54 L60 66 Z"/>`,
};

export const icon = (name, size) =>
  `<svg viewBox="0 0 100 106" width="${size}" height="${size}" aria-hidden="true">${ICONS[name] ?? ICONS.cloud}</svg>`;
