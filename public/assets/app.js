// Wärmeplan-Monitor · Seitenlogik (12.12.2026)
// Konditionen KfW 458 laut kfw.de, abgerufen 12.12.2026 (Grundförderung 30 %, Klimabonus 16 % −4 Pp./Halbjahr ab 01.02.2027,
// Höchstbetrag 1. WE 28.000 € −750 €/Halbjahr, Einkommensbonus 40/30/10 % bis 30/40/50 T€ (+10 T€ mit Kind), Deckel 70 % bzw. 80 %).
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const eur = (n) => Math.round(n).toLocaleString("de-DE") + " €";
  const D = (y, m, d) => new Date(y, m - 1, d);
  const fmt = (d) => d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Partner (erst nach Freischaltung im Netzwerk eintragen; null = ehrlicher Ersatz-Hinweis) ----------
  const PARTNER = {
    wp: null, // z. B. { url: "https://www.awin1.com/cread.php?...", host: "aroundhome.de", text: "Wärmepumpen-Angebote aus Ihrer Region vergleichen", sub: "Bis zu drei Fachbetriebe, kostenlos und unverbindlich", btn: "Angebote anfordern" }
  };

  // ---------- Konditionen ----------
  const STAGES = [D(2026, 7, 21), D(2027, 2, 1), D(2027, 8, 1), D(2028, 2, 1), D(2028, 8, 1)];
  const capAt = (i) => 28000 - 750 * i;
  const klimaAt = (i) => Math.max(0, 16 - 4 * i);
  const KLIMA_WORKING = ["oel", "etage", "kohle", "nsp"]; // nur funktionstüchtig
  const KLIMA_AGE = ["gas20"]; // mind. 20 Jahre alt
  const incomeBonus = (e) => (e <= 30000 ? 40 : e <= 40000 ? 30 : e <= 50000 ? 10 : 0);
  const SCEN_FROM = 2; // Szenario Grundförderung 15 % (+15 % EU) vereinfacht ab Stichtag 01.08.2027

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const cur = Math.max(0, STAGES.filter((s) => s <= today).length - 1);
  const next = STAGES.find((s) => s > today);
  const label = (i) => (i === 0 ? "bis " + fmt(new Date(STAGES[1] - 864e5)) : "ab " + fmt(STAGES[i]));
  const short = (i) => (i === 0 ? "bis 31.01.27" : "ab " + STAGES[i].toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit" }));

  // ---------- Theme ----------
  $("[data-theme-toggle]")?.addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("wpm-theme", root.dataset.theme); } catch (e) {}
  });

  // ---------- Stichtag + Countdown ----------
  if (next) {
    $$("[data-next-long]").forEach((el) => (el.textContent = next.toLocaleDateString("de-DE", { day: "numeric", month: "long" })));
    $$("[data-next-short]").forEach((el) => (el.textContent = fmt(next)));
    const cd = { d: $('[data-cd="d"]'), h: $('[data-cd="h"]'), m: $('[data-cd="m"]'), s: $('[data-cd="s"]') };
    const pad = (n) => String(n).padStart(2, "0");
    const tick = () => {
      const ms = Math.max(0, next - Date.now());
      const t = Math.floor(ms / 1000);
      cd.d.textContent = Math.floor(t / 86400);
      cd.h.textContent = pad(Math.floor((t % 86400) / 3600));
      cd.m.textContent = pad(Math.floor((t % 3600) / 60));
      cd.s.textContent = pad(t % 60);
    };
    tick(); setInterval(tick, 1000);
  } else {
    const c = $(".clock"); if (c) c.hidden = true;
  }
  $$(".stair").forEach((el) => { const i = +el.dataset.i; if (i === cur) el.classList.add("cur"); if (i < cur) el.classList.add("past"); });

  // ---------- Rechner ----------
  const form = $("#cf");
  const chipBox = $("[data-stage-chips]");
  chipBox.innerHTML = STAGES.map((s, i) => `<label class="chip"><input type="radio" name="stage" value="${i}" ${i < cur ? "disabled" : ""} ${i === cur ? "checked" : ""}><span>${label(i)}${i === cur ? " · jetzt" : ""}</span></label>`).join("");

  const read = () => {
    const f = new FormData(form);
    return {
      old: f.get("old"), mass: f.get("mass"), self: f.get("self") === "1",
      inc: +f.get("inc"), kid: $("#kid").checked, works: $("#works").checked,
      cost: +$("#cost").value, i: +f.get("stage"), wsb: $("#wsb").checked, eu: $("#eu").checked,
    };
  };
  const grantFor = (i, v) => {
    const scen = v.wsb && v.mass === "wp" && i >= SCEN_FROM;
    const base = scen ? 15 + (v.eu ? 15 : 0) : 30;
    const klimaOk = v.self && (KLIMA_AGE.includes(v.old) || (KLIMA_WORKING.includes(v.old) && v.works));
    const klima = klimaOk ? klimaAt(i) : 0;
    const eff = v.inc - (v.kid ? 10000 : 0);
    const inc = v.self ? incomeBonus(eff) : 0;
    const max = v.self && v.inc <= 30000 ? 80 : 70; // vorsichtig: 80 % nur bei zvE bis 30.000 €
    const sum = base + klima + inc;
    const rate = Math.min(max, sum);
    const cap = capAt(i);
    const basis = Math.min(v.cost, cap);
    return { base, klima, inc, max, sum, rate, cap, basis, grant: Math.round((basis * rate) / 100), klimaOk, scen };
  };

  // Zahlen weich hochzählen
  const tweens = new WeakMap();
  const animate = (el, to, prefix = "") => {
    if (!el) return;
    const from = tweens.get(el) ?? to;
    tweens.set(el, to);
    if (reduce || from === to) { el.textContent = prefix + eur(to); return; }
    const t0 = performance.now(), dur = 520;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = prefix + eur(from + (to - from) * e);
      if (k < 1 && tweens.get(el) === to) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const R = (k) => $(`[data-r="${k}"]`);
  function calc() {
    const v = read();
    $("[data-works]").hidden = !KLIMA_WORKING.includes(v.old);
    $("[data-eu]").hidden = !(v.wsb && v.mass === "wp");
    $$("[data-needs-self]").forEach((el) => (el.toggleAttribute("data-off", !v.self)));
    $("#cost-out").textContent = eur(v.cost);

    const r = grantFor(v.i, v);
    R("when").textContent = label(v.i);
    animate(R("grant"), r.grant);
    R("rate").textContent = `${r.rate} % von ${eur(r.basis)}${v.cost > r.cap ? ` (Höchstbetrag ${eur(r.cap)})` : ""}`;
    animate(R("own"), Math.max(0, v.cost - r.grant));

    // Zusammensetzung
    const scale = r.rate / Math.max(r.sum, 1);
    R("stack").innerHTML = [["p-base", r.base], ["p-klima", r.klima], ["p-inc", r.inc]].map(([c, p]) => `<i class="${c}" style="width:${p * scale}%"></i>`).join("");
    const parts = [`<li style="--c:var(--c-dez)">Grundförderung ${r.base} %${r.scen ? " (Szenario)" : ""}</li>`];
    parts.push(r.klima ? `<li style="--c:var(--heat)">Klimabonus ${r.klima} %</li>` : `<li class="x">${!v.self ? "Klimabonus nur für Selbstnutzer" : !r.klimaOk ? (v.old === "gas" ? "kein Klimabonus: Gasheizung unter 20 Jahre" : KLIMA_WORKING.includes(v.old) ? "kein Klimabonus: alte Heizung defekt" : "kein Klimabonus für diese Altheizung") : "Klimabonus ausgelaufen"}</li>`);
    if (v.self) parts.push(r.inc ? `<li style="--c:var(--c-h2)">Einkommensbonus ${r.inc} %</li>` : `<li class="x">kein Einkommensbonus</li>`);
    else parts.push(`<li class="x">Einkommensbonus nur für Selbstnutzer</li>`);
    if (r.sum > r.max) parts.push(`<li class="x">gedeckelt auf ${r.max} %</li>`);
    R("parts").innerHTML = parts.join("");

    // Verlust bis zum nächsten Stichtag
    if (v.i < STAGES.length - 1) {
      const n = grantFor(v.i + 1, v), loss = r.grant - n.grant;
      R("next-l").textContent = "Weniger " + label(v.i + 1);
      animate(R("loss"), loss, loss > 0 ? "−" : "");
    } else { R("next-l").textContent = "Letzte bekannte Stufe"; R("loss").textContent = "0 €"; tweens.set(R("loss"), 0); }

    // Schmelz-Balken
    const all = STAGES.map((_, i) => grantFor(i, v).grant), top = Math.max(...all, 1);
    R("bars").innerHTML = all.map((g, i) => `<div class="rm ${i === v.i ? "now" : ""} ${i < cur ? "past" : ""}"><span>${short(i)}</span><i style="transform:scaleX(${(g / top).toFixed(3)})"></i><b>${eur(g)}</b></div>`).join("");

    // Nächster Schritt (Partner nur, wenn freigeschaltet)
    const p = v.mass === "wp" ? PARTNER.wp : null;
    R("cta").innerHTML = p
      ? `<b><span class="ad">Anzeige</span>${p.text}</b><p>${p.sub}</p><a class="btn btn-heat btn-s" href="${p.url}" rel="sponsored noopener" target="_blank" data-aff="${p.host}">${p.btn} →</a>`
      : v.mass === "netz"
      ? `<b>Nächster Schritt: Netzbetreiber fragen</b><p>Erschließungsjahr, Anschlusskosten und Wärmepreis klären. Der Wärmeplan Ihrer Gemeinde nennt meist den Versorger.</p>`
      : `<b>Nächster Schritt: Fachleute finden</b><p>Für den Antrag brauchen Sie die Bestätigung eines Fachbetriebs oder Energieeffizienz-Experten. Die offizielle Expertenliste führt die Deutsche Energie-Agentur.</p><a class="btn btn-heat btn-s" href="https://www.energie-effizienz-experten.de/" rel="noopener" target="_blank">Expertenliste öffnen →</a>`;

    // Dock (Handy)
    animate($("[data-dock-grant]"), r.grant);
    const dn = $("[data-dock-next]"), dl = $("[data-dock-loss]");
    if (v.i < STAGES.length - 1) { const n = grantFor(v.i + 1, v); dn.textContent = short(v.i + 1); dl.textContent = (r.grant - n.grant > 0 ? "−" : "") + eur(r.grant - n.grant); }
    else { dn.textContent = "letzte Stufe"; dl.textContent = "0 €"; }
  }
  form.addEventListener("input", calc);
  form.addEventListener("change", calc);
  calc();

  // Dock nur zeigen, solange der Check sichtbar ist, das Ergebnis aber nicht
  const dock = $("[data-dock]");
  if (dock && "IntersectionObserver" in window) {
    let inCheck = false, resVis = false;
    const upd = () => dock.classList.toggle("on", inCheck && !resVis);
    new IntersectionObserver((e) => { inCheck = e[0].isIntersecting; upd(); }, { rootMargin: "-30% 0px -30% 0px" }).observe($("#cf"));
    new IntersectionObserver((e) => { resVis = e[0].isIntersecting; upd(); }, { threshold: 0.25 }).observe($(".res-card"));
  }

  // ---------- Gebiete ----------
  const ZONES = {
    net: { n: "Wärmenetzgebiet", c: "var(--c-net)", t: "Die Gemeinde hält hier ein Wärmenetz für wahrscheinlich. Ob und wann es kommt, entscheidet der Netzbetreiber.", a: ["Fragen Sie den Versorger nach Erschließungsjahr, Anschlusskosten und Wärmepreis.", "Der Plan verpflichtet Sie nicht zum Anschluss. Verbindlich wäre erst eine Satzung oder Ihr Vertrag.", "Auch der Anschluss an ein Wärmenetz wird über KfW 458 gefördert."] },
    dez: { n: "Dezentrale Versorgung", c: "var(--c-dez)", t: "Hier ist kein Wärmenetz vorgesehen. Jedes Haus versorgt sich selbst, meist mit einer Wärmepumpe.", a: ["Holen Sie zwei bis drei Angebote ein und lassen Sie die Heizlast berechnen.", "Stellen Sie den KfW-Antrag vor Auftragsbeginn – am besten vor dem nächsten Stichtag."] },
    pru: { n: "Prüfgebiet", c: "var(--c-pru)", t: "Die Gemeinde hat noch nicht entschieden, ob hier ein Netz wirtschaftlich ist. Die Antwort kommt mit der Fortschreibung des Plans, spätestens nach fünf Jahren.", a: ["Läuft Ihre Heizung noch, fragen Sie die Gemeinde nach dem Zeitplan der Prüfung.", "Ist sie defekt, kostet Warten Geld: Der Zuschuss sinkt mit jedem Stichtag."] },
    h2: { n: "Wasserstoffnetzgebiet", c: "var(--c-h2)", t: "Hier wird eine spätere Versorgung über ein Wasserstoffnetz erwogen. Verfügbarkeit und Preis von Wasserstoff fürs Heizen sind offen.", a: ["Fragen Sie den Gasnetzbetreiber, ob ein verbindlicher Umstellungsfahrplan vorliegt.", "Vergleichen Sie die Kosten mit einer Wärmepumpe, bevor Sie in eine neue Gasheizung investieren."] },
  };
  const info = $("[data-zone-info]");
  const tabs = `<div class="zone-tabs">${Object.entries(ZONES).map(([k, z]) => `<button type="button" data-z="${k}" style="--z:${z.c}" aria-pressed="false">${z.n}</button>`).join("")}</div>`;
  function showZone(k) {
    const z = ZONES[k];
    info.style.setProperty("--z", z.c);
    info.innerHTML = tabs + `<h3>${z.n}</h3><p class="zi-t">${z.t}</p><ul>${z.a.map((x) => `<li>${x}</li>`).join("")}</ul>`;
    $$(".zone-tabs button", info).forEach((b) => { b.setAttribute("aria-pressed", b.dataset.z === k); b.onclick = () => showZone(b.dataset.z); });
    $$(".town .zone").forEach((g) => g.classList.toggle("on", g.dataset.z === k));
  }
  $$(".town .zone").forEach((g) => {
    g.addEventListener("click", () => showZone(g.dataset.z));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showZone(g.dataset.z); } });
  });
  showZone("dez");

  // ---------- Vormerken ----------
  const vm = $("[data-vormerken]");
  vm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("[data-vm-msg]"), inp = $("#vm-g"), g = inp.value.trim();
    if (!/^[\p{L}\d .\-'()/]{2,60}$/u.test(g)) { msg.className = "vm-msg"; msg.textContent = "Bitte einen Gemeindenamen oder eine fünfstellige PLZ eingeben."; return; }
    msg.className = "vm-msg"; msg.textContent = "Wird vorgemerkt …";
    try {
      const r = await fetch("/api/vormerken", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ g }) });
      if (!r.ok && r.status !== 204) throw new Error(r.status);
      msg.className = "vm-msg ok"; msg.textContent = `Danke – „${g}“ ist vorgemerkt. Je öfter gefragt, desto früher werten wir aus.`; inp.value = "";
      ping({ e: "vormerken" });
    } catch { msg.className = "vm-msg"; msg.textContent = "Das hat gerade nicht geklappt. Bitte später noch einmal versuchen."; }
  });

  // ---------- Auftauchen ----------
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12 });
    $$(".reveal, .bio").forEach((el) => io.observe(el));
  } else $$(".reveal, .bio").forEach((el) => el.classList.add("in"));

  // ---------- Zähler (cookiefrei, nur Pfad + Herkunfts-Host) ----------
  function ping(extra) {
    try {
      const body = JSON.stringify({ p: location.pathname, ...extra });
      if (navigator.sendBeacon) navigator.sendBeacon("/zaehler", new Blob([body], { type: "application/json" }));
      else fetch("/zaehler", { method: "POST", body, keepalive: true });
    } catch (e) {}
  }
  let ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; if (ref === location.hostname) ref = ""; } catch (e) {}
  ping(ref ? { r: ref } : {});
  document.addEventListener("click", (e) => { const a = e.target.closest("a[data-aff]"); if (a) ping({ k: a.dataset.aff }); });
  let checked = false; form.addEventListener("change", () => { if (!checked) { checked = true; ping({ e: "rechner" }); } });

  // ---------- Isothermen (Wärmebild im Hero) ----------
  const cv = $(".iso");
  if (cv && cv.getContext) {
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, field = null, running = true, visible = true;
    const CELL = 18;
    const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    const src = Array.from({ length: 5 }, (_, k) => ({ a: Math.random() * 6.28, r: 0.18 + k * 0.05, s: 0.00012 + k * 0.00004, w: 0.6 + Math.random() * 0.6 }));
    const resize = () => {
      const b = cv.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / CELL) + 1; rows = Math.ceil(H / CELL) + 1; field = new Float32Array(cols * rows);
    };
    const css = getComputedStyle(document.documentElement);
    const col = () => [css.getPropertyValue("--c-dez").trim(), css.getPropertyValue("--c-pru").trim(), css.getPropertyValue("--c-net").trim(), css.getPropertyValue("--heat2").trim()];
    const LV = [0.35, 0.55, 0.75, 0.95, 1.15, 1.35, 1.6];
    function draw(t) {
      const cx = W * 0.62, cy = H * 0.48;
      const P = src.map((s) => ({ x: cx + Math.cos(s.a + t * s.s) * W * s.r, y: cy + Math.sin(s.a * 1.3 + t * s.s * 1.4) * H * s.r * 1.1, w: s.w }));
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
      const R2 = (Math.min(W, H) * 0.32) ** 2, M2 = (Math.min(W, H) * 0.16) ** 2;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = i * CELL, y = j * CELL; let v = 0;
        for (const p of P) { const dx = x - p.x, dy = y - p.y; v += p.w * Math.exp(-(dx * dx + dy * dy) / R2); }
        const mx = x - mouse.x, my = y - mouse.y; v += 0.9 * Math.exp(-(mx * mx + my * my) / M2);
        v += 0.08 * Math.sin(x * 0.012 + t * 0.0003) * Math.cos(y * 0.015 - t * 0.0002);
        field[j * cols + i] = v;
      }
      ctx.clearRect(0, 0, W, H);
      const C = col();
      ctx.lineWidth = 1.2;
      LV.forEach((lv, li) => {
        const k = li / (LV.length - 1);
        ctx.strokeStyle = C[Math.min(3, Math.floor(k * 4))];
        ctx.globalAlpha = 0.18 + k * 0.45;
        ctx.beginPath();
        for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
          const a = field[j * cols + i], b = field[j * cols + i + 1], c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
          const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          const x = i * CELL, y = j * CELL;
          const lerp = (p, q) => (lv - p) / (q - p || 1e-6);
          const T = [x + CELL * lerp(a, b), y], Rr = [x + CELL, y + CELL * lerp(b, c)], B = [x + CELL * lerp(d, c), y + CELL], L = [x, y + CELL * lerp(a, d)];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (idx) {
            case 1: case 14: seg(L, B); break; case 2: case 13: seg(B, Rr); break; case 3: case 12: seg(L, Rr); break;
            case 4: case 11: seg(T, Rr); break; case 5: seg(L, T); seg(B, Rr); break; case 6: case 9: seg(T, B); break;
            case 7: case 8: seg(L, T); break; case 10: seg(T, Rr); seg(L, B); break;
          }
        }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    let last = 0;
    const loop = (t) => { if (running && visible && t - last > 33) { draw(t); last = t; } requestAnimationFrame(loop); };
    resize(); draw(performance.now());
    addEventListener("resize", () => { resize(); draw(performance.now()); });
    if (!reduce) {
      const hero = $(".hero");
      hero.addEventListener("pointermove", (e) => { const b = cv.getBoundingClientRect(); mouse.tx = e.clientX - b.left; mouse.ty = e.clientY - b.top; });
      hero.addEventListener("pointerleave", () => { mouse.tx = mouse.ty = -1e4; });
      new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(cv);
      document.addEventListener("visibilitychange", () => (running = !document.hidden));
      requestAnimationFrame(loop);
    }
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => draw(performance.now()));
  }
})();
