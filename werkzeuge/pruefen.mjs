// Schnellprüfung vor jeder Auslieferung: Rechner-Zahlen gegen KfW-Konditionen, Syntax, Links, Pflichtseiten.
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

let fehler = 0;
const ok = (b, t) => { console.log((b ? "✓ " : "✗ ") + t); if (!b) fehler++; };

for (const f of ["public/assets/app.js", "netlify/functions/zaehler.mjs", "netlify/functions/vormerken.mjs"]) {
  try { execSync(`node --check ${f}`, { stdio: "pipe" }); ok(true, "Syntax " + f); } catch (e) { ok(false, "Syntax " + f + "\n" + e.stderr); }
}

// Rechnerkern nachbauen und gegen Hand-Rechnungen prüfen (KfW 458, Stand 12.12.2026)
const capAt = (i) => 28000 - 750 * i, klimaAt = (i) => Math.max(0, 16 - 4 * i);
const inc = (e) => (e <= 30000 ? 40 : e <= 40000 ? 30 : e <= 50000 ? 10 : 0);
const g = (i, { cost = 32000, klima = true, self = true, zve = 999999, kid = false } = {}) => {
  const k = self && klima ? klimaAt(i) : 0, b = self ? inc(zve - (kid ? 10000 : 0)) : 0;
  const max = self && zve <= 30000 ? 80 : 70;
  return Math.round(Math.min(cost, capAt(i)) * Math.min(max, 30 + k + b) / 100);
};
ok([0, 1, 2, 3, 4].map((i) => g(i)).join() === "12880,11445,10070,8755,7500", "Schmelz-Reihe Öl→WP 32.000 € = 12.880 … 7.500 €");
ok(g(0, { klima: false }) === 8400, "Gas unter 20 Jahre: 30 % von 28.000 € = 8.400 €");
ok(g(0, { zve: 25000 }) === 22400, "zvE 25.000 €: gedeckelt 80 % von 28.000 € = 22.400 €");
ok(g(0, { zve: 45000, kid: true }) === 19600, "zvE 45.000 € mit Kind: 30+16+30=76 → Deckel 70 % = 19.600 €");
ok(g(0, { self: false }) === 8400, "Vermieter: nur Grundförderung 30 %");

const html = readFileSync("public/index.html", "utf8");
ok(html.includes("12.880 €") && html.includes("7.500 €") && html.includes("−5.380 €"), "Statische Hero-Zahlen passen zur Reihe");
ok(!/Rolf/.test(html), "Kein voller Name auf der Startseite (REGEL 6)");
ok(/KI-Unterstützung/.test(html), "KI-Einsatz offengelegt (REGEL 7)");
for (const p of ["impressum", "datenschutz", "werbehinweis"]) ok(existsSync(`public/${p}/index.html`), `Pflichtseite /${p}/`);
ok(existsSync("public/404.html"), "404-Seite");

if (fehler) { console.error(`\n${fehler} Fehler – nicht ausliefern.`); process.exit(1); }
console.log("\nAlles grün.");
