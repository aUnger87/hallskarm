// Hittar hållplatsens gid:
//   VT_AUTH_KEY=... npm run find-stop -- "Lerum station"
//   eller VT_CLIENT_ID=... VT_CLIENT_SECRET=... npm run find-stop -- "Lerum station"
import { getToken } from '../src/sources/vasttrafik.js';

const q = process.argv.slice(2).join(' ') || 'Lerum';
const token = await getToken();
const res = await fetch(
  `https://ext-api.vasttrafik.se/pr/v4/locations/by-text?q=${encodeURIComponent(q)}&types=stoparea&limit=10`,
  { headers: { Authorization: `Bearer ${token}` } }
);
const { results = [] } = await res.json();
for (const r of results) console.log(`${r.gid}  ${r.name}`);
if (!results.length) console.log('Inga träffar – prova ett annat namn, t.ex. "Lerum".');
