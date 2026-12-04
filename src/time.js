// Allt som har med datum och tid att göra, alltid i svensk tid oavsett var koden körs.
export const TZ = 'Europe/Stockholm';

const parts = (date, opts) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, ...opts })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );

/** "2026-11-24" i svensk tid */
export function dayKey(date) {
  const p = parts(date, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p.year}-${p.month}-${p.day}`;
}

/** "06:42" */
export const hhmm = (date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(date);

/** Timme 0–23 i svensk tid */
export const hourOf = (date) => Number(parts(date, { hour: '2-digit', hourCycle: 'h23' }).hour);

/** "tisdag" */
export const weekday = (date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, weekday: 'long' }).format(date);

/** "24 november" */
export const dayMonth = (date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, day: 'numeric', month: 'long' }).format(date);

/** ISO-veckonummer */
export function isoWeek(date) {
  const [y, m, d] = dayKey(date).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
}

/** Lägg till dagar (kalenderdagar, räcker för vår upplösning) */
export const addDays = (date, n) => new Date(date.getTime() + n * 86400000);

/** Midnatt (svensk tid) för det dygn date ligger i */
export function startOfDay(date) {
  // Prova båda möjliga UTC-offset (CET/CEST) och välj den som ger 00:00 lokalt.
  const key = dayKey(date);
  for (const off of [1, 2]) {
    const c = new Date(`${key}T00:00:00+0${off}:00`);
    if (dayKey(c) === key && hourOf(c) === 0) return c;
  }
  return new Date(`${key}T00:00:00Z`);
}

/** "Idag", "Imorgon" eller veckodag med stor bokstav */
export function relativeDayLabel(date, now) {
  const diff = Math.round((startOfDay(date) - startOfDay(now)) / 86400000);
  if (diff === 0) return 'Idag';
  if (diff === 1) return 'Imorgon';
  const w = weekday(date);
  return w.charAt(0).toUpperCase() + w.slice(1);
}

export const isWeekend = (date) => ['lördag', 'söndag'].includes(weekday(date));
