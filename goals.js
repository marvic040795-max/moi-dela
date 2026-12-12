/* «Цели» — личные цели лозунгами трёх видов: «Шаги» (набор действий), «Число» (к дате: вес и т.п., замеры), «Привычка» (часов в неделю).
   Грузится лениво (loadGoals в index.html). Хранение: одна строка user_settings, ключ goals:list (миграция не нужна) + кэш в localStorage.
   Учёт времени: запись журнала относится к цели, если в её темах (time_log.cat) есть метка цели «🎯 Лозунг» (g.tg, задаётся при создании и не меняется при переименовании).
   На телефоне метка ставится плашкой цели в карточке журнала, на сайте — обычной темой записи. */
window.GOALS_INIT = function (X) {
  const { S, ic, esc, $, render, toast, mtopHTML, uid, todayISO, addDays, parseISO, pad2, acts } = X;
  const sbg = () => X.sb(), viewg = () => X.view();
  const KEY = "mytasks_goals", DK = "goals:list";
  const G = { items: [], at: 0, uid: null, loaded: false, busy: false, open: {}, add: "steps", bulk: false, showDone: false, fail: false };
  const jg = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const js = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const KINDS = {
    steps: { n: "Шаги", d: "набор действий: пройти обследования, оформить документы, закончить курс", ph: "Например: пройти обследования у врачей" },
    num: { n: "Число", d: "дойти от «было» до «надо» к дате: вес, накопления, результат в тесте", ph: "Например: снизить вес" },
    habit: { n: "Привычка", d: "регулярно, часов в неделю: язык, спорт, чтение", ph: "Например: заниматься английским" }
  };
  const nf = v => String(Math.round(v * 100) / 100).replace(".", ",");
  const pn = s => { const v = parseFloat(String(s == null ? "" : s).replace(",", ".").replace(/\s/g, "")); return isFinite(v) ? v : null; };
  const nowMs = () => Date.now();
  const find = id => G.items.find(x => x.id === id);
  const mkTag = t => ("🎯 " + String(t || "").replace(/,/g, " ").replace(/\s+/g, " ").trim().slice(0, 40)).trim();   // та же формула, что в функции device (jrc)
  const tagOf = g => g.tg || (g.tg = mkTag(g.t));
  const dstr = d => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  /* время по цели из журнала: минуты всего, за эту неделю и последние записи */
  function spent(g) {
    const tg = tagOf(g).toLowerCase(), mon = addDays(todayISO(), -((parseISO(todayISO()).getDay() + 6) % 7)); let all = 0, wk = 0; const rows = [];
    for (const id in S.time_log) {
      const l = S.time_log[id]; if (!l || !l.cat || !l.start_at || !l.end_at) continue;
      if (!String(l.cat).split(",").some(x => x.trim().toLowerCase() === tg)) continue;
      const a = new Date(l.start_at), b = new Date(l.end_at), m = Math.round((b - a) / 60000); if (!(m > 0)) continue;
      all += m; if (dstr(a) >= mon) wk += m; rows.push({ a, m, t: l.title || "" });
    }
    rows.sort((x, y) => y.a - x.a); return { all, wk, rows };
  }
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
    G.loaded = true; G.busy = false; if (viewg() === "goals") render();
  }

  /* ---------- расчёты ---------- */
  function cur(g) { const m = (g.n && g.n.m || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); return m.length ? m[m.length - 1].v : null; }
  function prog(g) {   // доля 0..1 или null, если считать пока нечем + подпись
    if (g.k === "steps") { const s = g.st || [], d = s.filter(x => x.done).length; return s.length ? { p: d / s.length, t: d + " из " + s.length + " шагов" } : { p: null, t: "добавь шаги" }; }
    if (g.k === "num") { const n = g.n || {}, c = cur(g); if (n.s == null || n.g == null) return { p: null, t: "укажи «было» и «надо»" }; if (c == null) return { p: 0, t: "нужен первый замер" };
      const span = n.g - n.s; const p = span === 0 ? (c === n.g ? 1 : 0) : Math.max(0, Math.min(1, (c - n.s) / span)); const left = n.g - c; return { p, t: nf(c) + (n.u ? " " + n.u : "") + (Math.abs(left) < 1e-9 ? " — цель достигнута" : " · осталось " + nf(Math.abs(left))) }; }
    if (!g.h) return { p: null, t: "укажи часов в неделю" };
    const w = spent(g).wk / 60; return { p: Math.min(1, w / g.h), t: "на этой неделе " + nf(w) + " из " + nf(g.h) + " ч" };
  }
  function daysLeft(g) { if (!g.due) return null; return Math.round((parseISO(g.due) - parseISO(todayISO())) / 864e5); }
  function pace(g, pr) {   // «в графике / отстаю» — доля пройденного срока против доли сделанного
    if (g.done || !g.due || pr.p == null || g.k === "habit") return null; const a = parseISO((g.c || todayISO()).slice(0, 10)), b = parseISO(g.due), t = parseISO(todayISO()); const tot = b - a; if (tot <= 0) return null;
    const el = Math.max(0, Math.min(1, (t - a) / tot)); if (el < 0.08) return null; return pr.p + 0.2 < el ? "late" : "ok";
  }
  const dueTxt = g => { const d = daysLeft(g); if (d == null) return "без срока"; const dt = parseISO(g.due), s = dt.getDate() + " " + ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"][dt.getMonth()] + (dt.getFullYear() !== new Date().getFullYear() ? " " + dt.getFullYear() : ""); return d < 0 ? "срок " + s + " · просрочено на " + (-d) + " дн" : d === 0 ? "срок сегодня" : "до " + s + " · " + d + " дн"; };
  const mk = (t, k) => ({ id: uid(), t, tg: mkTag(t), k: k || "steps", due: "", why: "", c: todayISO(), done: 0, st: [], n: { u: "", s: null, g: null, m: [] }, h: 0 });

  /* ---------- отрисовка ---------- */
  const bar = (p, late) => '<div class="gl-bar" title="доля пути до цели"><i style="width:' + Math.round((p || 0) * 100) + '%;' + (late ? "background:#f59e0b" : "") + '"></i></div>';
  function bodyHTML(g) {
    const id = g.id;
    if (g.k === "steps") {
      return '<div class="gl-sec">' + (g.st || []).map(s => '<div class="gl-st' + (s.done ? " d" : "") + '"><button class="gl-ck" data-a="glstt" data-id="' + id + '" data-s="' + s.id + '" aria-label="Отметить шаг">' + (s.done ? ic("check", 14) : "") + '</button><span>' + esc(s.t) + '</span><button class="gl-x" data-a="glstd" data-id="' + id + '" data-s="' + s.id + '" aria-label="Убрать шаг">' + ic("x", 14) + "</button></div>").join("")
        + '<div class="gl-row"><input class="gl-in" id="gl-st-' + id + '" placeholder="Новый шаг и Enter" autocomplete="off"><button class="gl-b" data-a="glsta" data-id="' + id + '">Добавить</button></div></div>';
    }
    if (g.k === "num") {
      const n = g.n || {}, m = (n.m || []).slice().sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
      return '<div class="gl-sec"><div class="gl-g3"><label>Было<input class="gl-in" data-g="ns" data-id="' + id + '" value="' + (n.s == null ? "" : esc(nf(n.s))) + '" inputmode="decimal" placeholder="95"></label><label>Надо<input class="gl-in" data-g="ng" data-id="' + id + '" value="' + (n.g == null ? "" : esc(nf(n.g))) + '" inputmode="decimal" placeholder="80"></label><label>Единица<input class="gl-in" data-g="nu" data-id="' + id + '" value="' + esc(n.u || "") + '" placeholder="кг"></label></div>'
        + '<div class="gl-row"><input class="gl-in" id="gl-mv-' + id + '" inputmode="decimal" placeholder="Замер сегодня, например 92,5" autocomplete="off"><button class="gl-b" data-a="glma" data-id="' + id + '">Записать замер</button></div>'
        + (m.length ? '<div class="gl-ms">' + m.slice(0, 8).map(x => '<span title="' + esc(x.d) + '"><b>' + esc(nf(x.v)) + "</b> " + esc(x.d.slice(8, 10) + "." + x.d.slice(5, 7)) + '<button class="gl-x" data-a="glmd" data-id="' + id + '" data-d="' + x.d + '" aria-label="Убрать замер">' + ic("x", 12) + "</button></span>").join("") + "</div>" : "") + "</div>";
    }
    return '<div class="gl-sec"><div class="gl-g3"><label>Часов в неделю<input class="gl-in" data-g="hh" data-id="' + id + '" value="' + (g.h ? esc(nf(g.h)) : "") + '" inputmode="decimal" placeholder="3"></label></div><div class="gl-hint">Часы считаются из журнала по метке цели — см. блок «Время по цели» ниже.</div></div>';
  }
  function timeHTML(g) {
    const sp = spent(g), id = g.id;
    const rows = sp.rows.slice(0, 6).map(r => '<div class="gl-tr"><span>' + esc(pad2(r.a.getDate()) + "." + pad2(r.a.getMonth() + 1) + " " + pad2(r.a.getHours()) + ":" + pad2(r.a.getMinutes())) + "</span><span>" + esc(r.t) + "</span><b>" + esc(hm(r.m)) + "</b></div>").join("");
    return '<div class="gl-sec"><div class="gl-tt"><b>Время по цели</b><span title="Сумма записей журнала с меткой этой цели">эта неделя: <b>' + esc(hm(sp.wk)) + '</b>' + (g.k === "habit" && g.h ? " из " + esc(nf(g.h)) + " ч" : "") + " · всего: <b>" + esc(hm(sp.all)) + "</b></span></div>"
      + (rows ? '<div class="gl-tl">' + rows + "</div>" : '<div class="gl-hint">Записей пока нет. На телефоне выбери цель плашкой в карточке «Что делал?», на сайте добавь в записи журнала тему <b>' + esc(tagOf(g)) + "</b>.</div>") + "</div>";
  }
  function cardHTML(g) {
    const pr = prog(g), pc = pace(g, pr), open = !!G.open[g.id], id = g.id;
    const badge = g.done ? '<span class="gl-bd ok">готово</span>' : pc === "late" ? '<span class="gl-bd late" title="Доля пройденного срока больше доли сделанного">отстаю</span>' : pc === "ok" ? '<span class="gl-bd ok" title="Сделанное не отстаёт от пройденного срока">в графике</span>' : "";
    return '<div class="gl-c' + (open ? " open" : "") + (g.done ? " dn" : "") + '" id="gl-' + id + '"><div class="gl-h" data-a="glopen" data-id="' + id + '" role="button" tabindex="0"><div class="gl-t"><b>' + esc(g.t) + "</b>" + badge + '<span class="gl-ch">' + ic("chevd", 18) + '</span></div>'
      + (pr.p != null || g.k !== "habit" ? bar(g.done ? 1 : pr.p, pc === "late") : "") + '<div class="gl-m"><span class="gl-kn">' + KINDS[g.k].n + "</span><span>" + esc(pr.t) + "</span><span class=\"gl-due\">" + esc(dueTxt(g)) + "</span></div></div>"
      + '<div class="gl-dw"><div class="gl-d"><label class="gl-lb">Лозунг<input class="gl-in" data-g="t" data-id="' + id + '" value="' + esc(g.t) + '"></label>'
      + '<div class="gl-row2"><div class="gl-seg" title="Вид цели">' + Object.keys(KINDS).map(k => '<button class="' + (g.k === k ? "on" : "") + '" data-a="glk" data-id="' + id + '" data-k="' + k + '" title="' + esc(KINDS[k].d) + '">' + KINDS[k].n + "</button>").join("") + "</div>"
      + '<label class="gl-lb gl-dt">Срок<input class="gl-in" type="date" data-g="due" data-id="' + id + '" value="' + esc(g.due || "") + '"></label>'
      + '<div class="gl-chs">' + [["3 мес", 91], ["Полгода", 183], ["Год", 365]].map(q => '<button class="gl-chip" data-a="gldq" data-id="' + id + '" data-n="' + q[1] + '">' + q[0] + "</button>").join("") + "</div></div>"
      + bodyHTML(g) + timeHTML(g) + '<label class="gl-lb">Зачем это мне (для себя, необязательно)<input class="gl-in" data-g="why" data-id="' + id + '" value="' + esc(g.why || "") + '" placeholder="одной строкой"></label>'
      + '<div class="gl-bt">' + (g.done ? '<button class="gl-b" data-a="gldn" data-id="' + id + '">Вернуть в работу</button>' : '<button class="gl-b ok" data-a="gldn" data-id="' + id + '">Цель достигнута</button>') + '<span style="flex:1"></span><button class="gl-b dg" data-a="gldel" data-id="' + id + '">Удалить</button></div></div></div></div>';
  }
  function listHTML() {
    const act = G.items.filter(g => !g.done), dn = G.items.filter(g => g.done);
    let h = act.length ? act.map(cardHTML).join("") : '<div class="gl-e">Целей пока нет. Впиши первую выше: одной фразой, как лозунг.</div>';
    if (dn.length) h += '<button class="gl-more" data-a="glsd">' + (G.showDone ? "Скрыть достигнутые" : "Достигнуто: " + dn.length) + "</button>" + (G.showDone ? dn.map(cardHTML).join("") : "");
    return h;
  }
  function statsHTML() {
    const act = G.items.filter(g => !g.done); let late = 0, ok = 0; act.forEach(g => { const c = pace(g, prog(g)); if (c === "late") late++; else if (c === "ok") ok++; });
    if (!G.items.length) return "";
    return '<div class="gl-st3"><span><b>' + act.length + "</b> в работе</span><span><b>" + ok + '</b> в графике</span><span class="' + (late ? "lt" : "") + '"><b>' + late + "</b> отстают</span><span><b>" + G.items.filter(g => g.done).length + "</b> достигнуто</span></div>";
  }
  function html(vi) {
    boot(); if (!G.loaded && !G.busy) setTimeout(load, 0); styles();
    const sw = Object.keys(KINDS).map(k => '<button class="' + (G.add === k ? "on" : "") + '" data-a="glak" data-k="' + k + '">' + KINDS[k].n + "</button>").join("");
    return '<div id="main" class="pane" style="flex:1">' + mtopHTML(vi, 1, "") + '<div class="scroll" id="list"><div class="gl"><div class="gl-sheet"><div class="gl-title"><h1>Цели</h1><span>лозунгом, с видом и сроком; прогресс считается сам</span></div>'
      + '<div class="gl-add"><div class="gl-seg" id="gl-aseg">' + sw + '</div><div class="gl-row"><input class="gl-in" id="gl-new" placeholder="' + esc(KINDS[G.add].ph) + '" autocomplete="off"><button class="gl-b ok" data-a="glnew">Добавить</button></div><div class="gl-hint" id="gl-ahint">' + esc(KINDS[G.add].d) + '.</div>'
      + '<button class="gl-lnk" data-a="glbulk">' + (G.bulk ? "Скрыть" : "Вставить списком") + "</button>"
      + (G.bulk ? '<div class="gl-bk"><textarea class="gl-in" id="gl-bulk" rows="6" placeholder="По цели в строке. Все добавятся выбранным видом, вид потом меняется в карточке."></textarea><div class="gl-bt"><button class="gl-b ok" data-a="glbk">Добавить все</button></div></div>' : "") + "</div>"
      + (G.fail ? '<div class="gl-hint" style="margin:6px 2px">Нет связи с базой: цели лежат на этом устройстве и отправятся, когда сеть вернётся.</div>' : "")
      + '<div id="gl-stats">' + statsHTML() + '</div><div id="gl-list">' + listHTML() + "</div></div></div></div></div>";
  }
  const relist = () => { const l = $("gl-list"); if (l) l.innerHTML = listHTML(); const s = $("gl-stats"); if (s) s.innerHTML = statsHTML(); };

  /* ---------- действия ---------- */
  const addGoal = (t, k) => { t = String(t || "").replace(/\s+/g, " ").trim(); if (!t) return null; const g = mk(t, k); G.items.unshift(g); return g; };
  const A = {
    glak(a) { G.add = a.dataset.k; const sg = $("gl-aseg"); if (sg) sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.k === G.add)); const i = $("gl-new"); if (i) { i.placeholder = KINDS[G.add].ph; i.focus(); } const h = $("gl-ahint"); if (h) h.textContent = KINDS[G.add].d + "."; },
    glnew() { const i = $("gl-new"); const g = addGoal(i && i.value, G.add); if (!g) { toast("Впиши цель"); return; } i.value = ""; G.open[g.id] = true; put(); relist(); const el = $("gl-" + g.id); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", behavior: "smooth" }); },
    glbulk() { G.bulk = !G.bulk; render(); },
    glbk() { const v = ($("gl-bulk") || {}).value || "", ls = v.split("\n").map(x => x.replace(/^[\s\-–—*•\d.)]+/, "").trim()).filter(Boolean); if (!ls.length) { toast("Список пустой"); return; } ls.slice().reverse().forEach(t => addGoal(t, G.add)); G.bulk = false; put(); toast("Добавлено целей: " + ls.length); render(); },
    glopen(a) { const id = a.dataset.id; G.open[id] = !G.open[id]; const el = $("gl-" + id); if (el) el.classList.toggle("open", !!G.open[id]); },
    glk(a) { const g = find(a.dataset.id); if (!g || g.k === a.dataset.k) return; g.k = a.dataset.k; put(); G.open[g.id] = true; relist(); },
    gldq(a) { const g = find(a.dataset.id); if (!g) return; g.due = addDays(todayISO(), +a.dataset.n); put(); relist(); },
    glsd() { G.showDone = !G.showDone; relist(); },
    gldn(a) { const g = find(a.dataset.id); if (!g) return; g.done = g.done ? 0 : nowMs(); put(); if (g.done) G.open[g.id] = false; relist(); toast(g.done ? "Цель достигнута" : "Вернул в работу"); },
    gldel(a) { const g = find(a.dataset.id); if (!g || !confirm("Удалить цель «" + g.t + "»?")) return; G.items = G.items.filter(x => x.id !== g.id); put(); relist(); toast("Удалено"); },
    glsta(a) { const g = find(a.dataset.id), i = $("gl-st-" + a.dataset.id); const t = (i && i.value || "").replace(/\s+/g, " ").trim(); if (!g || !t) return; (g.st = g.st || []).push({ id: uid(), t, done: 0 }); put(); relist(); const j = $("gl-st-" + g.id); if (j) j.focus(); },
    glstt(a) { const g = find(a.dataset.id); const s = g && (g.st || []).find(x => x.id === a.dataset.s); if (!s) return; s.done = s.done ? 0 : 1; put(); relist(); },
    glstd(a) { const g = find(a.dataset.id); if (!g) return; g.st = (g.st || []).filter(x => x.id !== a.dataset.s); put(); relist(); },
    glma(a) { const g = find(a.dataset.id), i = $("gl-mv-" + a.dataset.id), v = pn(i && i.value); if (!g || v == null) { toast("Впиши число"); return; } g.n = g.n || { u: "", s: null, g: null, m: [] }; const d = todayISO(); g.n.m = (g.n.m || []).filter(x => x.d !== d); g.n.m.push({ d, v }); if (g.n.s == null) g.n.s = v; put(); relist(); },
    glmd(a) { const g = find(a.dataset.id); if (!g || !g.n) return; g.n.m = (g.n.m || []).filter(x => x.d !== a.dataset.d); put(); relist(); }
  };
  Object.assign(acts, A);

  document.addEventListener("change", e => {
    const el = e.target, k = el && el.dataset && el.dataset.g; if (!k || viewg() !== "goals") return; const g = find(el.dataset.id); if (!g) return; g.n = g.n || { u: "", s: null, g: null, m: [] };
    if (k === "t") { const v = el.value.replace(/\s+/g, " ").trim(); if (!v) { el.value = g.t; return; } g.t = v; }
    else if (k === "due") g.due = el.value || ""; else if (k === "why") g.why = el.value.trim();
    else if (k === "ns") g.n.s = pn(el.value); else if (k === "ng") g.n.g = pn(el.value); else if (k === "nu") g.n.u = el.value.trim(); else if (k === "hh") g.h = Math.max(0, pn(el.value) || 0);
    put(); relist();
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.shiftKey || !e.target || viewg() !== "goals") return; const id = e.target.id || "";
    if (id === "gl-new") { e.preventDefault(); A.glnew(); }
    else if (id.indexOf("gl-st-") === 0) { e.preventDefault(); A.glsta({ dataset: { id: id.slice(6) } }); }
    else if (id.indexOf("gl-mv-") === 0) { e.preventDefault(); A.glma({ dataset: { id: id.slice(6) } }); }
    else if (e.target.classList && e.target.classList.contains("gl-h")) { e.preventDefault(); A.glopen(e.target); }
  });
  window.addEventListener("online", () => { if (jg(KEY + "_p", 0)) push(); });

  let st = false;
  function styles() {
    if (st) return; st = true; const s = document.createElement("style");
    s.textContent = ".gl{width:100%;max-width:820px;margin:0 auto;padding:4px 0 90px}.gl-sheet{background:var(--solid);border:1px solid var(--ln);border-radius:22px;padding:2px 24px 26px;color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.05),0 10px 34px rgba(0,0,0,.06)}"
      + ".gl-title{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;padding:20px 2px 12px}.gl-title h1{font-size:30px;font-weight:700;letter-spacing:-.01em}.gl-title span{color:var(--sub);font-size:13px}"
      + ".gl-add{background:var(--hov);border-radius:16px;padding:12px 14px;margin:0 0 14px}.gl-row{display:flex;gap:8px;margin:8px 0 0}.gl-row .gl-in{flex:1;min-width:0}"
      + ".gl-in{width:100%;box-sizing:border-box;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:11px;padding:9px 12px;font:inherit;font-size:14.5px}.gl-in:focus{outline:2px solid var(--acc);outline-offset:-1px}"
      + ".gl-b{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:11px;padding:8px 14px;font:inherit;font-size:13.5px;cursor:pointer;white-space:nowrap;transition:transform .15s,background .15s}.gl-b:hover{background:var(--hov)}.gl-b:active{transform:scale(.97)}"
      + ".gl-b.ok{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.gl-b.ok:hover{filter:brightness(1.07);background:var(--acc)}.gl-b.dg{color:#d13438}"
      + ".gl-seg{display:inline-flex;background:var(--solid);border:1px solid var(--ln);border-radius:11px;padding:3px;gap:2px;flex-wrap:wrap}.gl-seg button{border:0;background:transparent;color:var(--sub);border-radius:8px;padding:6px 13px;font:inherit;font-size:13.5px;cursor:pointer;transition:background .15s,color .15s}.gl-seg button.on{background:var(--acc);color:#fff;font-weight:600}"
      + ".gl-hint{color:var(--sub);font-size:12.5px;margin:7px 2px 0;line-height:1.4}.gl-lnk{border:0;background:transparent;color:var(--acc);font:inherit;font-size:13px;cursor:pointer;padding:6px 2px 0}.gl-bk{margin-top:8px}.gl-bk textarea{resize:vertical}"
      + ".gl-st3{display:flex;gap:16px;flex-wrap:wrap;color:var(--sub);font-size:13px;margin:2px 4px 12px}.gl-st3 b{color:var(--tx);font-size:16px;margin-right:3px}.gl-st3 .lt b{color:#d97706}"
      + ".gl-c{border:1px solid var(--ln);border-radius:16px;margin:0 0 10px;background:var(--solid);transition:box-shadow .2s,border-color .2s}.gl-c.open{border-color:var(--acc);box-shadow:0 6px 22px rgba(0,0,0,.08)}.gl-c.dn{opacity:.72}"
      + ".gl-h{padding:13px 16px 12px;cursor:pointer;outline:none}.gl-h:focus-visible{box-shadow:inset 0 0 0 2px var(--acc);border-radius:16px}.gl-t{display:flex;align-items:center;gap:10px}.gl-t b{font-size:16.5px;flex:1;min-width:0;line-height:1.3}.gl-ch{display:flex;color:var(--sub);transition:transform .25s}.gl-c.open .gl-ch{transform:rotate(180deg)}"
      + ".gl-bd{font-size:11.5px;border-radius:999px;padding:2px 9px;white-space:nowrap;font-weight:600}.gl-bd.ok{background:rgba(22,163,74,.14);color:#15803d}.gl-bd.late{background:rgba(245,158,11,.18);color:#b45309}"
      + ".gl-bar{height:7px;border-radius:99px;background:var(--hov);margin:10px 0 8px;overflow:hidden}.gl-bar i{display:block;height:100%;background:var(--acc);border-radius:99px;transition:width .5s ease}"
      + ".gl-m{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12.5px;color:var(--sub);margin-top:6px}.gl-kn{color:var(--acc);font-weight:600}.gl-due{margin-left:auto}"
      + ".gl-dw{display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}.gl-c.open .gl-dw{grid-template-rows:1fr}.gl-d{overflow:hidden;min-height:0;padding:0 16px}.gl-c.open .gl-d{padding:4px 16px 16px}"
      + ".gl-lb{display:block;font-size:12px;color:var(--sub);margin-top:10px}.gl-lb .gl-in,.gl-g3 .gl-in{margin-top:4px;color:var(--tx)}.gl-row2{display:flex;gap:10px 12px;flex-wrap:wrap;align-items:flex-end;margin-top:12px}.gl-dt{margin:0}.gl-dt .gl-in{width:auto;display:block}"
      + ".gl-chs{display:flex;gap:6px}.gl-chip{border:1px solid var(--ln);background:transparent;color:var(--sub);border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;cursor:pointer}.gl-chip:hover{background:var(--hov);color:var(--tx)}"
      + ".gl-sec{margin-top:14px;padding-top:12px;border-top:1px dashed var(--ln)}.gl-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.gl-g3 label{font-size:12px;color:var(--sub)}"
      + ".gl-st{display:flex;align-items:center;gap:10px;padding:6px 2px;font-size:14.5px}.gl-st span{flex:1;min-width:0}.gl-st.d span{text-decoration:line-through;color:var(--sub)}"
      + ".gl-ck{width:22px;height:22px;border-radius:50%;border:2px solid var(--sub);background:transparent;color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;flex:none;transition:background .15s,border-color .15s}.gl-st.d .gl-ck{background:var(--acc);border-color:var(--acc)}"
      + ".gl-x{border:0;background:transparent;color:var(--sub);cursor:pointer;padding:3px;border-radius:7px;display:inline-flex;opacity:.55}.gl-x:hover{opacity:1;background:var(--hov)}"
      + ".gl-ms{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.gl-ms span{display:inline-flex;align-items:center;gap:5px;background:var(--hov);border-radius:999px;padding:3px 4px 3px 11px;font-size:12.5px;color:var(--sub)}.gl-ms b{color:var(--tx)}"
      + ".gl-bt{display:flex;gap:8px;margin-top:16px;flex-wrap:wrap}.gl-more{border:0;background:transparent;color:var(--sub);font:inherit;font-size:13px;cursor:pointer;padding:8px 4px}.gl-e{padding:44px 10px;text-align:center;color:var(--sub)}"
      + ".gl-tt{display:flex;gap:6px 14px;flex-wrap:wrap;align-items:baseline;font-size:13px;color:var(--sub)}.gl-tt>b{color:var(--tx);font-size:14px}.gl-tt span b{color:var(--tx)}.gl-tl{margin-top:8px}.gl-tr{display:flex;gap:10px;font-size:13px;padding:4px 0;border-bottom:1px dashed var(--ln)}.gl-tr span:first-child{color:var(--sub);white-space:nowrap}.gl-tr span:nth-child(2){flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
      + "@media(max-width:700px){.gl-sheet{padding:2px 12px 20px;border-radius:16px}.gl-title h1{font-size:25px}.gl-g3{grid-template-columns:1fr 1fr}.gl-due{margin-left:0}}"
      + "@media(prefers-reduced-motion:reduce){.gl-dw,.gl-bar i,.gl-ch,.gl-b{transition:none}}";
    document.head.appendChild(s);
  }
  return { html };
};
