// „Gemeinde vormerken“: zählt nur, wie oft ein Gemeindename/eine PLZ gefragt wird. Keine E-Mail, keine IP.
// POST /api/vormerken {g}  ·  GET /api/vormerken/daten (Bearer ADMIN_SECRET) = {name: anzahl}, absteigend
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

const OK = /^[\p{L}\d .\-'()/]{2,60}$/u;
const BOT = /bot|crawl|spider|headless|curl|wget|python|axios|node-fetch/i;
const MAX = 20000;

function authorized(h) {
  const s = process.env.ADMIN_SECRET;
  if (!s || !h?.startsWith("Bearer ")) return false;
  const a = Buffer.from(h.slice(7)), b = Buffer.from(s);
  return a.length === b.length && timingSafeEqual(a, b);
}
const norm = (g) => {
  const t = g.normalize("NFC").trim().replace(/\s+/g, " ");
  return /^\d{5}$/.test(t) ? t : t.toLocaleLowerCase("de-DE").replace(/(^|[\s\-(/])\p{L}/gu, (m) => m.toLocaleUpperCase("de-DE"));
};

export default async (req) => {
  const store = getStore({ name: "vormerken" });
  const url = new URL(req.url);
  if (req.method === "GET" && url.pathname.endsWith("/daten")) {
    if (!authorized(req.headers.get("authorization"))) return new Response("", { status: 401 });
    const all = (await store.get("liste", { type: "json" })) || {};
    const sorted = Object.fromEntries(Object.entries(all).sort((a, b) => b[1] - a[1]));
    return Response.json(sorted, { headers: { "cache-control": "no-store" } });
  }
  if (req.method !== "POST") return new Response("", { status: 405 });
  if (BOT.test(req.headers.get("user-agent") || "")) return new Response(null, { status: 204 });
  let g = "";
  try { const raw = await req.text(); if (raw.length > 300) throw 0; g = String(JSON.parse(raw).g || ""); } catch { return new Response("", { status: 400 }); }
  if (!OK.test(g.trim())) return new Response("", { status: 400 });
  const key = norm(g);
  const all = (await store.get("liste", { type: "json" })) || {};
  if (all[key] === undefined && Object.keys(all).length >= MAX) return new Response(null, { status: 204 });
  all[key] = (all[key] || 0) + 1;
  await store.setJSON("liste", all);
  return new Response(null, { status: 204 });
};

export const config = { path: ["/api/vormerken", "/api/vormerken/daten"] };
