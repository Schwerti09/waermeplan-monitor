// Ausliefern per CLI ohne Netlify-Build (keine Build-Minuten). Erst prüfen, dann deployen.
// Zugang: .netlify/token.txt (Personal Access Token Konto jannssen4, gitignored), Site: .netlify/state.json.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

execSync("node werkzeuge/pruefen.mjs", { stdio: "inherit" });
const token = readFileSync(".netlify/token.txt", "utf8").trim();
const site = JSON.parse(readFileSync(".netlify/state.json", "utf8")).siteId;
execSync("netlify deploy --prod --no-build --dir public --functions netlify/functions", {
  stdio: "inherit",
  env: { ...process.env, NETLIFY_AUTH_TOKEN: token, NETLIFY_SITE_ID: site },
});
