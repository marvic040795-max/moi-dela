/* «Цели» — личные цели трёх видов: steps «сделаю все шаги», num «дойду до числа», habit «занимаюсь регулярно» (часов в неделю).
   Грузится лениво (loadGoals в index.html). Миграций нет: две строки user_settings + кэш в localStorage.
     goals:list {items, at, del}  — цели; у цели: s — сфера, f — 1 в фокусе / 0 потом, tp — темы журнала (кроме метки), up — когда менялась; у шага at — когда сделан.
     goals:meta {sp, foc, pic, rate, wk, t} — сферы, целей в фокусе, начало картины {tr, s, ms}, оценки сфер по месяцам, недели картины, время правки полей.
   Два устройства: перед каждой записью читаем облако и сливаем по одной цели / по одному полю (mergeI, mergeM), удалённые помнит del.
   Картина: 13 недель, полоса недели делится на столько кусочков, сколько целей было в фокусе. Сдвинул цель (шаг, замер, время от 15 мин) — её кусочек закрашен.
     Всё сверх первого движения (ещё шаг, ещё час) закрашивает старые пропуски (painted). Мазки не хранятся, а считаются из шагов, замеров и журнала; прошедшие недели — в meta.wk.
   Время: запись журнала относится к цели, если в её темах (time_log.cat) есть метка «🎯 Название» (g.tg, не меняется при переименовании) или одна из тем g.tp.
   Шаг можно отправить в задачи: s.tid — id задачи; выполнение синхронно в обе стороны (правда — у задачи).
   Стили — только с приставкой go- (gl- занято вкладкой «Цели» в аналитике weekplan.js). */
window.GOALS_INIT = function (X) {
  const { S, esc, $, render, toast, mtopHTML, uid, todayISO, addDays, parseISO, pad2, acts } = X;
  const XI = { chevl: '<path d="M15 6l-6 6 6 6"/>', minus: '<path d="M5 12h14"/>', sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>' };
  const ic = (n, z) => XI[n] ? '<svg class="ic" width="' + (z || 16) + '" height="' + (z || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + XI[n] + "</svg>" : X.ic(n, z);
  const sbg = () => X.sb(), viewg = () => X.view(), mob = () => X.isMobile();
  const KEY = "mytasks_goals", DK = "goals:list", MK = "goals:meta", NW = 13;
  const G = { items: [], at: 0, uid: null, loaded: false, busy: false, fail: false, sel: null, dlg: null, es: null, showDone: false, showLater: false, edst: null, flt: null, tab: "g", rp: "w", rw: null, rm: null, ry: null, big: false, last: 0, del: {} };
  const jg = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const js = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const KINDS = {
    steps: { n: "Сделаю все шаги", d: "обследование, документы, ремонт" },
    num: { n: "Дойду до числа", d: "вес, накопления, результат теста" },
    habit: { n: "Буду заниматься регулярно", d: "столько-то часов в неделю: язык, спорт, чтение" }
  };
  const MN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"], MS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const nf = v => { const p = String(Math.round(v * 100) / 100).split("."); if (p[0].replace("-", "").length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, "\u00a0"); return p.join(","); };
  const pn = s => { const v = parseFloat(String(s == null ? "" : s).replace(/\s/g, "").replace(",", ".")); return isFinite(v) ? v : null; };
  const pl = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
  const nowMs = () => Date.now();
  const clean = t => String(t || "").replace(/\s+/g, " ").trim();
  const find = id => G.items.find(x => x.id === id);
  const mkTag = t => ("🎯 " + String(t || "").replace(/,/g, " ").replace(/\s+/g, " ").trim().slice(0, 40)).trim();   // та же формула, что в функции device (jrc)
  const tagOf = g => g.tg || (g.tg = mkTag(g.t));
  const dstr = d => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  const monOf = iso => addDays(iso, -((parseISO(iso).getDay() + 6) % 7));
  const dShort = iso => { const d = parseISO(iso); return d.getDate() + " " + MS[d.getMonth()]; };
  const dLong = iso => { const d = parseISO(iso); return d.getDate() + " " + MN[d.getMonth()] + (Math.abs(d - Date.now()) > 300 * 864e5 ? " " + d.getFullYear() : ""); };
  const hm = m => { const h = Math.floor(m / 60), r = m % 60; return h ? h + " ч" + (r ? " " + r + " мин" : "") : r + " мин"; };

  /* ---------- сферы ---------- */
  const SI = {
    heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>', work: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h16"/>', coin: '<circle cx="12" cy="12" r="8"/><path d="M9 8.500h6M9 11h6M12 11v5.500"/>',
    fam: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="10" r="2"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5M16 14.500c3 0 5 1.800 5 4"/>', talk: '<path d="M5 6h14v9h-8l-4 4v-4H5z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1 1M17 17l1 1M18 6l-1 1M7 17l-1 1"/>',
    home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>', book: '<path d="M12 7c-2-1.500-5-2-8-2v13c3 0 6 .5 8 2 2-1.500 5-2 8-2V5c-3 0-6 .5-8 2zM12 7v13"/>', star: '<path d="M12 4l2.400 5 5.600.7-4 3.800 1 5.500-5-2.700-5 2.700 1-5.500-4-3.800 5.600-.7z"/>',
    run: '<path d="M4 17l5-5 4 3 7-8M15 7h5v5"/>', art: '<path d="M5 19l3-1L19 7l-2-2L6 16zM14 8l2 2"/>', car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="7.500" cy="16.500" r="1.500"/><circle cx="16.500" cy="16.500" r="1.500"/>', music: '<circle cx="7" cy="17" r="2.500"/><circle cx="17" cy="15" r="2.500"/><path d="M9.500 17V6l10-2v11"/>', flag: '<path d="M6 21V4M6 5h11l-3 4 3 4H6"/>'
  };
  const SC = ["#1a9a72", "#2f7fd1", "#b8791a", "#cf4a78", "#d9602f", "#7a70d8", "#5c9420", "#d14545", "#0e8f9e", "#a3559f"], SIK = ["heart", "work", "coin", "fam", "talk", "sun", "home", "book", "star", "run", "art", "car", "music"];
  const si = (n, s) => '<svg width="' + (s || 17) + '" height="' + (s || 17) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (SI[n] || SI.star) + "</svg>";
  const SP0 = [["health", "Здоровье", 0, "heart"], ["work", "Работа", 1, "work"], ["money", "Деньги", 2, "coin"], ["family", "Семья", 3, "fam"], ["friends", "Друзья", 4, "talk"], ["rest", "Отдых", 5, "sun"], ["home", "Дом", 6, "home"], ["growth", "Развитие", 7, "book"]].map(x => ({ id: x[0], n: x[1], c: SC[x[2]], i: x[3] }));
  const NOS = { id: "", n: "Без сферы", c: "#7d8294", i: "star" }, sph = id => (M && M.sp.find(s => s.id === id)) || NOS;
  function guessS(t) {   // сфера по словам цели; только если такая сфера есть
    const R = [["health", /вес|врач|обслед|здоров|бег|пробеж|марафон|спорт|трениров|качал|плаван|(^|\s)зал(\s|$|а|е)|(^|\s)сон(\s|$)|курить|зуб|давлен/], ["money", /накоп|подушк|₸|тенге|доллар|кредит|долг|вклад|инвест|ипотек|бюджет/], ["growth", /англ|язык|курс|книг|чита|экзамен|учить|обуч|диплом|сертификат/], ["home", /ремонт|гараж|квартир|дом(\s|$|а|у)|дач|кухн|мебел|документ/], ["family", /семь|жен[аыу]|муж|дет[ьия]|сын|доч|родител|мам|пап[аыу]/], ["work", /работ|проект|зарплат|повышен|должност|карьер/], ["friends", /друз|друг[уао]?(\s|$)|встреч/], ["rest", /поездк|путешеств|отпуск|отдых|гитар|хобби|рыбалк|поход/]], q = String(t || "").toLowerCase();
    const r = R.find(x => x[1].test(q) && M.sp.some(s => s.id === x[0])); return r ? r[0] : "";
  }

  /* ---------- хранение ---------- */
  let M = null, snap = {};   // snap — какими цели были при последней записи: так видно, что изменилось
  const day0 = iso => parseISO(iso).getTime(), curMon = () => monOf(todayISO());
  const meta0 = () => ({ sp: SP0.map(s => Object.assign({}, s)), foc: 5, pic: { tr: 1, s: curMon(), ms: day0(curMon()) }, rate: {}, wk: {}, t: {} });
  const okM = m => m && Array.isArray(m.sp) && m.pic && m.pic.s ? Object.assign({ foc: 5, rate: {}, wk: {}, t: {} }, m) : null;
  const strip = g => JSON.stringify(g, (k, v) => k === "up" ? undefined : v), reSnap = () => { snap = {}; G.items.forEach(g => { snap[g.id] = strip(g); }); };
  function boot() {
    if (!S.user || G.uid === S.user.id) return;
    G.uid = S.user.id; const c = jg(KEY, null), own = c && c.u === G.uid, m = jg(KEY + "_m", null); G.items = own ? c.items || [] : []; G.at = own ? c.at || 0 : 0; G.del = own ? c.del || {} : {};
    M = (m && m.u === G.uid && okM(m.m)) || meta0(); G.items.forEach(tagOf); fixup(); reSnap(); G.loaded = false; G.last = 0;
  }
  function fixup() {   // цели, заведённые до сфер: сфера по словам, первые — в фокус
    let n = G.items.filter(g => !g.done && g.f).length; G.items.forEach(g => { if (g.s === undefined) g.s = guessS(g.t); if (g.f === undefined) { g.f = !g.done && n < M.foc ? 1 : 0; n += g.f; } });
  }
  const saveLocal = () => { if (G.uid) { js(KEY, { u: G.uid, items: G.items, at: G.at, del: G.del }); js(KEY + "_m", { u: G.uid, m: M }); } };
  function mergeI(a, b) {   // a, b: {items, at, del} → слитый список; новее та цель, у которой больше up
    const del = Object.assign({}, a.del || {}), A = new Map(a.items.map(g => [g.id, g])), B = new Map(b.items.map(g => [g.id, g])), nb = (b.at || 0) > (a.at || 0), N = nb ? b : a, O = nb ? a : b;
    Object.keys(b.del || {}).forEach(k => { del[k] = Math.max(del[k] || 0, b.del[k]); });
    const best = id => { const x = A.get(id), y = B.get(id); if (!x || !y) return x || y; const p = x.up || 0, q = y.up || 0; return p === q ? (nb ? y : x) : p > q ? x : y; }, live = g => !(del[g.id] && del[g.id] >= (g.up || 0));
    const ex = O.items.filter(g => !(N === a ? A : B).has(g.id)).map(g => g.id); return { items: ex.concat(N.items.map(g => g.id)).map(best).filter(live), del, at: Math.max(a.at || 0, b.at || 0) };
  }
  function mergeM(a, b) {
    const r = { t: {} }; ["sp", "foc", "pic", "rate"].forEach(k => { const p = a.t[k] || 0, q = b.t[k] || 0, w = q > p ? b : a; r[k] = w[k]; r.t[k] = Math.max(p, q); });
    if (!a.t.pic && !b.t.pic && b.pic.ms < a.pic.ms) r.pic = b.pic;   // проба: началась там, где раздел открыли раньше
    r.wk = {}; [a.wk, b.wk].forEach(w => Object.keys(w || {}).forEach(k => { const x = w[k]; if (x.s === r.pic.ms && (!r.wk[k] || x.at > r.wk[k].at)) r.wk[k] = x; })); return r;
  }
  const canon = v => Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => { o[k] = canon(v[k]); return o; }, {}) : v, same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));   // jsonb меняет порядок ключей
  async function sync() {   // облако ↔ устройство: прочитал, слил, записал только отличия
    const c = sbg(); if (!c || !S.user) return; if (G.busy) { G.again = true; return; } G.busy = true; let ch = false; const uid0 = G.uid;
    try {
      const r = await c.from("user_settings").select("key,data").eq("user_id", S.user.id).in("key", [DK, MK]); if (r.error) throw r.error; if (G.uid !== uid0) { G.busy = false; return; }
      const row = k => ((r.data || []).find(x => x.key === k) || {}).data, d = row(DK), m = okM(row(MK)), was = JSON.stringify([G.items, M]);
      if (d && Array.isArray(d.items)) { const q = mergeI(G, d); G.items = q.items; G.del = q.del; G.at = q.at; G.items.forEach(tagOf); }
      if (m) M = mergeM(M, m);
      fixup(); reSnap(); G.loaded = true; mig(); weeksUp(); ch = was !== JSON.stringify([G.items, M]); saveLocal();
      const I = { items: G.items, at: G.at, del: G.del }, up = [];
      if ((G.items.length || d) && !(d && same(d.items, I.items) && same(d.del || {}, I.del))) up.push([DK, I]); if ((G.items.length || m) && !(m && same(m, M))) up.push([MK, M]);
      if (up.length) { const w = await c.from("user_settings").upsert(up.map(x => ({ user_id: S.user.id, key: x[0], data: x[1], updated_at: new Date().toISOString() })), { onConflict: "user_id,key" }); if (w.error) throw w.error; }
      js(KEY + "_p", 0); if (G.fail) ch = true; G.fail = false;
    } catch (e) { if (!G.fail) ch = true; G.fail = true; }
    G.last = nowMs(); G.busy = false; if (G.again) { G.again = false; setTimeout(sync, 300); }
    if (ch && viewg() === "goals" && !/^(go-es|go-ns)$/.test((document.activeElement || {}).id || "")) draw();
  }
  let pt = 0;
  const later = () => { saveLocal(); js(KEY + "_p", 1); clearTimeout(pt); pt = setTimeout(sync, 700); };
  function put() {
    const n = nowMs(), ids = {}; G.items.forEach(g => { ids[g.id] = 1; const j = strip(g); if (snap[g.id] !== j) { g.up = n; snap[g.id] = j; delete G.del[g.id]; } });
    Object.keys(snap).forEach(id => { if (!ids[id]) { G.del[id] = n; delete snap[id]; } }); G.at = n; later();
  }
  const putM = k => { M.t[k] = nowMs(); later(); };
  function mig() {   // старый список «Глобальные цели» из Журнала → сюда, один раз; прежние записи остаются в поле moved
    const o = X.jrGoals ? X.jrGoals() : []; if (!o.length) return; let n = 0;
    o.forEach(x => { const id = "jr-" + x.id, t = clean(x.name); if (!t || G.del[id] || find(id)) return; const e = G.items.find(g => g.t.toLowerCase() === t.toLowerCase()), tp = (x.tags || []).map(clean).filter(Boolean); if (e) { e.tp = [...new Set((e.tp || []).concat(tp))]; return; }
      const g = mk(t, x.hpw > 0 ? "habit" : "steps"); g.id = id; g.h = x.hpw || 0; g.tp = tp; g.s = guessS(t); g.f = G.items.filter(q => !q.done && q.f).length < M.foc ? 1 : 0; G.items.push(g); n++; });
    X.jrGoalsMoved(o); put(); if (n) toast("Из Журнала перенесено целей: " + n);
  }

  /* ---------- расчёты ---------- */
  let TI = null;   // записи журнала по меткам целей: один проход на отрисовку
  function tIndex() {
    const o = {}, tps = [...new Set([].concat(...G.items.map(g => g.tp || [])).map(x => x.toLowerCase()))]; for (const id in S.time_log) { const l = S.time_log[id]; if (!l || !l.cat || !l.start_at || !l.end_at) continue; const cs = String(l.cat).toLowerCase(); if (cs.indexOf("🎯") < 0 && !tps.some(x => cs.indexOf(x) >= 0)) continue;
      const a = new Date(l.start_at), m = Math.round((new Date(l.end_at) - a) / 60000); if (!(m > 0)) continue;
      String(l.cat).split(",").forEach(x => { const k = x.trim().toLowerCase(); if (k) (o[k] = o[k] || []).push({ id, a, m, t: l.title || "" }); }); }
    Object.keys(o).forEach(k => o[k].sort((x, y) => y.a - x.a)); return o;
  }
  function spent(g) {
    const T = TI || (TI = tIndex()); let rows = T[tagOf(g).toLowerCase()] || []; if ((g.tp || []).length) { const seen = {}; rows = [].concat(rows, ...g.tp.map(x => T[x.toLowerCase()] || [])).filter(r => !seen[r.id] && (seen[r.id] = 1)).sort((x, y) => y.a - x.a); } const mon = monOf(todayISO()); let all = 0, wk = 0;
    rows.forEach(r => { all += r.m; if (dstr(r.a) >= mon) wk += r.m; }); return { all, wk, rows };
  }
  function weeks(g, n) {   // минуты по неделям, последняя — текущая; own — цель тогда уже была (или уже были записи)
    const rows = spent(g).rows, mon = monOf(todayISO()), first = rows.length ? dstr(rows[rows.length - 1].a) : null, c = (g.c || todayISO()).slice(0, 10), from = monOf(first && first < c ? first : c), o = [];
    for (let i = n - 1; i >= 0; i--) { const a = addDays(mon, -7 * i), b = addDays(a, 7); o.push({ a, m: rows.reduce((q, r) => { const d = dstr(r.a); return d >= a && d < b ? q + r.m : q; }, 0), own: a >= from, now: i === 0 }); }
    return o;
  }
  const meas = g => (g.n && g.n.m || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const cur = g => { const m = meas(g); return m.length ? m[m.length - 1].v : null; };
  const nextStep = g => (g.st || []).find(s => !s.done);
  function prog(g) {   // доля пути 0..1; null — считать пока нечем
    if (g.k === "steps") { const s = g.st || []; return s.length ? s.filter(x => x.done).length / s.length : null; }
    if (g.k === "num") { const n = g.n || {}, c = cur(g); if (n.s == null || n.g == null || c == null) return null; const sp = n.g - n.s; return sp === 0 ? (c === n.g ? 1 : 0) : Math.max(0, Math.min(1, (c - n.s) / sp)); }
    return g.h ? Math.min(1, spent(g).wk / 60 / g.h) : null;
  }
  const daysLeft = g => g.due ? Math.round((parseISO(g.due) - parseISO(todayISO())) / 864e5) : null;
  function late(g, p) {   // сделано заметно меньше, чем прошло времени; null — судить рано
    if (!g.due || p == null || g.k === "habit") return null; const a = parseISO((g.c || todayISO()).slice(0, 10)), b = parseISO(g.due), t = parseISO(todayISO()), tot = b - a; if (tot <= 0) return null;
    const el = Math.max(0, Math.min(1, (t - a) / tot)); return el < 0.08 ? null : p + 0.2 < el;
  }
  function syncTasks() {   // шаг, отправленный в задачи: галочка общая
    let ch = false; G.items.forEach(g => (g.st || []).forEach(s => { const t = s.tid && S.tasks[s.tid]; if (t && !!t.done !== !!s.done) { s.done = t.done ? 1 : 0; s.at = t.done ? Date.parse(t.done_at) || nowMs() : 0; ch = true; } })); if (ch) put();
  }
  /* вид цели по тексту: подсказка в окне новой цели, вручную всегда главнее */
  function guess(t) {
    let m = /(\d+(?:[.,]\d+)?)\s*(?:часов|часа|час|ч)\.?\s*(?:в|\/)\s*нед/i.exec(t); if (m) return { k: "habit", h: pn(m[1]) };
    if (/регулярно|кажд(ый|ую|ое)|ежедневн|раза? в недел|заниматься|тренир/i.test(t)) return { k: "habit" };
    m = /(?:^|\s)(?:до|накопить|собрать|отложить)\s+(\d[\d\s]*(?:[.,]\d+)?)\s*([^\s\d,.]{1,8})?/i.exec(t);
    if (m && !/^(янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек|год|г$|числ)/i.test(m[2] || "") && !(!m[2] && pn(m[1]) > 1999 && pn(m[1]) < 2100)) return { k: "num", g: pn(m[1]), u: m[2] || "" };
    return { k: "steps" };
  }
  const mk = (t, k) => ({ id: uid(), t, tg: mkTag(t), k: k || "steps", due: "", why: "", c: todayISO(), done: 0, st: [], n: { u: "", s: null, g: null, m: [] }, h: 0, s: "", f: 0 });

  /* ---------- картина ---------- */
  const SEA = [["Зима", "winter"], ["Весна", "spring"], ["Лето", "summer"], ["Осень", "autumn"]], sid = g => g.id.slice(0, 9);
  function events(g) {   // всё, чем цель сдвинулась: шаг, замер, запись времени
    const o = []; (g.st || []).forEach(s => { if (s.done && s.at) o.push({ ms: s.at, k: "s", t: s.t }); }); (g.n && g.n.m || []).forEach(m => { if (!m.z) o.push({ ms: m.at && dstr(new Date(m.at)) === m.d ? m.at : day0(m.d) + 12 * 36e5, k: "m", t: nf(m.v) + (g.n.u ? " " + g.n.u : "") }); });
    spent(g).rows.forEach(r => o.push({ ms: +r.a, k: "t", m: r.m, t: r.t || g.t })); return o;
  }
  const units = ev => { let n = 0, m = 0; ev.forEach(e => { if (e.k === "t") m += e.m; else n++; }); n += Math.floor(m / 60); return n || (m >= 15 ? 1 : 0); };
  const inWeek = (ev, mon) => { const B = M.pic.s, a = mon === B ? M.pic.ms : Math.max(M.pic.ms, day0(mon)), b = day0(addDays(mon, 7)); return ev.filter(e => e.ms >= a && e.ms < b); };
  function weeksUp() {   // недели картины: кто был в фокусе и насколько сдвинулся; последние две пересчитываем (записи задним числом)
    const B = M.pic.s, cm = curMon() < B ? B : curMon(), re = addDays(cm, -14), EV = G.items.map(g => [g, sid(g), events(g)]), have = {}; let ch = false; EV.forEach(x => { have[x[1]] = 1; });
    for (let w = B; w <= cm; w = addDays(w, 7)) {
      const o = M.wk[w] && M.wk[w].s === M.pic.ms ? M.wk[w] : null; if (o && w < re) continue; const u = {}; if (o) Object.keys(o.u).forEach(k => { if (!have[k]) u[k] = o.u[k]; });
      EV.forEach(x => { const n = units(inWeek(x[2], w)); if (n) u[x[1]] = n; }); let g = o ? o.g.slice() : [];
      if (w === cm || !o) { const f = EV.filter(x => x[0].f && !x[0].done).map(x => x[1]); g = g.filter(k => f.indexOf(k) >= 0 || u[k]); f.forEach(k => { if (g.indexOf(k) < 0) g.push(k); }); }
      if (!o || !same(o.g, g) || !same(o.u, u)) { M.wk[w] = { s: M.pic.ms, g, u, at: nowMs() }; ch = true; }
    }
    if (ch && G.loaded) later(); else if (ch) saveLocal();
  }
  const weekNo = mon => Math.round((day0(mon) - day0(M.pic.s)) / 6048e5), curW = () => Math.max(0, weekNo(curMon()));
  function picture(p) {   // {w: [{mon, g, on}], sea, name, y}: какие кусочки закрашены
    const W = [], gaps = [], nf0 = Math.max(1, G.items.filter(g => g.f && !g.done).length || M.foc); let all = 0, on = 0;
    for (let i = 0; i < NW; i++) { const mon = addDays(M.pic.s, 7 * (p * NW + i)), r = M.wk[mon], u = r && r.u || {}, g = r && r.g.length ? r.g : new Array(nf0).fill(""), w = { mon, g, own: g.map(k => k && u[k] ? 1 : 0), n: g.map(k => u[k] || 0) }; W.push(w); if (!r) continue;
      let x = Object.keys(u).reduce((q, k) => q + (g.indexOf(k) >= 0 ? u[k] - 1 : u[k]), 0); while (x-- > 0 && gaps.length) { const z = gaps.shift(); W[z[0]].own[z[1]] = 2; } w.own.forEach((v, j) => { if (!v) gaps.push([i, j]); }); }
    W.forEach(w => { all += w.g.length; on += w.own.filter(Boolean).length; }); const mid = parseISO(addDays(M.pic.s, 7 * (p * NW + 6) + 3)), s = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][mid.getMonth()];
    return { p, W, all, on, sea: s, name: SEA[s][0], y: mid.getFullYear() };
  }
  const hs = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  const ns = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const p = hs(a, b), q = hs(a + 1, b), r = hs(a, b + 1), s = hs(a + 1, b + 1); return p + (q - p) * u + (r - p) * v + (p - q - r + s) * u * v; };
  const PW = 480, PH = 210, MAPS = {}; let WX = null, WY = null, WR = null;
  function cellMap(cnt) {   // карта кусочков: у каждого пикселя свой кусочек с рваным, «мазковым» краем
    const key = cnt.join(","); if (MAPS[key]) return MAPS[key]; const n = PW * PH;
    if (!WX) { WX = new Float32Array(n); WY = new Float32Array(n); WR = new Float32Array(n); for (let y = 0, i = 0; y < PH; y++) for (let x = 0; x < PW; x++, i++) { WX[i] = x + (ns(x / 13, y / 13) - .5) * 26 + (ns(x / 3 + 9, y / 9) - .5) * 7; WY[i] = y + (ns(x / 13 + 40, y / 13) - .5) * 26 + (ns(x / 9, y / 3 + 7) - .5) * 7; WR[i] = ns(x / 5, y / 22) * 14; } }
    const off = [], cx = [], cy = [], bw = PW / NW; let c = 0; cnt.forEach((N, w) => { off.push(c); for (let k = 0; k < N; k++) { const pos = (k * (N % 2 ? 2 : 1) + w) % N; cx.push((w + .5) * bw + (N > 1 ? (pos % 2 ? 6 : -6) * (w % 2 ? 1 : -1) : 0)); cy.push(PH * (.13 + .74 * (pos + .5) / N) + (w % 2 ? -5 : 5)); c++; } }); off.push(c);
    const ce = new Uint8Array(n), di = new Float32Array(n), mx = new Float32Array(c);
    for (let i = 0; i < n; i++) { const X0 = WX[i], Y0 = WY[i], q = Math.max(0, Math.min(NW - 1, Math.floor(X0 / bw))), a = off[Math.max(0, q - 1)], z = off[Math.min(NW, q + 2)]; let b = 1e9, bi = 0; for (let k = a; k < z; k++) { const dx = (X0 - cx[k]) * 1.8, dy = Y0 - cy[k], d = dx * dx + dy * dy; if (d < b) { b = d; bi = k; } } const d = Math.sqrt(b) + WR[i]; ce[i] = bi; di[i] = d; if (d > mx[bi]) mx[bi] = d; }
    const ks = Object.keys(MAPS); if (ks.length > 8) delete MAPS[ks[0]]; return (MAPS[key] = { ce, di, mx, off, cx, cy, c });
  }
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  let mkC = null, mkX, mkD, blC, blX; const IM = {};
  const img = s => IM[s] || (IM[s] = new Promise(r => { const m = new Image(); m.onload = () => { IM[s].v = m; r(m); }; m.onerror = () => { delete IM[s]; r(null); }; m.src = "goals-img/c" + s + ".webp"; }));
  function mask(map, on, an) {   // непрозрачность: закрашенные кусочки, новые растут от середины
    if (!mkC) { mkC = cv(PW, PH); mkX = mkC.getContext("2d"); mkD = mkX.createImageData(PW, PH); blC = cv(PW, PH); blX = blC.getContext("2d"); }
    const t = performance.now(), g = new Float32Array(map.c); let live = false; for (let i = 0; i < map.c; i++) { if (!on[i]) g[i] = -99; else if (an && an[i] !== undefined) { const q = (t - an[i]) / 1100; if (q >= 1) g[i] = 9999; else { live = true; g[i] = q < 0 ? -99 : (1 - Math.pow(1 - q, 2.2)) * (map.mx[i] + 8); } } else g[i] = 9999; }
    const d = mkD.data, ce = map.ce, di = map.di; for (let i = 0, j = 3; i < ce.length; i++, j += 4) { const a = (g[ce[i]] - di[i]) / 7; d[j] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255; } mkX.putImageData(mkD, 0, 0);
    blX.globalCompositeOperation = "source-over"; blX.clearRect(0, 0, PW, PH); blX.globalCompositeOperation = "lighter"; blX.globalAlpha = 1 / 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) blX.drawImage(mkC, a * 1.2 - 3, b * 1.2 - 3, PW + 6, PH + 6); blX.globalAlpha = 1; return live;
  }
  function comp(c, m, sx, sy, sw, sh) { const x = c.getContext("2d"), w = c.width, h = c.height; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); x.imageSmoothingQuality = "high"; x.drawImage(blC, sx * PW, sy * PH, sw * PW, sh * PH, 0, 0, w, h); x.globalCompositeOperation = "source-in"; x.drawImage(m, sx * m.width, sy * m.height, sw * m.width, sh * m.height, 0, 0, w, h); }
  const flat = P => { const o = []; P.W.forEach(w => w.own.forEach(v => o.push(v ? 1 : 0))); return o; }, mapOf = P => cellMap(P.W.map(w => w.g.length));
  const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches || document.hidden;
  let H = null, seen = null, anim = {}, raf = 0;   // H — постоянный узел картины: переживает перерисовку раздела, поэтому не мигает
  function hero() {
    if (!H) { H = document.createElement("div"); H.className = "go-hero"; H.innerHTML = '<div class="go-stg" data-a="goBig" title="Показать картину целиком"><div class="go-inn"><img alt=""><canvas width="' + (mob() ? 1280 : 1920) + '" height="' + (mob() ? 560 : 840) + '" role="img"></canvas></div><div class="go-now"><b></b></div><div class="go-dw"></div></div>'; }
    const P = picture(Math.floor(curW() / NW)), w = curW() % NW, q = s => H.querySelector(s), im = q("img"), u = "goals-img/i" + P.sea + ".webp"; H.classList.toggle("big", G.big); if (im.getAttribute("src") !== u) im.src = u;
    q("canvas").setAttribute("aria-label", P.name + " " + P.y + ": закрашено " + Math.round(P.on / P.all * 100) + "%"); q(".go-now").style.left = w / NW * 100 + "%"; q(".go-now").classList.toggle("l", w > 8); q(".go-now b").textContent = w + 1 + "-я неделя из " + NW;
    const nm = {}; G.items.forEach(g => { nm[sid(g)] = g; });
    q(".go-dw").innerHTML = P.W.map((x, i) => '<div class="' + (i === w ? "n" : "") + (x.g.length > 5 ? " m" : "") + '" title="' + dShort(x.mon) + " – " + dShort(addDays(x.mon, 6)) + (i <= w ? ": " + x.own.filter(Boolean).length + " из " + x.g.length + esc(x.g.map((k, j) => nm[k] ? "\n" + (x.own[j] ? "✓ " : "· ") + nm[k].t : "").join("")) : "") + '">' + x.g.map((k, j) => '<i' + (x.own[j] ? ' class="on" style="--c:' + (nm[k] ? sph(nm[k].s).c : NOS.c) + '"' : "") + "></i>").join("") + "</div>").join("");
    const on = flat(P), key = P.p + "|" + M.pic.ms + "|" + P.W.map(x => x.g.length).join(","), map = mapOf(P), nw = [];
    if (seen && seen.key === key) on.forEach((v, i) => { if (v && !seen.on[i]) nw.push(i); }); else anim = {}; seen = { key, on };
    const fly = G.src; G.src = null; if (nw.length && !calm()) { const T = performance.now(); nw.forEach((i, j) => { anim[i] = T + (fly ? 560 : 0) + j * 160; }); if (fly) setTimeout(() => flight(fly, map, nw[0]), 0); }
    paint(P, map, on); return { P, nw };
  }
  async function paint(P, map, on) {
    const pr = img(P.sea), m = pr.v || await pr; if (!m || !H) return; cancelAnimationFrame(raf); const c = H.querySelector("canvas"), go = () => { const l = mask(map, on, anim); comp(c, m, 0, 0, 1, 1); if (l) raf = requestAnimationFrame(go); }; go();
  }
  function flight(f, map, i) {   // капля краски летит от отметки к своему кусочку
    const s = H.querySelector(".go-inn").getBoundingClientRect(); if (!s.width || H.getBoundingClientRect().bottom < 70 || !Element.prototype.animate) return; const e = document.createElement("div"), x = s.left + map.cx[i] / PW * s.width, y = s.top + map.cy[i] / PH * s.height; e.className = "go-fly"; e.style.background = f.c; document.body.appendChild(e);
    const p = (a, b, t, o) => ({ left: a + "px", top: b + "px", transform: t, offset: o }); e.animate([p(f.x, f.y, "scale(1) rotate(-45deg)", 0), p((f.x + x) / 2, Math.min(f.y, y) - 40, "scale(1.3) rotate(60deg)", .55), p(x, y, "scale(.5) rotate(135deg)", 1)], { duration: 620, easing: "cubic-bezier(.4,0,.6,1)" }).onfinish = () => e.remove(); setTimeout(() => e.remove(), 900);
  }
  const from = (a, g) => { const r = a && a.getBoundingClientRect ? a.getBoundingClientRect() : null; G.src = r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, c: sph(g.s).c } : null; };
  function mount() {   // после каждой отрисовки: вернуть картину на место, дорисовать тропу и миниатюры
    if (viewg() !== "goals" || !M) return; const h = $("go-hero"); let r = null;
    if (h) { r = hero(); if (H.parentNode !== h) { h.appendChild(H); const s = H.querySelector(".go-stg"); if (mob()) H.scrollLeft = ((curW() % NW) + .5) / NW * s.offsetWidth - H.clientWidth / 2; } const c = $("go-cap"); if (c) c.innerHTML = capHTML(r.P); }
    trails(); if (G.tab === "r") thumbs();
    if (r && r.nw.length) { if (r.P.on === r.P.all) toast("Картина закончена! Она останется в «Итоги → Год»"); else if (H.getBoundingClientRect().bottom < 70) toast("Новый мазок на картине", { buttons: [["Посмотреть", () => { const l = $("list"); if (l) l.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }); }]] }); }
  }
  const capHTML = P => "<b>" + P.name + " " + P.y + "</b><span>" + (P.on ? "закрашено " + Math.round(P.on / P.all * 100) + "%. " : "") + (M.pic.tr ? "Это проба: заведи цели, понажимай. Когда будешь готов, начнём с чистого листа" : P.on ? "Сдвинул цель на неделе, и её кусочек в цвете" : "Пока карандаш. Сдвинь любую цель, и появится первый цвет") + "</span>" + (M.pic.tr ? btn("goPic", "Начать картину", "", "p s") : M.pic.ms < day0(M.pic.s) && todayISO() < M.pic.s ? "<span>Первая неделя — с " + dLong(M.pic.s) + "</span>" : "");
  async function thumbs() {
    const cut = $("go-cut"), T = [...document.querySelectorAll("canvas[data-p]")];
    if (cut) { const P = picture(+cut.dataset.q), m = await img(P.sea); if (!m || !cut.isConnected) return; mask(mapOf(P), flat(P)); const w = +cut.dataset.w, sw = .42, sh = sw * (1920 / 840) * (9 / 16), sx = Math.max(0, Math.min(1 - sw, (w + .5) / NW - sw / 2)), sy = (1 - sh) * .45; comp(cut, m, sx, sy, sw, sh); const i = $("go-cui"); i.style.cssText = "width:" + 100 / sw + "%;height:" + 100 / sh + "%;left:" + -sx / sw * 100 + "%;top:" + -sy / sh * 100 + "%"; }
    for (const c of T) { const P = picture(+c.dataset.p); if (!P.on) continue; const m = await img(P.sea); if (!m) return; if (!c.isConnected) return; mask(mapOf(P), flat(P)); comp(c, m, 0, 0, 1, 1); }
  }

  /* ---------- отрисовка ---------- */
  const btn = (a, t, x, cls) => '<button type="button" class="go-b' + (cls ? " " + cls : "") + '" data-a="' + a + '"' + (x || "") + ">" + t + "</button>";
  const ib = (a, icon, title, x, cls) => '<button type="button" class="go-i' + (cls ? " " + cls : "") + '" data-a="' + a + '" title="' + title + '" aria-label="' + title + '"' + (x || "") + ">" + ic(icon, 17) + "</button>";
  const gid = g => ' data-id="' + g.id + '"';
  const ckb = (g, s) => '<button type="button" class="go-ck' + (s.done ? " on" : "") + '" data-a="goStep"' + gid(g) + ' data-s="' + s.id + '" role="checkbox" aria-checked="' + !!s.done + '" aria-label="' + esc(s.t) + '">' + (s.done ? ic("check", 13) : "") + "</button>";
  function spark(g, big) {   // путь к числу: линия замеров, пунктир — сколько осталось пройти, зелёная черта — цель
    const n = g.n || {}, m = meas(g); if (!m.length || n.g == null) return "";
    const day = d => parseISO(d).getTime() / 864e5, t0 = Math.min(day(m[0].d), day((g.c || m[0].d).slice(0, 10))), tl = Math.max(day(m[m.length - 1].d), t0 + 1), t1 = g.due && day(g.due) > tl ? day(g.due) : tl + (tl - t0) * 0.6;
    const vs = m.map(x => x.v).concat([n.g], n.s == null ? [] : [n.s]), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), pad = (hi - lo || 1) * 0.12, X0 = d => (d - t0) / (t1 - t0) * 300, Y = v => 100 - (v - lo + pad) / (hi - lo + 2 * pad) * 100;
    const P = m.map(x => X0(day(x.d)).toFixed(1) + " " + Y(x.v).toFixed(1)), L = m[m.length - 1], lx = X0(day(L.d)), ly = Y(L.v), gy = Y(n.g);
    return '<div class="go-sp' + (big ? " big" : "") + '"><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M0 ' + gy + 'H300"/><path class="r" d="M' + lx + " " + ly + "L300 " + gy + '"/><path class="l" d="M' + P.join("L") + '"/></svg><i style="left:' + (lx / 3) + "%;top:" + ly + '%"></i>'
      + (big ? '<span class="tg" style="top:' + gy + '%">цель ' + esc(nf(n.g)) + "</span>" : "") + "</div>" + (big ? '<div class="go-ax"><span>' + dShort(dstr(new Date(Math.round(t0) * 864e5))) + "</span><span>" + (g.due ? dShort(g.due) : "") + "</span></div>" : "");
  }
  function bars(g, big) {   // 8 недель: зелёная — норма выполнена, синяя — текущая
    const w = weeks(g, 8), nr = (g.h || 0) * 60, mx = Math.max(nr * 1.15, 60, ...w.map(x => x.m));
    return '<div class="go-wk' + (big ? " big" : "") + '">' + (nr ? '<b style="bottom:' + (nr / mx * 100) + '%"></b>' : "") + w.map(x => '<div title="' + dShort(x.a) + " – " + dShort(addDays(x.a, 6)) + ": " + hm(x.m) + '"><i class="' + (nr && x.m >= nr ? "ok" : x.now ? "now" : "") + '" style="height:' + Math.max(x.own ? 4 : 0, x.m / mx * 100) + '%"></i></div>').join("") + "</div>" + (big ? '<div class="go-ax"><span>' + dShort(w[0].a) + "</span><span>эта неделя</span></div>" : "");
  }
  const chip = (g, s) => '<button type="button" class="go-ic" style="--c:' + s.c + '" data-a="goSph"' + gid(g) + ' title="' + esc(s.n) + '. Нажми, чтобы сменить сферу" aria-label="Сфера: ' + esc(s.n) + '">' + si(s.i) + "</button>";
  function subTxt(g) {   // вторая строка: что дальше
    if (g.done) return g.done > 1 ? "Достигнута " + dLong(dstr(new Date(g.done))) : "Достигнута"; let t;
    if (g.k === "steps") { const s = nextStep(g); t = s ? "Дальше: " + s.t : (g.st || []).length ? "Все шаги сделаны" : "Добавь первый шаг"; }
    else if (g.k === "num") { const n = g.n || {}, c = cur(g), u = n.u ? " " + n.u : ""; t = n.g == null ? "Укажи число" : c == null ? "Нужен первый замер" : prog(g) === 1 ? "Число достигнуто" : "Сейчас " + nf(c) + u + ", осталось " + nf(Math.abs(n.g - c)); }
    else { const l = (g.h || 0) * 60 - spent(g).wk; t = !g.h ? "Укажи часы в неделю" : l > 0 ? "На этой неделе ещё " + hm(Math.round(l)) : "Норма недели есть"; } return t;
  }
  function progHTML(g) {
    if (g.k === "steps") { const s = g.st || [], d = s.filter(x => x.done).length; return '<div class="go-pr" title="' + (s.length ? d + " из " + s.length + " " + pl(s.length, "шага", "шагов", "шагов") : "Шагов пока нет") + '">' + (s.length > 10 ? '<div class="go-ln" style="--p:' + d / s.length * 100 + '%"></div>' : s.map((x, i) => "<i" + (i < d ? ' class="on"' : "") + "></i>").join("")) + "</div>"; }
    if (g.k === "num") { const p = prog(g); return p == null ? '<div class="go-pr"></div>' : '<div class="go-pr" title="' + Math.round(p * 100) + '% пути"><div class="go-ln" style="--p:' + p * 100 + '%"></div></div>'; }
    const w = weeks(g, 8), nr = (g.h || 0) * 60; return '<div class="go-pr ba" title="Последние 8 недель, яркие — норма выполнена">' + w.map(x => '<i class="' + (nr && x.m >= nr ? "on" : x.m ? "h" : "") + '" style="height:' + Math.max(3, Math.min(24, nr ? x.m / nr * 20 : x.m / 60 * 5)) + 'px"></i>').join("") + "</div>";
  }
  function doBtn(g) {
    const b = (a, i, t) => '<button type="button" class="go-do" data-a="' + a + '"' + gid(g) + ' title="' + t + '" aria-label="' + t + '">' + i + "</button>"; if (g.done) return "<span></span>";
    if (g.k === "steps") { const s = nextStep(g); return s ? b("goNext", ic("check", 18), "Шаг сделан: " + esc(s.t)) : (g.st || []).length ? b("goDone", si("flag", 19), "Цель достигнута") : b("goAddStep", ic("plus", 18), "Добавить первый шаг"); }
    if (prog(g) === 1 && g.k === "num") return b("goDone", si("flag", 19), "Цель достигнута"); return g.k === "num" ? b("goMeas", ic("plus", 18), "Записать замер") : X.jx() ? b("goTime", ic("plus", 18), "Записать время") : "<span></span>";
  }
  function row(g) {
    const s = sph(g.s), op = G.sel === g.id, d = daysLeft(g), lt = !g.done && (d != null && d < 0 || late(g, prog(g)));
    return '<div class="go-g' + (op ? " op" : "") + (g.done ? " dn" : "") + '" id="go-' + g.id + '" style="--c:' + s.c + '"><div class="go-r" data-a="goOpen"' + gid(g) + ' role="button" tabindex="0" aria-expanded="' + op + '">' + chip(g, s) + '<div class="go-tx"><b>' + esc(g.t) + "</b><span>" + esc(subTxt(g)) + (g.due && !g.done ? ' · <em' + (lt ? ' class="lt" title="Срока прошло заметно больше, чем сделано"' : "") + ">" + (d < 0 ? "срок был " : "до ") + dShort(g.due) + "</em>" : "") + "</span></div>" + progHTML(g) + doBtn(g) + "</div>" + (op ? detHTML(g) : "") + "</div>";
  }
  function stepHTML(g, s, nx) {
    const t = s.tid && S.tasks[s.tid], ed = G.es === s.id;
    return '<div class="go-st' + (s.done ? " d" : "") + (nx ? " n" : "") + '">' + ckb(g, s) + (ed ? '<input class="go-in" id="go-es" value="' + esc(s.t) + '" data-s="' + s.id + '"' + gid(g) + ">" : '<div class="tx" data-a="goEs"' + gid(g) + ' data-s="' + s.id + '" title="Нажми, чтобы изменить">' + esc(s.t) + (t && !s.done ? "<small>в задачах: " + esc((S.lists[t.list_id] || {}).name || "без списка") + (t.due ? ", до " + dShort(t.due) : "") + "</small>" : "") + "</div>")
      + (ed ? "" : '<div class="ac">' + (!s.done && !nx ? ib("goUp", "up", "Сделать следующим", gid(g) + ' data-s="' + s.id + '"') : "") + (!s.done && !t ? ib("goTask", "list", "Добавить в задачи", gid(g) + ' data-s="' + s.id + '"') : "") + ib("goDelS", "x", "Удалить шаг", gid(g) + ' data-s="' + s.id + '"') + "</div>") + "</div>";
  }
  function detHTML(g) {   // раскрытая цель: тропа или график, шаги, время, действия
    const sp = spent(g); let b = "";
    if (g.k === "steps") { const s = g.st || [], nx = nextStep(g), tr = !mob() && s.length > 0 && s.length <= 8 && G.edst !== g.id; b = (tr ? '<div class="go-trl"' + gid(g) + "></div>" : s.length ? '<div class="go-sts">' + s.map(x => stepHTML(g, x, x === nx)).join("") + "</div>" : "") + '<div class="go-nsr"><input class="go-in go-ns" id="go-ns" placeholder="Новый шаг и Enter" autocomplete="off" enterkeyhint="done"' + gid(g) + ">" + (!mob() && s.length && s.length <= 8 ? btn("goEdS", tr ? "Изменить шаги" : "Показать тропу", gid(g), "tx") : "") + "</div>"; }
    else if (g.k === "num") { const m = meas(g).reverse(); b = spark(g, true) + (m.length ? '<div class="go-ms">' + m.slice(0, 10).map(x => "<span><b>" + esc(nf(x.v)) + "</b> " + dShort(x.d) + '<button type="button" data-a="goDelM"' + gid(g) + ' data-d="' + x.d + '" title="Удалить замер" aria-label="Удалить замер">' + ic("x", 12) + "</button></span>").join("") + "</div>" : '<p class="go-hint">Замеров пока нет. Внеси первый, и появится график.</p>'); }
    else b = bars(g, true);
    const rows = sp.rows.slice(0, 4).map(r => '<div class="go-tr"><span>' + dShort(dstr(r.a)) + "</span><span>" + esc(r.t || g.t) + "</span><b>" + hm(r.m) + "</b></div>").join("");
    return '<div class="go-det" id="go-det">' + (g.why ? '<p class="go-why">' + esc(g.why) + "</p>" : "") + b + (rows ? '<div class="go-tm"><h4>Время: ' + hm(sp.all) + "</h4>" + rows + "</div>" : "")
      + '<div class="go-act">' + (g.done ? btn("goDone", "Вернуть в работу", gid(g)) : (g.k !== "habit" && X.jx() ? btn("goTime", "+ Время", gid(g)) : "") + btn("goFoc", g.f ? "Отложить на потом" : "Взять в фокус", gid(g)) + btn("goDone", ic("check", 16) + "Достигнута", gid(g))) + btn("goEdit", ic("pen", 15) + "Изменить", gid(g)) + "</div></div>";
  }
  function trails() {   // тропа шагов до флажка: рисуется по ширине блока
    document.querySelectorAll(".go-trl").forEach(el => {
      const g = find(el.dataset.id); if (!g) return; const s = g.st, d = s.filter(x => x.done).length, n = s.length, z = parseFloat(getComputedStyle(el).fontSize) / 15 || 1, wd = el.clientWidth, stp = (wd - 150 * z) / Math.max(1, n - 1), bw = Math.min(118 * z, n > 1 ? stp - 8 : 160), ord = s.filter(x => x.done).concat(s.filter(x => !x.done));
      const xs = ord.map((_, i) => 62 * z + (n > 1 ? stp * i : 0)), ys = ord.map((_, i) => (86 - 52 * (i / Math.max(1, n - 1)) + (i % 2 ? 17 : -5)) * z), P = ord.map((_, i) => [xs[i], ys[i]]).concat([[wd - 24 * z, 24 * z]]);
      const pa = k => P.slice(0, k).reduce((q, p, i) => { if (!i) return "M" + p; const o = P[i - 1], m = (p[0] - o[0]) / 2; return q + "C" + (o[0] + m) + " " + o[1] + " " + (p[0] - m) + " " + p[1] + " " + p; }, "");
      el.innerHTML = '<svg><path d="' + pa(n + 1) + '" class="a"/>' + (d ? '<path d="' + pa(d >= n ? n + 1 : d) + '" class="b"/>' : "") + "</svg>" + ord.map((x, i) => '<button type="button" class="' + (i < d ? "d" : i === d ? "n" : "") + '" style="left:' + xs[i] + "px;top:" + (ys[i] - 15 * z) + "px;width:" + bw + "px;margin-left:" + -bw / 2 + 'px" data-a="goStep"' + gid(g) + ' data-s="' + x.id + '" title="' + (x.done ? "Снять отметку" : "Отметить сделанным") + ": " + esc(x.t) + '"><i>' + (i < d ? ic("check", 15) : "") + "</i><span>" + esc(x.t) + "</span></button>").join("") + '<em style="left:' + (wd - 36 * z) + "px;top:" + 2 * z + 'px">' + si("flag", 26 * z) + "</em>";
    });
  }
  function wheelHTML(rt) {   // колесо жизни: заливка — в скольких из последних 4 недель цели сферы двигались, линия — оценка
    const sp = M.sp, n = sp.length; if (!n) return ""; const cm = curMon() < M.pic.s ? M.pic.s : curMon(), of = {}, A = {}; G.items.forEach(g => { of[sid(g)] = g.s; });
    for (let i = 0; i < 4; i++) { const w = M.wk[addDays(cm, -7 * i)]; if (w && w.s === M.pic.ms) w.g.forEach(k => { const a = A[of[k]] || (A[of[k]] = [0, 0]); a[1]++; if (w.u[k]) a[0]++; }); }
    const R = 92, pt = (a, r) => (r * Math.sin(a)).toFixed(1) + " " + (-r * Math.cos(a)).toFixed(1), sec = (a, b, r) => n === 1 ? "M0 " + -r + "A" + r + " " + r + " 0 1 1 -0.1 " + -r + "Z" : "M0 0L" + pt(a, r) + "A" + r + " " + r + " 0 " + (b - a > Math.PI ? 1 : 0) + " 1 " + pt(b, r) + "Z";
    return '<svg class="go-wh" viewBox="-152 -122 304 244" role="group" aria-label="Колесо жизни">' + sp.map((s, i) => { const q = n > 1 ? .025 : 0, a = i / n * 2 * Math.PI + q, b = (i + 1) / n * 2 * Math.PI - q, m = (a + b) / 2, v = A[s.id], f = v ? v[0] / v[1] : 0, r = rt[s.id], y = R * (r || 0) / 10, sn = Math.sin(m), cnt = G.items.filter(g => g.s === s.id && !g.done).length, nm = s.n.length > 11 ? s.n.slice(0, 10) + "…" : s.n;
      return '<g data-a="goFlt" data-v="' + s.id + '" role="button" tabindex="0" class="' + (G.flt === s.id ? "sel" : G.flt !== null ? "dim" : "") + '"><title>' + esc(s.n) + ": " + (cnt ? cnt + " " + pl(cnt, "цель", "цели", "целей") + (v ? ", двигались " + v[0] + " из " + v[1] : "") : "целей нет") + (r ? "\nДоволен на " + r + " из 10" : "") + '</title><path d="' + sec(a, b, R) + '" fill="' + s.c + '" opacity=".16"/>' + (f ? '<path d="' + sec(a, b, R * (.12 + .88 * f)) + '" fill="' + s.c + '"/>' : "") + (r && n > 1 ? '<path d="M' + pt(a, y) + "A" + y + " " + y + " 0 0 1 " + pt(b, y) + '" class="r"/>' : "") + '<text x="' + ((R + 8) * sn).toFixed(1) + '" y="' + (-(R + 12) * Math.cos(m) + 4).toFixed(1) + '" text-anchor="' + (Math.abs(sn) < .25 ? "middle" : sn > 0 ? "start" : "end") + '">' + esc(nm) + "</text></g>"; }).join("") + "</svg>";
  }
  const rateNow = () => { const k = Object.keys(M.rate).sort().pop(); return k ? M.rate[k] : {}; };
  function nowHTML() {
    const act = G.items.filter(g => !g.done && (G.flt === null || g.s === G.flt)), foc = act.filter(g => g.f), lat = act.filter(g => !g.f), dn = G.items.filter(g => g.done && (G.flt === null || g.s === G.flt)), nf1 = G.items.filter(g => !g.done && g.f).length, rt = rateNow();
    const more = (a, o, t) => '<button type="button" class="go-lnk' + (o ? " o" : "") + '" data-a="' + a + '" aria-expanded="' + o + '">' + ic("chevr", 16) + t + "</button>";
    const list = !G.items.length ? '<div class="go-e"><b>Целей пока нет</b><span>Напиши, чего хочешь добиться. Можно начать с одной или вставить сразу списком.</span><div>' + btn("goNew", ic("plus", 18) + "Новая цель", "", "p") + btn("goBulk", "Вставить списком") + "</div></div>"
      : '<div class="go-hd"><h2>' + (G.flt === null ? "В фокусе" : esc(sph(G.flt).n)) + "</h2><span>" + (G.flt === null ? nf1 + " из " + M.foc : "") + "</span>" + (G.flt === null ? "" : btn("goFlt", "Все сферы", ' data-v="' + esc(G.flt) + '"', "tx")) + "</div>" + (foc.map(row).join("") || '<p class="go-hint">' + (G.flt === null ? "Возьми в фокус одну из целей ниже." : "В этой сфере целей в фокусе нет.") + "</p>")
        + (lat.length ? more("goLater", G.showLater, "Потом: " + lat.length) + (G.showLater ? lat.map(row).join("") : "") : "") + (dn.length ? more("goShow", G.showDone, "Достигнуто: " + dn.length) + (G.showDone ? dn.map(row).join("") : "") : "");
    return '<div id="go-hero"></div><div class="go-cap" id="go-cap"></div><div class="go-pan go-main"><div class="go-whb">' + wheelHTML(rt) + "<p>Заливка: как часто двигались цели сферы за 4 недели." + (Object.keys(rt).length ? " Линия: насколько ты ею доволен." : " Оценить сферы можно в «Итоги → Месяц».") + '</p></div><div class="go-list">' + list + "</div></div>";
  }
  /* ---------- итоги ---------- */
  const MNM = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
  const ta = (p, f, k, l, ph) => '<label class="go-l b">' + l + '<textarea class="go-in jr-rv" id="go-rv-' + k + '" rows="3" data-p="' + p + '" data-from="' + f + '" data-k="' + k + '" placeholder="' + ph + '">' + esc((X.jrRevGet(p, f) || {})[k] || "") + "</textarea></label>";
  const prevCh = (p, f, t) => { const c = (X.jrRevGet(p, f) || {}).change; return c ? '<div class="go-prv"><b>' + t + "</b>" + esc(c).replace(/\n/g, "<br>") + "</div>" : ""; };
  function doneList(a, b) {   // что сдвинулось за период: шаги и замеры по одному, время суммой по цели
    const A0 = day0(a), B0 = day0(b); let h = "", n = 0; G.items.forEach(g => { const ev = events(g).filter(e => e.ms >= A0 && e.ms < B0); if (!ev.length) return; const s = sph(g.s), t = ev.filter(e => e.k === "t").reduce((q, e) => q + e.m, 0), st = ev.filter(e => e.k === "s"), m = ev.filter(e => e.k === "m").sort((x, y) => x.ms - y.ms).pop(); n++;
      h += '<div class="go-dl"><span class="go-ic" style="--c:' + s.c + '">' + si(s.i, 15) + "</span><div><b>" + esc(g.t) + "</b>" + (st.length ? "<span>" + st.map(e => esc(e.t)).join(", ") + "</span>" : "") + "</div><em>" + [st.length ? st.length + " " + pl(st.length, "шаг", "шага", "шагов") : "", m ? esc(m.t) : "", t ? hm(t) : ""].filter(Boolean).join(" · ") + "</em></div>"; }); return h || '<p class="go-hint">За это время записей по целям нет.</p>';
  }
  function revHTML() {
    const nav = (t, nx) => '<div class="go-nv">' + ib("goPrev", "chevl", "Раньше") + "<b>" + t + "</b>" + ib("goNextP", "chevr", "Позже", nx ? "" : " disabled") + "</div>", seg = '<div class="go-sg">' + [["w", "Неделя"], ["m", "Месяц"], ["y", "Год"]].map(x => '<button type="button" data-a="goRp" data-v="' + x[0] + '" class="' + (G.rp === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>", td = todayISO(); let h = "";
    if (G.rp === "w") {
      const w = G.rw || (G.rw = curMon()), k = weekNo(w), inP = k >= 0 && k <= curW(), r = M.wk[w]; h = nav(dShort(w) + " – " + dShort(addDays(w, 6)) + (w === curMon() ? ", эта неделя" : ""), w < curMon());
      return '<div class="go-rh">' + seg + h + '</div><div class="go-pan go-two"><div>' + (inP ? '<div class="go-stg cut"><div class="go-inn"><img id="go-cui" src="goals-img/i' + picture(Math.floor(k / NW)).sea + '.webp" alt=""></div><canvas id="go-cut" width="960" height="540" data-q="' + Math.floor(k / NW) + '" data-w="' + k % NW + '"></canvas></div>' + (r && r.g.length ? '<p class="go-hint">Сдвинулись ' + r.g.filter(x => r.u[x]).length + " из " + r.g.length + " целей в фокусе</p>" : "") : "") + "<h2>Сделано</h2>" + doneList(w, addDays(w, 7)) + "</div><div>" + prevCh("w", addDays(w, -7), "Неделю назад ты решил") + ta("w", w, "learn", "Что получилось, что нет и почему", "Коротко, для себя") + ta("w", w, "change", "Что меняю на следующей неделе", "Одна конкретная вещь") + '<p class="go-hint">Сохраняется само. Эти же выводы видны в «Журнал → Итоги».</p></div></div>';
    }
    if (G.rp === "m") {
      const m = G.rm || (G.rm = td.slice(0, 7)), a = m + "-01", y = +m.slice(0, 4), i = +m.slice(5) - 1, b = i === 11 ? y + 1 + "-01-01" : y + "-" + pad2(i + 2) + "-01", pm = i === 0 ? y - 1 + "-12" : y + "-" + pad2(i), ks = Object.keys(M.rate).filter(k => k < m).sort(), pr = M.rate[ks.pop()] || {}, rt = M.rate[m] || {};
      h = nav(MNM[i] + " " + y, m < td.slice(0, 7)); return '<div class="go-rh">' + seg + h + '</div><div class="go-pan go-two mo"><div><div id="go-wr">' + wheelHTML(Object.assign({}, pr, rt)) + "</div><h2>Сделано за месяц</h2>" + doneList(a, b) + '</div><div><h2>Насколько ты доволен?</h2><p class="go-hint">Раз в месяц, от 1 до 10.' + (Object.keys(pr).length ? " Мелкая цифра справа — прошлая оценка." : "") + "</p>" + M.sp.map(s => '<div class="go-rt' + (rt[s.id] ? "" : " z") + '" style="--c:' + s.c + '"><span class="go-ic">' + si(s.i, 15) + '</span><label for="go-q-' + s.id + '">' + esc(s.n) + '</label><input type="range" min="1" max="10" id="go-q-' + s.id + '" data-rt="' + s.id + '" value="' + (rt[s.id] || pr[s.id] || 5) + '"><b>' + (rt[s.id] || "–") + "</b><small>" + (pr[s.id] || "") + "</small></div>").join("") + prevCh("m", pm + "-01", "Месяц назад ты решил") + ta("m", a, "learn", "Выводы месяца", "Что сработало, что нет") + ta("m", a, "change", "Что меняю в следующем месяце", "1–3 конкретные вещи") + "</div></div>";
    }
    const cp = Math.floor(curW() / NW), y = G.ry || (G.ry = picture(cp).y), L0 = []; for (let p = 0; p < 40; p++) { const q = parseISO(addDays(M.pic.s, 7 * (p * NW + 6) + 3)).getFullYear(); if (q === y) L0.push(p); else if (q > y) break; }
    h = nav(y + " год", y < picture(cp).y); return '<div class="go-rh">' + seg + h + '</div><div class="go-pan">' + (L0.length ? '<div class="go-yr">' + L0.map(p => { const P = picture(p); return '<figure><div class="go-stg"><div class="go-inn"><img src="goals-img/i' + P.sea + '.webp" alt=""><canvas width="960" height="420" data-p="' + p + '"></canvas></div></div><figcaption><b>' + P.name + "</b><span>" + (p > cp ? "впереди, с " + dShort(P.W[0].mon) : "закрашено " + Math.round(P.on / P.all * 100) + "%") + "</span></figcaption></figure>"; }).join("") + "</div>" : '<p class="go-hint">В этом году картин не было.</p>') + '<div class="go-two t"><div><h2>Сделано за год</h2>' + doneList(y + "-01-01", y + 1 + "-01-01") + "</div><div>" + ta("y", y + "-01-01", "learn", "Выводы года", "Чем гордишься, о чём жалеешь") + ta("y", y + "-01-01", "change", "Что хочу по-другому в следующем году", "Главное, не больше трёх вещей") + "</div></div></div>";
  }
  function inner() {
    TI = null; syncTasks(); weeksUp(); if (G.sel && !find(G.sel)) G.sel = null; if (G.flt !== null && !M.sp.some(s => s.id === G.flt)) G.flt = null;
    const sg = '<div class="go-sg">' + [["g", "Сейчас"], ["r", "Итоги"]].map(x => '<button type="button" data-a="goTab" data-v="' + x[0] + '" class="' + (G.tab === x[0] ? "on" : "") + '">' + x[1] + "</button>").join("") + "</div>";
    return '<div class="go-top">' + (mob() ? "" : "<h1>Цели</h1>") + sg + "<span></span>" + btn("goSet", ic("sliders", 17) + "Сферы", ' title="Сферы жизни и сколько целей держать в фокусе"') + (!G.items.length ? "" : btn("goNew", ic("plus", 18) + (mob() ? "Цель" : "Новая цель"), ' title="Новая цель"', "p")) + "</div>" + (G.fail ? '<p class="go-hint">Нет связи с базой: всё сохранено на этом устройстве и отправится, когда появится сеть.</p>' : "")
      + (G.tab === "r" ? revHTML() : nowHTML());
  }

  /* ---------- окна ---------- */
  const fld = (l, id, v, x) => '<label class="go-l">' + l + '<input class="go-in" id="' + id + '" value="' + esc(v == null ? "" : v) + '" autocomplete="off"' + (x || "") + "></label>";
  const DQ = [["3 месяца", 91], ["Полгода", 183], ["Год", 365]];
  function kindHTML(f) {
    return Object.keys(KINDS).map(k => '<button type="button" class="go-op' + (f.k === k ? " on" : "") + '" data-a="goK" data-k="' + k + '" role="radio" aria-checked="' + (f.k === k) + '"><i></i><span><b>' + KINDS[k].n + "</b>" + KINDS[k].d + "</span></button>"
      + (f.k !== k ? "" : k === "num" ? '<div class="go-g3">' + fld(f.id ? "Было" : "Сейчас", "go-fs", f.s, ' inputmode="decimal" data-f="s"') + fld("Надо", "go-fg", f.g, ' inputmode="decimal" data-f="g"') + fld("Единица", "go-fu", f.u, ' placeholder="кг, ₸, баллы" data-f="u"') + "</div>"
        : k === "habit" ? '<div class="go-g3">' + fld("Часов в неделю", "go-fh", f.h, ' inputmode="decimal" data-f="h"') + "</div>"
        : f.id ? "" : '<div class="go-g1"><label class="go-l">Первые шаги, по одному в строке (можно добавить потом)<textarea class="go-in" id="go-fst" rows="3" data-f="st">' + esc(f.st) + "</textarea></label></div>")).join("");
  }
  const spHTML = f => M.sp.map(s => '<button type="button" class="s' + (f.sp === s.id ? " on" : "") + '" style="--c:' + s.c + '" data-a="goSpK" data-v="' + s.id + '"><i></i>' + esc(s.n) + "</button>").join("");
  function setHTML(D) {   // сферы: имя, цвет, значок; целей в фокусе; начать картину заново
    return M.sp.map((s, i) => '<div class="go-sr"><button type="button" class="go-ic" style="--c:' + s.c + '" data-a="goSe" data-v="' + s.id + '" title="Цвет и значок" aria-label="Цвет и значок: ' + esc(s.n) + '">' + si(s.i) + '</button><input class="go-in" value="' + esc(s.n) + '" data-sn="' + s.id + '" id="go-sn-' + s.id + '" aria-label="Название сферы" maxlength="24" autocomplete="off">' + ib("goSu", "up", "Выше", ' data-v="' + s.id + '"' + (i ? "" : " disabled")) + ib("goSd", "x", "Убрать сферу", ' data-v="' + s.id + '"') + "</div>" + (D.e === s.id ? '<div class="go-pk">' + SC.map(c => '<button type="button" class="c' + (c === s.c ? " on" : "") + '" style="--c:' + c + '" data-a="goSc" data-v="' + s.id + '" data-c="' + c + '" aria-label="Цвет"></button>').join("") + "<hr>" + SIK.map(k => '<button type="button" class="' + (k === s.i ? "on" : "") + '" data-a="goSi" data-v="' + s.id + '" data-i="' + k + '" aria-label="Значок">' + si(k) + "</button>").join("") + "</div>" : "")).join("") + '<div class="go-sr">' + btn("goSa", ic("plus", 16) + "Добавить сферу") + '</div><div class="go-sr f"><span><b>Целей в фокусе</b>Остальные ждут в «Потом» и не давят</span>' + ib("goFn", "minus", "Меньше", ' data-n="-1"') + "<b>" + M.foc + "</b>" + ib("goFn", "plus", "Больше", ' data-n="1"') + "</div>" + (M.pic.tr ? "" : '<div class="go-sr f"><span><b>Картина</b>Начата ' + dLong(dstr(new Date(M.pic.ms))) + "</span>" + btn("goPic", "Начать заново") + "</div>");
  }
  const dueHTML = f => '<div class="go-chs">' + DQ.map(q => '<button type="button" class="' + (f.due === addDays(todayISO(), q[1]) ? "on" : "") + '" data-a="goDq" data-n="' + q[1] + '">' + q[0] + "</button>").join("") + '<button type="button" class="' + (f.due ? "" : "on") + '" data-a="goDq" data-n="0">Без срока</button><input class="go-in" type="date" id="go-fd" data-f="due" value="' + esc(f.due) + '" aria-label="Дата"></div>';
  const dayTxt = f => { const m = durMin(f.m); if (!m) return "Например: 45, 1:30 или 1,5 ч"; const e = new Date(f.d + "T" + (f.e || "00:00")), a = new Date(e - m * 60000); return "Запишу " + hm(m) + ": с " + pad2(a.getHours()) + ":" + pad2(a.getMinutes()) + " до " + (f.e || "00:00"); };
  function durMin(v) { v = clean(v).toLowerCase(); let m; if (!v) return 0; if ((m = /^(\d{1,2}):(\d{2})$/.exec(v))) return +m[1] * 60 + +m[2]; if ((m = /^(\d+(?:[.,]\d+)?)\s*ч\S*(?:\s*(\d+)\s*м?\S*)?$/.exec(v))) return Math.round(pn(m[1]) * 60) + (+m[2] || 0); if ((m = /^(\d+)\s*м\S*$/.exec(v))) return +m[1]; if (/^\d+[.,]\d+$/.test(v)) return Math.round(pn(v) * 60); if (/^\d+$/.test(v)) return +v <= 8 ? +v * 60 : +v; return 0; }
  function dlgHTML() {
    const D = G.dlg; if (!D) return ""; const f = D.f, g = D.id && find(D.id); let t = "", b = "", ok = "Сохранить", ex = "";
    if (D.type === "goal") { t = D.id ? "Изменить цель" : "Новая цель"; ok = D.id ? "Сохранить" : "Создать цель";
      b = fld("Чего хочу добиться", "go-ft", f.t, ' placeholder="Снизить вес до 88 кг" data-f="t"') + '<div class="go-l">Сфера</div><div class="go-chs" id="go-sp">' + spHTML(f) + '</div><div class="go-l">Как пойму, что получилось</div><div id="go-kind" role="radiogroup">' + kindHTML(f) + '</div><div class="go-l">К какому сроку</div><div id="go-due">' + dueHTML(f) + "</div>" + fld("Зачем мне это (необязательно)", "go-fw", f.why, ' placeholder="одной строкой, для себя" data-f="why"');
      ex = D.id ? btn("goDel", "Удалить цель", gid(g), "dg") : btn("goBulk", "Вставить списком", "", "tx"); }
    else if (D.type === "set") { t = "Сферы жизни"; ok = "Готово"; b = '<div id="go-set">' + setHTML(D) + "</div>"; }
    else if (D.type === "sph") { t = "Сфера цели"; ok = "Готово"; b = '<p class="go-hint">' + esc(g.t) + '</p><div class="go-chs">' + spHTML({ sp: g.s }) + "</div>"; }
    else if (D.type === "bulk") { t = "Несколько целей сразу"; ok = "Добавить все"; b = '<label class="go-l">По одной цели в строке<textarea class="go-in" id="go-fb" rows="8" data-f="b" placeholder="Пройти обследование&#10;Снизить вес до 88 кг&#10;Английский 4 часа в неделю">' + esc(f.b) + '</textarea></label><p class="go-hint">Вид и сфера определятся по тексту, поправить можно кнопкой «Изменить».</p>'; }
    else if (D.type === "num") { const c = cur(g); t = "Новый замер"; ok = "Записать"; b = '<p class="go-hint">' + esc(g.t) + '</p><div class="go-g3">' + fld("Значение" + (g.n.u ? ", " + esc(g.n.u) : ""), "go-fv", f.v, ' inputmode="decimal" data-f="v" placeholder="' + (c == null ? "" : esc(nf(c))) + '"') + fld("День", "go-fd2", f.d, ' type="date" data-f="d" max="' + todayISO() + '"') + "</div>"; }
    else if (D.type === "time") { t = "Время по цели"; ok = "Записать в журнал"; b = '<p class="go-hint">' + esc(g.t) + "</p>" + fld("Что делал (необязательно)", "go-fx", f.x, ' data-f="x"') + '<div class="go-g3">' + fld("Сколько", "go-fm", f.m, ' data-f="m" placeholder="1:30"') + fld("Закончил в", "go-fe", f.e, ' type="time" data-f="e"') + fld("День", "go-fd3", f.d, ' type="date" data-f="d" max="' + todayISO() + '"') + '</div><div class="go-chs">' + [["15 мин", "15"], ["30 мин", "30"], ["1 час", "1:00"], ["1,5 часа", "1:30"], ["2 часа", "2:00"]].map(q => '<button type="button" data-a="goM" data-v="' + q[1] + '">' + q[0] + "</button>").join("") + '</div><p class="go-hint" id="go-mt">' + dayTxt(f) + "</p>"; }
    else { const ls = Object.values(S.lists).filter(l => l.group_name !== X.arch).sort((a, c) => (a.position || 0) - (c.position || 0)); t = "Шаг в задачи"; ok = "Добавить в задачи";
      b = fld("Задача", "go-kt", f.t, ' data-f="t"') + '<label class="go-l">Список<select class="go-in" id="go-kl" data-f="l"><option value="">Без списка</option>' + ls.map(l => '<option value="' + l.id + '"' + (l.id === f.l ? " selected" : "") + ">" + esc(l.name) + "</option>").join("") + '</select></label><div class="go-l">Срок</div><div class="go-chs" id="go-due">' + taskDue(f) + '</div><p class="go-hint">Отметишь задачу — шаг тоже отметится, и наоборот.</p>'; }
    return '<div class="go-ov" data-a="goBk"><form class="go-dlg' + (D.fresh ? " in" : "") + '" role="dialog" aria-modal="true" aria-label="' + t + '" data-a="goNop" autocomplete="off"><div class="go-dt"><h3>' + t + "</h3>" + ib("goX", "x", "Закрыть") + '</div><div class="go-db">' + b + '<div class="go-er" id="go-er" role="alert"></div></div><div class="go-df">' + ex + '<span></span>' + (D.type === "set" || D.type === "sph" ? "" : btn("goX", "Отмена")) + btn("goOk", ok, "", "p") + "</div></form></div>";
  }
  const taskDue = f => [["Сегодня", 0], ["Завтра", 1], ["Через неделю", 7]].map(q => '<button type="button" class="' + (f.d === addDays(todayISO(), q[1]) ? "on" : "") + '" data-a="goTd" data-n="' + q[1] + '">' + q[0] + "</button>").join("") + '<button type="button" class="' + (f.d ? "" : "on") + '" data-a="goTd" data-n="">Без срока</button><input class="go-in" type="date" id="go-kd" data-f="d" value="' + esc(f.d) + '" aria-label="Дата">';
  function html(vi) {
    boot(); if (!G.busy && nowMs() - G.last > 30000) setTimeout(sync, 0); styles(); queueMicrotask(mount);
    return '<div id="main" class="pane" style="flex:1">' + mtopHTML(vi, 1, "") + '<div class="scroll" id="list"><div class="go" id="go-root">' + inner() + '</div></div><div class="go" id="go-dl">' + dlgHTML() + "</div></div>";
  }
  function draw() {   // перерисовка только раздела, без всего приложения
    if (viewg() !== "goals") return; const r = $("go-root"); if (!r) { render(); return; } const a = document.activeElement, id = a && a.id && r.contains(a) ? a.id : null, v = id && a.value, hx = H ? H.scrollLeft : 0, l = $("list"), y = l ? l.scrollTop : 0;
    if (H) H.remove(); r.innerHTML = inner(); const n = id && $(id); if (n) { n.value = v; n.focus({ preventScroll: true }); }
    const h = $("go-hero"); if (h && H) { h.appendChild(H); H.scrollLeft = hx; } mount(); if (l) l.scrollTop = y;
  }
  const full = () => draw();
  function dlg(o, focus) { G.dlg = o; const w = $("go-dl"); if (!w) return; if (o) o.fresh = 1; w.innerHTML = dlgHTML(); if (o) { o.fresh = 0; const e = focus && $(focus); if (e) { e.focus(); if (e.select && e.type !== "date") e.select(); } } X.sync(); }
  const err = (t, id) => { const e = $("go-er"); if (e) e.textContent = t; const i = id && $(id); if (i) i.focus(); };

  /* ---------- действия ---------- */
  const stp = a => { const g = find(a.dataset.id); return [g, g && (g.st || []).find(s => s.id === a.dataset.s)]; };
  const show = g => { const e = $("go-" + g.id); if (e) e.scrollIntoView({ block: "nearest" }); };
  function saveGoal() {
    const D = G.dlg, f = D.f, t = clean(f.t); if (!t) { err("Напиши, чего хочешь добиться", "go-ft"); return; } const s = pn(f.s), z = pn(f.g), h = pn(f.h);
    if (f.k === "num" && z == null) { err("Укажи число, до которого надо дойти", "go-fg"); return; } if (f.k === "num" && s != null && s === z) { err("«" + (D.id ? "Было" : "Сейчас") + "» и «Надо» совпадают", "go-fs"); return; } if (f.k === "habit" && !(h > 0)) { err("Укажи, сколько часов в неделю", "go-fh"); return; }
    let g = D.id && find(D.id); const nw = !g; if (nw) { g = mk(t, f.k); g.f = G.items.filter(x => !x.done && x.f).length < M.foc ? 1 : 0; G.items.push(g); } g.s = f.sp || "";
    g.t = t; g.k = f.k; g.due = f.due || ""; g.why = clean(f.why); g.n = g.n || { u: "", s: null, g: null, m: [] };
    if (f.k === "num") { g.n.s = s; g.n.g = z; g.n.u = clean(f.u); if (nw && s != null) g.n.m = [{ d: todayISO(), v: s, z: 1 }]; } if (f.k === "habit") g.h = h;
    if (nw && f.k === "steps") g.st = lines(f.st).map(x => ({ id: uid(), t: x, done: 0 }));
    if (nw) { G.tab = "g"; G.flt = null; if (!g.f) G.showLater = true; } put(); dlg(null); if (nw && f.k === "steps" && !g.st.length) { G.sel = g.id; full(); const i = $("go-ns"); if (i) i.focus(); } else draw(); toast(nw ? (g.f ? "Цель создана" : "Цель создана и ждёт в «Потом»: в фокусе уже " + M.foc) : "Сохранено"); if (nw) show(g);
  }
  const lines = v => String(v || "").split("\n").map(x => clean(x.replace(/^\s*(?:[-–—*•]|\d+[.)])\s*/, ""))).filter(Boolean);
  const okBy = {
    set() { dlg(null); draw(); }, sph() { dlg(null); draw(); },
    goal: saveGoal,
    bulk() { const l = lines(G.dlg.f.b); if (!l.length) { err("Список пустой", "go-fb"); return; } l.forEach(t => { const q = guess(t), g = mk(t, q.k); if (q.k === "num") { g.n.g = q.g; g.n.u = q.u; } if (q.h) g.h = q.h; g.s = guessS(t); g.f = G.items.filter(x => !x.done && x.f).length < M.foc ? 1 : 0; G.items.push(g); }); put(); dlg(null); draw(); toast("Добавлено целей: " + l.length); },
    num() { const D = G.dlg, g = find(D.id), v = pn(D.f.v), d = D.f.d || todayISO(); if (v == null) { err("Впиши число", "go-fv"); return; } g.n.m = (g.n.m || []).filter(x => x.d !== d); g.n.m.push({ d, v, at: nowMs() }); if (g.n.s == null) g.n.s = v; put(); from($("go-dl").querySelector(".go-dlg .p"), g); dlg(null); draw(); toast(prog(g) === 1 ? "Число достигнуто!" : "Замер записан"); },
    time() { const D = G.dlg, g = find(D.id), f = D.f, m = durMin(f.m); if (!m) { err("Не понял, сколько: 45, 1:30 или 1,5 ч", "go-fm"); return; } if (m > 960) { err("Слишком много для одной записи", "go-fm"); return; } const e = new Date((f.d || todayISO()) + "T" + (f.e || "12:00")); if (e - Date.now() > 60000) { err("Это время ещё не наступило", "go-fe"); return; }
      const l = X.addLog(Object.assign({ title: clean(f.x) || g.t, kind: "t", start_at: new Date(e - m * 60000).toISOString(), end_at: e.toISOString(), cat: tagOf(g) }, X.jv() ? { val: "u" } : {})); from($("go-dl").querySelector(".go-dlg .p"), g); dlg(null); draw(); toast("Записано в журнал: " + hm(m), { buttons: [["Вернуть", () => { X.delLog(l.id); draw(); }]] }); },
    task() { const D = G.dlg, g = find(D.id), s = (g.st || []).find(x => x.id === D.s), t = clean(D.f.t); if (!t) { err("Напиши задачу", "go-kt"); return; } js("mytasks_goals_l", D.f.l || ""); const k = X.addTask({ title: t, list_id: D.f.l || null, due: D.f.d || null, note: "Цель: " + g.t }); s.tid = k.id; put(); dlg(null); render(); toast("Добавлено в задачи"); }
  };
  const openDlg = (g) => { const n = g && g.n || {}; dlg({ type: "goal", id: g ? g.id : null, man: !!g, sman: !!(g && g.s), f: g ? { id: g.id, sp: g.s || "", t: g.t, k: g.k, s: n.s == null ? "" : nf(n.s), g: n.g == null ? "" : nf(n.g), u: n.u || "", h: g.h ? nf(g.h) : "", due: g.due || "", why: g.why || "", st: "" } : { t: "", sp: G.flt || "", k: "steps", s: "", g: "", u: "", h: "", due: "", why: "", st: "" } }, "go-ft"); };
  const A = {
    goNew() { openDlg(null); }, goEdit(a) { openDlg(find(a.dataset.id)); }, goBulk() { dlg({ type: "bulk", f: { b: "" } }, "go-fb"); },
    goX() { dlg(null); }, goNop() {}, goBk(a, e) { if (e && e.target !== a) return; dlg(null); }, goOk() { if (G.dlg) okBy[G.dlg.type](); },
    goOpen(a) { const id = a.dataset.id; G.sel = G.sel === id ? null : id; G.es = null; G.edst = null; full(); X.sync(); if (G.sel) show(find(id)); },
    goClose() { G.sel = null; G.es = null; full(); X.sync(); },
    goShow() { G.showDone = !G.showDone; draw(); },
    goStep(a) { const [g, s] = stp(a); if (!s) return; const t = s.tid && S.tasks[s.tid]; s.done = s.done ? 0 : 1; s.at = s.done ? nowMs() : 0; if (t && !!t.done !== !!s.done) X.toggleDone(t.id); put(); if (s.done) from(a, g); draw(); if (s.done && prog(g) === 1) toast("Все шаги сделаны", { buttons: [["Цель достигнута", () => A.goDone(a)]] }); },
    goNext(a) { const g = find(a.dataset.id), s = g && nextStep(g); if (!s) return; a.dataset.s = s.id; A.goStep(a); toast("Сделано: " + s.t, { buttons: [["Вернуть", () => { const [q, z] = stp(a); if (q && z && z.done) A.goStep(a); }]] }); },
    goAddStep(a) { G.sel = a.dataset.id; full(); X.sync(); const i = $("go-ns"); if (i) i.focus(); },
    goEs(a) { G.es = a.dataset.s; draw(); const i = $("go-es"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } },
    goUp(a) { const [g, s] = stp(a); if (!s) return; g.st = g.st.filter(x => x !== s); const i = g.st.findIndex(x => !x.done); g.st.splice(i < 0 ? g.st.length : i, 0, s); put(); draw(); },
    goDelS(a) { const [g, s] = stp(a); if (!s) return; const i = g.st.indexOf(s); g.st.splice(i, 1); put(); draw(); toast("Шаг удалён", { buttons: [["Вернуть", () => { g.st.splice(i, 0, s); put(); draw(); }]] }); },
    goDelM(a) { const g = find(a.dataset.id); if (!g) return; const o = g.n.m; g.n.m = o.filter(x => x.d !== a.dataset.d); put(); draw(); toast("Замер удалён", { buttons: [["Вернуть", () => { g.n.m = o; put(); draw(); }]] }); },
    goTask(a) { const [g, s] = stp(a); if (!s) return; const l = jg("mytasks_goals_l", ""); dlg({ type: "task", id: g.id, s: s.id, f: { t: s.t, l: S.lists[l] ? l : "", d: todayISO() } }, "go-kt"); },
    goMeas(a) { dlg({ type: "num", id: a.dataset.id, f: { v: "", d: todayISO() } }, "go-fv"); },
    goTime(a) { const n = new Date(); dlg({ type: "time", id: a.dataset.id, f: { x: "", m: "", e: pad2(n.getHours()) + ":" + pad2(n.getMinutes()), d: todayISO() } }, "go-fm"); },
    goM(a) { const i = $("go-fm"); if (!G.dlg || !i) return; i.value = G.dlg.f.m = a.dataset.v; $("go-mt").textContent = dayTxt(G.dlg.f); err(""); },
    goK(a) { const D = G.dlg; if (!D) return; D.man = true; D.f.k = a.dataset.k; $("go-kind").innerHTML = kindHTML(D.f); err(""); },
    goDq(a) { const D = G.dlg; if (!D) return; D.f.due = +a.dataset.n ? addDays(todayISO(), +a.dataset.n) : ""; $("go-due").innerHTML = dueHTML(D.f); },
    goTd(a) { const D = G.dlg; if (!D) return; D.f.d = a.dataset.n === "" ? "" : addDays(todayISO(), +a.dataset.n); $("go-due").innerHTML = taskDue(D.f); },
    goDone(a) { const g = find(a.dataset.id); if (!g) return; g.done = g.done ? 0 : nowMs(); if (!g.done && G.items.filter(x => !x.done && x.f && x !== g).length >= M.foc) g.f = 0; if (g.done && G.sel === g.id) G.sel = null; put(); full(); X.sync(); toast(g.done ? "Цель достигнута" : "Вернул в работу", g.done ? { buttons: [["Вернуть", () => { g.done = 0; put(); draw(); }]] } : undefined); },
    goDel(a) { const g = find(a.dataset.id); if (!g || !confirm("Удалить цель «" + g.t + "»? Записи журнала и задачи останутся.")) return; G.items = G.items.filter(x => x !== g); if (G.sel === g.id) G.sel = null; put(); dlg(null); full(); toast("Цель удалена"); },
    goTab(a) { G.tab = a.dataset.v; G.es = null; const l = $("list"); if (l) l.scrollTop = 0; draw(); X.sync(); }, goRp(a) { G.rp = a.dataset.v; draw(); },
    goPrev() { shift(-1); }, goNextP() { shift(1); },
    goBig() { G.big = !G.big; if (H) H.classList.toggle("big", G.big); },
    goFlt(a) { const v = a.dataset.v; G.flt = G.flt === v ? null : v; if (G.tab === "r") { if (G.flt !== null) G.tab = "g"; } draw(); },
    goLater() { G.showLater = !G.showLater; draw(); }, goEdS(a) { G.edst = G.edst === a.dataset.id ? null : a.dataset.id; draw(); },
    goFoc(a) { const g = find(a.dataset.id); if (!g) return; const n = G.items.filter(x => !x.done && x.f).length; if (!g.f && n >= M.foc) { toast("В фокусе уже " + n + ". Отложи одну или держи больше", { buttons: [["Держать " + (n + 1), () => { M.foc = n + 1; putM("foc"); A.goFoc(a); }]] }); return; }
      g.f = g.f ? 0 : 1; if (!g.f) G.showLater = true; put(); draw(); toast(g.f ? "Цель в фокусе" : "Отложил на потом"); },
    goSph(a) { dlg({ type: "sph", id: a.dataset.id, f: {} }); }, goSpK(a) { const D = G.dlg, v = a.dataset.v; if (!D) return; if (D.type === "sph") { const g = find(D.id); if (g) { g.s = v; put(); } dlg(null); draw(); return; } D.sman = true; D.f.sp = D.f.sp === v ? "" : v; $("go-sp").innerHTML = spHTML(D.f); },
    goSet() { dlg({ type: "set", f: {} }); }, goSe(a) { const D = G.dlg; D.e = D.e === a.dataset.v ? null : a.dataset.v; reSet(); },
    goSc(a) { sp1(a).c = a.dataset.c; putM("sp"); reSet(); }, goSi(a) { sp1(a).i = a.dataset.i; putM("sp"); reSet(); },
    goSu(a) { const i = M.sp.findIndex(s => s.id === a.dataset.v); if (i < 1) return; M.sp.splice(i - 1, 0, M.sp.splice(i, 1)[0]); putM("sp"); reSet(); },
    goSa() { const id = uid(), used = M.sp.map(s => s.c); M.sp.push({ id, n: "Новая сфера", c: SC.find(c => used.indexOf(c) < 0) || SC[M.sp.length % SC.length], i: "star" }); putM("sp"); reSet(); const e = $("go-sn-" + id); if (e) { e.focus(); e.select(); } },
    goSd(a) { const i = M.sp.findIndex(s => s.id === a.dataset.v), s = M.sp[i]; if (!s) return; const gs = G.items.filter(g => g.s === s.id); M.sp.splice(i, 1); putM("sp"); reSet(); toast("Сфера «" + s.n + "» убрана" + (gs.length ? ", её целей без сферы: " + gs.length : ""), { buttons: [["Вернуть", () => { M.sp.splice(i, 0, s); putM("sp"); reSet(); draw(); }]] }); },
    goFn(a) { M.foc = Math.max(1, Math.min(12, M.foc + +a.dataset.n)); putM("foc"); reSet(); },
    goPic() {   // начать картину: пробные (или прежние) мазки не считаются, цели и записи остаются
      if (!M.pic.tr && !confirm("Начать картину с чистого листа? Закрашенное сотрётся, цели и записи останутся.")) return; const o = { pic: M.pic, wk: M.wk }, wd = (parseISO(todayISO()).getDay() + 6) % 7, s = wd > 3 ? addDays(curMon(), 7) : curMon();
      M.pic = { s, ms: nowMs() }; M.wk = {}; seen = null; G.ry = null; putM("pic"); if (G.dlg) dlg(null); weeksUp(); draw(); toast(wd > 3 ? "Картина начата. Первая неделя — с понедельника" : "Картина начата, это первая неделя", { ms: 9000, buttons: [["Вернуть", () => { M.pic = o.pic; M.wk = o.wk; seen = null; putM("pic"); draw(); }]] }); }
  };
  const sp1 = a => M.sp.find(s => s.id === a.dataset.v) || {};
  function reSet() { const e = $("go-set"); if (e && G.dlg) { const b = e.parentNode, y = b.scrollTop; e.innerHTML = setHTML(G.dlg); b.scrollTop = y; } }
  function shift(n) { if (G.rp === "w") { const w = addDays(G.rw, 7 * n); if (w <= curMon()) G.rw = w; } else if (G.rp === "m") { const i = +G.rm.slice(0, 4) * 12 + +G.rm.slice(5) - 1 + n, m = Math.floor(i / 12) + "-" + pad2(i % 12 + 1); if (m <= todayISO().slice(0, 7)) G.rm = m; } else G.ry += n; draw(); }
  Object.assign(acts, A);

  const on = () => viewg() === "goals";
  document.addEventListener("input", e => {
    const el = e.target, k = el && el.dataset && el.dataset.f, D = G.dlg; if (on() && el.dataset && el.dataset.sn) { sp1({ dataset: { v: el.dataset.sn } }).n = clean(el.value) || "Без названия"; putM("sp"); return; }
    if (on() && el.dataset && el.dataset.rt) { (M.rate[G.rm] = M.rate[G.rm] || {})[el.dataset.rt] = +el.value; putM("rate"); el.parentNode.classList.remove("z"); el.nextElementSibling.textContent = el.value; const w = $("go-wr"), ks = Object.keys(M.rate).filter(q => q < G.rm).sort(); if (w) w.innerHTML = wheelHTML(Object.assign({}, M.rate[ks.pop()], M.rate[G.rm])); return; }
    if (!k || !D || !on()) return; D.f[k] = el.value; const er = $("go-er"); if (er) er.textContent = "";
    if (D.type === "time") $("go-mt").textContent = dayTxt(D.f);
    if (D.type === "goal" && k === "t" && !D.sman) { const v = guessS(el.value); if (v !== D.f.sp) { D.f.sp = v; $("go-sp").innerHTML = spHTML(D.f); } }
    if (D.type === "goal" && k === "t" && !D.man) { const q = guess(el.value), f = D.f; if (q.k !== f.k || q.k !== "steps") { f.k = q.k; if (q.k === "num") { f.g = q.g == null ? "" : nf(q.g); f.u = q.u || ""; } if (q.h) f.h = nf(q.h); $("go-kind").innerHTML = kindHTML(f); } }
    else if (D.type === "goal" && /^(s|g|u|h)$/.test(k)) D.man = true;
  });
  document.addEventListener("change", e => { const el = e.target, D = G.dlg; if (!on() || !el) return; if (D && el.dataset && el.dataset.f) { D.f[el.dataset.f] = el.value; if (el.id === "go-fd") $("go-due").innerHTML = dueHTML(D.f); if (el.id === "go-kd") $("go-due").innerHTML = taskDue(D.f); } });
  document.addEventListener("submit", e => { if (e.target.classList && e.target.classList.contains("go-dlg")) e.preventDefault(); });
  const saveEs = i => { const [g, s] = stp(i), v = clean(i.value); G.es = null; if (s && v && v !== s.t) { s.t = v; put(); } draw(); };
  document.addEventListener("focusout", e => { if (on() && e.target.id === "go-es" && G.es) { const i = e.target; setTimeout(() => { if (G.es && document.activeElement !== $("go-es")) saveEs(i); }, 0); } });
  const rb = t => t.getAttribute && t.getAttribute("role") === "button" && t.closest("#go-root") && A[t.dataset.a];
  document.addEventListener("keydown", e => {
    if (!on() || !e.target) return; const t = e.target, id = t.id || "";
    if (e.key === "Escape") { if (id === "go-es") { G.es = null; draw(); } else if (G.dlg) { const ty = G.dlg.type; dlg(null); if (ty === "set") draw(); } else if (G.sel && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !document.querySelector(".pop,.ovl")) A.goClose(); else return; e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "Tab" && G.dlg) { const f = [...document.querySelectorAll(".go-dlg button,.go-dlg input,.go-dlg textarea,.go-dlg select")], i = f.indexOf(t); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (e.key !== "Enter" || e.shiftKey) { if (e.key === " " && rb(t)) { e.preventDefault(); A[t.dataset.a](t); } return; }
    if (G.dlg && t.tagName !== "BUTTON" && t.tagName !== "TEXTAREA" && t.closest(".go-dlg")) { e.preventDefault(); A.goOk(); }
    else if (id === "go-ns") { e.preventDefault(); const g = find(t.dataset.id), v = clean(t.value); if (!g || !v) return; (g.st = g.st || []).push({ id: uid(), t: v, done: 0 }); t.value = ""; put(); draw(); const i = $("go-ns"); if (i) i.scrollIntoView({ block: "nearest" }); }
    else if (id === "go-es") { e.preventDefault(); saveEs(t); }
    else if (rb(t)) { e.preventDefault(); A[t.dataset.a](t); }
  }, true);
  window.addEventListener("online", () => { if (jg(KEY + "_p", 0)) sync(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && G.uid && (on() || jg(KEY + "_p", 0)) && nowMs() - G.last > 5000) sync(); });   // вернулся в приложение: вдруг цели менялись на другом устройстве
  let rz = 0; window.addEventListener("resize", () => { if (on()) { clearTimeout(rz); rz = setTimeout(trails, 120); } });

  let st = false;
  function styles() {
    if (st) return; st = true; const s = document.createElement("style");
    s.textContent = `.go{--gg:#1f9d62;font-size:calc(15px*var(--z,1));line-height:1.4;color:var(--tx)}#go-root{max-width:1320px;margin:0 auto;padding:18px 4px 40px}
.go button{font-family:inherit;color:inherit;cursor:pointer}.go :focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.go-b{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:0 13px;border:1px solid var(--ln);border-radius:10px;background:var(--card);font-size:.93em;font-weight:600;white-space:nowrap;transition:background .15s,filter .15s}.go-b:hover{background:var(--hov)}.go-b.p{min-height:40px;padding:0 17px;background:var(--acc);border-color:var(--acc);color:#fff}.go-b.p:hover{filter:brightness(1.08)}.go-b.ok{min-height:40px;color:#17774a;border-color:rgba(31,157,98,.45);background:rgba(31,157,98,.1)}.dk .go-b.ok{color:#8fe3b8}.go-b.dg{color:#d13438;border-color:transparent;background:transparent}.dk .go-b.dg{color:#ff9a94}.go-b.tx{color:var(--acc);border-color:transparent;background:transparent;padding:0 6px}
.go-i{width:34px;height:34px;padding:0;border:0;border-radius:9px;background:transparent;color:var(--sub)!important;display:inline-flex;align-items:center;justify-content:center;flex:none}.go-i:hover{background:var(--hov);color:var(--tx)!important}
.go-ck{position:relative;width:22px;height:22px;padding:0;border:2px solid var(--acc);border-radius:50%;background:transparent;color:#fff!important;display:inline-flex;align-items:center;justify-content:center;flex:none;transition:background .15s}.go-ck::after{content:"";position:absolute;inset:-11px}.go-ck:hover{background:color-mix(in srgb,var(--acc) 18%,transparent)}.go-ck.on{background:var(--gg);border-color:var(--gg)}
.go-sp{position:relative;height:58px;margin-right:6px}.go-sp.big{height:130px;margin:6px 6px 0 0}.go-sp svg{width:100%;height:100%;display:block;overflow:visible}.go-sp path{fill:none;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}.go-sp .l{stroke:var(--acc);stroke-width:2.6}.go-sp .g{stroke:var(--gg);stroke-width:1.6;stroke-dasharray:5 5}.go-sp .r{stroke:var(--sub);opacity:.55;stroke-width:1.8;stroke-dasharray:2 6}.go-sp i{position:absolute;width:11px;height:11px;margin:-5.5px;border-radius:50%;background:var(--acc);border:2px solid var(--solid)}.go-sp .tg{position:absolute;right:0;transform:translateY(-115%);font-size:.8em;font-weight:600;color:var(--gg)}
.go-wk{position:relative;display:flex;align-items:flex-end;gap:5px;height:58px}.go-wk.big{height:120px;gap:8px;margin-top:8px}.go-wk div{flex:1;height:100%;display:flex;align-items:flex-end}.go-wk i{width:100%;border-radius:4px;background:color-mix(in srgb,var(--sub) 38%,transparent)}.go-wk i.ok{background:var(--gg)}.go-wk i.now{background:var(--acc)}.go-wk>b{position:absolute;left:0;right:0;border-top:1.6px dashed var(--gg)}
.go-ax{display:flex;justify-content:space-between;margin-top:5px;color:var(--sub);font-size:.8em}
.go h4{margin:18px 0 6px;font-size:.93em;font-weight:600;color:var(--sub)}.go-hh{display:flex;align-items:center;justify-content:space-between;margin-top:18px}.go-hh h4{margin:0}
.go-st{display:flex;align-items:center;gap:11px;min-height:40px;padding:3px 4px 3px 8px;border-radius:10px}.go-st.n{background:color-mix(in srgb,var(--acc) 11%,transparent)}.go-st.n .tx{font-weight:600}.go-st .tx{flex:1;min-width:0;padding:4px 0;cursor:text;overflow-wrap:anywhere}.go-st .tx small{display:block;color:var(--sub);font-weight:400;font-size:.83em}.go-st.d .tx{color:var(--sub);text-decoration:line-through}.go-st .ac{display:flex;flex:none}.go-st .go-i{width:30px;height:30px}
@media(hover:hover){.go-st .ac{opacity:0;transition:opacity .12s}.go-st:hover .ac,.go-st:focus-within .ac{opacity:1}}
.go .go-in{display:block;width:100%;height:42px;box-sizing:border-box;padding:0 12px;border:1px solid var(--ln);border-radius:10px;background:var(--inp);color:var(--tx);font:inherit}.go textarea.go-in{height:auto;padding:9px 12px;resize:vertical}.go .go-in:focus{outline:2px solid var(--acc);outline-offset:-1px}.go select.go-in option{background:var(--solid);color:var(--tx)}.go .go-ns{margin-top:6px}.go .go-st .go-in{height:36px;flex:1}
.go-ms{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}.go-ms span{display:inline-flex;align-items:center;gap:5px;padding:3px 5px 3px 11px;border-radius:99px;background:var(--hov);color:var(--sub);font-size:.87em}.go-ms b{color:var(--tx)}.go-ms button{border:0;background:transparent;padding:4px;color:var(--sub);display:inline-flex;border-radius:50%}
.go-tr{display:flex;gap:12px;padding:6px 0;font-size:.93em}.go-tr span:first-child{width:54px;flex:none;color:var(--sub)}.go-tr span:nth-child(2){flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.go-tr b{font-weight:600;white-space:nowrap}
.go-hint{margin:8px 0;color:var(--sub);font-size:.9em}.go-end{margin-top:18px}.go-lnk{display:inline-flex;align-items:center;gap:6px;margin:16px 0 10px;padding:6px 4px;border:0;background:transparent;color:var(--sub)!important;font-size:.95em}
.go-e{display:flex;flex-direction:column;align-items:center;gap:8px;max-width:420px;margin:9vh auto;text-align:center;color:var(--sub)}.go-e svg{color:var(--acc)}.go-e>b{color:var(--tx);font-size:1.25em}.go-e .go-b{margin-top:10px}.go-e .go-b svg{color:inherit}
body:has(.go-dlg) #netpill{display:none}.go-ov{position:fixed;inset:0;z-index:7000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,22,33,.5)}.go-dlg{display:flex;flex-direction:column;width:min(540px,100%);max-height:calc(100dvh - 32px);border-radius:18px;background:var(--solid);box-shadow:0 18px 50px rgba(0,0,0,.3)}.go-dlg.in{animation:goin .18s ease-out}@keyframes goin{from{opacity:0;transform:translateY(10px)}}
.go-dt{display:flex;align-items:center;padding:16px 14px 6px 22px}.go-dt h3{flex:1;margin:0;font-size:1.35em;font-weight:700}.go-db{padding:0 22px 4px;overflow:auto}.go-df{display:flex;align-items:center;gap:9px;padding:14px 22px 18px;flex-wrap:wrap}.go-df>span{flex:1}.go-df .go-b{min-height:40px}.go-er{min-height:1.4em;margin-top:8px;color:#d13438;font-size:.93em}.dk .go-er{color:#ff9a94}
.go-l{display:block;margin-top:13px;color:var(--sub);font-size:.9em}.go-l .go-in{margin-top:5px;font-size:1.11em}
.go-op{display:flex;align-items:center;gap:12px;width:100%;margin-top:7px;padding:9px 14px;border:1px solid var(--ln);border-radius:12px;background:transparent;text-align:left;font-size:1em}.go-op:hover{background:var(--hov)}.go-op i{width:19px;height:19px;border:2px solid var(--sub);border-radius:50%;flex:none;box-sizing:border-box}.go-op.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 8%,transparent)}.go-op.on i{border:6px solid var(--acc)}.go-op span{color:var(--sub);font-size:.9em}.go-op b{display:block;color:var(--tx);font-size:1.1em;font-weight:600}
.go-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding-bottom:6px}.go-op+.go-g3,.go-op+.go-g1{padding-left:33px}.go-g3 .go-l{margin-top:8px}.go-g1{padding-bottom:6px}
.go-chs{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:8px}.go-chs button{min-height:36px;padding:0 13px;border:1px solid var(--ln);border-radius:99px;background:transparent;font-size:.93em}.go-chs button:hover{background:var(--hov)}.go-chs button.on{background:var(--acc);border-color:var(--acc);color:#fff}.go .go-chs .go-in{width:auto;height:36px;border-radius:99px}
.go-top{display:flex;align-items:center;gap:12px;margin:0 2px 14px}.go-top h1{font-size:1.75em;font-weight:700;letter-spacing:-.01em;margin:0 4px 0 0;line-height:1.2}.go-top>span{flex:1}.go-top>.go-b{min-height:40px}
.go-sg{display:inline-flex;padding:3px;border-radius:12px;background:var(--hov);border:1px solid var(--ln)}.go-sg button{min-height:34px;padding:0 15px;border:0;border-radius:9px;background:transparent;color:var(--sub);font-weight:600;font-size:.96em}.go-sg button.on{background:var(--solid);color:var(--tx);box-shadow:0 1px 3px rgba(0,0,0,.16)}
.go{--pp:#fbf9f4}.dk .go,.dk.go{--pp:#1b1f2b}.go-hero{border-radius:16px;overflow-x:auto;scrollbar-width:none}.go-hero::-webkit-scrollbar{display:none}
.go-stg{position:relative;width:100%;aspect-ratio:3.1/1;border-radius:16px;overflow:hidden;background:var(--pp);cursor:zoom-in;transition:aspect-ratio .35s}.go-hero.big .go-stg{aspect-ratio:16/7;cursor:zoom-out}.go-inn{position:absolute;left:0;right:0;top:50%;aspect-ratio:16/7;transform:translateY(-50%);background:var(--pp)}.go-inn img,.go-inn canvas,.go-stg.cut canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.go-inn img{opacity:.8;mix-blend-mode:multiply}.dk .go-inn img{filter:invert(1);mix-blend-mode:screen;opacity:.75}
.go-dw{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(13,minmax(0,1fr));align-items:end;padding:26px 0 11px;background:linear-gradient(transparent,rgba(20,24,40,.34))}.go-dw div{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:0 4px}.go-dw i{width:9px;height:9px;border-radius:50%;box-sizing:border-box;background:rgba(255,255,255,.28);border:1.5px solid rgba(255,255,255,.85)}.go-dw i.on{background:var(--c);border-color:#fff}.go-dw .n i{box-shadow:0 0 0 1.5px rgba(20,24,40,.75)}
.go-now{position:absolute;top:0;bottom:34px;width:0;border-left:2px dashed rgba(29,32,48,.42);pointer-events:none}.go-now b{position:absolute;top:10px;left:8px;padding:4px 10px;border-radius:8px;background:rgba(29,32,48,.88);color:#fff;font-size:.86em;font-weight:600;white-space:nowrap}.go-now.l b{left:auto;right:8px}
.go-cap{display:flex;align-items:center;gap:4px 12px;flex-wrap:wrap;min-height:44px;padding:7px 4px 5px}.go-cap b{font-size:1.12em}.go-cap span{color:var(--sub);flex:1 1 300px}.go-b.s{min-height:34px;padding:0 14px}
.go-pan{padding:16px 20px 18px;border:1px solid var(--ln);border-radius:16px;background:var(--card);box-shadow:var(--shadow)}.go-main{display:grid;grid-template-columns:270px minmax(0,1fr);gap:28px;align-items:start}.go h2{margin:0;font-size:1.2em;font-weight:600}
.go-wh{display:block;width:100%;max-width:300px;margin:0 auto;overflow:visible}.go-wh g{cursor:pointer;outline-offset:-2px}.go-wh g path{transition:opacity .2s}.go-wh g.dim path{opacity:.3}.go-wh g.dim path:first-of-type{opacity:.08}.go-wh .r{fill:none;stroke:var(--tx);stroke-width:2.5;stroke-linecap:round}.go-wh text{font-size:12px;fill:var(--sub);font-weight:500}.go-wh g.sel text{fill:var(--tx);font-weight:700}.go-whb p{margin:6px 0 0;color:var(--sub);font-size:.87em;text-align:center;line-height:1.35}
.go-hd{display:flex;align-items:baseline;gap:10px;min-height:32px}.go-hd>span{flex:1;color:var(--sub);font-size:.93em}
.go-g{border-bottom:1px solid var(--ln)}.go-g:last-child{border-bottom:0}.go-r{display:grid;grid-template-columns:32px minmax(0,1fr) 150px 40px;gap:12px;align-items:center;min-height:56px;padding:6px 0;cursor:pointer;border-radius:10px}.go-g.dn .go-r{opacity:.75}
.go .go-ic{flex:none;width:32px;height:32px;padding:0;border:0;border-radius:9px;display:flex;align-items:center;justify-content:center;background:var(--c);color:#fff!important}.go button.go-ic:hover{filter:brightness(1.12)}
.go-tx b,.go-tx>span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.go-tx b{font-weight:600;font-size:1.05em}.go-r:hover .go-tx b{color:var(--acc)}.go-tx>span{color:var(--sub);font-size:.93em}.go-tx em{font-style:normal;white-space:nowrap}.go-tx em.lt{color:#a85a08;font-weight:600}.dk .go-tx em.lt{color:#ffc27a}
.go-pr{display:flex;gap:4px;align-items:center;justify-content:flex-end;height:24px}.go-pr i{width:10px;height:10px;border-radius:50%;background:var(--ln);transition:background .3s}.go-pr i.on{background:var(--c)}.go-pr.ba{align-items:flex-end;gap:3px}.go-pr.ba i{border-radius:3px}.go-pr.ba i.h{background:color-mix(in srgb,var(--c) 42%,transparent)}.go-ln{position:relative;width:100%;height:8px;border-radius:9px;background:var(--ln);overflow:hidden}.go-ln::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--p);border-radius:9px;background:var(--c);transition:width .4s}
.go .go-do{width:40px;height:40px;padding:0;border:2px solid var(--c);border-radius:50%;display:flex;align-items:center;justify-content:center;background:transparent;color:var(--c);transition:background .15s,color .15s,transform .15s}.go .go-do:active{transform:scale(.92)}@media(hover:hover){.go .go-do:hover{background:var(--c);color:#fff}}.dk .go .go-do{color:color-mix(in srgb,var(--c) 65%,#fff)}
.go-det{padding:2px 0 16px 44px;animation:gode .2s ease-out}@keyframes gode{from{opacity:0;transform:translateY(-6px)}}.go-why{margin:0 0 8px;color:var(--sub)}.go-det .go-sp,.go-det .go-wk{--acc:var(--c);--gg:var(--c)}
.go-trl{position:relative;height:11.6em;margin-left:-44px}.go-trl svg{overflow:visible}.go-trl>svg{position:absolute;inset:0;width:100%;height:100%}.go-trl path{fill:none}.go-trl .a{stroke:var(--ln);stroke-width:5;stroke-linecap:round;stroke-dasharray:1 11}.go-trl .b{stroke:var(--c);stroke-width:5;stroke-linecap:round}.go-trl button{position:absolute;padding:0;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;gap:5px;color:var(--sub);font-size:.87em;line-height:1.25;text-align:center}.go-trl button span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;max-width:100%}.go-trl button i{width:2.3em;height:2.3em;border-radius:50%;box-sizing:border-box;border:2.5px solid var(--ln);background:var(--solid);display:flex;align-items:center;justify-content:center;color:#fff;flex:none;transition:transform .15s}.go-trl button:hover i{transform:scale(1.1)}.go-trl .d i{background:var(--c);border-color:var(--c)}.go-trl .n{color:var(--tx);font-weight:600}.go-trl .n i{border-color:var(--c);box-shadow:0 0 0 6px color-mix(in srgb,var(--c) 22%,transparent)}.go-trl em{position:absolute;color:var(--c)}
.go-sts .go-ck{border-color:var(--c)}.go-sts .go-ck.on{background:var(--c)}.go-sts .go-st{padding-left:4px}.go-sts .go-st.n{background:color-mix(in srgb,var(--c) 12%,transparent)}.go-nsr{display:flex;align-items:center;gap:6px;margin-top:6px}.go-nsr .go-in{flex:0 1 440px}.go .go-nsr .go-ns{margin:0}
.go-tm{max-width:560px}.go-act{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.go-lnk{min-height:44px;margin:0;width:100%}.go-lnk svg{transition:transform .2s}.go-lnk.o svg{transform:rotate(90deg)}.go-g+.go-lnk{border:0}
.go-e div{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.go .go-main .go-e{margin:4vh auto}
.go-rh{display:flex;align-items:center;gap:12px 18px;flex-wrap:wrap;margin-bottom:14px}.go-nv{display:flex;align-items:center;gap:4px}.go-nv b{min-width:150px;text-align:center;font-size:1.05em}.go-i:disabled{opacity:.3;pointer-events:none}
.go-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 36px;align-items:start}.go-two h2{margin:18px 0 4px}.go-two>div>h2:first-child{margin-top:0}.go-two.t{margin-top:20px}.go-stg.cut{aspect-ratio:16/9;cursor:default}.go-stg.cut .go-inn{inset:0;aspect-ratio:auto;transform:none;overflow:hidden}.go-stg.cut img{inset:auto;max-width:none}
.go-dl{display:flex;align-items:center;gap:11px;min-height:48px;padding:5px 0;border-bottom:1px solid var(--ln)}.go-dl .go-ic,.go-rt .go-ic{width:26px;height:26px;border-radius:7px}.go-dl div{flex:1;min-width:0}.go-dl b{display:block;font-weight:600}.go-dl div span{color:var(--sub);font-size:.93em}.go-dl em{font-style:normal;color:var(--sub);font-size:.93em;text-align:right}
.go-l.b{color:var(--tx);font-weight:600;font-size:1em;margin-top:16px}.go-l.b .go-in{font-weight:400;font-size:1em}.go-two>div>.go-l.b:first-child{margin-top:0}.go-prv{margin:14px 0;padding:11px 14px;border-radius:11px;background:var(--hov)}.go-prv:first-child{margin-top:0}.go-prv b{display:block;color:var(--sub);font-size:.87em;font-weight:500}
.go-rt{display:grid;grid-template-columns:26px 112px minmax(0,1fr) 20px 20px;gap:10px;align-items:center;min-height:42px}.go-rt label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.go-rt input{width:100%;height:32px;margin:0;accent-color:var(--c)}.go-rt b{text-align:right}.go-rt small{color:var(--sub);text-align:right;font-size:.87em}.go-rt.z input{opacity:.45}
.go-yr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.go-yr figure{margin:0}.go-yr .go-stg{aspect-ratio:16/7;cursor:default;border-radius:13px}.go-yr figcaption{display:flex;justify-content:space-between;gap:10px;padding-top:7px}.go-yr span{color:var(--sub)}
.go-chs button.s{display:inline-flex;align-items:center;gap:7px}.go-chs button.s i{width:10px;height:10px;border-radius:50%;background:var(--c)}.go-chs button.s.on{background:var(--c);border-color:var(--c)}.go-chs button.s.on i{background:#fff}
.go-sr{display:flex;align-items:center;gap:6px;margin-top:8px}.go-sr .go-ic{width:42px;height:42px;border-radius:11px;margin-right:4px}.go .go-sr .go-in{flex:1;min-width:0}.go-sr.f{margin-top:18px}.go-sr.f>span{flex:1;color:var(--sub);font-size:.9em}.go-sr.f>span b{display:block;color:var(--tx);font-size:1.1em}.go-sr.f>b{min-width:22px;text-align:center}.go-pk{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px;padding:10px;border-radius:12px;background:var(--hov)}.go-pk hr{width:100%;margin:2px 0;border:0;border-top:1px solid var(--ln)}.go-pk button{width:34px;height:34px;padding:0;border:0;border-radius:9px;background:transparent;display:flex;align-items:center;justify-content:center}.go-pk button:hover,.go-pk button.on{background:var(--solid);box-shadow:0 0 0 2px var(--acc)}.go-pk .c{background:var(--c)!important}.go-pk .c.on{box-shadow:0 0 0 2px var(--solid),0 0 0 4px var(--c)}
.go-fly{position:fixed;z-index:9000;width:20px;height:20px;margin:-10px;border-radius:50% 50% 50% 0;pointer-events:none}
.go-fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:30;width:58px;height:58px;padding:0;border:0;border-radius:50%;background:var(--acc);color:#fff!important;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.35)}
@media(max-width:760px){#go-root{padding:4px 12px 96px}.go-b{min-height:40px}.go-i{width:40px;height:40px}.go-st{min-height:46px}.go-st .go-i{width:36px;height:36px}.go-ov{padding:0;align-items:flex-end}.go-dlg{width:100%;max-height:94dvh;border-radius:20px 20px 0 0}.go-db{padding:0 16px 4px}.go-dt{padding:12px 8px 4px 16px}.go-df .go-b[data-a=goX]{display:none}.go-dh{align-items:center}.go-df{padding:12px 16px calc(14px + env(safe-area-inset-bottom))}.go-op+.go-g3,.go-op+.go-g1{padding-left:0}.go .go-in{font-size:16px}}
@media(max-width:1000px){.go-main{grid-template-columns:220px minmax(0,1fr);gap:20px}}
@media(max-width:760px){.go-top{margin:0 0 10px}.go-hero{margin:0 -12px;border-radius:0}.go-stg{border-radius:0}.go-hero .go-stg{width:560px;aspect-ratio:3.1/1}.go-hero.big .go-stg{width:600px}.go-dw{padding-bottom:8px}.go-dw div{gap:3px;padding:0 2px}.go-dw i{width:8px;height:8px}.go-dw .m i{width:6px;height:6px;border-width:1px}.go-now{bottom:26px}.go-cap{padding:7px 2px 9px}.go-cap span{flex-basis:100%;order:3;font-size:.93em}.go-cap .go-b{order:2;margin-left:auto}.go-pan{padding:10px 14px 12px}.go-main{grid-template-columns:minmax(0,1fr);gap:18px}.go-list{order:-1}.go-wh{max-width:270px}.go-r{grid-template-columns:34px minmax(0,1fr) 44px;row-gap:3px;padding:8px 0}.go-r .go-ic{width:34px;height:34px;grid-row:1/3}.go-r .go-do{width:44px;height:44px;grid-column:3;grid-row:1/3}.go-pr{grid-column:2;grid-row:2;justify-content:flex-start;height:13px}.go-pr:empty{display:none}.go-pr.ba{height:22px}.go-det{padding-left:0}.go-act .go-b{flex:1 1 auto}.go-two,.go-yr{grid-template-columns:minmax(0,1fr)}.go-yr{gap:14px}.go-stg.cut,.go-yr .go-stg{border-radius:13px}.go-rh .go-sg{flex:1}.go-rh .go-sg button{flex:1}.go-nv{width:100%;justify-content:space-between}.go-sr .go-i{width:36px}.go-top{gap:8px}.go-top>.go-b{padding:0 11px}.go-top .go-sg button{padding:0 12px}.go-tx>span{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.go-two.mo>div:last-child{order:-1}.go-two.mo>div:first-child{margin-top:14px}#go-root{padding-bottom:40px}}
@media(prefers-reduced-motion:reduce){.go *{animation:none!important;transition:none!important}}`;
    document.head.appendChild(s);
  }
  if (window.APP_CONFIG && APP_CONFIG.TEST) window.__glt = { G, meta: () => M, picture, sync, mergeI, mergeM, weeksUp, boot, events, setBase: (a, b) => { M.pic = { s: a, ms: b }; M.wk = {}; seen = null; draw(); } };
  return {
    html, layers: () => (G.dlg ? 1 : 0) + (mob() ? (G.tab === "r" ? 1 : 0) + (G.sel && G.tab === "g" ? 1 : 0) : 0),
    back() { if (G.dlg) { dlg(null); draw(); } else if (G.tab === "r") { G.tab = "g"; draw(); X.sync(); } else if (G.sel) A.goClose(); else return false; return true; }
  };
};
