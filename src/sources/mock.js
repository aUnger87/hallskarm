// Exempeldata så att layouten kan utvecklas utan nycklar (npm run preview).
import { addDays, startOfDay, hhmm, hourOf } from '../time.js';

export function mockData(now = new Date()) {
  const today = startOfDay(now);
  const at = (d, h, m = 0) => new Date(addDays(today, d).getTime() + (h * 60 + m) * 60000);
  const mins = (n) => new Date(now.getTime() + n * 60000);

  const upcoming = [3, 6, 9, 12].map((h, i) => {
    const t = new Date(now.getTime() + h * 3600000);
    return { time: t, label: hhmm(t).slice(0, 2), temp: [-1, 1, 2, 0][i], icon: ['partly', 'cloud', 'rain', 'snow'][i] };
  });

  return {
    weather: {
      current: { temp: -2, wind: 3, gust: 7, text: 'Växlande molnighet', icon: 'partly' },
      upcoming, min: -4, max: 2,
    },
    departures: [
      { line: 'Västtåg', direction: 'Göteborg', planned: mins(6), actual: mins(6), delayMin: 0, cancelled: false, platform: '1' },
      { line: '3', direction: 'Göteborg', planned: mins(17), actual: mins(21), delayMin: 4, cancelled: false, platform: '1' },
      { line: 'Västtåg', direction: 'Göteborg', planned: mins(36), actual: mins(36), delayMin: 0, cancelled: true, platform: '1' },
      { line: 'Västtåg', direction: 'Göteborg', planned: mins(51), actual: mins(51), delayMin: 0, cancelled: false, platform: '1' },
    ],
    events: [
      { title: 'Lämning förskolan', start: at(0, 7, 45), end: at(0, 8), allDay: false },
      { title: 'Gymnastik', start: at(0, 17, 0), end: at(0, 18), allDay: false },
      { title: 'Ta med gympapåse', start: at(1, 0), end: at(2, 0), allDay: true },
      { title: 'Innebandyträning', start: at(1, 17, 30), end: at(1, 19), allDay: false },
      { title: 'Tandläkare', start: at(2, 14, 15), end: at(2, 15), allDay: false },
      { title: 'Fredagsmys hos mormor', start: at(2, 18, 0), end: at(2, 21), allDay: false },
    ].filter((e) => e.end > now || e.allDay),
    elpris: (() => {
      const base = Math.floor(now.getTime() / 3600000) * 3600000;
      const curve = (d) => 1.1 + 0.6 * Math.sin(((hourOf(d) - 6) / 24) * 2 * Math.PI) + (hourOf(d) >= 17 && hourOf(d) <= 19 ? 0.5 : 0);
      const hours = Array.from({ length: 24 }, (_, i) => {
        const start = new Date(base + i * 3600000);
        return { start, price: curve(start) };
      });
      const night = hours.filter((x) => hourOf(x.start) >= 0 && hourOf(x.start) < 8);
      const s = night.length >= 3 ? night.slice(1, 4) : null;
      return {
        now: hours[0].price,
        hours,
        charge: s && { start: s[0].start, end: new Date(s[2].start.getTime() + 3600000), avg: s.reduce((a, x) => a + x.price, 0) / 3 },
        pending: !s,
      };
    })(),
    namnsdag: { names: ['Nikolaus', 'Niklas'], family: [], flag: '' },
    lunch: {
      label: hourOf(now) >= 13 ? 'Imorgon' : 'Idag',
      note: '',
      dishes: [
        { type: 'main', text: 'Blodpudding, potatisbullar, cottage cheese och lingon' },
        { type: 'green', text: 'Korv med potatisbullar, cottage cheese och lingon' },
      ],
    },
  };
}
