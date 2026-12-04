// Västtrafiks Planera Resa v4. Kräver nyckel från developer.vasttrafik.se.
// Ange antingen VT_AUTH_KEY (färdig autentiseringsnyckel, base64 av id:hemlighet)
// eller VT_CLIENT_ID + VT_CLIENT_SECRET, så räknas nyckeln ut här.
const BASE = 'https://ext-api.vasttrafik.se';

export function authKeyFromEnv(env = process.env) {
  if (env.VT_AUTH_KEY) return env.VT_AUTH_KEY.trim();
  if (env.VT_CLIENT_ID && env.VT_CLIENT_SECRET)
    return Buffer.from(`${env.VT_CLIENT_ID.trim()}:${env.VT_CLIENT_SECRET.trim()}`).toString('base64');
  throw new Error('Ange VT_AUTH_KEY eller VT_CLIENT_ID och VT_CLIENT_SECRET');
}

export async function getToken(authKey = authKeyFromEnv()) {
  const res = await fetch(`${BASE}/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`Västtrafik token: ${res.status} (kontrollera nyckeln och att appen prenumererar på Planera Resa v4)`);
  return (await res.json()).access_token;
}

// "V-TÅG" → "Västtåg", annars linjenumret (t.ex. 525)
const prettyLine = (line = {}) =>
  line.transportMode === 'train' ? (line.name ?? 'Tåg').replace(/en$/, '') : line.shortName ?? line.name ?? '';

export async function getDepartures(cfg, authKey = authKeyFromEnv(), now = new Date()) {
  if (!cfg.stopAreaGid) throw new Error('vasttrafik.stopAreaGid saknas i config.json (kör npm run find-stop)');
  const token = await getToken(authKey);
  const url = `${BASE}/pr/v4/stop-areas/${cfg.stopAreaGid}/departures?limit=30&timeSpanInMinutes=180`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Västtrafik avgångar: ${res.status} (är appen prenumererad på Planera Resa v4?)`);
  const { results = [] } = await res.json();

  return results
    .filter((r) => !cfg.directionContains || r.serviceJourney?.direction?.includes(cfg.directionContains))
    .filter((r) => !cfg.transportModes?.length || cfg.transportModes.includes(r.serviceJourney?.line?.transportMode))
    .map((r) => {
      const planned = new Date(r.plannedTime);
      const actual = new Date(r.estimatedOtherwisePlannedTime ?? r.estimatedTime ?? r.plannedTime);
      return {
        line: prettyLine(r.serviceJourney?.line),
        direction: (r.serviceJourney?.direction ?? '').replace(/,.*$/, ''),
        planned,
        actual,
        delayMin: Math.round((actual - planned) / 60000),
        cancelled: Boolean(r.isCancelled),
        platform: r.stopPoint?.platform ?? '',
      };
    })
    .filter((d) => d.actual >= now)
    .slice(0, cfg.maxDepartures ?? 4);
}
