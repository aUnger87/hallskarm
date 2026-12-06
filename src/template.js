// HTML-mallen för 800×480. Ren svart/vit design: inga gråtoner, kraftiga vikter.
import { icon } from './icons.js';
import { hhmm, weekday, dayMonth, isoWeek, relativeDayLabel, dayKey } from './time.js';
import { adventCandles, candyBag, isSaturday } from './festive.js';

const esc = (s = '') =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const missing = (text) => `<p class="missing">${esc(text)}</p>`;

const shortDay = (date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', weekday: 'short' }).format(date).replace('.', '');

// "17:00–18:30". Saknas sluttid eller är den samma som start visas bara starttiden.
function when(e) {
  if (e.allDay) return 'Heldag';
  const start = hhmm(e.start);
  if (!e.end || e.end <= e.start) return start;
  if (dayKey(e.end) !== dayKey(e.start)) return `${start}–`;
  return `${start}<span class="end">–${hhmm(e.end)}</span>`;
}

// Händelser som slutar en annan dag får en notis efter titeln: "(till tis 10:00)"
function untilNote(e) {
  if (!e.end || e.end <= e.start) return '';
  if (e.allDay) {
    const last = new Date(e.end.getTime() - 86400000); // heldagars sluttid är exklusiv
    return dayKey(last) !== dayKey(e.start) ? ` <span class="until">(t.o.m. ${shortDay(last)})</span>` : '';
  }
  return dayKey(e.end) !== dayKey(e.start) ? ` <span class="until">(till ${shortDay(e.end)} ${hhmm(e.end)})</span>` : '';
}

function agenda(events, now, maxRows) {
  if (!events) return missing('Kalendern gick inte att hämta');
  if (!events.length) return missing('Inget inbokat de närmaste dagarna');

  // Gruppera per dag och fyll på tills raderna tar slut (rubrik räknas som en rad)
  let rows = 0;
  const groups = [];
  for (const ev of events) {
    const label = relativeDayLabel(ev.allDay ? ev.start : ev.start < now ? now : ev.start, now);
    let g = groups.at(-1);
    if (!g || g.label !== label) {
      if (rows + 2 > maxRows) break;
      g = { label, items: [] };
      groups.push(g);
      rows++;
    }
    if (rows + 1 > maxRows) break;
    g.items.push(ev);
    rows++;
  }

  return groups
    .map(
      (g) => `<section class="day">
        <h2>${esc(g.label)}</h2>
        ${g.items
          .map(
            (e) => `<div class="event">
              <span class="when">${when(e)}</span>
              <span class="what">${esc(e.title)}${untilNote(e)}</span>
            </div>`
          )
          .join('')}
      </section>`
    )
    .join('');
}

function weatherBlock(w) {
  if (!w) return missing('Vädret gick inte att hämta');
  const c = w.current;
  return `<div class="now">
      ${icon(c.icon, 76)}
      <div class="temp">${c.temp}°</div>
    </div>
    <p class="cond">${esc(c.text)}, ${c.wind}${c.gust > c.wind + 2 ? `–${c.gust}` : ''} m/s</p>
    <div class="hours">
      ${w.upcoming
        .map((u) => `<div class="hour"><span class="h">${u.label}</span>${icon(u.icon, 40)}<span class="t">${u.temp}°</span></div>`)
        .join('')}
    </div>`;
}

function departureBlock(deps, label, now) {
  if (!deps) return missing('Avgångarna gick inte att hämta');
  if (!deps.length) return missing('Inga avgångar närmaste timmarna');
  return `<h2>${esc(label)}</h2>
    ${deps
      .map((d) => {
        // Ingen nedräkning ("9 min") – den blir fel så fort bilden är några minuter gammal
        const status = d.cancelled ? '<span class="flag">Inställd</span>' : d.delayMin >= 1 ? `<span class="flag">+${d.delayMin} min</span>` : '<span></span>';
        return `<div class="dep${d.cancelled ? ' cancelled' : ''}">
          <span class="clock">${hhmm(d.cancelled ? d.planned : d.actual)}</span>
          <span class="line">${esc(d.line)}</span>
          ${status}
        </div>`;
      })
      .join('')}`;
}

function lunchBlock(lunch) {
  if (!lunch) return '<div class="lunch-label">Skollunch</div><div class="dishes"><span>Ingen matsedel för de närmaste dagarna</span></div>';
  const label = `Lunch<br>${esc(lunch.label.toLowerCase())}`;
  const main = lunch.dishes.find((d) => d.type === 'main');
  const green = lunch.dishes.find((d) => d.type === 'green');
  const lines = [];
  if (lunch.note) lines.push(`<span class="note">${esc(lunch.note)}</span>`);
  if (main) lines.push(`<span>${esc(main.text)}</span>`);
  // Samma rätt för alla (t.ex. soppbuffé) visas bara en gång
  if (green && green.text !== main?.text) lines.push(`<span><b>Grönt:</b> ${esc(green.text)}</span>`);
  if (!lines.length) lines.push('<span>Ingen lunch</span>');
  return `<div class="lunch-label">${label}</div><div class="dishes">${lines.slice(0, 2).join('')}</div>`;
}

export function renderHtml({ weather, departures, events, lunch, now, config }) {
  const day = weekday(now);
  const lunchHtml = lunchBlock(lunch);

  return `<!doctype html>
<html lang="sv"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Barlow+Condensed:wght@600;800&display=block" rel="stylesheet">
<style>
  :root { --ink: #000; --paper: #fff; --cond: 'Barlow Condensed', 'Arial Narrow', sans-serif; --text: 'Atkinson Hyperlegible', Verdana, sans-serif; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 800px; height: 480px; overflow: hidden; background: var(--paper); color: var(--ink); }
  body { font-family: var(--text); display: grid; grid-template-columns: 1fr 286px; grid-template-rows: 1fr 58px; }

  .left { padding: 18px 22px 0 26px; overflow: hidden; }
  header { display: flex; align-items: baseline; justify-content: space-between; }
  h1 { font: 800 92px/0.8 var(--cond); letter-spacing: -1px; }
  .date { font: 600 22px/1 var(--cond); margin-top: 8px; }
  .stamp { font-size: 13px; }
  .corner { align-self: stretch; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; }
  .advent { display: block; margin-top: 2px; }
  h1 { display: flex; align-items: flex-end; gap: 10px; }
  h1 .candy { flex: none; margin-bottom: -4px; }

  .agenda { margin-top: 16px; }
  .day h2 { font: 800 21px/1 var(--cond); margin: 10px 0 4px; border-bottom: 3px solid var(--ink); padding-bottom: 3px; }
  .day:first-child h2 { margin-top: 0; }
  .event { display: grid; grid-template-columns: 118px 1fr; align-items: baseline; height: 29px; }
  .when { font: 800 22px/1 var(--cond); white-space: nowrap; }
  .when .end { font-weight: 600; }
  .until { font-weight: 400; font-size: 16px; }
  .what { font: 700 19px/1.2 var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .right { border-left: 4px solid var(--ink); padding: 16px 18px 0 20px; display: flex; flex-direction: column; }
  .now { display: flex; align-items: center; gap: 10px; }
  .temp { font: 800 78px/0.85 var(--cond); }
  .cond { font: 700 16px/1.25 var(--text); margin-top: 6px; }
  .hours { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 10px; text-align: center; }
  .hour { display: flex; flex-direction: column; align-items: center; }
  .hour .h { font: 600 17px/1 var(--cond); }
  .hour .t { font: 800 22px/1 var(--cond); }

  .transit { margin-top: 14px; border-top: 4px solid var(--ink); padding-top: 10px; }
  .transit h2 { font: 800 21px/1 var(--cond); margin-bottom: 6px; }
  .dep { display: grid; grid-template-columns: 62px 1fr auto; align-items: baseline; height: 31px; }
  .clock { font: 800 26px/1 var(--cond); }
  .line { font: 700 16px/1 var(--text); }
  .in { font: 700 16px/1 var(--text); }
  .flag { font: 700 14px/1 var(--text); background: var(--ink); color: var(--paper); padding: 4px 6px 3px; }
  .cancelled .clock, .cancelled .line { text-decoration: line-through; text-decoration-thickness: 3px; }

  footer { grid-column: 1 / -1; background: var(--ink); color: var(--paper); display: flex; align-items: center; gap: 18px; padding: 0 26px; overflow: hidden; }
  .lunch-label { font: 800 19px/0.95 var(--cond); flex: none; }
  .dishes { display: flex; flex-direction: column; min-width: 0; font: 400 17px/1.2 var(--text); }
  .dishes span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dishes .note { font-weight: 700; }
  .missing { font: 700 17px/1.3 var(--text); margin-top: 8px; }
</style></head>
<body>
  <main class="left">
    <header>
      <div>
        <h1>${esc(day.charAt(0).toUpperCase() + day.slice(1))}${isSaturday(now) ? candyBag(66) : ''}</h1>
        <p class="date">${esc(dayMonth(now))}, vecka ${isoWeek(now)}</p>
      </div>
      <div class="corner">
        <p class="stamp">Uppdaterad ${hhmm(now)}</p>
        ${adventCandles(now)}
      </div>
    </header>
    <div class="agenda">${agenda(events, now, config.calendar.maxRows)}</div>
  </main>
  <aside class="right">
    <div class="weather">${weatherBlock(weather)}</div>
    <div class="transit">${departureBlock(departures, config.vasttrafik.label, now)}</div>
  </aside>
  <footer>${lunchHtml}</footer>
</body></html>`;
}
