/* «Здоровье» — личный дневник: симптомы, лекарства, болезни, визиты, самочувствие. Грузится лениво (только при открытии раздела), своих зависимостей нет.
   Таблица health_log (migration_v29.sql, RLS только владелец). Локальный кэш + очередь отправки, как у «Заметок». Не диагноз — только подсказки «стоит показать врачу». */
window.HEALTH_INIT = function (X) {
  const { S, ic, esc, $, render, toast, mtopHTML, uid, todayISO, addDays, parseISO, pad2, WDS, acts } = X;
  const sbg = () => X.sb(), viewg = () => X.view(), anim = () => { try { return !!X.mdOk(); } catch (e) { return false; } };
  const KEY = "mytasks_health", KP = "mytasks_health_p";
  const H = { items: {}, pend: {}, loaded: false, busy: false, missing: false, uid: null, flt: null, form: null, open: null, per: 30, dper: 90, fresh: null, day: null, dr: {}, side: null, flip: false, win: null, menu: false, sq: "", srch: false, lim: 40 };
  const jg = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const js = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const save = () => { if (H.uid) { js(KEY, { u: H.uid, items: H.items }); js(KP, H.pend); } };
  const K = {
    sym: { i: "alert", n: "Симптом", c: "#e8590c" }, med: { i: "pill", n: "Лекарство", c: "#0d9488" }, ill: { i: "bed", n: "Болезнь", c: "#8b5cf6" },
    doc: { i: "steth", n: "Врач", c: "#3b82f6" }, test: { i: "flask", n: "Анализ", c: "#b7791f" }, mood: { i: "face", n: "Самочувствие", c: "#22a35a" }, note: { i: "note", n: "Заметка", c: "#64748b" }, bp: { i: "heart", n: "Давление и пульс", c: "#c2415d" }, sleep: { i: "moon", n: "Сон", c: "#5b5bd6" }
  };
  const IC = {
    alert: "M12 8v5M12 16.500v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", pill: "M10.5 20.500a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7zM8.5 8.500l7 7", bed: "M3 6v13M3 16h18v3M21 16v-3a4 4 0 0 0-4-4h-6v7M7 11.500v.01", steth: "M5 3H4v5a5 5 0 0 0 10 0V3h-1M9 13v2.500a5.5 5.5 0 0 0 11 0V13M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    flask: "M9 3h6M10 3v6l-5.5 9.500A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.500L14 9V3M7.5 15h9", face: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 14.500a4.5 4.5 0 0 0 7 0M9 9.500v.01M15 9.500v.01", note: "M5 4h14v11l-5 5H5zM14 20v-5h5M8.5 8.500h7M8.5 12h4", heart: "M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10C19.5 15.4 12 20 12 20z", moon: "M20 14.500A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.500z",
    left: "M15 18l-6-6 6-6", right: "M9 18l6-6-6-6", plus: "M12 5v14M5 12h14", dots: "M5 12h.01M12 12h.01M19 12h.01", rep: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 11v6M9 14h6", find: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4", x: "M6 6l12 12M18 6L6 18", ok: "M5 12.500l4.5 4.500L19 7.5"
  };
  const sv = (k, z, w) => '<svg width="' + (z || 18) + '" height="' + (z || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || (k === "dots" ? 3 : 1.8)) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + IC[k] + '"/></svg>';
  const FCOL = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e"], MOODN = ["плохо", "так себе", "нормально", "хорошо", "отлично"], SEVN = ["слабо", "терпимо", "заметно", "сильно", "очень сильно"];
  const SUG = {
    sym: ["голова", "горло", "температура", "насморк", "кашель", "живот", "спина", "слабость", "тошнота", "давление"],
    ill: ["Простуда", "ОРВИ", "Грипп", "Аллергия", "Отравление"], doc: ["Терапевт", "Невролог", "Стоматолог", "ЛОР", "Окулист"],
    test: ["Общий анализ крови", "Биохимия", "Витамин D", "ЭКГ", "Флюорография"], med: [], note: []
  };

  /* ---------- данные ---------- */
  function boot() {
    if (!S.user || H.uid === S.user.id) return;
    H.uid = S.user.id; const c = jg(KEY, null); H.items = c && c.u === H.uid ? c.items || {} : {}; H.pend = jg(KP, {}); H.loaded = false; H.missing = false;
  }
  async function flush() {
    if (!sbg() || !S.user || H.missing) return; const ids = Object.keys(H.pend); if (!ids.length) return;
    for (const id of ids) {
      const op = H.pend[id], n = H.items[id];
      try {
        let r;
        if (op === "d") r = await sbg().from("health_log").delete().eq("id", id);
        else if (n) r = await sbg().from("health_log").upsert({ id: n.id, user_id: S.user.id, kind: n.kind, name: n.name || "", note: n.note || null, sev: n.sev || null, at: n.at, until: n.until || null, ep_id: n.ep || null });
        else { delete H.pend[id]; continue; }
        if (r.error) { if (/relation|does not exist|schema cache/i.test(r.error.message || "")) H.missing = true; break; }
        delete H.pend[id];
      } catch (e) { break; }
    }
    save();
  }
  async function load() {
    boot(); if (H.busy || !sbg() || !S.user) return; H.busy = true;
    try {
      await flush();
      const r = await sbg().from("health_log").select("*").order("at", { ascending: false }).limit(3000);
      if (r.error) { if (/relation|does not exist|schema cache/i.test(r.error.message || "")) H.missing = true; }
      else {
        H.missing = false; const m = {}; r.data.forEach(n => { m[n.id] = { id: n.id, kind: n.kind, name: n.name, note: n.note, sev: n.sev, at: n.at, until: n.until, ep: n.ep_id }; });
        Object.keys(H.pend).forEach(id => { if (H.pend[id] === "u" && H.items[id]) m[id] = H.items[id]; if (H.pend[id] === "d") delete m[id]; });
        H.items = m; H.loaded = true; save();
      }
    } catch (e) {}
    H.busy = false; if (viewg() === "health") render();
  }
  function put(n, op) { H.items[n.id] = n; H.pend[n.id] = op || "u"; save(); flush(); }
  function del(id) { delete H.items[id]; H.pend[id] = "d"; Object.values(H.items).forEach(x => { if (x.ep === id) { x.ep = null; H.pend[x.id] = "u"; } }); save(); flush(); }

  /* ---------- помощники ---------- */
  const dayKey = iso => { const d = new Date(iso); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); };
  const hhmm = iso => { const d = new Date(iso); return pad2(d.getHours()) + ":" + pad2(d.getMinutes()); };
  const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const dayLabel = k => { const t = todayISO(); if (k === t) return "Сегодня"; if (k === addDays(t, -1)) return "Вчера"; const d = parseISO(k); return WDS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()] + (d.getFullYear() !== parseISO(t).getFullYear() ? " " + d.getFullYear() : ""); };
  const shortD = k => { const d = parseISO(k); return d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3) + (d.getFullYear() !== parseISO(todayISO()).getFullYear() ? " " + d.getFullYear() : ""); };
  const plural = (n, a, b, c) => { const m = n % 100, d = n % 10; return m > 10 && m < 15 ? c : d === 1 ? a : d >= 2 && d <= 4 ? b : c; };
  const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
  const norm = s => String(s || "").trim().toLowerCase();
  const tagsOf = n => { const r = []; String((n.note || "") + " " + (n.name || "")).replace(/(^|\s)#([\p{L}\d_-]{2,30})/gu, (m, a, b) => { b = b.toLowerCase(); if (r.indexOf(b) < 0) r.push(b); return m; }); return r; };
  const tagCounts = () => { const c = {}; all().forEach(n => tagsOf(n).forEach(t => { c[t] = (c[t] || 0) + 1; })); return Object.keys(c).map(t => [t, c[t]]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };
  /* темы по времени: сколько дней с записями на каждый тег по месяцам/кварталам */
  function tagSeries(per, forceQ) {
    const t = todayISO(), from = addDays(t, -per + 1), items = all().filter(n => ["mood", "sleep", "bp"].indexOf(n.kind) < 0 && dayKey(n.at) >= from);
    const days = {}, mset = new Set();
    items.forEach(n => { const d = dayKey(n.at); mset.add(d.slice(0, 7)); tagsOf(n).forEach(tg => { (days[tg] = days[tg] || {})[d] = 1; }); });
    const ms = Array.from(mset).sort(); if (!ms.length) return { labels: [], rows: [], unit: "месяцам" };
    const span = (+ms[ms.length - 1].slice(0, 4) - +ms[0].slice(0, 4)) * 12 + (+ms[ms.length - 1].slice(5) - +ms[0].slice(5)) + 1, q = forceQ || span > 24;
    const key = d => q ? d.slice(0, 4) + " Q" + (Math.floor((+d.slice(5, 7) - 1) / 3) + 1) : d.slice(0, 7);
    const labels = []; { let y = +ms[0].slice(0, 4), m = +ms[0].slice(5), ey = +ms[ms.length - 1].slice(0, 4), em = +ms[ms.length - 1].slice(5); while (y < ey || (y === ey && m <= em)) { const k = key(y + "-" + pad2(m) + "-01"); if (labels.indexOf(k) < 0) labels.push(k); m++; if (m > 12) { m = 1; y++; } } }
    const rows = Object.keys(days).map(tg => { const ds = Object.keys(days[tg]), counts = labels.map(() => 0); ds.forEach(d => { counts[labels.indexOf(key(d))]++; }); return { tag: tg, days: ds.length, counts }; }).sort((a, b) => b.days - a.days || a.tag.localeCompare(b.tag));
    return { labels, rows, unit: q ? "кварталам" : "месяцам" };
  }
  /* реальные даты из текста записей (у импортированных стоит день импорта) */
  const MON = { янв: 1, фев: 2, мар: 3, апр: 4, май: 5, мая: 5, июн: 6, июл: 7, авг: 8, сен: 9, окт: 10, ноя: 11, дек: 12 };
  function textDate(n) {
    const t = ((n.name || "") + " " + (n.note || "")).toLowerCase(), c = [];
    let m = /(?<![\d.,])(\d{1,2})\.(\d{2})(?:\.(\d{4}|\d{2}))?(?![\d])/.exec(t); if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) c.push({ i: m.index, d: +m[1], m: +m[2], y: m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null });
    m = /(?<![\d.])(\d{1,2})\s*(янв|фев|мар|апр|мая|май|июн|июл|авг|сен|окт|ноя|дек)[а-я]*\.?(?:\s*(\d{4}))?/.exec(t); if (m && +m[1] >= 1 && +m[1] <= 31) c.push({ i: m.index, d: +m[1], m: MON[m[2]], y: m[3] ? +m[3] : null });
    c.sort((a, b) => a.i - b.i); return c[0] || null;
  }
  const DNUM = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 86400000);
  const DUNDO = "mytasks_health_date_undo";
  function datefix() {
    boot(); const its = all().filter(n => ["mood", "sleep", "bp"].indexOf(n.kind) < 0), cnt = {};
    its.forEach(n => { const k = dayKey(n.at); cnt[k] = (cnt[k] || 0) + 1; });
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; if (!top || cnt[top] < 20) return { fixed: 0, nodate: 0, total: 0, none: true };
    const grp = its.filter(n => dayKey(n.at) === top), td = grp.map(n => ({ n, d: textDate(n) }));
    const anc = td.filter(x => x.d && x.d.y).map(x => DNUM(x.d.y, x.d.m, x.d.d)).filter(v => v < DNUM(+top.slice(0, 4), +top.slice(5, 7), +top.slice(8, 10)) + 1), lo = Math.min.apply(null, anc), hi = Math.max.apply(null, anc);
    const fallY = +top.slice(0, 4), snap = {}; let fixed = 0, nodate = 0;
    td.forEach(x => {
      if (!x.d) { nodate++; return; }
      let y = x.d.y;
      if (!y) { if (anc.length) { let best = 1e9; for (let yy = new Date(lo * 86400000).getUTCFullYear() - 1; yy <= new Date(hi * 86400000).getUTCFullYear() + 1; yy++) { const v = DNUM(yy, x.d.m, x.d.d), dist = v < lo ? lo - v : v > hi ? v - hi : 0; if (dist < best) { best = dist; y = yy; } } } else y = fallY; }
      if (DNUM(y, x.d.m, x.d.d) > DNUM(+top.slice(0, 4), +top.slice(5, 7), +top.slice(8, 10))) return;
      const at = new Date(y, x.d.m - 1, x.d.d, 12, 0, 0).toISOString(); if (isNaN(new Date(at))) return;
      snap[x.n.id] = x.n.at; x.n.at = at; H.pend[x.n.id] = "u"; fixed++;
    });
    if (fixed) { js(DUNDO, snap); save(); flush(); }
    return { fixed, nodate, total: grp.length };
  }
  function datefixUndo() {
    boot(); const snap = jg(DUNDO, null); if (!snap) return 0; let n = 0;
    Object.keys(snap).forEach(id => { const x = H.items[id]; if (!x) return; x.at = snap[id]; H.pend[id] = "u"; n++; });
    try { localStorage.removeItem(DUNDO); } catch (e) {} save(); flush(); return n;
  }
  /* разметка тегов и типов по ключевым словам (кнопка «🏷 Разметить» над чипами) */
  const RT_RULES = [["спазмы", /судорог|спазм|подергив|трясут|вибрир|дергал|забит/], ["онемение", /онемен|немени/], ["температура", /(?<![\d.])3[5-9][.,]\d(?!\d)|темп(?![\p{L}])|температур|(?<![\p{L}])жар(?![\p{L}])|жара/u], ["спина", /спин|поясниц|позвон|лопатк/], ["ноги", /(?<![\p{L}])ног|икр|стоп|колен|бедр|лодыж|ягодиц/u], ["шея", /(?<![\p{L}])шее|(?<![\p{L}])шеи|лимфоузл/u], ["глаза", /глаз|зрени|мушк/], ["лекарства", /парацетом|сирдалуд|аэртал|баклосан|келтикан|мовалис|таблет|антибиот|флуконоз|сумамед|тайлол|гексорал|цефазолин|магне/], ["спорт", /бассейн|плава|плавал|(?<![\p{L}])зал(?![\p{L}])|велик|физ|зарядк/u], ["сердце", /сердц|в груди|боли в груд/], ["живот", /(?<![\p{L}])стул|живот|понос|гастро|метеоризм/u]];
  const RT_SYM = ["спазмы", "онемение", "температура", "спина", "ноги", "шея", "глаза", "живот", "сердце"];
  const RT_UNDO = "mytasks_health_retag_undo";
  function retag() {
    boot(); const snap = {}; let tg = 0, ty = 0;
    all().forEach(n => {
      if (!n || ["mood", "sleep", "bp"].indexOf(n.kind) >= 0) return;
      const note = n.note || "", txt = ((n.name || "") + " " + note).toLowerCase().replace(/#[\p{L}\d_-]+/gu, " "), cur = tagsOf(n), add = [];
      RT_RULES.forEach(r => { if (r[1].test(txt) && cur.indexOf(r[0]) < 0) add.push(r[0]); });
      const sym = n.kind === "note" && cur.concat(add).some(t => RT_SYM.indexOf(t) >= 0);
      if (!add.length && !sym) return;
      snap[n.id] = { note: n.note || null, kind: n.kind };
      if (add.length) { n.note = (note.replace(/\s+$/, "") + (/#[\p{L}\d_-]+\s*$/u.test(note) ? " " : "\n\n") + add.map(t => "#" + t).join(" ")).trim(); tg++; }
      if (sym) { n.kind = "sym"; ty++; }
      H.pend[n.id] = "u";
    });
    if (tg || ty) { js(RT_UNDO, snap); save(); flush(); }
    return { tg, ty };
  }
  function retagUndo() {
    boot(); const snap = jg(RT_UNDO, null); if (!snap) return 0; let n = 0;
    Object.keys(snap).forEach(id => { const x = H.items[id]; if (!x) return; x.note = snap[id].note; x.kind = snap[id].kind; H.pend[id] = "u"; n++; });
    try { localStorage.removeItem(RT_UNDO); } catch (e) {} save(); flush(); return n;
  }
  const all = () => Object.values(H.items).sort((a, b) => b.at.localeCompare(a.at));
  const active = () => all().filter(n => n.kind === "ill" && !n.until).sort((a, b) => b.at.localeCompare(a.at));
  const localNow = () => { const d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); };
  const toISO = local => { const d = new Date(local); return isNaN(d) ? new Date().toISOString() : d.toISOString(); };
  const toLocal = iso => { const d = new Date(iso); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); };
  const recent = (kind, n) => { const c = {}; all().filter(x => x.kind === kind).forEach(x => { const k = norm(x.name); if (k) c[k] = c[k] || { name: x.name, n: 0 }, c[k].n++; }); return Object.values(c).sort((a, b) => b.n - a.n).slice(0, n).map(x => x.name); };

  /* ---------- аналитика: закономерности ---------- */
  function stats(days) {
    const t = todayISO(), from = addDays(t, -days + 1), items = all().filter(n => dayKey(n.at) >= from);
    const sym = {}, med = {}; const symDays = new Set(), medDays = new Set();
    items.forEach(n => {
      const k = norm(n.name);
      if (n.kind === "sym") { symDays.add(dayKey(n.at)); const o = sym[k] || (sym[k] = { name: n.name, n: 0, days: new Set(), max: 0 }); o.n++; o.days.add(dayKey(n.at)); o.max = Math.max(o.max, n.sev || 0); }
      if (n.kind === "med") { medDays.add(dayKey(n.at)); const o = med[k] || (med[k] = { name: n.name, n: 0, days: new Set() }); o.n++; o.days.add(dayKey(n.at)); }
    });
    return { items, sym, med, symDays: symDays.size, medDays: medDays.size, from };
  }
  function insights() {
    const out = [], t = todayISO(), s30 = stats(30), s7 = stats(7), prev = stats(60), cut = addDays(t, -30);
    active().forEach(a => { const d = daysBetween(dayKey(a.at), t) + 1; if (d > 10) out.push({ e: "⏳", c: "#8b5cf6", t: a.name + " длится уже " + d + " " + plural(d, "день", "дня", "дней"), x: "Обычно ОРВИ проходит за 7–10 дней. Если нет улучшения — стоит показаться врачу.", f: { ep: a.id } }); });
    Object.values(s30.sym).sort((a, b) => b.n - a.n).forEach(o => {
      const k = norm(o.name), before = Object.values(prev.sym).find(x => norm(x.name) === k), pr = before ? before.n - o.n : 0;
      const recentN = s7.sym[k] ? s7.sym[k].days.size : 0;
      if (o.days.size >= 4) out.push({ e: "🔁", c: "#ff6b6b", t: "«" + o.name + "» повторяется: " + o.days.size + " " + plural(o.days.size, "день", "дня", "дней") + " за месяц", x: pr > 0 && pr < o.n ? "Чаще, чем в прошлом месяце." : "Если это регулярно — полезно обсудить с врачом.", f: { name: k } });
      else if (recentN >= 3) out.push({ e: "📈", c: "#ff6b6b", t: "«" + o.name + "» — " + recentN + " " + plural(recentN, "день", "дня", "дней") + " за неделю", x: "Следи, не нарастает ли.", f: { name: k } });
      if (o.max >= 4) out.push({ e: "⚠️", c: "#ef4444", t: "Сильный симптом: «" + o.name + "»", x: "Оценка: «" + SEVN[o.max - 1] + "». Если повторяется или не проходит — к врачу.", f: { name: k } });
    });
    Object.values(stats(14).med).forEach(o => { if (o.days.size >= 5) out.push({ e: "💊", c: "#14b8a6", t: "«" + o.name + "» — " + o.days.size + " " + plural(o.days.size, "день", "дня", "дней") + " из 14", x: "Долгий приём «от симптома» — повод выяснить причину.", f: { name: norm(o.name) } }); });
    const seen = new Set(); return out.filter(i => { const k = i.t; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
  }

  /* ---------- экран ---------- */
  /* Места на фигуре: b — сторона (f спереди, b сзади, a обе), at — [x, y, радиус] пятна (центр фигуры x=0) */
  const ZN = [
    { k: "head", n: "Голова", re: /голов|мигрен|висок|висок|темеч|затыл/, b: "a", at: [[0, 24, 25]] },
    { k: "eyes", n: "Глаза", re: /глаз|зрени|мушк/, b: "f", at: [[-8, 30, 9], [8, 30, 9]] },
    { k: "nose", n: "Нос", re: /насморк|заложен|(^|[^а-я])нос(а|у|ом)?([^а-я]|$)|гаймор/, b: "f", at: [[0, 38, 10]] },
    { k: "throat", n: "Горло", re: /горл|кашел|кашл/, b: "f", at: [[0, 66, 15]] },
    { k: "neck", n: "Шея", re: /(^|[^а-я])ше[яиюей]|лимфоузл/, b: "b", at: [[0, 68, 18]] },
    { k: "chest", n: "Грудь и сердце", re: /сердц|груд|аритм|ребр/, b: "f", at: [[10, 112, 27]] },
    { k: "belly", n: "Живот", re: /живот|желуд|тошн|понос|кишеч|изжог|гастр|(^|[^а-я])стул/, b: "f", at: [[0, 174, 32]] },
    { k: "back", n: "Спина", re: /спин|поясниц|позвон|лопат/, b: "b", at: [[0, 168, 40]] },
    { k: "arms", n: "Руки", re: /(^|[^а-я])рук[аиуео]?|плеч|локт|локот|кист|запяст|пальц/, b: "a", at: [[-56, 152, 24], [56, 152, 24]] },
    { k: "legs", n: "Ноги", re: /(^|[^а-я])ног[аиуео]?|икр|стоп|колен|бедр|лодыж|ягодиц|пятк/, b: "a", at: [[-24, 318, 30], [24, 318, 30]] }
  ];
  const ZK = {}; ZN.forEach(z => { ZK[z.k] = z; });
  const zonesOf = n => { for (const t of [n.name, tagsOf(n).join(" "), n.note]) { const q = norm(t), r = q ? ZN.filter(z => z.re.test(q)) : []; if (r.length) return r.map(z => z.k); } return []; };   // главнее название, потом теги, потом текст
  const dstr = n => n + " " + plural(n, "день", "дня", "дней");
  const whenS = d => { const t = todayISO(); return d === t ? "сегодня" : d === addDays(t, -1) ? "вчера" : shortD(d); };
  const perFrom = () => { const t = todayISO(); if (H.per < 36500) return addDays(t, -H.per + 1); const a = all().filter(n => n.kind === "sym" || n.kind === "med"); return a.length ? dayKey(a[a.length - 1].at) : t; };
  /* что беспокоило за период: места тела + жалобы без места («слабость», «температура») */
  function troubles() {
    const t = todayISO(), from = perFrom(), m = {}, md = {};
    const add = (o, key, n, d, z) => { const x = o[key] || (o[key] = { key, z, n: z ? ZK[z].n : n.name, days: {}, last: "", sev: 0, note: "" }); x.days[d] = Math.max(x.days[d] || 0, n.sev || 1); if (d > x.last) { x.last = d; x.sev = n.sev || 0; } };
    all().forEach(n => { const d = dayKey(n.at); if (d < from || d > t) return; if (n.kind === "sym") { const z = zonesOf(n); if (z.length) z.forEach(k => add(m, "z:" + k, n, d, k)); else if (norm(n.name)) add(m, "n:" + norm(n.name), n, d, null); } else if (n.kind === "med" && norm(n.name)) add(md, "n:" + norm(n.name), n, d, null); });
    const L = o => Object.values(o).map(x => { x.cnt = Object.keys(x.days).length; return x; }).sort((a, b) => b.cnt - a.cnt || (a.last < b.last ? 1 : -1));
    return { sym: L(m), med: L(md), from };
  }
  function ticks(x, from) {
    const N = 30, span = daysBetween(from, todayISO()) + 1, n = Math.min(N, Math.max(span, 7)), c = Array(n).fill(0), k = Math.max(span, n) / n;
    Object.keys(x.days).forEach(d => { const i = n - 1 - Math.floor(daysBetween(d, todayISO()) / k); if (i >= 0) c[i] = Math.max(c[i], x.days[d]); });
    return '<i class="hl-tk" aria-hidden="true">' + c.map(v => "<u" + (v ? ' style="--k:' + (0.35 + 0.13 * v).toFixed(2) + '"' : "") + "></u>").join("") + "</i>";
  }
  const HALF = "M-1 56 L10 56 C10 73 15 78 32 84 C46 88 54 97 56 114 C58 140 64 160 68 186 C71 206 76 222 78 238 C79 251 72 254 68 246 C62 230 54 208 50 188 C46 170 42 150 40 134 C37 150 34 166 34 182 C35 200 40 214 40 240 C40 270 37 290 35 312 C34 335 32 362 28 392 C28 404 38 409 34 415 C26 420 14 418 12 410 C12 390 12 360 12 330 C12 300 8 270 4 244 L-1 240 Z";
  function figure(list) {
    const zs = list.filter(x => x.z), top = zs[0], side = H.side || (top ? (ZK[top.z].b === "a" ? (zs.some(x => ZK[x.z].b === "b") ? "b" : "f") : ZK[top.z].b) : "f"), mx = Math.max(1, ...zs.map(x => x.cnt));
    const on = z => z.b === "a" || z.b === side, shape = '<path d="' + HALF + '"/><path d="' + HALF + '" transform="scale(-1 1)"/><ellipse cx="0" cy="33" rx="20" ry="25"/>';
    const det = side === "b" ? '<path class="ln" d="M0 86V212" stroke-dasharray="5 6"/>' : '<path class="ln" d="M-7 31v.01M7 31v.01M-6 43q6 4 12 0" stroke-width="3"/><path class="ln" d="M-24 122q12 7 24 0q12 7 24 0M0 190v.01"/>';
    const spots = zs.filter(x => on(ZK[x.z])).sort((a, b) => a.cnt - b.cnt).map(x => ZK[x.z].at.map(p => '<circle class="' + (x === top ? "pl" : "") + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="url(#hlsp)" opacity="' + (0.35 + 0.65 * x.cnt / mx).toFixed(2) + '"/>').join("")).join("");
    const hits = ZN.filter(on).map(z => '<g class="ht" data-a="hlzone" data-v="' + z.k + '" role="button" tabindex="0" aria-label="Записать: ' + z.n + '"><title>' + z.n + "</title>" + z.at.map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + Math.max(p[2] * 0.8, 10) + '"/>').join("") + "</g>");
    const big = ["head", "arms", "legs", "back", "belly", "chest"], ord = hits.map((h, i) => [h, ZN.filter(on)[i].k]).sort((a, b) => (big.indexOf(a[1]) >= 0 ? 0 : 1) - (big.indexOf(b[1]) >= 0 ? 0 : 1)).map(x => x[0]).join("");
    return '<div class="hl-fgw"><svg class="hl-fig' + (H.flip ? " fl" : "") + '" viewBox="-86 0 172 424" aria-label="Фигура ' + (side === "b" ? "сзади" : "спереди") + '"><defs><linearGradient id="hlbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient><radialGradient id="hlsp"><stop offset="0" stop-color="#e8590c"/><stop offset=".45" stop-color="#f08c4a" stop-opacity=".75"/><stop offset="1" stop-color="#f4a672" stop-opacity="0"/></radialGradient><clipPath id="hlcp">' + shape + '</clipPath></defs><g fill="url(#hlbg)">' + shape + '</g><g clip-path="url(#hlcp)">' + det + spots + "</g>" + ord + '</svg><div class="hl-sd"><button class="' + (side === "f" ? "on" : "") + '" data-a="hlside" data-v="f">Спереди</button><button class="' + (side === "b" ? "on" : "") + '" data-a="hlside" data-v="b">Сзади</button></div></div>';
  }
  function bodyCard() {
    const T = troubles(), any = all().some(n => n.kind === "sym"), PN = { 30: "30 дней", 90: "90 дней", 365: "год", 36500: "всё время" };
    const sel = '<select id="hl-per" aria-label="Период">' + [30, 90, 365, 36500].map(p => '<option value="' + p + '"' + (H.per === p ? " selected" : "") + ">за " + PN[p] + "</option>").join("") + "</select>";
    const fk = H.flt ? (H.flt.zone ? "z:" + H.flt.zone : H.flt.name ? "n:" + H.flt.name : "") : "";
    const row = (x, c) => '<button class="hl-z' + (fk === x.key ? " on" : "") + (x.z ? "" : " np") + '" style="--c:' + c + '" data-a="hlrow" data-v="' + esc(x.key) + '" title="Показать эти записи"><s></s><b>' + esc(x.n) + "</b><span>" + dstr(x.cnt) + "</span>" + ticks(x, T.from) + "<em>" + (x.last === todayISO() || H.per <= 30 ? "" : "последний раз ") + whenS(x.last) + (x.sev ? ", " + SEVN[x.sev - 1] : "") + "</em></button>";
    const list = T.sym.length ? T.sym.slice(0, H.allz ? 40 : 5).map(x => row(x, "#e8590c")).join("") + (T.sym.length > 5 ? '<button class="hl-lk" data-a="hlallz">' + (H.allz ? "Свернуть" : "Ещё " + (T.sym.length - 5)) + "</button>" : "") : '<div class="hl-good">' + sv("ok", 22, 2.2) + "<b>" + (any ? "За " + PN[H.per].replace("30 дней", "30 дней") + " ничего не беспокоило" : "Жалоб нет") + "</b>" + (any && H.per < 36500 ? '<button class="hl-lk" data-a="hlperall">Показать за всё время</button>' : "") + "</div>";
    const med = T.med.length ? '<h4>Лекарства</h4>' + T.med.slice(0, 4).map(x => row(x, "#0d9488")).join("") : "";
    return '<section class="hl-c hl-bc"><h3>Что беспокоило' + sel + '</h3><div class="hl-bw">' + figure(T.sym) + '<div class="hl-zs">' + list + med + '<p class="hl-fine">Нажми на место на фигуре, чтобы записать, что болит.</p></div></div></section>';
  }
  const heroDay = () => H.day || todayISO();
  function dayNav() {
    const d = heroDay(), t = todayISO(), x = parseISO(d), full = x.getDate() + " " + MONTHS[x.getMonth()], lbl = d === t ? "Сегодня<i>, " + full + "</i>" : d === addDays(t, -1) ? "Вчера<i>, " + full + "</i>" : dayLabel(d);
    return '<div class="hl-dn"><button data-a="hlhday" data-d="-1" title="День раньше" aria-label="День раньше">' + sv("left") + "</button><b" + (d === t ? "" : ' data-a="hlhday0" class="bk" title="Вернуться на сегодня"') + ">" + lbl + '</b><button data-a="hlhday" data-d="1" title="День позже" aria-label="День позже"' + (d >= t ? " disabled" : "") + ">" + sv("right") + "</button></div>";
  }
  function spark(v, lim, col, inv) {
    if (v.length < 2) return v.length ? '<div class="hl-sp0">График появится со второго замера</div>' : "";
    const W = 220, Hh = 46, lo = Math.min(lim, ...v.map(x => x.v)) - 0.6, hi = Math.max(lim, ...v.map(x => x.v)) + 0.6, d0 = v[0].d, sp = Math.max(1, daysBetween(d0, v[v.length - 1].d)), X = d => (3 + daysBetween(d0, d) / sp * (W - 6)).toFixed(1), Y = y => (Hh - 4 - (y - lo) * (Hh - 8) / (hi - lo)).toFixed(1);
    return '<svg class="hl-sp" viewBox="0 0 ' + W + " " + Hh + '" preserveAspectRatio="none" aria-hidden="true"><path class="lm" d="M0 ' + Y(lim) + "H" + W + '"/><path d="' + v.map((x, i) => (i ? "L" : "M") + X(x.d) + " " + Y(x.v)).join("") + '" style="stroke:' + col + '"/></svg>';
  }
  function measures() {
    const d = heroDay(), bp = all().find(n => n.kind === "bp" && dayKey(n.at) === d), sl = all().find(n => n.kind === "sleep" && dayKey(n.at) === d), pm = bp ? /^(\d+)\/(\d+)(?:\D+(\d+))?/.exec(bp.name) : null, V = vitals(30);
    const inp = (id, v0, ph, t, w) => { const v = H.dr[id] !== undefined ? H.dr[id] : v0; return '<input id="' + id + '" class="' + (v ? "has" : "") + '" style="--w:' + w + '" inputmode="' + (id === "hl-sl" ? "decimal" : "numeric") + '" maxlength="4" autocomplete="off" placeholder="' + ph + '" aria-label="' + t + '" title="' + t + '" value="' + esc(v || "") + '">'; };   // H.dr — набранное, но ещё не сохранённое: переживает фоновую перерисовку
    const ok = k => H.okm === k ? '<span class="hl-ok">' + sv("ok", 15, 2.4) + "записано</span>" : "";
    const nb = V.b ? "среднее за месяц " + V.b.s + "/" + V.b.i + (V.b.s >= 135 || V.b.i >= 85 ? ", выше нормы" : ", в норме") : "запиши давление, и появится график", ns = V.z ? "среднее за месяц " + num1(V.z.v) + " ч" + (V.z.v < 7 ? ", меньше 7" : "") : "запиши сон, и появится график";
    return '<div class="hl-ms"><section class="hl-c hl-m" data-m="bp" style="--c:#c2415d"><h4>' + sv("heart", 17) + "Давление" + ok("bp") + '</h4><div class="hl-mv">' + inp("hl-bs", pm && pm[1], "верх", "Верхнее давление", 3) + "<i>/</i>" + inp("hl-bd", pm && pm[2], "низ", "Нижнее давление", 2.6) + '</div><label class="hl-pu">пульс ' + inp("hl-bpl", pm && pm[3], "—", "Пульс", 3) + '</label><button class="hl-g" data-a="hlwin" data-v="vit" title="Открыть графики">' + spark(V.bp.map(x => ({ d: x.d, v: x.s })), 135, "#c2415d") + "<small>" + nb + "</small></button></section>" +
      '<section class="hl-c hl-m" data-m="sleep" style="--c:#5b5bd6"><h4>' + sv("moon", 17) + "Сон" + ok("sleep") + '</h4><div class="hl-mv">' + inp("hl-sl", sl && num1(sl.name), "часов", "Сколько часов спал", 2.6) + (sl ? "<i>ч</i>" : "") + '</div><button class="hl-g" data-a="hlwin" data-v="vit" title="Открыть графики">' + spark(V.sl, 7, "#5b5bd6") + "<small>" + ns + "</small></button></section></div>";
  }
  function notices() {
    const t = todayISO();
    const ill = active().map(a => '<div class="hl-nt" style="--c:#8b5cf6">' + sv("bed", 20) + "<div><b>" + esc(a.name) + "</b><span>" + (daysBetween(dayKey(a.at), t) + 1) + "-й день, с " + shortD(dayKey(a.at)) + '</span></div><button class="hl-bt" data-a="hlcure" data-id="' + a.id + '">Выздоровел</button></div>').join("");
    const ins = insights().slice(0, 2).map(i => '<button class="hl-nt" style="--c:#d97706" data-a="hlfltx" data-f=\'' + esc(JSON.stringify(i.f)) + "'>" + sv("alert", 20) + "<div><b>" + esc(i.t) + "</b><span>" + esc(i.x) + "</span></div>" + sv("right", 18) + "</button>").join("");
    return ill + ins;
  }
  function entry(n) {
    const k = K[n.kind] || K.sym, ep = n.ep && H.items[n.ep], isOpen = H.open === n.id; let title = esc(n.name || k.n), side = "", c = k.c;
    if (n.kind === "sym" && n.sev) side = SEVN[n.sev - 1];
    if (n.kind === "bp") { const m = /^(\d+)\/(\d+)(?:\D+(\d+))?/.exec(n.name || ""); title = "Давление " + (m ? m[1] + "/" + m[2] + (m[3] ? ", пульс " + m[3] : "") : esc(n.name)); }
    if (n.kind === "sleep") title = "Сон " + num1(n.name) + " ч";
    if (n.kind === "mood") { title = "Самочувствие: " + MOODN[(n.sev || 3) - 1]; c = FCOL[(n.sev || 3) - 1]; }
    if (n.kind === "ill") { const a = dayKey(n.at), b = n.until ? dayKey(n.until) : todayISO(), d = daysBetween(a, b) + 1; side = n.until ? "прошла за " + dstr(d) : "идёт " + d + "-й день"; }
    const note = String(n.note || "").replace(/(^|\s)#[\p{L}\d_-]{2,30}/gu, "").trim(), tg = tagsOf(n), sub = [note && esc(note).replace(/\n+/g, "<br>"), ep && "болезнь: " + esc(ep.name)].filter(Boolean).join("<br>");
    return '<div class="hl-e' + (isOpen ? " open" : "") + (H.fresh === n.id ? " fresh" : "") + '" style="--c:' + c + '"><button class="hl-ed" data-a="hlopen" data-id="' + n.id + '"><time>' + (n.kind === "ill" ? "" : hhmm(n.at)) + '</time><span class="hl-ei" title="' + k.n + '">' + sv(k.i, 18) + '</span><span class="hl-eb"><b>' + title + "</b>" + (side ? "<em>" + side + "</em>" : "") + (sub || (isOpen && tg.length) ? "<small>" + sub + (isOpen && tg.length ? (sub ? "<br>" : "") + tg.map(x => "#" + esc(x)).join(" ") : "") + "</small>" : "") + "</span></button>" +
      (isOpen ? '<div class="hl-ea">' + (n.kind === "med" || n.kind === "sym" ? '<button data-a="hlagain" data-id="' + n.id + '">' + (n.kind === "med" ? "Принял ещё" : "Снова") + "</button>" : "") + (n.kind === "ill" && !n.until ? '<button data-a="hlcure" data-id="' + n.id + '">Выздоровел</button>' : "") + (["mood", "bp", "sleep"].indexOf(n.kind) < 0 ? '<button data-a="hledit" data-id="' + n.id + '">Изменить</button>' : "") + '<button class="dg" data-a="hldel" data-id="' + n.id + '">Удалить</button></div>' : "") + "</div>";
  }
  function feedList() {
    const f = H.flt, q = norm(H.sq), items = all().filter(n => {
      if (!f && !q && (n.kind === "bp" || n.kind === "sleep")) return false;   // замеры видны наверху и в «Графиках»
      if (f && !((f.name ? norm(n.name) === f.name : true) && (f.ep ? n.id === f.ep || n.ep === f.ep : true) && (f.day ? dayKey(n.at) === f.day : true) && (f.tag ? tagsOf(n).indexOf(f.tag) >= 0 : true) && (f.zone ? n.kind === "sym" && zonesOf(n).indexOf(f.zone) >= 0 : true))) return false;
      return !q || q.split(/\s+/).every(w => norm((n.name || "") + " " + (n.note || "") + " " + (K[n.kind] || K.sym).n).indexOf(w) >= 0);
    });
    if (!items.length) return '<div class="hl-empty"><b>' + (f || q ? "Ничего не нашлось" : "Записей пока нет") + "</b><span>" + (f || q ? "Попробуй другое слово или сбрось фильтр." : "Запиши, что беспокоит, какое лекарство принял или что сказал врач.") + "</span>" + (f || q ? "" : '<button class="hl-pri" data-a="hlnew" data-v="sym">' + sv("plus", 18, 2.2) + "Записать</button>") + "</div>";
    let h = "", last = ""; items.slice(0, H.lim).forEach(n => { const d = dayKey(n.at); if (d !== last) { last = d; h += '<div class="hl-day">' + dayLabel(d) + "</div>"; } h += entry(n); });
    return h + (items.length > H.lim ? '<button class="hl-lk" data-a="hlmore">Показать ещё (' + (items.length - H.lim) + ")</button>" : "");
  }
  function feed() {
    const f = H.flt, tc = H.srch ? tagCounts().slice(0, 14) : [];
    const name = f ? (f.zone ? ZK[f.zone].n : f.name ? (all().find(n => norm(n.name) === f.name) || { name: f.name }).name : f.day ? dayLabel(f.day) : f.tag ? "#" + f.tag : H.items[f.ep] ? H.items[f.ep].name : "болезнь") : "";
    return '<section class="hl-c hl-fd" id="hl-feed"><h3>Записи<button class="hl-ib" data-a="hlsrch" title="' + (H.srch ? "Закрыть поиск" : "Поиск по записям") + '" aria-label="Поиск по записям">' + sv(H.srch ? "x" : "find", 19) + "</button></h3>" +
      (H.srch ? '<input id="hl-q" class="hl-q" placeholder="Слово или #тег" autocomplete="off" value="' + esc(H.sq) + '">' + (tc.length ? '<div class="hl-tgs">' + tc.map(x => '<button class="' + (f && f.tag === x[0] ? "on" : "") + '" data-a="hltag" data-v="' + esc(x[0]) + '">#' + esc(x[0]) + " <i>" + x[1] + "</i></button>").join("") + "</div>" : "") : "") +
      (f ? '<button class="hl-fl" data-a="hlflt" data-v="" title="Сбросить фильтр">' + esc(name) + sv("x", 15, 2.2) + "</button>" : "") + '<div id="hl-fl">' + feedList() + "</div></section>";
  }
  /* давление, пульс, сон: средние и график за выбранный период */
  function vitals(per) {
    const from = addDays(todayISO(), -per + 1), bp = [], sl = [];
    all().forEach(n => { const d = dayKey(n.at); if (d < from) return; if (n.kind === "bp") { const m = /^(\d+)\/(\d+)(?:\D+(\d+))?/.exec(n.name || ""); if (m) bp.push({ d, s: +m[1], i: +m[2], p: m[3] ? +m[3] : null }); } else if (n.kind === "sleep") { const v = parseFloat(String(n.name).replace(",", ".")); if (v > 0) sl.push({ d, v }); } });
    const by = (a, b) => a.d < b.d ? -1 : 1, avg = a => a.reduce((x, y) => x + y, 0) / a.length; bp.sort(by); sl.sort(by); const o = { bp, sl };
    if (bp.length) { const pl = bp.filter(x => x.p).map(x => x.p); o.b = { s: Math.round(avg(bp.map(x => x.s))), i: Math.round(avg(bp.map(x => x.i))), p: pl.length ? Math.round(avg(pl)) : null, hi: bp.filter(x => x.s >= 135 || x.i >= 85).length, mx: bp.reduce((a, x) => x.s > a.s ? x : a) }; }
    if (sl.length) o.z = { v: Math.round(avg(sl.map(x => x.v)) * 10) / 10, lo: sl.filter(x => x.v < 7).length, mn: sl.reduce((a, x) => x.v < a.v ? x : a) };
    return o;
  }
  const num1 = v => String(v).replace(".", ",");
  function vitCard() {
    const V = vitals(H.dper), W = innerWidth < 760 ? 340 : 640, Hh = 130, t = todayISO(); if (!V.bp.length && !V.sl.length) return "";
    const chart = (rows, keys, lo, hi, lines, name) => {
      const d0 = rows[0].d, span = Math.max(1, daysBetween(d0, t)), X = d => 34 + daysBetween(d0, d) / span * (W - 44), Y = v => 10 + (hi - v) / (hi - lo) * (Hh - 32), fx = v => v.toFixed(1);
      let s = '<svg class="hl-vg" viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="' + name + '">';
      lines.forEach(v => { s += '<line class="' + (v[1] ? "th" : "gr") + '" x1="34" x2="' + (W - 6) + '" y1="' + fx(Y(v[0])) + '" y2="' + fx(Y(v[0])) + '"/><text x="28" y="' + fx(Y(v[0]) + 4) + '" text-anchor="end">' + v[0] + "</text>"; });
      keys.forEach(k => { s += '<polyline points="' + rows.map(x => fx(X(x.d)) + "," + fx(Y(x[k[0]]))).join(" ") + '" style="stroke:' + k[1] + '"/>' + (rows.length <= 60 ? rows.map(x => '<circle cx="' + fx(X(x.d)) + '" cy="' + fx(Y(x[k[0]])) + '" r="3" style="fill:' + k[1] + '"><title>' + shortD(x.d) + ": " + (k[2] ? x.s + "/" + x.i : num1(x.v) + " ч") + "</title></circle>").join("") : ""); });
      return s + '<text x="34" y="' + (Hh - 4) + '">' + shortD(d0) + '</text><text x="' + (W - 6) + '" y="' + (Hh - 4) + '" text-anchor="end">сегодня</text></svg>';
    };
    let h = "";
    if (V.b) { const lo = Math.min(60, Math.floor(Math.min(...V.bp.map(x => x.i)) / 10) * 10), hi = Math.max(140, Math.ceil(Math.max(...V.bp.map(x => x.s)) / 10) * 10); h += '<div class="hl-vh"><b>' + V.b.s + "/" + V.b.i + "</b><span>среднее давление" + (V.b.p ? ", пульс " + V.b.p : "") + " · " + V.bp.length + " " + plural(V.bp.length, "замер", "замера", "замеров") + (V.b.hi ? " · 135/85 и выше: " + V.b.hi : "") + "</span></div>" + chart(V.bp, [["s", "#e5484d", 1], ["i", "#3b82f6", 1]], lo, hi, [[135, 1], [85, 1]], "Давление по дням") + '<div class="hl-fine">Красная линия — верхнее, синяя — нижнее. Пунктир 135/85: с этих цифр давление при домашних измерениях считают повышенным (рекомендации ESH). Диагноз ставит врач.</div>'; }
    if (V.z) h += '<div class="hl-vh"><b>' + num1(V.z.v) + " ч</b><span>средний сон · " + V.sl.length + " " + plural(V.sl.length, "ночь", "ночи", "ночей") + (V.z.lo ? " · меньше 7 ч: " + V.z.lo : "") + "</span></div>" + chart(V.sl, [["v", "#7c5cff", 0]], Math.min(4, Math.floor(V.z.mn.v)), Math.max(10, Math.ceil(Math.max(...V.sl.map(x => x.v)))), [[7, 1], [9, 0]], "Сон по дням");
    return h;
  }
  function summaryData() {
    const t = todayISO(), from = addDays(t, -H.dper + 1), items = all().filter(n => dayKey(n.at) >= from || (n.kind === "ill" && (!n.until || dayKey(n.until) >= from)));
    const ill = items.filter(n => n.kind === "ill").sort((a, b) => a.at.localeCompare(b.at)), s = stats(H.dper);
    const L = []; const ALL = H.dper >= 36500, f0 = ALL && items.length ? dayKey(items.reduce((a, n) => n.at < a ? n.at : a, items[0].at)) : from; L.push(ALL ? "Сводка о самочувствии за всё время (" + shortD(f0) + " — " + shortD(t) + ")" : "Сводка о самочувствии за " + H.dper + " " + plural(H.dper, "день", "дня", "дней") + " (" + shortD(from) + " — " + shortD(t) + ")");
    if (ill.length) { L.push(""); L.push("Болезни:"); ill.forEach(n => { const a = dayKey(n.at), b = n.until ? dayKey(n.until) : t, d = daysBetween(a, b) + 1; L.push("• " + n.name + ": с " + shortD(a) + (n.until ? " по " + shortD(b) : " (продолжается)") + ", " + d + " " + plural(d, "день", "дня", "дней") + (n.note ? ". " + n.note : "")); const inside = items.filter(x => x.ep === n.id && x.kind === "med"); if (inside.length) { const u = {}; inside.forEach(x => { u[x.name] = (u[x.name] || 0) + 1; }); L.push("   лечение: " + Object.keys(u).map(k => k + " ×" + u[k]).join(", ")); } }); }
    { const V = vitals(H.dper); if (V.b || V.z) { L.push(""); L.push("Замеры:"); if (V.b) L.push("• Давление: в среднем " + V.b.s + "/" + V.b.i + (V.b.p ? ", пульс " + V.b.p : "") + " (" + V.bp.length + " " + plural(V.bp.length, "замер", "замера", "замеров") + "), самое высокое " + V.b.mx.s + "/" + V.b.mx.i + " — " + shortD(V.b.mx.d) + ", 135/85 и выше: " + V.b.hi); if (V.z) L.push("• Сон: в среднем " + num1(V.z.v) + " ч (" + V.sl.length + " " + plural(V.sl.length, "ночь", "ночи", "ночей") + "), меньше 7 ч: " + V.z.lo); } }
    const sy = Object.values(s.sym).sort((a, b) => b.days.size - a.days.size); if (sy.length) { L.push(""); L.push("Симптомы (в скольких днях отмечены, макс. сила):"); sy.slice(0, 15).forEach(o => L.push("• " + o.name + ": " + o.days.size + " " + plural(o.days.size, "день", "дня", "дней") + ", макс. " + (o.max ? SEVN[o.max - 1] : "—"))); if (sy.length > 15) L.push("• …и ещё " + (sy.length - 15) + " отдельных записей (см. темы ниже)"); }
    const me = Object.values(s.med).sort((a, b) => b.days.size - a.days.size); if (me.length) { L.push(""); L.push("Лекарства (дней приёма / всего раз):"); me.forEach(o => L.push("• " + o.name + ": " + o.days.size + " / " + o.n)); }
    { const ts = tagSeries(H.dper, true); if (ts.rows.length) { L.push(""); L.push("Темы (дней с записями; динамика по " + ts.unit + "):"); ts.rows.slice(0, 8).forEach(r => L.push("• #" + r.tag + ": " + r.days + " дн. — " + r.counts.map((c, i) => c ? ts.labels[i] + ": " + c : "").filter(Boolean).join(", "))); } }
    const dv = items.filter(n => n.kind === "doc" || n.kind === "test").sort((a, b) => a.at.localeCompare(b.at)); if (dv.length) { L.push(""); L.push("Визиты и анализы:"); dv.forEach(n => L.push("• " + shortD(dayKey(n.at)) + " — " + n.name + (n.note ? ": " + n.note : ""))); }
    if (L.length === 1) L.push("", "Записей за период нет.");
    return L;
  }
  function aiCard() {
    const a = H.ai; if (!a) return "";
    return '<div class="hl-card hl-aic"><div class="hl-ct">Разбор Gemini</div>' + (a.busy ? "<div>Думаю над записями…</div>" : a.err ? "<div>Не вышло: " + esc(a.err) + "</div>" : '<div style="white-space:pre-wrap;line-height:1.5">' + esc(a.text) + "</div>") + "</div>";
  }
  const perSeg = () => '<div class="hl-per">' + [30, 90, 365, 36500].map(p => '<button class="' + (H.dper === p ? "on" : "") + '" data-a="hldper" data-v="' + p + '">' + (p === 36500 ? "Всё" : p === 365 ? "Год" : p + " дней") + "</button>").join("") + "</div>";
  function winHTML() {
    if (!H.win) return ""; let t, b;
    if (H.win === "vit") { t = "Давление и сон"; b = vitCard() || '<div class="hl-empty"><b>За этот период замеров нет</b><span>Выбери период побольше.</span></div>'; }
    else {
      const L = summaryData(), body = L.slice(1).map(l => l === "" ? "" : /^•|^ {3}/.test(l) ? '<div class="li">' + esc(l.replace(/^•\s*/, "")) + "</div>" : '<div class="hh">' + esc(l) + "</div>").join("");
      t = "Сводка врачу"; b = '<div class="hl-paper"><div class="pt">' + esc(L[0]) + "</div>" + body + '</div><div class="hl-acts"><button class="hl-pri" data-a="hlprint">Печать или PDF</button><button class="hl-bt" data-a="hlcopy">Скопировать</button><button class="hl-bt" data-a="hlai">Разбор Gemini</button></div>' + aiCard();
    }
    return '<div class="hl-ov" data-a="hlwinx"></div><div class="hl-sheet hl-win ' + (H.winA ? "an" : "") + '" role="dialog" aria-label="' + t + '"><div class="hl-grab"></div><div class="hl-wh"><h3>' + t + "</h3>" + perSeg() + '<button class="hl-ib" data-a="hlwinx" title="Закрыть" aria-label="Закрыть">' + sv("x", 20) + '</button></div><div class="hl-wb">' + b + "</div></div>";
  }
  function menuHTML() {
    if (!H.menu) return ""; const it = (a, t, x) => '<button data-a="' + a + '"><b>' + t + "</b><small>" + x + "</small></button>";
    return '<div class="hl-mbk" data-a="hlmenu"></div><div class="hl-mn">' + (isPh() ? it("hldocw", "Сводка врачу", "Текст, печать, PDF") : "") + it("hlretag", "Разметить записи", "Теги и типы по словам в тексте") + (jg(RT_UNDO, null) ? it("hlretagundo", "Отменить разметку", "Вернуть как было") : "") + it("hldatefix", "Даты из текста", "Для записей, перенесённых списком") + (jg(DUNDO, null) ? it("hldateundo", "Вернуть даты", "Как было до исправления") : "") + "</div>";
  }
  const isPh = () => innerWidth < 760;
  function formHTML() {
    const f = H.form; if (!f) return "";
    const k = K[f.kind], sug = f.kind === "med" ? recent("med", 8) : SUG[f.kind].concat(f.kind === "sym" ? recent("sym", 6).filter(x => SUG.sym.indexOf(x) < 0) : []);
    const tabs = ["sym", "med", "ill", "doc", "test", "note"].map(x => '<button class="' + (f.kind === x ? "on" : "") + '" style="--c:' + K[x].c + '" data-a="hlkind" data-v="' + x + '">' + sv(K[x].i, 17) + K[x].n + "</button>").join("");
    const chips = sug.length ? '<div class="hl-chips">' + sug.map(x => '<button class="' + (norm(f.name) === norm(x) ? "on" : "") + '" data-a="hlpick" data-v="' + esc(x) + '">' + esc(x) + "</button>").join("") + "</div>" : "";
    const sev = f.kind === "sym" ? '<div class="hl-lab">Насколько сильно</div><div class="hl-sevp">' + [1, 2, 3, 4, 5].map(i => '<button class="' + (f.sev === i ? "on" : "") + '" data-a="hlsev" data-v="' + i + '" style="--fc:' + FCOL[4 - (i - 1)] + '"><b>' + i + "</b><small>" + SEVN[i - 1] + "</small></button>").join("") + "</div>" : "";
    const act = active(), ep = f.kind !== "ill" && f.kind !== "doc" && act.length ? '<label class="hl-ck"><input type="checkbox" id="hl-ep"' + (f.ep ? " checked" : "") + "><span>в рамках болезни: <b>" + esc(act[0].name) + "</b></span></label>" : "";
    const when = f.kind === "ill" ? '<div class="hl-row2"><div><div class="hl-lab">Началась</div><input type="date" id="hl-dt" value="' + esc((f.when || localNow()).slice(0, 10)) + '"></div><div><div class="hl-lab">Закончилась (если уже)</div><input type="date" id="hl-un" value="' + esc(f.until || "") + '"></div></div>' : '<div class="hl-lab">Когда</div><input type="datetime-local" id="hl-dt" value="' + esc(f.when || localNow()) + '">';
    const ph = { sym: "Что беспокоит? (голова, горло…)", med: "Название лекарства", ill: "Название (простуда, ОРВИ…)", doc: "К какому врачу / зачем", test: "Какой анализ", note: "О чём" }[f.kind];
    return '<div class="hl-ov" data-a="hlclose"></div><div class="hl-sheet ' + (anim() ? "an" : "") + '" style="--c:' + k.c + '"><div class="hl-grab"></div><div class="hl-kt">' + tabs + '</div><div class="hl-fb"><input id="hl-nm" class="hl-in1" autocomplete="off" placeholder="' + ph + '" value="' + esc(f.name || "") + '">' + chips + sev +
      '<textarea id="hl-note" rows="2" placeholder="' + (f.kind === "med" ? "Доза, от чего (необязательно)" : "Подробности и #теги (необязательно)") + '">' + esc(f.note || "") + "</textarea>" + when + ep +
      '</div><div class="hl-fa">' + (f.id ? '<button class="hl-bt dg" data-a="hldel" data-id="' + f.id + '">Удалить</button>' : "") + '<span class="sp"></span><button class="hl-bt" data-a="hlclose">Отмена</button><button class="hl-pri" data-a="hlsave">' + (f.id ? "Сохранить" : "Записать") + "</button></div></div>";
  }
  function html(vi) {
    boot(); if (!H.loaded && !H.busy) setTimeout(load, 0);
    const head = '<div id="main" class="pane" style="flex:1">' + mtopHTML(vi, 1, "");
    if (H.missing) return head + '<div class="scroll" id="list"><div class="hl"><div class="hl-c"><div class="hl-empty"><b>Нужна настройка базы</b><span>Выполни <code>migration_v29.sql</code> в Supabase → SQL Editor, потом нажми «Проверить».</span><button class="hl-pri" data-a="hlretry">Проверить</button></div></div></div></div></div>';
    const out = head + '<div class="scroll" id="list"><div class="hl' + (anim() && !H.seen ? " an" : "") + '"><div class="hl-title"><h1>Здоровье</h1>' + dayNav() + '<span class="sp"></span><button class="hl-bt hl-dsk" data-a="hldocw">' + sv("rep", 17) + 'Сводка врачу</button><button class="hl-pri hl-dsk" data-a="hlnew" data-v="sym">' + sv("plus", 17, 2.2) + 'Записать</button><div class="hl-mw"><button class="hl-bt sq" data-a="hlmenu" title="Ещё" aria-label="Ещё">' + sv("dots") + "</button>" + menuHTML() + "</div></div>" + measures() + notices() + '<div class="hl-two">' + bodyCard() + feed() + "</div></div></div>" + (H.form || H.win ? "" : '<button class="hl-fab" data-a="hlnew" data-v="sym" title="Записать" aria-label="Записать">' + sv("plus", 26, 2.2) + "</button>") + formHTML() + winHTML() + "</div></div>";
    H.flip = false; H.winA = false; if (!H.seen) setTimeout(() => { H.seen = true; }, 1300);
    return out;
  }

  /* ---------- действия ---------- */
  const readForm = () => { const f = H.form; if (!f) return; const n = $("hl-nm"), no = $("hl-note"), dt = $("hl-dt"), un = $("hl-un"), ep = $("hl-ep"); if (n) f.name = n.value; if (no) f.note = no.value; if (dt) f.when = dt.value; if (un) f.until = un.value; if (ep) f.ep = ep.checked; };
  const focusName = () => setTimeout(() => { const n = $("hl-nm"); if (n && !/Mobi|Android/i.test(navigator.userAgent)) n.focus(); }, 60);
  const A = {
    hlnew(a) { H.menu = false; const act = active(); H.form = { kind: a.dataset.v || "sym", name: "", note: "", sev: 3, when: localNow(), until: "", ep: !!act.length }; H.open = null; render(); focusName(); },
    hlkind(a) { readForm(); H.form.kind = a.dataset.v; if (H.form.kind !== "sym") H.form.sev = H.form.sev || 3; render(); focusName(); },
    hlpick(a) { readForm(); H.form.name = a.dataset.v; render(); },
    hlsev(a) { readForm(); H.form.sev = +a.dataset.v; render(); },
    hlclose() { H.form = null; render(); },
    hlsave() {
      readForm(); const f = H.form; if (!f) return; const name = (f.name || "").trim();
      if (!name) { toast("Впиши, что именно"); const n = $("hl-nm"); if (n) n.focus(); return; }
      const at = f.kind === "ill" ? toISO((f.when || localNow()).slice(0, 10) + "T12:00") : toISO(f.when || localNow()), act = active();
      const old = f.id && H.items[f.id], o = { id: f.id || uid(), kind: f.kind, name: name, note: (f.note || "").trim() || null, sev: f.kind === "sym" ? f.sev || 3 : null, at: at, until: f.kind === "ill" && f.until ? toISO(f.until + "T12:00") : null, ep: f.kind !== "ill" && f.kind !== "doc" && f.ep && act.length ? (old && old.ep ? old.ep : act[0].id) : null };
      put(o, "u"); H.form = null; H.fresh = o.id; render(); setTimeout(() => { H.fresh = null; }, 1500); toast("Записано");
    },
    hlzone(a) { const act = active(); H.form = { kind: "sym", name: ZK[a.dataset.v].n, note: "", sev: 3, when: localNow(), until: "", ep: !!act.length }; H.open = null; render(); },
    hlside(a) { H.side = a.dataset.v; H.flip = anim(); render(); },
    hlrow(a) { const v = a.dataset.v, f = v[0] === "z" ? { zone: v.slice(2) } : { name: v.slice(2) }, same = H.flt && (f.zone ? H.flt.zone === f.zone : H.flt.name === f.name); H.flt = same ? null : f; H.lim = 40; render(); if (H.flt) toFeed(); },
    hlallz() { H.allz = !H.allz; render(); },
    hlperall() { H.per = 36500; render(); },
    hlmore() { H.lim += 80; render(); },
    hlsrch() { H.srch = !H.srch; H.sq = ""; if (!H.srch && H.flt && H.flt.tag) H.flt = null; render(); const q = $("hl-q"); if (q) q.focus(); },
    hlmenu() { H.menu = !H.menu; render(); },
    hlwin(a) { H.win = a.dataset.v; H.winA = anim(); render(); },
    hldocw() { H.menu = false; H.win = "doc"; H.winA = anim(); render(); },
    hlwinx() { H.win = null; render(); },
    hldper(a) { H.dper = +a.dataset.v; render(); },
    hlhday(a) { H.dr = {}; H.day = addDays(heroDay(), +a.dataset.d); if (H.day >= todayISO()) H.day = null; render(); },
    hlhday0() { H.dr = {}; H.day = null; render(); },
    hlcure(a) { const n = H.items[a.dataset.id]; if (!n) return; n.until = new Date().toISOString(); put(n, "u"); render(); toast("Рад, что прошло"); },
    hlopen(a) { H.open = H.open === a.dataset.id ? null : a.dataset.id; render(); },
    hledit(a) { const n = H.items[a.dataset.id]; if (!n) return; H.form = { id: n.id, kind: n.kind, name: n.name, note: n.note || "", sev: n.sev || 3, when: n.kind === "ill" ? toLocal(n.at) : toLocal(n.at), until: n.until ? dayKey(n.until) : "", ep: !!n.ep }; render(); focusName(); },
    hlagain(a) { const n = H.items[a.dataset.id]; if (!n) return; const id = uid(); put({ id, kind: n.kind, name: n.name, note: n.note || null, sev: n.sev || null, at: new Date().toISOString(), until: null, ep: active()[0] ? active()[0].id : n.ep || null }, "u"); H.open = null; H.fresh = id; render(); setTimeout(() => { H.fresh = null; }, 1500); toast(n.kind === "med" ? "Отмечено" : "Записано"); },
    hldel(a) { const id = a.dataset.id; if (!id || !confirm("Удалить запись?")) return; del(id); H.form = null; H.open = null; render(); },
    hlretag() { H.menu = false; const r = retag(); toast(r.tg || r.ty ? "Размечено: теги " + r.tg + ", симптомов " + r.ty : "Нечего размечать"); render(); },
    hldatefix() { H.menu = false; const r = datefix(); toast(r.none ? "Нечего исправлять: у записей уже разные даты" : "Даты обновлены: " + r.fixed + " из " + r.total + (r.nodate ? " · без даты в тексте: " + r.nodate : "")); render(); },
    hldateundo() { H.menu = false; const n = datefixUndo(); toast(n ? "Даты возвращены: " + n : "Нечего возвращать"); render(); },
    hlai() {
      if (H.ai && H.ai.busy) return; if (!X.ai) { toast("ИИ недоступен"); return; }
      if (!confirm("Сводка (без имени и почты) уйдёт в Google Gemini для разбора. Продолжить?")) return;
      const L = summaryData(); H.ai = { busy: true }; render();
      X.ai("health", { summary: L.join("\n").slice(0, 14000) }).then(t => { H.ai = { text: t }; render(); }).catch(e => { H.ai = { err: String(e && e.message || e) }; render(); });
    },
    hlretagundo() { H.menu = false; const n = retagUndo(); toast(n ? "Разметка отменена: " + n : "Нечего отменять"); render(); },
    hltag(a) { const v = a.dataset.v; H.flt = v && !(H.flt && H.flt.tag === v) ? { tag: v } : null; render(); },
    hlflt(a) { H.flt = a.dataset.v ? { name: a.dataset.v } : null; render(); },
    hlfltx(a) { try { H.flt = JSON.parse(a.dataset.f); } catch (e) { H.flt = null; } H.lim = 40; render(); toFeed(); },
    hlretry() { H.missing = false; H.loaded = false; render(); },
    hlcopy() { const tx = summaryData().join("\n"); try { navigator.clipboard.writeText(tx).then(() => toast("Скопировано"), () => toast("Не удалось скопировать")); } catch (e) { toast("Не удалось скопировать"); } },
    hlprint() {
      const L = summaryData(), b = L.slice(1).map(l => l === "" ? "<br>" : /^•|^ {3}/.test(l) ? "<div class=li>" + esc(l) + "</div>" : "<h3>" + esc(l) + "</h3>").join("");
      const doc = "<!doctype html><meta charset=utf-8><title>Сводка о самочувствии</title><style>body{font:14pt/1.5 Arial,sans-serif;max-width:720px;margin:24px auto;padding:0 18px;color:#222}h1{font-size:18pt}h3{margin:16px 0 4px}.li{margin:2px 0 2px 14px}small{color:#777}</style><h1>" + esc(L[0]) + "</h1>" + b + "<p><small>Сформировано в «Мои дела» " + new Date().toLocaleDateString("ru-RU") + ". Это личные записи, а не медицинское заключение.</small></p>";
      try { const u = URL.createObjectURL(new Blob([doc], { type: "text/html;charset=utf-8" })); const w = window.open(u, "_blank"); if (!w) toast("Браузер заблокировал окно — разреши всплывающие"); } catch (e) { toast("Не удалось открыть"); }
    }
  };
  const toFeed = () => { const e = $("hl-feed"); if (e && isPh()) e.scrollIntoView({ block: "start", behavior: anim() ? "smooth" : "auto" }); };
  /* замеры сохраняются сами: Enter или уход из карточки */
  const okMark = k => { H.okm = k; clearTimeout(H.okt); H.okt = setTimeout(() => { H.okm = null; if (viewg() === "health") render(); }, 1800); };
  function saveM(kind, quiet) {
    const D = Object.assign({}, H.dr), g = id => { const e = $(id); return String(D[id] !== undefined ? D[id] : e ? e.value : "").trim().replace(",", "."); }; (kind === "bp" ? ["hl-bs", "hl-bd", "hl-bpl"] : ["hl-sl"]).forEach(k => { if (!quiet || !document.querySelector('.hl-m[data-m="' + kind + '"] input:focus')) delete H.dr[k]; }); const keep = () => { Object.assign(H.dr, D); }, day = heroDay(), ex = all().find(n => n.kind === kind && dayKey(n.at) === day); let name;
    if (kind === "bp") {
      const a = g("hl-bs"), b = g("hl-bd"), p = g("hl-bpl"); if (!a && !b && !p) { if (!ex) return; if (!confirm("Удалить давление за этот день?")) { render(); return; } del(ex.id); render(); return; }
      if (!(+a >= 60 && +a <= 260 && +b >= 30 && +b <= 160)) { keep(); if (!quiet || (a && b)) toast(a && b ? "Проверь цифры: верхнее 60–260, нижнее 30–160" : "Впиши верхнее и нижнее давление"); return; }
      name = Math.round(+a) + "/" + Math.round(+b) + (+p > 0 ? " · " + Math.round(+p) : "");
    } else {
      const v = g("hl-sl"); if (!v) { if (!ex) return; if (!confirm("Удалить сон за этот день?")) { render(); return; } del(ex.id); render(); return; }
      if (!(+v > 0 && +v <= 20)) { keep(); toast("Впиши часы сна, например 7,5"); return; } name = String(+v);
    }
    if (ex && ex.name === name) return;
    put({ id: ex ? ex.id : uid(), kind, name, note: ex ? ex.note : null, sev: null, at: ex ? ex.at : (day === todayISO() ? new Date().toISOString() : toISO(day + "T09:00")), until: null, ep: null }, "u"); okMark(kind); render();
  }
  const mCard = e => viewg() === "health" && e.target && e.target.closest ? e.target.closest(".hl-m") : null;
  document.addEventListener("focusout", e => { const c = mCard(e); if (!c || e.target.tagName !== "INPUT" || !e.isTrusted || !document.contains(c)) return; const k = c.dataset.m, day = heroDay(); setTimeout(() => { const ae = document.activeElement, c2 = document.querySelector('.hl-m[data-m="' + k + '"]'); if (viewg() !== "health" || day !== heroDay() || !c2 || c2.contains(ae) || !Object.keys(H.dr).some(id => c2.querySelector("#" + id))) return; saveM(k, true); }, 220); });
  document.addEventListener("input", e => {
    if (viewg() !== "health" || !e.target) return; const t = e.target, v = t.value;
    if (t.id === "hl-q") { H.sq = v; H.lim = 40; const b = $("hl-fl"); if (b) b.innerHTML = feedList(); return; }
    if (t.closest && t.closest(".hl-m")) H.dr[t.id] = v;
    if (t.id === "hl-bs" && /^\d{3}$/.test(v)) { const n = $("hl-bd"); if (n) { n.focus(); n.select(); } }
    if (t.id === "hl-bd" && (/^[4-9]\d$/.test(v) || /^1\d\d$/.test(v))) { const n = $("hl-bpl"); if (n) { n.focus(); n.select(); } }
  });
  document.addEventListener("focusin", e => { if (mCard(e) && e.target.tagName === "INPUT") e.target.select(); });
  document.addEventListener("change", e => { if (viewg() === "health" && e.target && e.target.id === "hl-per") { H.per = +e.target.value; H.allz = false; render(); } });
  Object.assign(acts, A);
  document.addEventListener("keydown", e => {
    if (viewg() !== "health") return; const t = e.target || {}, stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === "Enter" && mCard(e) && t.tagName === "INPUT") { stop(); const c = mCard(e); saveM(c.dataset.m); const f = document.activeElement; if (f && f.closest && f.closest(".hl-m")) f.blur(); return; }
    if ((e.key === "Enter" || e.key === " ") && t.classList && t.classList.contains("ht")) { stop(); A.hlzone(t); return; }
    if (e.key === "Escape") { if (H.form) { stop(); A.hlclose(); } else if (H.win) { stop(); A.hlwinx(); } else if (H.menu) { stop(); A.hlmenu(); } else if (H.srch) { stop(); A.hlsrch(); } else if (H.flt) { stop(); H.flt = null; render(); } return; }
    if (H.form && e.key === "Enter" && (e.ctrlKey || e.metaKey || t.id === "hl-nm")) { stop(); A.hlsave(); }
  }, true);
  window.addEventListener("online", () => { flush(); });
  let _hlts = null;   // свайп по карточке дня в «Здоровье» — на день раньше/позже
  document.addEventListener("touchstart", e => { const c = e.target.closest && e.target.closest(".hl-ms, .hl-dn"); if (!c || e.touches.length !== 1) return; _hlts = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!_hlts) return; const t = e.changedTouches[0], dx = t.clientX - _hlts.x, dy = t.clientY - _hlts.y; _hlts = null;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    H.dr = {}; H.day = addDays(heroDay(), dx < 0 ? 1 : -1); if (H.day >= todayISO()) H.day = null; render();
  }, { passive: true });

  /* ---------- оформление (свой CSS, подключается один раз) ---------- */
  const css = document.createElement("style"); css.textContent = `
.hl{width:100%;max-width:1120px;margin:0 auto;padding:6px 20px 110px;color:var(--tx);font-size:calc(14px*var(--z,1));line-height:1.4;--fgs1:#cfe0ee;--fgs2:#e6eef5;--fgl:#fff;--trk:color-mix(in srgb,var(--sub) 15%,transparent)}
#app.dk .hl{--fgs1:#4a6078;--fgs2:#33465a;--fgl:#8aa0b5}
.hl button,.hl-sheet button{font-family:inherit;color:inherit}.hl h3{margin:0;font-size:calc(15.5px*var(--z,1));font-weight:650;display:flex;align-items:center;gap:8px;min-height:32px}.hl h4{margin:0;font-size:calc(13.5px*var(--z,1));font-weight:600}
.hl-title{display:flex;align-items:center;gap:10px;padding:12px 0 14px}.hl-title h1{margin:0;font:700 calc(24px*var(--z,1)) var(--ff,system-ui);letter-spacing:-.01em}.hl-title .sp{flex:1}
.hl-dn{display:flex;align-items:center;gap:2px;margin-left:10px}.hl-dn button{width:34px;height:34px;display:grid;place-items:center;border:0;background:none;border-radius:9px;cursor:pointer;color:var(--tx)}.hl-dn button:disabled{opacity:.25;cursor:default}.hl-dn b{font-weight:600;padding:0 6px;white-space:nowrap}.hl-dn b i{font-style:normal}.hl-dn .bk{cursor:pointer;color:var(--acc)}
.hl-bt,.hl-pri{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;padding:0 15px;border-radius:10px;border:1px solid var(--ln);background:var(--solid);color:var(--tx);font-weight:600;font-size:calc(14px*var(--z,1));cursor:pointer;white-space:nowrap;transition:border-color .15s,background .15s}
.hl .hl-pri,.hl-sheet .hl-pri{background:var(--acc);border-color:var(--acc);color:#fff}.hl-bt.sq{padding:0 10px}.hl-bt.dg{color:#d13438}.hl-sheet .hl-bt.dg{color:#d13438}
@media(hover:hover){.hl-bt:hover{border-color:var(--acc)}.hl-pri:hover{filter:brightness(1.07)}.hl-dn button:not(:disabled):hover,.hl-ib:hover{background:var(--hov)}}
.hl-c{background:var(--solid);border:1px solid var(--ln);border-radius:14px;padding:14px 18px 16px;min-width:0}
.hl-ms{display:grid;grid-template-columns:1fr 1fr;gap:14px}.hl-m{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto 1fr;column-gap:26px;transition:border-color .15s}.hl-m:focus-within{border-color:var(--c)}
.hl-m h4{display:flex;align-items:center;gap:7px;color:var(--c);height:24px;white-space:nowrap}#app.dk .hl-m h4{color:color-mix(in srgb,var(--c) 60%,#fff)}.hl-ok{display:inline-flex;align-items:center;gap:3px;color:#1f9254;font-size:calc(12px*var(--z,1));margin-left:4px}.hl-ok svg{animation:hlin .3s ease-out}
.hl-mv{display:flex;align-items:baseline;gap:4px;font-size:calc(26px*var(--z,1));font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.hl-mv i{font-style:normal;color:var(--sub);font-weight:400}
.hl .hl-m input{field-sizing:content;width:auto;max-width:calc(var(--w)*.62em + 10px);min-width:.7em;box-sizing:content-box;font:inherit;letter-spacing:inherit;color:inherit;border:0;border-bottom:1.5px solid transparent;border-radius:0;background:none;padding:1px 0;margin:0;outline:0;height:auto;min-height:0;box-shadow:none}
.hl .hl-m input:not(.has){font-weight:400;border-bottom:1.5px dashed var(--ln);width:calc(var(--w)*.62em + 14px);max-width:none;field-sizing:fixed}.hl .hl-m .hl-mv input:not(.has)::placeholder{font-size:.62em;letter-spacing:0;color:var(--sub);opacity:1}.hl .hl-m input:focus{border-bottom:1.5px solid var(--c)}@media(hover:hover){.hl .hl-m input:hover{border-bottom-color:var(--c)}}
.hl-pu{color:var(--sub);font-size:calc(13px*var(--z,1));white-space:nowrap}.hl .hl-m .hl-pu input{color:var(--tx);font-weight:600}
.hl-g{grid-column:2;grid-row:1/4;border:0;background:none;padding:0;cursor:pointer;text-align:left;display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0}.hl-g small{color:var(--sub);font-size:calc(12px*var(--z,1))}.hl-sp{width:100%;height:46px;display:block}.hl-sp path{fill:none;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}.hl-sp .lm{stroke:var(--sub);stroke-width:1.2;stroke-dasharray:3 4;opacity:.7}.hl-sp0{color:var(--sub);font-size:calc(12px*var(--z,1))}
.hl.an .hl-sp{animation:hlrv .9s ease-out}@keyframes hlrv{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
.hl-nt{display:flex;align-items:center;gap:12px;width:100%;margin-top:10px;padding:11px 16px;border:1px solid color-mix(in srgb,var(--c) 35%,transparent);background:color-mix(in srgb,var(--c) 9%,var(--solid));border-radius:12px;text-align:left;font-size:inherit}.hl-nt>svg{color:var(--c);flex:none}.hl-nt>div{flex:1;min-width:0}.hl-nt b{display:block}.hl-nt span{color:var(--sub);font-size:calc(13px*var(--z,1))}button.hl-nt{cursor:pointer}
.hl-two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:14px;margin-top:14px;align-items:start}
.hl-bc{position:sticky;top:10px}.hl .hl-bc select{border:0;background:none;color:var(--sub);font:inherit;font-weight:400;font-size:calc(13.5px*var(--z,1));cursor:pointer;padding:4px 2px;width:auto;height:auto;min-height:0;box-shadow:none}.hl .hl-bc select option{background:var(--solid);color:var(--tx)}
.hl-bw{display:grid;grid-template-columns:176px minmax(0,1fr);gap:26px;align-items:center;margin-top:6px}.hl-fig{width:100%;display:block;touch-action:manipulation}.hl-fig .s1{stop-color:var(--fgs1)}.hl-fig .s2{stop-color:var(--fgs2)}.hl-fig .ln{fill:none;stroke:var(--fgl);stroke-width:2.6;stroke-linecap:round;opacity:.8}
.hl-fig .ht{cursor:pointer;outline:0}.hl-fig .ht circle{fill:transparent;stroke:transparent;stroke-width:1.6;transition:.15s}.hl-fig .ht:focus-visible circle{stroke:var(--acc)}@media(hover:hover){.hl-fig .ht:hover circle{fill:color-mix(in srgb,var(--acc) 14%,transparent);stroke:var(--acc)}}
.hl-fig .pl{animation:hlpl 3.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes hlpl{50%{transform:scale(1.14)}}.hl-fig.fl{animation:hlfl .28s ease-out}@keyframes hlfl{from{transform:scaleX(.05)}to{transform:none}}
.hl-sd{display:flex;justify-content:center;gap:2px;margin-top:8px}.hl-sd button{border:0;background:none;border-radius:8px;padding:6px 9px;color:var(--sub);font-size:calc(12.5px*var(--z,1));cursor:pointer}.hl-sd .on{background:var(--trk);color:var(--tx);font-weight:600}
.hl-z{display:grid;grid-template-columns:14px minmax(0,1fr) auto;column-gap:8px;align-items:center;width:100%;padding:10px 6px;border:0;border-bottom:1px solid var(--ln);background:none;text-align:left;cursor:pointer;font-size:inherit}.hl-z s{width:10px;height:10px;border-radius:50%;background:var(--c)}.hl-z.np s{background:none;border:2px solid var(--c);box-sizing:border-box}.hl-z b{font-size:calc(15px*var(--z,1));font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hl-z span{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}.hl-z em{grid-column:2/4;font-style:normal;color:var(--sub);font-size:calc(12.5px*var(--z,1))}.hl-z.on{background:color-mix(in srgb,var(--c) 10%,transparent);border-radius:8px}
@media(hover:hover){.hl-z:hover b{color:var(--acc)}}.hl-tk{grid-column:2/4;display:flex;gap:2px;margin:6px 0 4px}.hl-tk u{flex:1;height:9px;border-radius:2px;background:var(--trk)}.hl-tk u[style]{background:color-mix(in srgb,var(--c) calc(var(--k)*100%),var(--solid))}
.hl-zs h4{margin:16px 6px 0;color:var(--sub)}.hl-fine{font-size:calc(12px*var(--z,1));color:var(--sub);margin:12px 6px 0}.hl-good{text-align:center;display:grid;justify-items:center;gap:6px;padding:18px 0}.hl-good svg{color:#1f9254}
.hl-lk{border:0;background:none;color:var(--acc)!important;font-weight:600;font-size:inherit;padding:10px 6px;cursor:pointer}
.hl-ib{margin-left:auto;width:36px;height:36px;border:0;background:none;border-radius:9px;display:grid;place-items:center;cursor:pointer;color:var(--sub)!important;flex:none}
.hl .hl-q{width:100%;box-sizing:border-box;margin:6px 0 4px;padding:9px 12px;border:1px solid var(--ln);border-radius:10px;background:none;color:var(--tx);font:inherit;outline:0}.hl .hl-q:focus{border-color:var(--acc)}
.hl-tgs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.hl-tgs button{border:1px solid var(--ln);background:none;border-radius:8px;padding:4px 9px;font-size:calc(12.5px*var(--z,1));cursor:pointer}.hl-tgs i{font-style:normal;color:var(--sub)}.hl .hl-tgs .on{background:var(--acc);border-color:var(--acc);color:#fff}.hl-tgs .on i{color:inherit}
.hl-fl{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:8px;background:color-mix(in srgb,var(--acc) 13%,transparent);padding:7px 11px;font-weight:600;font-size:inherit;cursor:pointer;margin:6px 0 2px}
.hl-day{font-size:calc(12.5px*var(--z,1));font-weight:600;color:var(--sub);margin:14px 0 2px}.hl-day:first-child{margin-top:4px}
.hl-e{border-radius:10px;margin:0 -8px;padding:0 8px;transition:background .15s}.hl-e.open{background:var(--hov)}.hl-ed{display:grid;grid-template-columns:42px 22px minmax(0,1fr);gap:6px;width:100%;border:0;background:none;padding:8px 0;text-align:left;cursor:pointer;font-size:inherit;align-items:start;line-height:1.4}.hl-e time{color:var(--sub);font-size:calc(13px*var(--z,1));font-variant-numeric:tabular-nums;line-height:calc(20px*var(--z,1))}.hl-ei{color:var(--c);display:flex;padding-top:1px}.hl-eb b{font-weight:600}.hl-eb em{font-style:normal;color:var(--sub);margin-left:8px}.hl-eb small{display:block;color:var(--sub);font-size:calc(13px*var(--z,1));margin-top:1px;overflow-wrap:anywhere}.hl-e:not(.open) .hl-eb small{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.hl-ea{display:flex;gap:6px;flex-wrap:wrap;padding:0 0 10px 76px}.hl-ea button{border:1px solid var(--ln);border-radius:8px;padding:6px 12px;background:var(--solid);font-weight:600;font-size:calc(13px*var(--z,1));cursor:pointer}.hl .hl-ea .dg{color:#d13438}
.hl.an .hl-c{animation:hlin .35s ease-out backwards}.hl.an .hl-two .hl-c{animation-delay:.06s}.hl-e.fresh{animation:hlfr 1.4s ease-out}@keyframes hlfr{0%,40%{background:color-mix(in srgb,var(--c) 18%,transparent)}}@keyframes hlin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.hl-empty{display:grid;justify-items:center;gap:8px;text-align:center;padding:36px 12px;color:var(--sub)}.hl-empty b{color:var(--tx);font-size:calc(16px*var(--z,1))}
.hl-mw{position:relative}.hl-mbk{position:fixed;inset:0;z-index:49}.hl-mn{position:absolute;right:0;top:calc(100% + 6px);z-index:50;width:270px;background:var(--solid);border:1px solid var(--ln);border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.2);padding:5px}.hl-mn button{display:block;width:100%;text-align:left;border:0;background:none;border-radius:8px;padding:9px 11px;cursor:pointer;font-size:inherit}.hl-mn button:hover{background:var(--hov)}.hl-mn b{font-weight:600;display:block}.hl-mn small{color:var(--sub);font-size:calc(12.5px*var(--z,1))}
.hl-fab{display:none;position:fixed;right:18px;bottom:max(20px,env(safe-area-inset-bottom));z-index:40;width:56px;height:56px;border-radius:50%;border:0;color:#fff;background:var(--acc);box-shadow:0 6px 18px color-mix(in srgb,var(--acc) 45%,transparent);place-items:center;cursor:pointer;transition:transform .15s}.hl-fab:active{transform:scale(.93)}
.hl-ov{position:fixed;inset:0;z-index:70;background:rgba(10,14,32,.45)}
.hl-sheet{position:fixed;z-index:71;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 40px);overflow:auto;background:var(--solid);color:var(--tx);border-radius:18px;box-shadow:0 24px 70px -16px rgba(0,0,0,.5);padding:16px 20px 18px;font-size:calc(14px*var(--z,1));line-height:1.45}
.hl-sheet.an{animation:hls .2s ease-out}@keyframes hls{from{opacity:0;transform:translate(-50%,-48%)}to{opacity:1;transform:translate(-50%,-50%)}}
.hl-win{width:min(760px,calc(100vw - 24px));padding-top:0}.hl-wh{position:sticky;top:0;z-index:2;background:var(--solid);display:flex;align-items:center;gap:12px;padding:14px 0 10px;flex-wrap:wrap}.hl-wh h3{margin:0;font-size:calc(18px*var(--z,1))}.hl-wh .hl-per{margin-left:auto}.hl-wh .hl-ib{margin-left:0}
.hl-grab{display:none}.hl-per{display:inline-flex;background:var(--hov);border-radius:10px;padding:3px}.hl-per button{border:0;background:none;color:var(--sub);padding:6px 11px;border-radius:8px;font-weight:600;font-size:calc(13px*var(--z,1));cursor:pointer;white-space:nowrap}.hl-per .on{background:var(--solid);color:var(--tx);box-shadow:0 1px 3px rgba(0,0,0,.16)}
.hl-vh{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-top:12px}.hl-vh b{font-size:calc(22px*var(--z,1))}.hl-vh span{color:var(--sub);font-size:calc(13px*var(--z,1))}.hl-vg{width:100%;display:block;margin:6px 0}.hl-vg text{font-size:11.5px;fill:var(--sub)}.hl-vg polyline{fill:none;stroke-width:2.2;stroke-linejoin:round;stroke-linecap:round}.hl-vg .gr{stroke:var(--ln)}.hl-vg .th{stroke:var(--sub);stroke-dasharray:5 5;opacity:.7}
.hl-paper{border:1px solid var(--ln);border-radius:12px;padding:16px 20px}.hl-paper .pt{font-weight:700;font-size:calc(16px*var(--z,1))}.hl-paper .hh{font-weight:650;margin-top:14px}.hl-paper .li{margin:2px 0 2px 12px;color:var(--tx)}
.hl-acts{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}.hl-aic{margin-top:12px;background:var(--hov);border-radius:12px;padding:14px 16px}.hl-ct{font-weight:650;margin-bottom:8px}
.hl-kt{display:flex;gap:6px;flex-wrap:wrap;padding:2px 0 14px}.hl-kt button{border:1px solid var(--ln);background:none;border-radius:10px;padding:8px 12px;white-space:nowrap;font-weight:600;font-size:calc(13.5px*var(--z,1));cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:.15s}.hl-kt button svg{color:var(--c)}.hl-sheet .hl-kt .on{background:var(--c);border-color:var(--c);color:#fff}.hl-kt .on svg{color:#fff}
.hl-fb input[type=text],.hl-in1,.hl-fb input[type=date],.hl-fb input[type=datetime-local],.hl-fb textarea{width:100%;box-sizing:border-box;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:10px;padding:11px 13px;font-size:calc(16px*var(--z,1));font-family:inherit;outline:0;transition:border-color .15s}
.hl-fb input:focus,.hl-fb textarea:focus{border-color:var(--c)}.hl-fb textarea{margin-top:10px;resize:vertical;min-height:64px}
.hl-chips{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 2px}.hl-chips button{border:1px solid var(--ln);border-radius:9px;padding:7px 12px;background:none;font-size:calc(13.5px*var(--z,1));cursor:pointer}.hl-sheet .hl-chips .on{background:var(--c);border-color:var(--c);color:#fff}
.hl-lab{font-size:calc(12.5px*var(--z,1));color:var(--sub);margin:12px 0 5px;font-weight:600}
.hl-sevp{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.hl-sevp button{border:1px solid var(--ln);background:none;border-radius:10px;padding:8px 2px 7px;cursor:pointer;transition:.15s}.hl-sevp b{display:block;font-size:calc(17px*var(--z,1))}.hl-sevp small{font-size:calc(11px*var(--z,1));color:var(--sub);display:block;line-height:1.15;margin-top:2px}
.hl-sevp button.on{border-color:var(--fc);box-shadow:inset 0 0 0 1.5px var(--fc);background:color-mix(in srgb,var(--fc) 16%,transparent)}.hl-sevp .on small{color:inherit}
.hl-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.hl-ck{display:flex;align-items:center;gap:10px;margin-top:12px}.hl-ck input{width:20px;height:20px;accent-color:var(--c)}
.hl-fa{display:flex;align-items:center;gap:8px;margin-top:16px}.hl-fa .sp{flex:1}
@media(max-width:1080px){.hl-two{grid-template-columns:1fr}.hl-bc{position:static}}
@media(max-width:760px){
 .hl{padding:0 10px 100px;font-size:calc(15px*var(--z,1))}.hl-title{padding:4px 0 8px;gap:0}.hl-title h1,.hl-dsk,.hl-title>.sp{display:none}.hl-dn{flex:1;margin:0;justify-content:space-between}.hl-dn button{width:46px;height:42px}.hl-dn b{font-size:calc(16px*var(--z,1))}.hl-dn b i{display:none}.hl-bt.sq{border:0;background:none;height:42px}
 .hl-c{padding:12px 14px 14px}.hl-ms{gap:10px}.hl-m{display:flex;flex-direction:column;padding:12px 12px 12px}.hl-mv{font-size:calc(23px*var(--z,1))}.hl-pu{height:22px}.hl-g{margin-top:8px;justify-content:flex-start}.hl-m[data-m=sleep] .hl-g{margin-top:30px}.hl-sp{height:40px}
 .hl-two{gap:10px;margin-top:10px}.hl-bw{grid-template-columns:114px minmax(0,1fr);gap:14px;align-items:start}.hl-z{padding:9px 2px}.hl-fab{display:grid}.hl-ea{padding-left:0}.hl-ea button{padding:9px 13px}.hl-sd{gap:0}.hl-sd button{padding:9px 6px}
 .hl .hl-q{font-size:16px}.hl-bt,.hl-pri{height:42px}
 .hl-sheet{left:0;right:0;top:auto;bottom:0;width:100%;max-width:none;transform:none;border-radius:20px 20px 0 0;max-height:92dvh;padding:8px 16px calc(16px + env(safe-area-inset-bottom))}
 .hl-win{padding-top:0}.hl-wh .hl-per{order:3;width:100%;margin:0}.hl-wh .hl-per button{flex:1;padding:9px 4px}.hl-wh .hl-ib{margin-left:auto}
 .hl-sheet.an{animation:hlsm .22s ease-out}@keyframes hlsm{from{transform:translateY(40%);opacity:.4}to{transform:none;opacity:1}}
 .hl-grab{display:block;width:44px;height:5px;border-radius:3px;background:var(--ln);margin:2px auto 8px}.hl-win .hl-grab{margin-top:8px;margin-bottom:0}
 .hl-kt{display:grid;grid-template-columns:repeat(3,1fr)}.hl-kt button{justify-content:center;padding:10px 4px}
}
@media(prefers-reduced-motion:reduce){.hl *,.hl-sheet{animation:none!important;transition:none!important}}
`; document.head.appendChild(css);
  function importItems(rows) {
    boot(); let n = 0;
    rows.forEach(r => { const o = { id: uid(), kind: K[r.kind] ? r.kind : "note", name: String(r.name || "").slice(0, 160), note: r.note || null, sev: null, at: r.at || new Date().toISOString(), until: null, ep: null }; if (o.kind === "ill") o.until = o.at; if (!o.name) return; H.items[o.id] = o; H.pend[o.id] = "u"; n++; });
    save(); flush(); if (viewg() === "health") render(); return n;
  }
  const layers = () => (H.win ? 1 : 0) + (H.form ? 1 : 0) + (H.menu ? 1 : 0) + (H.srch ? 1 : 0) + (H.flt ? 1 : 0);
  const back = () => { if (H.form) H.form = null; else if (H.win) H.win = null; else if (H.menu) H.menu = false; else if (H.srch) { H.srch = false; H.sq = ""; } else if (H.flt) H.flt = null; else return false; return true; };
  return { html, importItems, layers, back };
};
