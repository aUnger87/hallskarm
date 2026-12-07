// Hämtar data, renderar 800×480, konverterar till 1-bit PNG och skriver display.json.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { getWeather } from './sources/weather.js';
import { getDepartures, authKeyFromEnv } from './sources/vasttrafik.js';
import { getEvents } from './sources/calendar.js';
import { getLunch } from './sources/skolmat.js';
import { getElpris } from './sources/elpris.js';
import { getNatavgift } from './sources/natavgift.js';
import { getNamnsdag } from './sources/namnsdag.js';
import { mockData } from './sources/mock.js';
import { renderHtml } from './template.js';
import { hourOf } from './time.js';

const config = JSON.parse(await readFile(new URL('../config.json', import.meta.url)));
const useMock = process.argv.includes('--mock');
// NOW=2026-11-25T07:20:00+01:00 låter dig testa layouten vid en annan tidpunkt
const now = process.env.NOW ? new Date(process.env.NOW) : new Date();
const env = process.env;

// En trasig källa ska aldrig stoppa hela skärmen: den visar i stället ett meddelande i sin ruta.
async function safe(name, fn) {
  try {
    return await fn();
  } catch (err) {
    console.warn(`⚠ ${name}: ${err.message}`);
    return null;
  }
}

const data = useMock
  ? mockData(now)
  : {
      weather: await safe('väder', () => getWeather(config.weather, now)),
      departures: await safe('västtrafik', () => getDepartures(config.vasttrafik, authKeyFromEnv(env), now)),
      events: await safe('kalender', () => getEvents(env.ICAL_URL ?? '', config.calendar, now)),
      lunch: await safe('skolmat', () => getLunch(config.skolmat, now)),
      elpris: config.elpris
        ? await safe('elpris', async () => {
            // Avgifterna läses från elnätsbolagets prissida. Misslyckas det används config.json.
            const fees = await safe('nätavgift', () => getNatavgift(config.elpris));
            if (fees) console.log(`nätavgift: ${fees.gridFee} kr/kWh, energiskatt: ${fees.energyTax} kr/kWh (från prissidan)`);
            return getElpris({ ...config.elpris, ...fees }, now);
          })
        : null,
      namnsdag: config.namnsdag ? await safe('namnsdag', () => getNamnsdag(config.namnsdag, now)) : null,
    };

const html = renderHtml({ ...data, now, config });

// Rendera i Chromium och vänta in typsnitten
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 480 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const shot = await page.screenshot({ type: 'png' });
await browser.close();

// 1-bit: svartvitt med tröskel, palett med två färger
const png = await sharp(shot).greyscale().threshold(150).png({ palette: true, colours: 2 }).toBuffer();

// Utdata: public/<hemlig-sökväg>/dashboard.png + display.json
const secret = env.SECRET_PATH || 'dev';
const outDir = new URL(`../public/${secret}/`, import.meta.url);
await mkdir(outDir, { recursive: true });
await writeFile(new URL('dashboard.png', outDir), png);
await writeFile(new URL('preview.html', outDir), html);

// Uppdateringstakt: tätt på morgonen, glest på dagen, sova på natten
const h = hourOf(now);
const refresh = h >= 6 && h < 9 ? 300 : h >= 9 && h < 21 ? 1800 : Math.min(((30 - h) % 24) * 3600, 6 * 3600);
const hash = createHash('sha1').update(png).digest('hex').slice(0, 10);
const base = (env.PUBLIC_BASE_URL ?? '').replace(/\/$/, '');

await writeFile(
  new URL('display.json', outDir),
  JSON.stringify({ filename: `dashboard-${hash}`, url: `${base}/${secret}/dashboard.png?v=${hash}`, refresh_rate: refresh }, null, 2)
);
// Pages ska inte lista något i roten
await writeFile(new URL('../public/index.html', import.meta.url), '<!doctype html><title>Hallskärm</title>');

console.log(`✓ public/${secret}/dashboard.png (${png.length} byte), nästa uppdatering om ${refresh / 60} min`);
