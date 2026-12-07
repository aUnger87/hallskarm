// Spotpris för el från elprisetjustnu.se (öppet API, ingen nyckel). API:t ger spotpris utan moms. Här läggs elnätets överföringsavgift (`gridFee`) och energiskatt
// (`energyTax`) till, båda i kr/kWh exkl. moms, och sedan moms (`vat`). Fasta avgifter ingår inte.
// Morgondagens priser publiceras runt kl. 13. Priserna kommer per kvart och slås ihop till timmar här.
import { dayKey, addDays, hourOf } from '../time.js';

const HOUR = 3600000;

async function fetchDay(date, area) {
  const [y, m, d] = dayKey(date).split('-');
  const res = await fetch(`https://www.elprisetjustnu.se/api/v1/prices/${y}/${m}-${d}_${area}.json`);
  if (res.status === 404) return []; // morgondagen är inte publicerad än
  if (!res.ok) throw new Error(`elpris ${res.status}`);
  return res.json();
}

/** Kvartspriser → [{ start: Date, price }] per hel timme (medelvärde) */
function toHours(rows, { vat = 0, gridFee = 0, energyTax = 0 } = {}) {
  const byHour = new Map();
  for (const r of rows) {
    const t = new Date(r.time_start);
    const key = Math.floor(t.getTime() / HOUR) * HOUR;
    const b = byHour.get(key) ?? { sum: 0, n: 0 };
    b.sum += (r.SEK_per_kWh + gridFee + energyTax) * (1 + vat);
    b.n += 1;
    byHour.set(key, b);
  }
  return [...byHour.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([key, b]) => ({ start: new Date(key), price: b.sum / b.n }));
}

/** Billigaste sammanhängande block om `len` timmar bland `hours` (som måste ligga i följd) */
function cheapestBlock(hours, len) {
  let best = null;
  for (let i = 0; i + len <= hours.length; i++) {
    const slice = hours.slice(i, i + len);
    if (slice.some((h, j) => j > 0 && h.start - slice[j - 1].start !== HOUR)) continue;
    const avg = slice.reduce((s, h) => s + h.price, 0) / len;
    if (!best || avg < best.avg) best = { start: slice[0].start, end: new Date(slice[len - 1].start.getTime() + HOUR), avg };
  }
  return best;
}

/**
 * Hämtar dagens och morgondagens priser och räknar ut:
 * - hours: kommande 24 timmar från nuvarande timme (för stapeldiagrammet)
 * - now: priset just nu
 * - charge: billigaste blocket på `chargeHours` timmar i natt (från nightFrom till nightTo),
 *   eller null med pending=true om nattens priser inte är publicerade än
 */
export async function getElpris(
  { area = 'SE3', chargeHours = 3, nightFrom = 18, nightTo = 8, vat = 0.25, gridFee = 0, energyTax = 0 } = {},
  now = new Date(),
) {
  const [today, tomorrow] = await Promise.all([fetchDay(now, area), fetchDay(addDays(now, 1), area)]);
  const all = toHours([...today, ...tomorrow], { vat, gridFee, energyTax });
  if (!all.length) throw new Error('inga elpriser');

  const thisHour = Math.floor(now.getTime() / HOUR) * HOUR;
  const upcoming = all.filter((h) => h.start.getTime() >= thisHour).slice(0, 24);

  // "I natt" = från nightFrom ena dagen till nightTo nästa. Efter midnatt men före nightTo
  // är det den pågående natten. Timmar som redan har passerat räknas inte.
  const h = hourOf(now);
  const first = dayKey(h < nightTo ? addDays(now, -1) : now);
  const second = dayKey(h < nightTo ? now : addDays(now, 1));
  const night = all.filter((x) => {
    if (x.start.getTime() < thisHour) return false;
    const [k, hh] = [dayKey(x.start), hourOf(x.start)];
    return (k === first && hh >= nightFrom) || (k === second && hh < nightTo);
  });

  // Hela natten måste vara känd, annars blir "billigast" missvisande (morgondagens priser kommer ca 13)
  const expected = h < nightTo ? nightTo - h : 24 - Math.max(nightFrom, h) + nightTo;
  const complete = night.length >= expected && night.length >= chargeHours;
  const charge = complete ? cheapestBlock(night, chargeHours) : null;

  return {
    area,
    now: upcoming[0]?.price ?? null,
    hours: upcoming,
    charge,
    pending: !complete,
  };
}
