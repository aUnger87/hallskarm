# Hallskärm

Familjedashboard för en 800×480 e-ink-skärm (reTerminal E1001). GitHub Actions hämtar väder (SMHI),
avgångar (Västtrafik), familjekalendern (iCloud) och skolmat, renderar en HTML-mall till en 1-bitars PNG
och publicerar den på GitHub Pages. Skärmen hämtar bara bilden.

## Kom igång lokalt

```bash
npm install
npx playwright install chromium
npm run preview                                   # exempeldata → public/dev/dashboard.png
NOW=2026-11-25T07:20:00+01:00 npm run preview     # testa en annan tidpunkt
```

Öppna `public/dev/preview.html` i webbläsaren när du jobbar med designen (mallen ligger i `src/template.js`).

## Riktig data

| Vad | Hur |
|---|---|
| Väder | Fungerar direkt. Justera `lat`/`lon` i `config.json`. |
| Västtrafik | Skapa en applikation på developer.vasttrafik.se och prenumerera på **Planera Resa v4**. Använd antingen autentiseringsnyckeln (`VT_AUTH_KEY`) eller nyckel + hemlighet (`VT_CLIENT_ID` + `VT_CLIENT_SECRET`). Hitta hållplatsen med `npm run find-stop -- "Lerum station"` och lägg gid:en i `config.json`. |
| Kalender | iCloud → kalenderns delningsinställningar → Offentlig kalender → kopiera länken. Behandla den som ett lösenord. |
| Skolmat | Hämtas från Lerums kommuns matsedel för grundskolan. Sidan byter adress varje termin; då hittas den nya automatiskt via Måltider-sidan (`indexUrl`). |

Kör sedan `VT_AUTH_KEY=... ICAL_URL=... npm run build`.

## Publicera

1. Lägg koden i ett repo på GitHub.
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Secrets and variables → Actions:
   - Secrets: `VT_AUTH_KEY` (eller `VT_CLIENT_ID` + `VT_CLIENT_SECRET`), `ICAL_URL`, `SECRET_PATH` (lång slumpsträng, t.ex. `openssl rand -hex 16`)
   - Variables: `PUBLIC_BASE_URL` = `https://<användare>.github.io/<repo>`
4. Actions → Bygg hallskärm → Run workflow.

Bilden hamnar på `PUBLIC_BASE_URL/SECRET_PATH/dashboard.png` och `display.json` bredvid talar om
för skärmen hur länge den ska sova (5 min på morgonen, 30 min på dagen, längre på natten).

## Bra att veta

- Allt som publiceras går att nå för den som känner till länken. Därför den hemliga sökvägen.
- GitHubs schemalagda körningar kan bli försenade några minuter, och tiderna i workflow-filen är i UTC.
- Om en källa inte svarar visas ett meddelande i just den rutan; resten av skärmen uppdateras ändå.
