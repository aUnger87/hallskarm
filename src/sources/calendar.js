// Familjekalendern via iClouds publika ICS-länk (webcal://… fungerar också).
import ical from 'node-ical';
import { startOfDay, addDays, dayKey } from '../time.js';

export async function getEvents(icsUrl, { daysAhead = 3 }, now = new Date()) {
  const url = icsUrl.replace(/^webcal:/i, 'https:');
  const data = await ical.async.fromURL(url);

  const from = startOfDay(now);
  const to = addDays(from, daysAhead);
  const out = [];

  const push = (ev, start, end) => {
    const allDay = ev.datetype === 'date';
    // Dagens händelser som redan är slut visas inte
    if (end <= now && !allDay) return;
    if (end <= from || start >= to) return;
    out.push({ title: ev.summary?.val ?? ev.summary ?? '', start, end, allDay, location: ev.location ?? '' });
  };

  for (const ev of Object.values(data)) {
    if (ev.type !== 'VEVENT' || ev.status === 'CANCELLED') continue;
    const duration = (ev.end ?? ev.start) - ev.start;

    if (!ev.rrule) {
      push(ev, ev.start, ev.end ?? ev.start);
      continue;
    }

    // Återkommande händelse: expandera inom fönstret, hoppa över undantag, använd ändrade tillfällen
    const exdates = new Set(Object.keys(ev.exdate ?? {}).map((k) => k.slice(0, 10)));
    for (const occ of ev.rrule.between(addDays(from, -1), to, true)) {
      const key = dayKey(occ);
      if (exdates.has(key)) continue;
      const override = ev.recurrences?.[key];
      if (override) {
        if (override.status !== 'CANCELLED') push(override, override.start, override.end ?? override.start);
        continue;
      }
      push(ev, occ, new Date(occ.getTime() + duration));
    }
  }

  // Syns i bygg-loggen på GitHub: visar vilken kalender som lästes utan att avslöja länken
  const total = Object.values(data).filter((e) => e.type === 'VEVENT').length;
  const name = data.vcalendar?.['WR-CALNAME'] ?? '';
  console.log(`kalender: "${name}", ${total} händelser i flödet, ${out.length} inom ${daysAhead} dagar`);

  return out.sort((a, b) => a.start - b.start || Number(b.allDay) - Number(a.allDay));
}
