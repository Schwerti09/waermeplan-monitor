// Cookiefreier Seitenzähler (Muster HOLIDAY, gleiche API → Leitstand liest ihn mit dem HOL-Übersetzer).
// POST /zaehler  {p, r?} = Seitenaufruf · {p, k} = Partnerklick (Ziel-Host) · {p, e} = Ereignis aus EVENTS
// GET  /zaehler/daten?tage=30  Header „Authorization: Bearer <ADMIN_SECRET>“ = Tageswerte als JSON
// Gespeichert werden nur Summen je Pfad/Host – keine IP, kein Cookie, keine Kennung, kein User-Agent.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

const EVENTS = new Set(["rechner", "vormerken"]);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|curl|wget|python|axios|node-fetch/i;
const PATH = /^\/[a-z0-9\-/.]{0,150}$/;
const HOST = /^[a-z0-9.-]{1,100}$/;
const MAX_KEYS = 5000;
const berlinDay = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(d);
const bump = (m, k) => { if (m[k] === undefined && Object.keys(m).length >= MAX_KEYS) return; m[k] = (m[k] || 0) + 1; };

function authorized(h) {
  const s = process.env.ADMIN_SECRET;
  if (!s || !h?.startsWith("Bearer ")) return false;
  const a = Buffer.from(h.slice(7)), b = Buffer.from(s);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async (req) => {
  const store = getStore({ name: "zaehler" });
  const url = new URL(req.url);

  if (req.method === "GET" && url.pathname.endsWith("/daten")) {
    if (!authorized(req.headers.get("authorization"))) return new Response("", { status: 401 });
    const days = Math.min(Math.max(Number(url.searchParams.get("tage")) || 30, 1), 400);
    const out = {};
    for (let i = 0; i < days; i++) {
      const key = berlinDay(new Date(Date.now() - i * 86_400_000));
      const d = await store.get(key, { type: "json" });
      if (d) out[key] = d;
    }
    return Response.json(out, { headers: { "cache-control": "no-store" } });
  }

  if (req.method !== "POST") return new Response("", { status: 405 });
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  let msg;
  try {
    const raw = await req.text();
    if (raw.length > 1000) return new Response("", { status: 413 });
    msg = JSON.parse(raw);
  } catch { return new Response("", { status: 400 }); }
  const p = typeof msg.p === "string" ? msg.p.toLowerCase() : "";
  if (!PATH.test(p)) return new Response("", { status: 400 });
  const k = typeof msg.k === "string" && HOST.test(msg.k.toLowerCase()) ? msg.k.toLowerCase() : "";
  const r = typeof msg.r === "string" && HOST.test(msg.r.toLowerCase()) ? msg.r.toLowerCase() : "";
  const e = typeof msg.e === "string" && EVENTS.has(msg.e) ? msg.e : "";
  if (msg.e !== undefined && !e) return new Response("", { status: 400 });

  const key = berlinDay();
  const day = (await store.get(key, { type: "json" })) || { n: 0, v: {}, r: {}, k: {} };
  if (e) bump((day.e ||= {}), e);
  else if (k) bump(day.k, `${k} ${p}`);
  else { day.n++; bump(day.v, p); if (r) bump(day.r, r); }
  await store.setJSON(key, day);
  return new Response(null, { status: 204 });
};

export const config = { path: ["/zaehler", "/zaehler/daten"] };
