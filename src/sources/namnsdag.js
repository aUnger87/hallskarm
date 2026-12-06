// Namnsdag och flaggdag från Svenska dagar-API:t (sholiday.faboul.se, öppet, ingen nyckel).
import { dayKey } from '../time.js';

/**
 * { names: ['Nikolaus', 'Niklas'], family: ['Alexander'], flag: 'Nobeldagen' | '' }
 * `family` är de namn i config.namnsdag.family som har namnsdag i dag.
 */
export async function getNamnsdag({ family = [] } = {}, now = new Date()) {
  const [y, m, d] = dayKey(now).split('-');
  const res = await fetch(`https://sholiday.faboul.se/dagar/v2.1/${y}/${m}/${d}`);
  if (!res.ok) throw new Error(`namnsdag ${res.status}`);
  const day = (await res.json()).dagar?.[0];
  if (!day) throw new Error('namnsdag saknas');
  const names = day.namnsdag ?? [];
  const lower = names.map((n) => n.toLowerCase());
  return {
    names,
    family: family.filter((f) => lower.includes(f.toLowerCase())),
    flag: day.flaggdag ?? '',
  };
}
