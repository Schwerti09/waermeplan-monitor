# Wärmeplan-Monitor (Kürzel WPM)

Gemeinsame Regeln aller Projekte: `C:\Users\rps-v\GEMEINSAM\REGELN.md` (vor jedem Paket LEHREN.md + IDEEN.md lesen).

## Was
Informationsportal zur kommunalen Wärmeplanung + KfW-458-Zuschussrechner. Geld: Partnerlinks (Awin/ADCELL), als „Anzeige“ markiert, `rel="sponsored"`.
- Phase 1 (seit 12.12.2026): Rechner, Stichtag-Treppe, Gebietsarten, GModG/Bio-Treppe, „Gemeinde vormerken“.
- Phase 2 (ab Jan. 2027): Ortsseiten aus beschlossenen Wärmeplänen – nur mit Beschluss, Quelle (Dokument, Seite, Zitat) und Gebietszuordnung. Reihenfolge nach Vormerk-Zahlen.

## Technik
- Statisch, kein Build: `public/` (index.html, assets/app.css, assets/app.js), Schriften lokal (OFL).
- Functions v2: `netlify/functions/zaehler.mjs` (gleiche API wie HOLIDAY: POST /zaehler, GET /zaehler/daten Bearer ADMIN_SECRET), `vormerken.mjs` (POST /api/vormerken, GET /api/vormerken/daten).
- Netlify-Site `waermeplan-monitor` (ID 5806cea6-1a32-4cf8-991d-25788c9f0c14) im Konto jannssen4 (TWM/HOL/Leitstand). Ausliefern ohne Build: `npm run ausliefern` (prüft erst mit `npm run pruefen`). Token in `.netlify/token.txt`, ADMIN_SECRET in `.env.local` (beides gitignored).
- Solange nur *.netlify.app: Header `X-Robots-Tag: noindex` (netlify.toml). Mit eigener Domain: entfernen, canonical + sitemap setzen, GSC-Property anlegen, Leitstand anbinden.

## Inhaltsregeln
- Förderzahlen nur aus kfw.de (Merkblatt 458 / Programmseite), mit Abrufdatum. Konditionen stehen doppelt: `public/assets/app.js` (STAGES, capAt, klimaAt, incomeBonus) und statisch in `index.html` (Hero-Balken, Treppe) – `werkzeuge/pruefen.mjs` gleicht ab.
- Angekündigtes (Wertschöpfungsbonus, Grundförderung 15 %) nur als beschriftetes Szenario.
- Kontakt-E-Mail im Impressum/Datenschutz: Platzhalter `<!--KONTAKT-->…<!--/KONTAKT-->` bis Rolle die Adresse festlegt – vor Indexierung Pflicht.
- Partner in `PARTNER` (app.js) erst nach Freischaltung eintragen; sonst ehrlicher Ersatz-Hinweis.
