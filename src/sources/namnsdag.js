// Namnsdag och flaggdag från Svenska dagar-API:t (sholiday.faboul.se, öppet, ingen nyckel).
import { dayKey } from '../time.js';

/**
 * { names: ['Nikolaus', 'Niklas'], family: ['Alexander'], flag: 'Nobeldagen' | '' }
 * `family` är de familjemedlemmar i config.namnsdag.family som har namnsdag i dag (något av sina namn).
 */
export async function getNamnsdag({ family = [], extra = {} } = {}, now = new Date()) {
  const [y, m, d] = dayKey(now).split('-');
  const res = await fetch(`https://sholiday.faboul.se/dagar/v2.1/${y}/${m}/${d}`);
  if (!res.ok) throw new Error(`namnsdag ${res.status}`);
  const day = (await res.json()).dagar?.[0];
  if (!day) throw new Error('namnsdag saknas');
  // Egna namnsdagar för namn som saknas i almanackan, t.ex. { "12-25": ["Noel"] }
  const names = [...(day.namnsdag ?? []), ...(extra[`${m}-${d}`] ?? [])];
  const lower = names.map((n) => n.toLowerCase());
  return {
    names,
    // Familjemedlem: "Lena" eller { "name": "Alexander", "names": ["Alexander", "Hans"] } för flera namn
    family: family
      .map((f) => (typeof f === 'string' ? { name: f, names: [f] } : f))
      .filter((f) => f.names.some((n) => lower.includes(n.toLowerCase())))
      .map((f) => f.name),
    flag: day.flaggdag ?? '',
  };
}
