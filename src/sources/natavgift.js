// Läser Lerum Energis överföringsavgift och energiskatten direkt från deras prissida,
// så att elpriset på skärmen följer med när avgifterna ändras. Båda är i kr/kWh exkl. moms.
// Går sidan inte att läsa används värdena i config.json (gridFee, energyTax).

const toKr = (s) => Number(s.replace(/\s/g, '').replace(',', '.')) / 100; // "31,16" öre → 0.3116 kr

// Rimlighetskontroll: ett felläst värde ska aldrig ge konstiga priser på skärmen
const sane = (kr) => Number.isFinite(kr) && kr > 0 && kr < 2;

export async function getNatavgift({ priceUrl = 'https://www.lerumenergi.se/Elnat/Elnatsavgifter' } = {}) {
  const res = await fetch(priceUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (hallskarm)' } });
  if (!res.ok) throw new Error(`prissidan svarade ${res.status}`);
  const text = (await res.text())
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    // Numeriska tecken som &#246; (ö) och namngivna som &ouml;
    .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c)))
    .replace(/&([aou])uml;/gi, (_, c) => ({ a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü' })[c])
    .replace(/&aring;/g, 'å')
    .replace(/&Aring;/g, 'Å')
    .replace(/\s+/g, ' ');

  // "Elöverföringsavgiften är oförändrad 2025–2026: 31,16 öre/kWh exkl. moms"
  const grid = text.match(/(\d+,\d+)\s*öre\/kWh\s*exkl\.?\s*moms/i);
  // "Energiskatt 2026 (2025) 36,0 öre/kWh (43,9 öre/kWh)" – första värdet är innevarande år
  const tax = text.match(/Energiskatt[^\d]*(?:\d{4}[^\d]*)*?(\d+,\d+)\s*öre\/kWh/i);

  const gridFee = grid ? toKr(grid[1]) : NaN;
  const energyTax = tax ? toKr(tax[1]) : NaN;
  if (!sane(gridFee) || !sane(energyTax)) throw new Error('hittade inte avgifterna på prissidan');
  return { gridFee, energyTax };
}
