// SMHI:s öppna prognos-API (snow1g). Ingen nyckel behövs.
import { hourOf, hhmm } from '../time.js';

// SMHI:s vädersymboler 1–27 → svensk text + ikongrupp
const SYMBOLS = {
  1: ['Klart', 'sun'], 2: ['Nästan klart', 'sun'], 3: ['Växlande molnighet', 'partly'],
  4: ['Halvklart', 'partly'], 5: ['Molnigt', 'cloud'], 6: ['Mulet', 'cloud'], 7: ['Dimma', 'fog'],
  8: ['Lätta regnskurar', 'rain'], 9: ['Regnskurar', 'rain'], 10: ['Kraftiga regnskurar', 'rain'],
  11: ['Åskskurar', 'thunder'], 12: ['Lätta byar av snöblandat regn', 'sleet'],
  13: ['Byar av snöblandat regn', 'sleet'], 14: ['Kraftiga byar av snöblandat regn', 'sleet'],
  15: ['Lätta snöbyar', 'snow'], 16: ['Snöbyar', 'snow'], 17: ['Kraftiga snöbyar', 'snow'],
  18: ['Lätt regn', 'rain'], 19: ['Regn', 'rain'], 20: ['Kraftigt regn', 'rain'], 21: ['Åska', 'thunder'],
  22: ['Lätt snöblandat regn', 'sleet'], 23: ['Snöblandat regn', 'sleet'],
  24: ['Kraftigt snöblandat regn', 'sleet'], 25: ['Lätt snöfall', 'snow'], 26: ['Snöfall', 'snow'],
  27: ['Kraftigt snöfall', 'snow'],
};

// Grov dag/natt-regel räcker för att välja sol eller måne (mörkt tidigt på vintern)
function isNight(date) {
  const h = hourOf(date);
  const month = date.getUTCMonth() + 1;
  const winter = month <= 3 || month >= 10;
  return winter ? h < 7 || h >= 17 : h < 5 || h >= 21;
}

const toPoint = (t) => {
  const d = t.data;
  const [text, baseIcon] = SYMBOLS[d.symbol_code] ?? ['', 'cloud'];
  const night = isNight(new Date(t.time));
  const icon = night && baseIcon === 'sun' ? 'moon' : night && baseIcon === 'partly' ? 'partlyNight' : baseIcon;
  return {
    time: new Date(t.time),
    temp: Math.round(d.air_temperature),
    wind: Math.round(d.wind_speed),
    gust: Math.round(d.wind_speed_of_gust),
    precip: d.precipitation_amount_mean,
    text,
    icon,
  };
};

export async function getWeather({ lat, lon }, now = new Date()) {
  const url = `https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${lon}/lat/${lat}/data.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`SMHI svarade ${res.status}`);
  const json = await res.json();

  const points = json.timeSeries.map(toPoint);
  // "Nu" = närmaste timme framåt (eller den senaste om allt ligger bakåt)
  const current = points.find((p) => p.time >= now - 30 * 60000) ?? points[0];

  // Fyra hållpunkter var tredje timme framåt, på jämna klockslag (09, 12, 15 …)
  const upcoming = [];
  for (const p of points) {
    if (p.time <= current.time) continue;
    if (hourOf(p.time) % 3 !== 0) continue;
    upcoming.push({ ...p, label: hhmm(p.time).slice(0, 2) });
    if (upcoming.length === 4) break;
  }

  // Dygnets min/max för de kommande 24 timmarna
  const next24 = points.filter((p) => p.time >= current.time && p.time - current.time <= 864e5);
  const temps = next24.map((p) => p.temp);

  return { current, upcoming, min: Math.min(...temps), max: Math.max(...temps) };
}
