// Namnsdag och flaggdag från en lokal tabell (data/namnsdagar.json, 2026–2030).
// Tabellen är hämtad från Svenska dagar-API:t (sholiday.faboul.se). API:t svarar 403 till
// GitHubs servrar, så skärmen läser filen i stället. Efter 2030 används samma datum från 2027
// för namnen (de är desamma år från år), men då saknas flaggdagar.
import { readFile } from 'node:fs/promises';
import { dayKey } from '../time.js';

let table;
const load = async () =>
  (table ??= JSON.parse(await readFile(new URL('../../data/namnsdagar.json', import.meta.url), 'utf8')));

/**
 * { names: ['Nikolaus', 'Niklas'], family: ['Alexander'], flag: 'Nobeldagen' | '' }
 * `family` är de familjemedlemmar i config.namnsdag.family som har namnsdag i dag (något av sina namn).
 */
export async function getNamnsdag({ family = [], extra = {} } = {}, now = new Date()) {
  const key = dayKey(now);
  const [, m, d] = key.split('-');
  const data = await load();
  const day = data[key] ?? { n: data[`2027-${m}-${d}`]?.n ?? [] };
  // Egna namnsdagar för namn som saknas i almanackan, t.ex. { "12-25": ["Noel"] }
  const names = [...(day.n ?? []), ...(extra[`${m}-${d}`] ?? [])];
  const lower = names.map((n) => n.toLowerCase());
  return {
    names,
    // Familjemedlem: "Lena" eller { "name": "Alexander", "names": ["Alexander", "Hans"] } för flera namn
    family: family
      .map((f) => (typeof f === 'string' ? { name: f, names: [f] } : f))
      .filter((f) => f.names.some((n) => lower.includes(n.toLowerCase())))
      .map((f) => f.name),
    flag: day.f ?? '',
  };
}
