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

## Partner (Entscheidung 22.12.2026)
- **Haupt: Aroundhome** – Awin-Merchant 68536, Umsatzbeteiligung „im Regelfall 30 %“ (Awin-Profil), Eigenprogramm auf aroundhome.de nennt 30–50 %. Bezahlt nur, wenn der Lead bei Aroundhome Umsatz macht (bis zu 3 Fachbetriebe). 30 Tage Cookie.
- **Test: Westfalen** – Awin-Merchant 121964, Wärmepumpe: 15 € je ausgefülltem Kontaktformular + 35 € je Sale, 90 Tage Cookie.
- **Prüfen:** More at Home (Awin, „bis zu 45 € je Lead“ – Gewerke klären).
- **Verworfen:** Heizungsfinder/DAA (TradeTracker-Programm geschlossen), Heizungs-Shops wie heizman24 (5 % auf Warenkorb – Zielgruppe will Installateur, nicht Shop).
- **To-do vor Eintrag in `PARTNER`:** bei Aroundhome direkt 30 vs. 30–50 % klären, Storno-Gründe und Regeln für vorgeschalteten Rechner erfragen. Beide Partner parallel ausspielen, nach ~100 Klicks je Partner EPC in Awin vergleichen, Sieger wird Haupt-CTA.
- Partnerwahl ist zweitrangig, solange `noindex` gilt: erst eigene Domain, dann Feintuning.

## Inhaltsregeln
- Förderzahlen nur aus kfw.de (Merkblatt 458 / Programmseite), mit Abrufdatum. Konditionen stehen doppelt: `public/assets/app.js` (STAGES, capAt, klimaAt, incomeBonus) und statisch in `index.html` (Hero-Balken, Treppe) – `werkzeuge/pruefen.mjs` gleicht ab.
- Angekündigtes (Wertschöpfungsbonus, Grundförderung 15 %) nur als beschriftetes Szenario.
- Kontakt-E-Mail im Impressum/Datenschutz: Platzhalter `<!--KONTAKT-->…<!--/KONTAKT-->` bis Rolle die Adresse festlegt – vor Indexierung Pflicht.
- Partner in `PARTNER` (app.js) erst nach Freischaltung eintragen; sonst ehrlicher Ersatz-Hinweis.
