/* «Цели» — личные цели трёх видов: steps «сделаю все шаги», num «дойду до числа», habit «занимаюсь регулярно» (часов в неделю).
   Грузится лениво (loadGoals в index.html). Хранение: одна строка user_settings, ключ goals:list (миграция не нужна) + кэш в localStorage.
   Экран: карточки «где я и что дальше» → подробности (на ПК справа, на телефоне отдельным экраном) → настройки цели в окне (карандаш).
   Время: запись журнала относится к цели, если в её темах (time_log.cat) есть метка «🎯 Название» (g.tg, задаётся при создании и не меняется при переименовании).
   Шаг можно отправить в задачи: s.tid — id задачи; выполнение синхронно в обе стороны (правда — у задачи).
   Стили — только с приставкой go- (gl- занято вкладкой «Цели» в аналитике weekplan.js). */
window.GOALS_INIT = function (X) {
  const { S, ic, esc, $, render, toast, mtopHTML, uid, todayISO, addDays, parseISO, pad2, acts } = X;
  const sbg = () => X.sb(), viewg = () => X.view(), mob = () => X.isMobile();
  const KEY = "mytasks_goals", DK = "goals:list";
  const G = { items: [], at: 0, uid: null, loaded: false, busy: false, fail: false, sel: null, dlg: null, es: null, showDone: false };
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

  /* ---------- хранение ---------- */
  function boot() {
    if (!S.user || G.uid === S.user.id) return;
    G.uid = S.user.id; const c = jg(KEY, null); if (c && c.u === G.uid) { G.items = c.items || []; G.at = c.at || 0; } else { G.items = []; G.at = 0; } G.items.forEach(tagOf); G.loaded = false;
  }
  const saveLocal = () => { if (G.uid) js(KEY, { u: G.uid, items: G.items, at: G.at }); };
  async function push() {
    const c = sbg(); if (!c || !S.user) return false;
    try { const r = await c.from("user_settings").upsert({ user_id: S.user.id, key: DK, data: { items: G.items, at: G.at }, updated_at: new Date().toISOString() }, { onConflict: "user_id,key" }); if (r.error) throw r.error; js(KEY + "_p", 0); return true; }
    catch (e) { js(KEY + "_p", 1); return false; }
  }
  let pt = 0;
  const put = () => { G.at = nowMs(); saveLocal(); js(KEY + "_p", 1); clearTimeout(pt); pt = setTimeout(push, 700); };
  async function load() {
    const c = sbg(); if (!c || !S.user || G.busy) return; G.busy = true;
    try {
      const r = await c.from("user_settings").select("data").eq("user_id", S.user.id).eq("key", DK).maybeSingle(); if (r.error) throw r.error;
      const d = r.data && r.data.data;
      if (d && Array.isArray(d.items) && (d.at || 0) > G.at && !jg(KEY + "_p", 0)) { G.items = d.items; G.items.forEach(tagOf); G.at = d.at || 0; saveLocal(); }
      else if (G.items.length && (!d || (d.at || 0) < G.at)) push();
      G.fail = false;
    } catch (e) { G.fail = true; }
    G.loaded = true; G.busy = false; if (viewg() === "goals") draw();
  }

  /* ---------- расчёты ---------- */
  let TI = null;   // записи журнала по меткам целей: один проход на отрисовку
  function tIndex() {
    const o = {}; for (const id in S.time_log) { const l = S.time_log[id]; if (!l || !l.cat || !l.start_at || !l.end_at || String(l.cat).indexOf("🎯") < 0) continue;
      const a = new Date(l.start_at), m = Math.round((new Date(l.end_at) - a) / 60000); if (!(m > 0)) continue;
      String(l.cat).split(",").forEach(x => { const k = x.trim().toLowerCase(); if (k) (o[k] = o[k] || []).push({ a, m, t: l.title || "" }); }); }
    Object.keys(o).forEach(k => o[k].sort((x, y) => y.a - x.a)); return o;
  }
  function spent(g) {
    const rows = (TI || (TI = tIndex()))[tagOf(g).toLowerCase()] || [], mon = monOf(todayISO()); let all = 0, wk = 0;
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
  function status(g) {   // {c: класс, t: подпись, h: подсказка, r: порядок в списке}
    const p = prog(g), d = daysLeft(g);
    if (g.done) return { c: "ok", t: "достигнута", r: 9 };
    if (g.k === "habit") { if (!g.h) return { c: "mid", t: "укажи часы", h: "Сколько часов в неделю хочешь заниматься", r: 1 }; if (d != null && d < 0) return { c: "late", t: "срок прошёл", r: 0 };
      const l = g.h * 60 - spent(g).wk; return l <= 0 ? { c: "ok", t: "неделя закрыта", h: "Норма этой недели выполнена", r: 3 } : { c: "mid", t: "ещё " + hm(Math.round(l)), h: "Столько осталось до нормы этой недели", r: 2 }; }
    if (p === 1) return { c: "ok", t: "можно закрывать", h: "Всё сделано: отметь цель достигнутой", r: 0 };
    if (d != null && d < 0) return { c: "late", t: "срок прошёл", r: 0 };
    if (p == null) return { c: "mid", t: g.k === "steps" ? "добавь шаги" : (g.n || {}).g == null ? "укажи число" : "нужен замер", r: 1 };
    const l = late(g, p); return l == null ? { c: "", t: "", r: 2 } : l ? { c: "late", t: "отстаёт", h: "Срока прошло заметно больше, чем сделано", r: 0 } : { c: "ok", t: "по плану", h: "Сделанное не отстаёт от пройденного срока", r: 2 };
  }
  const dueTxt = g => { const d = daysLeft(g); return d == null ? "без срока" : d < 0 ? "срок был " + dLong(g.due) : d === 0 ? "срок сегодня" : "до " + dLong(g.due); };
  function syncTasks() {   // шаг, отправленный в задачи: галочка общая
    let ch = false; G.items.forEach(g => (g.st || []).forEach(s => { const t = s.tid && S.tasks[s.tid]; if (t && !!t.done !== !!s.done) { s.done = t.done ? 1 : 0; ch = true; } })); if (ch) put();
  }
  /* вид цели по тексту: подсказка в окне новой цели, вручную всегда главнее */
  function guess(t) {
    let m = /(\d+(?:[.,]\d+)?)\s*(?:часов|часа|час|ч)\.?\s*(?:в|\/)\s*нед/i.exec(t); if (m) return { k: "habit", h: pn(m[1]) };
    if (/регулярно|кажд(ый|ую|ое)|ежедневн|раза? в недел|заниматься|тренир/i.test(t)) return { k: "habit" };
    m = /(?:^|\s)(?:до|накопить|собрать|отложить)\s+(\d[\d\s]*(?:[.,]\d+)?)\s*([^\s\d,.]{1,8})?/i.exec(t);
    if (m && !/^(янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек|год|г$|числ)/i.test(m[2] || "") && !(!m[2] && pn(m[1]) > 1999 && pn(m[1]) < 2100)) return { k: "num", g: pn(m[1]), u: m[2] || "" };
    return { k: "steps" };
  }
  const mk = (t, k) => ({ id: uid(), t, tg: mkTag(t), k: k || "steps", due: "", why: "", c: todayISO(), done: 0, st: [], n: { u: "", s: null, g: null, m: [] }, h: 0 });

  /* ---------- отрисовка ---------- */
  const btn = (a, t, x, cls) => '<button type="button" class="go-b' + (cls ? " " + cls : "") + '" data-a="' + a + '"' + (x || "") + ">" + t + "</button>";
  const ib = (a, icon, title, x, cls) => '<button type="button" class="go-i' + (cls ? " " + cls : "") + '" data-a="' + a + '" title="' + title + '" aria-label="' + title + '"' + (x || "") + ">" + ic(icon, 17) + "</button>";
  const gid = g => ' data-id="' + g.id + '"';
  const pill = s => s.t ? '<span class="go-pill ' + s.c + '"' + (s.h ? ' title="' + esc(s.h) + '"' : "") + ">" + esc(s.t) + "</span>" : "";
  const ckb = (g, s) => '<button type="button" class="go-ck' + (s.done ? " on" : "") + '" data-a="goStep"' + gid(g) + ' data-s="' + s.id + '" role="checkbox" aria-checked="' + !!s.done + '" aria-label="' + esc(s.t) + '">' + (s.done ? ic("check", 13) : "") + "</button>";
  function segs(g) { const s = g.st || [], d = s.filter(x => x.done).length; if (!s.length) return '<div class="go-seg"><i></i></div>'; if (s.length > 16) return '<div class="go-seg"><i class="p" style="--p:' + Math.round(d / s.length * 100) + '%"></i></div>'; return '<div class="go-seg">' + s.map((x, i) => '<i class="' + (i < d ? "on" : "") + '"></i>').join("") + "</div>"; }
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
  function mainHTML(g) {   // середина карточки: где я и что дальше
    if (g.k === "steps") { const s = nextStep(g), all = (g.st || []).length, d = all - (g.st || []).filter(x => !x.done).length;
      return (s ? '<div class="go-nx">' + ckb(g, s) + "<div><small>Следующий шаг</small><span>" + esc(s.t) + "</span></div></div>" : all ? '<div class="go-nx ok">' + ic("check", 18) + "<div>Все шаги сделаны</div></div>" : '<button type="button" class="go-nx add" data-a="goAddStep"' + gid(g) + ">" + ic("plus", 18) + "<div>Добавить первый шаг</div></button>") + segs(g)
        + '<div class="go-f"><span>' + (all ? d + " из " + all + " " + pl(all, "шага", "шагов", "шагов") : "шагов пока нет") + "</span><span>" + dueTxt(g) + "</span></div>"; }
    if (g.k === "num") { const n = g.n || {}, c = cur(g), left = c != null && n.g != null ? Math.abs(n.g - c) : null, ok = prog(g) === 1;
      return '<div class="go-num"><div class="go-big">' + (c == null ? "—" : esc(nf(c))) + "<small>" + esc(n.u || "") + '</small></div><div class="go-gr">' + spark(g) + '</div></div><div class="go-f"><span>' + (left == null ? "цель: " + (n.g == null ? "не указана" : esc(nf(n.g) + " " + (n.u || ""))) : ok ? "число достигнуто" : "осталось " + esc(nf(left) + (n.u ? " " + n.u : ""))) + " · " + dueTxt(g) + "</span>" + btn("goMeas", "+ Замер", gid(g)) + "</div>"; }
    const sp = spent(g), w = weeks(g, 9).slice(0, 8).filter(x => x.own), okw = w.filter(x => g.h && x.m >= g.h * 60).length;
    return '<div class="go-num"><div class="go-big">' + esc(nf(Math.round(sp.wk / 6) / 10)) + "<small>" + (g.h ? "из " + esc(nf(g.h)) + " ч" : "ч") + '</small></div><div class="go-gr">' + bars(g) + '</div></div><div class="go-f"><span>' + (!w.length ? "первая неделя" : "норма: " + okw + " " + pl(okw, "неделя", "недели", "недель") + " из " + w.length) + (g.due ? " · " + dueTxt(g) : "") + "</span>" + (X.jx() ? btn("goTime", "+ Время", gid(g)) : "") + "</div>";
  }
  function cardHTML(g) {
    const st = status(g);
    return '<div class="go-c' + (G.sel === g.id ? " sel" : "") + (g.done ? " dn" : "") + '" id="go-' + g.id + '" data-a="goOpen"' + gid(g) + ' role="button" tabindex="0" aria-label="' + esc(g.t) + '"><div class="go-h"><b>' + esc(g.t) + "</b>" + pill(st) + "</div>" + (g.done ? '<div class="go-f"><span>' + (g.done > 1 ? "достигнута " + dLong(dstr(new Date(g.done))) : "") + "</span></div>" : mainHTML(g)) + "</div>";
  }
  function stepHTML(g, s, nx) {
    const t = s.tid && S.tasks[s.tid], ed = G.es === s.id;
    return '<div class="go-st' + (s.done ? " d" : "") + (nx ? " n" : "") + '">' + ckb(g, s) + (ed ? '<input class="go-in" id="go-es" value="' + esc(s.t) + '" data-s="' + s.id + '"' + gid(g) + ">" : '<div class="tx" data-a="goEs"' + gid(g) + ' data-s="' + s.id + '" title="Нажми, чтобы изменить">' + esc(s.t) + (t && !s.done ? "<small>в задачах: " + esc((S.lists[t.list_id] || {}).name || "без списка") + (t.due ? ", до " + dShort(t.due) : "") + "</small>" : "") + "</div>")
      + (ed ? "" : '<div class="ac">' + (!s.done && !nx ? ib("goUp", "up", "Сделать следующим", gid(g) + ' data-s="' + s.id + '"') : "") + (!s.done && !t ? ib("goTask", "list", "Добавить в задачи", gid(g) + ' data-s="' + s.id + '"') : "") + ib("goDelS", "x", "Удалить шаг", gid(g) + ' data-s="' + s.id + '"') + "</div>") + "</div>";
  }
  function detHTML(g) {
    const sp = spent(g), st = status(g), n = g.n || {}, d = daysLeft(g), tile = (a, b) => "<div><b>" + a + "</b>" + b + "</div>";
    let k = "", b = "";
    if (g.k === "steps") { const s = g.st || [], dn = s.filter(x => x.done).length, nx = nextStep(g); k = tile(s.length ? dn + " из " + s.length : "0", "шагов сделано");
      b = "<h4>Шаги</h4>" + s.map(x => stepHTML(g, x, x === nx)).join("") + '<input class="go-in go-ns" id="go-ns" placeholder="Новый шаг и Enter" autocomplete="off" enterkeyhint="done"' + gid(g) + ">"; }
    else if (g.k === "num") { const c = cur(g), m = meas(g).reverse(); k = tile(c == null ? "—" : esc(nf(c) + (n.u ? " " + n.u : "")), "сейчас" + (n.s != null ? ", было " + esc(nf(n.s)) : ""));
      b = '<div class="go-hh"><h4>Путь к цели</h4>' + btn("goMeas", "+ Замер", gid(g)) + "</div>" + spark(g, true) + (m.length ? '<div class="go-ms">' + m.slice(0, 12).map(x => "<span><b>" + esc(nf(x.v)) + "</b> " + dShort(x.d) + '<button type="button" data-a="goDelM"' + gid(g) + ' data-d="' + x.d + '" title="Удалить замер" aria-label="Удалить замер">' + ic("x", 12) + "</button></span>").join("") + "</div>" : '<p class="go-hint">Замеров пока нет. Внеси первый, и появится график.</p>'); }
    else { k = tile(esc(nf(Math.round(sp.wk / 6) / 10)) + " ч", g.h ? "из " + esc(nf(g.h)) + " на этой неделе" : "на этой неделе"); b = "<h4>Последние 8 недель</h4>" + bars(g, true); }
    k += tile(d == null ? "—" : d < 0 ? "прошёл" : d === 0 ? "сегодня" : d + " " + pl(d, "день", "дня", "дней"), d == null ? "без срока" : d < 0 ? "срок " + dShort(g.due) : "до " + dShort(g.due)) + tile(hm(sp.all), "потрачено всего");
    const rows = sp.rows.slice(0, 6).map(r => '<div class="go-tr"><span>' + dShort(dstr(r.a)) + "</span><span>" + esc(r.t || g.t) + "</span><b>" + hm(r.m) + "</b></div>").join("");
    return '<aside class="go-det" id="go-det"><div class="go-dh">' + "<b>" + esc(g.t) + "</b>" + ib("goEdit", "pen", "Изменить цель", gid(g)) + (mob() ? "" : ib("goClose", "x", "Закрыть")) + "</div>" + (st.t ? '<div class="go-pl">' + pill(st) + "</div>" : "") + (g.why ? '<p class="go-why">' + esc(g.why) + "</p>" : "")
      + '<div class="go-kv">' + k + "</div>" + b + '<div class="go-hh"><h4>Время по цели</h4>' + (X.jx() ? btn("goTime", "+ Время", gid(g)) : "") + "</div>" + (rows || '<p class="go-hint">Записей пока нет. Добавь здесь или выбери цель в окне «Что делал?» на телефоне.</p>')
      + '<div class="go-end">' + (g.done ? btn("goDone", "Вернуть в работу", gid(g)) : btn("goDone", ic("check", 16) + "Цель достигнута", gid(g), "ok")) + "</div></aside>";
  }
  function inner() {
    TI = null; syncTasks(); const act = G.items.map((g, i) => ({ g, i, r: g.done ? 9 : status(g).r })).filter(x => !x.g.done).sort((a, b) => a.r - b.r || ((a.g.due || "9") < (b.g.due || "9") ? -1 : (a.g.due || "9") > (b.g.due || "9") ? 1 : a.i - b.i)).map(x => x.g), dn = G.items.filter(g => g.done);
    const sel = G.sel && find(G.sel); if (G.sel && !sel) G.sel = null;
    if (sel && mob()) return detHTML(sel);
    const lt = act.filter(g => status(g).c === "late").length, wk = act.reduce((q, g) => q + spent(g).wk, 0);
    const sum = !G.items.length ? "" : act.length + " в работе" + (lt ? ", <b>" + lt + " " + pl(lt, "отстаёт", "отстают", "отстают") + "</b>" : "") + (wk ? " · на этой неделе " + hm(wk) : "");
    let h = '<div class="go-top">' + (mob() ? "" : "<h1>Цели</h1>") + "<span>" + sum + "</span>" + (mob() || !G.items.length ? "" : btn("goNew", ic("plus", 18) + "Новая цель", "", "p")) + "</div>";
    if (G.fail) h += '<p class="go-hint">Нет связи с базой: цели сохранены на этом устройстве и отправятся, когда появится сеть.</p>';
    if (!G.items.length) h += '<div class="go-e">' + ic("target", 40) + "<b>Целей пока нет</b><span>Напиши, чего хочешь добиться, а приложение покажет, где ты и что делать дальше.</span>" + btn("goNew", ic("plus", 18) + "Новая цель", "", "p") + "</div>";
    else h += '<div class="go-lay' + (sel ? " two" : "") + '"><div><div class="go-gr2">' + act.map(cardHTML).join("") + "</div>" + (act.length ? "" : '<p class="go-hint">Все цели достигнуты.</p>') + (dn.length ? '<button type="button" class="go-lnk" data-a="goShow" aria-expanded="' + G.showDone + '">' + ic(G.showDone ? "chevd" : "chevr", 16) + "Достигнуто: " + dn.length + "</button>" + (G.showDone ? '<div class="go-gr2">' + dn.map(cardHTML).join("") + "</div>" : "") : "") + "</div>" + (sel ? detHTML(sel) : "") + "</div>";
    return h + (mob() && G.items.length ? '<button type="button" class="go-fab" data-a="goNew" title="Новая цель" aria-label="Новая цель">' + ic("plus", 28) + "</button>" : "");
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
  const dueHTML = f => '<div class="go-chs">' + DQ.map(q => '<button type="button" class="' + (f.due === addDays(todayISO(), q[1]) ? "on" : "") + '" data-a="goDq" data-n="' + q[1] + '">' + q[0] + "</button>").join("") + '<button type="button" class="' + (f.due ? "" : "on") + '" data-a="goDq" data-n="0">Без срока</button><input class="go-in" type="date" id="go-fd" data-f="due" value="' + esc(f.due) + '" aria-label="Дата"></div>';
  const dayTxt = f => { const m = durMin(f.m); if (!m) return "Например: 45, 1:30 или 1,5 ч"; const e = new Date(f.d + "T" + (f.e || "00:00")), a = new Date(e - m * 60000); return "Запишу " + hm(m) + ": с " + pad2(a.getHours()) + ":" + pad2(a.getMinutes()) + " до " + (f.e || "00:00"); };
  function durMin(v) { v = clean(v).toLowerCase(); let m; if (!v) return 0; if ((m = /^(\d{1,2}):(\d{2})$/.exec(v))) return +m[1] * 60 + +m[2]; if ((m = /^(\d+(?:[.,]\d+)?)\s*ч\S*(?:\s*(\d+)\s*м?\S*)?$/.exec(v))) return Math.round(pn(m[1]) * 60) + (+m[2] || 0); if ((m = /^(\d+)\s*м\S*$/.exec(v))) return +m[1]; if (/^\d+[.,]\d+$/.test(v)) return Math.round(pn(v) * 60); if (/^\d+$/.test(v)) return +v <= 8 ? +v * 60 : +v; return 0; }
  function dlgHTML() {
    const D = G.dlg; if (!D) return ""; const f = D.f, g = D.id && find(D.id); let t = "", b = "", ok = "Сохранить", ex = "";
    if (D.type === "goal") { t = D.id ? "Изменить цель" : "Новая цель"; ok = D.id ? "Сохранить" : "Создать цель";
      b = fld("Чего хочу добиться", "go-ft", f.t, ' placeholder="Снизить вес до 88 кг" data-f="t"') + '<div class="go-l">Как пойму, что получилось</div><div id="go-kind" role="radiogroup">' + kindHTML(f) + '</div><div class="go-l">К какому сроку</div><div id="go-due">' + dueHTML(f) + "</div>" + fld("Зачем мне это (необязательно)", "go-fw", f.why, ' placeholder="одной строкой, для себя" data-f="why"');
      ex = D.id ? btn("goDel", "Удалить цель", gid(g), "dg") : btn("goBulk", "Вставить списком", "", "tx"); }
    else if (D.type === "bulk") { t = "Несколько целей сразу"; ok = "Добавить все"; b = '<label class="go-l">По одной цели в строке<textarea class="go-in" id="go-fb" rows="8" data-f="b" placeholder="Пройти обследование&#10;Снизить вес до 88 кг&#10;Английский 4 часа в неделю">' + esc(f.b) + '</textarea></label><p class="go-hint">Вид цели определится по тексту, поправить можно карандашом.</p>'; }
    else if (D.type === "num") { const c = cur(g); t = "Новый замер"; ok = "Записать"; b = '<p class="go-hint">' + esc(g.t) + '</p><div class="go-g3">' + fld("Значение" + (g.n.u ? ", " + esc(g.n.u) : ""), "go-fv", f.v, ' inputmode="decimal" data-f="v" placeholder="' + (c == null ? "" : esc(nf(c))) + '"') + fld("День", "go-fd2", f.d, ' type="date" data-f="d" max="' + todayISO() + '"') + "</div>"; }
    else if (D.type === "time") { t = "Время по цели"; ok = "Записать в журнал"; b = '<p class="go-hint">' + esc(g.t) + "</p>" + fld("Что делал (необязательно)", "go-fx", f.x, ' data-f="x"') + '<div class="go-g3">' + fld("Сколько", "go-fm", f.m, ' data-f="m" placeholder="1:30"') + fld("Закончил в", "go-fe", f.e, ' type="time" data-f="e"') + fld("День", "go-fd3", f.d, ' type="date" data-f="d" max="' + todayISO() + '"') + '</div><div class="go-chs">' + [["15 мин", "15"], ["30 мин", "30"], ["1 час", "1:00"], ["1,5 часа", "1:30"], ["2 часа", "2:00"]].map(q => '<button type="button" data-a="goM" data-v="' + q[1] + '">' + q[0] + "</button>").join("") + '</div><p class="go-hint" id="go-mt">' + dayTxt(f) + "</p>"; }
    else { const ls = Object.values(S.lists).filter(l => l.group_name !== X.arch).sort((a, c) => (a.position || 0) - (c.position || 0)); t = "Шаг в задачи"; ok = "Добавить в задачи";
      b = fld("Задача", "go-kt", f.t, ' data-f="t"') + '<label class="go-l">Список<select class="go-in" id="go-kl" data-f="l"><option value="">Без списка</option>' + ls.map(l => '<option value="' + l.id + '"' + (l.id === f.l ? " selected" : "") + ">" + esc(l.name) + "</option>").join("") + '</select></label><div class="go-l">Срок</div><div class="go-chs" id="go-due">' + taskDue(f) + '</div><p class="go-hint">Отметишь задачу — шаг тоже отметится, и наоборот.</p>'; }
    return '<div class="go-ov" data-a="goBk"><form class="go-dlg' + (D.fresh ? " in" : "") + '" role="dialog" aria-modal="true" aria-label="' + t + '" data-a="goNop" autocomplete="off"><div class="go-dt"><h3>' + t + "</h3>" + ib("goX", "x", "Закрыть") + '</div><div class="go-db">' + b + '<div class="go-er" id="go-er" role="alert"></div></div><div class="go-df">' + ex + '<span></span>' + btn("goX", "Отмена") + btn("goOk", ok, "", "p") + "</div></form></div>";
  }
  const taskDue = f => [["Сегодня", 0], ["Завтра", 1], ["Через неделю", 7]].map(q => '<button type="button" class="' + (f.d === addDays(todayISO(), q[1]) ? "on" : "") + '" data-a="goTd" data-n="' + q[1] + '">' + q[0] + "</button>").join("") + '<button type="button" class="' + (f.d ? "" : "on") + '" data-a="goTd" data-n="">Без срока</button><input class="go-in" type="date" id="go-kd" data-f="d" value="' + esc(f.d) + '" aria-label="Дата">';
  function html(vi) {
    boot(); if (!G.loaded && !G.busy) setTimeout(load, 0); styles();
    return '<div id="main" class="pane" style="flex:1">' + (G.sel && mob() ? mtopHTML(vi, 1, "").replace('data-a="menu"', 'data-a="goClose" aria-label="К списку целей"') : mtopHTML(vi, 1, "")) + '<div class="scroll" id="list"><div class="go" id="go-root">' + inner() + '</div></div><div class="go" id="go-dl">' + dlgHTML() + "</div></div>";
  }
  function draw() {   // перерисовка только раздела, без всего приложения
    if (viewg() !== "goals") return; const r = $("go-root"); if (!r) { render(); return; } const a = document.activeElement, id = a && a.id && r.contains(a) ? a.id : null, v = id && a.value; r.innerHTML = inner(); const n = id && $(id); if (n) { n.value = v; n.focus({ preventScroll: true }); }
  }
  const full = () => mob() ? render() : draw();   // на телефоне меняется и шапка (стрелка «назад»)
  function dlg(o, focus) { G.dlg = o; const w = $("go-dl"); if (!w) return; if (o) o.fresh = 1; w.innerHTML = dlgHTML(); if (o) { o.fresh = 0; const e = focus && $(focus); if (e) { e.focus(); if (e.select && e.type !== "date") e.select(); } } X.sync(); }
  const err = (t, id) => { const e = $("go-er"); if (e) e.textContent = t; const i = id && $(id); if (i) i.focus(); };

  /* ---------- действия ---------- */
  const stp = a => { const g = find(a.dataset.id); return [g, g && (g.st || []).find(s => s.id === a.dataset.s)]; };
  const mv = () => { const l = $("list"); if (l) l.scrollTop = 0; };
  let backTop = 0;
  function saveGoal() {
    const D = G.dlg, f = D.f, t = clean(f.t); if (!t) { err("Напиши, чего хочешь добиться", "go-ft"); return; } const s = pn(f.s), z = pn(f.g), h = pn(f.h);
    if (f.k === "num" && z == null) { err("Укажи число, до которого надо дойти", "go-fg"); return; } if (f.k === "num" && s != null && s === z) { err("«" + (D.id ? "Было" : "Сейчас") + "» и «Надо» совпадают", "go-fs"); return; } if (f.k === "habit" && !(h > 0)) { err("Укажи, сколько часов в неделю", "go-fh"); return; }
    let g = D.id && find(D.id); const nw = !g; if (nw) { g = mk(t, f.k); G.items.unshift(g); }
    g.t = t; g.k = f.k; g.due = f.due || ""; g.why = clean(f.why); g.n = g.n || { u: "", s: null, g: null, m: [] };
    if (f.k === "num") { g.n.s = s; g.n.g = z; g.n.u = clean(f.u); if (nw && s != null) g.n.m = [{ d: todayISO(), v: s }]; } if (f.k === "habit") g.h = h;
    if (nw && f.k === "steps") g.st = lines(f.st).map(x => ({ id: uid(), t: x, done: 0 }));
    put(); dlg(null); if (nw && f.k === "steps" && !g.st.length) { G.sel = g.id; full(); mv(); const i = $("go-ns"); if (i) i.focus(); } else draw(); toast(nw ? "Цель создана" : "Сохранено");
  }
  const lines = v => String(v || "").split("\n").map(x => clean(x.replace(/^\s*(?:[-–—*•]|\d+[.)])\s*/, ""))).filter(Boolean);
  const okBy = {
    goal: saveGoal,
    bulk() { const l = lines(G.dlg.f.b); if (!l.length) { err("Список пустой", "go-fb"); return; } l.slice().reverse().forEach(t => { const q = guess(t), g = mk(t, q.k); if (q.k === "num") { g.n.g = q.g; g.n.u = q.u; } if (q.h) g.h = q.h; G.items.unshift(g); }); put(); dlg(null); draw(); toast("Добавлено целей: " + l.length); },
    num() { const D = G.dlg, g = find(D.id), v = pn(D.f.v), d = D.f.d || todayISO(); if (v == null) { err("Впиши число", "go-fv"); return; } g.n.m = (g.n.m || []).filter(x => x.d !== d); g.n.m.push({ d, v }); if (g.n.s == null) g.n.s = v; put(); dlg(null); draw(); toast(prog(g) === 1 ? "Число достигнуто!" : "Замер записан"); },
    time() { const D = G.dlg, g = find(D.id), f = D.f, m = durMin(f.m); if (!m) { err("Не понял, сколько: 45, 1:30 или 1,5 ч", "go-fm"); return; } if (m > 960) { err("Слишком много для одной записи", "go-fm"); return; } const e = new Date((f.d || todayISO()) + "T" + (f.e || "12:00")); if (e - Date.now() > 60000) { err("Это время ещё не наступило", "go-fe"); return; }
      const l = X.addLog(Object.assign({ title: clean(f.x) || g.t, kind: "t", start_at: new Date(e - m * 60000).toISOString(), end_at: e.toISOString(), cat: tagOf(g) }, X.jv() ? { val: "u" } : {})); dlg(null); draw(); toast("Записано в журнал: " + hm(m), { buttons: [["Вернуть", () => { X.delLog(l.id); draw(); }]] }); },
    task() { const D = G.dlg, g = find(D.id), s = (g.st || []).find(x => x.id === D.s), t = clean(D.f.t); if (!t) { err("Напиши задачу", "go-kt"); return; } js("mytasks_goals_l", D.f.l || ""); const k = X.addTask({ title: t, list_id: D.f.l || null, due: D.f.d || null, note: "Цель: " + g.t }); s.tid = k.id; put(); dlg(null); render(); toast("Добавлено в задачи"); }
  };
  const openDlg = (g) => { const n = g && g.n || {}; dlg({ type: "goal", id: g ? g.id : null, man: !!g, f: g ? { id: g.id, t: g.t, k: g.k, s: n.s == null ? "" : nf(n.s), g: n.g == null ? "" : nf(n.g), u: n.u || "", h: g.h ? nf(g.h) : "", due: g.due || "", why: g.why || "", st: "" } : { t: "", k: "steps", s: "", g: "", u: "", h: "", due: "", why: "", st: "" } }, "go-ft"); };
  const A = {
    goNew() { openDlg(null); }, goEdit(a) { openDlg(find(a.dataset.id)); }, goBulk() { dlg({ type: "bulk", f: { b: "" } }, "go-fb"); },
    goX() { dlg(null); }, goNop() {}, goBk(a, e) { if (e && e.target !== a) return; dlg(null); }, goOk() { if (G.dlg) okBy[G.dlg.type](); },
    goOpen(a) { const id = a.dataset.id; if (!mob() && G.sel === id) G.sel = null; else { const l = $("list"); backTop = l ? l.scrollTop : 0; G.sel = id; } G.es = null; full(); if (mob()) mv(); X.sync(); },
    goClose() { G.sel = null; G.es = null; full(); if (mob()) { const l = $("list"); if (l) l.scrollTop = backTop; } X.sync(); },
    goShow() { G.showDone = !G.showDone; draw(); },
    goStep(a) { const [g, s] = stp(a); if (!s) return; const t = s.tid && S.tasks[s.tid]; s.done = s.done ? 0 : 1; if (t && !!t.done !== !!s.done) X.toggleDone(t.id); put(); draw(); if (s.done && prog(g) === 1) toast("Все шаги сделаны"); },
    goAddStep(a) { G.sel = a.dataset.id; full(); if (mob()) mv(); X.sync(); const i = $("go-ns"); if (i) i.focus(); },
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
    goDone(a) { const g = find(a.dataset.id); if (!g) return; g.done = g.done ? 0 : nowMs(); if (g.done && G.sel === g.id) G.sel = null; put(); full(); X.sync(); toast(g.done ? "Цель достигнута" : "Вернул в работу", g.done ? { buttons: [["Вернуть", () => { g.done = 0; put(); draw(); }]] } : undefined); },
    goDel(a) { const g = find(a.dataset.id); if (!g || !confirm("Удалить цель «" + g.t + "»? Записи журнала и задачи останутся.")) return; G.items = G.items.filter(x => x !== g); if (G.sel === g.id) G.sel = null; put(); dlg(null); full(); toast("Цель удалена"); }
  };
  Object.assign(acts, A);

  const on = () => viewg() === "goals";
  document.addEventListener("input", e => {
    const el = e.target, k = el && el.dataset && el.dataset.f, D = G.dlg; if (!k || !D || !on()) return; D.f[k] = el.value; const er = $("go-er"); if (er) er.textContent = "";
    if (D.type === "time") $("go-mt").textContent = dayTxt(D.f);
    if (D.type === "goal" && k === "t" && !D.man) { const q = guess(el.value), f = D.f; if (q.k !== f.k || q.k !== "steps") { f.k = q.k; if (q.k === "num") { f.g = q.g == null ? "" : nf(q.g); f.u = q.u || ""; } if (q.h) f.h = nf(q.h); $("go-kind").innerHTML = kindHTML(f); } }
    else if (D.type === "goal" && /^(s|g|u|h)$/.test(k)) D.man = true;
  });
  document.addEventListener("change", e => { const el = e.target, D = G.dlg; if (!on() || !el) return; if (D && el.dataset && el.dataset.f) { D.f[el.dataset.f] = el.value; if (el.id === "go-fd") $("go-due").innerHTML = dueHTML(D.f); if (el.id === "go-kd") $("go-due").innerHTML = taskDue(D.f); } });
  document.addEventListener("submit", e => { if (e.target.classList && e.target.classList.contains("go-dlg")) e.preventDefault(); });
  const saveEs = i => { const [g, s] = stp(i), v = clean(i.value); G.es = null; if (s && v && v !== s.t) { s.t = v; put(); } draw(); };
  document.addEventListener("focusout", e => { if (on() && e.target.id === "go-es" && G.es) { const i = e.target; setTimeout(() => { if (G.es && document.activeElement !== $("go-es")) saveEs(i); }, 0); } });
  document.addEventListener("keydown", e => {
    if (!on() || !e.target) return; const t = e.target, id = t.id || "";
    if (e.key === "Escape") { if (id === "go-es") { G.es = null; draw(); } else if (G.dlg) dlg(null); else if (G.sel && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !document.querySelector(".pop,.ovl")) A.goClose(); else return; e.preventDefault(); e.stopPropagation(); return; }
    if (e.key === "Tab" && G.dlg) { const f = [...document.querySelectorAll(".go-dlg button,.go-dlg input,.go-dlg textarea,.go-dlg select")], i = f.indexOf(t); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (e.key !== "Enter" || e.shiftKey) { if (e.key === " " && t.classList && t.classList.contains("go-c")) { e.preventDefault(); A.goOpen(t); } return; }
    if (G.dlg && t.tagName !== "BUTTON" && t.tagName !== "TEXTAREA" && t.closest(".go-dlg")) { e.preventDefault(); A.goOk(); }
    else if (id === "go-ns") { e.preventDefault(); const g = find(t.dataset.id), v = clean(t.value); if (!g || !v) return; (g.st = g.st || []).push({ id: uid(), t: v, done: 0 }); t.value = ""; put(); draw(); const i = $("go-ns"); if (i) i.scrollIntoView({ block: "nearest" }); }
    else if (id === "go-es") { e.preventDefault(); saveEs(t); }
    else if (t.classList && t.classList.contains("go-c")) { e.preventDefault(); A.goOpen(t); }
  }, true);
  window.addEventListener("online", () => { if (jg(KEY + "_p", 0)) push(); });

  let st = false;
  function styles() {
    if (st) return; st = true; const s = document.createElement("style");
    s.textContent = `.go{--gg:#1f9d62;font-size:calc(15px*var(--z,1));line-height:1.4;color:var(--tx)}#go-root{max-width:1320px;margin:0 auto;padding:18px 4px 40px}
.go button{font-family:inherit;color:inherit;cursor:pointer}.go :focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.go-top{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:0 2px 16px}.go-top h1{font-size:1.75em;font-weight:700;letter-spacing:-.01em;margin:0;line-height:1.2}.go-top>span{flex:1;color:var(--sub)}.go-top>span b{color:#b4640a;font-weight:600}.dk .go-top>span b{color:#ffc27a}
.go-b{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:34px;padding:0 13px;border:1px solid var(--ln);border-radius:10px;background:var(--card);font-size:.93em;font-weight:600;white-space:nowrap;transition:background .15s,filter .15s}.go-b:hover{background:var(--hov)}.go-b.p{min-height:40px;padding:0 17px;background:var(--acc);border-color:var(--acc);color:#fff}.go-b.p:hover{filter:brightness(1.08)}.go-b.ok{min-height:40px;color:#17774a;border-color:rgba(31,157,98,.45);background:rgba(31,157,98,.1)}.dk .go-b.ok{color:#8fe3b8}.go-b.dg{color:#d13438;border-color:transparent;background:transparent}.dk .go-b.dg{color:#ff9a94}.go-b.tx{color:var(--acc);border-color:transparent;background:transparent;padding:0 6px}
.go-i{width:34px;height:34px;padding:0;border:0;border-radius:9px;background:transparent;color:var(--sub)!important;display:inline-flex;align-items:center;justify-content:center;flex:none}.go-i:hover{background:var(--hov);color:var(--tx)!important}
.go-lay.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(340px,400px);gap:16px;align-items:start}.go-gr2{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:14px}
.go-c{display:flex;flex-direction:column;gap:12px;min-height:178px;min-width:0;padding:16px 18px;border:1px solid var(--ln);border-radius:16px;background:var(--card);box-shadow:var(--shadow);cursor:pointer;transition:border-color .15s}.go-c:hover{border-color:color-mix(in srgb,var(--acc) 55%,transparent)}.go-c.sel{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.go-c.dn{min-height:0;opacity:.8}
.go-h{display:flex;align-items:flex-start;gap:10px}.go-h>b{flex:1;min-width:0;font-size:1.12em;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.go-pill{flex:none;padding:3px 10px;border-radius:99px;font-size:.83em;font-weight:600;white-space:nowrap}.go-pill.ok{background:rgba(31,157,98,.15);color:#17774a}.go-pill.late{background:rgba(230,140,30,.18);color:#96560a}.go-pill.mid{background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--hd)}.dk .go-pill.ok{color:#8fe3b8}.dk .go-pill.late{color:#ffc27a}
.go-nx{display:flex;align-items:center;gap:11px;width:100%;padding:9px 12px;border:0;border-radius:11px;background:var(--hov);text-align:left;font-size:1em;font-weight:500}.go-nx>div{min-width:0}.go-nx span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.go-nx small{display:block;color:var(--sub);font-size:.83em;font-weight:400}.go-nx.add{color:var(--acc)}.go-nx.ok svg{color:var(--gg)}
.go-ck{position:relative;width:22px;height:22px;padding:0;border:2px solid var(--acc);border-radius:50%;background:transparent;color:#fff!important;display:inline-flex;align-items:center;justify-content:center;flex:none;transition:background .15s}.go-ck::after{content:"";position:absolute;inset:-11px}.go-ck:hover{background:color-mix(in srgb,var(--acc) 18%,transparent)}.go-ck.on{background:var(--gg);border-color:var(--gg)}
.go-seg{display:flex;gap:4px}.go-seg i{flex:1;height:7px;border-radius:4px;background:var(--ln)}.go-seg i.on{background:var(--gg)}.go-seg i.p{background:linear-gradient(90deg,var(--gg) var(--p),var(--ln) var(--p))}
.go-f{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:auto;color:var(--sub);font-size:.9em}
.go-num{display:flex;align-items:center;gap:18px}.go-big{font-size:2.2em;font-weight:700;line-height:1;white-space:nowrap;font-variant-numeric:tabular-nums}.go-big small{margin-left:5px;font-size:.45em;font-weight:500;color:var(--sub)}.go-gr{flex:1;min-width:0}
.go-sp{position:relative;height:58px;margin-right:6px}.go-sp.big{height:130px;margin:6px 6px 0 0}.go-sp svg{width:100%;height:100%;display:block;overflow:visible}.go-sp path{fill:none;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}.go-sp .l{stroke:var(--acc);stroke-width:2.6}.go-sp .g{stroke:var(--gg);stroke-width:1.6;stroke-dasharray:5 5}.go-sp .r{stroke:var(--sub);opacity:.55;stroke-width:1.8;stroke-dasharray:2 6}.go-sp i{position:absolute;width:11px;height:11px;margin:-5.5px;border-radius:50%;background:var(--acc);border:2px solid var(--solid)}.go-sp .tg{position:absolute;right:0;transform:translateY(-115%);font-size:.8em;font-weight:600;color:var(--gg)}
.go-wk{position:relative;display:flex;align-items:flex-end;gap:5px;height:58px}.go-wk.big{height:120px;gap:8px;margin-top:8px}.go-wk div{flex:1;height:100%;display:flex;align-items:flex-end}.go-wk i{width:100%;border-radius:4px;background:color-mix(in srgb,var(--sub) 38%,transparent)}.go-wk i.ok{background:var(--gg)}.go-wk i.now{background:var(--acc)}.go-wk>b{position:absolute;left:0;right:0;border-top:1.6px dashed var(--gg)}
.go-ax{display:flex;justify-content:space-between;margin-top:5px;color:var(--sub);font-size:.8em}
.go-det{min-width:0;padding:18px 20px;border:1px solid var(--ln);border-radius:16px;background:var(--card);box-shadow:var(--shadow)}.go-dh{display:flex;align-items:flex-start;gap:4px}.go-dh>b{flex:1;min-width:0;padding-top:3px;font-size:1.28em;line-height:1.3;overflow-wrap:anywhere}.go-pl{margin-top:6px}.go-why{margin:8px 0 0;color:var(--sub)}
.go-kv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:14px}.go-kv div{padding:9px 11px;border-radius:11px;background:var(--hov);color:var(--sub);font-size:.83em;line-height:1.35}.go-kv b{display:block;color:var(--tx);font-size:1.25em;line-height:1.3}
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
.go-fab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:30;width:58px;height:58px;padding:0;border:0;border-radius:50%;background:var(--acc);color:#fff!important;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.35)}
@media(max-width:1150px){.go-lay.two{grid-template-columns:minmax(0,1fr) 340px}}
@media(max-width:760px){#go-root{padding:4px 12px 96px}.go-top{margin:0 2px 12px}.go-c{min-height:0}.go-det{padding:2px 2px 0;border:0;background:transparent;box-shadow:none}.go-kv div{padding:9px}.go-b{min-height:40px}.go-i{width:40px;height:40px}.go-st{min-height:46px}.go-st .go-i{width:36px;height:36px}.go-ov{padding:0;align-items:flex-end}.go-dlg{width:100%;max-height:94dvh;border-radius:20px 20px 0 0}.go-db{padding:0 16px 4px}.go-dt{padding:12px 8px 4px 16px}.go-df .go-b[data-a=goX]{display:none}.go-dh{align-items:center}.go-df{padding:12px 16px calc(14px + env(safe-area-inset-bottom))}.go-op+.go-g3,.go-op+.go-g1{padding-left:0}.go .go-in{font-size:16px}}
@media(prefers-reduced-motion:reduce){.go *{animation:none!important;transition:none!important}}`;
    document.head.appendChild(s);
  }
  return { html, layers: () => (G.dlg ? 1 : 0) + (G.sel && mob() ? 1 : 0), back() { if (G.dlg) dlg(null); else if (G.sel) A.goClose(); else return false; return true; } };
};
