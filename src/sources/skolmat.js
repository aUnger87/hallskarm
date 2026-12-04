// Skolmat från Lerums kommuns webbplats (de slutade publicera på skolmaten.se 2026).
// Sidan byter adress varje termin, så vi letar upp aktuell matsedel via Måltider-sidan.
import * as cheerio from 'cheerio';
import { dayKey, addDays, hourOf, isWeekend, relativeDayLabel } from '../time.js';

const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const UA = { headers: { 'User-Agent': 'hallskarm (privat familjedashboard)' } };

const tidy = (s) =>
  s.replace(/\s+/g, ' ').replace(/\s*\(LL\)\s*/g, ' ').replace(/\s+serveras\s+/g, ' serveras ').trim();

/** Tolkar en matsedelssida till { "2026-11-26": { note, dishes: [{type, text}] } } */
export function parseMenu(html, now = new Date()) {
  const $ = cheerio.load(html);
  const days = {};
  const thisYear = Number(dayKey(now).slice(0, 4));
  const thisMonth = Number(dayKey(now).slice(5, 7)) - 1;

  $('h3').each((_, el) => {
    const heading = $(el).text().replace(/\s+/g, ' ').trim();
    const m = heading.match(/^(\p{L}+dag)\s+(\d{1,2})\s+(\p{L}+)\s*(.*)$/u);
    if (!m) return;
    const month = MONTHS.indexOf(m[3].toLowerCase());
    if (month < 0) return;
    // Årsskiften: en vårtermin som läses i december hör till nästa år, och tvärtom
    let year = thisYear;
    if (month - thisMonth > 6) year--;
    if (thisMonth - month > 6) year++;
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(m[2]).padStart(2, '0')}`;
    if (days[key]) return; // sidan innehåller samma lista två gånger

    const dishes = [];
    const list = $(el).next('ul');
    list.find('li').each((_, li) => {
      $(li).find('br').replaceWith(' ');
      const t = $(li).text().replace(/\s+/g, ' ').trim();
      const d = t.match(/^Dagens\s*(Lunch|Gröna)\s*(.*)$/i);
      if (d && d[2]) dishes.push({ type: d[1].toLowerCase() === 'gröna' ? 'green' : 'main', text: tidy(d[2]) });
      else if (t) dishes.push({ type: 'main', text: tidy(t) });
    });
    days[key] = { note: m[4].trim(), dishes };
  });
  return days;
}

/** Hittar länkarna till matsedlarna för grundskola via Måltider-sidan */
async function findMenuPages(indexUrl) {
  const html = await (await fetch(indexUrl, UA)).text();
  const $ = cheerio.load(html);
  const links = new Set();
  $('a[href*="matsedel-grundskola"]').each((_, a) => links.add(new URL($(a).attr('href'), indexUrl).href));
  return [...links];
}

export async function getLunch({ pageUrl, indexUrl, switchToTomorrowAt = 13 }, now = new Date()) {
  let target = hourOf(now) >= switchToTomorrowAt ? addDays(now, 1) : now;
  while (isWeekend(target)) target = addDays(target, 1);
  const key = dayKey(target);

  // Försök med angiven sida först, sedan alla matsedelssidor som Måltider-sidan länkar till
  const candidates = [pageUrl, ...(indexUrl ? await findMenuPages(indexUrl).catch(() => []) : [])].filter(Boolean);
  for (const url of [...new Set(candidates)]) {
    const res = await fetch(url, UA);
    if (!res.ok) continue;
    const day = parseMenu(await res.text(), now)[key];
    if (day) return { label: relativeDayLabel(target, now), ...day };
  }
  return null; // lov eller ingen matsedel publicerad
}
