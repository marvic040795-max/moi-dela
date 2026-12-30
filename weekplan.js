/* «План недели» — сетка Пн–Пт: плитки = задачи с plan_start/est_minutes (те же поля, что у «Дня по часам»), рядом полоска факта из журнала.
   Грузится лениво (как «Здоровье»). Отдельного хранилища нет: сдвиг плитки меняет саму задачу. Черновик v1. */
window.WKP_INIT = function (X) {
  const { S, PR, ic, esc, mtopHTML, upd: upd0, addTask: addTask0, toggleDone, isoAt, dayOf, minOf, wkMon, todayISO, addDays, parseISO, pad2, acts, toast: toast0, render, sortForList, ARCH, catDict, catOwn, catGroup, catMain, catSet, catdSave, catMenu, addLog, updLog, delLog, bulkLog, deleteTask: deleteTask0, mark: dbMark, uid: newId, nowISO: nowStr, sb } = X;
  /* сообщения видны и в окне виджета: сайт в это время обычно закрыт другими окнами */
  const toast = (t, o) => { toast0(t, o); setTimeout(() => { try { if (!wgOpened() || document.hasFocus()) return; const d = WGW.document; let e = d.getElementById("wg-toast"); if (e) e.remove(); e = d.createElement("div"); e.id = "wg-toast"; e.setAttribute("role", "status"); e.style.cssText = "position:fixed;left:10px;right:10px;bottom:10px;z-index:60;background:#22272e;color:#fff;border-radius:10px;padding:8px 12px;font:12.5px/1.35 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.35);cursor:pointer"; e.textContent = String(t); e.onclick = () => e.remove(); d.body.appendChild(e); setTimeout(() => e.remove(), 3500); } catch (x) {} }, 80); };
  /* отмена/повтор правок плана (Ctrl+Z / Ctrl+Y): записываем обратные действия при каждом изменении плановых полей; правки одного жеста склеиваются в один шаг */
  const U = { st: [], rd: [], cur: null, lock: false }, UPK = ["plan_start", "est_minutes", "due", "title", "category"];
  function uPush(inv, fwd) { if (U.lock) return; if (!U.cur) { U.cur = { inv: [], fwd: [] }; setTimeout(() => { const g = U.cur; U.cur = null; if (g && g.inv.length) { U.st.push(g); if (U.st.length > 60) U.st.shift(); U.rd = []; } }, 0); } U.cur.inv.push(inv); U.cur.fwd.push(fwd); }
  const upd = (id, p) => { const t = S.tasks[id]; if (t && !U.lock && UPK.some(k => k in p)) { const prev = {}; Object.keys(p).forEach(k => { if (UPK.indexOf(k) >= 0) prev[k] = t[k] == null ? null : t[k]; }); const nw = {}; Object.keys(prev).forEach(k => nw[k] = p[k]); uPush(() => upd0(id, prev), () => upd0(id, nw)); } return upd0(id, p); };
  const addTask = o => { const t = addTask0(o); if (t && t.id) { let cid = t.id; uPush(() => deleteTask0(cid), () => { const t2 = addTask0(Object.assign({}, o)); if (t2 && t2.id) cid = t2.id; }); } return t; };
  const deleteTask = id => { const t = S.tasks[id]; if (t && !U.lock) { const o = Object.assign({}, t); delete o.id; let cid = id; uPush(() => { const t2 = addTask0(Object.assign({}, o)); if (t2 && t2.id) cid = t2.id; }, () => deleteTask0(cid)); } return deleteTask0(id); };
  function uRun(from, to, back) { const g = from.pop(); if (!g) { toast(back ? "Нечего отменять" : "Нечего возвращать"); return; } U.lock = true; try { (back ? g.inv.slice().reverse() : g.fwd).forEach(f => { try { f(); } catch (e) {} }); } finally { U.lock = false; } to.push(g); W.sel = null; toast(back ? "Отменено" : "Возвращено"); render(); }
  const uUndo = () => uRun(U.st, U.rd, true), uRedo = () => uRun(U.rd, U.st, false);

  const W = { th: "soft", mon: null, day: null, sel: null, inl: null, drag: null, q: "", pf: "wk", lo: 8, hi: 18, md: "both", v: "wk", z: 112, xl: null, src: [], t0: null, shw: false, ed: null, ef: null, ord: {}, pw: 300, pfc: null };
  try { W.v = localStorage.getItem("mytasks_wpv") === "day" ? "day" : "wk"; W.z = Math.max(56, Math.min(300, +localStorage.getItem("mytasks_wpz") || 112)); W.zw = Math.max(56, Math.min(224, +localStorage.getItem("mytasks_wpzw") || 56)); } catch (e) {}
  try { W.md = localStorage.getItem("mytasks_wpmd") || "both"; W.fw = !!localStorage.getItem("mytasks_wpfw"); W.kd = !!localStorage.getItem("mytasks_wpkd"); W.th = localStorage.getItem("mytasks_wpth") || "soft"; } catch (e) {}
  const WS = () => (PR.dayStart || 8) * 60, WE = () => (PR.dayEnd || 17) * 60, LUNCH = [720, 780];   // рабочее окно — из настроек «Дня по часам»
  const capM = () => (PR.wlim && PR.wdays ? PR.wlim / PR.wdays : 8) * 60;                          // норма часов в день (из «горшочка»)
  let HP = 56, PM = HP / 60, STEP = 15;
  const PAL = ["#2a78d6", "#eb6834", "#199e70", "#9085e9", "#c98500", "#e07a9d", "#3bb0c6", "#8a9a2b", "#b4533c", "#5c6bc0"];
  const WDSH = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"], WDLG = ["воскресенье", "понедельник", "вторник", "среду", "четверг", "пятницу", "субботу"];
  const DN = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница"], DS = ["Пн", "Вт", "Ср", "Чт", "Пт"];
  const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const viewOn = () => X.view() === "wkplan";
  const narrow = () => window.innerWidth < 760;
  const railSet = on => { if (narrow()) return; if (on) { if (!PR.rail) { W.railBy = true; PR.rail = true; } } else if (!W.fw && !W.an && W.railBy) { W.railBy = false; PR.rail = false; } };   // левое меню → узкая полоска иконок (PR.rail), без сохранения в настройки
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snap = m => Math.round(m / STEP) * STEP;
  /* «магнит»: плашка прилипает краем к краю соседей (и к обеду) в пределах ~10 px, иначе — сетка шага; работает при любой длительности */
  function magnet(day, id, m, dur, both) {
    const tol = Math.max(4, Math.round(10 / PM)), edges = [LUNCH[0], LUNCH[1]]; planOf(day).forEach(x => { if (x.t.id !== id) { edges.push(x.s, x.e); } });
    let best = null, bd = tol + 1;
    edges.forEach(e => { let d = Math.abs(m - e); if (d < bd) { bd = d; best = e; } if (both) { d = Math.abs(m + dur - e); if (d < bd) { bd = d; best = e - dur; } } });
    return best === null ? snap(m) : best;
  }
  const hh = m => { m = Math.round(m); return Math.floor(m / 60) + ":" + pad2(m % 60); };
  const wkLog = l => !!l.wcat;   // рабочая запись журнала = с рабочей категорией; остальное в «Журнале» — личное и в план/виджет не попадает
  const fh = m => { const h = m / 60; return (Math.round(h * 10) / 10).toString().replace(".", ",") + " ч"; };
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const tName = t => { const x = String(t.title || ""), i = x.indexOf("__"); return (i > 0 ? x.slice(0, i) : x.split("\n")[0]).trim() || "(без названия)"; };   // короткое имя: текст до «__», иначе первая строка
  const fdur = d => Math.floor(d / 60) + ":" + pad2(Math.round(d % 60));
  function pTime(v) { v = String(v || "").trim().replace(/[.,\-\s]+/g, ":"); let m; if ((m = v.match(/^(\d{1,2}):(\d{1,2})$/))) return +m[1] * 60 + +m[2]; if ((m = v.match(/^(\d{3,4})$/))) return Math.floor(+m[1] / 100) * 60 + (+m[1] % 100); if ((m = v.match(/^(\d{1,2})$/))) return +m[1] * 60; return null; }
  function pDur(v) { v = String(v || "").trim().toLowerCase().replace(/\s*(мин|м|min)$/, "m").replace(/\s*(ч|час|h)$/, "h"); let m; if ((m = v.match(/^(\d+):(\d{1,2})$/))) return +m[1] * 60 + +m[2]; if ((m = v.match(/^(\d+(?:[.,]\d+)?)h$/))) return Math.round(parseFloat(m[1].replace(",", ".")) * 60); if ((m = v.match(/^(\d+)m$/))) return +m[1]; if ((m = v.match(/^\d+[.,]\d+$/))) return Math.round(parseFloat(v.replace(",", ".")) * 60); if (/^\d+$/.test(v)) return +v >= 15 ? +v : +v * 60; return null; }   // 90 → 90 мин, 2 → 2 ч, 1,5 → 1,5 ч, 1:30
  const nameKey = t => (String(t.title || "").split("__")[0].split("\n")[0].trim().toLowerCase()) || "—";
  const fgOf = c => { const n = parseInt(String(c).slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 1000 < 165 ? "#fff" : "#1b1b1b"; };
  const { catCol, hsl2hex } = X;   // цвет категории — общий со списками (index.html)
  const colorOf = t => { const cm = t.title != null ? catMain(t) : null; return (cm && catCol(cm.name)) || PAL[hash(t.title != null ? nameKey(t) : String(t.list_id || "—")) % PAL.length]; };   // категория → её цвет; иначе один цвет на все задачи с одинаковым коротким названием (до «__»)
  const startMon = () => { const t = todayISO(), d = parseISO(t).getDay(); const m = wkMon(t); return d === 0 || d === 6 ? addDays(m, 7) : m; };
  const days = () => [0, 1, 2, 3, 4].map(i => addDays(W.mon, i));
  /* нерабочие дни: суббота, воскресенье и свои отметки PR.offd {день: 1 — нерабочий, 0 — рабочий}; праздники и отпуск отмечает сам */
  const dayOff = d => { const m = PR.offd && PR.offd[d]; return m != null ? !!m : parseISO(d).getDay() % 6 === 0; };
  /* утверждённый план: у недели есть ревизия → плитки на сетке не двигаем и не создаём, менять только через мастер */
  const locked = () => { try { return !!(W.mon && revGet(W.mon).revs.length); } catch (e) { return false; } };
  let LKT = 0;
  function lockHint(force) { const n = Date.now(); if (!force && n - LKT < 4000) return; LKT = n; toast("🔒 План утверждён — менять через мастер", { ms: 7000, buttons: [["✎ Изменить в мастере", () => { acts.wzopen(); }]] }); }
  const curDay = () => { const ds = days(); if (W.day && ds.indexOf(W.day) >= 0) return W.day; const t = todayISO(); return ds.indexOf(t) >= 0 ? t : ds[0]; };


  /* --- факт из Excel («отчёты», xlsm): файл выбирается один раз, дальше читается сам (File System Access, только Chrome/Edge на ПК) --- */
  const idb = { db() { return new Promise((ok, no) => { const r = indexedDB.open("moidela-wkp", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); },
    async get(k) { const d = await this.db(); return new Promise(ok => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); },
    async set(k, v) { try { const d = await this.db(); return await new Promise(ok => { const t = d.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => ok(); t.onerror = () => ok(); }); } catch (e) {} } };
  let xHandle = null, xBusy = false; W.ed = W.ed || { a: [], m: {} };
  function loadXlsx() { if (window.XLSX) return Promise.resolve(); return new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "vendor/xlsx.mini.js?v=1"; sc.onload = ok; sc.onerror = () => no(new Error("не загрузилась библиотека чтения Excel")); document.head.appendChild(sc); }); }
  const xIso = n => new Date(Date.UTC(1899, 11, 30) + n * 864e5).toISOString().slice(0, 10);
  function xDict(wb) {   // справочник «Тип_Задачи_РИО» с листа «Служебное»: тип → список задач
    try { const ws = wb.Sheets["Служебное"]; if (!ws || !ws["!ref"]) return; const rng = XLSX.utils.decode_range(ws["!ref"]), g = (r, c) => { const x = ws[XLSX.utils.encode_cell({ r, c })]; return x && x.v != null ? String(x.v).trim() : ""; };
      let r0 = -1, c0 = -1; for (let r = 0; r <= Math.min(rng.e.r, 200) && r0 < 0; r++) for (let c = 0; c <= Math.min(rng.e.c, 60); c++) if (g(r, c) === "Тип_Задачи_РИО") { r0 = r; c0 = c; break; }
      if (r0 < 0) return; const types = []; for (let r = r0 + 1; g(r, c0); r++) types.push(g(r, c0));
      const out = {}; let cur = null; for (let r = r0; r <= rng.e.r; r++) { const v = g(r, c0 + 1); if (!v) { if (cur) break; continue; } if (types.indexOf(v) >= 0 && v !== cur) { cur = v; out[cur] = out[cur] || []; continue; } if (cur) out[cur].push(v); }
      if (Object.keys(out).some(k => out[k].length)) catdSave(out); } catch (e) { console.warn("справочник", e); }
  }
  function xNum(v, k) {   // число из ячейки: настоящее, либо текст «12.01.2026» / «9:30»
    if (typeof v === "number") return v; if (typeof v !== "string") return undefined; const t = v.trim(); let m;
    if (k === "d") { if ((m = t.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})/))) return Math.round((Date.UTC(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]) - Date.UTC(1899, 11, 30)) / 864e5); if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})/))) return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 864e5); }
    else if ((m = t.match(/^(\d{1,2})[:.](\d{2})/))) return (+m[1] * 60 + +m[2]) / 1440;
    return undefined;
  }
  const xGrp = v => { const l = String(v || "").trim().toLowerCase(); return l.indexOf("обяз") === 0 ? "Обязательные" : l.indexOf("резерв") === 0 ? "Резервные" : ""; };
  function xFix(by) {   // данные, сохранённые старым разбором, где категория и тип были перепутаны: «Обязательные/Резервные» в категории → меняем местами
    let n = 0; if (by) Object.keys(by).forEach(d => by[d].forEach(x => { if (xGrp(x.cat) && !xGrp(x.grp)) { const c = x.grp; x.grp = xGrp(x.cat); x.cat = c || ""; if (x.l) x.l.type = x.grp; n++; } })); return n;
  }
  function xParse(buf) {
    const wb = XLSX.read(buf, { type: "array" }), ws = wb.Sheets["Руководитель"] || wb.Sheets[wb.SheetNames[0]];
    if (!ws || !ws["!ref"]) throw new Error("не нашёл лист «Руководитель»");
    const g = (r, c) => { const x = ws[XLSX.utils.encode_cell({ r, c })]; return x ? x.v : undefined; }, rng = XLSX.utils.decode_range(ws["!ref"]), lc = v => String(v == null ? "" : v).trim().toLowerCase();
    let hdr = -1; for (let r = 0; r <= Math.min(80, rng.e.r); r++) if (lc(g(r, 0)) === "дата" && lc(g(r, 4)) === "задача") { hdr = r; break; }
    if (hdr < 0) throw new Error("не нашёл строку заголовков (Дата … Задача)");
    xDict(wb);
    const by = {}, str = v => String(v == null ? "" : v).trim(), info = { n: 0, rows: 0, lunch: 0, nodate: 0, noend: 0, zero: 0, min: "", max: "" };
    for (let r = hdr + 1; r <= rng.e.r; r++) {
      const e = str(g(r, 4)), f = str(g(r, 5)), tx = str(g(r, 6)), a = xNum(g(r, 0), "d"), b = xNum(g(r, 1), "t"), c = xNum(g(r, 2), "t"), L = g(r, 11);
      if (a == null) { if (e || f || tx) info.nodate++; continue; } info.rows++;
      if (lc(e) === "обед") { info.lunch++; continue; }
      const s0 = Math.round((b == null ? 0 : b) * 1440); let d;
      if (c != null && c > (b == null ? 0 : b)) d = Math.round((c - (b == null ? 0 : b)) * 1440); else if (typeof L === "number" && L > 0) d = Math.round(L * 60); else { if (c == null) info.noend++; else info.zero++; continue; }
      if (!(d > 0)) { info.zero++; continue; }
      let gr = xGrp(e), cat = f; if (gr) cat = f; else if ((gr = xGrp(f))) cat = e; else { cat = f || e; gr = catGroup(cat) || catGroup(e) || catGroup(f) || ""; }
      const day = xIso(Math.floor(a)); (by[day] = by[day] || []).push({ l: { title: tx || cat, type: gr }, cat, grp: gr, s: s0, e: Math.min(s0 + d, 1440), d }); info.n++;
      if (!info.min || day < info.min) info.min = day; if (day > info.max) info.max = day;
    }
    return { by, info };
  }
  if (window.APP_CONFIG && APP_CONFIG.TEST) window.__wkp = { W, RMq: () => RM, rmAll: () => rmAll(), WZq: () => WZ, b24v: () => B24V, catCol, bud: d => wgBud(d), budHTML: (d, c) => wgBudHTML(d, c), mtt: () => mtTick(), mts: () => MT, csum: d => wgCatSumHTML(d), wgs: () => WG, RC: () => RC, rcMatch: v => rcCatMatch(v), rcDates, xParse, loadXlsx: () => loadXlsx(), render: () => render(), nc: () => ({ NC, run: ncRun, model: ncModel, rows: () => anRows(AN.cf || "2026-01-01", "2026-12-31") }) };
  const xInfoTxt = i => i ? "записей " + i.n + (i.n ? " (" + i.min.slice(8) + "." + i.min.slice(5, 7) + "." + i.min.slice(0, 4) + " – " + i.max.slice(8) + "." + i.max.slice(5, 7) + "." + i.max.slice(0, 4) + ")" : "") + (i.lunch ? ", обедов " + i.lunch : "") + (i.nodate ? ", без даты " + i.nodate : "") + (i.noend ? ", без конца " + i.noend : "") + (i.zero ? ", нулевых " + i.zero : "") : "";
  async function xIngest(f) { await loadXlsx(); const { by, info } = xParse(await f.arrayBuffer()); W.xl = { by, name: f.name, mtime: f.lastModified, at: Date.now(), info }; idb.set("data", { by, name: f.name, mtime: f.lastModified, at: W.xl.at, info }); if (!info.n) toast("В файле нет записей: " + xInfoTxt(info)); }
  async function xRead(h) { xBusy = true; try { await xIngest(await h.getFile()); } catch (e) { toast("Факт из Excel: " + (e.message || e)); } xBusy = false; }
  async function xPick() {
    if (!window.showOpenFilePicker) { toast("Выбор файла работает в Chrome или Edge на компьютере"); return; }
    try { const r = await window.showOpenFilePicker({ types: [{ description: "Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"], "application/vnd.ms-excel.sheet.macroEnabled.12": [".xlsm"] } }], multiple: false }); xHandle = r[0]; await idb.set("handle", xHandle); await xRead(xHandle); render(); }
    catch (e) { if (!e || e.name !== "AbortError") toast("Не вышло открыть файл: " + (e.message || e)); }
  }
  async function histPick() {
    if (!window.showOpenFilePicker) { toast("Выбор файлов работает в Chrome или Edge на компьютере"); return; }
    try {
      const hs = await window.showOpenFilePicker({ types: [{ description: "Excel-отчёты", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"], "application/vnd.ms-excel.sheet.macroEnabled.12": [".xlsm"] } }], multiple: true });
      await loadXlsx(); const H = Object.assign({}, W.hist || {}); let n = 0, f = 0;
      for (const h of hs) { try { const by = xParse(await (await h.getFile()).arrayBuffer()).by; Object.keys(by).forEach(d => { H[d] = by[d]; n += by[d].length; }); f++; } catch (e) { toast(h.name + ": " + (e.message || e)); } }
      if (f) { W.hist = H; await idb.set("hist", H); HC = null; toast("История: файлов " + f + ", записей " + n + ", дней всего " + Object.keys(H).length); render(); }
    } catch (e) { if (!e || e.name !== "AbortError") toast("Не вышло: " + (e.message || e)); }
  }
  /* перенос истории из Excel (хранится только в браузере) в общую базу: каждая запись = строка time_log с категорией (wcat) */
  function histRows() {
    const days = {}; [W.hist, W.xl && W.xl.mtime ? W.xl.by : null].forEach(m => m && Object.keys(m).forEach(d => { days[d] = 1; })); (W.ed.a || []).forEach(a => { days[a.day] = 1; });
    const rows = []; Object.keys(days).sort().forEach(day => { const raw = W.xl && W.xl.mtime && W.xl.by[day] ? W.xl.by[day] : (W.hist && W.hist[day]) || [];
      raw.forEach(x => { if (W.ed.m[edSig(day, x)] || !x.cat) return; rows.push({ day, s: x.s, e: x.e, cat: x.cat, t: (x.l && x.l.title) || "" }); });
      (W.ed.a || []).forEach(a => { if (a.day === day) rows.push({ day, s: a.s, e: a.e, cat: a.cat, t: a.t || "" }); }); });
    return rows.filter(r => r.e > r.s);
  }
  const hKey = r => r.day + "|" + r.s + "|" + r.e + "|" + wnrm(r.cat) + "|" + wnrm(String(r.t).slice(0, 40));
  async function histToDb() {
    if (W.off) { toast("История уже перенесена в базу"); return; }
    const rows = histRows(); if (!rows.length) { toast("Нет локальной истории из Excel: сначала загрузи её («История из Excel-файлов…»)"); return; }
    const ex = new Set(); Object.values(S.time_log).forEach(l => { if (l.start_at && l.end_at && l.wcat) { const d = dayOf(l.start_at); ex.add(hKey({ day: d, s: minOf(l.start_at), e: minOf(l.end_at), cat: l.wcat, t: l.title || "" })); } });
    const seen = new Set(), add = rows.filter(r => { const k = hKey(r); if (ex.has(k) || seen.has(k)) return false; seen.add(k); return true; });
    const days = new Set(rows.map(r => r.day)), ds = [...days].sort();
    if (!confirm("Перенести историю из Excel в общую базу «Мои дела»?\n\nЗаписей: " + rows.length + ", дней: " + days.size + " (" + ds[0] + " … " + ds[ds.length - 1] + ").\nНовых к добавлению: " + add.length + (rows.length - add.length ? " (остальные уже есть в базе, пропущу)" : "") + ".\n\nПосле переноса отчёты и аналитика берутся из базы (видны на любом устройстве), правки записей идут прямо в неё. Локальная копия остаётся как запасная.")) return;
    const o = add.map(r => ({ title: r.t, note: "", start_at: isoAt(r.day, r.s), end_at: isoAt(r.day, r.e), wcat: r.cat }));
    if (!bulkLog(o)) { toast("Не вышло: нет входа или колонки wcat в базе"); return; }
    W.off = true; await idb.set("off", 1); HC = null; toast("В базу перенесено записей: " + add.length + ". Синхронизация идёт в фоне"); render();
  }
  async function xAllow() { try { if (xHandle && await xHandle.requestPermission({ mode: "read" }) === "granted") { await xRead(xHandle); if (W.xl) W.xl.need = false; render(); } } catch (e) { toast("Нет доступа к файлу: " + (e.message || e)); } }
  async function xPoll() {
    if (!xHandle || xBusy) return;
    try { if (await xHandle.queryPermission({ mode: "read" }) !== "granted") { if (W.xl && !W.xl.need) { W.xl.need = true; if (viewOn()) render(); } return; }
      const f = await xHandle.getFile(); if (!W.xl || f.lastModified !== W.xl.mtime) { await xRead(xHandle); if (W.xl) W.xl.need = false; if (viewOn()) render(); } } catch (e) {}
  }
  (async () => { try { if (await idb.get("off")) W.off = true; const hh0 = await idb.get("hist"); if (hh0) { W.hist = hh0; if (xFix(W.hist)) idb.set("hist", W.hist); } const ed0 = await idb.get("edits"); if (ed0 && ed0.a) W.ed = ed0; const d = await idb.get("data"); if (d && d.by && xFix(d.by)) idb.set("data", d); if (d && d.by) W.xl = { by: d.by, name: d.name, mtime: d.mtime, at: d.at, info: d.info, need: true }; xHandle = await idb.get("handle") || null;
    if (xHandle) { if (!W.xl) W.xl = { by: {}, name: xHandle.name, mtime: 0, need: true }; if (await xHandle.queryPermission({ mode: "read" }) === "granted") await xPoll(); }
    if (viewOn()) render(); } catch (e) {} })();
  setInterval(() => { if (document.visibilityState === "visible" && viewOn()) xPoll(); }, 30000);


  /* --- ссылка для стороннего наблюдателя: снимок плана/факта в таблице plan_shares (миграция v32), читает функция plan-share по паролю --- */
  let SH = {}; try { SH = JSON.parse(localStorage.getItem("mytasks_wpshare") || "{}") || {}; } catch (e) {}
  const shSave = () => { try { localStorage.setItem("mytasks_wpshare", JSON.stringify(SH)); } catch (e) {} };
  const b64u = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return btoa(String.fromCharCode.apply(null, a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  async function shHash(pass, salt) { const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]); const b = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  /* в ссылку руководителя попадает ТОЛЬКО рабочее («белый список»): рабочая категория из справочника, копия плана или список «Работа».
     Всё остальное (личное, дом) не уходит никогда, даже если на него назначено время. */
  const isWorkT = t => !!catMain(t) || isCopy(t) || (() => { const l = S.lists[t.list_id]; return !!(l && /работ/i.test(l.name)); })();
  function snapshot() {
    const mon = startMon(), ds = [0, 1, 2, 3, 4].map(i => addDays(mon, i)), hide = SH.names === "hide";
    return { cur: todayISO(), mode: SH.mode || "both", factAt: W.xl && W.xl.at && W.xl.mtime ? hh(new Date(W.xl.at).getHours() * 60 + new Date(W.xl.at).getMinutes()) : "", days: ds.map((d, i) => { const pl = planOf(d).filter(x => isWorkT(x.t)), ln = lanes(pl.map(x => ({ t: x.t, s: x.s, e: x.e })));
      return { d, label: DS[i] + " " + parseISO(d).getDate() + " " + MON[parseISO(d).getMonth()], plan: pl.map(x => { const l = ln.get(x.t.id) || { l: 0, n: 1 }; const o = { t: hide ? "Занято" : tName(x.t), s: x.s, e: x.e, done: !!x.t.done, c: nameKey(x.t), k: colorOf(x.t), l: l.l, n: l.n };
          if (!hide) { const cm = catMain(x.t), ls = S.lists[x.t.list_id]; o.f = String(x.t.title || "").slice(0, 400); if (cm) { o.cat = cm.name; o.grp = cm.grp || ""; } if (ls && ls.group_name !== ARCH && ls.name !== "↻ Копии плана") o.ls = ls.name; if (x.t.due) o.due = String(x.t.due).slice(0, 10); if (SH.notes === "1" && x.t.note) o.nt = String(x.t.note).slice(0, 800); }
          return o; }),
        fact: factOf(d).map(x => ({ t: hide ? (x.l.type || "Работа") : (x.l.title || ""), s: x.s, e: x.e })) }; }) };
  }
  let shBusy = 0;
  async function shPush(quiet) {
    if (!SH.token || Date.now() - shBusy < 15000 && quiet) return; shBusy = Date.now();
    try { const r = await sb().from("plan_shares").update({ snapshot: snapshot(), updated_at: new Date().toISOString(), names: SH.names || "short", mode: SH.mode || "both" }).eq("token", SH.token); if (r.error) throw r.error; SH.at = Date.now(); shSave(); if (!quiet) toast("Снимок отправлен"); const e = document.querySelector(".wp-shat"); if (e) e.textContent = "отправлен " + hh(new Date().getHours() * 60 + new Date().getMinutes()); }
    catch (e) { if (!quiet) toast("Не отправилось: " + (e.message || e) + (/relation|plan_shares/.test(String(e.message || e)) ? " — выполни migration_v32.sql" : "")); }
  }
  async function shMake() {
    const pw = (document.getElementById("sh-pw") || {}).value || ""; if (pw.length < 4) { toast("Пароль — хотя бы 4 символа"); return; }
    const names = (document.getElementById("sh-names") || {}).value || "short", mode = (document.getElementById("sh-mode") || {}).value || "both", salt = b64u(12), token = SH.token || b64u(24);
    try { const row = { token, salt, pass_hash: await shHash(pw, salt), names, mode, snapshot: null, revoked: false, updated_at: new Date().toISOString() };
      const r = SH.token ? await sb().from("plan_shares").update({ salt, pass_hash: row.pass_hash, names, mode, revoked: false }).eq("token", token) : await sb().from("plan_shares").insert(row); if (r.error) throw r.error;
      SH = { token, names, mode }; shSave(); await shPush(false); edRefresh(); toast("Ссылка готова — скопируй и отправь вместе с паролем"); }
    catch (e) { toast("Не получилось: " + (e.message || e) + (/relation|plan_shares/.test(String(e.message || e)) ? " — выполни migration_v32.sql в Supabase" : "")); }
  }
  async function shOff() { if (!SH.token || !confirm("Отозвать ссылку? Наблюдатель сразу потеряет доступ.")) return; try { await sb().from("plan_shares").delete().eq("token", SH.token); } catch (e) {} SH = {}; shSave(); edRefresh(); toast("Ссылка отозвана"); }
  const shUrl = () => location.origin + "/share.html#" + SH.token;
  function shHTML() {
    const sel = (id, v, o) => '<select id="' + id + '">' + o.map(x => '<option value="' + x[0] + '"' + (x[0] === v ? " selected" : "") + ">" + x[1] + "</option>").join("") + "</select>";
    const nt = sel("sh-notes", SH.notes || "0", [["0", "Не показывать"], ["1", "Показывать заметки задач"]]), nm = sel("sh-names", SH.names || "short", [["short", "Короткие названия задач"], ["hide", "Скрыть названия («Занято»)"]]), md = sel("sh-mode", SH.mode || W.md, [["both", "План и факт"], ["plan", "Только план"], ["fact", "Только факт"]]);
    return '<div class="wp-ed"><div class="wp-edt"><b>🔗 Ссылка для наблюдателя</b><button type="button" data-a="wpshare" aria-label="Закрыть">✕</button></div>'
      + '<div class="wp-hint">Видно только рабочее: дела с категорией из справочника или из списка «Работа». Личные дела в ссылку не попадают, даже если у них есть время в плане.</div>'
      + (SH.token ? '<label class="wp-lb">Ссылка<input id="sh-url" readonly value="' + esc(shUrl()) + '" style="width:100%"></label><label class="wp-lb">Что видно' + md + '</label><label class="wp-lb">Названия' + nm + '</label><label class="wp-lb">Заметки (карточка по клику)' + nt + '</label><label class="wp-lb">Новый пароль (если нужно сменить)<input id="sh-pw" type="text" autocomplete="off" placeholder="оставь пустым — пароль прежний"></label>'
        + '<div class="wp-edb"><button type="button" class="wp-b" data-a="wpshcp">Копировать</button><button type="button" class="wp-b" data-a="wpshpush">Отправить снимок</button><button type="button" class="wp-b" data-a="wpshoff">Отозвать</button></div><div class="wp-hint wp-shat">' + (SH.at ? "отправлен " + hh(new Date(SH.at).getHours() * 60 + new Date(SH.at).getMinutes()) : "") + '</div>'
        : '<label class="wp-lb">Пароль для наблюдателя (придумай сам)<input id="sh-pw" type="text" autocomplete="off"></label><label class="wp-lb">Что видно' + md + '</label><label class="wp-lb">Названия' + nm + '</label><label class="wp-lb">Заметки (карточка по клику)' + nt + '</label><div class="wp-edb"><button type="button" class="wp-b on" data-a="wpshmk">Создать ссылку</button></div>')
      + '</div>';
  }
  setInterval(() => { if (SH.token && document.visibilityState === "visible" && viewOn()) shPush(true); }, 60000);

  /* --- данные недели --- */
  let PLX = null;   // план по дням — только на время одной отрисовки аналитики, чтобы не перебирать все дела на каждый день
  const planIndex = () => { const m = {}; for (const id in S.tasks) { const t = S.tasks[id]; if (t.plan_start) (m[dayOf(t.plan_start)] = m[dayOf(t.plan_start)] || {})[id] = t; } return m; };
  const isP = t => !!(X.persOk && t.list_id && S.lists[t.list_id] && !S.lists[t.list_id].archived && X.persOk(t));   // личное дело: в рабочий план, аналитику и выгрузку не входит
  const planOf = day => planAll(day).filter(x => !isP(x.t));
  function planAll(day) { const r = [], TS = PLX ? PLX[day] || {} : S.tasks; for (const id in TS) { const t = TS[id]; if (t.plan_start && dayOf(t.plan_start) === day) { const s = minOf(t.plan_start), d = t.est_minutes || 30; r.push({ t, s, e: Math.min(s + d, 1440), d }); } } return r.sort((a, b) => a.s - b.s); }
  let TLX = null;
  const isWk = x => !!x.cat || !(x.l && x.l.id && S.time_log[x.l.id]);   // работа = есть рабочая категория или запись из Excel; журнал без категории — личное
  const jPers = d => (TLX ? TLX[d] || [] : Object.values(S.time_log).filter(l => l.start_at && dayOf(l.start_at) === d)).filter(l => !l.wcat && l.kind !== "p").map(l => { const s = minOf(l.start_at), dd = Math.max(5, Math.round((Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000) || 5); return { l, cat: "", grp: "", s, e: Math.min(s + dd, 1440), d: dd }; });   // личные записи журнала в дни, где факт взят из Excel
  const anWk = x => AN.ws === "a" || (AN.ws === "p") !== isWk(x);
  function tlIndex() { const m = {}; for (const id in S.time_log) { const l = S.time_log[id]; if (!l.start_at) continue; const d = dayOf(l.start_at); (m[d] || (m[d] = [])).push(l); } return m; }
  function factRaw(day) { if (!W.off && W.xl && W.xl.by && W.xl.mtime && W.xl.by[day]) return W.xl.by[day].slice().sort((a, b) => a.s - b.s);
    if (!W.off && W.hist && W.hist[day]) return W.hist[day].slice().sort((a, b) => a.s - b.s);
    if (!W.off && W.xl && W.xl.by && W.xl.mtime) return [];
    const r = [], src = (TLX ? (TLX[day] || []) : Object.values(S.time_log).filter(l => l.start_at && dayOf(l.start_at) === day)).filter(wkLog); for (const l of src) { const s = minOf(l.start_at), d = Math.max(5, Math.round((Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000) || 5); r.push({ l, cat: l.wcat || "", grp: l.wcat ? catGroup(l.wcat) : "", s, e: Math.min(s + d, 1440), d }); } return r.sort((a, b) => a.s - b.s); }
  const edSig = (day, x) => day + "|" + x.s + "|" + x.e + "|" + String((x.l && x.l.title) || "").slice(0, 40);
  const ownFact = x => { const c = catOwn(x.l && x.l.title, x.cat); return c ? Object.assign({}, x, { cat: c, grp: catGroup(c) }) : x; };
  function factOf(day) { return factSrc(day).map(ownFact); }
  function factSrc(day) {   // + правки поверх Excel/истории/журнала: скрытые строки, свои и исправленные записи (W.ed)
    if (W.off) return factRaw(day).map(x => { x._lid = x.l && x.l.id; return x; });   // история уже в базе: факт = журнал, правки идут прямо в него
    const r = factRaw(day), E = W.ed;
    const o = []; r.forEach(x => { const sg = edSig(day, x); if (E.m[sg]) return; x._sg = sg; o.push(x); });
    E.a.forEach(a => { if (a.day === day) o.push({ l: { title: a.t, type: a.grp }, cat: a.cat, grp: a.grp, s: a.s, e: a.e, d: a.e - a.s, _a: a.id }); });
    return o.sort((x, y) => x.s - y.s);
  }
  function lanes(items) {
    const res = new Map(); let cl = [], ce = -1, ends = [];
    const flush = () => { if (!cl.length) return; const n = Math.max(...cl.map(x => x.l)) + 1; cl.forEach(x => res.set(x.t.id, { l: x.l, n })); cl = []; ce = -1; ends = []; };
    items.slice().sort((a, b) => a.s - b.s || b.e - a.e).forEach(it => { if (cl.length && it.s >= ce) flush(); let l = ends.findIndex(e => e <= it.s); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = it.e; cl.push({ t: it.t, l }); ce = Math.max(ce, it.e); });
    flush(); return res;
  }
  /* личный коэффициент «факт / оценка»: медиана по закрытым задачам с оценкой и записями журнала (привязка task_id); черновики «план → факт» без правки не считаем */
  function kCoef() {
    const by = {};
    for (const id in S.time_log) { const l = S.time_log[id]; if (!l.task_id || !l.start_at || !l.end_at) continue; const t = S.tasks[l.task_id]; if (!t || !t.done || !t.est_minutes) continue;
      const d = Math.round((Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000); if (d <= 0) continue;
      if (d === t.est_minutes && t.plan_start && l.start_at === t.plan_start) continue;
      by[t.id] = (by[t.id] || 0) + d; }
    const r = Object.keys(by).map(id => by[id] / S.tasks[id].est_minutes).sort((a, b) => a - b), n = r.length;
    if (n < 5) return { n, k: null };
    return { n, k: clamp(n % 2 ? r[(n - 1) / 2] : (r[n / 2 - 1] + r[n / 2]) / 2, 0.5, 3) };
  }
  const fk = k => (Math.round(k * 10) / 10).toString().replace(".", ",");
  /* --- рендер --- */
  const css = '<style>@media(min-width:760px){#list:has(>.wp){display:flex;flex-direction:column;overflow:hidden}#list>.wp{flex:1;min-height:0;align-items:stretch;padding-bottom:8px}#list .wp-main{display:flex;flex-direction:column;min-height:0}#list .wp-top{flex:none}#list .wp-gs{flex:1;min-height:0;overflow:auto}#list .wp-grid{overflow:visible}#list .wp-head{position:sticky;top:0;z-index:30;background:var(--solid,var(--card));border-radius:12px 12px 0 0}#list .wp-pal{position:static;overflow:auto;max-height:100%;min-height:0}}.wp{display:flex;gap:12px;padding:6px 14px 20px;align-items:flex-start}.wp-main{flex:1;min-width:380px}.wp-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 10px}.wp-bar .lbl{font-weight:600;min-width:150px;text-align:center}.wp-bar .sp{flex:1}'
    + '.wp-b{font:inherit;font-size:calc(13px*var(--z,1));padding:6px 12px;border:1px solid var(--ln);border-radius:16px;background:var(--card);color:var(--tx);cursor:pointer}.wp-b:hover{border-color:var(--acc)}'
    + '.wp-kpi{display:flex;gap:16px;flex-wrap:wrap;color:var(--sub);font-size:calc(13px*var(--z,1));margin:0 0 8px}.wp-kpi b{color:var(--tx)}'
    + '.wp-grid{background:var(--card);border:1px solid var(--ln);border-radius:12px;overflow:hidden}.wp-head,.wp-body{display:flex}.wp-head{border-bottom:1px solid var(--ln)}'
    + '.wp-bx{position:absolute;left:0;width:calc(100% - 3px);box-sizing:border-box;border-radius:6px;border:1px dashed var(--c);border-left:4px solid var(--c);background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--c) 22%,transparent) 0 6px,transparent 6px 12px);z-index:0;padding:2px 6px;font-size:11.5px;overflow:hidden;line-height:1.25}.wp-bx .bxx{position:absolute;right:2px;top:2px;width:18px;height:18px;border:0;border-radius:50%;background:rgba(0,0,0,.35);color:#fff;font-size:11px;line-height:18px;padding:0;cursor:pointer;display:none}.wp-bx:hover .bxx{display:block}.wp-bx b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wp-bx span{opacity:.75}.wp-bx.sm span{display:none}.wp-nck{cursor:pointer;border-radius:10px;padding:0 6px}.wp-nck:hover,.wp-nck.on{background:rgba(229,160,0,.18)}.wp-t.nc{outline:2px solid #e5a000;outline-offset:-1px;box-shadow:0 0 0 3px rgba(229,160,0,.35);z-index:3}.wp-rp2{display:flex;justify-content:space-between;gap:6px;opacity:.85}.wp-rp2 em{font-style:normal;color:var(--sub);font-size:11px}.wp-ln{position:absolute;left:0;right:0;pointer-events:none;background:repeating-linear-gradient(135deg,rgba(128,128,128,.10) 0 6px,transparent 6px 12px);border-top:1px dashed var(--ln);border-bottom:1px dashed var(--ln)}.wp-ln span{position:absolute;right:4px;top:1px;font-size:10px;color:var(--sub);opacity:.7}.wp-gut{width:38px;flex:none;position:relative}.wp-gut i{position:absolute;right:5px;font-style:normal;font-size:11px;color:var(--sub);transform:translateY(-6px)}'
    + '.wp-h{flex:1;min-width:0;padding:7px 8px;border-left:1px solid var(--ln);font-size:calc(13px*var(--z,1))}.wp-h.today b{color:var(--acc)}.wp-h em{display:block;font-style:normal;color:var(--sub);font-size:calc(11.5px*var(--z,1));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.wp-col{flex:1;min-width:0;position:relative;border-left:1px solid var(--ln);cursor:cell;background-image:linear-gradient(var(--ln) 1px,transparent 1px);background-size:100% var(--hp)}.wp-col.today{background-color:rgba(0,120,212,.04)}'
    + '.wp-pa{position:absolute;left:0;right:30%;top:0;bottom:0}.wp-fl{position:absolute;right:0;width:28%;top:0;bottom:0;border-left:1px dashed var(--ln)}'
    + '.wp-t{position:absolute;box-sizing:border-box;border-radius:7px;padding:3px 6px;background:color-mix(in srgb,var(--c) 18%,var(--card));border-left:4px solid var(--c);overflow:hidden;font-size:calc(12px*var(--z,1));line-height:1.25;cursor:grab;touch-action:none;user-select:none}'
    + '.wp-t b{font-weight:600;display:block;overflow:hidden;text-overflow:ellipsis}.wp-t span{color:var(--sub);font-size:calc(11px*var(--z,1))}.wp-t.sel{outline:2px solid var(--acc);z-index:3}.wp-t.dn{opacity:.55}.wp-t.dn b{text-decoration:line-through}'
    + '.wp-t .wp-x{position:absolute;right:2px;top:1px;width:16px;height:16px;line-height:14px;text-align:center;border-radius:8px;color:var(--sub);display:none;cursor:pointer}.wp-t:hover .wp-x{display:block}.wp-x:hover{background:rgba(0,0,0,.1)}'
    + '.wp-t.late{border-top:1.5px dashed #c98500;border-right:1.5px dashed #c98500;border-bottom:1.5px dashed #c98500}.wp-ck{position:absolute;right:3px;bottom:3px;width:16px;height:16px;border-radius:50%;border:1.5px solid var(--sub);background:var(--card);cursor:pointer;display:none;font-style:normal;font-size:10px;line-height:13px;text-align:center;color:#fff}.wp-t:hover .wp-ck,.wp-t.dn .wp-ck{display:block}.wp-t.dn .wp-ck{background:#199e70;border-color:#199e70}'
    + '.wp-ld{height:3px;border-radius:2px;background:var(--ln);margin-top:4px;overflow:hidden}.wp-ld i{display:block;height:100%;background:var(--acc)}.wp-ld.ov i{background:#c98500}'
    + '.wp-ch{display:flex;gap:6px;margin:0 0 8px}.wp-ch .wp-b{padding:3px 10px;font-size:calc(12px*var(--z,1))}.wp-ch .wp-b.on{background:var(--acc);color:#fff;border-color:var(--acc)}.wp-auto{width:100%;margin-top:8px}'
    + '.wp-rs{position:absolute;left:0;right:0;bottom:0;height:7px;cursor:ns-resize;touch-action:none}'
    + '.wp-f{position:absolute;left:2px;right:2px;box-sizing:border-box;border-radius:4px;background:color-mix(in srgb,var(--sub) 28%,transparent);font-size:10.5px;color:var(--tx);overflow:hidden;padding:0 3px;min-height:3px}'
    + '.wp-in{width:100%;box-sizing:border-box;font:inherit;border:1px solid var(--acc);border-radius:5px;padding:2px 4px;background:var(--card);color:var(--tx)}'
    + '.wp-now{position:absolute;left:0;right:0;height:2px;background:#e5484d;z-index:4;pointer-events:none}'
    + '.wp-pal{width:250px;flex:none;background:var(--card);border:1px solid var(--ln);border-radius:12px;padding:10px;position:sticky;top:6px}'
    + '.wp-pal input{width:100%;box-sizing:border-box;font:inherit;padding:6px 10px;border:1px solid var(--ln);border-radius:16px;background:var(--bg,var(--card));color:var(--tx);margin-bottom:8px}'
    + '.wp-pl{max-height:60vh;overflow:auto}.wp-pi{display:flex;gap:6px;align-items:center;padding:6px 6px;border-radius:8px;cursor:grab;touch-action:none;user-select:none;font-size:calc(13px*var(--z,1))}.wp-pi:hover{background:rgba(127,127,127,.12)}'
    + '.wp-pi i{width:8px;height:8px;border-radius:50%;flex:none}.wp-pi span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wp-pi em{font-style:normal;color:var(--sub);font-size:11px;flex:none}.wp-pi em.ov{color:#d13438}'
    + '.wp-hint{color:var(--sub);font-size:calc(11.5px*var(--z,1));margin-top:8px;line-height:1.4}#wp-ghost{position:fixed;z-index:9999;pointer-events:none;background:var(--card);border:1px solid var(--acc);border-radius:8px;padding:4px 9px;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.2);max-width:240px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'
    + '.wp-t button.wp-x,.wp-t button.wp-ck{position:absolute;width:22px;height:22px;padding:0;margin:0;border-radius:50%;font:inherit;font-size:12px;line-height:19px;text-align:center;cursor:pointer;display:none}'
    + '.wp-t button.wp-x{right:2px;top:2px;border:0;background:transparent;color:var(--sub)}.wp-t button.wp-ck{right:3px;bottom:6px;border:1.5px solid var(--sub);background:var(--card);color:#fff}.wp-t.dn button.wp-ck{background:#199e70;border-color:#199e70}'
    + '.wp-t:hover button.wp-x,.wp-t:hover button.wp-ck,.wp-t:focus-within button.wp-x,.wp-t:focus-within button.wp-ck,.wp-t.dn button.wp-ck{display:block}@media(hover:none){.wp-t button.wp-x,.wp-t button.wp-ck{display:block}}'
    + '.wp-t{border:1px solid color-mix(in srgb,var(--c) 60%,transparent);border-left:4px solid var(--c);box-shadow:0 0 0 1px var(--card),0 1px 3px rgba(0,0,0,.14)}.wp-t.gh{box-shadow:none}.wp-pal.wp-cardonly{width:320px;flex:none}.wp-pal.wp-cardonly:not(:has(.wp-ed)){display:none}@media(max-width:759px){.wp-pal.wp-cardonly{width:auto}}@media(min-width:760px){.wp-bar{gap:7px;margin:4px 0 10px}.wp-bar .wp-b{font-size:calc(14px*var(--z,1));padding:6px 11px;min-height:36px;min-width:36px;border-radius:18px}.wp-bar .lbl{font-size:calc(15px*var(--z,1));min-width:150px}.wp-kpi{font-size:calc(14px*var(--z,1))}.wp-tabs .wp-b{font-size:calc(14px*var(--z,1));padding:7px 14px}}.wp.lkd .wp-t{cursor:default}.wp-b{transition:background-color .15s,border-color .15s,transform .12s,box-shadow .15s,color .15s}.wp-b:active{transform:scale(.96)}.wp-grid.slr{animation:wpslr .3s cubic-bezier(.2,.8,.2,1) both}.wp-grid.sll{animation:wpsll .3s cubic-bezier(.2,.8,.2,1) both}.wp-t.lkf{animation:wplk .6s ease-out}.wp-now{animation:wpnow 3s ease-in-out infinite}.wp-t{transition:filter .15s,box-shadow .15s}.wp-t:hover{filter:brightness(1.04)}@keyframes wpslr{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}@keyframes wpsll{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}@keyframes wplk{0%{box-shadow:0 0 0 0 rgba(224,161,0,.7)}35%{box-shadow:0 0 0 5px rgba(224,161,0,.55);transform:translateX(-2px)}55%{transform:translateX(2px)}100%{box-shadow:0 0 0 0 rgba(224,161,0,0);transform:none}}@keyframes wpnow{50%{opacity:.55}}@media(prefers-reduced-motion:reduce){.wp *,.wp-grid{animation:none!important;transition:none!important}}.wp.lkd .wp-rs,.wp.lkd .wp-rt,.wp.lkd .wp-x{display:none!important}.wp-lkb{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0;padding:7px 10px;border-radius:9px;background:rgba(240,200,70,.18);border:1px solid rgba(200,160,30,.45);font-size:12.5px}.wp-lkt{margin:4px 0 6px}.wp-col:nth-child(even){background-color:rgba(127,127,127,.035)}.wp-pfc{display:flex;font-size:10px;color:var(--sub);text-transform:uppercase;letter-spacing:.04em;margin-top:2px}.wp-pfc span:first-child{flex:0 0 70%}.wp-pfc span:last-child{flex:1;padding-left:4px;border-left:1px dashed var(--ln)}.wp-dl{color:#c98500;font-weight:600}.wp-dl.neg{color:var(--sub)}.wp-mw{position:relative;display:inline-block}.wp-mm{position:absolute;right:0;top:100%;margin-top:4px;z-index:60;min-width:270px;background:var(--solid,#fff);border:1px solid var(--ln);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.2);padding:4px}.wp-mi{display:flex;gap:8px;width:100%;align-items:center;text-align:left;font:inherit;font-size:calc(13px*var(--z,1));color:var(--tx);background:none;border:0;border-radius:7px;padding:7px 9px;cursor:pointer}.wp-mi:hover{background:rgba(127,127,127,.14)}.wp-mi i{font-style:normal;width:18px;text-align:center}.wp-bd{background:#c98500;color:#fff;border-radius:8px;padding:0 4px;font-size:10px;margin-left:3px}.wp-bar .wp-b{padding:4px 10px}.wp-bar{margin:2px 0 6px}.wp-bar .lbl{min-width:130px}.wp-qa{margin-top:8px}.wp.fw .wp-pal,.wp.fw .wp-rsz{display:none}.wp.fw .wp-main{min-width:0}.wp-kpi{gap:4px 12px;font-size:calc(12px*var(--z,1));margin:0 0 6px}.wp.th-vivid .wp-t:not(.gh){background:var(--c);color:var(--fg,#fff);border-color:color-mix(in srgb,var(--c) 75%,#000)}.wp.th-vivid .wp-t:not(.gh) span,.wp.th-vivid .wp-t:not(.gh) .wp-x{color:inherit;opacity:.9}.wp.th-dark .wp-t:not(.gh){background:color-mix(in srgb,var(--c) 58%,#000);color:#fff;border-color:color-mix(in srgb,var(--c) 80%,#000)}.wp.th-dark .wp-t:not(.gh) span,.wp.th-dark .wp-t:not(.gh) .wp-x{color:#fff;opacity:.85}.wp.th-pastel .wp-t:not(.gh){background:color-mix(in srgb,var(--c) 34%,var(--solid,#fff))}.wp.th-line .wp-t:not(.gh){background:var(--solid,#fff);border:1.5px solid var(--c);border-left-width:6px}.wp-ths{display:flex;gap:4px;padding:6px 9px 4px;flex-wrap:wrap}.wp-ths button{font:inherit;font-size:12px;border:1px solid var(--ln);border-radius:12px;background:none;color:var(--tx);padding:2px 9px;cursor:pointer}.wp-ths button.on{background:var(--acc);border-color:var(--acc);color:#fff}.wp-ths+.wp-ths{padding-top:0}.wp-ck2r{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 6px}.wp-ck2{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--tx);cursor:pointer}.wp-more{margin-top:6px}.wp-more summary{cursor:pointer;font-size:12.5px;color:var(--sub)}.wp-more .wp-lb{margin-top:6px}.wpa{overflow-anchor:none;padding:6px 14px 24px;max-width:1100px}.wpa .wp-bar{margin:4px 0 8px}.wpa-ks{display:flex;gap:12px;flex-wrap:wrap;margin:8px 0 14px}.wpa-k{flex:1;min-width:170px;background:var(--solid,var(--card));border:1px solid var(--ln);border-radius:14px;padding:12px 16px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 4px 14px rgba(16,24,40,.05)}.wpa-k small{display:block;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--sub);margin-bottom:4px}.wpa-k b{display:block;font-size:30px;line-height:1.1;font-weight:700}.wpa-k b u{text-decoration:none;font-size:15px;font-weight:500;color:var(--sub)}.wpa-k em{display:block;font-style:normal;font-size:12.5px;color:var(--sub);margin-top:5px}.wpa-prog{height:6px;border-radius:99px;background:var(--ln);margin-top:9px;overflow:hidden}.wpa-prog i{display:block;height:100%;border-radius:99px}.wpa-pill{display:inline-block;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600}.wpa-pill.up{background:#e6f0fc;color:#1f5fb4}.wpa-pill.dn{background:#fdeadf;color:#b8480f}.wpa-2{display:grid;grid-template-columns:minmax(260px,2fr) 3fr;gap:14px;margin:0 0 14px;align-items:start}@media(max-width:900px){.wpa-2{grid-template-columns:1fr}}.wpa-card{background:var(--solid,var(--card));border:1px solid var(--ln);border-radius:14px;padding:14px 16px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 4px 14px rgba(16,24,40,.05);margin:0 0 14px}.wpa-2 .wpa-card{margin:0}.wpa-card h4{margin:0 0 10px;font-size:15px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.wpa-card h4 small{font-weight:400;font-size:12px;color:var(--sub)}.wpa-cl{display:flex;flex-direction:column;gap:2px}@media (min-width:900px){.wpa-2{align-items:stretch}.wpa-2>.wpa-card:first-child{position:relative;min-height:300px}.wpa-2>.wpa-card:first-child .wpa-cl{position:absolute;left:10px;right:10px;top:46px;bottom:12px;overflow:auto;scrollbar-width:thin}}.wpa-cr{padding:6px 8px;border-radius:9px;cursor:pointer}.wpa-cr:hover,.wpa-cr.on{background:color-mix(in srgb,var(--tx) 7%,transparent)}.wpa-cr .t{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;margin-bottom:4px}.wpa-cr .t b{font-weight:600;white-space:nowrap}.wpa-cr .s{font-size:11.5px;color:var(--sub);margin-top:3px}.wpa-cr .wpa-bar{height:7px}.wpa-cr .wpa-bar i{display:block;height:100%;border-radius:4px}.wpa-leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 6px;font-size:12.5px}.wpa-rd{display:flex;flex-wrap:wrap;gap:6px}.wpa-rd span{display:inline-flex;gap:6px;align-items:baseline;border:1px solid var(--ln);border-radius:8px;padding:3px 8px;font-size:12.5px}.wpa-rd i{font-style:normal;color:var(--sub)}.ncr{display:flex;gap:8px;align-items:center;padding:5px 2px;border-top:1px solid var(--ln);font-size:13px}.ncr .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ncr em{font-style:normal;color:var(--sub);white-space:nowrap}.ncr select{max-width:230px;font-size:12.5px}.ncr small{color:var(--sub);width:150px;text-align:right}#list .wpa .lbl input[type=date]{font:inherit;padding:2px 6px}.wpa-legs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding-bottom:4px}.wpa-legs .wpa-lg{flex:none;white-space:nowrap}.wpa-lg{display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:var(--tx)}.wpa-lg.on{font-weight:700;text-decoration:underline}.wpa-lg i{width:10px;height:10px;border-radius:3px;display:inline-block}.wpa-svg{width:100%;height:auto;display:block}.wpa-src{margin:6px 0 0;padding:8px 12px;border-radius:10px;background:var(--solid,var(--card));border:1px dashed var(--ln);font-size:12.5px;color:var(--sub)}.wpa-src b{color:var(--tx)}.jrs-sem{background:var(--solid,var(--card));border:1px dashed var(--ln);border-radius:12px;padding:10px 14px;font-size:13px;margin:0 0 12px}.jrs-sem.err{color:#b8480f}.jrs-pb{height:6px;border-radius:99px;background:var(--ln);margin-top:6px;overflow:hidden}.jrs-pb i{display:block;height:100%;background:#2a78d6}.jrs-sm{display:block;font-size:12px;color:var(--sub);margin-top:4px}.wpa{--z:1;--fs:14px;max-width:1480px!important;margin:0 auto;padding:18px 20px 60px!important;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:var(--tx)}#list:has(>.wpa){background:color-mix(in srgb,var(--tx) 5%,var(--solid,#fff))}.wpa *{font-family:inherit}.wpa .wp-b{font-size:13px;padding:5px 12px;border-radius:999px;background:color-mix(in srgb,var(--tx) 4%,var(--solid,#fff));border:1px solid var(--ln);box-shadow:none}.wpa .wp-b:hover{border-color:#2a78d6;color:#2a78d6}.wpa .wp-b.on{background:#2a78d6;border-color:#2a78d6;color:#fff;font-weight:500}.wpa .wp-bar{gap:6px;margin:0 0 12px}.wpa .wp-bar .lbl{font-weight:650;font-size:15px;padding:0 6px}.wpa-card h4{font-size:14px;font-weight:650}.wpa-n,.wpa-src{font-size:12.5px}.wpa input,.wpa select{font-size:13px}.wpa-pvs{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}.wpa-pv .pvl{max-height:150px;overflow:auto;scrollbar-width:thin}.wpa-pv h5{margin:0 0 6px;font-size:13px}.wpa-pv a{display:flex;justify-content:space-between;gap:8px;padding:3px 6px;border-radius:7px;font-size:13px;cursor:pointer}.wpa-pv a:hover,.wpa-pv a.on{background:color-mix(in srgb,var(--tx) 8%,transparent)}.wpa-pv a.on span{font-weight:700}.wpa-pv .tot{display:flex;justify-content:space-between;border-top:1px solid var(--ln);margin-top:4px;padding:4px 6px;font-weight:700;font-size:13px}.wpa-fl{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}.wpa-fl label{display:flex;flex-direction:column;font-size:11.5px;color:var(--sub);gap:2px}.wpa-fl input,.wpa-fl select{font:inherit;font-size:13px;padding:4px 7px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx)}.wpa-rt td,.wpa-rt th{padding:5px 8px;text-align:left;border-bottom:1px solid var(--ln);vertical-align:top}.wpa-rt th{font-size:11.5px;color:var(--sub);text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}.wpa-rt tr[data-a]{cursor:pointer}.wpa-rt td.sc,.wpa-rt th.sc{width:26px;padding:0 4px;cursor:cell;user-select:none;text-align:center}.wpa-rt td.sc i,.wpa-rt th.sc i{display:inline-block;width:15px;height:15px;border:1.5px solid var(--sub);border-radius:4px;vertical-align:middle;background:var(--solid,var(--card))}.wpa-rt tr.sel td{background:color-mix(in srgb,var(--ac,#2a78d6) 14%,var(--solid,var(--card)))}.wpa-rt tr.sel td.sc i,.wpa-rt th.sc.on i{background:var(--ac,#2a78d6);border-color:var(--ac,#2a78d6);box-shadow:inset 0 0 0 2px var(--solid,var(--card))}.wpa-rt td.cq{cursor:pointer}.wpa-rt td.cq:hover{text-decoration:underline dotted}#wpr-sb{position:sticky;bottom:0;z-index:5}.wpa-sb{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:9px 12px;margin-top:8px;border-radius:12px;background:var(--solid,var(--card));border:1px solid color-mix(in srgb,var(--ac,#2a78d6) 40%,transparent);box-shadow:0 -4px 16px rgba(0,0,0,.18)}.wpa-sb:empty{display:none}.wpa-sb strong{font-size:16px;color:var(--ac,#2a78d6)}.wpa-sb input{flex:1 1 180px;min-width:150px}.wpa-sb .wp-b i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px}.wpa-bd{margin:-2px 0 8px 10px;padding:6px 8px;border-left:3px solid color-mix(in srgb,var(--ac,#2a78d6) 40%,transparent);font-size:12.5px}.wpa-bd a{display:flex;justify-content:space-between;gap:8px;padding:2px 0;cursor:pointer}.wpa-bd a:hover{text-decoration:underline}.wpa-bd a span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wpa-bd a b{white-space:nowrap;font-variant-numeric:tabular-nums}.wpa-bd .bg{display:flex;align-items:baseline;gap:2px}.wpa-bd .bg a{flex:1;min-width:0}.wpa-bd i.bx{width:16px;flex:none;cursor:pointer;color:var(--sub);font-style:normal;user-select:none}.wpa-bd .bs{margin-left:18px;color:var(--sub);font-size:12px}.wpa-2>.wpa-card.bd{min-height:0!important}.wpa-2>.wpa-card.bd .wpa-cl{position:static!important;overflow:visible!important}.wpa-bd em,.wpa-bd .tt{display:block;color:var(--sub);margin-top:3px}.wpa-rt td{white-space:nowrap}.wpa-rt td.ds{white-space:normal;min-width:220px;color:var(--tx)}.wpa-rt tr.dh td{background:color-mix(in srgb,var(--ac,#2a78d6) 9%,var(--solid,var(--card)));border-top:2px solid color-mix(in srgb,var(--ac,#2a78d6) 30%,transparent);padding:7px 8px}.wpa-rt tr.dh b{font-size:13.5px}.wpa-rt tr.dh span{float:right;font-weight:700;color:var(--sub);font-variant-numeric:tabular-nums}#list .wpa-fb{position:sticky;top:0;z-index:6;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--solid,var(--card));border:1px solid var(--ln);border-radius:12px;padding:8px 10px;margin:0 0 12px;box-shadow:0 4px 14px rgba(16,24,40,.08)}.wpa-fb #wpr-q{flex:1 1 200px!important;width:auto!important;max-width:none!important;min-width:180px;font:inherit;font-size:14px;padding:7px 10px;border:1px solid var(--ln);border-radius:9px}.wpa-fb .mm{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;color:var(--sub)}.wpa-fb .mm input{width:48px!important;flex:none!important;font:inherit;padding:4px 6px}.wpa-fb .sp{display:none}.wpa-cr.off{opacity:.45}.wpa-ins{background:color-mix(in srgb,#f5b301 12%,var(--solid,var(--card)));border:1px solid color-mix(in srgb,#f5b301 40%,transparent);border-radius:12px;padding:9px 14px;margin:0 0 14px;font-size:13.5px;line-height:1.6}.wpa-hm{border-collapse:separate;border-spacing:3px;width:100%}.wpa-hm th{font-size:12px;color:var(--sub);font-weight:600}.wpa-hm td{height:30px;border-radius:6px;text-align:center;font-size:11.5px;font-variant-numeric:tabular-nums;background:color-mix(in srgb,var(--tx) 4%,transparent)}.wpa-hm td.hl{background:none;color:var(--sub);text-align:right;padding-right:6px;width:48px}.wpa-rt tr.dz td{background:color-mix(in srgb,var(--tx) 5%,transparent)}.wpa-rt tr.nd td{border-top:2px solid color-mix(in srgb,var(--tx) 22%,transparent)}.wpa-rt td.dt{min-width:74px}.wpa-rt td.dt b{display:block;font-size:15px;font-weight:800;line-height:1.1}.wpa-rt td.dt small{display:block;font-size:11px;color:var(--sub);text-transform:uppercase;letter-spacing:.03em}.wpa-rt .tm{display:inline-block;font-variant-numeric:tabular-nums;font-weight:700;font-size:13.5px;color:var(--ac,#2a78d6);background:color-mix(in srgb,var(--ac,#2a78d6) 11%,transparent);border-radius:7px;padding:2px 9px}.wpa-rt .tm em{font-style:normal;opacity:.55;margin:0 4px}.wpa-rt .hr{font-variant-numeric:tabular-nums;font-weight:800;font-size:14px}.wpa-gp{display:inline-block;color:#fff;border-radius:99px;padding:1px 9px;font-size:11.5px;font-weight:600}.wpa-rt tr[data-a]:hover{background:color-mix(in srgb,var(--tx) 6%,transparent)}.wpa-rt td i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}.wpa-k small{display:block;color:var(--sub);font-size:11.5px}.wpa-k b{font-size:20px}.wpa-k em{display:block;font-style:normal;color:var(--sub);font-size:11.5px}.wpa-ch{display:flex;align-items:flex-end;gap:3px;height:140px;margin:6px 0 14px;padding:4px 0;border-bottom:1px solid var(--ln)}.wpa-b{flex:1;min-width:6px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.wpa-b span{font-size:9.5px;color:var(--sub);margin-top:3px;white-space:nowrap}.wpa-s{width:100%;max-width:34px;display:flex;flex-direction:column-reverse;border-radius:3px 3px 0 0;overflow:hidden;min-height:1px}.wpa-s i{display:block;min-height:1px}.wpa-t{width:100%;border-collapse:collapse;font-size:calc(13px*var(--z,1))}.wpa-t th{text-align:left;color:var(--sub);font-weight:500;font-size:11.5px;padding:3px 6px}.wpa-t td{padding:5px 6px;border-top:1px solid var(--ln)}.wpa-t tr[data-a]{cursor:pointer}.wpa-t tr[data-a]:hover,.wpa-t tr.on{background:rgba(127,127,127,.1)}.wpa-t td i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}.wpa-bar{height:7px;background:var(--ln);border-radius:4px;overflow:hidden;min-width:80px}.wpa-t td .wpa-bar i{display:block;height:100%;margin:0;border-radius:0;margin:0}.wpa-n{color:var(--sub);font-size:12.5px}.wpa-up{color:#c98500}.wpa-dn{color:var(--sub)}.wpa-rh{display:flex;gap:10px;align-items:center;margin:16px 0 6px}.wpa-rh input{flex:1;max-width:300px;font:inherit;padding:5px 10px;border:1px solid var(--ln);border-radius:14px;background:var(--card);color:var(--tx)}.wpa-rh a{cursor:pointer;color:var(--acc)}.wpa-rec>div{display:flex;gap:10px;align-items:baseline;padding:4px 2px;border-top:1px solid var(--ln);font-size:calc(12.5px*var(--z,1))}.wpa-rec span{width:92px;flex:none;color:var(--sub)}.wpa-rec em{min-width:42px;white-space:nowrap;flex:none;font-style:normal;color:var(--sub)}.wpa-rec b{flex:1;font-weight:500;min-width:0}.wpa-rec u{text-decoration:none;color:var(--sub);flex:none}.wpa-ed{margin:0 0 10px}.wpa-ed summary{cursor:pointer;color:var(--sub);font-size:12.5px}.wpa-ed textarea{display:block;width:100%;max-width:520px;box-sizing:border-box;margin:6px 0;font:inherit;font-size:12.5px;padding:6px 8px;border:1px solid var(--ln);border-radius:8px;background:var(--card);color:var(--tx)}.wpa-g{width:56px;font:inherit;padding:2px 5px;border:1px solid var(--ln);border-radius:6px;background:transparent;color:var(--tx);text-align:center}.wpa-ok{color:#199e70}.wpa-tw td,.wpa-tw th{text-align:center}.wpa-tw td:first-child,.wpa-tw th:first-child{text-align:left}.wp-rt{position:absolute;left:0;right:0;top:0;height:6px;cursor:ns-resize;touch-action:none}.wp-t:focus-visible,.wp-b:focus-visible,.wp-t button:focus-visible{outline:2px solid var(--acc);outline-offset:1px}.wp-pa.nf{right:0}.wp-pa.hid{display:none}.wp-src{margin:0 0 8px}.wp-src .wp-b{display:inline-flex;align-items:center;gap:5px}.wp-src i{width:8px;height:8px;border-radius:50%;flex:none}.wp-t.sm{display:flex;gap:6px;align-items:center;padding:0 22px 0 5px;white-space:nowrap}.wp-t.sm b{display:inline;flex:0 1 auto;min-width:0}.wp.lkd .wp-t.sm{padding-right:5px}.wp.lkd .wp-t .wp-x{display:none!important}.wp-t.sm .wp-tm{flex:none;font-size:calc(10.5px*var(--z,1))}.wp-t .wp-tm{display:block;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wp-ch{flex-wrap:wrap}.wp-ch .wp-b{white-space:nowrap}.wp-t.sm .wp-tm{display:inline}.wp-t .wp-rm{display:block;font-size:calc(11px*var(--z,1));font-weight:700;opacity:.95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wp-t.sm .wp-rm{display:inline;flex:none}.wp-bx .wp-rm{display:block!important;font-weight:700}.wp-bx.sm .wp-rm{display:inline!important}.wp-ed{border:1px solid var(--acc);border-radius:10px;padding:8px 9px;margin:0 0 10px;background:var(--card)}.wp-edt{display:flex;gap:6px;align-items:center;margin-bottom:6px}.wp-edt b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wp-edt button{border:none;background:none;color:var(--sub);cursor:pointer;font-size:14px;padding:2px 5px}.wp-tfs{display:flex;gap:6px}.wp-tfs label,.wp-lb{display:flex;flex-direction:column;font-size:11px;color:var(--sub);gap:2px;flex:1;min-width:0}.wp-tfs input,.wp-lb textarea{box-sizing:border-box;width:100%;font:inherit;font-size:calc(13px*var(--z,1));color:var(--tx);background:var(--bg,transparent);border:1px solid var(--ln);border-radius:6px;padding:4px 6px}.wp-tfs input{text-align:center;font-variant-numeric:tabular-nums}.wp-lb{margin-top:6px}.wp-lb textarea{resize:vertical}.wp-edb{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}.wp-seg .wp-b.on,.wp-ch .wp-b.on{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:600}.wp-pt{flex:none;font-style:normal;font-size:11px;color:var(--acc);font-variant-numeric:tabular-nums;white-space:nowrap}.wp-t0{margin:0 0 8px;font-size:12px;color:var(--sub)}.wp-t0 label{display:flex;gap:6px;align-items:center;margin-bottom:4px}.wp-t0 input{width:64px;box-sizing:border-box;font:inherit;text-align:center;border:1px solid var(--ln);border-radius:6px;padding:2px 4px;background:var(--card);color:var(--tx)}.wp-t0 small{display:block;line-height:1.35}@media print{@page{size:landscape;margin:10mm}body.wp-printing *{visibility:hidden!important}body.wp-printing .wp-main,body.wp-printing .wp-main *{visibility:visible!important}body.wp-printing .wp-main{position:absolute;left:0;top:0;width:100%;min-width:0}body.wp-printing .wp-bar button,body.wp-printing .wp-x,body.wp-printing .wp-ck,body.wp-printing .wp-rs,body.wp-printing .wp-tabs,body.wp-printing .wp-seg{display:none!important}body.wp-printing .wp-bar .sp{display:none}body.wp-printing .wp-t,body.wp-printing .wp-f,body.wp-printing .wp-ld i{-webkit-print-color-adjust:exact;print-color-adjust:exact}}.wp-pi{align-items:flex-start}.wp-pi .wp-nm{flex:1 1 auto!important;min-width:70px!important}.wp-pi input.wp-rin{width:52px!important;min-width:0!important;max-width:52px!important;flex:none!important;height:auto!important;padding:2px 3px!important;margin:0!important;box-shadow:none!important;border-radius:6px!important;background:transparent!important;font-size:12px!important}.wp-pi input.wp-rin.wp-n{width:30px!important;max-width:30px!important}.wp-pi span{white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden!important;line-height:1.25}.wp-pi .wp-rin{border-color:transparent;color:var(--sub);margin-top:-1px}.wp-pi:hover .wp-rin,.wp-pi .wp-rin:focus{border-color:var(--ln);color:var(--tx)}.wp-rin{box-sizing:border-box;width:46px;flex:none;text-align:center;font:inherit;font-size:calc(12px*var(--z,1));color:var(--tx);background:transparent;border:1px solid var(--ln);border-radius:6px;padding:2px 3px;font-variant-numeric:tabular-nums}.wp-rin.wp-n{width:30px}.wp-rin:focus{outline:2px solid var(--acc);background:var(--card)}.wp-pi{cursor:pointer}.wp-pi em{flex:none}.wp-rsz{width:8px;flex:none;cursor:col-resize;align-self:stretch;border-radius:4px;margin:0 -4px;position:relative;z-index:2}.wp-rsz:hover,.wp-rsz.on{background:color-mix(in srgb,var(--acc) 35%,transparent)}.wp-t.gh{border:1.5px dashed var(--c);background:color-mix(in srgb,var(--c) 8%,transparent);pointer-events:none;opacity:.9}.wp-t.gh em{font-style:normal;font-weight:700;margin-right:4px;color:var(--c)}.wp-h.cur{box-shadow:inset 0 -2px var(--acc)}.wp-lh{font-size:11.5px;font-weight:600;color:var(--sub);margin:8px 2px 2px;text-transform:uppercase;letter-spacing:.03em}.wp-fl.full{left:0;width:auto;border-left:none}.wp-fl.full .wp-f{font-size:11.5px}.wp-seg{display:inline-flex;border:1px solid var(--ln);border-radius:8px;overflow:hidden}.wp-seg .wp-b{border:none;border-radius:0}.wp-xn{font-size:12px;color:var(--sub)}.wp-kpi b[title]{cursor:help;border-bottom:1px dotted var(--sub)}'
    + '@media(max-width:759px){.wp{flex-direction:column;padding:4px 8px 20px}.wp-main{width:100%;min-width:0!important}.wp-pal{width:auto;align-self:stretch;position:static}.wp-tabs{display:flex;gap:6px;margin:0 0 8px;overflow:auto}.wp-tabs .wp-b.on{background:var(--acc);color:#fff;border-color:var(--acc)}}.wp-top .wp-bar{align-items:center;gap:8px}.wp-top .wp-bar .lbl{font-weight:650;font-size:15px;min-width:150px;padding:7px 14px;border-radius:10px;background:var(--card);border:1px solid var(--ln);text-align:center}.wp-b.wp-ib{width:36px;height:36px;min-width:36px;min-height:36px;padding:0;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:var(--card);border:1px solid var(--ln);color:var(--sub,var(--tx));line-height:1;position:relative}.wp-b.wp-ib:hover{background:color-mix(in srgb,var(--acc) 10%,var(--card));color:var(--tx);border-color:color-mix(in srgb,var(--acc) 45%,var(--ln))}.wp-b.wp-ib:active{transform:scale(.94)}.wp-b.wp-ib.on{background:var(--acc);color:#fff;border-color:var(--acc)}.wp-i{display:block;flex:none}.wp-b.wp-pr{height:36px;min-height:36px;border-radius:10px;padding:0 15px 0 12px;display:inline-flex;align-items:center;gap:7px;background:linear-gradient(135deg,var(--acc),color-mix(in srgb,var(--acc) 65%,#7c3aed));color:#fff;border:1px solid transparent;font-weight:600;box-shadow:0 2px 8px color-mix(in srgb,var(--acc) 35%,transparent)}.wp-b.wp-pr:hover{filter:brightness(1.08)}.wp-b.wp-pr:active{transform:scale(.97)}.wp-top .wp-seg{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--ln);border-radius:12px;background:var(--card);overflow:visible}.wp-top .wp-seg .wp-b{border:none;border-radius:9px;height:30px;min-height:30px;min-width:34px;padding:0 10px;background:transparent;display:inline-flex;align-items:center;justify-content:center;color:var(--sub,var(--tx));font-weight:600}.wp-top .wp-seg .wp-b:hover{background:color-mix(in srgb,var(--acc) 10%,transparent);color:var(--tx)}.wp-top .wp-seg .wp-b.on{background:var(--acc);color:#fff}.wp-mw .wp-bd{position:absolute;top:-6px;right:-6px;margin:0;border-radius:9px;padding:1px 5px}@media(max-width:760px){.wp-b.wp-pr .wp-pt2{display:none}.wp-b.wp-pr{padding:0 11px}.wp-top .wp-bar .lbl{min-width:0;padding:6px 10px}}'
    + '.wp-top{container-type:inline-size;position:relative;z-index:40}.wp-nv{display:inline-flex;align-items:center;gap:6px}.wp-top .wp-bar{gap:10px;margin:4px 0 8px}.wp-top .wp-bar .lbl{border:0;background:none;padding:0 4px;min-width:138px;font-size:calc(16px*var(--z,1));font-weight:700;white-space:nowrap;text-transform:none;letter-spacing:0;color:var(--tx)}.wp-b.wp-td{border-radius:10px;color:var(--acc);font-weight:600}'
    + '.wp-top .wp-seg{background:color-mix(in srgb,var(--tx) 7%,transparent);border:0;border-radius:11px}.wp-top .wp-seg .wp-b{padding:0 12px;font-size:calc(13px*var(--z,1))}.wp-top .wp-seg .wp-b.on{background:var(--solid,var(--card));color:var(--tx);box-shadow:0 1px 3px rgba(0,0,0,.18)}.wp-b.wp-an{width:auto;padding:0 13px 0 10px;gap:7px;font-weight:600}.wp-b.wp-pr{background:var(--acc);box-shadow:none}@container (max-width:1180px){.wp-bar:has(.wp-td) .wp-an span{display:none}.wp-bar:has(.wp-td) .wp-b.wp-an{width:36px;padding:0}}@container (max-width:960px){.wp-lg{display:none}}@container (max-width:1010px){.wp-an span{display:none}.wp-b.wp-an{width:36px;padding:0}}@container (max-width:900px){.wp-top .wp-bar{gap:7px}.wp-top .wp-seg .wp-b{padding:0 9px}}'
    + '.wp-top .wp-kpi{gap:6px 22px;align-items:center;font-size:calc(13.5px*var(--z,1));margin:0 0 8px;min-height:30px}.wp-s{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.wp-s b{font-size:calc(16px*var(--z,1));font-weight:700;font-variant-numeric:tabular-nums}.wp-pg{width:74px;height:5px;border-radius:3px;background:color-mix(in srgb,var(--tx) 13%,transparent);overflow:hidden}.wp-pg i{display:block;height:100%;border-radius:3px;background:#2a9d62}.wp-lkc{color:var(--tx);background:color-mix(in srgb,var(--tx) 7%,transparent);border-radius:8px;padding:4px 10px 4px 7px;font-size:calc(12.5px*var(--z,1))}.wp-lkc .wp-i{width:15px;height:15px}.wp-top .wp-tabs{display:flex;gap:6px;margin:0 0 10px}.wp-tabs .wp-b.on{background:var(--acc);color:#fff;border-color:var(--acc)}'
    + '.wp-more{margin-left:auto;display:inline-flex;align-items:center;gap:3px;font:inherit;font-size:calc(13px*var(--z,1));color:var(--sub);border:0;background:none;border-radius:8px;padding:5px 6px 5px 9px;cursor:pointer}.wp-more:hover{color:var(--tx);background:color-mix(in srgb,var(--tx) 7%,transparent)}.wp-more .wp-i{width:16px;height:16px;transition:transform .18s}.wp-more.on .wp-i{transform:rotate(180deg)}'
    + '.wp-kd{display:flex;flex-wrap:wrap;gap:8px 28px;padding:9px 14px 10px;margin:0 0 10px;border-radius:12px;background:var(--card);border:1px solid var(--ln)}.wp-kd small{display:block;font-size:calc(12px*var(--z,1));color:var(--sub);line-height:1.35}.wp-kd b{font-size:calc(14.5px*var(--z,1));font-weight:650;font-variant-numeric:tabular-nums}.wp-kd em{font-style:normal;font-weight:500;color:var(--sub);font-size:calc(12.5px*var(--z,1))}.wp-kd .wp-nck{font:inherit;text-align:left;border:0;background:none;color:inherit;padding:2px 8px;margin:-2px -8px;border-radius:8px}.wp-kd .wp-nck em{color:var(--acc)}.wp-kd .wp-nck:hover,.wp-kd .wp-nck.on{background:rgba(229,160,0,.16)}'
    + '.wp-head .wp-gut{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}.wp-z{width:28px;height:24px;display:grid;place-items:center;border:0;background:none;border-radius:7px;color:var(--sub);cursor:pointer}.wp-z:hover{background:color-mix(in srgb,var(--acc) 12%,transparent);color:var(--acc)}.wp-z .wp-i{width:16px;height:16px}'
    + '.wp-mm{min-width:290px;max-height:min(74vh,640px);overflow:auto;padding:6px}.wp-mh{font-size:12px;color:var(--sub);padding:9px 9px 3px}.wp-mh:not(:first-child){border-top:1px solid var(--ln);margin-top:5px}.wp-mi i{display:grid;place-items:center;color:var(--sub)}.wp-mi kbd{margin-left:auto;font:inherit;font-size:12px;color:var(--sub)}.wp-mi{white-space:nowrap}'
    + '@media(max-width:759px){.wp-top{container-type:normal}.wp-top .wp-bar{gap:8px;row-gap:9px}.wp-nv{flex:1}.wp-nv .lbl{flex:1}.wp-top .wp-bar>.sp{flex:0 0 100%;height:0;margin:-5px 0}.wp-top .wp-seg{flex:1 1 0;min-width:0}.wp-top .wp-seg .wp-b{flex:1 1 auto;min-width:0;height:38px;font-size:14px;padding:0 4px}.wp-b.wp-ib,.wp-b.wp-pr,.wp-b.wp-td{min-width:44px;height:44px;min-height:44px}.wp-b.wp-an{width:44px;padding:0}.wp-an span{display:none}.wp-b.wp-td{padding:0 12px;font-size:14px}.wp-top .wp-kpi{gap:4px 12px;font-size:13px}.wp-s{gap:4px}.wp-s b{font-size:14.5px}.wp-pg{display:none}.wp-more{min-height:40px;min-width:32px;padding:0;justify-content:center;font-size:0}.wp-more .wp-i{width:20px;height:20px}.wp-tabs .wp-b{flex:1;min-height:40px;padding:0 4px}.wp-mi{padding:12px 9px;font-size:15px}.wp-mm{position:fixed;left:10px;right:10px;bottom:10px;top:auto;max-height:70vh}.wp-kd{gap:10px 22px}.wp-nck{min-height:40px}}@media(prefers-reduced-motion:reduce){.wp-more .wp-i{transition:none}}'
    + '.wp-ln.ww{background:repeating-linear-gradient(135deg,rgba(37,99,207,.12) 0 6px,rgba(37,99,207,.03) 6px 12px);border-radius:6px}.wp-ln.ww span{color:#2b4f8f}.wp-pfc{font-size:12px;text-transform:none;letter-spacing:0}.wp-ln{display:grid;place-items:center}.wp-ln span{position:static;font-size:12px;opacity:1}.wp-gut i{font-size:12px;font-variant-numeric:tabular-nums}.wp-body .wp-gut i:first-child{transform:none}.wp-h em{font-size:calc(12.5px*var(--z,1))}.wp-t{font-size:calc(13px*var(--z,1))}.wp-t span,.wp-t.sm .wp-tm{font-size:calc(12px*var(--z,1))}.wp-t.sm{font-size:calc(12.5px*var(--z,1))}.wp-f{font-size:12px;line-height:1.2}.wp-bx{font-size:12.5px}.wp-ld{height:5px;border-radius:3px}.wp-ld i{background:#2a9d62}.wp-gut{width:44px}.wp-col.off{background-image:repeating-linear-gradient(-45deg,color-mix(in srgb,var(--tx) 5%,transparent) 0 8px,transparent 8px 16px)}'
    + '</style>';

  function catFieldHTML(t) { const m = catMain(t), cd = catDict(), opts = Object.keys(cd).filter(k => k !== "Обед").map(k => cd[k].map(c => '<option value="' + esc(c) + '">' + esc(k) + "</option>").join("")).join("");
    return '<label class="wp-lb">Категория (справочник) <span style="opacity:.6">' + esc(m ? m.grp : "") + '</span><input class="wp-tc" list="wp-cl" placeholder="начни вводить: коорд…" autocomplete="off" value="' + esc(m ? m.name : "") + '"><datalist id="wp-cl">' + opts + "</datalist></label>"; }
  function catPick(v) { v = String(v || "").trim(); const t = S.tasks[W.ec]; if (!t) return; if (!v) { catSet(t.id, ""); render(); return; } const q = v.toLowerCase(), all = []; const cd = catDict(); Object.keys(cd).forEach(k => { if (k !== "Обед") cd[k].forEach(c => all.push(c)); });
    const hit = all.filter(c => c.toLowerCase() === q), m = hit.length ? hit : all.filter(c => c.toLowerCase().startsWith(q)), m2 = m.length ? m : all.filter(c => c.toLowerCase().indexOf(q) >= 0);
    if (m2.length === 1) { catSet(t.id, m2[0]); render(); } else { toast(m2.length ? "Уточни: " + m2.slice(0, 4).join(", ") + (m2.length > 4 ? "…" : "") : "Нет такой категории в справочнике"); edRefresh(); } }
  function edHTML() {
    if (W.shw) return shHTML();
    const t = W.ec && S.tasks[W.ec]; if (!t || !t.plan_start) return "";
    const s = minOf(t.plan_start), d = t.est_minutes || 30, e = Math.min(s + d, 1440);
    const lk = locked(); let hx = '<div class="wp-ed"><div class="wp-edt"><b title="' + esc(t.title || "") + '">' + esc(tName(t)) + '</b><button type="button" data-a="wped0" aria-label="Закрыть карточку">✕</button></div>'
      + (lk ? '<div class="wp-lkb">🔒 План утверждён — время, длительность и название менять через мастер <button type="button" class="wp-b" data-a="wzopen">✎ Изменить в мастере</button></div>' : '')
      + '<div class="wp-tfs"><label>Начало<input class="wp-tf" data-f="s" value="' + hh(s) + '" inputmode="numeric" aria-label="Начало"></label><label>Конец<input class="wp-tf" data-f="e" value="' + hh(e) + '" inputmode="numeric" aria-label="Конец"></label><label>Длительность<input class="wp-tf" data-f="d" value="' + fdur(d) + '" inputmode="numeric" aria-label="Длительность" title="90 — минуты, 2 — часы, 1,5 или 1:30 — часы"></label></div>'
      + catFieldHTML(t)
      + '<label class="wp-lb">Задача целиком<textarea class="wp-tt" rows="3" aria-label="Полный текст задачи">' + esc(t.title || "") + '</textarea></label>'
      + '<label class="wp-lb">Заметка<textarea class="wp-tn" rows="3" aria-label="Заметка">' + esc(t.note || "") + '</textarea></label>'
      + '<div class="wp-edb"><button type="button" class="wp-b" data-a="wpdone" data-id="' + t.id + '">' + (t.done ? "Вернуть в работу" : "✓ Выполнено") + '</button><button type="button" class="wp-b" data-a="wpunplan" data-id="' + t.id + '">Снять с плана</button></div></div>';
    if (lk && (/совещ|отсутств/i.test(t.category || "") || (() => { try { const R = revGet(W.mon), rv = R.revs[R.revs.length - 1]; return !rv || !rv.slots.some(x => x.id === t.id); } catch (e) { return false; } })())) hx = hx.replace(/<\/div><\/div>$/, '<button type="button" class="wp-b" data-a="wpmtgrm" data-id="' + t.id + '" title="Встреча отменена или перенесена: убрать из утверждённого плана">🗑 Убрать из плана (лишняя/отменена)</button></div></div>');
    return lk ? hx.replace(/class="wp-tf"/g, 'class="wp-tf" readonly').replace('class="wp-tt"', 'class="wp-tt" readonly').replace(/<button type="button" class="wp-b" data-a="wpunplan"[^>]*>[^<]*<\/button>/, '') : hx;
  }
  function edRefresh() { const el = document.querySelector(".wp-edh"); if (el) el.innerHTML = edHTML(); }
  function edCommit(f, v) { if (locked()) { lockHint(); edRefresh(); return; }
    const t = W.ec && S.tasks[W.ec]; if (!t || !t.plan_start) return; const day = dayOf(t.plan_start); let s = minOf(t.plan_start), d = t.est_minutes || 30, e = Math.min(s + d, 1440);
    if (f === "s") { const m = pTime(v); if (m == null || m >= 1440) { toast("Не понял время начала — например 9:30 или 930"); edRefresh(); return; } s = m; }
    else if (f === "e") { const m = pTime(v); if (m == null) { toast("Не понял время конца — например 11:00 или 1100"); edRefresh(); return; } if (m <= s) { toast("Конец должен быть позже начала"); edRefresh(); return; } d = m - s; }
    else { const m = pDur(v); if (!m) { toast("Не понял длительность — 90, 1:30 или 1,5"); edRefresh(); return; } d = m; }
    d = clamp(d, 1, 1440 - s); if (f === "s" && s + d > 1440) s = 1440 - d;
    upd(t.id, { plan_start: isoAt(day, s), est_minutes: d }); W.day = day; render();
  }
  const WI = { l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', today: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>', chart: '<path d="M4 19V5M4 19h16"/><path d="M8 15l4-5 3 3 5-6"/>', spark: '<path d="M11 3l1.9 5.4L18.5 10l-5.6 1.7L11 17l-1.9-5.3L3.5 10l5.6-1.6z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>', exp: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', col: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', pip: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="12" y="11" width="7" height="6" rx="1.4" fill="currentColor"/>', dots: '<circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/>', wk: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9.3 5v14M14.7 5v14"/>', dy: '<rect x="7" y="5" width="10" height="14" rx="2"/>', minus: '<path d="M6 12h12"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2.2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', dn: '<path d="M6 9l6 6 6-6"/>', undo: '<path d="M4 9h10a5 5 0 0 1 0 10h-3"/><path d="M8 5L4 9l4 4"/>', redo: '<path d="M20 9H10a5 5 0 0 0 0 10h3"/><path d="M16 5l4 4-4 4"/>', copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M5 15.5a1.5 1.5 0 0 1-.5-1V6A1.5 1.5 0 0 1 6 4.500h8.500a1.500 1.500 0 0 1 1 .5"/>', fact: '<rect x="5" y="4.500" width="14" height="16" rx="2"/><path d="M9 3h6v3H9zM8.500 13.500l2.400 2.400 4.600-4.800"/>', tbl: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M4 14.500h16M10 5v14"/>', link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>', up: '<path d="M12 15V4M7.500 8.500L12 4l4.500 4.500M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', book: '<path d="M5 5.500A1.500 1.500 0 0 1 6.500 4H19v13H6.500A1.500 1.500 0 0 0 5 18.500zM5 18.500A1.500 1.500 0 0 0 6.500 20H19v-3"/>', db: '<ellipse cx="12" cy="6.500" rx="7" ry="2.800"/><path d="M5 6.500v11c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800v-11M5 12c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800"/>', prn: '<path d="M7 9V4h10v5M7 17H5a1.500 1.500 0 0 1-1.500-1.500v-5A1.500 1.500 0 0 1 5 9h14a1.500 1.500 0 0 1 1.500 1.500v5A1.500 1.500 0 0 1 19 17h-2M7 14h10v6H7z"/>', mv: '<path d="M4 12h14M13 7l5 5-5 5"/>', check: '<path d="M5 12.5l4.5 4.5L19 7"/>', rep: '<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M3.5 11V9.5A3.5 3.5 0 0 1 7 6h13.5"/><path d="M7 21.5L3.5 18 7 14.5"/><path d="M20.5 13v1.5A3.5 3.5 0 0 1 17 18H3.5"/>', plus: '<path d="M6 12h12M12 6v12"/>' };
  const wi = n => '<svg class="wp-i" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + WI[n] + "</svg>";
  const segB = (o, cur, act, lb) => '<span class="wp-seg" role="group" aria-label="' + lb + '">' + o.map(x => '<button type="button" class="wp-b' + (cur === x[0] ? " on" : "") + '" data-a="' + act + '" data-k="' + x[0] + '" aria-pressed="' + (cur === x[0]) + '" title="' + x[2] + '">' + x[1] + "</button>").join("") + "</span>";
  const viewBar = () => segB([["wk", "Неделя", "Пять дней рядом"], ["day", "День", "Один день крупно"]], W.v, "wpview", "Неделя или день");
  const zoomB = () => '<button type="button" class="wp-z" data-a="wpzoom" data-k="1" title="Сетка крупнее" aria-label="Крупнее">' + wi("plus") + '</button><button type="button" class="wp-z" data-a="wpzoom" data-k="-1" title="Сетка мельче" aria-label="Мельче">' + wi("minus") + "</button>";
  function printPlan() { document.body.classList.add("wp-printing"); const off = () => { document.body.classList.remove("wp-printing"); window.removeEventListener("afterprint", off); }; window.addEventListener("afterprint", off); setTimeout(() => window.print(), 50); }
  const modeBar = () => segB([["plan", "План", "Только план"], ["both", "Вместе", "План и факт рядом"], ["fact", "Факт", "Только факт"]], W.md, "wpmode", "Что показывать");
  function xlBar() { const x = W.xl; return x && x.need && !W.off ? '<button type="button" class="wp-b" data-a="wpxlgo" title="Excel-файл: нужно снова разрешить доступ">Открыть Excel</button>' : ""; }
  function mmHTML(late) {
    const x = W.xl, it = (a, t, ic, extra) => '<button type="button" class="wp-mi" role="menuitem" data-a="' + a + '"' + (extra || "") + "><i>" + wi(ic) + "</i>" + t + "</button>";
    const th = (k, t) => '<button type="button" data-a="wpth" data-k="' + k + '" class="' + (W.th === k ? "on" : "") + '">' + t + "</button>", hd = t => '<div class="wp-mh">' + t + "</div>", lk = locked(), nar = narrow();
    return '<div class="wp-mm" role="menu">' + hd("Вид") + '<div class="wp-ths">' + th("soft", "Мягкая") + th("pastel", "Пастель") + th("vivid", "Сочная") + th("dark", "Тёмная") + th("line", "Контур") + "</div>"
      + (nar ? it("wpzoom", "Сетка крупнее", "plus", ' data-k="1"') + it("wpzoom", "Сетка мельче", "minus", ' data-k="-1"') : it("wpfw", W.fw ? "Вернуть меню слева" : "На всю ширину экрана", W.fw ? "col" : "exp"))
      + (lk ? "" : hd("План") + (late ? it("wpmove", "Перенести несделанное (" + late + ")", "mv") : "") + it("wpundo", "Отменить <kbd>Ctrl+Z</kbd>", "undo") + it("wpredo", "Вернуть <kbd>Ctrl+Y</kbd>", "redo")
        + hd("Заполнить пустые дни") + it("wpfill", "Как на прошлой неделе", "copy", ' data-k="prev"') + it("wpfill", "Из факта прошлой недели", "fact", ' data-k="fact"') + it("wpfill", "Типичная неделя из истории", "spark", ' data-k="typ"'))
      + hd("Поделиться") + it("wpshare", "Ссылка для наблюдателя", "link") + it("wpprint", "Печать или PDF", "prn") + it("wpbusy", "Выгрузить «Занят» в Битрикс24", "up") + it("wpbusyx", "Убрать «Занят» из Битрикс24", "x")
      + hd("Факт из Excel") + it("wpxl", x ? "Файл: " + esc(x.name || "без имени") + ", сменить" : "Подключить файл…", "tbl") + (x ? it("wpxlx", "Отключить файл", "x") : "") + it("wphist", "Загрузить прошлые отчёты…", "book") + (W.off ? "" : it("wphdb", "Перенести историю в базу…", "db")) + "</div>";
  }

  /* ===== Аналитика времени (📈 в шапке «Плана недели»): факт из Excel-отчётов/журнала + план ===== */
  const AN = { p: "m", sh: 0, tab: "ov", cat: null, q: "", ws: "w", rn: 12, rf: "", rt: "", big: null, bm: "", cm: "", ca: "", cb: "" };
  try { Object.assign(AN, JSON.parse(localStorage.getItem("mytasks_wpan") || "{}")); } catch (e) {}
  const anSave = () => { try { localStorage.setItem("mytasks_wpan", JSON.stringify({ p: AN.p, tab: AN.tab, ws: AN.ws, rn: AN.rn, rf: AN.rf, rt: AN.rt, cm: AN.cm, ca: AN.ca, cb: AN.cb })); } catch (e) {} };
  const GC = { "Обязательные": "#2a78d6", "Резервные": "#eb6834", "": "#8b919b" };
  const isoD = dt => dt.getFullYear() + "-" + pad2(dt.getMonth() + 1) + "-" + pad2(dt.getDate());
  let ANP = { pa: "", pb: "", part: false };   // с чем сравниваем: тот же по длине отрезок прошлого периода (текущий ещё не закончен)
  function anRange(p, sh) {
    const t = parseISO(todayISO()); let a, b;
    if (p === "w") { a = parseISO(addDays(wkMon(isoD(t)), sh * 7)); b = new Date(a); b.setDate(b.getDate() + 6); }
    else if (p === "m") { a = new Date(t.getFullYear(), t.getMonth() + sh, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 0); }
    else if (p === "q") { b = new Date(t); b.setDate(b.getDate() + sh * 91); a = new Date(b); a.setDate(a.getDate() - 90); }
    else if (p === "y") { a = new Date(t.getFullYear() + sh, 0, 1); b = new Date(a.getFullYear(), 11, 31); }
    else if (p === "c") { a = parseISO(AN.cf || todayISO()); b = parseISO(AN.ct || todayISO()); }
    else { let mn = todayISO(); if (W.xl && W.xl.by) Object.keys(W.xl.by).forEach(d => { if (d < mn) mn = d; }); if (W.hist) Object.keys(W.hist).forEach(d => { if (d < mn) mn = d; }); Object.values(S.time_log).forEach(l => { const d = l.start_at && dayOf(l.start_at); if (d && d < mn) mn = d; }); a = parseISO(mn); b = t; }
    return [isoD(a), isoD(b)];
  }
  /* обед не считается рабочим временем */
  const isAbs = c => /^отсутств/i.test(c || "");
  const noLunch = r => !(r.grp === "Обед" || catGroup(r.cat) === "Обед" || /^обед/i.test(r.cat || "") || isAbs(r.cat));
  const isAbsT = t => { const cm = catMain(t); return !!(cm && isAbs(cm.name)); };
  function absMin(a, b) { const td = todayISO(), last = b < td ? b : td; let m = 0, n = 0; for (let d = a, g = 0; d <= last && g++ < 1500; d = addDays(d, 1)) { const w = parseISO(d).getDay(); if (w === 0 || w === 6) continue; planOf(d).forEach(x => { if (isAbsT(x.t)) { m += x.d; n++; } }); } return { m, n }; }   // «Отсутствие» — плановые часы вне работы (неотработанные)
  /* минуты записи вне рабочего времени: выходной — вся запись; будни — до начала и после конца рабочего дня */
  function offMin(day, s, e) { const w = parseISO(day).getDay(); if (w === 0 || w === 6) return Math.max(0, e - s); return Math.max(0, Math.min(e, WS()) - s) + Math.max(0, e - Math.max(s, WE())); }
  function anRows(a, b) {
    const own = !TLX; if (own) TLX = tlIndex(); try { return anRows0(a, b); } finally { if (own) TLX = null; }
  }
  function anRows0(a, b) {
    const rows = []; let d = a, guard = 0; const last = b < todayISO() ? b : todayISO();
    while (d <= last && guard++ < 1500) { factOf(d).filter(anWk).concat(AN.ws !== "w" && !W.off && ((W.xl && W.xl.by && W.xl.mtime) || (W.hist && W.hist[d])) ? jPers(d) : []).forEach(x => rows.push({ day: d, s: x.s, e: x.e, d: x.d, cat: x.cat || "", grp: x.grp || (x.cat ? catGroup(x.cat) : "") || "", t: (x.l && x.l.title) || "", sg: x._sg || "", ad: x._a || "", lid: x._lid || (x.l && x.l.id && S.time_log[x.l.id] ? x.l.id : ""), x: !!(x.l && x.l.val === "x"), off: offMin(d, x.s, x.e) })); d = addDays(d, 1); }
    return rows;
  }
  const anSum = (rows, f) => { const m = {}; rows.forEach(r => { const k = f(r); const e = m[k] || (m[k] = { k, d: 0, n: 0, g: r.grp }); e.d += r.d; e.n++; }); return Object.values(m).sort((x, y) => y.d - x.d); };
  const anLbl = (a, b) => { const x = parseISO(a), y = parseISO(b); return x.getDate() + " " + MON[x.getMonth()] + (x.getFullYear() !== y.getFullYear() ? " " + x.getFullYear() : "") + " – " + y.getDate() + " " + MON[y.getMonth()] + " " + y.getFullYear(); };
  function anSpark(v, w, h, col) { const mx = Math.max(1, ...v), st = v.length > 1 ? w / (v.length - 1) : w; return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '"><polyline fill="none" stroke="' + col + '" stroke-width="1.6" points="' + v.map((y, i) => (i * st).toFixed(1) + "," + (h - 2 - (y / mx) * (h - 4)).toFixed(1)).join(" ") + '"/></svg>'; }
  const APAL = ["#2a78d6", "#eb6834", "#1baf7a", "#6250d6", "#eda100", "#d4537e", "#0f8fa8"], GREY = "#aeb4be";
  let ANC = {};
  const cc = k => ANC[k] || GREY;
  function anPal(rows) { ANC = {}; anSum(rows, r => r.cat || "Без категории").filter(e => e.k !== "Без категории").slice(0, APAL.length).forEach(e => ANC[e.k] = catCol(e.k)); }
  function anBk(a, b, rows, ser) {
    const days = (parseISO(b) - parseISO(a)) / 864e5 + 1, by = days > 400 ? "m" : days > 62 ? "w" : "d", m = new Map(), key = d => by === "d" ? d : by === "w" ? wkMon(d) : d.slice(0, 7);
    let d = a, g = 0; const bE = b > todayISO() && a <= todayISO() ? todayISO() : b; while (d <= bE && g++ < 1500) { const k = key(d); if (!m.has(k)) m.set(k, { k, v: {}, t: 0, we: by === "d" && [0, 6].indexOf(parseISO(d).getDay()) >= 0 }); d = addDays(d, 1); }
    rows.forEach(r => { const e = m.get(key(r.day)); if (!e) return; const c = r.cat || "Без категории", k = ser.indexOf(c) >= 0 ? c : "Остальные"; e.v[k] = (e.v[k] || 0) + r.d; e.t += r.d; });
    return { by, list: [...m.values()] };
  }
  const niceTop = v => { const h = Math.max(v / 60, 1), p = Math.pow(10, Math.floor(Math.log10(h))), f = h / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p * 60; };
  function anStack(bk, ser) {
    const W0 = 640, H0 = 320, ml = 34, mr = 8, mt = 10, mb = 26, n = Math.max(1, bk.list.length), pw = W0 - ml - mr, ph = H0 - mt - mb, band = pw / n, bw = Math.max(3, Math.min(34, band * .68)), top = niceTop(Math.max(...bk.list.map(x => x.t), 60) * 1.05), yy = v => mt + ph - v / top * ph;
    let o = '<svg viewBox="0 0 ' + W0 + " " + H0 + '" class="wpa-svg" role="img" aria-label="Часы по категориям">';
    for (let k = 0; k <= 4; k++) { const v = top * k / 4, y = yy(v); o += '<line x1="' + ml + '" x2="' + (W0 - mr) + '" y1="' + y + '" y2="' + y + '" stroke="var(--ln)" stroke-width="1"/><text x="' + (ml - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="var(--sub)">' + (Math.round(v / 6) / 10).toString().replace(".", ",") + "</text>"; }
    const every = Math.max(1, Math.ceil(n / Math.floor(pw / 30)));
    bk.list.forEach((x, i) => {
      const x0 = ml + band * i, cx = x0 + band / 2; let yb = mt + ph;
      if (x.we) o += '<rect x="' + x0 + '" y="' + mt + '" width="' + band + '" height="' + ph + '" fill="var(--ln)" opacity=".35"/>';
      const segs = ser.concat(["Остальные"]).filter(k => x.v[k] > 0);
      segs.forEach((k, q) => { const h = x.v[k] / top * ph, last = q === segs.length - 1, col = k === "Остальные" ? GREY : cc(k), hh = Math.max(1, last ? h : h - 1.5);
        o += last ? '<path d="M' + (cx - bw / 2) + " " + (yb - h + Math.min(4, hh)) + "q0 -" + Math.min(4, hh) + " " + Math.min(4, bw / 2) + " -" + Math.min(4, hh) + "h" + (bw - 2 * Math.min(4, bw / 2)) + "q" + Math.min(4, bw / 2) + " 0 " + Math.min(4, bw / 2) + " " + Math.min(4, hh) + "v" + Math.max(0, hh - Math.min(4, hh)) + "h-" + bw + 'z" fill="' + col + '"><title>' + esc(k) + ": " + fh(x.v[k]) + "</title></path>"
          : '<rect x="' + (cx - bw / 2) + '" y="' + (yb - h + 1.5) + '" width="' + bw + '" height="' + hh + '" fill="' + col + '"><title>' + esc(k) + ": " + fh(x.v[k]) + "</title></rect>"; yb -= h; });
      if (i % every === 0) { const d = parseISO(x.k.length === 7 ? x.k + "-01" : x.k); o += '<text x="' + cx + '" y="' + (H0 - 8) + '" text-anchor="middle" font-size="11" fill="var(--sub)">' + (bk.by === "d" ? d.getDate() : bk.by === "w" ? d.getDate() + "." + pad2(d.getMonth() + 1) : MON[d.getMonth()]) + "</text>"; }
    });
    return o + "</svg>";
  }
  const rcAny = () => !!(RC.q.trim() || RC.g || RC.mn || RC.mx || RC.cats.length);
  function anOv(a, b, rows, prev) {
    RCX = rows; RCP = { a, b, prev };
    const chip = (k, t) => '<button type="button" class="wp-b' + (RC.g === k ? " on" : "") + '" data-a="wprg" data-k="' + k + '">' + t + "</button>";
    return '<div class="wpa-fb"><input id="wpr-q" type="search" autocomplete="off" value="' + esc(RC.q) + '" placeholder="' + (RC.sem ? "по смыслу: о чём запись…" : 'Поиск по записям: КПЭ · -минус · а|б · "точно" · в июле') + '"><button type="button" class="wp-b' + (RC.sem ? " on" : "") + '" data-a="wprsem" title="Искать по смыслу, а не по словам">🧠</button><span class="wp-seg">' + chip("", "Все") + chip("Обязательные", "Обязательные") + chip("Резервные", "Резервные") + '</span><label class="mm" title="Длительность одной записи, минут">мин <input id="wpr-mn" value="' + esc(RC.mn) + '" placeholder="от"> – <input id="wpr-mx" value="' + esc(RC.mx) + '" placeholder="до"></label>' + (rcAny() ? '<button class="wp-b" data-a="wprrs">✕ Сбросить</button>' : "") + '<span class="sp"></span><button class="wp-b on" data-a="wprnw" title="Внести дело за любой день и время">+ Добавить запись</button><button class="wp-b" data-a="wprx" title="Скопировать для Excel">⧉</button><button class="wp-b" data-a="wprxl" title="Скачать .xlsx">⬇</button></div>' + rcEdHTML() + '<div id="wpr-out">' + rcOut(rows) + "</div>";
  }
  function anIns(a, b, rows, prev) {
    const o = []; if (!rows.length) return "";
    if (prev && prev.length) { const pc = {}; anSum(prev, r => r.cat || "Без категории").forEach(e => pc[e.k] = e.d); let bs = null; anSum(rows, r => r.cat || "Без категории").forEach(e => { const dl = e.d - (pc[e.k] || 0); if (Math.abs(dl) >= 120 && (!bs || Math.abs(dl) > Math.abs(bs.dl))) bs = { k: e.k, dl, p: pc[e.k] || 0 }; });
      if (bs) o.push("<b>" + esc(bs.k) + "</b>: " + (bs.dl > 0 ? "+" : "−") + fh(Math.abs(bs.dl)) + (bs.p ? " (" + (bs.dl > 0 ? "+" : "−") + Math.round(Math.abs(bs.dl) / bs.p * 100) + "%)" : "") + " к прошлому периоду — самое заметное изменение"); }
    const sh = [0, 0, 0, 0, 0], dn = [0, 1, 2, 3, 4].map(() => new Set()); rows.forEach(r => { const w = (parseISO(r.day).getDay() + 6) % 7; if (w > 4) return; dn[w].add(r.day); if (r.d < 15) sh[w]++; });
    let bw = -1, bv = 0; sh.forEach((v, w) => { const av = dn[w].size ? v / dn[w].size : 0; if (av > bv) { bv = av; bw = w; } });
    if (bw >= 0 && bv >= 2) o.push("Самый раздробленный день — <b>" + DN[bw].toLowerCase() + "</b>: в среднем " + bv.toFixed(1).replace(".", ",") + " записи короче 15 мин");
    const ps = pfStat(a, b); if (ps.n >= 3 && ps.vol != null) o.push("План выполнен на <b>" + Math.round(ps.vol * 100) + "%</b> по объёму (недельные часы по категориям)" + (ps.un >= 60 ? ", вне плана и сверх него ещё " + fh(ps.un) : ""));
    return o.length ? '<div class="wpa-ins">' + o.map(x => "<div>💡 " + x + "</div>").join("") + "</div>" : "";
  }
  function anRec(rows) { const q = wnrm(AN.q); return rows.filter(r => (!AN.cat || (r.cat || "Без категории") === AN.cat) && (!q || wnrm(r.t + " " + r.cat).indexOf(q) >= 0)).sort((x, y) => x.day < y.day ? 1 : x.day > y.day ? -1 : y.s - x.s).slice(0, 120).map(r => "<div><span>" + parseISO(r.day).getDate() + " " + MON[parseISO(r.day).getMonth()] + " " + hh(r.s) + "</span><em>" + fdur(r.d) + "</em><b>" + esc(r.t || "—") + "</b><u>" + esc(r.cat) + "</u></div>").join("") || '<div class="wpa-n">Ничего нет</div>'; }
  function anSpark2(v, w, h, col, pt) {
    const mx = Math.max(1, ...v), n = v.length, st = (w - 10) / Math.max(1, n - 1), X = i => 5 + i * st, Y = y => h - 6 - (y / mx) * (h - 14), pts = v.map((y, i) => X(i).toFixed(1) + "," + Y(y).toFixed(1));
    const full = pt ? pts.slice(0, n - 1) : pts, last = v[n - 1 - (pt ? 1 : 0)], li = n - 1 - (pt ? 1 : 0);
    return '<svg width="100%" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" style="height:' + h + 'px;display:block"><line x1="5" x2="' + (w - 5) + '" y1="' + (h - 6) + '" y2="' + (h - 6) + '" stroke="var(--ln)"/><polygon points="' + X(0).toFixed(1) + "," + (h - 6) + " " + full.join(" ") + " " + X(li).toFixed(1) + "," + (h - 6) + '" fill="' + col + '" opacity=".13"/><polyline fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" points="' + full.join(" ") + '"/>' + (pt ? '<line x1="' + X(li).toFixed(1) + '" y1="' + Y(last).toFixed(1) + '" x2="' + X(n - 1).toFixed(1) + '" y2="' + Y(v[n - 1]).toFixed(1) + '" stroke="' + col + '" stroke-dasharray="3 3" opacity=".6"/><circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(v[n - 1]).toFixed(1) + '" r="3" fill="none" stroke="' + col + '"/>' : "") + '<circle cx="' + X(li).toFixed(1) + '" cy="' + Y(last).toFixed(1) + '" r="3.4" fill="' + col + '"/></svg>';
  }
  /* общий диапазон для «Динамики», «Целей» и «Ритма»: последние N недель или «с даты по дату» (недели целиком) */
  let ANS = { wk: [], N: 12, pt: 0, a: "", e: "" }; const ANM = {};
  function anSpan(be) {
    let N, t0; if (AN.rf && AN.rt) { const x = AN.rf <= AN.rt ? AN.rf : AN.rt, y = AN.rf <= AN.rt ? AN.rt : AN.rf; t0 = wkMon(y); N = Math.max(3, Math.round((parseISO(t0) - parseISO(wkMon(x))) / 6048e5) + 1); } else { N = Math.max(3, +AN.rn || 12); t0 = wkMon(be); }
    N = Math.min(N, 260); const wk = []; for (let i = N - 1; i >= 0; i--) wk.push(addDays(t0, -7 * i)); const td = todayISO(), pt = addDays(t0, 6) > td ? 1 : 0;
    return (ANS = { wk, N, pt, t0, a: wk[0], e: pt ? td : addDays(t0, 6) });
  }
  const anRngBar = () => '<div class="wp-bar"><span class="wpa-n">Период:</span><label class="wpa-n">последние <input type="number" min="3" max="260" id="wpa-rn" class="wpa-rn" value="' + (AN.rf && AN.rt ? "" : ANS.N) + '" placeholder="' + ANS.N + '"> нед.</label><span class="wp-seg">' + [[8, "8"], [12, "12"], [26, "26"], [52, "52"]].map(x => '<button type="button" class="wp-b' + (!(AN.rf && AN.rt) && ANS.N === x[1][0] ? "" : "") + '" data-a="wprn" data-k="' + x[0] + '">' + x[1] + "</button>").join("") + '</span><span class="wpa-n">или с</span><input type="date" id="wpa-rf" value="' + (AN.rf || "") + '"><span class="wpa-n">по</span><input type="date" id="wpa-rt" value="' + (AN.rt || "") + '">' + (AN.rf && AN.rt ? '<button type="button" class="wp-b" data-a="wprn" data-k="">✕ сбросить даты</button>' : "") + '<span class="wpa-n">' + ANS.N + " нед. · недели целиком</span></div>";
  function anTr(rows, a, b) {
    const N = ANS.N, wk = ANS.wk, pt = ANS.pt, K = Math.max(1, Math.min(4, Math.floor((N - pt) / 2)));   // pt: текущая неделя ещё не закончилась — в сравнение и среднее не берём
    const m = {}; rows.forEach(r => { const w = wkMon(r.day), i = wk.indexOf(w); if (i < 0) return; const k = r.cat || "Без категории"; (m[k] = m[k] || { k, g: r.grp, v: new Array(N).fill(0) }).v[i] += r.d; });
    const S4 = (v, f, t) => v.slice(f - pt, t - pt).reduce((x, y) => x + y, 0), pr = (x, y) => y ? Math.round((x - y) / y * 100) : null;
    const L = Object.values(m).map(e => { const s = e.v.slice(0, N - pt).reduce((x, y) => x + y, 0), r4 = S4(e.v, N - K, N), p4 = S4(e.v, N - 2 * K, N - K); return Object.assign(e, { s, r4, p4, dl: r4 - p4 }); }).sort((x, y) => y.s - x.s).slice(0, 12);
    const tot = new Array(N).fill(0), gr = { О: new Array(N).fill(0), Р: new Array(N).fill(0) }; Object.values(m).forEach(e => e.v.forEach((x, i) => { tot[i] += x; if (e.g === "Обязательные") gr.О[i] += x; else if (e.g === "Резервные") gr.Р[i] += x; }));
    const o = [], nm = x => esc(x.k);
    L.filter(e => e.k !== "Без категории" && e.r4 - e.p4 >= 120 && e.p4 >= 0 && (e.p4 === 0 || e.r4 / e.p4 >= 1.25)).slice(0, 3).forEach(e => o.push({ t: "warn", h: nm(e) + " растёт: " + fh(e.p4 / K) + " → " + fh(e.r4 / K) + " в неделю", x: "За последние " + K + " полн. нед. это на " + fh(e.r4 - e.p4) + " больше, чем за предыдущие " + K + (e.p4 ? " (+" + pr(e.r4, e.p4) + "%)" : "") + ".", a: "Если рост не плановый — открой записи категории в «Обзоре» и найди, что разрослось; закрепи лимит во вкладке «Цели»." }));
    L.filter(e => e.k !== "Без категории" && e.p4 - e.r4 >= 120 && e.r4 / (e.p4 || 1) <= 0.75 && e.g === "Обязательные").slice(0, 2).forEach(e => o.push({ t: "bad", h: nm(e) + " проседает: " + fh(e.p4 / K) + " → " + fh(e.r4 / K) + " в неделю", x: "Это обязательная категория, за " + K + " нед. она потеряла " + fh(e.p4 - e.r4) + ".", a: "Проверь, не вытесняют ли её резервные дела; верни окно в плане недели." }));
    const sh = (x, y) => (x + y) ? x / (x + y) * 100 : null, o1 = S4(gr.О, N - K, N), r1 = S4(gr.Р, N - K, N), o0 = S4(gr.О, N - 2 * K, N - K), r0 = S4(gr.Р, N - 2 * K, N - K), s1 = sh(o1, r1), s0 = sh(o0, r0);
    if (s1 != null && s0 != null && s0 - s1 >= 5) o.push({ t: "bad", h: "Доля обязательных упала: " + Math.round(s0) + "% → " + Math.round(s1) + "%", x: "Резервные дела занимают больше времени, чем месяц назад.", a: "Сократи резервные в мастере на шаге 3 или закрепи за обязательными блоки до обеда." });
    const t1 = S4(tot, N - K, N) / K, t0v = S4(tot, N - 2 * K, N - K) / K; if (t0v && Math.abs(t1 - t0v) / t0v >= 0.12) o.push({ t: t1 > t0v ? "info" : "warn", h: "Рабочих часов в неделю: " + fh(t0v) + " → " + fh(t1), x: (t1 > t0v ? "Нагрузка выросла" : "Нагрузка упала") + " на " + Math.abs(pr(t1, t0v)) + "%.", a: t1 > t0v ? "Проверь, не за счёт ли переработок." : "Если это не отпуск — проверь, все ли записи внесены." });
    if (!o.length && L.length) o.push({ t: "ok", h: "Резких изменений нет", x: "Распределение времени по неделям стабильно.", a: "" });
    const col = k => cc(k), wl = i => { const d = parseISO(wk[i]); return d.getDate() + " " + MON[d.getMonth()]; };
    let h = '<div class="wpa-card"><h4>Что меняется и что с этим делать</h4>' + o.map(x => '<div class="pf-in ' + x.t + '"><div class="pf-ih">' + (x.t === "bad" ? "⛔ " : x.t === "warn" ? "⚠ " : x.t === "ok" ? "✅ " : "ℹ ") + x.h + '</div><div class="pf-ix">' + x.x + "</div>" + (x.a ? '<div class="pf-ia">→ ' + x.a + "</div>" : "") + "</div>").join("") + "</div>";
    h += anRngBar() + '<div class="wpa-card"><h4>Часы по неделям <small>'+N+' нед. по категориям; пунктирная точка — текущая неделя, пока не закончилась (в средние не входит); наведи на точку — значение</small></h4></div><div class="gl-g">' + L.map(e => {
      const d = e.p4 ? Math.round((e.r4 - e.p4) / e.p4 * 100) : null, av = e.s / (N - pt), lb = wk.map((x, i) => wl(i));
      ANM["t:" + e.k] = { v: e.v.map(x => x / 60), g: 0, col: col(e.k), pt, labs: lb, wk, k: e.k, t: "Динамика" };
      return '<div class="wpa-card gl-c"><div class="gl-h"><div class="pf-cn"><i style="background:' + col(e.k) + '"></i><b>' + esc(e.k) + '</b></div><button type="button" class="wp-b gl-rec" data-a="wpac" data-k="' + esc(e.k) + '">📋 Записи</button></div><div class="gl-ch" data-a="wpbig" data-k="t:' + esc(e.k) + '" title="Открыть крупно">' + anGoalChart(e.v.map(x => x / 60), 0, col(e.k), pt, lb) + "</div>"
        + '<div class="gl-s"><span><small>в среднем</small><b>' + fh(av) + '/нед</b></span><span><small>'+K+' нед. к предыдущим '+K+'</small><b>' + (Math.abs(e.dl) < 30 ? "≈ без изменений" : '<span class="' + (e.dl > 0 ? "tr-up" : "tr-dn") + '">' + (e.dl > 0 ? "▲ +" : "▼ −") + fh(Math.abs(e.dl) / K) + "/нед</span>" + (d != null ? " (" + (d > 0 ? "+" : "−") + Math.abs(d) + "%)" : "")) + "</b></span></div></div>";
    }).join("") + "</div>";
    return h;
  }
  function pfStat(a, b) { const R = pfData(a, b); return { n: R.n, vol: R.vol, tim: R.tim, fa: R.F, un: R.U, miss: 0 }; }
  function anFo(rows) {
    const by = {}; rows.forEach(r => (by[r.day] = by[r.day] || []).push(r));
    const D = Object.keys(by).sort().map(d => { const x = by[d].sort((p, q) => p.s - q.s); let blk = 0, long = 0, cur = 0, end = -1; x.forEach(r => { if (end < 0 || r.s - end > 10) { blk++; cur = 0; } cur += r.d; long = Math.max(long, cur); end = Math.max(end, r.e); }); return { d, n: x.length, tot: x.reduce((s, r) => s + r.d, 0), avg: x.reduce((s, r) => s + r.d, 0) / x.length, short: x.filter(r => r.d < 15).length, long, blk }; });
    if (!D.length) return '<div class="wpa-n">Нет записей за период</div>';
    const av = k => D.reduce((s, x) => s + x[k], 0) / D.length, shortAll = D.reduce((s, x) => s + x.short, 0), sh = anSum(rows.filter(r => r.d < 15), r => r.cat || "Без категории").slice(0, 4);
    const RD = wgRepDays(), rk = Object.keys(RD).filter(d => RD[d] > 0).sort(), rtot = rk.reduce((q, d) => q + RD[d], 0) / 60;
    const o = [], aL = av("long"), aB = av("blk");
    if (aL < 90) o.push({ t: "warn", h: "Длинных непрерывных отрезков почти нет", x: "Самый длинный отрезок в среднем " + fh(aL) + " (за день набирается " + (Math.round(aB * 10) / 10).toString().replace(".", ",") + " " + pw(Math.round(aB), "заход", "захода", "заходов") + ").", a: "Для сложной работы нужны окна 90–120 мин без прерываний. Заложи 1–2 таких блока в план; лучшее время ищи во вкладке «Ритм недели»." });
    else o.push({ t: "ok", h: "Длинные отрезки есть", x: "Самый длинный отрезок в среднем " + fh(aL) + ".", a: "" });
    if (shortAll / rows.length >= 0.2) o.push({ t: "warn", h: Math.round(shortAll / rows.length * 100) + "% записей короче 15 минут", x: sh.length ? "Чаще всего это: " + sh.map(e => "<b>" + esc(e.k) + "</b> ×" + e.n).join(", ") + "." : "", a: "Мелкие дела этих категорий собери в один «разгребальный» блок 30–45 мин вместо россыпи по дню." });
    const bw = D.slice().sort((p, q) => q.blk - p.blk)[0]; if (bw && bw.blk >= 6) { const dt = parseISO(bw.d); o.push({ t: "info", h: "Самый раздробленный день — " + WDLG[dt.getDay()] + " " + dt.getDate() + " " + MON[dt.getMonth()], x: bw.blk + " отдельных заходов, " + bw.short + " " + pw(bw.short, "короткая запись", "короткие записи", "коротких записей") + ".", a: "Посмотри этот день в «Обзоре» (поиск по дате) — что именно его раздробило." }); }
    let h = '<div class="wpa-card"><h4>Что мешает сосредоточиться</h4>' + o.map(x => '<div class="pf-in ' + x.t + '"><div class="pf-ih">' + (x.t === "bad" ? "⛔ " : x.t === "warn" ? "⚠ " : x.t === "ok" ? "✅ " : "ℹ ") + x.h + '</div><div class="pf-ix">' + x.x + "</div>" + (x.a ? '<div class="pf-ia">→ ' + x.a + "</div>" : "") + "</div>").join("") + "</div>";
    h += '<div class="wpa-ks"><div class="wpa-k"><small>Записей в день</small><b>' + av("n").toFixed(1).replace(".", ",") + '</b></div><div class="wpa-k"><small>Средняя запись</small><b>' + Math.round(av("avg")) + ' мин</b></div><div class="wpa-k"><small>Самый длинный отрезок (в среднем)</small><b>' + fh(aL) + '</b></div><div class="wpa-k"><small>Коротких (&lt;15 мин)</small><b>' + Math.round(shortAll / rows.length * 100) + "%</b></div></div>";
    const cats = {}; rows.forEach(r => { const k = r.cat || "Без категории"; (cats[k] = cats[k] || { k, pn: 1, f: 0, rows: [] }); cats[k].f += r.d; cats[k].rows.push({ day: r.day, s: r.s, e: r.e, d: r.d }); }); h += pfScatSection({ cats: Object.values(cats).sort((x, y) => y.f - x.f) });
    const mx = Math.max(...D.map(x => x.tot), 60);
    h += '<div class="wpa-card"><h4>Как прошёл каждый день: сосредоточенно или дробно <small>последние 40 дней</small></h4><div class="wpa-n" style="margin:0 0 8px;line-height:1.5"><b>Полоса</b> — сколько часов записано за день. <b>«Заход»</b> — подряд идущие записи без перерыва дольше 10 минут: чем меньше заходов и чем длиннее самый длинный, тем спокойнее день. Цвет полосы: <span style="color:#1a9d63">●</span> день цельный (до 3 заходов), <span style="color:#e0a000">●</span> дробный (4–5), <span style="color:#d64545">●</span> очень рваный (6 и больше). Так видно, какие дни тебя разбивали на мелочи.</div>' + D.slice().reverse().slice(0, 40).map(x => { const dt = parseISO(x.d), bc = x.blk >= 6 ? "#d64545" : x.blk >= 4 ? "#e0a000" : "#1a9d63"; return '<div class="pf-dr" style="grid-template-columns:90px 1fr 300px"><div class="pf-dn">' + WDSH[dt.getDay()] + " " + dt.getDate() + " " + MON[dt.getMonth()] + '</div><div class="pf-b2"><i style="width:' + x.tot / mx * 100 + "%;background:" + bc + '"></i></div><div class="pf-cv"><b>' + fh(x.tot) + "</b><span>" + x.blk + " " + pw(x.blk, "заход", "захода", "заходов") + " · самый длинный " + fh(x.long) + " · средняя запись " + Math.round(x.avg) + " мин</span>" + (x.short > 2 ? '<span class="pf-wn">' + x.short + " коротких (до 15 мин)</span>" : "") + "</div></div>"; }).join("") + "</div>";
    if (rk.length) h += '<div class="wpa-card"><h4>Время на внесение отчётов <small>считается только активное время в окне «Засечка» (пауза дольше 30 с обрезается); данные до v449 считались по открытому окну</small></h4>' + (rk.length ? '<div class="wpa-n" style="margin:0 0 6px">дней с данными: ' + rk.length + " · в среднем <b>" + Math.round(rtot / rk.length * 60 / 60) + " мин/день</b> · всего " + fh(rtot) + "</div>" : '<div class="wpa-n">Пока нет данных: появятся после первого внесения через «Засечку».</div>') + "</div>";
    return h;
  }
  /* ===== План ↔ факт v2: итог, выводы с действиями, раскиданность категорий по дню, полосы план | факт, дни, ревизии ===== */
  const pw = (n, a, b, c) => { n = Math.abs(Math.round(n)); return n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c; };
  function pfData(a, b) {   /* объём сравниваем по НЕДЕЛЯМ и категориям: за неделю у категории засчитывается меньшее из «плана» и «факта» */
    const td = todayISO(), last = b < td ? b : td, nw = new Date(), nowM = nw.getHours() * 60 + nw.getMinutes(), R = { days: [], cat: {}, P: 0, M: 0, F: 0, n: 0, T: 0, TT: 0, ab: 0, abN: 0, out: 0, ov: 0, sh: 0, weeks: 0 }, W = {};
    const gc = k => R.cat[k] || (R.cat[k] = { k, p: 0, f: 0, m: 0, T: 0, TT: 0, pn: 0, ps: [], pl: [], rows: [], out: 0, ov: 0, sh: 0, wk: [] });
    for (let d = a, g = 0; d <= last && g++ < 400; d = addDays(d, 1)) {
      const w = parseISO(d).getDay(); if (w === 0 || w === 6) continue;
      const fr = factOf(d).filter(anWk).filter(noLunch), all = planOf(d), DY = { d, p: 0, f: 0, ab: 0 }, wk = W[wkMon(d)] || (W[wkMon(d)] = {});
      const wc = k => { const nk = wnrm(k); return wk[nk] || (wk[nk] = { k, p: 0, f: 0 }); };
      fr.forEach(r => { const k = r.cat || "Без категории"; wc(k).f += r.d; DY.f += r.d; const c = gc(k); c.f += r.d; c.rows.push({ day: d, s: r.s, e: r.e, d: r.d }); });
      all.forEach(x => { if (isAbsT(x.t)) { DY.ab += x.d; R.ab += x.d; R.abN++; } });
      all.filter(x => !isAbsT(x.t)).sort((x, y) => x.s - y.s).forEach(x => {
        const mc = catMain(x.t), k = mc ? mc.name : "Без категории", nk = wnrm(k), c = gc(k); c.pn++; c.ps.push(x.s);
        if (d === td && x.e > nowM) return;
        c.pl.push({ day: d, s: x.s, e: x.e, d: x.d, id: x.t.id });
        wc(k).p += x.d; c.p += x.d; DY.p += x.d; R.n++;
        let t = 0; fr.forEach(r => { if (wnrm(r.cat || "Без категории") === nk) t += Math.max(0, Math.min(r.e, x.e) - Math.max(r.s, x.s)); }); t = Math.min(t, x.d); c.T += t; c.TT += x.d; R.T += t; R.TT += x.d;
      });
      R.P += DY.p; R.F += DY.f; R.days.push(DY);
    }
    Object.keys(W).forEach(w => { R.weeks++; Object.keys(W[w]).forEach(nk => { const e = W[w][nk], c = gc(e.k), m = Math.min(e.p, e.f); c.m += m; R.M += m; c.wk.push({ w, p: e.p, f: e.f });
      if (e.p > m) { c.sh += e.p - m; R.sh += e.p - m; } if (e.f > m) { if (e.p > 0) { c.ov += e.f - m; R.ov += e.f - m; } else { c.out += e.f - m; R.out += e.f - m; } } }); });
    R.vol = R.P ? R.M / R.P : null; R.tim = R.TT ? R.T / R.TT : null; R.U = R.out + R.ov; R.cats = Object.values(R.cat).sort((x, y) => Math.max(y.p, y.f) - Math.max(x.p, x.f));
    return R;
  }
  /* раскиданность категории по дню: блоки (записи с паузой ≤15 мин склеены), размах первого начала и последнего конца */
  function pfScat(rows) {
    const by = {}; rows.forEach(r => (by[r.day] = by[r.day] || []).push(r)); const days = [];
    Object.keys(by).sort().forEach(d => { const x = by[d].sort((p, q) => p.s - q.s), bl = []; x.forEach(r => { const l = bl[bl.length - 1]; if (l && r.s - l.e <= 15) { l.e = Math.max(l.e, r.e); l.d += r.d; } else bl.push({ s: r.s, e: r.e, d: r.d }); }); days.push({ d, bl, tot: x.reduce((q, r) => q + r.d, 0), span: bl[bl.length - 1].e - bl[0].s }); });
    const n = days.length, nb = days.reduce((q, x) => q + x.bl.length, 0), tot = days.reduce((q, x) => q + x.tot, 0), big = days.map(x => x.bl.slice().sort((p, q) => q.d - p.d)[0].s).sort((p, q) => p - q);
    return { days, n, bpd: n ? nb / n : 0, span: n ? days.reduce((q, x) => q + x.span, 0) / n : 0, tot, avg: n ? tot / n : 0, st: big.length ? Math.round(big[Math.floor(big.length / 2)] / 30) * 30 : 0 };
  }
  const pfScatBad = s => s.n >= 3 && s.bpd >= 2 && s.span >= 150 && s.tot >= 90;
  function pfStrip(sc, col) {
    let lo = WS(), hi = WE(); sc.days.forEach(x => x.bl.forEach(b => { lo = Math.min(lo, b.s); hi = Math.max(hi, b.e); })); lo = Math.floor(lo / 60) * 60; hi = Math.ceil(hi / 60) * 60; const N = Math.max(1, (hi - lo) / 60);
    return '<div class="pf-st2"><div class="pf-ax"><span></span><div>' + Array.from({ length: N + 1 }, (_, i) => i).filter(i => i % (N > 9 ? 2 : 1) === 0).map(i => '<em style="left:' + i / N * 100 + '%">' + (lo / 60 + i) + "</em>").join("") + "</div></div>"
      + sc.days.slice(-8).map(x => { const dt = parseISO(x.d); return '<div class="pf-sr"><span>' + WDSH[dt.getDay()] + " " + dt.getDate() + '</span><div class="pf-tr" style="background-size:calc(100%/' + N + ') 100%">' + x.bl.map(b => '<i style="left:' + (b.s - lo) / (hi - lo) * 100 + "%;width:" + Math.max(1, b.d / (hi - lo) * 100) + "%;background:" + col + '" title="' + hh(b.s) + "–" + hh(b.e) + '"></i>').join("") + "</div></div>"; }).join("") + "</div>";
  }
  function pfScatCard(c, un) {
    const s = pfScat(c.rows), dur = Math.ceil(s.avg / 15) * 15, col = cc(c.k);
    return '<div class="pf-sc"><div class="pf-sh"><i style="background:' + col + '"></i><b>' + esc(c.k) + '</b><span>' + fh(s.tot) + " за " + s.n + " " + pw(s.n, "день", "дня", "дней") + (un ? " · не было в плане" : "") + "</span></div>" + pfStrip(s, col)
      + '<div class="pf-ac">🧩 <b>Собрать в один блок.</b> Сейчас ' + (Math.round(s.bpd * 10) / 10).toString().replace(".", ",") + " " + pw(Math.round(s.bpd), "блок", "блока", "блоков") + " в день, размах " + fh(s.span) + ". Заложи в план один блок ≈ " + fh(dur) + (s.st ? " — например с " + hh(s.st) + ": так чаще всего начинается самый длинный кусок" : "") + ". Остальное время освободится под плановые дела.</div></div>";
  }
  function pfInsights(R, P0) {
    const o = [], ban = c => c.k === "Без категории", min60 = 60;
    const un = R.cats.filter(c => !ban(c) && c.pn === 0 && c.f >= 45).sort((x, y) => y.f - x.f);
    if (un.length) { const t = un.reduce((q, c) => q + c.f, 0); o.push({ t: "bad", h: "Не было в плане, но ушло " + fh(t), x: un.slice(0, 4).map(c => "<b>" + esc(c.k) + "</b> " + fh(c.f)).join(", ") + ". Эти дела всё равно возникают — заложи под них отдельное время, иначе они съедают плановое.", a: "В мастере добавь эти категории на шаге «Своё» с часами ≈ как в факте." }); }
    R.cats.filter(c => !ban(c) && c.p >= min60 && c.f / c.p < 0.6).slice(0, 3).forEach(c => o.push({ t: "bad", h: esc(c.k) + ": сделано " + Math.round(c.m / c.p * 100) + "% плана", x: "Запланировано " + fh(c.p) + ", по плану закрыто " + fh(c.m) + (c.f > c.m ? ", а ещё " + fh(c.f - c.m) + " ушло сверх плана" : "") + ".", a: c.f >= c.p * 0.85 ? "Время ушло, но не туда: перенеси плановое окно на то время, когда это реально делается." : "Либо верни это время в план на следующей неделе, либо сократи норму до ≈ " + fh(Math.max(30, Math.ceil(c.m / 15) * 15)) + "." }));
    R.cats.filter(c => !ban(c) && c.p >= 60 && c.m > c.p * 0.95 && c.f > c.p * 1.3 && c.f - c.p >= 45).slice(0, 2).forEach(c => o.push({ t: "warn", h: esc(c.k) + ": ушло " + fh(c.f) + " при плане " + fh(c.p), x: "Перерасход " + fh(c.f - c.p) + ".", a: "Закладывай на эту категорию ≈ " + fh(Math.ceil(c.f / 15) * 15) + " — иначе она будет вытеснять другие." }));
    R.cats.filter(c => !ban(c) && c.TT >= 90 && c.m / (c.p || 1) >= 0.7 && c.T / c.TT < 0.4).slice(0, 2).forEach(c => { const s = pfScat(c.rows); const pst = c.ps.slice().sort((p, q) => p - q)[Math.floor(c.ps.length / 2)]; o.push({ t: "warn", h: esc(c.k) + ": делаешь, но не в плановое время", x: "Объём почти выполнен, но в плановых окнах работа шла лишь " + Math.round(c.T / c.TT * 100) + "% времени.", a: "Плановое окно стоит около " + hh(pst) + ", а реально это начинается ≈ в " + hh(s.st) + ". Сдвинь плановую плашку." }); });
    const zd = R.days.filter(x => x.p >= 60 && x.f === 0 && x.d < todayISO()); if (zd.length) o.push({ t: "warn", h: "Нет записей за " + zd.length + " " + pw(zd.length, "день", "дня", "дней") + ": " + zd.slice(0, 5).map(x => pfD(x.d)).join(", "), x: "План в эти дни есть, а факта нет — выглядит как «ничего не сделано», хотя день мог просто не попасть в журнал.", a: "Внеси факт задним числом (виджет → ‹ › → «＋ внести дело»), иначе проценты занижены." });
    const wd = R.days.filter(x => x.p > 0).length; if (wd >= 3 && R.P / wd > 1.15 * (R.F / Math.max(1, R.days.filter(x => x.f > 0).length || 1))) o.push({ t: "warn", h: "План больше реальной выработки", x: "В среднем закладываешь " + fh(R.P / wd) + " в день, а делаешь " + fh(R.F / Math.max(1, R.days.filter(x => x.f > 0).length)) + ".", a: "Планируй ≈ " + fh(Math.ceil(R.F / Math.max(1, R.days.filter(x => x.f > 0).length) / 15) * 15) + " в день или сократи число блоков." });
    if (R.ab) o.push({ t: "info", h: "Отсутствие: " + fh(R.ab), x: "Эти часы вне работы — они не считаются выполненными и входят в неотработанные.", a: "" });
    const sc = R.cats.filter(c => !ban(c) && c.pn > 0 && c.f >= 90).map(c => ({ c, s: pfScat(c.rows) })).filter(z => pfScatBad(z.s)).slice(0, 2); sc.forEach(z => o.push({ t: "warn", h: esc(z.c.k) + ": разбросано по дню", x: "В среднем " + (Math.round(z.s.bpd * 10) / 10).toString().replace(".", ",") + " " + pw(Math.round(z.s.bpd), "блок", "блока", "блоков") + " в день, размах " + fh(z.s.span) + ".", a: "Собери в один блок (см. ниже «Раскиданные категории»)." }));
    if (!o.length && R.P) o.push({ t: "ok", h: "План и факт сходятся", x: "Серьёзных расхождений за период не нашёл.", a: "" });
    return o;
  }
  function pfBars(R) {
    const mx = Math.max(60, ...R.cats.map(c => Math.max(c.p, c.f)));
    return R.cats.filter(c => c.p || c.f).map(c => { const d = c.f - c.p, un = !c.pn, pc = c.p ? Math.round(c.m / c.p * 100) : null; return '<div class="pf-cr" data-a="wpac" data-k="' + esc(c.k) + '"><div class="pf-cn"><i style="background:' + cc(c.k) + '"></i>' + esc(c.k) + (un ? ' <span class="pf-tg">не в плане</span>' : "") + '</div><div class="pf-bb"><div class="pf-b1" title="план"><i style="width:' + c.p / mx * 100 + '%"></i></div><div class="pf-b2" title="факт"><i style="width:' + c.f / mx * 100 + "%;background:" + cc(c.k) + '"></i></div></div><div class="pf-cv"><b>' + (c.p ? fh(c.p) : "—") + " → " + fh(c.f) + "</b><span class=\"" + (un ? "pf-wn" : pc != null && pc < 60 ? "pf-bd" : pc != null && pc >= 90 ? "pf-gd" : "pf-wn") + '">' + (un ? "вне плана" : pc != null ? "по плану " + pc + "%" : "") + (c.p && Math.abs(d) >= 15 ? " · " + (d > 0 ? "+" : "−") + fh(Math.abs(d)) : "") + "</span></div></div>"; }).join("");
  }
  function pfDays(R) {
    const mx = Math.max(120, ...R.days.map(x => Math.max(x.p, x.f))); return R.days.map(x => { const dt = parseISO(x.d); return '<div class="pf-dr"><div class="pf-dn">' + WDSH[dt.getDay()] + " " + dt.getDate() + '</div><div class="pf-bb"><div class="pf-b1"><i style="width:' + x.p / mx * 100 + '%"></i></div><div class="pf-b2"><i style="width:' + x.f / mx * 100 + '%;background:#2a78d6"></i></div></div><div class="pf-cv"><b>' + (x.p ? fh(x.p) : "—") + " → " + fh(x.f) + "</b>" + (x.ab ? '<span class="pf-ab">отсутствие ' + fh(x.ab) + "</span>" : "") + "</div></div>"; }).join("");
  }
  const PFRP = {};
  const pfD = x => { const d = parseISO(x); return ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"][d.getDay()] + " " + d.getDate() + "." + pad2(d.getMonth() + 1); };
  function pfRevData(a, b) {
    const today = todayISO(), nowM = new Date().getHours() * 60 + new Date().getMinutes(), out = [];
    for (let m = wkMon(a), g = 0; m <= b && g++ < 60; m = addDays(m, 7)) {
      if (!PFRP[m]) { PFRP[m] = 1; const n0 = revGet(m).revs.length; revPull(m).then(() => { if (revGet(m).revs.length !== n0 && AN.tab === "pf" && viewOn()) render(); }); }
      const R = revGet(m).revs; R.forEach((rv, i) => {
        const lo = rv.from > a ? rv.from : a, hiR = i + 1 < R.length ? addDays(R[i + 1].from, -1) : addDays(m, 6), hi = [hiR, b, today].reduce((x, y) => x < y ? x : y);
        if (lo > hi) return; let T = 0, TT = 0, n = 0; const cat = {}, gcr = (nm) => { const k = wnrm(nm); return cat[k] || (cat[k] = { nm, p: 0, f: 0, m: 0 }); };
        for (let d = lo, q = 0; d <= hi && q++ < 10; d = addDays(d, 1)) {
          const w = parseISO(d).getDay(); if (w === 0 || w === 6) continue;
          const fr = factOf(d).filter(anWk).filter(noLunch); fr.forEach(r => { gcr(r.cat || "Без категории").f += r.d; });
          rv.slots.filter(x => x.day === d).sort((x, y) => x.s - y.s).forEach(x => {
            if (d === today && x.s + x.m > nowM) return; if (/^отсутств/i.test(x.cat || "")) return; const xc = catOwn(x.t, x.cat) || x.cat, k = wnrm(xc || "?"); n++; gcr(xc || "Без категории").p += x.m;
            TT += x.m; fr.forEach(r => { if (wnrm(r.cat || "?") === k) T += Math.max(0, Math.min(r.e, x.s + x.m) - Math.max(r.s, x.s)); });
          });
        }
        let P = 0, V = 0, F = 0; Object.values(cat).forEach(c => { c.m = Math.min(c.p, c.f); P += c.p; V += c.m; F += c.f; });
        if (n) out.push({ rv, lo, hi, P, V, T: Math.min(T, TT), TT, F, n, cat });
      });
    }
    return out;
  }
  function pfRevHTML(out) {
    if (!out.length) return ""; const pc = (x, y) => y ? Math.round(Math.min(1, x / y) * 100) : null;
    return '<div class="wpa-card"><h4>Как менялся план <small>у каждой ревизии свой расчёт: только её план и только дни, пока она действовала</small></h4><div class="pf-rv">' + out.map(o => {
      const v = pc(o.V, o.P), t = pc(o.T, o.TT), per = pfD(o.lo) + (o.hi !== o.lo ? " – " + pfD(o.hi) : ""), cs = Object.values(o.cat).filter(c => c.p || c.f).sort((x, y) => Math.max(y.p, y.f) - Math.max(x.p, x.f)), ex = o.F - o.V;
      const how = '<details class="pf-hw"><summary>Как посчитано</summary><div class="pf-hx">Берём план ревизии №' + (o.rv.n || "?") + " и только дни " + per + ", пока она действовала. По каждой категории складываем плановые часы и рабочие записи за эти дни (в какое время суток — не важно) и засчитываем меньшее из двух. Сумма засчитанного ÷ сумма плана = <b>" + (v != null ? v + "%" : "—") + "</b>. Записи сверх плана и без плана в процент не входят, они показаны отдельно."
        + '<table class="pf-ht"><tr><th>Категория</th><th>План</th><th>Факт</th><th>Засчитано</th></tr>' + cs.map(c => "<tr><td>" + esc(c.nm) + (c.p ? "" : " <i>(не в плане)</i>") + "</td><td>" + (c.p ? fh(c.p) : "—") + "</td><td>" + fh(c.f) + "</td><td>" + fh(c.m) + "</td></tr>").join("") + "<tr><th>Итого</th><th>" + fh(o.P) + "</th><th>" + fh(o.F) + "</th><th>" + fh(o.V) + "</th></tr></table>" + (ex > 0 ? "Сверх плана и вне плана за эти дни: " + fh(ex) + "." : "") + "</div></details>";
      return '<div class="pf-rr"><div class="pf-rn">№' + (o.rv.n || "?") + '</div><div class="pf-rm"><b>' + per + "</b><span>" + esc(wzAt(o.rv.at)) + (o.rv.reason ? " · " + esc(o.rv.reason) : "") + '</span></div><div class="pf-rb"><div class="wpa-bar"><i style="width:' + (v || 0) + "%;background:" + (v >= 80 ? "#199e70" : v >= 50 ? "#c98500" : "#d13438") + '"></i></div><span title="Выполнено ÷ запланировано этой ревизией за дни её действия.">' + (v != null ? "<b>" + v + "%</b> · по объёму: " + fh(o.V) + " из " + fh(o.P) + " плана ревизии" : "—") + "</span>" + (t != null ? '<span title="Какая часть плановых часов этой ревизии сделана именно в запланированное окно (запись той же категории пересекается со слотом).">в плановое время: ' + t + "%</span>" : "") + how + "</div></div>"; }).join("") + "</div></div>";
  }
  /* откуда в плане взялся блок: ревизия мастера / встреча Битрикс24 / дело из «Работа» через мастер / копия / время поставлено вручную */
  let PFR = null;
  function plSrc(t, day) {
    const R = revGet(wkMon(day)); for (let i = R.revs.length - 1; i >= 0; i--) { const sl = (R.revs[i].slots || []).find(x => x.id === t.id); if (sl) return sl.b24 ? { k: "b24", t: "Битрикс24 — встреча" } : sl.ot ? { k: "ot", t: "мастер, дело из «Работа» · ревизия " + R.revs[i].n } : { k: "rev", t: "мастер · ревизия " + R.revs[i].n }; }
    if (isCopy(t)) return { k: "cp", t: "копия плана (без мастера: «Заполнить пустые дни» или Ctrl+перетаскивание)" };
    return { k: "man", t: "время поставлено вручную (не через мастер)" };
  }
  function plModal(k) {
    const R = PFR, c = R && R.cat[k]; if (!c) return; const old = document.getElementById("wp-plm"); if (old) old.remove();
    const L = c.pl.slice().sort((x, y) => x.day < y.day ? -1 : x.day > y.day ? 1 : x.s - y.s), by = {};
    const rows = L.map(b => { const t = S.tasks[b.id]; if (!t) return ""; const src = plSrc(t, b.day), dt = parseISO(b.day), ls = S.lists[t.list_id]; by[src.k] = (by[src.k] || 0) + b.d;
      return '<tr><td><b>' + WDSH[dt.getDay()] + " " + dt.getDate() + " " + MON[dt.getMonth()] + "</b></td><td>" + hh(b.s) + "–" + hh(b.e) + "</td><td>" + fdur(b.d) + '</td><td class="tt">' + esc(t.title || "—") + (ls ? "<small>" + esc(ls.name) + "</small>" : "") + '</td><td><span class="plb ' + src.k + '">' + esc(src.t) + '</span></td><td><button type="button" class="wp-b" data-a="wpplg" data-id="' + t.id + '" data-d="' + b.day + '" title="Открыть этот день в плане">В плане</button>' + (/отсутств/i.test(t.title || "") && !((catMain(t) || {}).name === "Отсутствие") ? '<button type="button" class="wp-b" data-a="wpplc" data-id="' + t.id + '" data-k="' + esc(k) + '" title="Поставить категорию «Отсутствие»: оно не считается работой">Это отсутствие</button>' : "") + (src.k === "man" || src.k === "cp" ? '<button type="button" class="wp-b" data-a="wpplu" data-id="' + t.id + '" data-k="' + esc(k) + '" title="Убрать время у задачи (сама задача останется)">Снять с плана</button>' : "") + "</td></tr>"; }).join("");
    const NM = { rev: "мастер", ot: "из «Работа» через мастер", b24: "Битрикс24", cp: "копии плана", man: "вручную" };
    const o = document.createElement("div"); o.id = "wp-plm"; o.className = "wp-plm";
    o.innerHTML = '<div class="wp-plw"><div class="wp-plh"><b><i style="background:' + cc(k) + '"></i>' + esc(k) + " — откуда " + fh(c.p) + ' плана</b><button type="button" class="wp-b" data-a="wpplx" title="Закрыть (Esc)">✕</button></div><div class="wp-pls">' + Object.keys(by).map(x => "<span class=\"plb " + x + "\">" + NM[x] + " " + fh(by[x]) + "</span>").join("") + '</div><div class="wpa-n" style="margin:4px 0 8px">План категории за день — все задачи с поставленным временем на этот день и этой категорией. «Вручную» — время поставили не через мастер (раньше, в «Дне по часам», в старой панели плана); такие блоки можно снять с плана.</div><table class="wpa-t">' + rows + "</table></div>";
    o.addEventListener("click", ev => { if (ev.target === o) o.remove(); });
    document.body.appendChild(o);
  }
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") { const o = document.getElementById("wp-plm"); if (o) { o.remove(); ev.stopPropagation(); ev.preventDefault(); } } }, true);
  function pfBreak(R) {   /* из чего состоят «сверх плана и вне плана» и «недобор»: таблицы план / факт / разница */
    PFR = R;
    const out = R.cats.filter(c => c.out >= 5).sort((x, y) => y.out - x.out), ov = R.cats.filter(c => c.ov >= 5).sort((x, y) => y.ov - x.ov), sh = R.cats.filter(c => c.sh >= 5).sort((x, y) => y.sh - x.sh);
    const wkN = R.weeks > 1 ? "за " + R.weeks + " " + pw(R.weeks, "неделю", "недели", "недель") : "за неделю";
    const tb = (list, key, sg, colr) => {
      if (!list.length) return '<div class="wpa-n">Нет</div>';
      const mx = Math.max(1, ...list.map(c => c[key])), sp = list.reduce((q, c) => q + c.p, 0), sf = list.reduce((q, c) => q + c.f, 0), sd = list.reduce((q, c) => q + c[key], 0);
      return '<table class="pf-tb"><tr><th>Категория</th><th>План</th><th>Факт</th><th>Разница</th></tr>' + list.map(c => '<tr data-a="wpac" data-k="' + esc(c.k) + '"><td><div class="pf-cn"><i style="background:' + cc(c.k) + '"></i>' + esc(c.k) + "</div></td>" + (c.p >= 1 ? '<td class="pq" data-a="wppl" data-k="' + esc(c.k) + '" title="Откуда этот план: дни, время, задачи">' + fh(c.p) + "</td>" : "<td>—</td>") + "<td>" + fh(c.f) + '</td><td class="d"><b style="color:' + colr + '">' + sg + fh(c[key]) + '</b><s style="width:' + Math.max(6, Math.round(c[key] / mx * 100)) + "%;background:" + colr + '"></s></td></tr>').join("")
        + '<tr class="tt"><td>Итого</td><td>' + (sp >= 1 ? fh(sp) : "—") + "</td><td>" + fh(sf) + '</td><td class="d"><b style="color:' + colr + '">' + sg + fh(sd) + "</b></td></tr></table>";
    };
    let h = '<div class="wpa-card"><h4>Откуда цифры: что вошло в «сверх плана» и в «недобор» <small>' + wkN + ', по категориям; клик по цифре плана — откуда она, клик по строке — записи в «Обзоре»</small></h4><div class="pf-brs">';
    h += '<div><div class="pf-bh">⚠ Вне плана — <b>' + fh(R.out) + "</b><small>категории, которых в плане недели не было совсем</small></div>" + tb(out, "out", "+", "#e08a1e") + "</div>";
    h += '<div><div class="pf-bh">➕ Сверх плана — <b>' + fh(R.ov) + "</b><small>категории из плана, где наработано больше запланированного</small></div>" + tb(ov, "ov", "+", "#d64545") + "</div>";
    h += '<div><div class="pf-bh">➖ Недобор — <b>' + fh(R.sh) + "</b><small>в плане было, а записано меньше</small></div>" + tb(sh, "sh", "−", "#2a78d6") + "</div>";
    return h + "</div></div>";
  }
  /* --- «Хватило ли резерва»: прогноз резерва недели против того, что его съело, + метки и выводы (user_settings wp:rsv:<пн>) --- */
  const RSVD = {}, RSVP = {}, RSVK = m => "wp:rsv:" + m, RSVL = m => "mytasks_wprsv_" + m;
  function rsvGet(m) { if (!RSVD[m]) { try { RSVD[m] = JSON.parse(localStorage.getItem(RSVL(m)) || "null"); } catch (e) {} if (!RSVD[m] || !RSVD[m].m) RSVD[m] = { m: {}, t: "", a: "", at: 0 }; } return RSVD[m]; }
  async function rsvPush(m) {
    const R = rsvGet(m); R.at = Date.now(); try { localStorage.setItem(RSVL(m), JSON.stringify(R)); } catch (e) {}
    const c = sb(); if (!c || !S.user) return false;
    try { const r = await c.from("user_settings").upsert({ user_id: S.user.id, key: RSVK(m), data: R, updated_at: nowStr() }, { onConflict: "user_id,key" }); return !r.error; } catch (e) { return false; }
  }
  async function rsvPull(m) {
    const c = sb(); if (!c || !S.user) return; try { const r = await c.from("user_settings").select("data").eq("user_id", S.user.id).eq("key", RSVK(m)).maybeSingle(); if (r.error) return; const d = r.data && r.data.data, loc = rsvGet(m);
      if (d && d.m && (d.at || 0) > (loc.at || 0)) { RSVD[m] = d; try { localStorage.setItem(RSVL(m), JSON.stringify(d)); } catch (e) {} return true; } else if ((loc.at || 0) && (!d || (d.at || 0) < loc.at)) rsvPush(m); } catch (e) {}
  }
  function rsvData(a, be) {
    const td = todayISO(), norm = Math.max(60, WE() - WS() - (LUNCH[1] - LUNCH[0])), out = [];
    for (let mon = wkMon(a); mon <= be; mon = addDays(mon, 7)) {
      const x = mon < a ? a : mon, fri = addDays(mon, 4), y = fri < be ? fri : be; let nd = 0; for (let d = x; d <= y && d <= td; d = addDays(d, 1)) { if (!dayOff(d)) nd++; }
      if (!nd) continue; const R = pfData(x, y); if (!R.P && !R.F) continue;
      const resv = Math.max(0, nd * norm - R.P - R.ab), items = [];
      R.cats.forEach(c => { let o = 0; c.wk.forEach(e => { const mm = Math.min(e.p, e.f); if (e.f > mm) o += e.f - mm; }); if (o >= 15) items.push({ k: c.k, m: o, ext: !c.pn || c.out > c.ov }); });
      items.sort((p, q) => q.m - p.m); out.push({ mon, resv, used: R.out + R.ov, items, nd, live: y >= td && td <= fri });
    }
    return out.slice(-8).reverse();
  }
  function rsvCard(a, be) {
    const W8 = rsvData(a, be); if (!W8.length) return "";
    W8.forEach(w => { if (!RSVP[w.mon]) { RSVP[w.mon] = 1; rsvPull(w.mon).then(ch => { if (ch && AN.tab === "pf" && viewOn()) render(); }); } });
    const dl = m => { const d = parseISO(m), e = parseISO(addDays(m, 4)); return d.getDate() + (d.getMonth() === e.getMonth() ? "" : " " + MON[d.getMonth()]) + "–" + e.getDate() + " " + MON[e.getMonth()]; };
    const LB = [["n", "✅", "нужное"], ["w", "🟡", "хочу этим заниматься"], ["b", "❌", "не должен был"]];
    let h = '<div class="wpa-card rsv"><h4>Хватило ли резерва? <small>резерв = свободное время недели после плана; съели его записи вне плана и сверх плана. Отметь, что из этого было оправданно</small></h4>';
    const old = W8.length > 1 ? rsvGet(W8[1].mon) : null; if (old && old.a) h += '<div class="rsv-rem">📌 Ты решил на прошлой неделе (' + dl(W8[1].mon) + '): <b>' + esc(old.a) + "</b></div>";
    W8.forEach((w, wi) => {
      const R = rsvGet(w.mon), over = w.used - w.resv, mx = Math.max(w.resv, w.used, 1), tot = { n: 0, w: 0, b: 0, u: 0 };
      w.items.forEach(it => { const v = R.m[wnrm(it.k)]; tot[v || "u"] += it.m; });
      h += '<div class="rsv-w"><div class="rsv-h"><b>' + dl(w.mon) + (w.live ? " · идёт" : "") + "</b><span>" + (over > 5 ? '<em class="bad">не хватило ' + fh(over) + "</em>" : '<em class="ok">хватило' + (w.resv - w.used >= 5 ? ", осталось " + fh(w.resv - w.used) : "") + "</em>") + "</span></div>"
        + '<div class="rsv-b"><div title="Заложено резерва"><i style="width:' + w.resv / mx * 100 + '%;background:#2a78d6"></i></div><small>заложено ' + fh(w.resv) + '</small></div><div class="rsv-b"><div title="Ушло вне плана и сверх плана"><i style="width:' + w.used / mx * 100 + "%;background:" + (over > 5 ? "#d64545" : "#199e70") + '"></i></div><small>ушло ' + fh(w.used) + "</small></div>";
      if (w.items.length) {
        h += '<div class="rsv-l">' + w.items.map(it => { const v = R.m[wnrm(it.k)] || ""; return '<div class="rsv-r"><span class="rsv-n"><i style="background:' + cc(it.k) + '"></i>' + esc(it.k) + "<small>" + (it.ext ? "вне плана" : "сверх плана") + '</small></span><b>' + fh(it.m) + '</b><span class="rsv-bt">'
          + LB.map(L => '<button type="button" class="wp-b' + (v === L[0] ? " on " + L[0] : "") + '" data-a="rsvl" data-w="' + w.mon + '" data-k="' + esc(it.k) + '" data-v="' + L[0] + '" title="' + L[2] + '">' + L[1] + "</button>").join("") + "</span></div>"; }).join("") + "</div>";
        h += '<div class="rsv-s">✅ нужное <b>' + fh(tot.n) + "</b> · 🟡 хочу этим заниматься <b>" + fh(tot.w) + "</b> · ❌ не должен был <b>" + fh(tot.b) + "</b>" + (tot.u ? " · без метки " + fh(tot.u) : "") + "</div>";
        if (tot.n + tot.w + tot.b) h += '<div class="rsv-v">' + (tot.b > tot.n + tot.w ? "Больше половины ушло на то, на что не стоило отвлекаться — это про привычки, не про резерв." : tot.w >= tot.n && tot.w >= 30 ? "Часть времени ты тратишь на то, чем хочешь заниматься: заложи на это отдельный блок в плане." : tot.n >= tot.b + tot.w && over > 5 ? "Резерва не хватило из-за нужных дел: в следующий раз закладывай больше." : "Смешанная картина: смотри на ❌, их можно убрать.") + "</div>";
      } else h += '<div class="wpa-n" style="margin:6px 0">Съеденного резерва нет: вне плана и сверх плана почти ничего не записано.</div>';
      h += rsxHTML(w.mon, a, be);
      if (wi === 0 || R.t || R.a) h += '<div class="rsv-f"><label>Что понял<textarea class="rsv-t" data-w="' + w.mon + '" data-f="t" rows="2" placeholder="Почему так вышло: что именно тебя отвлекало?">' + esc(R.t || "") + '</textarea></label><label>Что меняю<textarea class="rsv-t" data-w="' + w.mon + '" data-f="a" rows="2" placeholder="Одно конкретное действие на следующую неделю (покажу его здесь снова)">' + esc(R.a || "") + "</textarea></label></div>";
      h += "</div>";
    });
    return h + "</div>";
  }
  /* разбор недели по делам: категория → группы одинаковых дел, ❌ на группу помечает все её записи «зря» (time_log.val = "x") */
  const RSXG = {}, RSXO = {}; let RSXN = 0;
  function rsxHTML(mon, a, be) {
    const td = todayISO(), x = mon < a ? a : mon, e0 = addDays(mon, 6), y = [e0, be, td].sort()[0]; if (y < x) return "";
    const rows = anRows(x, y).filter(noLunch); if (!rows.length) return "";
    const cats = {}; let xT = 0;
    rows.forEach(r => { const k = r.cat || "Без категории", c = cats[k] || (cats[k] = { k, d: 0, xd: 0, g: {} }), t = (r.t || "").trim(), gk = wnrm(t) || "—", g = c.g[gk] || (c.g[gk] = { t: t || "без описания", d: 0, n: 0, ids: [], xn: 0, xd: 0 });
      c.d += r.d; g.d += r.d; g.n++; if (r.lid) g.ids.push(r.lid); if (r.x) { g.xn++; g.xd += r.d; c.xd += r.d; xT += r.d; } });
    const ok = "x" + mon, CL = Object.values(cats).sort((p, q) => q.d - p.d);
    let h = '<details class="rsx" data-o="' + ok + '"' + (RSXO[ok] ? " open" : "") + '><summary>❌ Потеряно за неделю: <b>' + (xT ? fh(xT) : "ничего не отмечено") + '</b><small>разобрать по делам: раскрой категорию и отметь ❌ то, что было зря</small></summary>';
    h += CL.map(c => { const oc = ok + "|" + c.k, G = Object.values(c.g).sort((p, q) => q.d - p.d);
      return '<details class="rsx-c" data-o="' + esc(oc) + '"' + (RSXO[oc] ? " open" : "") + '><summary><i style="background:' + cc(c.k) + '"></i><span>' + esc(c.k) + "</span><b>" + fh(c.d) + "</b>" + (c.xd ? '<em>зря ' + fh(c.xd) + "</em>" : "") + "</summary>"
        + G.map(g => { const id = "g" + (++RSXN); RSXG[id] = g.ids; const on = g.n && g.xn === g.n, part = g.xn && !on;
          return '<div class="rsx-g' + (on ? " on" : "") + '"><span>' + esc(g.t) + "<small>" + g.n + " " + pw(g.n, "запись", "записи", "записей") + (part ? " · зря " + g.xn : "") + "</small></span><b>" + fh(g.d) + '</b><button type="button" class="wp-b' + (on ? " on b" : "") + '" data-a="rsvx" data-g="' + id + '"' + (g.ids.length ? ' title="' + (on ? "Снять отметку «зря»" : "Отметить все записи этого дела как «зря»") + '"' : ' disabled title="Запись из Excel — отметить нельзя"') + ">❌</button></div>"; }).join("") + "</details>"; }).join("");
    return h + "</details>";
  }
  document.addEventListener("toggle", ev => { const t = ev.target; if (t && t.dataset && t.dataset.o && (t.classList.contains("rsx") || t.classList.contains("rsx-c"))) RSXO[t.dataset.o] = t.open; }, true);
  function anPf(a, b, rows) {
    if (Date.now() - CK.at > 60000) ckPull(); const R = pfData(a, b), PD = ANP.pa ? pfData(ANP.pa, ANP.pb) : null, rv = pfRevHTML(pfRevData(a, b));
    if (!R.P && !R.F) return ckCard(a, b) + rv + '<div class="wpa-card"><div class="wpa-n">В этом периоде нет ни плановых блоков с временем, ни рабочих записей — нечего сравнивать.</div></div>';
    if (!R.P) return ckCard(a, b) + rv + '<div class="wpa-card"><h4>Плана на период нет</h4><div class="wpa-n">Рабочих записей: ' + fh(R.F) + ". Утверди план в мастере «Спланировать неделю» — тогда здесь появится сравнение.</div></div>" + pfScatSection(R);
    const v = Math.round(R.vol * 100), col = v >= 80 ? "#199e70" : v >= 50 ? "#c98500" : "#d13438", dp = PD && PD.vol != null ? v - Math.round(PD.vol * 100) : null;
    let h = '<div class="pf-hero"><div class="pf-big"><b style="color:' + col + '">' + v + '%</b><span title="Недельный объём: по каждой категории берём часы плана и часы фактических записей за неделю и засчитываем меньшее. Сумма засчитанного ÷ сумма плана. День и время суток не важны, отметки «выполнено» у задач не нужны.">недельного плана выполнено по объёму<small>' + fh(R.M) + " из " + fh(R.P) + " плановых часов" + (ANP.part ? " · только блоки плана, которые уже прошли" : "") + '</small></span></div><div class="pf-prog"><i style="width:' + Math.min(100, v) + "%;background:" + col + '"></i></div><div class="pf-sts">'
      + '<span title="Сумма длительностей плановых блоков, которые уже закончились. «Отсутствие» не считается."><b>' + fh(R.P) + "</b>было в плане</span>"
      + '<span title="По каждой категории за неделю: меньшее из «план» и «факт», сумма по категориям."><b>' + fh(R.M) + "</b>засчитано по плану</span>"
      + '<span title="Плановых часов, которые не подтверждены записями той категории за неделю. Что именно — в карточке «Откуда цифры» ниже."><b>' + fh(R.sh) + "</b>недобор</span>"
      + '<span title="Рабочие записи, не покрытые планом: часы категорий, которых в плане недели не было (вне плана), и часы сверх запланированного объёма категории. Состав — в карточке «Откуда цифры» ниже."><b>' + fh(R.U) + "</b>сверх плана и вне плана</span>"
      + (R.tim != null ? '<span title="Вторичный показатель: какая часть плановых часов выполнена именно в запланированное окно (запись той же категории пересекается со слотом плана в тот же день)."><b>' + Math.round(R.tim * 100) + "%</b>в запланированное время</span>" : "")
      + (R.ab ? '<span title="Блоки плана с категорией «Отсутствие» — не работа и в расчёт плана и факта не входят."><b>' + fh(R.ab) + "</b>отсутствие</span>" : "") + "</div>"
      + (dp != null ? '<div class="pf-dp" title="Тогда было ' + Math.round(PD.vol * 100) + "%, сейчас " + v + '%. п.п. — процентные пункты.">' + (dp === 0 ? "≈ без изменений к " : (dp > 0 ? '<b class="pf-gd">▲ +' : '<b class="pf-bd">▼ −') + Math.abs(dp) + " п.п.</b> к ") + (ANP.part ? "тем же дням прошлого периода" : "прошлому периоду") + "</div>" : "")
      + '<div class="wpa-n" style="margin-top:6px">Текущая неделя ещё идёт: пока она не закончилась, цифры предварительные.</div></div>';
    h += rsvCard(a, b);
    h += pfBreak(R);
    h += ckCard(a, b);
    const ins = pfInsights(R, PD);
    h += '<div class="wpa-card"><h4>Что показывают цифры и что поправить</h4>' + ins.map(x => '<div class="pf-in ' + x.t + '"><div class="pf-ih">' + (x.t === "bad" ? "⛔ " : x.t === "warn" ? "⚠ " : x.t === "ok" ? "✅ " : "ℹ ") + x.h + "</div><div class=\"pf-ix\">" + x.x + "</div>" + (x.a ? '<div class="pf-ia">→ ' + x.a + "</div>" : "") + "</div>").join("") + "</div>";
    h += pfScatSection(R);
    h += '<div class="wpa-card"><h4>План и факт по категориям <small><i class="pf-k1"></i>план <i class="pf-k2"></i>факт</small></h4>' + pfBars(R) + "</div>";
    h += '<div class="wpa-card"><h4>По дням <small>сколько запланировано → сколько записано в этот день (выполнение считается по неделе, не по дням)</small></h4>' + pfDays(R) + "</div>";
    return h + rv;
  }
  function pfScatSection(R) {
    const L = R.cats.filter(c => c.k !== "Без категории" && c.rows.length).map(c => ({ c, s: pfScat(c.rows) })).filter(z => pfScatBad(z.s)).sort((x, y) => y.s.tot * y.s.bpd - x.s.tot * x.s.bpd).slice(0, 3);
    return L.length ? '<div class="wpa-card"><h4>Раскиданные категории <small>где одна и та же работа размазана по дню: на полосках каждый блок — отдельный заход</small></h4>' + L.map(z => pfScatCard(z.c, !z.c.pn)).join("") + "</div>" : "";
  }
  /* --- ещё вкладки: С кем, Темы, Цели, Качество, Типичная неделя --- */
  const anGet = (k, d) => { try { return localStorage.getItem("mytasks_wpan_" + k) || d; } catch (e) { return d; } }, anSet = (k, v) => { try { localStorage.setItem("mytasks_wpan_" + k, v); } catch (e) {} };
  const anParse = txt => String(txt || "").split("\n").map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf(":"), nm = (i < 0 ? l : l.slice(0, i)).trim(); return { name: nm, stems: (i < 0 ? nm : l.slice(i + 1)).split(",").map(x => wnrm(x)).filter(Boolean) }; }).filter(x => x.name && x.stems.length);
  const anHit = (r, stems) => { const q = " " + wnrm(r.t + " " + r.cat) + " "; return stems.some(s => q.indexOf(" " + s) >= 0); };
  const anEd = (key, title, ph, txt) => '<details class="wpa-ed"' + (txt ? "" : " open") + "><summary>" + title + '</summary><textarea id="wpa-ta-' + key + '" rows="6" placeholder="' + esc(ph) + '">' + esc(txt) + '</textarea><button type="button" class="wp-b" data-a="wpasv" data-k="' + key + '">Сохранить</button></details>';
  function anLin(v) { const n = v.length; if (n < 3) return null; const mx = (n - 1) / 2, my = v.reduce((a, b) => a + b, 0) / n; let sxx = 0, sxy = 0, syy = 0; v.forEach((y, i) => { sxx += (i - mx) ** 2; sxy += (i - mx) * (y - my); syy += (y - my) ** 2; }); return { m: sxy / sxx, r2: syy ? sxy * sxy / (sxx * syy) : 0 }; }
  function anGoalChart(v, g, col, pt, labs) {
    const Wd = 640, Ht = 170, n = v.length, top = Math.max(1, g || 0, ...v) * 1.2, L = 40, st = (Wd - L - 14) / Math.max(1, n - 1), X = i => L + i * st, Y = y => Ht - 26 - (y / top) * (Ht - 40), lim = pt ? n - 1 : n, f = x => (Math.round(x * 10) / 10).toString().replace(".", ",");
    const pts = v.slice(0, lim).map((y, i) => X(i).toFixed(1) + "," + Y(y).toFixed(1));
    let o = '<svg viewBox="0 0 ' + Wd + " " + Ht + '" style="width:100%;height:auto;display:block;overflow:visible">';
    [0, 0.5, 1].forEach(q => { const yv = top / 1.2 * q; o += '<line class="gx-l" x1="' + L + '" x2="' + (Wd - 8) + '" y1="' + Y(yv).toFixed(1) + '" y2="' + Y(yv).toFixed(1) + '"' + (q ? ' opacity=".55"' : "") + '/><text class="gx-t" x="' + (L - 6) + '" y="' + (Y(yv) + 4).toFixed(1) + '" text-anchor="end" font-size="12">' + f(yv) + (q === 1 ? " ч" : "") + "</text>"; });
    if (g) o += '<rect x="' + L + '" y="' + Y(top).toFixed(1) + '" width="' + (Wd - L - 8) + '" height="' + Math.max(0, Y(g) - Y(top)).toFixed(1) + '" fill="#d64545" opacity=".07"/><line x1="' + L + '" x2="' + (Wd - 8) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="#d64545" stroke-width="1.5" stroke-dasharray="5 4"/><text x="' + (Wd - 10) + '" y="' + (Y(g) - 5).toFixed(1) + '" text-anchor="end" font-size="12" fill="#d64545">цель ' + f(g) + " ч</text>";
    if (lim > 1) o += '<polygon points="' + X(0).toFixed(1) + "," + Y(0) + " " + pts.join(" ") + " " + X(lim - 1).toFixed(1) + "," + Y(0) + '" fill="' + col + '" opacity=".14"/><polyline fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(" ") + '"/>';
    const mxI = v.slice(0, lim).reduce((b, y, i, a) => y > a[b] ? i : b, 0), many = n > 14;
    v.forEach((y, i) => { const part = pt && i === n - 1, bad = g && y > g, c = bad ? "#d64545" : col, cx = X(i).toFixed(1), cy = Y(y).toFixed(1);
      o += part ? '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="var(--card)" stroke="' + c + '" stroke-width="1.6" stroke-dasharray="2 2"><title>идёт сейчас: ' + f(y) + " ч</title></circle>" : '<circle cx="' + cx + '" cy="' + cy + '" r="' + (many ? 2 : 3.2) + '" fill="' + c + '"><title>' + (labs ? labs[i] + ": " : "") + f(y) + " ч</title></circle>";
      if (!many || i === mxI || i === lim - 1) o += '<text class="gx-v" x="' + cx + '" y="' + (+cy - 7).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="600" style="fill:' + c + '">' + f(y) + "</text>"; });
    if (labs) { const k = Math.min(n, 6); for (let q = 0; q < k; q++) { const i = k === 1 ? 0 : Math.round(q * (n - 1) / (k - 1)); o += '<text class="gx-t" x="' + X(i).toFixed(1) + '" y="' + (Ht - 6) + '" text-anchor="' + (q === 0 ? "start" : q === k - 1 ? "end" : "middle") + '" font-size="11.5">' + labs[i] + "</text>"; } }
    return o + "</svg>";
  }
  function anGl(rows, a, b) {
    const goals = (() => { try { return JSON.parse(anGet("goals", "{}")); } catch (e) { return {}; } })(), N = ANS.N, pt = ANS.pt, wk = ANS.wk;
    const m = {}; rows.forEach(r => { const i = wk.indexOf(wkMon(r.day)); if (i < 0) return; const k = r.cat || "Без категории"; (m[k] = m[k] || new Array(N).fill(0))[i] += r.d; });
    Object.keys(goals).forEach(k => { if (!m[k]) m[k] = new Array(N).fill(0); });
    const sum = k => m[k].reduce((p, q) => p + q, 0), names = Object.keys(m).sort((x, y) => (goals[y] ? 1e9 : 0) + sum(y) - (goals[x] ? 1e9 : 0) - sum(x)).slice(0, 12);
    const f1 = x => (Math.round(x * 10) / 10).toString().replace(".", ","), wl = i => { const d = parseISO(wk[i]); return d.getDate() + " " + MON[d.getMonth()]; };
    let h = '<div class="wpa-card"><h4>Цели и лимиты по категориям <small>по неделям, ' + N + ' нед.</small></h4><div class="wpa-n" style="margin:0 0 8px">Задай в карточке «не больше N ч в неделю» — на графике появится красная линия, недели выше неё покраснеют. Среднее и тренд считаются по полным неделям (текущая в них не входит, пока не закончилась).</div>'
      + '</div>' + anRngBar();
    h += '<div class="gl-g">' + names.map(k => {
      const v = m[k].map(x => x / 60), vt = v.slice(0, N - pt), av = vt.reduce((p, q) => p + q, 0) / (vt.length || 1), cur = v[N - 1], g = goals[k] || 0, tr = anLin(vt), col = cc(k), over = g ? vt.filter(x => x > g).length : 0;
      const tt = tr ? (Math.abs(tr.m) < 0.05 ? "держится" : (tr.m > 0 ? '<span class="wpa-up">▲ растёт' : '<span class="tr-dn">▼ снижается') + " на " + f1(Math.abs(tr.m)) + " ч/нед</span>") + (tr.r2 < 0.2 ? ' <span class="wpa-n">(слабый)</span>' : "") : '<span class="wpa-n">мало данных</span>';
      ANM["g:" + k] = { v, g, col, pt, labs: wk.map((x, i) => wl(i)), wk, k, t: "Цели" };
      return '<div class="wpa-card gl-c"><div class="gl-h"><div class="pf-cn"><i style="background:' + col + '"></i><b>' + esc(k) + '</b><button type="button" class="wp-b gl-rec" data-a="wpac" data-k="' + esc(k) + '">📋 Записи</button></div><label class="gl-in">цель, ч/нед <input class="wpa-g" data-k="' + esc(k) + '" value="' + (g || "") + '" inputmode="decimal" placeholder="—"></label></div>'
        + '<div class="gl-ch" data-a="wpbig" data-k="g:' + esc(k) + '" title="Открыть крупно">' + anGoalChart(v, g, col, pt, wk.map((x, i) => wl(i))) + '</div><div class="gl-s"><span><small>в среднем</small><b>' + f1(av) + ' ч</b></span><span><small>' + (pt ? "эта неделя (идёт)" : "последняя") + "</small><b>" + f1(cur) + " ч</b>" + (g ? (cur > g ? ' <em class="wpa-up">выше цели</em>' : ' <em class="wpa-ok">в норме</em>') : "") + "</span><span><small>тренд</small><b>" + tt + "</b></span>" + (g ? "<span><small>выше цели</small><b>" + over + " из " + vt.length + " нед.</b></span>" : "") + "</div></div>";
    }).join("") + "</div>";
    return h;
  }
  /* крупный график в окне: недели или месяцы, значения при наведении */
  function anBigSvg(v, g, col, pt, labs) {
    const Wd = 1100, Ht = 400, n = v.length, L = 54, R = 16, T = 22, B = 44, top = Math.max(1, g || 0, ...v) * 1.15, st = (Wd - L - R) / Math.max(1, n), X = i => L + st * (i + .5), Y = y => T + (1 - y / top) * (Ht - T - B), f = x => (Math.round(x * 10) / 10).toString().replace(".", ","), lim = pt ? n - 1 : n;
    let o = '<svg viewBox="0 0 ' + Wd + " " + Ht + '" class="bg-svg" style="width:100%;height:auto;display:block">';
    for (let q = 0; q <= 4; q++) { const yv = top / 1.15 * q / 4; o += '<line class="gx-l" x1="' + L + '" x2="' + (Wd - R) + '" y1="' + Y(yv).toFixed(1) + '" y2="' + Y(yv).toFixed(1) + '"' + (q ? ' opacity=".55"' : "") + '/><text class="gx-t" x="' + (L - 8) + '" y="' + (Y(yv) + 4).toFixed(1) + '" text-anchor="end" font-size="13">' + f(yv) + "</text>"; }
    o += '<text class="gx-t" x="' + L + '" y="12" font-size="12">часы</text>';
    if (g) o += '<line x1="' + L + '" x2="' + (Wd - R) + '" y1="' + Y(g).toFixed(1) + '" y2="' + Y(g).toFixed(1) + '" stroke="#d64545" stroke-width="1.6" stroke-dasharray="6 4"/><text x="' + (Wd - R - 2) + '" y="' + (Y(g) - 6).toFixed(1) + '" text-anchor="end" font-size="13" fill="#d64545">цель ' + f(g) + " ч</text>";
    const pts = v.slice(0, lim).map((y, i) => X(i).toFixed(1) + "," + Y(y).toFixed(1));
    if (lim > 1) o += '<polygon points="' + X(0).toFixed(1) + "," + Y(0).toFixed(1) + " " + pts.join(" ") + " " + X(lim - 1).toFixed(1) + "," + Y(0).toFixed(1) + '" fill="' + col + '" opacity=".13"/><polyline fill="none" stroke="' + col + '" stroke-width="2.4" stroke-linejoin="round" points="' + pts.join(" ") + '"/>';
    const many = n > 26, tk = Math.max(1, Math.ceil(n / 16));
    v.forEach((y, i) => { const part = pt && i === n - 1, c = g && y > g ? "#d64545" : col, cx = X(i).toFixed(1), cy = Y(y).toFixed(1);
      o += '<g class="bg' + (many ? " bgh" : "") + '"><title>' + labs[i] + ": " + f(y) + " ч" + (part ? " (идёт сейчас)" : "") + '</title><rect x="' + (+cx - st / 2).toFixed(1) + '" y="' + T + '" width="' + st.toFixed(1) + '" height="' + (Ht - T - B) + '" fill="transparent"/><line class="bg-gd" x1="' + cx + '" x2="' + cx + '" y1="' + T + '" y2="' + (Ht - B) + '"/>'
        + (part ? '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="var(--card)" stroke="' + c + '" stroke-width="2" stroke-dasharray="2 2"/>' : '<circle cx="' + cx + '" cy="' + cy + '" r="' + (many ? 2.6 : 4.2) + '" fill="' + c + '"/>')
        + '<text class="gx-v bv" x="' + cx + '" y="' + (+cy - 10).toFixed(1) + '" text-anchor="middle" font-size="12.5" font-weight="600" style="fill:' + c + '">' + f(y) + "</text></g>";
      if (i % tk === 0 || i === n - 1) o += '<text class="gx-t" x="' + cx + '" y="' + (Ht - 20) + '" text-anchor="middle" font-size="12">' + labs[i] + "</text>"; });
    return o + "</svg>";
  }
  function anBigHTML() {
    const c = ANM[AN.big]; if (!c) return ""; let v = c.v, labs = c.labs, g = c.g, pt = c.pt;
    const mode = AN.bm === "m" && c.wk.length > 8 ? "m" : "w";
    if (mode === "m") { const mk = [], mv = {}; c.wk.forEach((w, i) => { const k = w.slice(0, 7); if (!(k in mv)) { mv[k] = 0; mk.push(k); } mv[k] += c.v[i]; }); v = mk.map(k => mv[k]); labs = mk.map(k => MON[+k.slice(5) - 1] + " " + k.slice(2, 4)); g = 0; pt = mk[mk.length - 1] === todayISO().slice(0, 7) ? 1 : 0; }
    const f = x => (Math.round(x * 10) / 10).toString().replace(".", ","), vv = v.slice(0, v.length - pt), tot = vv.reduce((p, q) => p + q, 0), mx = vv.length ? Math.max(...vv) : 0, mn = vv.length ? Math.min(...vv) : 0;
    return '<div class="bg-ov" data-a="wpbigx"><div class="bg-box" data-a="wpbign"><div class="bg-h"><i style="background:' + c.col + '"></i><b>' + esc(c.k) + '</b><span class="wpa-n">' + c.t + " · " + labs[0] + " – " + labs[labs.length - 1] + '</span><span class="sp"></span>'
      + (c.wk.length > 8 ? '<span class="wp-seg"><button type="button" class="wp-b' + (mode === "w" ? " on" : "") + '" data-a="wpbm" data-k="">По неделям</button><button type="button" class="wp-b' + (mode === "m" ? " on" : "") + '" data-a="wpbm" data-k="m">По месяцам</button></span>' : "")
      + '<button type="button" class="wp-b" data-a="wpbigr" data-k="' + esc(c.k) + '">📋 Открыть записи</button><button type="button" class="wp-b" data-a="wpbigx" aria-label="Закрыть">✕</button></div>'
      + anBigSvg(v, g, c.col, pt, labs) + '<div class="gl-s"><span><small>всего за период</small><b>' + f(tot) + ' ч</b></span><span><small>в среднем на ' + (mode === "m" ? "месяц" : "неделю") + "</small><b>" + f(tot / (vv.length || 1)) + ' ч</b></span><span><small>максимум</small><b>' + f(mx) + ' ч</b></span><span><small>минимум</small><b>' + f(mn) + " ч</b></span></div>"
      + '<div class="wpa-n" style="margin-top:6px">' + (mode === "m" ? "Месяц — сумма часов по неделям, начало которых попало в месяц. " : "") + "Наведи на точку — значение. Esc или клик вне окна — закрыть.</div></div></div>";
  }
  /* --- «Без категории»: подбор по похожим записям (с предпросмотром и отменой) --- */
  const NC = { list: null, rest: 0, un: null, sel: {}, ov: {}, undo: null };
  const ncStems = t => [...new Set(wnrm(t).split(/\s+/).filter(w => w.length >= 3).map(w => w.slice(0, 5)))];
  function ncModel() {
    const ex = {}, st = {}; rcAllRows(rcFirstDay()).filter(r => r.cat && r.t).forEach(r => { const k = wnrm(r.t); (ex[k] = ex[k] || {})[r.cat] = (ex[k][r.cat] || 0) + r.d; ncStems(r.t).forEach(w => { (st[w] = st[w] || {})[r.cat] = (st[w][r.cat] || 0) + 1; }); });
    return { ex, st };
  }
  function ncPredict(M, t) {
    const top = o => { let b = "", v = 0, tot = 0; for (const c in o) { tot += o[c]; if (o[c] > v) { v = o[c]; b = c; } } return { c: b, share: tot ? v / tot : 0 }; }, k = wnrm(t);
    if (M.ex[k]) { const x = top(M.ex[k]); if (x.share >= 0.6) return { c: x.c, p: x.share, how: "такой же текст" }; }
    const sc = {}; let tw = 0; ncStems(t).forEach(w => { const o = M.st[w]; if (!o) return; const tot = Object.values(o).reduce((q, v) => q + v, 0); if (tot < 2) return; const wt = 1 / Object.keys(o).length; tw += wt; for (const c in o) sc[c] = (sc[c] || 0) + wt * o[c] / tot; });
    const x = top(sc); return tw && x.share >= 0.5 ? { c: x.c, p: x.share, how: "похожие слова" } : null;
  }
  function ncRun() {
    const [a, b] = anRange(AN.p, AN.sh), rows = anRows(a, b).filter(r => !r.cat), M = ncModel(), G = {}, un = { n: 0, d: 0 };
    rows.forEach(r => { const k = wnrm(r.t) || "—"; const g = G[k] || (G[k] = { t: r.t || "", rows: [], d: 0, pr: null }); g.rows.push(r); g.d += r.d; });
    const list = []; Object.values(G).forEach(g => { g.pr = g.t ? ncPredict(M, g.t) : null; if (g.pr) list.push(g); else { un.n += g.rows.length; un.d += g.d; } });
    list.sort((x, y) => y.d - x.d); NC.list = list.slice(0, 80); NC.rest = list.length - NC.list.length; NC.un = un; NC.sel = {}; NC.ov = {}; NC.list.forEach((g, i) => { NC.sel[i] = g.pr.p >= 0.7 ? 1 : 0; });
  }
  function ncHTML(rows) {
    const no = rows.filter(r => !r.cat), tot = rows.reduce((q, r) => q + r.d, 0), nd = no.reduce((q, r) => q + r.d, 0);
    let h = '<div class="wpa-card"><h4>Записи без категории <small>' + (W.off ? "данные берутся из журнала приложения" : "данные из Excel / истории") + '</small></h4><div class="wpa-n" style="margin:0 0 8px">За период: <b>' + no.length + "</b> записей, <b>" + fh(nd) + "</b>" + (tot ? " (" + Math.round(nd / tot * 100) + "% времени)" : "") + ". Из них совсем без текста: " + no.filter(r => !r.t).length + ".</div>";
    if (!no.length && !NC.undo) return h + '<div class="wpa-n">Всё разложено по категориям ✓</div></div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px">' + (no.length ? '<button class="wp-b on" data-a="wpnc">🔎 Подобрать категории по похожим записям</button>' : "") + (NC.undo ? '<button class="wp-b" data-a="wpncundo">↩ Отменить последнее применение</button>' : "") + (no.length ? '<button class="wp-b" data-a="wpac" data-k="Без категории">Открыть в «Записи»</button>' : "") + "</div>";
    if (NC.list) {
      const cd = catDict(), cats = []; Object.keys(cd).filter(k => k !== "Обед").forEach(k => cd[k].forEach(c => { if (cats.indexOf(c) < 0) cats.push(c); }));
      h += NC.list.length ? '<div class="wpa-n" style="margin:0 0 6px">Предложения по текстам записей. Отметь, что применить, категорию можно поменять. Галочки стоят у уверенных (от 70%).</div>' + NC.list.map((g, i) => { const c = NC.ov[i] || g.pr.c, ops = cats.indexOf(c) < 0 ? cats.concat([c]) : cats; return '<label class="ncr"><input type="checkbox" data-nc="' + i + '"' + (NC.sel[i] ? " checked" : "") + '><span class="t" title="' + esc(g.t) + '">' + esc(g.t) + "</span><em>" + g.rows.length + " зап. · " + fh(g.d) + '</em><select data-ncs="' + i + '">' + ops.map(x => "<option" + (x === c ? " selected" : "") + ">" + esc(x) + "</option>").join("") + "</select><small>" + g.pr.how + " · " + Math.round(g.pr.p * 100) + "%</small></label>"; }).join("") + '<div style="margin-top:8px"><button class="wp-b on" data-a="wpncgo">Применить выбранные</button></div>' : '<div class="wpa-n">Похожих записей с категорией не нашлось.</div>';
      if (NC.un && NC.un.n) h += '<div class="wpa-n" style="margin-top:8px">Не нашёл, куда отнести: ' + NC.un.n + " записей (" + fh(NC.un.d) + ") — без текста или с редкими словами. Их можно разметить вручную во вкладке «Записи».</div>" + (NC.rest > 0 ? " Показаны первые 80 текстов." : "");
    }
    return h + "</div>";
  }
  function anQu(rows, a, b) {
    const iss = [], by = {}; rows.forEach(r => (by[r.day] = by[r.day] || []).push(r));
    Object.keys(by).sort().forEach(d => { let me = -1; by[d].sort((p, q) => p.s - q.s).forEach(r => { if (me >= 0) { if (r.s < me - 0.4) iss.push({ d, k: "Пересечение", m: "начало раньше конца предыдущей на " + Math.round(me - r.s) + " мин", t: r.t, s: r.s }); else if (r.s - me > 45 && r.s - me <= 180) iss.push({ d, k: "Дыра", m: Math.round(r.s - me) + " мин без записей перед " + hh(r.s), t: r.t, s: r.s }); } me = Math.max(me, r.e); }); });
    const have = new Set(rows.map(r => r.day)); let d = a, g = 0; const last = addDays(todayISO(), -1) < b ? addDays(todayISO(), -1) : b;
    while (d <= last && g++ < 800) { const w = parseISO(d).getDay(); if (w >= 1 && w <= 5 && !have.has(d)) iss.push({ d, k: "Нет записей", m: "рабочий день без записей (отпуск или больничный — тогда это норма)", t: "", s: 0 }); d = addDays(d, 1); }
    iss.sort((x, y) => x.d < y.d ? 1 : x.d > y.d ? -1 : x.s - y.s);
    const c = k => iss.filter(i => i.k === k).length;
    return ncHTML(rows) + '<div class="wpa-ks"><div class="wpa-k"><small>Пересечений</small><b>' + c("Пересечение") + '</b></div><div class="wpa-k"><small>Дыр 45–180 мин</small><b>' + c("Дыра") + '</b></div><div class="wpa-k"><small>Дней без записей</small><b>' + c("Нет записей") + "</b></div></div>" + (iss.length ? '<div class="wpa-rec">' + iss.slice(0, 150).map(i => "<div><span>" + parseISO(i.d).getDate() + " " + MON[parseISO(i.d).getMonth()] + "</span><em>" + i.k + "</em><b>" + esc(i.m) + (i.t ? " — " + esc(i.t) : "") + "</b></div>").join("") + "</div>" : '<div class="wpa-n">Замечаний нет — отчёт ровный.</div>');
  }
  function rhHead(D, slot, lo, hi, n) {
    const f1 = x => x.toFixed(1).replace(".", ","), z = { m: 0, sh: 0, lg: 0 }, WD = [], dd = [];
    for (let w = 0; w < 5; w++) { const nn = D[w].days.size; if (nn < 2) continue; WD.push(w);
      for (let hr = lo; hr < hi - 1; hr++) { const a = slot[w * 24 + hr] || z, b = slot[w * 24 + hr + 1] || z, occ = (a.m + b.m) / nn / 120, sh = (a.sh + b.sh) / nn, lg = (a.lg + b.lg) / nn; dd.push({ w, hr, occ, sh, lg }); } }
    const pick = (key, ok, cnt) => { const L = dd.filter(ok).sort((x, y) => key(y) - key(x)), r = []; L.forEach(x => { if (r.length < cnt && !r.some(y => y.w === x.w)) r.push(x); }); return r; };
    const deep = pick(x => x.occ * 2 + x.lg * 0.6 - x.sh * 0.5, x => x.occ >= 0.5, 3), re = pick(x => x.sh, x => x.sh >= 0.4, 3), lab = x => "<b>" + DS[x.w] + " " + x.hr + ":00–" + (x.hr + 2) + ":00</b>";
    const days = WD.map(w => ({ w, v: D[w].net / n(w) })).sort((x, y) => y.v - x.v);
    let h = '<div class="wpa-card rh-lead"><h4>Что это и как пользоваться</h4><div class="wpa-n" style="font-size:13px;line-height:1.5"><b>Что это.</b> Усреднённая картина твоей рабочей недели: в какие дни и часы ты реально работаешь, где день рвётся на мелкие записи, а где получаются длинные отрезки. <b>Как пользоваться.</b> Сложное и важное ставь в окна для глубокой работы, а встречи и срочное — в окна для реактивного; в мастере плана (шаг 5) оставляй под них свободное место. Чем длиннее период (кнопки ниже), тем устойчивее выводы.</div>'
      + '</div>' + anRngBar();
    h += '<div class="wpa-card rh-adv"><h4>Что из этого следует <small>по ' + ANS.N + ' нед.; окна по 2 часа</small></h4>';
    if (!deep.length && !re.length) return h + '<div class="wpa-n">Пока мало записей для рекомендаций — попробуй период длиннее.</div></div>';
    h += '<div class="rh-it"><div class="rh-h">🎯 Рекомендуемые окна для глубокой работы</div>' + (deep.length ? deep.map(x => "<div>" + lab(x) + " — занят на " + Math.round(x.occ * 100) + "%, длинных отрезков ≈" + f1(x.lg) + " в день, коротких ≈" + f1(x.sh) + "</div>").join("") + '<div class="wpa-n">Здесь ты обычно работаешь плотно и без дробления: ставь сложные задачи, расчёты, проверку.</div>' : '<div class="wpa-n">Явных окон нет: день дробится по всем часам.</div>') + "</div>";
    h += '<div class="rh-it"><div class="rh-h">⚡ Рекомендуемые окна для реактивного</div>' + (re.length ? re.map(x => "<div>" + lab(x) + " — ≈" + f1(x.sh) + " коротких записи за день</div>").join("") + '<div class="wpa-n">Тут чаще всего отвлекают: оставь это время свободным под срочное и встречи, сложное сюда не ставь.</div>' : '<div class="wpa-n">Явных «горячих» часов нет — отвлечения размазаны.</div>') + "</div>";
    if (days.length > 2 && days[0].v - days[days.length - 1].v >= 45) h += '<div class="rh-it"><div class="rh-h">📅 По дням</div><div>Самый плотный день — <b>' + DS[days[0].w] + "</b> (≈" + fh(days[0].v) + "), самый короткий — <b>" + DS[days[days.length - 1].w] + "</b> (≈" + fh(days[days.length - 1].v) + '). На короткий день не планируй крупные блоки.</div></div>';
    return h + "</div>";
  }
  function anRh(b) {
    const e = ANS.e, rows = anRows(ANS.a, e), D = [0, 1, 2, 3, 4].map(() => ({ days: new Set(), net: 0, st: 0, en: 0, nd: 0, sh: 0 })), by = {}, slot = {};
    rows.forEach(r => { const w = (parseISO(r.day).getDay() + 6) % 7; if (w > 4) return; (by[r.day] = by[r.day] || []).push(r); });
    if (!Object.keys(by).length) return '<div class="wpa-n" style="padding:20px 0">Недостаточно записей за выбранный период.</div>';
    anPal(rows); const isL = r => r.grp === "Обед" || catGroup(r.cat) === "Обед" || /^обед/i.test(r.cat || ""), sl = k => slot[k] || (slot[k] = { m: 0, c: {}, sh: 0, lg: 0 });
    let lo = 24, hi = 0;
    Object.keys(by).forEach(d => { const w = (parseISO(d).getDay() + 6) % 7, x = D[w], R = by[d].sort((p, q) => p.s - q.s).filter(r => !isL(r)); x.days.add(d); if (!R.length) return;
      let me = -1, uni = 0; R.forEach(r => { if (r.s >= me) uni += r.e - r.s; else if (r.e > me) uni += r.e - me; me = Math.max(me, r.e); if (r.d < 15) { x.sh++; sl(w * 24 + Math.floor(r.s / 60)).sh++; }
        for (let h = Math.floor(r.s / 60); h * 60 < r.e && h < 24; h++) { const ov = Math.min(r.e, h * 60 + 60) - Math.max(r.s, h * 60); if (ov <= 0) continue; const s0 = sl(w * 24 + h), c = r.cat || "Без категории"; s0.m += ov; s0.c[c] = (s0.c[c] || 0) + ov; if (r.d >= 60) s0.lg++; } });
      const en = Math.max(...R.map(r => r.e)); x.net += uni; x.st += R[0].s; x.en += en; x.nd++; lo = Math.min(lo, Math.floor(R[0].s / 60)); hi = Math.max(hi, Math.ceil(en / 60)); });
    lo = Math.max(7, Math.min(lo, 9)); hi = Math.min(21, Math.max(hi, 17));
    const n = w => D[w].days.size || 1, cols = [0, 1, 2, 3, 4], avgNet = cols.reduce((q, w) => q + D[w].net, 0) / (cols.reduce((q, w) => q + D[w].days.size, 0) || 1);
    let h = rhHead(D, slot, lo, hi, n) + '<div class="wpa-n" style="margin:0 0 10px">Период: ' + ANS.N + ' нед., только ' + (AN.ws === "p" ? "личные" : AN.ws === "a" ? "все" : "рабочие") + " записи, обед и наложения не считаются. Опора для плана: когда ставить сложное, а когда — мелкое и реактивное.</div>";
    h += '<div class="wpa-ks"><div class="wpa-k"><small>Чистое время в день</small><b>' + fh(avgNet).replace(" ч", " <u>ч</u>") + "</b><em>в среднем по будням</em></div></div>";
    h += '<div class="wpa-card"><h4>По дням недели</h4><table class="wpa-t"><tr><th></th>' + cols.map(w => "<th>" + DS[w] + ' <span class="wpa-n">(' + D[w].days.size + ")</span></th>").join("") + "</tr>"
      + "<tr><td><b>Чистое рабочее время</b></td>" + cols.map(w => "<td><b>" + (D[w].nd ? fh(D[w].net / n(w)) : "–") + "</b></td>").join("") + "</tr>"
      + "<tr><td>Начало дня</td>" + cols.map(w => "<td>" + (D[w].nd ? hh(D[w].st / D[w].nd) : "–") + "</td>").join("") + "</tr><tr><td>Конец дня</td>" + cols.map(w => "<td>" + (D[w].nd ? hh(D[w].en / D[w].nd) : "–") + "</td>").join("") + "</tr>"
      + "<tr><td>Коротких записей (&lt;15 мин) в день</td>" + cols.map(w => "<td>" + (D[w].sh / n(w)).toFixed(1).replace(".", ",") + "</td>").join("") + "</tr></table></div>";
    const leg = {}; let hm = '<table class="wpa-hm"><tr><th></th>' + cols.map(w => "<th>" + DS[w] + "</th>").join("") + "</tr>";
    for (let hr = lo; hr < hi; hr++) { hm += '<tr><td class="hl">' + hr + ":00</td>"; cols.forEach(w => { const s0 = slot[w * 24 + hr], occ = s0 ? Math.min(1, s0.m / n(w) / 60) : 0; if (!s0 || occ < 0.05) { hm += "<td></td>"; return; } const dom = Object.keys(s0.c).sort((p, q) => s0.c[q] - s0.c[p])[0]; leg[dom] = 1;
        hm += '<td style="background:color-mix(in srgb,' + cc(dom) + " " + Math.round(15 + occ * 75) + '%,transparent)" title="' + DS[w] + " " + hr + ":00–" + (hr + 1) + ":00 · занято в среднем " + Math.round(occ * 60) + " мин · чаще всего: " + esc(dom) + '">' + Math.round(occ * 60) + "</td>"; }); hm += "</tr>"; }
    hm += "</table>";
    h += '<div class="wpa-card"><h4>Карта недели <small>минут работы в этот час в среднем · цвет — что чаще всего · чем насыщеннее, тем плотнее занят час · наведи для подробностей</small></h4><div class="wpa-leg">' + Object.keys(leg).map(k => '<span class="wpa-lg"><i style="background:' + cc(k) + '"></i>' + esc(k) + "</span>").join("") + "</div>" + hm + "</div>";
    const top = (f, min) => Object.keys(slot).map(k => ({ k: +k, v: f(slot[k]) / n(Math.floor(k / 24)) })).filter(x => x.v >= min && x.k % 24 >= lo && x.k % 24 < hi).sort((p, q) => q.v - p.v).slice(0, 3), lab = k => DS[Math.floor(k / 24)] + " " + (k % 24) + ":00–" + (k % 24 + 1) + ":00";
    const di = top(s0 => s0.sh, 0.4), dp = top(s0 => s0.lg, 0.4);
    h += '<div class="wpa-2"><div class="wpa-card"><h4>⚡ Где чаще отвлекают</h4>' + (di.length ? di.map(x => "<div>" + lab(x.k) + " — ≈" + x.v.toFixed(1).replace(".", ",") + " коротких записи за день</div>").join("") + '<div class="wpa-n" style="margin-top:6px">Сюда ставь мелкое и реактивное, сложное — не надо.</div>' : '<div class="wpa-n">Явных часов с отвлечениями нет.</div>') + "</div>"
      + '<div class="wpa-card"><h4>🎯 Где получается долго работать</h4>' + (dp.length ? dp.map(x => "<div>" + lab(x.k) + "</div>").join("") + '<div class="wpa-n" style="margin-top:6px">Здесь чаще всего отрезки от часа — хорошее место для сложных задач.</div>' : '<div class="wpa-n">Длинных отрезков пока мало.</div>') + "</div></div>";
    return h;
  }
  /* --- вкладка «Записи»: мини-сводка, фильтры, таблица, правка поверх Excel --- */
  const RC = { g: "", cats: [], q: "", mn: "", mx: "", so: "d", dr: -1, lim: 200, ed: null, sel: {}, undo: null, ax: null };
  let RCR = [];
  const rcSave = () => { idb.set("edits", W.ed); HC = null; };
  const rcTm = v => { const m = String(v || "").trim().match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/); if (!m) return null; const h = +m[1], n = +(m[2] || 0); return h > 23 || n > 59 ? null : h * 60 + n; };
  /* даты словами в запросе: «консультации в июле», «за март 2025», «на прошлой неделе», «вчера»: превращаются в период, из текста убираются */
  const RC_MON = ["январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"], RC_MN = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"], RC_STOP = new Set(["в", "во", "на", "за", "по", "с", "со", "к", "и", "о", "у", "от", "до", "из", "про"]);
  function rcDates(q) {
    const raw = String(q || "").match(/"[^"]+"|\S+/g) || [], w = raw.map(x => /^[-"]|\|/.test(x) ? "" : wnrm(x)), out = [], td = todayISO(), now = parseISO(td); let from = "", to = "", label = "";
    const set = (a, b, l) => { from = a; to = b; label = l; }, ymd = (y, m, d) => y + "-" + pad2(m + 1) + "-" + pad2(d);
    for (let i = 0; i < w.length; i++) {
      const t = w[i], n1 = w[i + 1] || "", mi = RC_MON.findIndex((k, j) => k === "ма" ? /^ма[йяе]$/.test(t) : t.indexOf(k) === 0 && t.length <= k.length + 3);
      if (mi >= 0) { let y = now.getFullYear(), ex = false; if (/^20\d\d$/.test(n1)) { y = +n1; ex = true; i++; } else if (mi > now.getMonth()) y--; set(ymd(y, mi, 1), ymd(y, mi, new Date(y, mi + 1, 0).getDate()), RC_MN[mi] + " " + y); continue; }
      if (/^20\d\d$/.test(t) && !from) { set(t + "-01-01", t + "-12-31", t + " год"); continue; }
      if (t === "вчера") { set(addDays(td, -1), addDays(td, -1), "вчера"); continue; } if (t === "сегодня") { set(td, td, "сегодня"); continue; }
      const mon = addDays(td, -((now.getDay() + 6) % 7));
      if ((t === "этой" || t === "прошлой") && n1 === "неделе") { const a = t === "этой" ? mon : addDays(mon, -7); set(a, addDays(a, 6), t === "этой" ? "эта неделя" : "прошлая неделя"); i++; continue; }
      if ((t === "этом" || t === "прошлом") && n1 === "месяце") { let y = now.getFullYear(), m = now.getMonth() - (t === "прошлом" ? 1 : 0); if (m < 0) { m = 11; y--; } set(ymd(y, m, 1), ymd(y, m, new Date(y, m + 1, 0).getDate()), RC_MN[m] + " " + y); i++; continue; }
      if ((t === "этом" || t === "прошлом") && n1 === "году") { const y = now.getFullYear() - (t === "прошлом" ? 1 : 0); set(y + "-01-01", y + "-12-31", y + " год"); i++; continue; }
      if (!RC_STOP.has(t)) out.push(raw[i]);
    }
    return { q: out.join(" "), from, to, label };
  }
  function rcFilter(rows, noText) {
    const P = rcDates(RC.q);
    const toks = noText ? [] : (P.q.match(/"[^"]+"|\S+/g) || []).map(t => { let neg = t[0] === "-" && t.length > 1; if (neg) t = t.slice(1); const ex = t[0] === '"'; return { neg, ex, alts: t.replace(/"/g, "").split("|").map(wnrm).filter(Boolean) }; }).filter(t => t.alts.length);
    const mn = parseFloat(String(RC.mn).replace(",", ".")), mx = parseFloat(String(RC.mx).replace(",", ".")), cs = RC.cats;
    return rows.filter(r => {
      if (P.from && (r.day < P.from || r.day > P.to)) return false;
      if (RC.g && r.grp !== (RC.g === "none" ? "" : RC.g)) return false;
      if (cs.length && cs.indexOf(r.cat || "Без категории") < 0) return false;
      if (mn > 0 && r.d < mn) return false; if (mx > 0 && r.d > mx) return false;
      if (toks.length) { const tx = " " + wnrm(r.t + " " + r.cat + " " + r.grp) + " "; for (const t of toks) { const hit = t.alts.some(a => t.ex ? tx.indexOf(" " + a + " ") >= 0 : tx.indexOf(a) >= 0); if (hit === t.neg) return false; } }
      return true;
    });
  }
  const rcKey = { d: r => r.day + pad2(Math.floor(r.s / 60)) + pad2(r.s % 60), h: r => r.d, c: r => (r.cat || "я").toLowerCase(), g: r => r.grp, t: r => (r.t || "").toLowerCase() };
  function rcSort(rows) { const f = rcKey[RC.so] || rcKey.d; return rows.slice().sort((x, y) => { const a = f(x), b = f(y); return (a < b ? -1 : a > b ? 1 : 0) * RC.dr || (x.day < y.day ? -1 : 1) * RC.dr; }); }
  function rcPivot(rows) {
    const G = { "Обязательные": {}, "Резервные": {}, "": {} }; rows.forEach(r => { const g = G[r.grp] ? r.grp : "", k = r.cat || "Без категории"; G[g][k] = (G[g][k] || 0) + r.d; });
    const side = (g, col) => { const L = Object.entries(G[g]).sort((x, y) => y[1] - x[1]), t = L.reduce((s, e) => s + e[1], 0); return { t, h: '<div class="wpa-pv"><h5 style="color:' + col + '">' + (g || "Без типа") + '</h5><div class="pvl">' + (L.map(e => '<a data-a="wprc" data-k="' + esc(e[0]) + '" class="' + (RC.cats.indexOf(e[0]) >= 0 ? "on" : "") + '"><span>' + esc(e[0]) + "</span><b>" + fh(e[1]) + "</b></a>").join("") || '<div class="wpa-n">—</div>') + '</div><div class="tot"><span>Итого</span><b>' + fh(t) + "</b></div></div>" }; };
    const o = side("Обязательные", "#2a78d6"), r = side("Резервные", "#eb6834"), n = side("", "#8b919b");
    return '<div class="wpa-card"><h4>Сводка по фильтру <small>клик по категории — добавить в фильтр · всего ' + fh(o.t + r.t + n.t) + "</small></h4><div class=\"wpa-pvs\">" + o.h + r.h + (n.t ? n.h : "") + "</div></div>";
  }
  function rcEdHTML() {
    const e = RC.ed; if (!e) return ""; const cats = new Set(); Object.values(catDict()).forEach(l => l.forEach(x => cats.add(x)));
    return '<div class="wpa-card wpa-ed2"><h4>' + (e.sg || e.ad ? "Правка записи" : "Новая запись") + '</h4><div class="wpa-fl"><label>Дата<input type="date" id="wpr-d" value="' + esc(e.day) + '"></label><label>Начало<input id="wpr-s" size="5" value="' + hh(e.s) + '"></label><label>Конец<input id="wpr-e" size="5" value="' + hh(e.e) + '"></label>'
      + '<label>Категория<input id="wpr-c" list="wpr-cl" value="' + esc(e.cat) + '"></label><datalist id="wpr-cl">' + [...cats].map(c => '<option value="' + esc(c) + '">').join("") + '</datalist><label>Тип<select id="wpr-g"><option value="">по категории</option><option' + (e.grp === "Обязательные" ? " selected" : "") + '>Обязательные</option><option' + (e.grp === "Резервные" ? " selected" : "") + ">Резервные</option></select></label></div>"
      + '<label style="display:block;margin-top:6px">Описание<input id="wpr-t" style="width:100%;box-sizing:border-box;height:32px;margin-top:3px;padding:0 9px;border:1px solid var(--ln);border-radius:8px;background:var(--inp,var(--card));color:var(--tx);font:inherit" placeholder="Что делал" value="' + esc(e.t) + '"></label><div style="margin-top:8px;display:flex;gap:8px"><button class="wp-b on" data-a="wprsv">Сохранить</button><button class="wp-b" data-a="wprcn">Отмена</button>' + (e.sg || e.ad ? '<button class="wp-b" data-a="wprdl" style="margin-left:auto">🗑 Удалить</button>' : "") + "</div>" + (W.off ? "" : '<div class="wpa-n" style="margin-top:6px">Правки хранятся в приложении поверх Excel-файла, сам файл не меняется.</div>') + "</div>";
  }
  /* --- поиск по смыслу (тот же движок, что в Журнале: jrsem/, модель e5-small на устройстве; векторы — в IDB moidela-jrsem с ключами rc:…) --- */
  let RSEM = null, RSEML = false, RCX = null, RCP = null, rcTm0 = 0;
  const rcId = r => "rc:" + (r.ad ? "a" + r.ad : r.sg || r.day + "|" + r.s + "|" + r.d);
  const rcAllRows = first => anRows(first, todayISO()).filter(noLunch).filter(r => r.t || r.cat);
  function rcFirstDay() { const ks = new Set(Object.keys(W.hist || {})); if (W.xl && W.xl.mtime) Object.keys(W.xl.by).forEach(k => ks.add(k)); (W.ed.a || []).forEach(x => ks.add(x.day)); Object.values(S.time_log).forEach(l => { if (l.start_at) ks.add(dayOf(l.start_at)); }); return [...ks].sort()[0] || addDays(todayISO(), -365); }
  function rcAllDocs() {
    const ks = new Set(Object.keys(W.hist || {})); if (W.xl && W.xl.mtime) Object.keys(W.xl.by).forEach(k => ks.add(k)); (W.ed.a || []).forEach(x => ks.add(x.day)); Object.values(S.time_log).forEach(l => { if (l.start_at) ks.add(dayOf(l.start_at)); });
    const first = [...ks].sort()[0] || addDays(todayISO(), -365); return rcAllRows(first).map(r => ({ l: { id: rcId(r), title: r.t || r.cat, note: r.t ? r.cat : "", r }, d: {} }));
  }
  function rcLex(q, docs) { const tk = wnrm(q).split(/\s+/).filter(t => t.length >= 3).map(t => t.slice(0, Math.max(3, t.length - 2))), o = new Set(); docs.forEach(d => { const tx = wnrm(d.l.title + " " + d.l.note); if (tk.some(t => tx.indexOf(t) >= 0)) o.add(d.l.id); }); return o; }
  function rcNow() { const el = document.getElementById("wpr-out"); if (el && RCX && viewOn() && W.an && AN.tab === "ov") { clearTimeout(rcTm0); el.innerHTML = rcOut(RCX); return true; } render(); return false; }   // мгновенная перерисовка только блока результатов (без мерцания остальной страницы)
  function rcRefresh() { clearTimeout(rcTm0); rcTm0 = setTimeout(() => { const el = document.getElementById("wpr-out"); if (el && RCX && viewOn() && W.an && AN.tab === "ov") el.innerHTML = rcOut(RCX); }, 180); }
  function rcSemLoad(cb) {
    if (RSEM) return cb && cb(); if (RSEML) return; RSEML = true;
    const ok = () => { try { RSEM = window.JRSEM_INIT({ esc, norm: wnrm, allDocs: rcAllDocs, wordSet: rcLex, isMobile: narrow, refreshOut: rcRefresh, refreshStatus: rcRefresh }); } catch (e) { console.error(e); toast("Не удалось запустить смысловой поиск"); } RSEML = false; cb && cb(); };
    if (window.JRSEM_INIT) return ok(); const sc = document.createElement("script"); sc.src = "jrsem/jrsem.js?v=1"; sc.onload = ok; sc.onerror = () => { RSEML = false; toast("Нет связи: смысловой поиск не загрузился"); }; document.head.appendChild(sc);
  }
  const rcSemOn = () => RC.sem && RC.q.trim();

  const rcSelRows = () => RCR.filter(r => RC.sel[rcId(r)]);
  function rcCatList() { const o = []; Object.values(catDict()).forEach(l => l.forEach(x => { if (o.indexOf(x) < 0) o.push(x); })); return o; }
  function rcCatMatch(v) { v = String(v || "").trim(); if (!v) return ""; const l = v.toLowerCase(), all = rcCatList(), ex = all.find(x => x.toLowerCase() === l); if (ex) return ex; return all.find(x => x.toLowerCase().indexOf(l) === 0) || all.find(x => x.toLowerCase().split(/\s+/).some(w => w.indexOf(l) === 0)) || all.find(x => x.toLowerCase().indexOf(l) >= 0) || ""; }
  function rcBreak(F, cat) {   // дела внутри категории; «кпэ проверка» и «кпэ проверка делаю X» — одно дело (группа по начальным словам), варианты раскрываются
    const m = {}; F.forEach(r => { if ((r.cat || "Без категории") !== cat) return; const w = wnrm(r.t || "") || "—"; const e = m[w] || (m[w] = { t: r.t || "(без описания)", w, tk: w.split(" "), d: 0, n: 0 }); e.d += r.d; e.n++; });
    const V = Object.values(m).sort((a, b) => a.tk.length - b.tk.length || b.d - a.d), G = [];
    V.forEach(v => { const g = G.find(x => x.tk.length <= v.tk.length && x.tk.every((t, i) => t === v.tk[i])); if (g) { g.v.push(v); g.d += v.d; g.n += v.n; } else G.push({ t: v.t, w: v.w, tk: v.tk, d: v.d, n: v.n, v: [v] }); });
    G.sort((a, b) => b.d - a.d); const tot = G.reduce((q, e) => q + e.d, 0); if (!G.length) return "";
    const one = (e, cl, op) => '<a' + cl + ' data-a="wprq" data-k="' + esc(e.t) + '" title="Найти такие записи"><span>' + esc(e.t) + "</span><b>" + fh(e.d) + " · " + e.n + "×</b></a>";
    return '<div class="wpa-bd">' + G.slice(0, 25).map(g => { const kk = cat + "|" + g.w, open = !!(RC.bx && RC.bx[kk]), multi = g.v.length > 1;
      return '<div class="bg">' + (multi ? '<i class="bx" data-a="wprbx" data-k="' + esc(kk) + '" title="Варианты формулировок">' + (open ? "▾" : "▸") + "</i>" : '<i class="bx"></i>') + one(g, "", 0) + "</div>"
        + (multi && open ? g.v.slice().sort((a, b) => b.d - a.d).map(v => '<div class="bs">' + one(v, "", 0) + "</div>").join("") : ""); }).join("") + (G.length > 25 ? "<em>и ещё " + (G.length - 25) + " дел</em>" : "") + '<div class="tt">Всего по категории: ' + fh(tot) + "</div></div>";
  }
  function rcSelBar() {
    const R = rcSelRows(); if (!R.length && !RC.undo) return ""; const t = R.reduce((q, r) => q + r.d, 0), cnt = {};
    RCR.forEach(r => { if (r.cat) cnt[r.cat] = (cnt[r.cat] || 0) + 1; }); const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 6);
    return '<div class="wpa-sb">' + (R.length ? "<b>Выбрано " + R.length + "</b><strong>" + fh(t) + "</strong>" : "") + '<datalist id="wpr-cl">' + rcCatList().map(x => '<option value="' + esc(x) + '">').join("") + "</datalist>"
      + (R.length ? '<input id="wpr-sc" list="wpr-cl" autocomplete="off" placeholder="Категория: набери начало…"><button class="wp-b on" data-a="wprcat">Применить</button>' + top.map(c => '<button class="wp-b" data-a="wprcpick" data-k="' + esc(c) + '"><i style="background:' + cc(c) + '"></i>' + esc(c) + "</button>").join("") + '<button class="wp-b" data-a="wprsc">Снять выбор</button>' : "")
      + (RC.undo ? '<button class="wp-b" data-a="wprud">↶ Отменить смену (' + RC.undo.length + ")</button>" : "") + "</div>";
  }
  function rcSelPaint() {
    document.querySelectorAll("#wpr-out .wpa-rt tr[data-k]").forEach(tr => { const r = RCR[+tr.dataset.k]; tr.classList.toggle("sel", !!(r && RC.sel[rcId(r)])); });
    const th = document.querySelector("#wpr-out .wpa-rt th.sc"); if (th) th.classList.toggle("on", RCR.length > 0 && rcSelRows().length === RCR.length);
  }
  function rcSelBarPaint() { const el = document.getElementById("wpr-sb"); if (!el) return; const f = document.activeElement && document.activeElement.id === "wpr-sc" ? document.activeElement.value : null; el.innerHTML = rcSelBar(); if (f != null) { const i = document.getElementById("wpr-sc"); if (i) i.value = f; } }
  /* --- правка прямо в строке: категория и время; «такие же записи» --- */
  const rcNorm = t => String(t || "").toLowerCase().replace(/[^a-zа-яё0-9]+/g, " ").trim();
  function rcSetTime(r, s, e) {
    if (s == null || e == null || e <= s) { toast("Время вида 9:30-10:15, конец позже начала"); return false; }
    if (W.off) { if (!r.lid || !S.time_log[r.lid]) return false; updLog(r.lid, { start_at: isoAt(r.day, s), end_at: isoAt(r.day, e) }); }
    else if (r.ad) { const x = W.ed.a.find(q => q.id === r.ad); if (x) { x.s = s; x.e = e; } rcSave(); }
    else { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); W.ed.m[r.sg] = 1; W.ed.a.push({ id, day: r.day, s, e, cat: r.cat, grp: r.grp || catGroup(r.cat) || "", t: r.t || r.cat }); rcSave(); }
    toast("Время обновлено"); return true;
  }
  function rcIn(td, i, f) {
    const r = RCR[i]; if (!r || td.querySelector("input")) return;
    if (f === "c" && !document.getElementById("wpr-dl")) { const dl = document.createElement("datalist"); dl.id = "wpr-dl"; dl.innerHTML = rcCatList().map(x => '<option value="' + esc(x) + '">').join(""); document.body.appendChild(dl); }
    const cur = f === "c" ? (r.cat || "Без категории") : hh(r.s) + "-" + hh(r.s + r.d);
    td.innerHTML = '<input class="rc-in" data-i="' + i + '" data-f="' + f + '"' + (f === "c" ? ' list="wpr-dl" placeholder="' + esc(cur) + '"' : ' value="' + cur + '"') + ' autocomplete="off">';
    const inp = td.querySelector("input"); inp.focus(); if (f !== "c") inp.select();
  }
  function rcInCommit(inp) {
    const r = RCR[+inp.dataset.i]; if (!r) return; const v = inp.value.trim();
    if (inp.dataset.f === "t") { const p = v.split(/\s*[-–—]\s*|\s+/); if (rcSetTime(r, rcTm(p[0]), rcTm(p[1]))) render(); return; }
    if (!v) { render(); return; }
    const old = r.cat || "", key = rcNorm(r.t); RC.sel = {}; RC.sel[rcId(r)] = 1; const res = rcSetCat(v); if (!res) return;
    RC.sim = null; if (key.length >= 3) { const rows = rcAllRows(rcFirstDay()).filter(q => rcNorm(q.t) === key && (q.cat || "") === old && rcId(q) !== rcId(r)); if (rows.length) { RC.sim = { key, text: r.t, old, cat: res.cat, rows, sel: {}, open: false }; rows.forEach(q => { RC.sim.sel[rcId(q)] = 1; }); render(); } }
  }
  function rcSimHTML() {
    const S0 = RC.sim; if (!S0) return ""; const on = S0.rows.filter(q => S0.sel[rcId(q)]), tot = on.reduce((q, r) => q + r.d, 0);
    return '<div class="wpa-card rc-sim"><div><b>Ещё ' + S0.rows.length + " " + pw(S0.rows.length, "запись", "записи", "записей") + "</b> с таким же названием «" + esc(String(S0.text || "").slice(0, 60)) + "» и категорией «" + esc(S0.old || "Без категории") + "» — поменять на «<b>" + esc(S0.cat) + "</b>»?</div>"
      + '<div class="rc-sa"><button class="wp-b on" data-a="wpsimgo">Поменять ' + on.length + " (" + fh(tot) + ')</button><button class="wp-b" data-a="wpsimo">' + (S0.open ? "Скрыть список" : "Показать список") + '</button><button class="wp-b" data-a="wpsimx">Не надо</button></div>'
      + (S0.open ? '<div class="rc-sl">' + S0.rows.map(q => { const d = parseISO(q.day); return '<label><input type="checkbox" data-a="wpsimt" data-k="' + esc(rcId(q)) + '"' + (S0.sel[rcId(q)] ? " checked" : "") + "> " + pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + " " + hh(q.s) + "–" + hh(q.s + q.d) + " · " + fdur(q.d) + "</label>"; }).join("") + "</div>" : "") + "</div>";
  }
  function rcSetCat(cat) { const r = rcSetCatRows(rcSelRows(), cat); if (r) render(); return r; }
  function rcSetCatRows(R, cat, merge) {
    if (!R.length) return; cat = rcCatMatch(cat); if (!cat) { toast("Не нашёл такую категорию в справочнике"); return; }
    const grp = catGroup(cat) || "", U = []; let n = 0;
    R.forEach(r => {
      if ((r.cat || "") === cat) return;
      if (W.off) { if (r.lid && S.time_log[r.lid]) { U.push({ lid: r.lid, c: S.time_log[r.lid].wcat || null }); updLog(r.lid, { wcat: cat }); n++; } }
      else if (r.ad) { const e = W.ed.a.find(x => x.id === r.ad); if (e) { U.push({ ad: r.ad, c: e.cat, g: e.grp }); e.cat = cat; e.grp = grp; n++; } }
      else { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); W.ed.m[r.sg] = 1; W.ed.a.push({ id, day: r.day, s: r.s, e: r.s + r.d, cat, grp, t: r.t || cat }); U.push({ add: id, sg: r.sg }); n++; }
    });
    if (!n) { toast("У выбранных уже такая категория"); return; }
    if (!W.off) rcSave(); RC.undo = merge ? (RC.undo || []).concat(U) : U; RC.sel = {}; toast("Категория «" + cat + "»: " + n + " зап."); return { cat, n };
  }
  function keepPos(k, fn) {   // после перерисовки держим кликнутую категорию на том же месте экрана (иначе всё «уезжает» вслед за меняющейся высотой)
    const L = document.getElementById("list"), find = () => k == null ? document.querySelector(".wpa-cr") : [].find.call(document.querySelectorAll(".wpa-cr"), x => x.dataset.k === k);
    const el = find(), y0 = el ? el.getBoundingClientRect().top : null; fn();
    const L2 = document.getElementById("list"), e2 = find(); if (!L2 || !e2 || y0 == null) return;
    const d = e2.getBoundingClientRect().top - y0; if (Math.abs(d) < 1) return;
    const want = L2.scrollTop + d, max = L2.scrollHeight - L2.clientHeight, w = L2.querySelector(".wpa");
    if (want > max && w) w.style.paddingBottom = (want - max + 60) + "px";
    L2.scrollTop = want;
  }
  function rcOut(rows) {
    const C = RCP || { a: todayISO(), b: todayISO(), prev: [] }, P = rcDates(RC.q); let a = C.a, b = C.b, prev = C.prev || [], L = [], F, note = "", pn = "";
    if (P.from) { rows = rcAllRows(rcFirstDay()); a = P.from; b = P.to > todayISO() ? todayISO() : P.to; prev = []; pn = '<div class="wpa-n" style="margin:0 0 8px">📅 Период из запроса: <b>' + esc(P.label) + "</b> · ищу по всей истории</div>"; }
    const cs = RC.cats.slice(); RC.cats = [];
    try {
    if (rcSemOn() && P.q.trim() && RSEM) {
      const base = rcFilter(rows, true), docs = base.map(r => ({ l: { id: rcId(r), title: r.t || r.cat, note: r.t ? r.cat : "", r }, d: {} })), res = RSEM.search(P.q.trim(), docs);
      L = res.items.map(x => x.l.r);
      note = RSEM.ready() ? (res.pending ? '<div class="jrs-sem">Считаю смысл запроса…</div>' : "") + RSEM.statusHTML({ mode: "s" }).replace('data-a="jrsemgo"', 'data-a="wprsemgo"').replace('class="btn"', 'class="wp-b on"').replace(/<div class="jrs-sem ok">.*?<\/div>/, "") + (res.unindexed ? '<div class="wpa-n" style="margin:0 0 8px">Ещё не в индексе: ' + res.unindexed + " записей из " + base.length + " — они появятся в поиске по мере индексации.</div>" : "") : RSEM.statusHTML({ mode: "s" }).replace('data-a="jrsemgo"', 'data-a="wprsemgo"').replace('class="btn"', 'class="wp-b on"');
    } else {
      L = rcFilter(rows);
      if (RC.sem) note = RSEM ? "" : '<div class="jrs-sem">Загружаю модуль смыслового поиска…</div>';
    }
    } finally { RC.cats = cs; }
    F = L.filter(r => !cs.length || cs.indexOf(r.cat || "Без категории") >= 0); RCR = rcSemOn() && RSEM ? F : rcSort(F);
    note = rcSimHTML() + note;
    const fl = rcAny(), tot = F.reduce((q, r) => q + r.d, 0), all = rows.reduce((q, r) => q + r.d, 0), dayN = new Set(F.map(r => r.day)).size, last = b < todayISO() ? b : todayISO();
    const kp = (t, v, sub, bar, col) => '<div class="wpa-k"><small>' + t + "</small><b>" + v + "</b>" + (sub ? "<em>" + sub + "</em>" : "") + (bar != null ? '<div class="wpa-prog"><i style="width:' + Math.min(100, bar) + "%;background:" + (col || "var(--ac,#2a78d6)") + '"></i></div>' : "") + "</div>";
    const dl = (x, y) => y ? (x >= y ? "+" : "−") + fh(Math.abs(x - y)) : "", pr = x => tot ? Math.round(x / tot * 100) : 0;
    let h = pn + note;
    if (!fl && !P.from) h += anIns(a, b, rows, prev);
    if (!fl) {
      let wd = 0, d = a, gd = 0; while (d <= last && gd++ < 1500) { if (!dayOff(d)) wd++; d = addDays(d, 1); }
      const offT = F.reduce((q, r) => q + (r.off || 0), 0), offW = F.reduce((q, r) => q + ([0, 6].indexOf(parseISO(r.day).getDay()) >= 0 ? r.off || 0 : 0), 0), xT = F.reduce((q, r) => q + (r.x ? r.d : 0), 0);
      const AB = absMin(a, b), norm = wd * 480, g = anSum(F, r => r.grp || "").reduce((o, e) => (o[e.k] = e.d, o), {}), ptot = prev.reduce((q, r) => q + r.d, 0);
      const pill = ptot ? '<span class="wpa-pill ' + (tot >= ptot ? "up" : "dn") + '">' + (tot >= ptot ? "▲ " : "▼ ") + dl(tot, ptot) + " (" + (tot >= ptot ? "+" : "−") + Math.abs(Math.round((tot - ptot) / ptot * 100)) + "%) " + (ANP.part && ANP.pa ? "· к тем же дням прошлого периода" : "к прошлому периоду") + "</span>" : "";
      h += '<div class="wpa-ks">' + kp("Всего часов", fh(tot).replace(" ч", " <u>ч</u>"), pill) + kp("К норме", norm ? Math.round(tot / norm * 100) + "<u>%</u>" : "—", norm ? fh(tot) + " из " + fh(norm) + " · " + wd + " раб. дн." + (AB.m ? " · отсутствие " + fh(AB.m) : "") : "нет рабочих дней", norm ? tot / norm * 100 : null)
        + kp("В среднем в день", dayN ? fh(tot / dayN).replace(" ч", " <u>ч</u>") : "—", dayN + " дн. с записями") + kp("Обязательные", pr(g["Обязательные"] || 0) + "<u>%</u>", fh(g["Обязательные"] || 0) + " · резервные " + fh(g["Резервные"] || 0), pr(g["Обязательные"] || 0), "#2a78d6")
        + (offT >= 5 ? '<div class="wpa-k wpa-kof" title="Работа, сделанная в выходные и вне рабочего дня (до ' + hh(WS()) + " и после " + hh(WE()) + ' по будням) — то есть в твоё личное время"><small>Из них в личное время</small><b>' + fh(offT).replace(" ч", " <u>ч</u>") + "</b><em>" + [offW >= 5 ? "выходные " + fh(offW) : "", offT - offW >= 5 ? "вечера/утро " + fh(offT - offW) : ""].filter(Boolean).join(" · ") + '</em><div class="wpa-prog"><i class="of" style="width:' + Math.min(100, pr(offT)) + '%"></i></div></div>' : "")
        + (xT >= 1 ? '<div class="wpa-k" title="Записи, отмеченные «зря» в «Засечке» или в разборе недели"><small>Потеряно (отмечено «зря»)</small><b style="color:#d64545">' + fh(xT).replace(" ч", " <u>ч</u>") + "</b><em>" + pr(xT) + "% рабочего времени</em></div>" : "") + "</div>";
    } else h += '<div class="wpa-ks">' + kp("Найдено", fh(tot).replace(" ч", " <u>ч</u>"), F.length + " записей") + kp("Доля от всего времени", all ? Math.round(tot / all * 100) + "<u>%</u>" : "—", "из " + fh(all) + " за период", all ? tot / all * 100 : null) + kp("Дней с такими записями", String(dayN), dayN ? "в такой день в среднем " + fh(tot / dayN) : "") + kp("Средняя запись", F.length ? Math.round(tot / F.length) + " <u>мин</u>" : "—", "") + "</div>";
    const lc = anSum(L, r => r.cat || "Без категории"), lt = L.reduce((q, r) => q + r.d, 0), pc = {}, oc = {}, xc = {}; L.forEach(r => { const k = r.cat || "Без категории"; oc[k] = (oc[k] || 0) + (r.off || 0); if (r.x) xc[k] = (xc[k] || 0) + r.d; }); anSum(prev, r => r.cat || "Без категории").forEach(e => pc[e.k] = e.d);
    const ser = anSum(F, r => r.cat || "Без категории").filter(e => ANC[e.k]).map(e => e.k), bk = anBk(a, b, F, ser);
    h += '<div class="wpa-2"><div class="wpa-card' + (cs.length ? " bd" : "") + '"><h4>Категории <small>' + (cs.length ? '<a data-a="wprcx" style="cursor:pointer;text-decoration:underline">показать все</a>' : "клик — оставить только её") + '</small></h4><div class="wpa-cl">' + lc.map(e => { const on = cs.indexOf(e.k) >= 0; return '<div class="wpa-cr' + (on ? " on" : cs.length ? " off" : "") + '" data-a="wprc" data-k="' + esc(e.k) + '"><div class="t"><span>' + esc(e.k) + "</span><b>" + fh(e.d) + " · " + (lt ? Math.round(e.d / lt * 100) : 0) + '%</b></div><div class="wpa-bar"><i style="width:' + Math.round(e.d / (lc[0].d || 1) * 100) + "%;background:" + cc(e.k) + '">' + ((oc[e.k] || 0) >= 5 ? '<s class="of" style="width:' + Math.round(oc[e.k] / e.d * 100) + '%" title="В личное время: ' + fh(oc[e.k]) + '"></s>' : "") + '</i></div><div class="s">' + e.n + " зап." + ((oc[e.k] || 0) >= 5 ? ' · <span class="ofs">из них в личное время ' + fh(oc[e.k]) + "</span>" : "") + ((xc[e.k] || 0) >= 1 ? ' · <span class="wxs">зря ' + fh(xc[e.k]) + "</span>" : "") + (prev.length ? (pc[e.k] != null ? " · " + dl(e.d, pc[e.k]) + " к прошлому" : " · новое") : "") + "</div></div>" + (on ? rcBreak(F, e.k) : ""); }).join("") + (lc.length ? "" : '<div class="wpa-n">Нет записей</div>') + "</div></div>"
      + '<div class="wpa-card"><h4>' + (bk.by === "d" ? "По дням" : bk.by === "w" ? "По неделям" : "По месяцам") + '</h4><div class="wpa-leg">' + ser.map(k => '<span class="wpa-lg"><i style="background:' + cc(k) + '"></i>' + esc(k) + "</span>").join("") + (bk.list.some(x => x.v["Остальные"]) ? '<span class="wpa-lg"><i style="background:' + GREY + '"></i>Остальные</span>' : "") + "</div>" + anStack(bk, ser) + "</div></div>";
    const gr = !(rcSemOn() && RSEM) && RC.so === "d", dt = {}; if (gr) RCR.forEach(r => { const x = dt[r.day] || (dt[r.day] = { d: 0, n: 0 }); x.d += r.d; x.n++; });
    const sh = (k, t) => '<th><a data-a="wprs" data-k="' + k + '" style="cursor:pointer">' + t + (RC.so === k && !rcSemOn() ? (RC.dr > 0 ? " ▲" : " ▼") : "") + "</a></th>";
    let pd = "", tb = "";
    RCR.slice(0, RC.lim).forEach((r, i) => { const d = parseISO(r.day);
      if (gr && r.day !== pd) tb += '<tr class="dh"><td colspan="8"><b>' + WDN[d.getDay()] + ", " + pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "." + d.getFullYear() + "</b>" + ([0, 6].indexOf(d.getDay()) >= 0 ? ' <em class="wpa-off">выходной — личное время</em>' : "") + "<span>" + fh(dt[r.day].d) + " · " + dt[r.day].n + " зап.</span><a class=\"wpr-dn\" data-a=\"wprnw\" data-d=\"" + r.day + "\" title=\"Внести дело за этот день\">+ добавить</a></td></tr>";
      pd = r.day;
      const rid = rcId(r); tb += '<tr data-a="wpre" data-k="' + i + '"' + (RC.sel[rid] ? ' class="sel"' : "") + '><td class="sc" data-a="wprsx" data-i="' + i + '"><i></i></td>' + (gr ? "" : '<td class="dt"><b>' + pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "</b><small>" + WDN[d.getDay()] + " · " + d.getFullYear() + "</small></td>") + '<td class="tq" data-a="wprct" data-k="' + i + '" title="Изменить время"><span class="tm">' + hh(r.s) + "<em>–</em>" + hh(r.s + r.d) + "</span>" + (r.off >= 5 ? '<em class="wpa-off" title="В личное время: ' + fh(r.off) + '">' + ([0, 6].indexOf(d.getDay()) >= 0 ? "вых" : r.s < WS() ? "утро" : "веч") + "</em>" : "") + '</td><td><span class="hr">' + fdur(r.d) + '</span></td><td class="cq" data-a="wprcc" data-k="' + i + '" title="Сменить категорию (Enter — применить)"><i style="background:' + cc(r.cat || "Без категории") + '"></i>' + esc(r.cat || "Без категории") + '</td><td><span class="wpa-gp" style="background:' + (GC[r.grp] || GC[""]) + '">' + esc(r.grp || "без типа") + '</span></td><td class="ds">' + (r.x ? '<b class="wxm" title="Отмечено «зря»">●</b> ' : "") + esc(r.t) + "</td><td>" + (r.ad ? "✎" : "") + "</td></tr>"; });
    h += '<div class="wpa-card" style="overflow:auto"><h4>Записи <small>' + F.length + " · " + fh(tot) + "</small></h4>" + '<table class="wpa-t wpa-rt"><tr><th class="sc" data-a="wprsa" title="Выбрать все / снять"><i></i></th>' + (gr ? sh("d", "Время") : sh("d", "Дата") + "<th>Время</th>") + sh("h", "Часы") + sh("c", "Категория") + sh("g", "Тип") + sh("t", "Описание") + "<th></th></tr>" + tb + "</table>"
      + (RCR.length > RC.lim ? '<div style="text-align:center;margin-top:8px"><button class="wp-b" data-a="wprmore">Показать ещё (' + (RCR.length - RC.lim) + ")</button></div>" : RCR.length ? "" : '<div class="wpa-n" style="padding:14px">Ничего не найдено</div>') + "</div>" + '<div id="wpr-sb">' + rcSelBar() + "</div>";
    return h;
  }
  function rcXRows() {   // настоящие числа Excel (дата, время, длительность), а не текст — чтобы выделение давало сумму времени
    const ser = d => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000) + 25569;
    return RCR.slice().sort((x, y) => x.day < y.day ? -1 : x.day > y.day ? 1 : x.s - y.s).map(r => [{ t: "n", v: ser(r.day), z: "dd.mm.yyyy" }, { t: "n", v: r.s / 1440, z: "h:mm" }, { t: "n", v: (r.s + r.d) / 1440, z: "h:mm" }, { t: "n", v: r.d / 1440, z: "[h]:mm" }, r.grp ? r.grp + " задачи" : "", r.cat, String(r.t || "").replace(/[\t\r\n]+/g, " ")]);
  }
  function rcTsv() { return RCR.slice().sort((x, y) => x.day < y.day ? -1 : x.day > y.day ? 1 : x.s - y.s).map(r => { const d = parseISO(r.day); return [pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "." + d.getFullYear(), hh(r.s), hh(r.s + r.d), fdur(r.d), r.grp ? r.grp + " задачи" : "", r.cat, r.t.replace(/[\t\r\n]+/g, " ")]; }); }
  const rcRead = () => { const g = id => document.getElementById(id), e = RC.ed; if (!e || !g("wpr-d")) return null; return Object.assign(e, { day: g("wpr-d").value, s: rcTm(g("wpr-s").value), e: rcTm(g("wpr-e").value), cat: g("wpr-c").value.trim(), grp: g("wpr-g").value, t: g("wpr-t").value.trim() }); };
  function anSrc(a, b, rows) {
    const all = {}; [W.hist, W.xl && W.xl.mtime ? W.xl.by : null].forEach(m => m && Object.keys(m).forEach(d => all[d] = 1)); if (W.off) Object.values(S.time_log).forEach(l => { if (l.start_at && l.wcat) all[dayOf(l.start_at)] = 1; }); const ds = Object.keys(all).sort(), inf = W.xl && W.xl.info;
    let t = W.off ? "База «Мои дела»: дней с записями " + ds.length + (ds.length ? " (" + ds[0] + " … " + ds[ds.length - 1] + ")" : "") : inf ? "Excel «" + esc(W.xl.name || "") + "»: " + xInfoTxt(inf) : ds.length ? "В памяти дней с данными из Excel: " + ds.length + " (" + ds[0] + " … " + ds[ds.length - 1] + ")" : "";
    if (!rows.length && ds.length) t += (t ? ". " : "") + "<b>За выбранный период записей нет</b>, данные есть с " + ds[0] + " по " + ds[ds.length - 1] + ' — <a data-a="wpap" data-k="all" style="cursor:pointer;text-decoration:underline">показать всё время</a>';
    else if (!rows.length && !ds.length && W.xl) t += (t ? ". " : "") + "<b>Из файла не прочитано ни одной записи</b>. Проверь, что открыт именно отчёт со всеми записями (лист «Руководитель»)";
    if (W.off && rows.length) return "";   // всё в порядке — служебную строку не показываем (источник — в ⓘ у вкладок)
    return t ? '<div class="wpa-src">' + t + "</div>" : "";
  }
  const AN6CSS = ".wpa-bar i{position:relative;overflow:hidden}.wpa-bar s.of,.wpa-prog i.of{position:absolute;right:0;top:0;bottom:0;background:repeating-linear-gradient(135deg,rgba(255,255,255,.75) 0 3px,transparent 3px 6px)}.wpa-prog i.of{position:static;display:block;height:100%;background:repeating-linear-gradient(135deg,#8a63d2 0 4px,#b9a2e8 4px 8px)}.wpa-kof b{color:#7a52c7}.ofs{color:#7a52c7}.wxs{color:#d64545}.wpa-off{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;background:#efe8fb;color:#6a44b8;font-style:normal;font-size:11px;font-weight:600;vertical-align:1px}.dk .wpa-off{background:#3a2d58;color:#cdb8ff}.wxm{color:#d64545}.pf-tb td.pq{color:var(--acc);text-decoration:underline dotted;text-underline-offset:3px;cursor:pointer;font-weight:600}.pf-tb td.pq:hover{background:color-mix(in srgb,var(--acc) 10%,transparent)}"
    + ".wp-plm{position:fixed;inset:0;z-index:9000;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px;animation:wpf .15s}@keyframes wpf{from{opacity:0}}.wp-plw{background:var(--card,#fff);color:var(--tx);border-radius:16px;max-width:980px;width:100%;max-height:86vh;overflow:auto;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.3);font:14px/1.4 system-ui,sans-serif}.wp-plh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.wp-plh b{font-size:16px;display:flex;align-items:center;gap:8px}.wp-plh b i{width:10px;height:10px;border-radius:5px}.wp-pls{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px}.plb{display:inline-block;padding:2px 8px;border-radius:7px;font-size:12px;font-weight:600;background:#eef2f7;color:#334}.plb.rev,.plb.ot{background:#e3efff;color:#1d5bb8}.plb.b24{background:#e6f6ee;color:#14794a}.plb.cp{background:#fff3df;color:#9a5b00}.plb.man{background:#fde8e8;color:#b42525}.wp-plw table{width:100%;border-collapse:collapse}.wp-plw td{padding:7px 6px;border-top:1px solid var(--ln);vertical-align:top}.wp-plw td.tt small{display:block;color:var(--sub);font-size:12px}.wp-plw .wp-b{display:inline-flex;align-items:center;border:1px solid #cfd6e0!important;border-radius:8px!important;padding:0 10px!important;background:var(--card,#fff)!important;color:var(--tx);font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}.wp-plw .wp-b:hover{border-color:var(--acc);color:var(--acc)}.wp-plw td .wp-b{margin:0 4px 4px 0;height:28px}.wp-plw td [data-a=wpplu]{color:#b42525}"
    + ".rsx{margin:10px 0 4px;border:1px solid var(--ln);border-radius:10px;padding:0 10px}.rsx>summary{cursor:pointer;padding:9px 0;font-weight:600;list-style:none}.rsx>summary::-webkit-details-marker,.rsx-c>summary::-webkit-details-marker{display:none}.rsx>summary::before,.rsx-c>summary::before{content:'▸';display:inline-block;width:14px;color:var(--sub);transition:transform .15s}.rsx[open]>summary::before,.rsx-c[open]>summary::before{transform:rotate(90deg)}.rsx>summary b{color:#d64545}.rsx>summary small{display:block;font-weight:400;color:var(--sub);font-size:12px;margin-left:14px}.rsx-c{border-top:1px solid var(--ln)}.rsx-c>summary{cursor:pointer;display:flex;align-items:center;gap:8px;padding:8px 0;list-style:none}.rsx-c>summary i{width:9px;height:9px;border-radius:5px;flex:none}.rsx-c>summary span{flex:1}.rsx-c>summary em{font-style:normal;color:#d64545;font-size:12.5px}.rsx-g{display:flex;align-items:center;gap:10px;padding:5px 0 5px 22px}.rsx-g span{flex:1;min-width:0}.rsx-g small{display:block;color:var(--sub);font-size:11.5px}.rsx-g b{font-variant-numeric:tabular-nums;white-space:nowrap}.rsx-g.on span{color:#d64545;text-decoration:line-through;text-decoration-color:rgba(214,69,69,.5)}.rsx-g .wp-b{height:28px;min-height:28px;width:34px;padding:0;justify-content:center;opacity:.45}.rsx-g .wp-b:hover,.rsx-g .wp-b.on{opacity:1}.rsx-g .wp-b.on{background:#fde8e8!important;border-color:#d64545!important}";
  const AN5CSS = ".rsv-w{border-top:1px solid var(--line,#0001);padding:12px 0}.rsv-w:first-of-type{border-top:0}.rsv-h{display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:14px}.rsv-h em{font-style:normal;font-size:12.5px;padding:2px 9px;border-radius:99px}.rsv-h em.ok{background:#e1f5ee;color:#0f6e56}.rsv-h em.bad{background:#fdeaea;color:#b3261e}.rsv-b{display:flex;align-items:center;gap:10px;margin-top:6px}.rsv-b>div{flex:1;height:9px;border-radius:99px;background:rgba(127,127,127,.18);overflow:hidden}.rsv-b i{display:block;height:100%;border-radius:99px}.rsv-b small{min-width:120px;color:var(--sub);font-size:12px}.rsv-l{margin-top:10px}.rsv-r{display:grid;grid-template-columns:minmax(0,1fr) 64px 130px;gap:8px;align-items:center;padding:5px 0;font-size:13.5px}.rsv-n{display:flex;align-items:center;gap:7px;min-width:0}.rsv-n i{width:9px;height:9px;border-radius:3px;flex:none}.rsv-n small{color:var(--sub);font-size:11.5px;margin-left:4px}.rsv-bt{display:flex;gap:4px;justify-content:flex-end}.rsv-bt .wp-b{padding:2px 8px;min-width:34px;opacity:.55}.rsv-bt .wp-b.on{opacity:1;border-color:currentColor;background:rgba(127,127,127,.15)}.rsv-s{font-size:12.5px;color:var(--sub);margin-top:6px}.rsv-v{margin-top:6px;font-size:13px;padding:8px 10px;border-radius:8px;background:rgba(42,120,214,.08)}.rsv-f{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}.rsv-f label{font-size:12px;color:var(--sub);display:flex;flex-direction:column;gap:4px}.rsv-f textarea{font:inherit;font-size:13px;padding:6px 8px;border-radius:8px;border:1px solid var(--line,#0003);background:var(--card);color:inherit;resize:vertical}.rsv-rem{padding:8px 10px;border-radius:8px;background:rgba(201,133,0,.12);font-size:13px;margin:4px 0 6px}@media(max-width:760px){.rsv-f{grid-template-columns:1fr}.rsv-r{grid-template-columns:minmax(0,1fr) 56px}.rsv-bt{grid-column:1/-1;justify-content:flex-start}}";
  const AN7CSS = `.wpa input[type=date],.wpa .wpa-fb input[type=text],.wpa .wpa-fb input[type=number],.wpa .wpa-fb input:not([type]){border:1px solid var(--ln);border-radius:8px;background:var(--inp);color:var(--tx);height:30px;padding:0 8px;font:inherit;font-size:13px;box-sizing:border-box}
@media(max-width:759px){.wpa .wpa-hd,#list .wpa-fb{position:static}.wpa-hd .wpa-r1{gap:6px}.wpa-hd .wpa-tb{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;width:100%}.wpa-hd .wpa-tb .wp-b{flex:none;white-space:nowrap}.wpa-hd .wpa-tb::-webkit-scrollbar,.wpa-hd .wp-seg::-webkit-scrollbar{display:none}.wpa input[type=date]{font-size:16px;height:38px}}`;
  const AN4CSS = `.wpr-dn{float:right;margin-right:14px;color:var(--acc);font-weight:600;cursor:pointer}.wpr-dn:hover{text-decoration:underline}
.wpa-hd{margin:0 -14px 8px;padding:8px 14px 0;box-shadow:0 6px 8px -8px rgba(16,24,40,.25)}.wpa-r1,.wpa-r2{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.wpa-r1 .sp{flex:1}.wpa-back{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 10px 0 8px;border:none;border-radius:10px;background:var(--acc);color:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 2px 6px color-mix(in srgb,var(--acc) 40%,transparent);transition:filter .15s,transform .1s}.wpa-back:hover{filter:brightness(1.1)}.wpa-back:active{transform:translateY(1px)}.wpa-back svg{width:18px;height:18px}.wpa-back kbd{font:600 10.5px/1 inherit;padding:3px 5px;border-radius:5px;background:rgba(255,255,255,.22);letter-spacing:.03em}.wpa-nv{display:inline-flex;align-items:center;gap:2px;height:36px;padding:0 3px;border:1px solid var(--ln);border-radius:10px;background:var(--card)}.wpa-nv .lbl{font-weight:600;font-size:13.5px;min-width:0;padding:0 8px;white-space:nowrap;text-transform:uppercase;letter-spacing:.03em}.wpa-nb{width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:8px;background:transparent;color:var(--tx);cursor:pointer}.wpa-nb:hover{background:color-mix(in srgb,var(--acc) 12%,transparent)}.wpa-nb svg{width:16px;height:16px}.wpa-hd .wp-seg{padding:2px;border-radius:10px;gap:1px}.wpa-hd .wp-seg{max-width:100%;overflow-x:auto;scrollbar-width:none}.wpa-hd .wp-seg .wp-b{white-space:nowrap;flex:none;height:30px;min-height:30px;padding:0 10px;font-size:12.5px;border-radius:8px}.wpa-r2{margin-top:6px;border-bottom:1px solid var(--ln);gap:6px 10px}.wpa-tb{display:flex;gap:2px;flex-wrap:wrap}.wpa .wpa-tb .wp-b{border:none!important;border-radius:0!important;background:transparent!important;padding:9px 13px 8px;border-bottom:2px solid transparent!important;box-shadow:none;margin-bottom:-1px;color:var(--sub);font-weight:600;font-size:14px}.wpa .wpa-tb .wp-b:hover{color:var(--tx);background:color-mix(in srgb,var(--acc) 7%,transparent)!important}.wpa .wpa-tb .wp-b.on{background:transparent!important;color:var(--acc);border-bottom-color:var(--acc)!important}.wpa-r2 .wp-xn{cursor:help;font-size:15px;color:var(--sub)}.wpa-cmp{margin-left:auto;display:inline-flex;align-items:center;gap:6px;padding-bottom:4px;flex-wrap:wrap}.wpa-cmp small{font-size:12px;color:var(--sub)}.wpa-cmp .wp-seg .wp-b{height:26px;min-height:26px;font-size:12px;padding:0 8px;font-weight:500}@media(max-width:759px){.wpa-hd{margin:0 -10px 8px;padding:6px 10px 0}.wpa-back kbd{display:none}.wpa-nv .lbl{font-size:12.5px;padding:0 4px}}`;
  const AN2CSS = ".rc-in{width:100%;min-width:130px;padding:4px 6px;font:inherit;border:1px solid #2a78d6;border-radius:6px;background:var(--bg,#fff);color:inherit}.tq,.cq{cursor:text}.tq:hover .tm,.cq:hover{outline:1px dashed rgba(42,120,214,.5);outline-offset:2px;border-radius:4px}.rc-sim{border-left:4px solid #2a78d6}.rc-sa{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.rc-sl{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:2px 12px;margin-top:8px;max-height:200px;overflow:auto;font-size:13px}.pf-brs{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}.pf-bh{font-size:13px;margin-bottom:6px}.pf-bh small{display:block;color:var(--sub,#64748b);font-size:11.5px;font-weight:400}.pf-br{display:flex;justify-content:space-between;gap:8px;padding:5px 6px;border-radius:7px;cursor:pointer;font-size:13px}.pf-br:hover{background:rgba(120,130,150,.12)}.pf-bv{text-align:right;white-space:nowrap}.pf-bv span{display:block;font-size:11.5px;color:var(--sub,#64748b)}.pf-hw{margin-top:4px}.pf-hw summary{cursor:pointer;font-size:12.5px;color:#2a78d6}.pf-hx{font-size:12.5px;line-height:1.45;margin-top:4px;max-width:640px}.pf-ht{border-collapse:collapse;margin:6px 0;font-size:12.5px}.pf-ht th,.pf-ht td{padding:2px 12px 2px 0;text-align:left}.pf-ht td+td,.pf-ht th+th{text-align:right}.pf-ht i{opacity:.7}.pf-sts span[title],.pf-big span[title],.pf-dp[title],.pf-rb span[title]{cursor:help}.pf-rb{display:flex;flex-direction:column;gap:2px}.pf-rb>span{font-size:12.5px}.pf-hero{background:var(--solid,var(--card));border:1px solid var(--ln);border-radius:16px;padding:18px 22px;margin:0 0 14px;box-shadow:0 1px 2px rgba(16,24,40,.05),0 4px 14px rgba(16,24,40,.05)}.pf-big{display:flex;align-items:baseline;gap:14px}.pf-big b{font-size:54px;line-height:1;font-weight:700}.pf-big span{font-size:16px;color:var(--tx)}.pf-big small{display:block;font-size:12.5px;color:var(--sub)}.pf-prog{height:10px;border-radius:99px;background:var(--ln);margin:12px 0;overflow:hidden}.pf-prog i{display:block;height:100%;border-radius:99px}.pf-sts{display:flex;flex-wrap:wrap;gap:8px 28px}.pf-sts span{font-size:12.5px;color:var(--sub)}.pf-sts b{display:block;font-size:19px;color:var(--tx);font-weight:650}.pf-dp{margin-top:10px;font-size:13px;color:var(--sub)}.pf-gd{color:#199e70}.pf-bd{color:#d13438}.pf-wn{color:#c98500}.pf-in{border-left:4px solid var(--ln);padding:8px 12px;margin:8px 0;border-radius:0 10px 10px 0;background:color-mix(in srgb,var(--ln) 25%,transparent)}.pf-in.bad{border-color:#d13438}.pf-in.warn{border-color:#e0902b}.pf-in.ok{border-color:#199e70}.pf-in.info{border-color:#8b919b}.pf-ih{font-weight:650;font-size:14px}.pf-ix{font-size:13px;color:var(--tx);margin-top:2px}.pf-ia{font-size:13px;margin-top:4px;color:var(--ac,#1f6fd1);font-weight:550}.pf-cr,.pf-dr{display:grid;grid-template-columns:minmax(150px,230px) 1fr minmax(190px,260px);gap:10px;align-items:center;padding:7px 4px;border-bottom:1px solid var(--ln);cursor:default}.pf-cr{cursor:pointer}.pf-dr{grid-template-columns:70px 1fr minmax(190px,330px)}.pf-cn{display:flex;align-items:center;gap:7px;font-size:13.5px}.pf-cn i{width:10px;height:10px;border-radius:3px;flex:none}.pf-tg{font-size:11px;border-radius:99px;padding:1px 7px;background:#fde8c8;color:#8a5a00;white-space:nowrap}.pf-bb{display:flex;flex-direction:column;gap:3px}.pf-b1,.pf-b2{height:9px;border-radius:5px;background:color-mix(in srgb,var(--ln) 50%,transparent);overflow:hidden}.pf-b1 i{display:block;height:100%;background:repeating-linear-gradient(135deg,#aab2bd 0 4px,#c9ced6 4px 8px);border-radius:5px}.pf-b2 i{display:block;height:100%;border-radius:5px}.pf-cv{font-size:12.5px;display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}.pf-cv b{font-size:13.5px}.pf-dn{font-size:13px;font-weight:600}.pf-ab{font-size:11.5px;border-radius:99px;padding:1px 7px;background:#e6e8ec;color:#555}.pf-k1,.pf-k2{display:inline-block;width:14px;height:8px;border-radius:4px;margin:0 4px 0 10px;vertical-align:middle}.pf-k1{background:repeating-linear-gradient(135deg,#aab2bd 0 4px,#c9ced6 4px 8px)}.pf-k2{background:#2a78d6}.pf-sc{border:1px solid var(--ln);border-radius:12px;padding:10px 14px;margin:10px 0}.pf-sh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pf-sh i{width:11px;height:11px;border-radius:3px}.pf-sh span{font-size:12.5px;color:var(--sub)}.pf-st2{margin:8px 0}.pf-ax{display:grid;grid-template-columns:46px 1fr;font-size:11px;color:var(--sub)}.pf-ax div{position:relative;height:14px}.pf-ax em{position:absolute;transform:translateX(-50%);font-style:normal}.pf-sr{display:grid;grid-template-columns:46px 1fr;align-items:center;font-size:12px;margin:2px 0}.pf-tr{position:relative;height:16px;border-radius:4px;background-color:color-mix(in srgb,var(--ln) 30%,transparent);background-image:linear-gradient(90deg,var(--ln) 1px,transparent 1px)}.pf-tr i{position:absolute;top:2px;bottom:2px;border-radius:3px;opacity:.92}.pf-ac{font-size:13px;background:color-mix(in srgb,#199e70 10%,transparent);border-radius:10px;padding:8px 12px;margin-top:6px}.pf-rv{display:flex;flex-direction:column;gap:2px}.pf-rr{display:grid;grid-template-columns:44px minmax(180px,300px) 1fr;gap:12px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--ln)}.pf-rn{font-weight:700;font-size:15px;border-radius:99px;background:color-mix(in srgb,var(--ac,#2a78d6) 14%,transparent);text-align:center;padding:4px 0}.pf-rm{display:flex;flex-direction:column;font-size:13px}.pf-rm span{font-size:12px;color:var(--sub)}.pf-rb span{font-size:12px;color:var(--sub)}.pf-rb .wpa-bar{height:9px;margin-bottom:3px}.pf-rb .wpa-bar i{display:block;height:100%;border-radius:5px}.tr-h,.tr-r{display:grid;grid-template-columns:minmax(150px,220px) 1fr 110px 170px;gap:12px;align-items:center}.tr-h{font-size:11.5px;color:var(--sub);padding:0 2px}.tr-h em{font-style:normal}.tr-h span:nth-child(2){display:flex;justify-content:space-between}.tr-r{padding:6px 2px;border-bottom:1px solid var(--ln);cursor:pointer}.tr-r .r,.tr-h .r{text-align:right;font-size:12.5px}.tr-r .r b{font-size:14px}.tr-up{color:#c98500}.tr-dn{color:#5b6b7e}.tr-r .r span{color:var(--sub)}@media(max-width:820px){.pf-cr,.pf-dr,.pf-rr{grid-template-columns:1fr}.pf-big b{font-size:42px}}";
  const AN3CSS = ".gl-ch{cursor:zoom-in;border-radius:8px}.gl-ch:hover{background:rgba(120,130,150,.09)}.gl-rec{margin-left:auto;font-size:12px;padding:2px 8px;height:auto}.wpa-rn{width:56px;padding:3px 6px;border:1px solid var(--ln);border-radius:6px;background:var(--card);color:var(--tx);font:inherit}.bg-ov{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}.bg-box{background:var(--card);color:var(--tx);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.35);width:min(1180px,92vw);max-height:88vh;overflow:auto;padding:16px 18px}.bg-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.bg-h i{width:12px;height:12px;border-radius:50%}.bg-h b{font-size:17px}.bg-h .sp{flex:1}.bg .bv{opacity:0}.bg:not(.bgh) .bv{opacity:1}.bg:hover .bv{opacity:1}.bg-gd{stroke:var(--sub);stroke-width:1;opacity:0}.bg:hover .bg-gd{opacity:.5}"+".gx-l{stroke:var(--ln);stroke-width:1}.gx-t{fill:var(--sub)}.gx-v{paint-order:stroke;stroke:var(--card);stroke-width:3px}.gl-c[data-a]{cursor:pointer}.gl-c[data-a]:hover{box-shadow:0 2px 10px rgba(0,0,0,.12)}.pf-tb{width:100%;border-collapse:collapse;font-size:13px}.pf-tb th{font-weight:500;color:var(--sub);text-align:right;padding:3px 6px;font-size:11.5px}.pf-tb th:first-child,.pf-tb td:first-child{text-align:left}.pf-tb td{padding:5px 6px;text-align:right;border-top:1px solid var(--ln);font-variant-numeric:tabular-nums}.pf-tb tr[data-a]{cursor:pointer}.pf-tb tr[data-a]:hover td{background:rgba(120,130,150,.12)}.pf-tb td .pf-cn{text-align:left}.pf-tb td.d{min-width:92px}.pf-tb td.d b{display:block}.pf-tb td.d s{display:block;height:4px;border-radius:2px;margin:3px 0 0 auto;text-decoration:none;opacity:.8}.pf-tb tr.tt td{font-weight:600;border-top:2px solid var(--ln)}"
    + ".rh-it{padding:8px 0;border-top:1px solid var(--ln);font-size:13px;line-height:1.55}.rh-it:first-of-type{border-top:0}.rh-h{font-weight:600;margin-bottom:3px}.rh-adv h4 small,.rh-lead h4 small{font-weight:400}"
    + ".gl-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr));gap:12px}.gl-c{margin:0}.gl-h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}.gl-in{font-size:12px;color:var(--sub);display:flex;align-items:center;gap:6px}.gl-in input{width:56px;text-align:center}.gl-s{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:8px;font-size:13px}.gl-s span{display:flex;flex-direction:column}.gl-s small{color:var(--sub);font-size:11px}.gl-s em{font-style:normal;font-size:11.5px}";
  function anHTML(vi) { PLX = planIndex(); try { return anHTML0(vi); } finally { PLX = null; } }
  function anHTML0(vi) {
    if (!document.getElementById("wpa2-css")) { const st = document.createElement("style"); st.id = "wpa2-css"; st.textContent = AN2CSS + AN3CSS + AN4CSS + AN5CSS + AN6CSS + AN7CSS; document.head.appendChild(st); }
    if (["ov", "pf", "tr", "fo", "rh", "gl"].indexOf(AN.tab) < 0) AN.tab = "ov"; const [a, b] = anRange(AN.p, AN.sh), td = todayISO(), be = b > td ? td : b, n = (parseISO(be) - parseISO(a)) / 864e5 + 1; let pa = addDays(a, -n), pb = addDays(a, -1); if (AN.p === "w" || AN.p === "m" || AN.p === "y") { const q = anRange(AN.p, AN.sh - 1); pa = q[0]; pb = addDays(pa, n - 1); if (pb > q[1]) pb = q[1]; } if (AN.cm === "y") { const yb = d => { const x = parseISO(d); x.setFullYear(x.getFullYear() - 1); return isoD(x); }; pa = yb(a); pb = addDays(pa, n - 1); } else if (AN.cm === "c" && AN.ca && AN.cb) { pa = AN.ca <= AN.cb ? AN.ca : AN.cb; pb = AN.ca <= AN.cb ? AN.cb : AN.ca; }
    ANP = { pa, pb, part: be < b }; const rows = anRows(a, b).filter(noLunch), prev = anRows(pa, pb).filter(noLunch); anPal(rows);
    const chip = (k, t) => '<button type="button" class="wp-b' + (AN.p === k ? " on" : "") + '" data-a="wpap" data-k="' + k + '">' + t + "</button>", tab = (k, t) => '<button type="button" class="wp-b' + (AN.tab === k ? " on" : "") + '" data-a="wpat" data-k="' + k + '">' + t + "</button>";
    const seg = (arr, cur, act) => '<span class="wp-seg">' + arr.map(x => '<button type="button" class="wp-b' + (cur === x[0] ? " on" : "") + '" data-a="' + act + '" data-k="' + x[0] + '">' + x[1] + "</button>").join("") + "</span>", srcT = ("Источник данных: " + [W.xl && W.xl.mtime ? "Excel «" + esc(W.xl.name || "") + "»" : "", W.hist ? "история (" + Object.keys(W.hist).length + " дн.)" : "", "журнал приложения"].filter(Boolean).join(" + ")).replace(/"/g, "'"), nv = (k, ic, t) => '<button type="button" class="wpa-nb" data-a="wpas" data-k="' + k + '" title="' + t + '" aria-label="' + t + '">' + wi(ic) + "</button>", rng = AN.p === "all" || AN.p === "c";
    let h = '<div id="main" class="pane" style="flex:1">' + (narrow() ? mtopHTML(vi, 1, "") : "") + '<div class="scroll" id="list"><div class="wpa"><div class="wpa-hd"><div class="wpa-r1">'
      + '<button type="button" class="wpa-back" data-a="wpan" title="Вернуться к плану недели (клавиша Esc)" aria-label="К плану недели">' + wi("l") + "<span>К плану</span><kbd>Esc</kbd></button>"
      + '<div class="wpa-nv">' + (rng ? "" : nv("-1", "l", "Назад")) + (AN.p === "c" ? '<div class="lbl"><input type="date" id="wpa-df" value="' + a + '"> – <input type="date" id="wpa-dt" value="' + b + '"></div>' : '<div class="lbl">' + anLbl(a, b) + "</div>") + (rng ? "" : nv("1", "r", "Вперёд")) + "</div>"
      + '<span class="sp"></span>' + seg([["w", "Неделя"], ["m", "Месяц"], ["q", "90 дн."], ["y", "Год"], ["all", "Всё"], ["c", "Свои даты"]], AN.p, "wpap") + seg([["w", "Работа"], ["p", "Личное"], ["a", "Всё"]], AN.ws, "wpws") + "</div>"
      + '<div class="wpa-r2"><div class="wpa-tb">' + tab("ov", "Обзор") + tab("pf", "План ↔ факт") + tab("tr", "Динамика") + tab("fo", "Фокус") + tab("rh", "Ритм недели") + tab("gl", "Цели") + '</div><span class="wp-xn" title="' + srcT + '">ⓘ</span>'
      + (AN.tab === "ov" || AN.tab === "pf" ? '<span class="wpa-cmp"><small>сравнить с</small>' + seg([["", "прошлым"], ["y", "годом назад"], ["c", "датами"]], AN.cm || "", "wpcm") + (AN.cm === "c" ? '<span class="lbl"><input type="date" id="wpa-ca" value="' + AN.ca + '"> – <input type="date" id="wpa-cb" value="' + AN.cb + '"></span>' : "<small>" + anLbl(pa, pb) + "</small>") + "</span>" : "") + "</div></div>";
    if ((AN.tab === "ov" || AN.tab === "pf") && !X.planReady(pa < a ? pa : a)) h += '<div class="wpa-n" role="status" style="padding:8px 2px">Догружаю план прошлых недель, цифры сейчас обновятся…</div>';
    h += anSrc(a, b, rows);
    const T = AN.tab; h += T === "ov" ? anOv(a, b, rows, prev) : T === "rh" ? (anSpan(be), anRh(be)) : T === "pf" ? anPf(a, be, rows) : !rows.length ? '<div class="wpa-n" style="padding:30px 0">За этот период записей нет.</div>' : T === "tr" ? (anSpan(be), anTr(anRows(ANS.a, ANS.e).filter(noLunch), a, be)) : T === "fo" ? anFo(rows) : (anSpan(be), anGl(anRows(ANS.a, ANS.e), a, be));
    return h + (AN.big && AN.tab !== "fo" ? anBigHTML() : "") + "</div></div></div>";
  }
  function html(vi) {
    if (W.an) return css + anHTML(vi);
    if (!W.mon) W.mon = startMon();
    if (W.mon < addDays(wkMon(todayISO()), -28)) X.planReady(W.mon);
    const dayV = W.v === "day"; HP = dayV ? W.z : W.zw; PM = HP / 60; STEP = dayV && W.z >= 112 ? 5 : 15;   // в «Дне» крупный масштаб и шаг 5 мин — для коротких отвлечений
    const ds = days(), today = todayISO(), nar = narrow(), cd = curDay(), show = nar || dayV ? [cd] : ds;
    const P = {}, F = {}; let pm = 0, fm = 0, lo = Math.min(8, WS() / 60), hi = Math.max(21, WE() / 60);
    ds.forEach(d => { P[d] = planOf(d); F[d] = factOf(d); P[d].forEach(x => { lo = Math.min(lo, Math.floor(x.s / 60)); hi = Math.max(hi, Math.ceil(x.e / 60)); pm += x.d; }); F[d].forEach(x => { lo = Math.min(lo, Math.floor(x.s / 60)); hi = Math.max(hi, Math.ceil(x.e / 60)); fm += x.d; }); });
    W.lo = lo; W.hi = clamp(hi, lo + 4, 24); const H = (W.hi - lo) * HP, d0 = parseISO(ds[0]), d4 = parseISO(ds[4]);
    const gm = { "Обязательные": [0, 0], "Резервные": [0, 0], "": [0, 0] }; ds.forEach(d => { P[d].forEach(x => { const m = catMain(x.t); gm[m && gm[m.grp] ? m.grp : ""][0] += x.d; }); F[d].forEach(x => { if (x.grp && gm[x.grp]) gm[x.grp][1] += x.d; }); });
    const lbl = d0.getDate() + (d0.getMonth() !== d4.getMonth() ? " " + MON[d0.getMonth()] : "") + " – " + d4.getDate() + " " + MON[d4.getMonth()] + " " + d4.getFullYear();
    const dl = dayV ? parseISO(cd).getDate() + " " + MON[parseISO(cd).getMonth()] + " " + parseISO(cd).getFullYear() : lbl;
    const nowM = new Date().getHours() * 60 + new Date().getMinutes(), kf = kCoef(), kk = kf.k || 1;
    let late = 0, pastN = 0, pastK = 0; ds.forEach(d => { if (d <= today) P[d].forEach(x => { pastN++; if (x.t.done) pastK++; else if (d < today) late++; }); });
    let h = css + '<div id="main" class="pane" style="flex:1">' + mtopHTML(vi, 1, "") + '<div class="scroll" id="list"><div class="wp' + (W.fw ? " fw" : "") + (locked() ? " lkd" : "") + " th-" + W.th + '"><div class="wp-main">';
    const lk = locked(), away = W.mon !== startMon() || ((nar || dayV) && cd !== today && ds.indexOf(today) >= 0), nn = ds.reduce((n, d) => n + P[d].length, 0);
    h += '<div class="wp-top"><div class="wp-bar"><span class="wp-nv"><button class="wp-b wp-ib" data-a="wpprev" title="Назад" aria-label="Назад">' + wi("l") + '</button><div class="lbl">' + dl + '</div><button class="wp-b wp-ib" data-a="wpnext" title="Вперёд" aria-label="Вперёд">' + wi("r") + "</button></span>" + (away ? '<button class="wp-b wp-td" data-a="wptoday">Сегодня</button>' : "") + '<span class="sp"></span>' + (nar ? "" : viewBar()) + modeBar() + xlBar()
      + '<button class="wp-b wp-ib wp-an" data-a="wpan" title="Аналитика времени" aria-label="Аналитика времени">' + wi("chart") + "<span>Аналитика</span></button>"
      + '<button class="wp-b wp-pr" data-a="wzopen" title="' + (lk ? "План утверждён: менять его можно через мастер" : "Мастер: разложить неделю по шагам") + '">' + wi("spark") + '<span class="wp-pt2">' + (lk ? "Изменить план" : 'Спланировать<span class="wp-lg"> неделю</span>') + "</span></button>"
      + (nar ? "" : '<button class="wp-b wp-ib' + (wgOpened() ? " on" : "") + '" data-a="wgopen" title="Виджет «Сейчас по плану»: ' + (wgOpened() ? "закрыть" : "открыть") + '" aria-label="Виджет">' + wi("pip") + "</button>")
      + '<span class="wp-mw"><button class="wp-b wp-ib" data-a="wpmm" title="Ещё: вид, печать, Битрикс24, Excel" aria-label="Ещё" aria-haspopup="true">' + wi("dots") + "</button>" + (W.mm ? mmHTML(late) : "") + "</span></div>";
    /* главное одной строкой, остальное — по «Подробнее» */
    const st = (n, v, t) => '<span class="wp-s"' + (t ? ' title="' + esc(t) + '"' : "") + ">" + n + " <b>" + v + "</b>", cell = (n, v, t) => '<div' + (t ? ' title="' + esc(t) + '"' : "") + "><small>" + n + "</small><b>" + v + "</b></div>";
    h += '<div class="wp-kpi">' + st("План", fh(pm)) + "</span>" + (ds[0] <= today ? st("Факт", fh(fm)) + "</span>" : "") + (pastN ? st("Выполнено", pastK + " из " + pastN, "Дела плана с понедельника по " + (today <= ds[4] ? "сегодня" : "пятницу")) + '<i class="wp-pg"><i style="width:' + Math.round(pastK / pastN * 100) + '%"></i></i></span>' : "")
      + (lk ? '<span class="wp-s wp-lkc" title="Плашки зафиксированы. Менять план — кнопкой «Изменить план»">' + wi("lock") + "Утверждён" + (revGet(W.mon).revs.length > 1 ? ", ревизия " + revGet(W.mon).revs.length : "") + "</span>" : "")
      + (nn || fm ? '<button type="button" class="wp-more' + (W.kd ? " on" : "") + '" data-a="wpkd" title="Обязательные и резервные, без категории, откуда факт" aria-label="Подробнее" aria-expanded="' + !!W.kd + '">Подробнее' + wi("dn") + "</button>" : "") + "</div>";
    if (W.kd && (nn || fm)) h += '<div class="wp-kd">' + ["Обязательные", "Резервные"].map(k => gm[k][0] || gm[k][1] ? cell(k, fh(gm[k][0]) + (ds[0] <= today ? " <em>факт " + fh(gm[k][1]) + "</em>" : "")) : "").join("")
      + (gm[""][0] ? '<button type="button" class="wp-nck' + (W.nocat ? " on" : "") + '" data-a="wpnocat" aria-pressed="' + !!W.nocat + '" title="Эти дела не попадают ни в обязательные, ни в резервные. Нажми, чтобы подсветить их на сетке"><small>Без категории</small><b>' + fh(gm[""][0]) + " <em>" + (W.nocat ? "убрать подсветку" : "показать") + "</em></b></button>" : "")
      + cell("Дел в плане", nn) + (kf.k ? cell("Твои оценки", "×" + fk(kf.k), "Во сколько раз дело обычно длиннее оценки: медиана по " + kf.n + " закрытым задачам с записями в журнале. Загрузка дня считается с этой поправкой") : "")
      + cell("Откуда факт", W.xl && W.xl.mtime && !W.off ? "Excel" + (W.xl.at ? " <em>" + hh(new Date(W.xl.at).getHours() * 60 + new Date(W.xl.at).getMinutes()) + "</em>" : "") : "журнал") + "</div>";
    if (nar || dayV) h += '<div class="wp-tabs">' + ds.map((d, i) => '<button class="wp-b' + (d === cd ? " on" : "") + '" data-a="wpday" data-d="' + d + '">' + DS[i] + " " + parseISO(d).getDate() + "</button>").join("") + "</div>";
    h += '</div><div class="wp-gs" id="wp-gs"><div class="wp-grid' + (W.sl ? " sl" + (W.sl > 0 ? "r" : "l") : "") + '"><div class="wp-head"><div class="wp-gut">' + (nar ? "" : zoomB()) + "</div>";
    show.forEach(d => { const i = ds.indexOf(d), pl = P[d].reduce((s, x) => s + x.d, 0), fa = F[d].reduce((s, x) => s + x.d, 0); const cp = capM(), pk = Math.round(pl * kk); h += '<div class="wp-h' + (d === today ? " today" : "") + (d === cd ? " cur" : "") + '" data-a="wpday" data-d="' + d + '" style="cursor:pointer">' + (nar || dayV ? "" : "<b>" + DN[i] + "</b> " + parseISO(d).getDate()) + "<em title=\"" + esc("план " + fh(pl) + (kf.k && Math.abs(kk - 1) >= 0.1 && pl ? ", с поправкой на твои оценки ≈" + fh(pk) : "") + ", норма " + fh(cp) + (d <= today && fa ? ", факт " + fh(fa) : "")) + "\">" + (dayOff(d) ? "нерабочий" + (pl ? " · " : "") : "") + (dayOff(d) && !pl ? "" : "план " + fh(pl)) + (kf.k && Math.abs(kk - 1) >= 0.1 && pl ? " (≈" + fh(pk) + ")" : "") + (pl && !dayOff(d) && !(d <= today && fa) ? " из " + fh(cp) : "") + (d <= today && fa ? " · факт " + fh(fa) : "") + (d <= today && fa && pl ? ' · <span class="wp-dl' + (fa - pl < 0 ? " neg" : "") + '">' + (fa - pl >= 0 ? "+" : "−") + fh(Math.abs(fa - pl)) + "</span>" : "") + '</em>' + (W.md === "both" ? '<div class="wp-pfc"><span>план</span><span>' + (d <= today ? "факт" : "") + "</span></div>" : "") + '<div class="wp-ld' + (pk > cp ? " ov" : "") + '" title="Загрузка дня' + (kf.k ? " с поправкой на твои оценки ×" + fk(kf.k) : "") + '"><i style="width:' + Math.min(100, Math.round(pk / cp * 100)) + '%"></i></div></div>'; });
    h += '</div><div class="wp-body" style="height:' + H + 'px;--hp:' + HP + 'px"><div class="wp-gut">';
    for (let k = lo; k <= W.hi; k++) h += '<i style="top:' + (k - lo) * HP + 'px">' + k + ":00</i>";
    h += "</div>";
    show.forEach(d => {
      const pl = P[d], ln = lanes(pl.map(x => ({ t: x.t, s: x.s, e: x.e })));
      const showF = d <= today && W.md !== "plan", showP = W.md !== "fact";
      h += '<div class="wp-col' + (d === today ? " today" : "") + (dayOff(d) ? " off" : "") + '" data-d="' + d + '">' + (!dayOff(d) && LUNCH[0] >= lo * 60 && LUNCH[1] <= W.hi * 60 ? '<div class="wp-ln" style="top:' + (LUNCH[0] - lo * 60) * PM + 'px;height:' + (LUNCH[1] - LUNCH[0]) * PM + 'px"><span>обед</span></div>' : "") + wpWinHTML(d, lo, PM) + '<div class="wp-pa' + (showF && showP ? "" : " nf") + (showP ? "" : " hid") + '">';
      if (showP) h += b24GhostHTML(d, pl, lo);
      (showP ? pl : []).forEach(x => {
        const t = x.t, l = ln.get(t.id) || { l: 0, n: 1 }, w = 100 / l.n, top = (x.s - lo * 60) * PM, ht = Math.max(16, x.d * PM - 2);
        const fa = F[d].filter(f => f.l.task_id === t.id).reduce((s, f) => s + f.d, 0);
        h += '<div class="wp-t' + (W.nocat && !catMain(t) ? " nc" : "") + (t.done ? " dn" : "") + (!t.done && d < today ? " late" : "") + (W.sel === t.id ? " sel" : "") + (ht <= 35 ? " sm" : "") + '" data-id="' + t.id + '" tabindex="0" role="button" aria-label="' + esc(tName(t) + ", " + hh(x.s) + "–" + hh(x.e) + (t.done ? ", выполнена" : "")) + '" title="' + esc(hh(x.s) + "–" + hh(x.e) + " · " + fdur(x.d) + "\n" + (t.title || "")) + '" style="top:' + top + "px;height:" + ht + "px;left:" + l.l * w + "%;width:calc(" + w + "% - 3px);--c:" + (isP(t) ? PCL : colorOf(t)) + ";--fg:" + fgOf(isP(t) ? PCL : colorOf(t)) + '">'
          + (W.inl && W.inl.id === t.id ? '<input class="wp-in" value="' + esc(t.title || "") + '">' : "<b>" + (isCopy(t) && !lk ? "↻ " : "") + esc(tName(t)) + "</b>")
          + (roomFor(t) ? '<span class="wp-rm" title="Переговорка">🚪 ' + esc(roomFor(t)) + "</span>" : "")
          + "<span class=\"wp-tm\">" + (ht <= 35 ? hh(x.s) : hh(x.s) + "–" + hh(x.e) + " · " + fdur(x.d)) + "</span>" + '<button type="button" class="wp-x" data-a="wpunplan" data-id="' + t.id + '" aria-label="Снять с плана" title="Снять с плана">✕</button><i class="wp-rt"></i><i class="wp-rs"></i></div>';
      });
      if (W.inl && W.inl.d === d) h += '<div class="wp-t new" style="top:' + (W.inl.m - lo * 60) * PM + "px;height:" + ((W.inl.dur || 60) * PM - 2) + 'px;left:0;width:calc(100% - 3px);--c:#8b919b"><input class="wp-in" placeholder="Название задачи…"></div>';
      h += "</div>" + (showF ? '<div class="wp-fl' + (showP ? "" : " full") + '">' : "");
      if (showF) F[d].forEach(x => { const top = (x.s - lo * 60) * PM, ht = Math.max(3, x.d * PM - 1); h += '<div class="wp-f" style="top:' + top + "px;height:" + ht + 'px" title="' + esc(hh(x.s) + "–" + hh(x.e) + " " + (x.l.title || "")) + '">' + (ht > 13 ? esc(x.l.title || "") : "") + "</div>"; });
      if (showF) h += "</div>";
      if (d === today && nowM >= lo * 60 && nowM <= W.hi * 60) h += '<div class="wp-now" style="top:' + (nowM - lo * 60) * PM + 'px"></div>';
      h += "</div>";
    });
    W.sl = 0;
    h += "</div></div></div></div>";   // body+grid, gs, main
    h += '<aside class="wp-pal wp-cardonly" id="wp-pal"><div class="wp-edh">' + edHTML() + '</div></aside>';
    h += '</div></div></div>';
   
    if (W.rf) { W.rf = false; setTimeout(() => { const e = document.querySelector('.wp-t[data-id="' + W.sel + '"]'); if (e) e.focus({ preventScroll: true }); }, 30); }
    if (W.inl) setTimeout(() => { const e = document.querySelector(".wp-in"); if (e && document.activeElement !== e) { e.focus(); e.select(); } }, 30);
    return h;
  }

  /* --- действия --- */
  const go = mon => { W.sl = mon > W.mon ? 1 : mon < W.mon ? -1 : 0; W.mon = mon; W.inl = null; W.sel = null; render(); };
  Object.assign(acts, {
    dstep(n) { let d = addDays(curDay(), n); const w = parseISO(d).getDay(); if (w === 6) d = addDays(d, n > 0 ? 2 : -1); else if (w === 0) d = addDays(d, n > 0 ? 1 : -2); W.day = d; W.mon = wkMon(d); W.inl = null; W.sel = null; render(); },
    wpprev() { if (W.v === "day") return acts.dstep(-1); go(addDays(W.mon, -7)); }, wpnext() { if (W.v === "day") return acts.dstep(1); go(addDays(W.mon, 7)); }, wptoday() { W.day = null; go(startMon()); },
    wpview(a) { W.v = a.dataset.k; try { localStorage.setItem("mytasks_wpv", W.v); } catch (e) {} render(); },
    wpzoom(a) { const dv = W.v === "day", z = dv ? [56, 84, 112, 160, 224, 300] : [56, 84, 112, 160, 224], cur = dv ? W.z : W.zw, i = Math.max(0, z.findIndex(x => x >= cur)), nz = z[clamp(i + +a.dataset.k, 0, z.length - 1)]; if (dv) W.z = nz; else W.zw = nz; try { localStorage.setItem(dv ? "mytasks_wpz" : "mytasks_wpzw", nz); } catch (e) {} render(); },
    wpprint() { printPlan(); }, wpshare() { W.shw = !W.shw; if (W.shw) edRefresh(); }, wgopen() { wgOpen().then(() => edRefresh()); },
    wpshmk() { shMake(); }, wpshpush() { const pw = (document.getElementById("sh-pw") || {}).value; if (pw) shMake(); else shPush(false); },
    wpshcp() { const u = shUrl(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast("Ссылка скопирована"), () => { const e = document.getElementById("sh-url"); if (e) { e.select(); document.execCommand("copy"); toast("Ссылка скопирована"); } }); },
    wpshoff() { shOff(); },
    wpth(a) { W.th = a.dataset.k; try { localStorage.setItem("mytasks_wpth", W.th); } catch (e) {} render(); },
    wprsem() { RC.sem = !RC.sem; if (RC.sem) rcSemLoad(() => { RSEM && RSEM.onMode({ mode: "s" }); rcRefresh(); }); render(); }, wprsemgo() { rcSemLoad(() => { RSEM && RSEM.ensure(); rcRefresh(); }); },
    wprg(a) { RC.g = a.dataset.k; RC.lim = 200; render(); }, wprs(a) { const k = a.dataset.k; if (RC.so === k) RC.dr = -RC.dr; else { RC.so = k; RC.dr = k === "d" || k === "h" ? -1 : 1; } render(); },
    wprc(a) { const k = a.dataset.k; RC.cats = RC.cats.length === 1 && RC.cats[0] === k ? [] : [k]; RC.lim = 200; keepPos(k, rcNow); }, wprmore() { RC.lim += 300; render(); },
    wprrs() { Object.assign(RC, { g: "", cats: [], q: "", mn: "", mx: "", lim: 200 }); render(); },
    wprnw(a) {   // по умолчанию — первый незаполненный промежуток дня
      const [, b] = anRange(AN.p, AN.sh), day = (a && a.dataset && a.dataset.d) || (b > todayISO() ? todayISO() : b); let s0 = WS(), e0 = WS() + 60;
      try { const I = wgDayInfo(day), g = I.gaps[0], m = x => { const d = new Date(x); return d.getHours() * 60 + d.getMinutes(); }; if (g) { s0 = m(g[0]); e0 = m(g[1]) || 1439; } else if (I.last) { s0 = Math.min(1410, m(I.last)); e0 = Math.min(1439, s0 + 30); } } catch (e) {}
      RC.ed = { day, s: s0, e: Math.max(e0, s0 + 1), cat: "", grp: "", t: "" }; render(); const el = document.querySelector(".wpa-ed2"); if (el) { el.scrollIntoView({ block: "center" }); const i = document.getElementById("wpr-t"); if (i) i.focus({ preventScroll: true }); } },
    wpre(a) { const r = RCR[+a.dataset.k]; if (!r) return; RC.ed = { day: r.day, s: r.s, e: r.s + r.d, cat: r.cat, grp: r.grp, t: r.t, sg: r.sg, ad: r.ad, lid: r.lid }; render(); const el = document.querySelector(".wpa-ed2"); if (el) el.scrollIntoView({ block: "nearest" }); }, wprcn() { RC.ed = null; render(); },
    wprsv() { const e = rcRead(); if (!e) return; if (e.s == null || e.e == null || e.e <= e.s) { toast("Проверь время: начало и конец вида 9:30, конец позже начала"); return; } if (!/^\d{4}-\d\d-\d\d$/.test(e.day)) { toast("Укажи дату"); return; }
      if (W.off) { const grp0 = e.grp || catGroup(e.cat) || "", o = { title: e.t || "", wcat: e.cat || null, start_at: isoAt(e.day, e.s), end_at: isoAt(e.day, e.e) }; if (e.lid && S.time_log[e.lid]) updLog(e.lid, o); else addLog(o); RC.ed = null; toast("Сохранено в базе"); render(); return; }
      const grp = e.grp || catGroup(e.cat) || ""; const rec = { id: e.ad || Date.now().toString(36) + Math.random().toString(36).slice(2, 5), day: e.day, s: e.s, e: e.e, cat: e.cat, grp, t: e.t || e.cat };
      if (e.ad) { const i = W.ed.a.findIndex(x => x.id === e.ad); if (i >= 0) W.ed.a[i] = rec; else W.ed.a.push(rec); } else { if (e.sg) W.ed.m[e.sg] = 1; W.ed.a.push(rec); }
      rcSave(); RC.ed = null; toast("Сохранено"); render(); },
    wprdl() { const e = RC.ed; if (!e) return; if (W.off) { if (e.lid) delLog(e.lid); RC.ed = null; toast("Запись удалена из базы"); render(); return; } if (e.ad) W.ed.a = W.ed.a.filter(x => x.id !== e.ad); else if (e.sg) W.ed.m[e.sg] = 1; rcSave(); RC.ed = null; toast("Запись удалена из отчётов приложения (в самом Excel она остаётся)"); render(); },
    wprx() { const t = rcTsv().map(r => r.join("\t")).join("\n"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Скопировано строк: " + RCR.length + " (Дата, Начало, Конец, пусто, Задача, Тип, Описание)"), () => toast("Не вышло скопировать")); },
    async wprxl() { try { await loadXlsx(); const ws = XLSX.utils.aoa_to_sheet([["Дата", "Время начала задачи", "Время окончания задачи", "Время выполнения задачи", "Задача", "Тип задачи", "Подробное описание работ"]].concat(rcXRows()), { cellDates: false }), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Записи"); XLSX.writeFile(wb, "zapisi_" + todayISO() + ".xlsx"); } catch (e) { toast("Не вышло: " + (e.message || e)); } },
    wpnc() { ncRun(); render(); },
    wpncgo() {
      const U = []; let n = 0;
      (NC.list || []).forEach((g, i) => { if (!NC.sel[i]) return; const c = NC.ov[i] || g.pr.c, grp = catGroup(c) || "";
        g.rows.forEach(r => {
          if (W.off) { if (r.lid && S.time_log[r.lid]) { updLog(r.lid, { wcat: c }); U.push({ lid: r.lid }); n++; } }
          else if (r.ad) { const e = W.ed.a.find(x => x.id === r.ad); if (e) { U.push({ ad: r.ad, c: e.cat, g: e.grp }); e.cat = c; e.grp = grp; n++; } }
          else { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); W.ed.m[r.sg] = 1; W.ed.a.push({ id, day: r.day, s: r.s, e: r.e, cat: c, grp, t: r.t || c }); U.push({ add: id, sg: r.sg }); n++; }
        }); });
      if (!n) { toast("Ничего не отмечено"); return; }
      if (!W.off) rcSave(); NC.undo = U; NC.list = null; toast("Категории проставлены: " + n + " записей"); render();
    },
    wprsx() {}, wprsa() { const all = RCR.length > 0 && rcSelRows().length === RCR.length; RC.sel = {}; if (!all) RCR.forEach(r => { RC.sel[rcId(r)] = 1; }); rcSelPaint(); rcSelBarPaint(); }, wprsc() { RC.sel = {}; rcSelPaint(); rcSelBarPaint(); },
    wprcat() { const i = document.getElementById("wpr-sc"); rcSetCat(i ? i.value : ""); }, wprcpick(a) { rcSetCat(a.dataset.k); },
    wprcc(a) { rcIn(a, +a.dataset.k, "c"); }, wprct(a) { rcIn(a, +a.dataset.k, "t"); },
    wpsimo() { if (RC.sim) { RC.sim.open = !RC.sim.open; render(); } }, wpsimx() { RC.sim = null; render(); }, wpsimt(a) { if (RC.sim) { const k = a.dataset.k; if (RC.sim.sel[k]) delete RC.sim.sel[k]; else RC.sim.sel[k] = 1; const b = document.querySelector("[data-a=wpsimgo]"); if (b) { const on = RC.sim.rows.filter(q => RC.sim.sel[rcId(q)]); b.textContent = "Поменять " + on.length + " (" + fh(on.reduce((q, r) => q + r.d, 0)) + ")"; } } },
    wpsimgo() { const q = RC.sim; if (!q) return; const R = q.rows.filter(x => q.sel[rcId(x)]); RC.sim = null; if (R.length) rcSetCatRows(R, q.cat, true); render(); },
    wprcc_old(a) { const r = RCR[+a.dataset.k]; if (!r) return; if (!RC.sel[rcId(r)]) { RC.sel = {}; RC.sel[rcId(r)] = 1; rcSelPaint(); } rcSelBarPaint(); const i = document.getElementById("wpr-sc"); if (i) { i.focus(); i.select(); } },
    wprbx(a) { RC.bx = RC.bx || {}; const k = a.dataset.k; if (RC.bx[k]) delete RC.bx[k]; else RC.bx[k] = 1; keepPos(null, rcNow); }, wprq(a) { RC.q = '"' + String(a.dataset.k).replace(/"/g, "") + '"'; RC.cats = []; RC.lim = 200; render(); },
    wprud() { (RC.undo || []).forEach(u => { if (u.lid) { if (S.time_log[u.lid]) updLog(u.lid, { wcat: u.c }); } else if (u.add) { W.ed.a = W.ed.a.filter(x => x.id !== u.add); delete W.ed.m[u.sg]; } else if (u.ad) { const e = W.ed.a.find(x => x.id === u.ad); if (e) { e.cat = u.c; e.grp = u.g; } } }); if (!W.off) rcSave(); RC.undo = null; toast("Смена категории отменена"); render(); },
    wpncundo() {
      (NC.undo || []).forEach(u => { if (u.lid) { if (S.time_log[u.lid]) updLog(u.lid, { wcat: null }); } else if (u.add) { W.ed.a = W.ed.a.filter(x => x.id !== u.add); delete W.ed.m[u.sg]; } else if (u.ad) { const e = W.ed.a.find(x => x.id === u.ad); if (e) { e.cat = u.c; e.grp = u.g; } } });
      if (!W.off) rcSave(); NC.undo = null; NC.list = null; toast("Применение отменено"); render();
    },
    wpan() { W.an = !W.an; railSet(W.an); render(); }, rsvx(a) { const ids = (RSXG[a.dataset.g] || []).filter(id => S.time_log[id]); if (!ids.length) return; const all = ids.every(id => S.time_log[id].val === "x"), pv = ids.map(id => S.time_log[id].val || null); if (X.jvSet) X.jvSet(true); ids.forEach(id => updLog(id, { val: all ? null : "x" })); toast(all ? "Отметка «зря» снята" : "Отмечено «зря»: " + ids.length + " " + pw(ids.length, "запись", "записи", "записей"), { ms: 6000, buttons: [["Вернуть", () => { ids.forEach((id, i) => { if (S.time_log[id]) updLog(id, { val: pv[i] }); }); render(); }]] }); render(); }, wppl(a) { plModal(a.dataset.k); }, wpplx() { const o = document.getElementById("wp-plm"); if (o) o.remove(); },
    wpplc(a) { const t = S.tasks[a.dataset.id]; if (!t) return; const pc = t.category || ""; catSet(t.id, "Отсутствие"); toast("Категория «Отсутствие»: " + (t.title || ""), { ms: 8000, buttons: [["Вернуть", () => { catSet(t.id, pc); render(); }]] }); render(); setTimeout(() => plModal(a.dataset.k), 0); },
    wpplg(a) { const o = document.getElementById("wp-plm"); if (o) o.remove(); W.an = false; railSet(false); W.mon = wkMon(a.dataset.d); W.ec = a.dataset.id; render(); },
    wpplu(a) { const t = S.tasks[a.dataset.id]; if (!t) return; const ps = t.plan_start; upd(t.id, { plan_start: null }); toast("Снято с плана: " + (t.title || ""), { ms: 8000, buttons: [["Вернуть", () => { upd(t.id, { plan_start: ps }); render(); }]] }); render(); setTimeout(() => plModal(a.dataset.k), 0); }, wpap(a) { if (a.dataset.k === "c" && AN.p !== "c") { const [x, y] = anRange(AN.p, AN.sh); AN.cf = x; AN.ct = y; } AN.p = a.dataset.k; AN.sh = 0; AN.cat = null; anSave(); render(); }, wpas(a) { AN.sh += +a.dataset.k; render(); }, wpat(a) { AN.tab = a.dataset.k; AN.cat = null; anSave(); render(); }, wpac(a) { const k = a.dataset.k || null; if (!k) return; RC.cats = [k]; RC.lim = 200; AN.tab = "ov"; anSave(); render(); }, wprcx() { RC.cats = []; RC.lim = 200; keepPos(null, rcNow); }, wpws(a) { AN.ws = a.dataset.k; anSave(); render(); }, wprn(a) { AN.rn = +a.dataset.k || 12; AN.rf = AN.rt = ""; anSave(); render(); }, wpbig(a) { AN.big = a.dataset.k; AN.bm = ""; render(); }, wpbigx() { AN.big = null; render(); }, wpbign() {}, wpbm(a) { AN.bm = a.dataset.k || ""; render(); }, wpbigr(a) { const k = a.dataset.k; AN.big = null; acts.wpac({ dataset: { k } }); }, wpcm(a) { AN.cm = a.dataset.k || ""; if (AN.cm === "c" && !AN.ca) { AN.ca = ANP.pa; AN.cb = ANP.pb; } anSave(); render(); },
    rsvl(a) { const w = a.dataset.w, k = wnrm(a.dataset.k), R = rsvGet(w); if (R.m[k] === a.dataset.v) delete R.m[k]; else R.m[k] = a.dataset.v; rsvPush(w); render(); },
    wpasv(a) { const el = document.getElementById("wpa-ta-" + a.dataset.k); if (el) { anSet(a.dataset.k, el.value); toast("Сохранено"); render(); } },
    wpundo() { uUndo(); }, wpredo() { uRedo(); }, wpfill(a) { fillWeek(a.dataset.k); }, wphist() { histPick(); }, wphdb() { histToDb(); },
    wpmm() { W.mm = !W.mm; render(); },
    wpkd() { W.kd = !W.kd; try { localStorage.setItem("mytasks_wpkd", W.kd ? "1" : ""); } catch (e) {} render(); },
    wpfw() { W.fw = !W.fw; try { localStorage.setItem("mytasks_wpfw", W.fw ? "1" : ""); } catch (e) {} railSet(W.fw); render(); },
    wpday(a) { W.day = a.dataset.d; render(); },
    wpdone(a, e) { if (e && e.stopPropagation) e.stopPropagation(); toggleDone(a.dataset.id); render(); },
    wped0() { W.ec = null; edRefresh(); },
    wpmode(a) { W.md = a.dataset.k; try { localStorage.setItem("mytasks_wpmd", W.md); } catch (e) {} render(); },
    wpxl() { xPick(); }, wpxlgo() { xAllow(); },
    wpxlx() { W.xl = null; xHandle = null; idb.set("handle", null); idb.set("data", null); render(); toast("Факт снова из журнала приложения"); },
    wpmove() { const today = todayISO(), ds = days(); if (ds.indexOf(today) < 0) { toast("Перенос работает на текущей неделе"); return; }
      const L = []; ds.forEach(d => { if (d < today) planOf(d).forEach(x => { if (!x.t.done) L.push(x.t); }); }); autoPlace(L, "Перенесено"); },
    wpbusy() { b24Export(false); }, wpbusyx() { b24Export(true); }, wpnocat() { W.nocat = !W.nocat; render(); }, wpbxhide(a, e) { if (e && e.stopPropagation) e.stopPropagation(); const m = b24Dis(); m[a.dataset.k] = 1; try { localStorage.setItem(B24X, JSON.stringify(m)); } catch (x) {} toast("Плашка скрыта"); render(); }, wpbxrefresh() { B24V = {}; toast("Обновляю календарь…"); render(); }, wpmtgrm(a) { const id = a.dataset.id, t = S.tasks[id]; if (!t || !confirm("Убрать «" + (t.title || "встреча") + "» из плана и удалить задачу?")) return; const R = revGet(W.mon), rev = R.revs[R.revs.length - 1]; const i = rev ? rev.slots.findIndex(x => x.id === id) : -1; if (i >= 0) { const sl = rev.slots[i]; if (sl.b24) { const m = b24Dis(); m[sl.b24] = 1; try { localStorage.setItem(B24X, JSON.stringify(m)); } catch (x) {} (R.b24 || (R.b24 = {}))[sl.b24] = 1; } rev.slots.splice(i, 1); } U.lock = true; try { if (i >= 0 || isCopy(t) || /совещ|отсутств/i.test(t.category || "")) deleteTask(id); else upd(id, { plan_start: null }); } finally { U.lock = false; } W.ec = null; if (rev) revPush(W.mon); toast("Убрано из плана"); render(); }, wpunplan(a, e) { if (e && e.stopPropagation) e.stopPropagation(); unplan(a.dataset.id); }
  });

  /* повторные плашки: настоящая задача-копия в скрытом служебном списке (в архиве), чтобы не засорять «Работа» */
  const CPN = "↻ Копии плана";
  function copyList() { let l = Object.values(S.lists).find(x => x.name === CPN); if (l) return l; l = { id: newId(), name: CPN, icon: "↻", position: 9999, created_at: nowStr(), group_name: ARCH, color: null }; S.lists[l.id] = l; dbMark("lists", l.id, "u"); return l; }
  const isCopy = t => { const l = t && S.lists[t.list_id]; return !!(l && l.name === CPN); };
  function cloneTask(src, day, m, dur) { const t = addTask({ title: src.title, note: src.note || "", category: src.category || null, est_minutes: dur || src.est_minutes || 60, list_id: copyList().id, due: day, plan_start: isoAt(day, clamp(m, 0, 1440 - STEP)) }); W.sel = t.id; W.day = day; render(); return t; }
  function unplan(id) { const t = S.tasks[id]; if (!t || !t.plan_start) return; const prev = t.plan_start;
    if (isCopy(t)) { const snap0 = { title: t.title, note: t.note, category: t.category, est_minutes: t.est_minutes, day: dayOf(prev), m: minOf(prev) }; deleteTask(id); W.sel = null; render(); toast("Копия убрана: " + (snap0.title || ""), { ms: 7000, buttons: [["Вернуть", () => { cloneTask(snap0, snap0.day, snap0.m, snap0.est_minutes); }]] }); return; }
    upd(id, { plan_start: null }); W.sel = null; render();
    toast("Снято с плана: " + (t.title || ""), { ms: 7000, buttons: [["Вернуть", () => { upd(id, { plan_start: prev }); W.sel = id; render(); }]] }); }
  /* автораскладка: по очереди в первое свободное окно, не раньше сегодня (и «сейчас»), в пределах нормы часов дня, мимо обеда; с отменой */
  function freeSlot(occ, dur, from) { const bl = occ.concat([LUNCH]); for (let s = Math.max(WS(), from); s + dur <= WE(); s += STEP) if (!bl.some(b => b[0] < s + dur && s < b[1])) return s; return -1; }
  function autoPlace(list, verb, day, keep) {
    const today = todayISO(), ds = day ? [day] : days().filter(d => d >= today); if (!ds.length) { toast("На этой неделе уже нет дней"); return; }
    const now = new Date(), nowS = Math.ceil((now.getHours() * 60 + now.getMinutes()) / STEP) * STEP, cap = capM(), occ = {}, load = {}, kk = kCoef().k || 1;
    ds.forEach(d => { const pl = planOf(d); occ[d] = pl.map(x => [x.s, x.e]); load[d] = pl.reduce((s, x) => s + x.d, 0) * kk; });
    const order = keep ? list.slice() : list.slice().sort((a, b) => (a.due || "9") < (b.due || "9") ? -1 : (a.due || "9") > (b.due || "9") ? 1 : 0), undo = []; let ok = 0, fail = 0, tail = 0;   // в режиме «построить день» порядок строгий: следующая задача — не раньше конца предыдущей
    order.forEach(t => {
      const dur = t.est_minutes || 60, last = !day && t.due && t.due >= ds[0] ? t.due : null, cand = day ? ds : ds.filter(d => !last || d <= last);
      let done = false;
      for (const d of (cand.length ? cand : ds)) { if (load[d] + dur * kk > cap) continue; const s = freeSlot(occ[d], dur, Math.max(d === today ? nowS : 0, keep ? tail : 0)); if (s < 0) continue;
        undo.push([t.id, t.plan_start || null, t.est_minutes || null]); upd(t.id, { plan_start: isoAt(d, s), est_minutes: dur }); occ[d].push([s, s + dur]); load[d] += dur * kk; ok++; if (keep) tail = s + dur; done = true; break; }
      if (!done) fail++;
    });
    render();
    if (!ok) { toast("Свободных окон не нашлось (норма " + fh(cap) + " в день, окно " + hh(WS()) + "–" + hh(WE()) + ")"); return; }
    toast(verb + ": " + ok + (fail ? ", не поместилось: " + fail : ""), { ms: 9000, buttons: [["Отменить", () => { undo.forEach(u => upd(u[0], { plan_start: u[1], est_minutes: u[2] })); render(); }]] });
  }
  function inlCommit() {
    const i = W.inl; if (!i) return; const e = document.querySelector(".wp-in"), v = e ? e.value.trim() : ""; W.inl = null;
    if (i.id) { if (v) upd(i.id, { title: v }); }
    else if (v) { const t = addTask({ title: v, due: i.d, plan_start: isoAt(i.d, i.m), est_minutes: i.dur || 60 }); W.sel = t.id; }
    render();
  }
  const inlCancel = () => { W.inl = null; render(); };

  /* --- мышь / касание (подписка один раз; DOM на лету, в данные пишем при отпускании) --- */
  const colAt = x => [...document.querySelectorAll(".wp-col")].find(c => { const r = c.getBoundingClientRect(); return x >= r.left && x < r.right; });
  const minAt = (col, y) => W.lo * 60 + (y - col.getBoundingClientRect().top) / PM;
  document.addEventListener("pointerdown", ev => {
    if (!viewOn() || ev.button) return;
    if (ev.target.closest(".wp-in")) return;
    if (W.inl) { inlCommit(); return; }
    if (ev.target.closest(".wp-x, .wp-ck")) return;
    const te = ev.target.closest(".wp-t"), col = ev.target.closest(".wp-col");
    if (locked() && col && !te && !ev.target.closest(".wp-fl")) { if (!ev.target.closest(".wp-t")) { lockHint(); ev.preventDefault(); return; } }
    if (te && col) { const t = S.tasks[te.dataset.id]; if (!t) return; const m = minAt(col, ev.clientY), s = minOf(t.plan_start), dur = t.est_minutes || 30;
      document.querySelectorAll(".wp-t.sel").forEach(x => x.classList.remove("sel")); te.classList.add("sel"); te.focus({ preventScroll: true }); W.sel = t.id; W.day = col.dataset.d;
      const lk = locked(), hdl = lk ? "mv" : ev.target.classList.contains("wp-rs") ? "rz" : ev.target.classList.contains("wp-rt") ? "rt" : "mv"; W.drag = { lk, mode: hdl, copy: !lk && (ev.ctrlKey || ev.metaKey) && hdl === "mv", id: t.id, el: te, col, day: col.dataset.d, s, dur, off: m - s, sx: ev.clientX, sy: ev.clientY, moved: false, nd: col.dataset.d, nm: s, ndur: dur }; ev.preventDefault(); return; }
    if (col && !ev.target.closest(".wp-fl")) { const m = clamp(Math.floor(minAt(col, ev.clientY) / STEP) * STEP, W.lo * 60, W.hi * 60 - STEP); W.day = col.dataset.d; W.sel = null; W.drag = { mode: "new", col, d: col.dataset.d, m, sx: ev.clientX, sy: ev.clientY, moved: false }; ev.preventDefault(); }
  });
  window.addEventListener("pointermove", ev => {
    const g = W.drag; if (!g) return;
    if (g.lk) { if (!g.fl && g.el && Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) >= 4) { g.fl = 1; const e = g.el; e.classList.remove("lkf"); void e.offsetWidth; e.classList.add("lkf"); setTimeout(() => e.classList.remove("lkf"), 700); lockHint(); } return; }
    if (!g.moved) { if (Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) < 4) return; g.moved = true; }
    if (g.mode === "mv") { const c = colAt(ev.clientX) || g.col, lo = W.lo * 60, hi = W.hi * 60; g.nd = c.dataset.d; g.nm = clamp(magnet(c.dataset.d, g.id, minAt(c, ev.clientY) - g.off, g.dur, true), lo, Math.max(lo, hi - g.dur));
      const pa = c.querySelector(".wp-pa"); if (g.copy && !g.cl) { const c2 = g.el.cloneNode(true); c2.style.opacity = ".75"; g.el.parentNode.appendChild(c2); g.cl = g.el; g.el = c2; } if (g.el.parentNode !== pa) pa.appendChild(g.el); g.el.style.top = (g.nm - lo) * PM + "px"; g.el.style.left = "0"; g.el.style.width = "calc(100% - 3px)"; }
    else if (g.mode === "rt") { const e0 = g.s + g.dur, ns = clamp(magnet(g.day, g.id, minAt(g.col, ev.clientY), 0, false), W.lo * 60, e0 - 5); g.ns = ns; g.el.style.top = (ns - W.lo * 60) * PM + "px"; g.el.style.height = Math.max(16, (e0 - ns) * PM - 2) + "px"; }
    else if (g.mode === "new") { const cur = clamp(Math.ceil(minAt(g.col, ev.clientY) / STEP) * STEP, g.m + STEP, W.hi * 60); g.dur = cur - g.m; const pa = g.col.querySelector(".wp-pa"); if (pa) { let pv = g.pv; if (!pv) { pv = g.pv = document.createElement("div"); pv.className = "wp-t gh"; pv.style.cssText = "left:0;width:calc(100% - 3px);--c:#8b919b"; pa.appendChild(pv); } pv.style.top = (g.m - W.lo * 60) * PM + "px"; pv.style.height = Math.max(16, g.dur * PM - 2) + "px"; pv.innerHTML = '<span class="wp-tm">' + hh(g.m) + "–" + hh(g.m + g.dur) + " · " + fdur(g.dur) + "</span>"; } }
    else if (g.mode === "rz") { g.ndur = clamp(magnet(g.day, g.id, minAt(g.col, ev.clientY), 0, false) - g.s, 5, W.hi * 60 - g.s); g.el.style.height = Math.max(16, g.ndur * PM - 2) + "px"; }
  });
  window.addEventListener("pointerup", ev => {
    const g = W.drag; if (!g) return; W.drag = null;
    if (g.mode === "rt") { if (g.moved && g.ns != null && g.ns !== g.s) { upd(g.id, { plan_start: isoAt(g.day, g.ns), est_minutes: g.s + g.dur - g.ns }); render(); } else if (g.moved) render(); return; }
    if (g.mode === "mv" && !g.moved) { W.ec = g.id; W.shw = false; edRefresh(); return; }
    if (g.mode === "mv") { if (g.copy && g.moved) { const s0 = S.tasks[g.id]; if (s0) cloneTask(s0, g.nd, g.nm, s0.est_minutes); else render(); return; } if (g.moved && (g.nd !== g.day || g.nm !== g.s)) { upd(g.id, { plan_start: isoAt(g.nd, g.nm) }); W.day = g.nd; render(); } else if (g.moved) render(); return; }
    if (g.mode === "rz") { if (g.moved && g.ndur !== g.dur) { upd(g.id, { est_minutes: g.ndur }); render(); } else if (g.moved) render(); return; }
    if (g.mode === "new") { W.inl = { d: g.d, m: g.m, dur: g.moved && g.dur ? g.dur : 0 }; render(); }
  });
  document.addEventListener("dblclick", ev => { if (!viewOn() || locked()) return; const te = ev.target.closest(".wp-t"); if (te && !te.classList.contains("new") && !ev.target.closest(".wp-in")) { W.inl = { id: te.dataset.id }; render(); } });
  window.addEventListener("keydown", ev => {
    if (!viewOn()) return;
    if (ev.target.classList && ev.target.classList.contains("wp-in")) { if (ev.key === "Enter") { ev.preventDefault(); inlCommit(); } else if (ev.key === "Escape") { ev.preventDefault(); inlCancel(); } return; }
    if (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    const tg = ev.target, cl = tg.classList, onTile = !!(cl && cl.contains("wp-t")), k = ev.key;
    if (tg.tagName === "BUTTON" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const stop = () => { ev.preventDefault(); ev.stopImmediatePropagation(); };
    if (onTile) W.sel = tg.dataset.id;
    const t = W.sel && S.tasks[W.sel]; if (!t || !t.plan_start) return;
    const isDel = k === "Delete" || k === "Backspace"; if (!onTile && !(isDel && tg === document.body)) return;
    if (locked() && k !== " ") { if (isDel || k === "Enter" || /^Arrow/.test(k)) { stop(); lockHint(); } return; }
    const id = t.id, dd = dayOf(t.plan_start), s0 = minOf(t.plan_start), dur = t.est_minutes || 30;
    if (isDel) { stop(); unplan(id); }
    else if (k === "ArrowUp" || k === "ArrowDown") { stop(); const dir = k === "ArrowUp" ? -1 : 1; if (ev.shiftKey) upd(id, { est_minutes: clamp(dur + dir * STEP, STEP, 1440 - s0) }); else upd(id, { plan_start: isoAt(dd, clamp(s0 + dir * STEP, 0, 1440 - dur)) }); W.rf = true; render(); }
    else if (k === "ArrowLeft" || k === "ArrowRight") { stop(); const ds = days(), i = ds.indexOf(dd) + (k === "ArrowLeft" ? -1 : 1); if (i >= 0 && i < ds.length) { upd(id, { plan_start: isoAt(ds[i], s0) }); W.day = ds[i]; W.rf = true; render(); } }
    else if (k === " ") { stop(); toggleDone(id); W.rf = true; render(); }
    else if (k === "Enter") { stop(); W.inl = { id }; render(); }
  }, true);   // window + захват: общий hkKey (document, захват) иначе перехватывает Del раньше
  document.addEventListener("focusout", ev => { if (viewOn() && ev.target.classList && ev.target.classList.contains("wp-in")) setTimeout(() => { if (W.inl && document.activeElement !== document.querySelector(".wp-in")) inlCommit(); }, 0); });
  document.addEventListener("change", ev => {
    if (!viewOn()) return; const el = ev.target, c = el.classList; if (!c) return;
    if (el.id === "sh-notes") { SH.notes = el.value; shSave(); if (SH.token) shPush(false); return; }
    if (el.id === "sh-names" || el.id === "sh-mode") { if (SH.token) { SH[el.id === "sh-names" ? "names" : "mode"] = el.value; shSave(); shPush(false); } return; }
    if (c.contains("wp-tc")) { catPick(el.value); return; }
    if (c.contains("wp-tf")) { const nx = { s: "e", e: "d", d: "s" }; if (W.ef == null) W.ef = el.dataset.f; edCommit(el.dataset.f, el.value); }
    else if (c.contains("wp-tt")) { if (locked()) return; const t = S.tasks[W.ec]; if (t && el.value.trim() && el.value !== t.title) { upd(t.id, { title: el.value.trim() }); render(); } }
    else if (c.contains("wp-tn")) { const t = S.tasks[W.ec]; if (t && el.value !== (t.note || "")) upd(t.id, { note: el.value }); }
  });
  document.addEventListener("keydown", ev => {
    if (!viewOn() || !ev.target.classList || !ev.target.classList.contains("wp-tf")) return; const f = ev.target.dataset.f, nx = { s: "e", e: "d", d: "s" }, pv = { s: "d", e: "s", d: "e" };
    if (ev.key === "Enter") { ev.preventDefault(); W.ef = nx[f]; ev.target.blur(); if (W.ef) setTimeout(() => { const e = document.querySelector('.wp-tf[data-f="' + W.ef + '"]'); if (e) { e.focus(); e.select(); } W.ef = null; }, 60); }
    else if (ev.key === "Tab") { ev.preventDefault(); W.ef = ev.shiftKey ? pv[f] : nx[f]; ev.target.blur(); setTimeout(() => { const e = document.querySelector('.wp-tf[data-f="' + W.ef + '"]'); if (e) { e.focus(); e.select(); } W.ef = null; }, 60); }
    else if (ev.key === "Escape") { ev.preventDefault(); W.ec = null; edRefresh(); }
  });
  document.addEventListener("mouseup", ev => { const c = ev.target.classList; if (viewOn() && c && c.contains("wp-tf") && ev.target.selectionStart === 0 && ev.target.selectionEnd === ev.target.value.length) ev.preventDefault(); });   // клик не снимает выделение
  document.addEventListener("contextmenu", ev => { if (!viewOn()) return; const r = ev.target.closest && ev.target.closest(".wp-t[data-id]"); if (!r || !S.tasks[r.dataset.id]) return; ev.preventDefault(); ev.stopPropagation(); catMenu(r.dataset.id, ev.clientX, ev.clientY); }, true);   // правый клик по плитке или задаче панели: быстрая категория
  document.addEventListener("focusin", ev => { const t = ev.target; if (viewOn() && t.classList && t.classList.contains("wp-tc") && !t.dataset.cleared) { t.dataset.old = t.value; t.dataset.cleared = "1"; if (t.value) t.placeholder = t.value + " — выбери или набери"; t.value = ""; } });
  document.addEventListener("focusout", ev => { const t = ev.target; if (t.classList && t.classList.contains("wp-tc")) { delete t.dataset.cleared; if (!t.value && t.dataset.old) t.value = t.dataset.old; } });
  document.addEventListener("focusin", ev => { const c = ev.target.classList; if (viewOn() && c && (c.contains("wp-tf"))) { ev.target.select(); } });   // поле целиком выделено — новое значение просто печатается поверх
  ["wpmove", "wpundo", "wpredo", "wpfill", "wpunplan", "wpdone0"].forEach(k => { const f = acts[k]; if (f) acts[k] = function () { if (locked()) { W.mm = false; lockHint(true); render(); return; } return f.apply(this, arguments); }; });
  ["wpxl", "wpxlx", "wpshare", "wpprint", "wpmove", "wpundo", "wpredo", "wpfill", "wphist", "wphdb", "wpfw", "wpbusy", "wpbusyx"].forEach(k => { const f = acts[k]; if (f) acts[k] = function () { W.mm = false; const m = document.querySelector(".wp-mm"); if (m) m.remove(); return f.apply(this, arguments); }; });
  (() => {   // выделение строк «Записей»: клик/протяжка по первой колонке, Shift — диапазон; Enter в поле категории применяет
    let dr = null, last = -1;
    const cell = ev => ev.target.closest && ev.target.closest("#wpr-out .wpa-rt td.sc");
    const setR = (i, v) => { const r = RCR[i]; if (!r) return; const k = rcId(r); if (v) RC.sel[k] = 1; else delete RC.sel[k]; };
    document.addEventListener("mousedown", ev => { if (ev.button !== 0) return; const c = cell(ev); if (!c) return; ev.preventDefault(); const i = +c.dataset.i, r = RCR[i]; if (!r) return;
      if (ev.shiftKey && last >= 0) { const v = !RC.sel[rcId(r)] ? true : true; for (let j = Math.min(i, last); j <= Math.max(i, last); j++) setR(j, v); dr = null; }
      else { const v = !RC.sel[rcId(r)]; setR(i, v); dr = { v, a: i, base: Object.assign({}, RC.sel) }; last = i; }
      rcSelPaint(); rcSelBarPaint(); });
    document.addEventListener("mouseover", ev => { if (!dr) return; const c = cell(ev) || (ev.target.closest && ev.target.closest("#wpr-out .wpa-rt tr[data-k]")); if (!c) return; const i = +(c.dataset.i != null ? c.dataset.i : c.dataset.k); if (isNaN(i)) return;
      RC.sel = Object.assign({}, dr.base); for (let j = Math.min(i, dr.a); j <= Math.max(i, dr.a); j++) setR(j, dr.v); rcSelPaint(); });
    document.addEventListener("mouseup", () => { if (dr) { dr = null; rcSelBarPaint(); } });
    document.addEventListener("keydown", ev => { if (ev.target.classList && ev.target.classList.contains("rc-in")) { if (ev.key === "Enter") { ev.preventDefault(); rcInCommit(ev.target); } else if (ev.key === "Escape") { render(); } return; } if (ev.key === "Enter" && ev.target.id === "wpr-sc") { ev.preventDefault(); rcSetCat(ev.target.value); } else if (ev.key === "Escape" && ev.target.id === "wpr-sc") { ev.target.blur(); } });
  })();
  document.addEventListener("click", ev => { if (W.mm && !ev.target.closest(".wp-mw")) { W.mm = false; const m = document.querySelector(".wp-mm"); if (m) m.remove(); } });

  /* --- заполнить неделю: прошлая неделя / факт прошлой недели / типичная неделя из истории --- */
  function freeSlotDay(d, du) { const occ = planAll(d).map(x => [x.s, x.e]).concat([LUNCH]).sort((a, b) => a[0] - b[0]); let st = WS(); for (const o of occ) if (st < o[1] && st + du > o[0]) st = Math.ceil(o[1] / STEP) * STEP; return st; }
  const mkQ = (o, d, s) => addTask({ title: o.title, note: o.note || "", category: o.category || null, est_minutes: o.d, list_id: copyList().id, due: d, plan_start: isoAt(d, clamp(Math.round(s), 0, 1440 - 5)) });
  function blocksOf(rows) { const bl = []; rows.slice().sort((a, b) => a.s - b.s).forEach(r => { const l = bl[bl.length - 1]; if (l && l.cat === r.cat && r.s - l.e <= 10) { l.e = Math.max(l.e, r.e); if (r.t && l.ns.indexOf(r.t) < 0) l.ns.push(r.t); } else bl.push({ s: r.s, e: r.e, cat: r.cat, ns: r.t ? [r.t] : [] }); }); return bl; }
  function fillWeek(kind) {
    const ds = days(), empty = ds.filter(d => !planOf(d).length); if (!empty.length) { toast("Все дни недели уже с планом — заполнять нечего"); return; }
    let n = 0;
    empty.forEach(d => {
      if (kind === "prev") planOf(addDays(d, -7)).forEach(x => { mkQ({ title: x.t.title, note: x.t.note, category: x.t.category, d: x.d }, d, x.s); n++; });
      else if (kind === "fact") blocksOf(factOf(addDays(d, -7)).map(x => ({ s: x.s, e: x.e, cat: x.cat || "", t: x.l && x.l.title || "" })).filter(r => wnrm(r.cat) !== "обед")).forEach(b => { if (b.e - b.s < 10) return; mkQ({ title: (b.cat || "Без категории") + (b.ns.length ? "__" + b.ns.slice(0, 3).join("; ").slice(0, 160) : ""), category: b.cat || null, d: b.e - b.s }, d, b.s); n++; });
      else { const w = (parseISO(d).getDay() + 6) % 7, STp = 30, S0 = WS(), E0 = 21 * 60, ns = Math.ceil((E0 - S0) / STp), sl = Array.from({ length: ns }, () => ({})), dd = []; for (let k = 1; k <= 8; k++) { const dk = addDays(d, -7 * k), r = factOf(dk); if (!r.length) continue; dd.push(dk); r.forEach(x => { const c = x.cat || ""; if (wnrm(c) === "обед") return; for (let q = Math.max(0, Math.floor((x.s - S0) / STp)); q < ns && S0 + q * STp < x.e; q++) { const ov = Math.min(x.e, S0 + (q + 1) * STp) - Math.max(x.s, S0 + q * STp); if (ov > 0) sl[q][c] = (sl[q][c] || 0) + ov; } }); }
        if (!dd.length) return; const out = []; sl.forEach((m, q) => { let b = null, bv = 0; Object.keys(m).forEach(c => { if (m[c] > bv) { bv = m[c]; b = c; } }); const st0 = S0 + q * STp; if (bv < dd.length * STp * 0.4 || (st0 >= LUNCH[0] && st0 < LUNCH[1])) b = null; const l = out[out.length - 1]; if (b != null && l && l.cat === b && l.e === st0) l.e = st0 + STp; else if (b != null) out.push({ cat: b, s: st0, e: st0 + STp }); });
        out.forEach(o => { mkQ({ title: o.cat || "Работа", category: o.cat || null, d: o.e - o.s }, d, o.s); n++; }); }
    });
    toast(n ? "Добавлено задач: " + n + " · Ctrl+Z — отмена" : "Нет данных для заполнения"); render();
  }
  window.addEventListener("keydown", ev => {
    if (!viewOn() || WZ.open || !(ev.ctrlKey || ev.metaKey) || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || ev.altKey) return;
    const k = ev.code;
    if (locked() && (k === "KeyZ" || k === "KeyY" || k === "KeyV")) { ev.preventDefault(); ev.stopImmediatePropagation(); lockHint(); return; }
    if (k === "KeyZ") { ev.preventDefault(); ev.stopImmediatePropagation(); ev.shiftKey ? uRedo() : uUndo(); }
    else if (k === "KeyY") { ev.preventDefault(); ev.stopImmediatePropagation(); uRedo(); }
    else if (k === "KeyC" && W.sel && S.tasks[W.sel]) { ev.preventDefault(); W.clip = W.sel; toast("Скопировано: " + tName(S.tasks[W.sel])); }
    else if (k === "KeyV" && W.clip && S.tasks[W.clip]) { ev.preventDefault(); ev.stopImmediatePropagation(); const src = S.tasks[W.clip], d = curDay(), du = src.est_minutes || 60; cloneTask(src, d, freeSlotDay(d, du), du); }
  }, true);
  document.addEventListener("change", ev => { if (!viewOn()) return; const t = ev.target; if (t.id === "wpa-df" || t.id === "wpa-dt") { if (t.id === "wpa-df") AN.cf = t.value || AN.cf; else AN.ct = t.value || AN.ct; if (AN.cf > AN.ct) { const x = AN.cf; AN.cf = AN.ct; AN.ct = x; } AN.p = "c"; render(); return; } if (t.id === "wpa-ca" || t.id === "wpa-cb") { if (t.id === "wpa-ca") AN.ca = t.value || AN.ca; else AN.cb = t.value || AN.cb; AN.cm = "c"; anSave(); render(); return; } if (t.dataset && t.dataset.nc != null) NC.sel[t.dataset.nc] = t.checked ? 1 : 0; else if (t.dataset && t.dataset.ncs != null) NC.ov[t.dataset.ncs] = t.value; });
  document.addEventListener("input", ev => { if (viewOn() && ev.target.id === "wpr-q") { RC.q = ev.target.value; RC.lim = 200; rcRefresh(); } });
  document.addEventListener("change", ev => { const t = ev.target; if (!viewOn() || !t || !t.id) return; if (t.id === "wpa-rn") { const v = parseInt(t.value, 10); if (v >= 3) { AN.rn = Math.min(260, v); AN.rf = AN.rt = ""; anSave(); render(); } } else if (t.id === "wpa-rf" || t.id === "wpa-rt") { AN[t.id === "wpa-rf" ? "rf" : "rt"] = t.value; if (AN.rf && AN.rt) { anSave(); render(); } } });
  document.addEventListener("keydown", ev => { if (ev.key !== "Escape" || !viewOn()) return; if (AN.big) { AN.big = null; render(); return; } if (!W.an || WZ.open || ev.defaultPrevented) return; const t = ev.target, tg = t && t.tagName; if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || (t && t.isContentEditable)) { if (t.blur) t.blur(); return; } if (document.querySelector(".pop,.bg-ov,#wz-ov,.dtp,.modal")) return; ev.preventDefault(); acts.wpan(); });
  document.addEventListener("change", ev => { if (viewOn() && ev.target.classList && ev.target.classList.contains("rsv-t")) { const R = rsvGet(ev.target.dataset.w); R[ev.target.dataset.f] = ev.target.value.trim(); rsvPush(ev.target.dataset.w); return; }
    if (!viewOn() || !ev.target.classList || !ev.target.classList.contains("wpa-g")) return; let g = {}; try { g = JSON.parse(anGet("goals", "{}")); } catch (e) {} const v = parseFloat(String(ev.target.value).replace(",", ".")); if (v > 0) g[ev.target.dataset.k] = v; else delete g[ev.target.dataset.k]; anSet("goals", JSON.stringify(g)); render(); });
  document.addEventListener("change", ev => { if (!viewOn() || !ev.target.id || ev.target.id.indexOf("wpr-") !== 0 || ev.target.id === "wpr-sc") return; const id = ev.target.id, v = ev.target.value;
    if (id === "wpr-f" || id === "wpr-to") { const [a, b] = anRange(AN.p, AN.sh); if (id === "wpr-f") AN.cf = v || a; else AN.ct = v || b; if (id === "wpr-f") AN.ct = AN.ct || b; else AN.cf = AN.cf || a; if (AN.cf > AN.ct) { const t = AN.cf; AN.cf = AN.ct; AN.ct = t; } AN.p = "c"; AN.sh = 0; render(); }
    else if (id === "wpr-q") { if (RC.q !== v) { RC.q = v; RC.lim = 200; render(); } } else if (id === "wpr-mn") { RC.mn = v; render(); } else if (id === "wpr-mx") { RC.mx = v; render(); } });
  document.addEventListener("input", ev => { if (viewOn() && ev.target.id === "wpa-q") { AN.q = ev.target.value; const [a, b] = anRange(AN.p, AN.sh), el = document.getElementById("wpa-rec"); if (el) el.innerHTML = anRec(anRows(a, b)); return; } });
  /* ===== Виджет «Сейчас по плану»: плавающее окошко (Document Picture-in-Picture) + напоминания о слотах ===== */
  const WG = Object.assign({ on: false, want: false, ns: true, pre: 5, ne: 5, snd: true, spk: false, idle: "free", ask: 15, cm: false, trm: 5, gp: 1010, ev: 1020, ids: 10 }, (() => { try { return JSON.parse(localStorage.getItem("mytasks_wpwg") || "{}") || {}; } catch (e) { return {}; } })());
  if (!WG.v2) { WG.v2 = 1; WG.ns = false; if (!+WG.trm && (+WG.ne || +WG.pre)) WG.trm = 5; }   // v517: одно предупреждение о смене дела вместо четырёх
  const wgSave = () => { try { localStorage.setItem("mytasks_wpwg", JSON.stringify(WG)); } catch (e) {} };
  let WGW = null, WGH = "";
  const wgOpened = () => !!(WGW && !WGW.closed);
  const wgNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
  function wgState() {
    const td = todayISO(), n = wgNow(); let cur = null, nxt = null;
    for (const id in S.tasks) { const t = S.tasks[id]; if (t.done || !t.plan_start || dayOf(t.plan_start) !== td) continue;
      const s = minOf(t.plan_start), e = Math.min(s + (t.est_minutes || 30), 1440);
      if (s <= n && n < e) { if (!cur || s > cur.s) cur = { t, s, e }; } else if (s > n) { if (!nxt || s < nxt.s) nxt = { t, s, e }; } }
    return { cur, nxt, n };
  }
  const wgDur = m => { m = Math.max(0, Math.ceil(m)); return m >= 60 ? Math.floor(m / 60) + " ч" + (m % 60 ? " " + m % 60 + " мин" : "") : m + " мин"; };
  function wgCat(t, nm) { const m = catMain(t); if (!m) return '<div class="ct" style="color:#c98500">⚠ без категории (выбери в карточке задачи)</div>'; return wnrm(m.name) === wnrm(nm || "") ? "" : '<div class="ct"><b>' + esc(m.name) + "</b></div>"; }
  const wgTag = t => { const m = catMain(t); return m && m.grp ? ' <span class="tg">' + esc(m.grp) + "</span>" : ""; };
  const wgAhk = t => { const m = catMain(t); return m ? m.name + " | " + m.grp + " | " + (t.title || "") : ""; };   // как в Excel: «Задача | Тип задачи | описание»

  /* --- «Как делать»: текст и до 2 скриншотов к делу (по короткому названию или категории). Правка — в мастере, показ — в виджете.
         Хранение: user_settings key «howto:<ключ>» {t, im:[dataURL], at} + localStorage mytasks_howto --- */
  const HW = { d: {}, ok: 0, o: false };
  const hwNk = x => { x = String(x || ""); const i = x.indexOf("__"); if (i > 0) x = x.slice(0, i); return x.split("\n")[0].toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim().slice(0, 80); };
  const hwLoad = () => { try { HW.d = JSON.parse(localStorage.getItem("mytasks_howto") || "{}") || {}; } catch (e) { HW.d = {}; } };
  const hwSaveL = () => { try { localStorage.setItem("mytasks_howto", JSON.stringify(HW.d)); return true; } catch (e) { toast("Скриншоты не поместились в память браузера — убери лишние"); return false; } };
  hwLoad();
  async function hwPull() { ckPull(); const c = sb(); if (!c || !S.user) return; try { const r = await c.from("user_settings").select("key,data").eq("user_id", S.user.id).like("key", "howto:%"); if (r.error || !r.data) return; let ch = false; r.data.forEach(x => { const k = x.key.slice(6), l = HW.d[k]; if (x.data && (!l || (x.data.at || 0) > (l.at || 0))) { HW.d[k] = x.data; ch = true; } }); if (ch) { hwSaveL(); WGH = ""; try { wgDraw(); } catch (e) {} } } catch (e) {} }
  async function hwPush(k) { const c = sb(); if (!c || !S.user) return false; try { const v = HW.d[k]; const r = v ? await c.from("user_settings").upsert({ user_id: S.user.id, key: "howto:" + k, data: v, updated_at: nowStr() }, { onConflict: "user_id,key" }) : await c.from("user_settings").delete().eq("user_id", S.user.id).eq("key", "howto:" + k); return !r.error; } catch (e) { return false; } }
  const hwKey = (t, cat) => { const a = hwNk(t); if (a && HW.d[a]) return a; const b = hwNk(cat); return b && HW.d[b] ? b : ""; };
  const hwOf = t => { const k = hwKey(t && t.title, t && t.category); return k ? HW.d[k] : null; };
  const hwHas = (t, cat) => !!hwKey(t, cat);
  function hwShrink(file) { return new Promise(res => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); const k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); let q = .82, d = c.toDataURL("image/jpeg", q); while (d.length > 330000 && q > .4) { q -= .1; d = c.toDataURL("image/jpeg", q); } res(d); }; im.onerror = () => { URL.revokeObjectURL(u); res(""); }; im.src = u; }); }
  async function hwAdd(files) { const H = WZ.hw; if (!H) return; hwSync(); for (const f of files) { if (!/^image\//.test(f.type)) { toast("Нужна картинка"); continue; } if (H.im.length >= 2) { toast("Не больше двух скриншотов"); break; } const d = await hwShrink(f); if (d) H.im.push(d); } wzDraw(); }
  function hwSync() { const H = WZ.hw, ta = document.getElementById("wz-hwt"); if (H && ta) H.v = ta.value; if (H) document.querySelectorAll("#wz-ov .wz-ckt").forEach(e => { const it = H.ck[+e.dataset.i]; if (it) it.t = e.value; }); }
  function wzHwHTML() {
    const H = WZ.hw; if (!H) return "";
    const th = H.im.map((d, i) => '<span class="wz-hwi"><img src="' + d + '" alt="скриншот ' + (i + 1) + '"><button type="button" class="wz-x" data-z="hwi" data-i="' + i + '" title="Убрать скриншот">✕</button></span>').join("");
    return '<div class="wz-pp"><div class="wz-ckm" style="width:min(640px,94%)" role="dialog" aria-label="Чек-лист и как делать"><b style="font-size:16px">' + esc(H.t) + '</b><div class="wz-n" style="margin:4px 0 10px">Покажется в виджете, когда это дело стоит «сейчас». Подходит ко всем делам с таким названием или категорией.</div>'
      + '<div class="wz-ckh">Чек-лист <small>Enter — следующий пункт</small></div>' + ckEdHTML(H) + '<div class="wz-ckh">Как делать <small>пояснение и скриншоты, по желанию</small></div>'
      + '<textarea id="wz-hwt" class="wz-in" rows="3" style="width:100%;box-sizing:border-box;resize:vertical" placeholder="Что и в каком порядке делать…">' + esc(H.v) + '</textarea>'
      + '<div class="wz-hwz" id="wz-hwz"><div class="wz-hwl">' + th + (H.im.length < 2 ? '<span class="wz-n">Ctrl+V — вставить скриншот, перетащи картинку сюда или <button type="button" class="wz-b wz-hwb" data-z="hwf">выбрать файл</button> (до 2)</span>' : "") + '</div><input type="file" id="wz-hwfile" accept="image/*" multiple hidden></div>'
      + '<div class="wz-bt"><button type="button" class="wz-b p" data-z="hwS">Сохранить</button>' + (H.had ? '<button type="button" class="wz-b" data-z="hwD">Удалить пояснение и скриншоты</button>' : "") + '<button type="button" class="wz-b" data-z="hwx">Отмена</button></div></div></div>';
  }
  const hwEsc = x => esc(x).replace(/\n/g, "<br>");
  function wgHow(t) { const h = t && hwOf(t); if (!h) return ""; const n = (h.im || []).length; return '<div class="hw"><button data-g="how" title="Подсказка, как делать это дело">📎 Как делать ' + (HW.o ? "▴" : "▾") + "</button>" + (HW.o ? '<div class="hwb">' + (h.t ? "<div>" + hwEsc(h.t) + "</div>" : "") + (n ? '<div class="hwm">' + h.im.map((d, i) => '<img src="' + d + '" data-g="hwimg" data-i="' + i + '" title="Нажми — крупно">').join("") + "</div>" : "") + "</div>" : "") + "</div>"; }
  const wgHwBig = (d, src) => { const el = d.createElement("div"); el.id = "hw-big"; el.style.cssText = "position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.82);overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:8px;box-sizing:border-box;cursor:zoom-out"; el.innerHTML = '<img src="' + src + '" style="max-width:100%;height:auto;border-radius:6px">'; const kd = ev => { if (ev.key === "Escape") { ev.preventDefault(); el.remove(); } if (!el.isConnected) d.removeEventListener("keydown", kd, true); }; el.onclick = () => { el.remove(); d.removeEventListener("keydown", kd, true); }; d.addEventListener("keydown", kd, true); d.body.appendChild(el); };
  function wgDet(t) { const x = String(t.title || ""), i = x.indexOf("__"); let d = i > 0 ? x.slice(i + 2) : x.split("\n").slice(1).join(" "); d = d.replace(/^_+/, "").replace(/\s+/g, " ").trim(); const n = String(t.note || "").replace(/\s+/g, " ").trim(); if (n) d = d ? d + " — " + n : n; return d; }
  /* --- чек-листы дел: пункты с повтором (раз в неделю / каждый день / по дням / разовый), отметки из виджета, отчёт в «План ↔ факт».
         Ключ тот же, что у «Как делать» (короткое название дела или категория). user_settings «chk:<ключ>» {items, iat, done} + localStorage mytasks_chk.
         done["id@период"] = +время отметки или −время снятия: при слиянии двух устройств по каждой отметке побеждает свежая --- */
  const CK = { d: {}, at: 0, q: {} };
  try { CK.d = JSON.parse(localStorage.getItem("mytasks_chk") || "{}") || {}; } catch (e) { CK.d = {}; }
  const ckSaveL = () => { try { localStorage.setItem("mytasks_chk", JSON.stringify(CK.d)); return true; } catch (e) { toast("Чек-лист не поместился в память браузера"); return false; } };
  const ckStable = o => Array.isArray(o) ? "[" + o.map(ckStable).join(",") + "]" : o && typeof o === "object" ? "{" + Object.keys(o).sort().map(k => k + ":" + ckStable(o[k])).join(",") + "}" : JSON.stringify(o);
  function ckMerge(a, b) { if (!a) return b; if (!b) return a; const base = (a.iat || 0) >= (b.iat || 0) ? a : b, done = Object.assign({}, a.done); Object.keys(b.done || {}).forEach(k => { if (done[k] == null || Math.abs(b.done[k]) > Math.abs(done[k])) done[k] = b.done[k]; }); return { items: base.items || [], iat: base.iat || 0, done }; }
  async function ckPut(c, k, v) { const r = await c.from("user_settings").upsert({ user_id: S.user.id, key: "chk:" + k, data: v, updated_at: nowStr() }, { onConflict: "user_id,key" }); return !r.error; }
  function ckSync(k) {   /* по очереди для каждого дела: прочитать с сервера, объединить, записать */
    const run = async () => { const c = sb(); if (!c || !S.user) return false; try { const r = await c.from("user_settings").select("data").eq("user_id", S.user.id).eq("key", "chk:" + k); if (r.error) return false; const srv = r.data && r.data[0] && r.data[0].data, m = ckMerge(CK.d[k], srv); if (!m) return true; CK.d[k] = m; ckSaveL(); return srv && ckStable(srv) === ckStable(m) ? true : await ckPut(c, k, m); } catch (e) { return false; } };
    return (CK.q[k] = (CK.q[k] || Promise.resolve()).then(run, run));
  }
  async function ckPull() {
    const c = sb(); if (!c || !S.user) return; CK.at = Date.now();
    try { const r = await c.from("user_settings").select("key,data").eq("user_id", S.user.id).like("key", "chk:%"); if (r.error || !r.data) return; const was = ckStable(CK.d), seen = {};
      r.data.forEach(x => { const k = x.key.slice(4); seen[k] = 1; const m = ckMerge(CK.d[k], x.data); if (!m) return; CK.d[k] = m; if (ckStable(m) !== ckStable(x.data)) ckSync(k); });
      Object.keys(CK.d).forEach(k => { if (!seen[k]) ckSync(k); });
      if (ckStable(CK.d) !== was) { ckSaveL(); WGH = ""; try { wgDraw(); } catch (e) {} try { if (WZ.open && !WZ.hw) wzDraw(); else if (W.an) render(); } catch (e) {} } } catch (e) {}
  }
  const ckWd = d => parseISO(d).getDay();
  const ckFits = (it, d) => { const w = wkMon(d); if (it.del && w >= it.del) return false; if (it.r === "1") return it.wk === w; if (it.r === "w") return !it.from || wkMon(it.from) <= w; if (it.from && it.from > d) return false; return it.r !== "days" || (it.days || []).includes(ckWd(d)); };
  const ckItems = (k, d) => (CK.d[k] && CK.d[k].items || []).filter(it => ckFits(it, d));
  const ckPer = (it, d) => it.r === "w" || it.r === "1" ? wkMon(d) : d;
  const ckDone = (k, it, d) => ((CK.d[k] && CK.d[k].done || {})[it.id + "@" + ckPer(it, d)] || 0) > 0;
  const ckHas = k => !!(CK.d[k] && (CK.d[k].items || []).some(it => !it.del));
  const ckKey = (t, cat) => { const a = hwNk(t); if (a && ckHas(a)) return a; const b = hwNk(cat); return b && ckHas(b) ? b : ""; };
  const ckKeyT = t => { if (!t) return ""; const m = catMain(t); return ckKey(t.title, m ? m.name : t.category); };
  const ckCount = (k, d) => { const L = ckItems(k, d); return { n: L.length, x: L.filter(it => ckDone(k, it, d)).length, L }; };
  function ckTick(k, id, d) {
    const rec = CK.d[k], it = rec && (rec.items || []).find(x => x.id === id); if (!it) return;
    rec.done = rec.done || {}; rec.done[id + "@" + ckPer(it, d)] = (ckDone(k, it, d) ? -1 : 1) * Date.now(); ckSaveL();
    ckSync(k).then(ok => { if (!ok && sb() && S.user) toast("Отметка сохранена здесь, на сервер уйдёт позже"); });
  }
  /* ---- в виджете ---- */
  let CKO = true, CKX = "";
  const CKBOX = on => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"' + (on ? ' fill="currentColor"' : "") + "/>" + (on ? '<path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2.4"/>' : "") + "</svg>";
  const ckRows = (k, d, L) => '<div class="ck-l">' + L.map(it => { const on = ckDone(k, it, d), tag = it.r === "1" ? "разовый" : it.r === "w" ? "" : it.r === "d" ? "каждый день" : (it.days || []).map(n => CKDN[n]).join(", "); return '<button type="button" class="ck-i' + (on ? " on" : "") + '" data-g="ck" data-k="' + esc(k) + '" data-id="' + esc(it.id) + '" data-d="' + d + '" aria-pressed="' + on + '" title="' + (on ? "Отмечено. Нажми, чтобы снять" : "Отметить сделанным") + '">' + CKBOX(on) + "<span>" + esc(it.t) + "</span>" + (tag ? "<em>" + tag + "</em>" : "") + "</button>"; }).join("") + "</div>";
  function wgCk(t, d) {
    const k = ckKeyT(t); if (!k) return ""; const c = ckCount(k, d); if (!c.n) return "";
    return '<div class="ck"><button type="button" class="ck-h" data-g="ckt" aria-expanded="' + CKO + '" title="' + (CKO ? "Свернуть список" : "Показать список") + '"><b>Чек-лист</b><span class="' + (c.x === c.n ? "all" : "") + '">' + (c.x === c.n ? "всё сделано" : c.x + " из " + c.n) + " " + (CKO ? "▴" : "▾") + '</span></button><div class="ck-b"><i style="width:' + Math.round(c.x / c.n * 100) + '%"></i></div>' + (CKO ? ckRows(k, d, c.L) : "") + "</div>";
  }
  /* что осталось не отмеченным в уже начавшихся (сегодня) или в прошлых делах дня — чтобы пункт не пропал, когда плашка кончилась */
  function wgCkRest(d, curT) {
    const td = todayISO(), now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), cur = curT ? ckKeyT(curT) : "", seen = {}; let h = "";
    planOf(d).slice().sort((a, b) => a.s - b.s).forEach(x => {
      if (d === td && x.s > nm) return; const k = ckKeyT(x.t); if (!k || k === cur || seen[k]) return; seen[k] = 1;
      const c = ckCount(k, d), op = CKX === k + "|" + d; if (!c.n || (c.x === c.n && !op)) return;
      h += '<div class="ck"><button type="button" class="ck-h" data-g="ckx" data-k="' + esc(k + "|" + d) + '" aria-expanded="' + op + '" title="' + esc(tName(x.t)) + '"><b>' + esc(tName(x.t)) + "</b><span>" + (c.x === c.n ? "всё сделано" : "осталось " + (c.n - c.x) + " из " + c.n) + " " + (op ? "▴" : "▾") + "</span></button>" + (op ? ckRows(k, d, c.L) : "") + "</div>";
    });
    return h ? '<div class="ck-r"><small>' + (d === td ? "Не отмечено в прошедших делах" : "Не отмечено за этот день") + "</small>" + h + "</div>" : "";
  }
  const CKWCSS = "#wg .ck{margin:4px 0 2px;flex:none}#wg .ck-h{display:flex;align-items:center;gap:8px;width:100%;font:inherit;font-size:13px;padding:3px 0;border:0;background:transparent;color:var(--tx);cursor:pointer;text-align:left}#wg .ck-h b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#wg .ck-h span{color:var(--sub);white-space:nowrap;font-size:12.5px}#wg .ck-h span.all{color:#1f9d6b;font-weight:600}#wg .ck-b{height:4px;border-radius:3px;background:var(--ln);overflow:hidden;margin-bottom:2px}#wg .ck-b i{display:block;height:100%;background:#1f9d6b;transition:width .2s}#wg .ck-l{display:flex;flex-direction:column;max-height:178px;overflow:auto}#wg .ck-i{display:flex;align-items:flex-start;gap:8px;width:100%;flex:none;font:inherit;font-size:13px;line-height:1.3;padding:5px 2px;border:0;border-bottom:1px solid var(--ln);background:transparent;color:var(--tx);cursor:pointer;text-align:left}#wg .ck-i:last-child{border-bottom:0}#wg .ck-i:hover{background:color-mix(in srgb,var(--acc) 10%,transparent)}#wg .ck-i svg{flex:none;color:var(--sub)}#wg .ck-i span{flex:1;min-width:0;overflow-wrap:anywhere}#wg .ck-i em{font-style:normal;font-size:11px;color:var(--sub);white-space:nowrap}#wg .ck-i.on svg{color:#1f9d6b}#wg .ck-i.on span{color:var(--sub);text-decoration:line-through}#wg .ck-r{margin:4px 0;flex:none}#wg .ck-r>small{font-size:11px;color:var(--sub)}#wg .ck-r .ck{margin:0}#wg .cp button.ckn{font-weight:600;padding:2px 7px}#wg .cp button.ckn.all{color:#1f9d6b}";
  /* ---- редактор в мастере ---- */
  const CKDN = ["", "Пн", "Вт", "Ср", "Чт", "Пт"];
  const ckNew = () => ({ id: newId(), t: "", r: "w", days: [] });
  function ckOpenEd(title, cat) {
    const k0 = hwNk(title), k1 = hwNk(cat); if (!k0) { toast("У дела нет названия"); return false; }
    const hk = HW.d[k0] || !HW.d[k1] ? k0 : k1, o = HW.d[hk], k = ckHas(k0) || !ckHas(k1) ? k0 : k1;
    let on = []; try { const L = wzLayout(); days().slice(0, 5).forEach(d => { if ((L.days[d].sl || []).some(x => hwNk(x.t) === k || hwNk(x.cat) === k)) on.push(ckWd(d)); }); } catch (e) {}
    const ck = (CK.d[k] && CK.d[k].items || []).filter(it => !it.del && (it.r !== "1" || it.wk === W.mon)).map(it => Object.assign({}, it, { days: (it.days || []).slice() }));
    WZ.hw = { k: hk, ck0: k, t: title, v: o ? o.t || "" : "", im: o && o.im ? o.im.slice() : [], had: !!o, ck: ck.length ? ck : [ckNew()], on, wk: W.mon };
    return true;
  }
  function ckFocus(i) { const e = document.querySelectorAll("#wz-ov .wz-ckt")[i]; if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }
  function ckMove(i, j) { const H = WZ.hw; if (!H || j < 0 || j >= H.ck.length || i === j) return; const x = H.ck.splice(i, 1)[0]; H.ck.splice(j, 0, x); wzDraw(); }
  function ckEdHTML(H) {
    const OPT = [["w", "Раз в неделю"], ["d", "Каждый день"], ["days", "По дням"], ["1", "Только эта неделя"]];
    return '<div class="wz-ckl">' + H.ck.map((it, i) => {
      const miss = it.r === "days" && H.on.length ? (it.days || []).filter(n => !H.on.includes(n)) : [];
      return '<div class="wz-ckr" data-i="' + i + '"><span class="wz-ckg" draggable="true" title="Перетащи, чтобы поменять порядок (или Alt + ↑↓)" aria-hidden="true">⠿</span><input class="wz-in wz-ckt" data-i="' + i + '" value="' + esc(it.t) + '" placeholder="Что сделать…" aria-label="Пункт ' + (i + 1) + '" maxlength="300"><select class="wz-in wz-cks" data-i="' + i + '" aria-label="Как часто">' + OPT.map(o => '<option value="' + o[0] + '"' + (it.r === o[0] ? " selected" : "") + ">" + o[1] + "</option>").join("") + '</select><button type="button" class="wz-x" data-z="ckDel" data-i="' + i + '" title="Убрать пункт" aria-label="Убрать пункт">✕</button>'
        + (it.r === "days" ? '<div class="wz-ckd">' + [1, 2, 3, 4, 5].map(n => '<button type="button" class="' + ((it.days || []).includes(n) ? "on" : "") + (H.on.length && !H.on.includes(n) ? " no" : "") + '" aria-pressed="' + (it.days || []).includes(n) + '" data-z="ckDay" data-i="' + i + '" data-v="' + n + '" title="' + (H.on.length && !H.on.includes(n) ? "В этот день дело в плане не стоит" : "") + '">' + CKDN[n] + "</button>").join("") + (!(it.days || []).length ? "<em>Выбери дни, иначе будет раз в неделю</em>" : miss.length ? "<em>⚠ " + miss.map(n => CKDN[n]).join(", ") + ": дела в плане нет, пункт не покажется</em>" : "") + "</div>" : "") + "</div>";
    }).join("") + '<button type="button" class="wz-lk" data-z="ckAdd">+ пункт</button></div>';
  }
  function ckSaveEd(H) {
    const k = H.ck0, old = CK.d[k] || { items: [], iat: 0, done: {} }, td = todayISO();
    const list = H.ck.filter(x => String(x.t || "").trim()).map(x => { const it = { id: x.id, t: x.t.trim(), r: x.r === "days" && !(x.days || []).length ? "w" : x.r, from: x.from || td }; if (it.r === "days") it.days = x.days.slice().sort(); if (it.r === "1") it.wk = x.wk || H.wk; return it; });
    const ids = {}; list.forEach(x => { ids[x.id] = 1; });
    const keep = (old.items || []).filter(x => !ids[x.id]).map(x => x.del || (x.r === "1" && x.wk !== H.wk) ? x : Object.assign({}, x, { del: wkMon(td) }));
    const items = list.concat(keep); if (ckStable(items) === ckStable(old.items || [])) return false; if (!items.length) return false;
    CK.d[k] = { items, iat: Date.now(), done: old.done || {} }; ckSaveL(); ckSync(k).then(ok => { if (!ok) toast("Чек-лист сохранён в этом браузере, на сервер уйдёт позже"); }); return true;
  }
  /* ---- отчёт: считаются только те периоды, когда дело стояло в плане (или пункт отмечен) ---- */
  function ckReport(a, b) {
    const td = todayISO(), last = b < td ? b : td, now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), R = {};
    const add = (k, it, d, name) => { const D = R[k] || (R[k] = { k, name: name || k, it: {} }); if (name) D.name = name; const I = D.it[it.id] || (D.it[it.id] = { it, per: {} }); I.per[ckPer(it, d)] = ckDone(k, it, d); };
    for (let d = a, g = 0; d <= last && g++ < 400; d = addDays(d, 1)) planOf(d).forEach(x => { if (d === td && x.s > nm) return; const k = ckKeyT(x.t); if (k) ckItems(k, d).forEach(it => add(k, it, d, tName(x.t))); });
    Object.keys(CK.d).forEach(k => { const rec = CK.d[k]; Object.keys(rec.done || {}).forEach(q => { if (rec.done[q] <= 0) return; const i = q.lastIndexOf("@"), id = q.slice(0, i), per = q.slice(i + 1), it = (rec.items || []).find(x => x.id === id); if (!it) return; const wk = it.r === "w" || it.r === "1"; if (per > last || per < (wk ? wkMon(a) : a) || (it.del && wkMon(per) >= it.del)) return; add(k, it, per); }); });
    return Object.values(R);
  }
  function ckCard(a, b) {
    const R = ckReport(a, b); if (!R.length) return ""; let T = 0, X1 = 0;
    const body = R.map(D => {
      let n = 0, x = 0; const miss = [];
      const order = (CK.d[D.k].items || []).map(i => i.id);
      Object.keys(D.it).sort((p, q) => order.indexOf(p) - order.indexOf(q)).forEach(id => { const I = D.it[id], P = Object.keys(I.per).sort(), no = P.filter(p => !I.per[p]); n += P.length; x += P.length - no.length; if (!no.length) return;
        const wk = I.it.r === "w" || I.it.r === "1", dl = p => { const d = parseISO(p); return WDSH[d.getDay()] + " " + d.getDate() + "." + pad2(d.getMonth() + 1); };
        miss.push("<li>" + esc(I.it.t) + "<em>" + (wk ? (P.length > 1 ? "не отмечено " + no.length + " " + pw(no.length, "неделю", "недели", "недель") + " из " + P.length : "не отмечено") : "не отмечено: " + no.slice(0, 6).map(dl).join(", ") + (no.length > 6 ? " и ещё " + (no.length - 6) : "")) + "</em></li>"); });
      T += n; X1 += x;
      return '<div class="ck-a"><div class="ck-ah"><b>' + esc(D.name) + '</b><span class="ck-ab"><i style="width:' + (n ? Math.round(x / n * 100) : 0) + '%"></i></span><span>' + x + " из " + n + "</span></div>" + (miss.length ? "<ul>" + miss.join("") + "</ul>" : '<div class="ck-ok">Всё отмечено</div>') + "</div>";
    }).join("");
    return '<style>.ck-a{padding:8px 0;border-top:1px solid rgba(128,128,128,.2)}.ck-a:first-of-type{border-top:0}.ck-ah{display:flex;align-items:center;gap:10px}.ck-ah b{flex:1;min-width:0}.ck-ab{width:120px;height:6px;border-radius:4px;background:rgba(128,128,128,.22);overflow:hidden;flex:none}.ck-ab i{display:block;height:100%;background:#1f9d6b}.ck-a ul{margin:6px 0 0;padding-left:18px}.ck-a li{margin:2px 0}.ck-a li em{font-style:normal;opacity:.65;margin-left:8px;font-size:12.5px}.ck-ok{color:#1f9d6b;font-size:12.5px;margin-top:4px}</style><div class="wpa-card"><h4>Чек-листы <small>отмечено ' + X1 + " из " + T + "</small></h4>" + body + '<div class="wpa-n" style="margin-top:6px">Считаются дни и недели, когда дело стояло в плане. Отмечаются пункты в виджете.</div></div>';
  }
  function wgBody(st) {
    const c = st.cur, x = st.nxt, nxl = x ? '<div class="nx">Дальше: <b>' + hh(x.s) + "</b> " + esc(tName(x.t)) + (roomFor(x.t) ? " · 🚪 " + esc(roomFor(x.t)) : "") + "</div>" : '<div class="nx">Дальше задач на сегодня нет</div>';
    if (c) { const tot = c.e - c.s, pc = Math.min(100, Math.max(0, Math.round((st.n - c.s) / tot * 100))), col = colorOf(c.t);
      return '<div class="lb" style="color:' + col + '">СЕЙЧАС</div><div class="tr"><div class="ti" title="' + esc(c.t.title || "") + '">' + esc(tName(c.t)) + '</div>' + wgTag(c.t) + '</div><div class="tm">' + hh(c.s) + "–" + hh(c.e) + " · осталось <b>" + wgDur(c.e - st.n) + '</b>' + (roomFor(c.t) ? " · 🚪 " + esc(roomFor(c.t)) : "") + '</div>' + wgCat(c.t, tName(c.t)) + (wgDet(c.t) ? '<div class="dt" title="' + esc(wgDet(c.t)) + '">' + esc(wgDet(c.t)) + "</div>" : "") + wgHow(c.t) + wgCk(c.t, todayISO()) + '<div class="bar"><i style="width:' + pc + "%;background:" + col + '"></i></div>' + nxl; }
    if (WG.idle === "next" && x) return '<div class="lb">ДАЛЬШЕ</div><div class="ti">' + esc(tName(x.t)) + '</div><div class="tm">в <b>' + hh(x.s) + "</b> · через " + wgDur(x.s - st.n) + " · " + wgDur(x.e - x.s) + "</div>";
    if (WG.idle === "none") return '<div class="lb">СЕЙЧАС</div><div class="ti">—</div>' + nxl;
    return '<div class="lb">СВОБОДНО</div><div class="ti">' + (x ? "до " + hh(x.s) + " (" + wgDur(x.s - st.n) + ")" : "на сегодня задач в плане больше нет") + "</div>" + (x ? nxl : "");
  }
  /* --- таймер «с последней засечки» и запись «что делал» (замена тикания в AHK) --- */
  let WGF = null;
  const wgLastEnd = () => { let b = null; const td = todayISO(); for (const id in S.time_log) { const l = S.time_log[id]; if (l.kind === "p" || !wkLog(l) || !l.end_at || dayOf(l.end_at) !== td) continue; if (!b || l.end_at > b) b = l.end_at; } return b; };
  /* после конца рабочего дня таймер не тикает, пока нет новой засечки/записи позже конца дня */
  const wgWk = d => dayOff(d || todayISO());   // суббота/воскресенье: норма, пропуски и «пора записать» не считаются
  const wgOff = () => { const n = new Date(); if (wgWk()) return !wgLastEnd(); return n.getHours() * 60 + n.getMinutes() >= WE() && wgMarkMs() < new Date(isoAt(todayISO(), WE())).getTime(); };
  function wgMarkMs() { let m = 0; const le = wgLastEnd(); if (le) m = Date.parse(le); try { const o = JSON.parse(localStorage.getItem("mytasks_wpmark") || "null"); if (o && o.d === todayISO() && o.t > m) m = o.t; } catch (e) {} if (!m) m = Math.min(new Date(isoAt(todayISO(), 480)).getTime(), Date.now() - 60000); return m; }
  function wgMarkSet(ms) { try { localStorage.setItem("mytasks_wpmark", JSON.stringify({ d: todayISO(), t: ms })); } catch (e) {} }
  const wgHM = ms => { const d = new Date(ms); return hh(d.getHours() * 60 + d.getMinutes()); };
  const wgClk = ms => { const q = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(q / 3600), m = Math.floor(q % 3600 / 60); return (h ? h + ":" + pad2(m) : m) + ":" + pad2(q % 60); };
  /* ---- «то же» / полоска дня / новое дело / офлайн-индикатор ---- */
  const wgLast = () => { let b = null; const td = todayISO(); for (const id in S.time_log) { const l = S.time_log[id]; if (l.kind === "p" || !wkLog(l) || !l.title || !l.end_at || dayOf(l.end_at) !== td || (l.wcat && (catGroup(l.wcat) === "Обед" || isAbs(l.wcat)))) continue; if (!b || l.end_at > b.end_at) b = l; } return b; };
  function wgSame() {
    const l = wgLast(), m = wgMarkMs(), n = Date.now();
    if (!l) { toast("Сегодня ещё нет записей — внеси первую через «Засечку»"); return; }
    if (n - m < 60000) { toast("С прошлой записи прошло меньше минуты"); return; }
    if (wgFLunch({ start: m, end: n, day: "" })) { wgForm(true); toast("В этом отрезке обед — проверь и запиши"); return; }
    addLog({ title: l.title, note: "", start_at: new Date(m).toISOString(), end_at: new Date(n).toISOString(), wcat: l.wcat || null, task_id: l.task_id || null });
    wgMarkSet(n); toast("Записано то же: " + l.title + " · " + wgDur(Math.round((n - m) / 60000))); render(); wgDraw();
  }
  const wgGrpCol = c => { const g = c ? catGroup(c) : ""; return g === "Обязательные" ? "#4a8fe0" : g === "Резервные" ? "#e0902b" : g === "Обед" ? "#8aa59a" : "#7b8794"; };
  /* резерв «на отвлечения»: свободное время плана (окно − обед − плановые слоты) против времени вне плана (факт сверх планового объёма по категориям; порядок внутри дня/недели неважен) */
  let WGBC = { k: "", v: null };
  function wgBudFree(day) {
    const ws = WS(), we = WE(), busy = new Uint8Array(1441); for (let m = LUNCH[0]; m < LUNCH[1]; m++) busy[m] = 1;
    const pl = planOf(day), pc = {}, op = {}; pl.forEach(x => { for (let m = Math.max(ws, x.s); m < Math.min(we, x.e); m++) busy[m] = 1; const cm = catMain(x.t), k = wnrm(cm ? cm.name : "?"); pc[k] = (pc[k] || 0) + x.d; if (!x.t.done) op[k] = 1; });
    let free = 0; for (let m = ws; m < we; m++) if (!busy[m]) free++; return { free: pl.length && !dayOff(day) ? free : 0, pc, op, none: !pl.length };
  }
  function wgBudFact(day) { const fc = {}; factOf(day).filter(isWk).filter(noLunch).forEach(r => { const k = wnrm(r.cat || "?"); fc[k] = (fc[k] || 0) + r.d; }); return fc; }
  /* вне плана = перерасход по категориям; недобор возвращается в резерв, только если задачи категории закрыты (или период уже прошёл) */
  function wgNet(fc, pc, op, past) { let sp = 0, cr = 0; Object.keys(fc).forEach(k => { const d = fc[k] - (pc[k] || 0); if (d > 0) sp += d; }); Object.keys(pc).forEach(k => { const d = (fc[k] || 0) - pc[k]; if (d < 0 && (past || !op[k])) cr -= d; }); return Math.max(0, sp - cr); }
  function wgBud(day) {
    const key = day + "|" + Math.floor(Date.now() / 15000) + "|" + Object.keys(S.time_log).length + "|" + Object.keys(S.tasks).length + "|" + Object.values(S.tasks).filter(t => t.done && t.plan_start).length; if (WGBC.k === key) return WGBC.v;
    const D = wgBudFree(day), fc = wgBudFact(day); const sp = wgNet(fc, D.pc, D.op, day < todayISO());
    const mon = wkMon(day), wp = {}, wf = {}, wo = {}; let wfree = 0, wsp = 0, wl = todayISO();
    for (let i = 0; i < 5; i++) { const d = addDays(mon, i), B = wgBudFree(d); wfree += B.free; Object.keys(B.pc).forEach(k => { wp[k] = (wp[k] || 0) + B.pc[k]; }); Object.keys(B.op).forEach(k => { wo[k] = 1; }); if (d <= wl) { const f = wgBudFact(d); Object.keys(f).forEach(k => { wf[k] = (wf[k] || 0) + f[k]; }); } }
    wsp = wgNet(wf, wp, wo, addDays(mon, 4) < wl);
    const v = { free: D.free, sp, wfree, wsp, none: D.none }; WGBC = { k: key, v }; return v;
  }
  function wgBudHTML(day, cp) {
    let b; try { b = wgBud(day); } catch (e) { return ""; } if (b.none || !b.wfree) return "";
    const t = m => Math.floor(Math.abs(m) / 60) + ":" + pad2(Math.round(Math.abs(m) % 60)), r = b.free > 0 ? b.sp / b.free : (b.sp > 0 ? 9 : 0), col = r >= 1 ? "#d93636" : r >= 0.8 ? "#e0a100" : "#2f9e5f", left = b.free - b.sp, w = Math.min(100, Math.round(r * 100));
    const rw = b.wfree > 0 ? b.wsp / b.wfree : (b.wsp > 0 ? 9 : 0), wl = b.wfree - b.wsp, wcol = rw >= 1 ? "#d93636" : rw >= 0.8 ? "#e0a100" : "#2f9e5f";
    const tip = "Резерв на отвлечения\nДень: ушло вне плана " + t(b.sp) + " из " + t(b.free) + "\nНеделя: ушло " + t(b.wsp) + " из " + t(b.wfree) + (wl >= 0 ? ", осталось " + t(wl) : ", перебор " + t(wl));
    if (cp) return '<div class="bdc" title="' + tip + '"><div class="bb"><i style="width:' + w + "%;background:" + col + '"></i></div><span style="color:' + col + '">' + (left >= 0 ? "резерв " + t(left) : "лимит −" + t(left)) + "</span></div>";
    const dtx = left >= 0 ? "осталось " + t(left) + " из " + t(b.free) : "ушло " + t(b.sp) + " при лимите " + t(b.free) + " (+" + t(left) + ")", wk = wl >= 0 ? "осталось " + t(wl) + " из " + t(b.wfree) : "ушло " + t(b.wsp) + " при лимите " + t(b.wfree) + " (+" + t(wl) + ")";
    return '<div class="bd" title="' + tip + '"><div class="bt"><span>Резерв дня</span><b style="color:' + col + '">' + dtx + '</b></div><div class="bb"><i style="width:' + w + "%;background:" + col + '"></i></div>'
      + (r >= 1 ? '<div class="bx">Лимит выбран — работаем строго по плану. Всё новое — в «Работа», планируем отдельно.</div>' : "")
      + (rw >= 0.8 ? '<div class="bt bw"><span>Неделя</span><b style="color:' + wcol + '">' + wk + "</b></div>" : "") + "</div>";
  }
  function wgStrip(day) {
    const s0 = wgMs(WS(), day), n = Date.now(), e0 = Math.max(wgMs(WE(), day), day === todayISO() ? n + 1800000 : 0), span = e0 - s0; if (span <= 0) return "";
    const pc = x => Math.max(0, Math.min(100, (x - s0) / span * 100)); let h = "";
    for (const id in S.time_log) { const l = S.time_log[id]; if (l.kind === "p" || !wkLog(l) || !l.start_at || !l.end_at || dayOf(l.start_at) !== day) continue; const a = Date.parse(l.start_at), b = Date.parse(l.end_at); if (!(b > a)) continue; h += '<i style="left:' + pc(a) + "%;width:" + Math.max(0.4, pc(b) - pc(a)) + "%;background:" + wgGrpCol(l.wcat) + '" title="' + esc(wgHM(a) + "–" + wgHM(b) + " " + (l.title || "") + (l.wcat ? " · " + l.wcat : "")) + '"></i>'; }
    if (day === todayISO()) h += '<u style="left:' + pc(n) + '%"></u>';
    return '<div class="sb" title="Полоска дня: цвет — тип, серое — пропуски">' + h + "</div>";
  }
  function wgOffline() {   // молчим, пока всё отправляется само; пишем, только если нет сети или отправка не удаётся
    let q = { n: 0 }; try { q = (X.syncInfo && X.syncInfo()) || q; } catch (e) {} const off = navigator.onLine === false; if (!off && !(q.bad && q.n)) return "";
    return '<div class="of" title="Записи сохранены на этом компьютере и уйдут сами. Причина: в «Моих делах» нажми на плашку связи слева внизу">' + (off ? "Нет сети" : "Не отправлено") + (q.n ? ": " + q.n : "") + "</div>";
  }
  const wgWorkList = () => { const L = Object.values(S.lists || {}).filter(l => /работ/i.test(l.name || "") && l.group_name !== ARCH); return L.length ? L[0].id : null; };
  function wgNewTask(day) {
    const e = WGW && WGW.document.getElementById("wg-nt"); const v = e ? e.value.trim() : ""; if (!v) return;
    const due = day === 1 ? addDays(todayISO(), 1) : todayISO(); addTask({ title: v, list_id: wgWorkList(), due }); e.value = ""; toast("Задача добавлена на " + (day === 1 ? "завтра" : "сегодня")); render();
  }
  const wgNewBox = () => '<div class="nt"><input id="wg-nt" placeholder="Новая задача в «Работу»" autocomplete="off"><button data-g="nt0" title="Срок сегодня (Enter)">Сегодня</button><button data-g="nt1" title="Срок завтра">Завтра</button></div>';
  function wgTimer() {
    const m = wgMarkMs();
    const el = (Date.now() - m) / 60000, late = WG.ask && !wgWk() && new Date().getHours() < 17 && el >= WG.ask;
    const cur = wgState().cur;
    const off = wgOff();
    return '<div class="tk' + (late ? " late" : "") + (off ? " off" : "") + '"><div class="tt"><span class="tl">' + (off ? (wgWk() ? '<b style="font-size:16px">Выходной</b><em>записей нет</em>' : '<b style="font-size:16px">Рабочий день закончен</b><em>' + (wgLastEnd() ? "последняя запись в " + wgHM(m) : "записей нет") + '</em>') : '<b class="clk">' + wgClk(Date.now() - m) + '</b><em>⏱ с ' + wgHM(m) + '</em>') + '</span>' + (late ? '<span class="lt">пора записать</span>' : "") + '</div><div class="tb"><button class="mk" data-g="mark" title="Засечка">● Засечка</button>' + (cur ? '<button class="ic" data-g="done" title="Задача выполнена">✓</button>' : "") + '<button class="sm" data-g="same" title="То же: записать отрезок с последней записи тем же текстом и категорией">↻ То же</button><button class="ic" data-g="set" title="Настройки и оформление">⚙</button><button class="ic" data-g="cm" title="Компактный вид">⤡</button></div></div>' + wgStrip(todayISO());
  }
  function wgRecent() { const r = [], seen = {}; Object.values(S.time_log).filter(l => l.wcat && l.end_at).sort((a, b) => (b.end_at > a.end_at ? 1 : -1)).forEach(l => { if (!seen[l.wcat] && r.length < 4) { seen[l.wcat] = 1; r.push(l.wcat); } }); return r; }
  /* подсказки «что делал»: история = все записи Excel-отчётов + журнал приложения + задачи плана на сегодня */
  let HC = null;
  const wnrm = x => String(x || "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, " ").trim();
  function wgHist() {
    const key = (W.xl ? W.xl.at : 0) + ":" + Object.keys(S.time_log).length + ":" + (W.hist ? Object.keys(W.hist).length : 0); if (HC && HC.key === key) return HC.list;
    const m = {}, add = (t, cat, day, ts) => { t = String(t || "").trim(); if (!t || t.length > 200) return; const k = wnrm(t); if (!k) return; const e = m[k] || (m[k] = { t, k, w: k.split(" "), n: 0, c: {}, last: "", ts: 0 }); e.n++; if (cat) e.c[cat] = (e.c[cat] || 0) + 1; if (day > e.last) e.last = day; const tm = Date.parse(ts || day + "T12:00:00") || 0; if (tm > e.ts) e.ts = tm; };
    [W.off ? null : W.hist, W.off ? null : W.xl && W.xl.by].forEach(by => { if (by) Object.keys(by).forEach(d => by[d].forEach(x => { const t = x.l && x.l.title; if (t && wnrm(t) !== wnrm(x.cat)) add(t, x.cat, d); })); });
    Object.values(S.time_log).forEach(l => { if (l.title && l.end_at && wkLog(l)) add(l.title, l.wcat, dayOf(l.end_at), l.end_at); });
    const list = Object.values(m).map(e => { e.cat = Object.keys(e.c).sort((a, b) => e.c[b] - e.c[a])[0] || ""; return e; }); HC = { key, list }; return list;
  }
  function wgSug(q) {
    const words = wnrm(q).split(" ").filter(Boolean), today = todayISO(), out = [], seen = {};
    const pd = WGF && WGF.day ? WGF.day : today, plan = planOf(pd).filter(x => pd !== today || !x.t.done).map(x => ({ t: tName(x.t), k: wnrm(tName(x.t)), w: wnrm((x.t.title || "") + " " + tName(x.t)).split(" "), cat: catMain(x.t) ? catMain(x.t).name : "", tid: x.t.id, pl: 1, n: 0, last: "9" }));
    /* свежесть: чем позже внесена такая запись, тем выше (недавно вносил — скорее всего продолжаешь то же дело): до +12 сразу после записи, спад за ~6 ч, дальше мелкая добавка за дни */
    const rec = e => { if (!e.ts) return 0; const h = Math.max(0, Date.now() - e.ts) / 3600000, d = h / 24; return 12 * Math.exp(-h / 6) + (d <= 3 ? 2 : d <= 14 ? 1 : d <= 30 ? 0.5 : 0); };
    const sc = e => { let ok = 0; for (const w of words) if (e.w.some(x => x.startsWith(w))) ok++; else if (e.k.indexOf(w) >= 0) ok += 0.5; else return -1; return ok + (e.pl ? 20 : 0) + Math.min(3, Math.log2(e.n + 1)) + rec(e); };
    plan.concat(wgHist()).forEach(e => { const v = words.length ? sc(e) : (e.pl ? 5 : e.last >= addDays(today, -14) && catGroup(e.cat || "") !== "Обед" ? rec(e) + Math.min(2, e.n * 0.05) : -1); if (v >= 0 && !seen[e.k]) { seen[e.k] = 1; out.push({ e, v }); } });
    return out.sort((a, b) => b.v - a.v).slice(0, 10).map(x => x.e);
  }
  const wgMs = (min, day) => new Date(isoAt(day || todayISO(), min)).getTime();
  /* выбранный в виджете день (""/сегодня — как раньше); прошлые дни: итог, пропуски, внесение задним числом */
  let WGD = "";
  const wgDay = () => WGD || todayISO(), wgPast = () => wgDay() !== todayISO();
  const WDN = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"], WMN = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const wgDLab = d => { const x = new Date(d + "T12:00:00"); return WDN[x.getDay()] + " " + x.getDate() + " " + WMN[x.getMonth()]; };
  /* день: внесено (без обеда), пропуски внутри рабочего окна (сегодня — до «сейчас», прошлый день — до конца рабочего дня или последней записи), конец последней записи */
  function wgDayInfo(day) {
    const iv = []; let lunch = 0, ab = 0;
    for (const id in S.time_log) { const l = S.time_log[id]; if (l.kind === "p" || !wkLog(l) || !l.start_at || !l.end_at || dayOf(l.start_at) !== day) continue; const a = Date.parse(l.start_at), b = Date.parse(l.end_at); if (!(b > a)) continue; iv.push([a, b]); if (l.wcat && catGroup(l.wcat) === "Обед") lunch += (b - a) / 60000; else if (l.wcat && isAbs(l.wcat)) ab += (b - a) / 60000; }
    iv.sort((x, y) => x[0] - y[0]); const mg = []; iv.forEach(x => { const t = mg[mg.length - 1]; if (t && x[0] <= t[1]) t[1] = Math.max(t[1], x[1]); else mg.push([x[0], x[1]]); });
    const all = mg.reduce((q, x) => q + (x[1] - x[0]) / 60000, 0), last = mg.length ? mg[mg.length - 1][1] : 0, s0 = wgMs(WS(), day), wk = wgWk(day), e1 = wk ? last : Math.max(wgMs(WE(), day), last), e0 = day === todayISO() ? Math.min(Date.now(), e1) : e1, gaps = []; let cur = wk ? (mg.length ? mg[0][0] : e0) : s0;
    mg.forEach(x => { if (x[0] > cur) gaps.push([cur, Math.min(x[0], e0)]); cur = Math.max(cur, x[1]); }); if (e0 > cur) gaps.push([cur, e0]);
    return { rec: Math.max(0, all - lunch - ab), ab, last, gaps: gaps.filter(g => g[1] - g[0] >= 59000), norm: wk ? 0 : capM() / 1 };
  }
  let WGDX = false;   // полоска из 7 дней раскрыта?
  function wgDayBar() {
    const td = todayISO(), cur = wgDay();
    if (!WGDX) { let ms = 0; for (let i = 1; i <= 6; i++) { const d = addDays(td, -i), x = new Date(d + "T12:00:00"); if (!dayOff(d) && wgDayInfo(d).rec < capM() - 30) ms++; }
      return '<div class="db1"><button data-g="dprev" title="Предыдущий день">‹</button><button class="dl" data-g="dtog" title="Выбрать другой день' + (ms ? " · в прошлых днях есть пропуски" : "") + '">' + (cur === td ? "Сегодня · " : "") + wgDLab(cur) + (ms ? ' <i class="mdot"></i>' : "") + ' ▾</button><button data-g="dnext" title="Следующий день"' + (cur >= td ? " disabled" : "") + '>›</button></div>'; }
    let h = '<div class="db"><button data-g="dprev" title="Предыдущий день">‹</button>';
    for (let i = 6; i >= 0; i--) { const d = addDays(td, -i), x = new Date(d + "T12:00:00"), wk = !dayOff(d), miss = i > 0 && wk && wgDayInfo(d).rec < capM() - 30;
      h += '<button data-g="dsel" data-d="' + d + '" class="dc' + (d === cur ? " on" : "") + (miss ? " ms" : "") + '" title="' + wgDLab(d) + (miss ? " · есть пропуски" : "") + '">' + WDN[x.getDay()] + "<small>" + x.getDate() + "</small></button>"; }
    return h + '<button data-g="dnext" title="Следующий день">›</button><button data-g="dtog" title="Свернуть">▴</button></div>';
  }
  /* «до 13:50» / «13.50» / «13:50» → сколько минут от конца уже внесённых дел до этого времени (без обеда); undefined — это не время */
  function wgMinTo(f, v) {
    v = String(v || "").trim().toLowerCase(); const m = /^(до)?\s*(\d{1,2})\s*[:.\-]\s*(\d{2})$/.exec(v) || (/^до\s*(\d{1,2})$/.exec(v) && ["", "до", /^до\s*(\d{1,2})$/.exec(v)[1], "00"]);
    if (!m || (!m[1] && !/[:]/.test(v) && !/^\d{2}[.\-]\d{2}$/.test(v))) return undefined;
    const hh = +m[2], mm = +m[3]; if (hh > 23 || mm > 59) return null;
    const dt = new Date(f.start); dt.setHours(hh, mm, 0, 0); const tl = wgFTl(f, f.rows).filter(x => !x.lunch), cur = tl.length ? Math.max(f.start, tl[tl.length - 1].en) : f.start, L = f.lunch;
    let ms = dt.getTime() - cur; if (L) ms -= Math.max(0, Math.min(dt.getTime(), L.e) - Math.max(cur, L.s)); const n = Math.round(ms / 60000); return n >= 1 ? n : null;
  }
  const wgMin = v => { v = String(v || "").trim().replace(/\s+/g, ""); if (!v) return 0; const m = /^(\d+(?:[.,]\d+)?)(ч|h)?$/i.exec(v); if (!m) return null; const n = Math.round(parseFloat(m[1].replace(",", ".")) * (m[2] ? 60 : 1)); return n >= 1 && n <= 720 ? n : null; };
  /* время, проведённое в окне записи, копится в «на отчёты сегодня» (как в AHK) */
  const wgRepDays = () => { try { return JSON.parse(localStorage.getItem("mytasks_wprep_days") || "{}") || {}; } catch (e) { return {}; } };
  const wgRepSet = o => { try { localStorage.setItem("mytasks_wprep", JSON.stringify(o)); const m = wgRepDays(); if (o.d && o.ms > 0) { m[o.d] = Math.round(o.ms / 1000); const ks = Object.keys(m).sort(); while (ks.length > 400) delete m[ks.shift()]; localStorage.setItem("mytasks_wprep_days", JSON.stringify(m)); } } catch (e) {} };
  const wgRepMin = day => { const sec = wgRepDays()[day] || 0, live = day === todayISO() ? Math.floor(wgActMs(WGF) / 1000) : 0; return (sec + live) / 60; };
  /* время на отчёты считаем по активности: пауза дольше 30 с обрезается (за паузу засчитывается не больше 30 с) */
  const WG_IDLE = 30000, wgAct = (f, now) => { if (!f || !f.t0) return; now = now || Date.now(); const last = f.la || f.t0; f.ac = (f.ac || 0) + Math.min(now - last, WG_IDLE); f.la = now; }, wgActMs = f => f && f.t0 ? (f.ac || 0) + Math.min(Date.now() - (f.la || f.t0), WG_IDLE) : 0;
  const wgRepAcc = () => { const f = WGF; if (f && f.t0) { wgAct(f); const o = wgRep(); o.ms += f.ac || 0; o.t0 = 0; wgRepSet(o); f.t0 = 0; f.ac = 0; f.la = 0; } };
  const wgFtTxt = () => { const o = wgRep(), cur = wgActMs(WGF); return "📝 На отчёты сегодня: " + Math.floor((o.ms + cur) / 60000) + " мин · это окно: " + Math.floor(cur / 1000) + " с"; };
  /* обед: если отрезок захватывает 12:00–13:00, он вписывается сам (можно поправить или убрать), дела раскладываются вокруг него */
  const wgLunchCat = () => { const c = catDict()["Обед"]; return c && c[0] ? c[0] : "Обед"; };
  function wgFLunch(f) { const a = Math.max(f.start, wgMs(LUNCH[0], f.day)), b = Math.min(f.end, wgMs(LUNCH[1], f.day)); if (b - a < 15 * 60000) return null;
    const td = f.day || todayISO(); for (const id in S.time_log) { const l = S.time_log[id]; if (l.kind !== "p" && l.wcat && l.end_at && dayOf(l.end_at) === td && catGroup(l.wcat) === "Обед") return null; } return { s: a, e: b }; }
  function wgFFree(f) { const L = f.lunch, a = L ? Math.max(f.start, L.s) : 0, b = L ? Math.min(f.end, L.e) : 0; if (!L || b <= a) return [[f.start, f.end]]; const o = []; if (a > f.start) o.push([f.start, a]); if (f.end > b) o.push([b, f.end]); return o; }
  const wgFFreeMs = f => wgFFree(f).reduce((q, x) => q + x[1] - x[0], 0);
  function wgFTl(f, rows) { const fr = wgFFree(f), out = [], L = f.lunch; let k = 0;
    if (L) { const a = Math.max(f.start, L.s), b = Math.min(f.end, L.e); if (b > a) out.push({ st: a, en: b, lunch: 1 }); }
    rows.forEach((r, i) => { let need = r.min * 60000; while (need > 0 && k < fr.length) { const iv = fr[k], av = iv[1] - iv[0]; if (av <= 0) { k++; continue; } const t = Math.min(av, need); out.push({ st: iv[0], en: iv[0] + t, r, i }); iv[0] += t; need -= t; if (iv[1] - iv[0] <= 0) k++; } });
    return out.sort((x, y) => x.st - y.st); }
  function wgFormHTML() {
    const f = WGF;
    return '<div class="lb">ЗАСЕЧКА</div><div class="hn" id="wf-inf"></div><div class="hr2 st" id="wf-lu"></div><div class="hr2 st"><span>Начало</span><input id="wf-t0" value="' + wgHM(f.start) + '" size="5" title="Можно поправить"><span>конец</span><input id="wf-t1" value="' + wgHM(f.end) + '" size="5"></div>'
      + '<div class="mr"><textarea id="wf-d" rows="2" placeholder="Что делал? Подскажу" autocomplete="off"></textarea><input id="wf-m" placeholder="минут" inputmode="text" autocomplete="off" title="Сколько минут (15, 1,5ч) или до какого времени (до 13:50). Пусто: всё оставшееся время"></div>'
      + '<div class="cx2"><input id="wf-c" placeholder="Категория: набери часть названия, ↑↓, Enter" autocomplete="off"><button type="button" data-g="wx" id="wf-x" class="wx' + (f.x ? " on" : "") + '" title="Время ушло зря — отметить как потерю (видно в разборе недели)">● зря</button></div><div id="wf-s" class="sg"></div>'
      + '<div class="bl" id="wf-rows"></div><div class="er" id="wf-er"></div>'
      + '<div class="bt"><button type="button" data-g="save">Записать</button><button type="button" data-g="cancel" title="Закрыть, ничего не записывая (Esc)">Отмена</button></div><div class="ft" id="wf-ft"></div>';
  }
  function wgFInfo() {
    const d = WGW && WGW.document, f = WGF; if (!d || !f) return;
    const tot = wgFFreeMs(f) / 60000, used = f.rows.reduce((q, r) => q + r.min, 0), inf = d.getElementById("wf-inf");
    if (inf) inf.textContent = (f.day && f.day !== todayISO() ? wgDLab(f.day) + " · " : "") + "Отрезок " + wgHM(f.start) + " – " + wgHM(f.end) + " (" + wgDur(Math.floor((f.end - f.start) / 60000)) + ")" + (f.rows.length ? " · осталось " + wgDur(Math.max(0, tot - used)) : " · без минут: всё время в одно дело");
    const lu = d.getElementById("wf-lu"), sig = f.lunch ? wgHM(f.lunch.s) + wgHM(f.lunch.e) : "";
    if (lu && lu.dataset.s !== sig) { lu.dataset.s = sig; lu.innerHTML = f.lunch ? '<span>Обед</span><input id="wf-l0" value="' + wgHM(f.lunch.s) + '" size="5"><span>–</span><input id="wf-l1" value="' + wgHM(f.lunch.e) + '" size="5"><button type="button" data-g="ludel" title="Не обедал">✕</button>' : ""; }
    const rw = d.getElementById("wf-rows");
    if (rw) rw.innerHTML = wgFTl(f, f.rows).map(x => '<div class="br"><span class="t">' + wgHM(x.st) + "–" + wgHM(x.en) + '</span><span class="d">' + wgDur((x.en - x.st) / 60000) + '</span><span class="x"><b>' + esc(x.lunch ? wgLunchCat() : x.r.cat) + "</b> " + (x.lunch ? "" : esc(x.r.d)) + "</span>" + (x.lunch ? "" : '<button type="button" data-g="fdel" data-i="' + x.i + '" title="Убрать">✕</button>') + "</div>").join("");
    const ft = d.getElementById("wf-ft"); if (ft) ft.textContent = wgFtTxt(); wgFitPop();
  }
  function wgSugDraw() {
    const d = WGW.document, f = WGF, el = d.getElementById("wf-s"); if (!el || !f) return;
    f.sg = wgSug(d.getElementById("wf-d").value); f.si = f.sg.length ? Math.min(Math.max(f.si || 0, 0), f.sg.length - 1) : -1;
    el.innerHTML = f.sg.map((e, i) => '<button type="button" data-g="sg" data-i="' + i + '" class="' + (i === f.si ? "on" : "") + '"><span>' + (e.pl ? "📌 " : "") + esc(e.t) + "</span><em>" + esc(e.cat || "") + "</em></button>").join("") + (f.sg.length ? '<div class="sgh">2× клик — записать (' + wgDur(Math.max(0, Math.round((wgFFreeMs(f) - f.rows.reduce((q, r) => q + r.min, 0) * 60000) / 60000))) + ")</div>" : "");
    const sb = el.querySelector("button.on"); if (sb && sb.scrollIntoView) sb.scrollIntoView({ block: "nearest" });
    const s0 = f.sg[f.si]; if (f.catAuto) d.getElementById("wf-c").value = d.getElementById("wf-d").value.trim() && s0 && s0.cat ? s0.cat : "";
  }
  function wgPick(i) { const d = WGW.document, f = WGF, e = f && f.sg[i]; if (!e) return; d.getElementById("wf-d").value = e.t; f.tid = e.tid || null; f.pk = { t: e.t, cat: e.cat || "", tid: e.tid || null }; if (e.cat) { d.getElementById("wf-c").value = e.cat; f.catAuto = false; } f.si = i; wgSugDraw(); d.getElementById("wf-d").focus(); }
  function wgResolve(v) { v = String(v || "").trim(); if (!v) return null; if (/^обед/i.test(v)) return wgLunchCat(); const q = v.toLowerCase(), all = [], cd = catDict(); Object.keys(cd).forEach(k => { if (k !== "Обед") cd[k].forEach(c => all.push(c)); });
    const hit = all.filter(c => c.toLowerCase() === q), m = hit.length ? hit : all.filter(c => c.toLowerCase().startsWith(q)), m2 = m.length ? m : all.filter(c => c.toLowerCase().indexOf(q) >= 0); return m2.length === 1 ? m2[0] : (m2.length ? m2 : null); }
  /* таймер «внесение отчётов» (за день, пауза/старт) */
  const wgRep = () => { try { const o = JSON.parse(localStorage.getItem("mytasks_wprep") || "null"); if (o && o.d === todayISO()) return o; } catch (e) {} return { d: todayISO(), ms: 0, t0: 0 }; };
  let WGE = null, WGE0 = 0;
  const wgTm = v => { v = String(v || "").trim().replace(/[.,;]/g, ":"); let m = /^(\d{1,2}):(\d{2})$/.exec(v) || /^(\d{1,2})(\d{2})$/.exec(v); if (!m) { m = /^(\d{1,2})$/.exec(v); if (!m) return null; return +m[1] < 24 ? +m[1] * 60 : null; } return +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
  function wgLog(day) { const td = day || todayISO(); return Object.values(S.time_log).filter(l => l.kind !== "p" && wkLog(l) && l.start_at && l.end_at && dayOf(l.start_at) === td).sort((a, b) => (a.start_at < b.start_at ? 1 : -1)); }
  /* сводка по категориям: день или неделя (Пн…выбранный день), только факт; обед не считается, отсутствие — отдельной строкой */
  function wgCatSumHTML(day) {
    const open = !!WG.cs, wk = WG.ct === "w";
    let h = '<div class="csm"><button type="button" class="ct" data-g="csum" title="Сколько времени ушло на каждую категорию">' + (open ? "▾" : "▸") + " По категориям</button>";
    if (!open) return h + "</div>";
    const days = []; if (wk) { const m = wkMon(day); for (let i = 0; i < 7; i++) { const d = addDays(m, i); if (d <= day) days.push(d); } } else days.push(day);
    const by = {}; let tot = 0, ab = 0;
    days.forEach(d => wgLog(d).forEach(l => { const m = Math.max(0, (Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000), c = l.wcat || "Без категории"; if (catGroup(c) === "Обед") return; if (isAbs(c)) { ab += m; return; } by[c] = (by[c] || 0) + m; tot += m; }));
    const rows = Object.keys(by).map(k => [k, by[k]]).sort((a, b) => b[1] - a[1]), mx = rows.length ? rows[0][1] : 1;
    h += '<div class="cb"><div class="ctb"><button type="button" data-g="cstab" data-t="d" class="' + (wk ? "" : "on") + '">День</button><button type="button" data-g="cstab" data-t="w" class="' + (wk ? "on" : "") + '" title="С понедельника по выбранный день">Неделя</button></div>';
    if (!rows.length && ab < 1) h += '<div class="he">Записей нет.</div>';
    rows.forEach(r => { const c = catCol(r[0]) || "#8b919b"; h += '<div class="cr"><span class="n" title="' + esc(r[0]) + '">' + esc(r[0]) + '</span><span class="v">' + wgDur(Math.round(r[1])) + '</span><span class="br"><i style="width:' + Math.max(2, Math.round(r[1] / mx * 100)) + '%;background:' + c + '"></i></span></div>'; });
    if (ab >= 1) h += '<div class="cr ab"><span class="n">Отсутствие (не в работе)</span><span class="v">' + wgDur(Math.round(ab)) + '</span></div>';
    if (rows.length) h += '<div class="tt"><span>Всего в работе' + (wk ? " · " + days.length + " дн." : "") + '</span><b>' + wgDur(Math.round(tot)) + "</b></div>";
    return h + "</div></div>";
  }
  function wgListHTML(day) {
    const L = wgLog(day), tot = L.reduce((q, l) => q + Math.max(0, (Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000), 0), bg = {}; L.forEach(l => { const g = l.wcat ? catGroup(l.wcat) : ""; if (g) bg[g] = (bg[g] || 0) + (Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000; });
    day = day || todayISO(); const I = wgDayInfo(day), past = day !== todayISO(), miss = Math.max(0, I.norm - I.rec), pc = I.norm > 0 ? Math.min(100, Math.round(I.rec / I.norm * 100)) : 0, items = [], endD = past || Date.now() >= wgMs(WE(), day);
    let h = '<div class="hl"><div class="hh"><b>' + (past ? wgDLab(day) : "Сегодня") + "</b><span>внесено <b>" + wgDur(Math.round(I.rec)) + "</b>" + (I.norm ? " из " + wgDur(Math.round(I.norm)) : "") + (I.ab >= 1 ? " · отсутствие " + wgDur(Math.round(I.ab)) : "") + '</span></div>' + (I.norm ? '<div class="bb dp" title="Сколько рабочей нормы дня уже внесено"><i style="width:' + pc + '%;background:' + (miss < 1 ? "#2f9e5f" : endD ? "#e0a100" : "var(--acc)") + '"></i></div>' : "")
      + (!I.norm ? "" : miss < 1 ? '<div class="dsm ok">норма дня набрана ✓</div>' : endD ? '<div class="dsm">до нормы дня не хватает <b>' + wgDur(Math.round(miss)) + "</b></div>" : "")
      + (wgRepMin(day) >= 0.5 ? '<div class="dsr">📝 на внесение отчётов ушло <b>' + wgDur(Math.max(1, Math.round(wgRepMin(day)))) + "</b></div>" : "") + (past ? "" : '<button type="button" class="adl" data-g="addany" title="Начало и конец можно поставить любые">+ Внести дело за другое время</button>') + wgCatSumHTML(day);
    const grow = (a, b, t) => '<div class="gp" data-g="gap" data-a="' + a + '" data-b="' + b + '" title="Нажми — внести дела на этот отрезок"><span class="t">' + wgHM(a) + "–" + (t || wgHM(b)) + '</span><span class="d">' + wgDur(Math.round((b - a) / 60000)) + '</span><span class="x">пропуск — внести</span></div>';
    I.gaps.forEach(g => items.push([g[0], grow(g[0], g[1])]));
    if (past) { const a = I.last || wgMs(WS(), day), b = wgMs(1439, day); if (b - a >= 59000 && !I.gaps.some(g => Math.abs(g[0] - a) < 60000)) items.push([a, grow(a, b, "24:00").replace("пропуск — внести", "вечер / после — внести")]); }
    L.forEach(l => { const s = minOf(l.start_at), e = minOf(l.end_at), d = Math.round((Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000);
      if (WGE && WGE.id === l.id) { items.push([Date.parse(l.start_at), '<div class="he2"><div class="hr2"><input id="we-s" value="' + hh(s) + '" size="5"><span>–</span><input id="we-e" value="' + hh(e) + '" size="5"></div><input id="we-c" placeholder="категория" value="' + esc(l.wcat || "") + '"><datalist id="we-cl">' + Object.keys(catDict()).filter(k => k !== "Обед" && k !== "Отсутствие").reduce((a, k) => a.concat(catDict()[k]), []).map(c => '<option value="' + esc(c) + '">').join("") + '</datalist><input id="we-t" placeholder="что делал" value="' + esc(l.title || "") + '"><div class="er" id="we-er"></div><div class="bt"><button data-g="esave">Сохранить</button><button data-g="ecancel">Отмена</button><button data-g="edel" class="dng">' + (WGE.del ? "Точно удалить?" : "🗑 Удалить") + "</button></div></div>"]); return; }
      items.push([Date.parse(l.start_at), '<div class="hr" data-g="ed" data-id="' + esc(l.id) + '" title="Нажми, чтобы править"><span class="t">' + hh(s) + "–" + hh(e) + '</span><span class="d">' + wgDur(d) + '</span><span class="x">' + (l.val === "x" ? '<b style="color:#d64545" title="Зря">●</b> ' : "") + (l.wcat ? "<b>" + esc(l.wcat) + "</b> " : "") + esc(l.title || "") + "</span></div>"]); });
    items.sort((x, y) => y[0] - x[0]); if (!items.length) h += '<div class="he">Записей пока нет.</div>';
    return h + items.map(x => x[1]).join("") + "</div>";
  }
  function wgEditSave() { const d = WGW.document, l = WGE && S.time_log[WGE.id]; if (!l) { WGE = null; return; } const er = d.getElementById("we-er"), a = wgTm(d.getElementById("we-s").value), b = wgTm(d.getElementById("we-e").value), cv = d.getElementById("we-c").value.trim(), r = !cv ? "" : cv === (l.wcat || "") ? cv : wgResolve(cv);
    if (a == null || b == null || b <= a) { er.textContent = "Время: например 9:30 и 10:15, конец позже начала"; return; }
    if (cv && (!r || Array.isArray(r))) { er.textContent = r ? "Уточни: " + r.slice(0, 3).join(", ") : "Категория не из справочника"; return; }
    const day = dayOf(l.start_at), mk = m => isoAt(day, m), oa = Date.parse(l.start_at), ob = Date.parse(l.end_at), mk0 = day === todayISO() ? wgMarkMs() : 0; updLog(l.id, { start_at: mk(a), end_at: mk(b), title: d.getElementById("we-t").value.trim(), wcat: r || null }); WGE = null; WGH = ""; render();
    const na = Date.parse(mk(a)), nb = Date.parse(mk(b));
    if (mk0 && Math.abs(mk0 - ob) < 60000 && nb < ob) wgMarkSet(nb);   // правил конец последней записи — отсчёт идёт с нового конца
    const freed = [[oa, Math.min(ob, na)], [Math.max(oa, nb), ob]], gaps = wgDayInfo(day).gaps; let hole = null;
    freed.forEach(f => gaps.forEach(g => { const x = Math.max(f[0], g[0]), y = Math.min(f[1], g[1]); if (!hole && y - x >= 120000) hole = [x, y]; }));
    wgDraw();
    if (hole) { toast("Освободилось " + wgHM(hole[0]) + "–" + wgHM(hole[1]) + ". Впиши, что делал, или нажми «Отмена»", { ms: 7000 }); wgForm(true, { a: hole[0], b: hole[1], day }); }
    else toast("Запись исправлена"); }
  const wgH = () => (WG.cm ? WG.ch || 160 : 600);
  /* F8 (скрытая, нужна скрипту AHK tools/zasechka.ahk) = «● Засечка», когда курсор не в поле ввода */
  function wgHotkey(ev) {
    if (ev.code !== "F8" || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || ev.repeat) return;
    const t = ev.target, tg = t && t.tagName; if (tg === "INPUT" || tg === "TEXTAREA" || tg === "SELECT" || (t && t.isContentEditable)) return;
    if (!wgOpened() || WGF || WGE || WGENT) return;
    ev.preventDefault(); wgForm(true);
  }
  window.addEventListener("keydown", wgHotkey);
  function wgCompact(st) { const c = st.cur, x = st.nxt, m = wgMarkMs(), el = m ? Math.floor((Date.now() - m) / 60000) : 0, late = m && WG.ask && !wgWk() && new Date().getHours() < 17 && el >= WG.ask;
    const nm = c ? tName(c.t) : "Свободно", col = c ? colorOf(c.t) : "var(--sub)", nxt = [c ? "Ещё " + wgDur(c.e - st.n) : x ? "До " + hh(x.s) : "", x ? (c ? "дальше " + hh(x.s) + " " : "") + tName(x.t) : "дальше задач нет"].filter(Boolean).join(", "), of = wgOffline();
    return '<div class="cp"><div class="r1"><i style="background:' + col + '"></i><b title="' + esc(nm) + '">' + esc(nm) + "</b>" + (of ? '<em class="od" title="Часть записей ещё не в базе. Нажми на плашку связи в «Моих делах», там причина"></em>' : "") + (() => { const k = c ? ckKeyT(c.t) : "", n = k ? ckCount(k, todayISO()) : null; return n && n.n ? '<button class="ckn' + (n.x === n.n ? " all" : "") + '" data-g="ckc" title="Чек-лист: сделано ' + n.x + " из " + n.n + '. Открыть">' + n.x + "/" + n.n + "</button>" : ""; })() + (c && hwOf(c.t) && !(ckKeyT(c.t) && ckCount(ckKeyT(c.t), todayISO()).n) ? '<button data-g="hwc" title="Как делать: открыть подсказку">Как?</button>' : "") + '<button data-g="set" title="Настройки и оформление">⚙</button><button data-g="cm" title="Развернуть">⤢</button></div>'
      + '<div class="r2' + (late ? " late" : "") + '"><span title="Сколько прошло с последней записи">' + (m ? (wgOff() ? "день закончен" : '<b class="clk">' + wgClk(Date.now() - m) + "</b><s> с " + wgHM(m) + "</s>") : "") + '</span><span class="rg"><button data-g="same" title="То же, что в прошлой записи">↻<s> То же</s></button><button class="mk" data-g="mark" title="Записать, что делал">● Засечка</button></span></div>'
      + (wgAlert() || '<div class="r3" title="' + esc(nxt) + '">' + esc(nxt) + "</div>") + wgStrip(todayISO()) + wgBudHTML(todayISO(), true) + "</div>"; }
  /* свой выпадающий список категорий (datalist в окне «картинка в картинке» не открывается): набираешь начало — подбирается, ↑↓ Enter/Tab/клик */
  const WGC = { i: -1, items: [], inp: null };
  const wgCatIds = { "wf-c": 1, "we-c": 1 };
  function wgCsHide() { try { const b = WGW.document.getElementById("wg-cs"); if (b) b.remove(); } catch (e) {} WGC.items = []; WGC.inp = null; WGC.i = -1; }
  function wgCsDraw(inp, keepI) {
    const d = WGW.document; let box = d.getElementById("wg-cs"); const q = wnrm(inp.value), cd = catDict(), all = []; Object.keys(cd).forEach(g => cd[g].forEach(c => all.push({ c, g })));
    let m = q ? all.filter(x => wnrm(x.c).split(" ").some(w => w.indexOf(q) === 0) || wnrm(x.c).indexOf(q) === 0) : all; if (q) m = m.concat(all.filter(x => m.indexOf(x) < 0 && wnrm(x.c).indexOf(q) >= 0));
    if (m.length === 1 && wnrm(m[0].c) === q) m = [];
    if (!m.length) { wgCsHide(); return; }
    WGC.items = m; WGC.inp = inp; WGC.i = keepI != null ? Math.min(keepI, m.length - 1) : (q ? 0 : -1);
    if (!box) { box = d.createElement("div"); box.id = "wg-cs"; d.body.appendChild(box); }
    box.innerHTML = m.map((x, i) => '<div class="cs' + (i === WGC.i ? " on" : "") + '" data-i="' + i + '"><span>' + esc(x.c) + "</span><em>" + esc(x.g) + "</em></div>").join("");
    const r = inp.getBoundingClientRect(), H = WGW.innerHeight || 600; box.style.left = Math.round(r.left) + "px"; box.style.width = Math.round(r.width) + "px";
    if (r.bottom + 190 > H && r.top > 190) { box.style.top = "auto"; box.style.bottom = Math.round(H - r.top + 2) + "px"; } else { box.style.bottom = "auto"; box.style.top = Math.round(r.bottom + 2) + "px"; }
    const on = box.querySelector(".on"); if (on) on.scrollIntoView({ block: "nearest" });
  }
  function wgCsPick(i) { const x = WGC.items[i], inp = WGC.inp; if (!x || !inp) return false; inp.value = x.c; if (inp.id === "wf-c" && WGF) WGF.catAuto = false; wgCsHide(); inp.focus(); return true; }
  function wgCsInit(d) {
    d.addEventListener("change", ev => { const f = WGF, id = ev.target.id; if (!f) return; if (id === "wf-l0" || id === "wf-l1") { const m = wgTm(ev.target.value), k = id === "wf-l0" ? "s" : "e"; if (m != null && f.lunch) { const o = f.lunch[k]; f.lunch[k] = wgMs(m, f.day); if (f.lunch.e <= f.lunch.s) { f.lunch[k] = o; ev.target.value = wgHM(o); } else f.lunchEd = 1; } else if (f.lunch) ev.target.value = wgHM(f.lunch[k]); wgFInfo(); return; } if (id !== "wf-t0" && id !== "wf-t1") return; const k = id === "wf-t0" ? "start" : "end", m = wgTm(ev.target.value); if (m != null) f[k] = wgMs(m, f.day); else ev.target.value = wgHM(f[k]); if (!f.lunchEd && !f.lunchOff) f.lunch = wgFLunch(f); wgFInfo(); });
    d.addEventListener("focusin", ev => { if (wgCatIds[ev.target.id]) wgCsDraw(ev.target); else wgCsHide(); });
    d.addEventListener("input", ev => { if (wgCatIds[ev.target.id]) wgCsDraw(ev.target); });
    d.addEventListener("mousedown", ev => { const c = ev.target.closest && ev.target.closest(".cs"); if (c) { ev.preventDefault(); wgCsPick(+c.dataset.i); } });
    d.addEventListener("focusout", ev => { if (wgCatIds[ev.target.id]) setTimeout(() => { const a = d.activeElement; if (!a || !wgCatIds[a.id]) wgCsHide(); }, 120); });
    d.addEventListener("keydown", ev => { if (!WGC.items.length || !WGC.inp || ev.target !== WGC.inp) return; const k = ev.key, n = WGC.items.length;
      if (k === "ArrowDown" || k === "ArrowUp") { ev.preventDefault(); ev.stopPropagation(); wgCsDraw(WGC.inp, (WGC.i + (k === "ArrowDown" ? 1 : n - 1 + (WGC.i < 0 ? 1 : 0))) % n); }
      else if ((k === "Enter" || k === "Tab") && WGC.i >= 0) { if (k === "Enter") ev.preventDefault(); const inp = WGC.inp; inp.value = WGC.items[WGC.i].c; if (inp.id === "wf-c" && WGF) WGF.catAuto = false; wgCsHide(); }
      else if (k === "Escape") { ev.preventDefault(); ev.stopPropagation(); wgCsHide(); } }, true);
  }
  /* Document PiP не умеет moveTo (запрещено спецификацией), поэтому для ввода открывается обычное окно по центру экрана; после записи оно закрывается, а маленькое окошко остаётся на своём месте */
  let WGENT = false, WGPIP = null, WGPOP = null;
  const wgIsPip = () => !!(WGW && window.documentPictureInPicture && WGW === window.documentPictureInPicture.window);
  function wgEnter(then) {
    if (WGENT || !wgOpened() || !wgIsPip()) return false;
    const sc = WGW.screen || screen, w = 400, h = Math.max(560, Math.min(780, (sc.availHeight || 800) - 60)), fe = "popup,width=" + w + ",height=" + h + ",left=" + Math.round((sc.availLeft || 0) + (sc.availWidth - w) / 2) + ",top=" + Math.round((sc.availTop || 0) + (sc.availHeight - h) / 2);
    let pop = null; try { pop = WGW.open("", "wpwg_in", fe); } catch (e) {} if (!pop) try { pop = window.open("", "wpwg_in", fe); } catch (e) {}
    if (!pop) { if (!wgEnter.w) { wgEnter.w = 1; toast("Чтобы окно ввода открывалось по центру, разреши сайту всплывающие окна"); } return false; }
    WGPIP = WGW; WGPOP = pop; WGENT = true; WGW = pop; WGH = ""; wgSetup(); then(); return true;
  }
  function wgFitPop() {   // окно ввода по центру: растёт вниз ровно под содержимое формы, пока не упрётся в экран
    try {
      if (!WGENT || !WGW || !WGF || WGW.closed) return; const d = WGW.document, root = d.getElementById("wg"); if (!root) return;
      const sc = WGW.screen || screen, AT = sc.availTop || 0, AH = sc.availHeight || 800, chrome = Math.max(0, (WGW.outerHeight || 0) - (WGW.innerHeight || 0));
      const need = Math.ceil(root.scrollHeight * wgScale() + chrome + 6), h = Math.min(Math.max(need, 420), AH - 20);
      if (h > (WGW.outerHeight || 0) + 4) { WGW.resizeTo(WGW.outerWidth || 400, h); WGW.moveTo(WGW.screenX, Math.max(AT, Math.round(AT + (AH - h) / 2))); }
    } catch (e) {}
  }
  function wgEnd() { const pop = WGPOP; WGENT = false; WGPOP = null; wgRepAcc(); WGF = null; WGE = null; WGW = WGPIP && !WGPIP.closed ? WGPIP : null; WGPIP = null; try { if (pop && !pop.closed) pop.close(); } catch (e) {} WGH = ""; if (WGW) wgDraw(); edRefresh(); }
  let WGPOS = null;   // где окошко стояло до засечки: на время ввода оно уходит в центр экрана, потом возвращается
  function wgResize(h, center) { try { if (WGENT || !WGW.resizeTo) return; { const sc = wgScale(); WGW.resizeTo(Math.round(340 * sc), Math.round(h * sc)); }
    if (center) { if (!WGPOS) WGPOS = { x: WGW.screenX, y: WGW.screenY }; const sc = WGW.screen || screen, L = sc.availLeft || 0, T = sc.availTop || 0, w = 340 + 16, hh2 = h + 40; WGW.moveTo(Math.round(L + (sc.availWidth - w) / 2), Math.round(T + (sc.availHeight - hh2) / 2)); try { WGW.focus(); } catch (e) {} }
    else if (WGPOS) { const q = WGPOS; WGPOS = null; WGW.moveTo(q.x, q.y); } } catch (e) {} }
  function wgForm(open, iv) { if (!wgOpened()) return; if (open && !WGENT && wgEnter(() => wgForm(true, iv))) return; const root = WGW.document.getElementById("wg"); if (!root) return;
    if (open) { WGF = iv ? { start: iv.a, end: iv.b, day: iv.day, gap: 1, rows: [], cat: "", d: "", tid: null, si: 0, sg: [], catAuto: true, t0: Date.now() } : { start: wgMarkMs(), end: Date.now(), rows: [], cat: "", d: "", tid: null, si: 0, sg: [], catAuto: true, t0: Date.now() }; WGF.lunch = wgFLunch(WGF); wgResize(WG.cm ? 560 : 430, true); } else { wgRepAcc(); WGF = null; if (WGENT) { wgEnd(); return; } wgResize(wgH()); }
    WGH = ""; if (WGF) { try { root.style.overflow = "auto"; WGW.document.body.style.overflow = "auto"; } catch (e) {} root.innerHTML = wgFormHTML(); wgFInfo(); wgSugDraw(); wgFitPop(); const e = WGW.document.getElementById("wf-d"); if (e) e.focus(); } else wgDraw(); }
  /* Enter / «Записать»: final = закончить. Минуты меньше остатка и не final — дело добавляется, форма ждёт следующее. Без минут — дело забирает весь остаток отрезка */
  function wgFCommit(final) {
    const d = WGW.document, f = WGF; if (!f) return false; const er = d.getElementById("wf-er"), say = (t, id) => { er.textContent = t; if (id) d.getElementById(id).focus(); return false; }; er.textContent = "";
    const tx = d.getElementById("wf-d").value.trim(), mv = d.getElementById("wf-m").value, tmn = wgMinTo(f, mv), mn = tmn !== undefined ? tmn : wgMin(mv), cv = d.getElementById("wf-c").value.trim();
    if (mn === null) return say("Минуты (15), часы (1,5ч) или «до 13:50» — позже начала", "wf-m");
    let row = null;
    if (tx || mv.trim() || cv) { const r = wgResolve(cv); if (!r || Array.isArray(r)) return say(r ? "Уточни: " + r.slice(0, 3).join(", ") : "Выбери категорию из справочника", "wf-c"); row = { d: tx, min: mn, cat: r, tid: f.tid || null, x: !!f.x }; f.x = false; { const xb = d.getElementById("wf-x"); if (xb) xb.classList.remove("on"); } }
    else if (!f.rows.length) return say("Напиши, что делал", "wf-d");
    const rest = wgFFreeMs(f) - f.rows.reduce((q, r) => q + r.min, 0) * 60000;
    if (row && row.min) {
      if (row.min * 60000 > rest + 30000) return say("Больше остатка отрезка (" + wgDur(Math.max(0, rest / 60000)) + ")", "wf-m");
      if (row.min * 60000 < rest - 30000) { f.rows.push(row); wgSaveForm(true); return true; }
    }
    if (row && !row.min) { row.min = Math.round(rest / 60000); if (row.min < 1) return say("Не осталось времени: сдвинь начало или конец", "wf-t0"); }
    if (row) f.rows.push(row);
    wgSaveForm(); return true;
  }
  function wgSaveForm(keep) { const f = WGF; if (!f || !f.rows.length) return; const tl = wgFTl(f, f.rows); let mark = f.start;
    tl.forEach(x => { addLog({ title: x.lunch ? "Обед" : x.r.d, note: "", start_at: new Date(x.st).toISOString(), end_at: new Date(x.en).toISOString(), wcat: x.lunch ? wgLunchCat() : (x.r.cat || "Без категории"), task_id: x.lunch ? null : x.r.tid || null, val: !x.lunch && x.r.x ? "x" : undefined }); if (!x.lunch && x.en > mark) mark = x.en; });
    if (f.rows.some(r => r.x) && X.jvSet) X.jvSet(true);
    const n = f.rows.length, tot = f.rows.reduce((q, r) => q + r.min, 0), c1 = f.rows[0].cat;
    if (!f.gap) wgMarkSet(mark); wgRepAcc();
    const nxS = f.gap ? mark : wgMarkMs(), nxE = f.gap ? f.end : Date.now();
    if (keep && wgOpened() && nxE - nxS > 60000) {   // отрезок покрыт не весь — то же окно остаётся и ждёт следующее дело с конца только что записанного
      WGF = { start: nxS, end: nxE, day: f.gap ? f.day : undefined, gap: f.gap ? 1 : 0, rows: [], cat: "", d: "", tid: null, si: 0, sg: [], catAuto: true, t0: Date.now() }; WGF.lunch = wgFLunch(WGF); WGH = ""; toast("Записано: " + (n > 1 ? n + " дел · " : c1 + " · ") + wgDur(tot) + ". Дальше с " + wgHM(WGF.start)); render();
      const root = WGW.document.getElementById("wg"); if (root) { root.innerHTML = wgFormHTML(); wgFInfo(); wgSugDraw(); const e = WGW.document.getElementById("wf-d"); if (e) e.focus(); } return; }
    WGF = null; WGH = ""; toast("Записано: " + (n > 1 ? n + " дел · " : c1 + " · ") + wgDur(tot)); render(); if (WGENT) wgEnd(); else { wgResize(wgH()); wgDraw(); } }
  /* плавность: полоски и «сейчас» доезжают от прошлого значения, новые отрезки дня «вырастают», смена задачи — мягкое появление */
  const WGAN = {};
  function wgAnim(root) {
    try {
      const mv = (sel, kf, prop) => root.querySelectorAll(sel).forEach((el, i) => { const k = kf + i, to = el.style[prop], from = WGAN[k]; WGAN[k] = to; if (from != null && from !== to) { el.style[prop] = from; void el.offsetWidth; el.style[prop] = to; } });
      mv(".bb i", "bb", "width"); mv(".sb u", "now", "left");
      const seen = WGAN.seg || (WGAN.seg = {}); root.querySelectorAll(".sb i").forEach(el => { const k = el.style.left + "|" + el.style.width; if (!(k in seen)) { seen[k] = 1; if (WGAN.init) el.classList.add("nw"); } }); WGAN.init = 1;
      const ti = root.querySelector(".ti"); if (ti) { const t = ti.textContent; if (WGAN.ti != null && WGAN.ti !== t) ti.classList.add("sw"); WGAN.ti = t; }
    } catch (e) {}
  }
  function wgDraw() {
    if (WGF || WGE) return;
    if (!wgOpened()) { WGW = null; return; }
    try { const ae = WGW.document.activeElement; if (ae && ae.id === "wg-nt") return; } catch (e) {}
    const root = WGW.document.getElementById("wg"); if (!root) return; const st0 = wgState(), dy = wgDay(), h = WG.cm ? wgCompact(st0) : wgAlert() + wgDayBar() + wgOffline() + (wgPast() ? '<div class="pst"><button class="mk" data-g="addany">+ Внести дело за ' + wgDLab(dy) + '</button><button class="ic" data-g="set" title="Настройки и оформление">⚙</button><button class="ic" data-g="cm" title="Компактный вид">⤡</button></div>' + wgCkRest(dy) : wgBody(st0) + wgTimer() + wgCkRest(dy, st0.cur && st0.cur.t)) + wgBudHTML(dy) + wgListHTML(dy) + (wgPast() ? "" : wgNewBox());
    if (h !== WGH) { WGH = h; const sc = [...root.querySelectorAll(".ck-l")].map(e => e.scrollTop); root.innerHTML = h; root.querySelectorAll(".ck-l").forEach((e, i) => { e.scrollTop = sc[i] || 0; }); wgAnim(root); }
    if (Date.now() - CK.at > 300000) ckPull();
    try { root.style.overflow = (WG.cm && !WGF) ? "hidden" : ""; WGW.document.body.style.overflow = (WG.cm && !WGF) ? "hidden" : ""; } catch (e) {}
    if (WG.cm && !WGF) wgFit();
  }
  /* компактный вид: сначала рисуем, потом один раз меняем размер окна точно под содержимое. Браузер разрешает менять размер только сразу после нажатия и только один раз,
     поэтому прежние «134 px, потом подгонка» обрывались на первом шаге. Если окно всё же ниже, чем нужно, прячем второстепенное (резерв, полоска дня, «дальше»), а часы и «Засечка» видны всегда */
  function wgNeed() { const root = WGW.document.getElementById("wg"), cs = WGW.getComputedStyle(root), sc = wgScale(); let h = 0; [...root.children].forEach(c => { h += c.getBoundingClientRect().height; }); return h + ((parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.rowGap) || 2) * (root.children.length - 1)) * sc; }
  function wgSq() {
    try { if (!WG.cm || WGF || !WGW || WGW.closed) return; const root = WGW.document.getElementById("wg"), L = [".bdc", ".sb", ".r3"].map(q => root.querySelector(q)).filter(Boolean); L.forEach(e => { e.style.display = ""; }); for (const e of L) { if (wgNeed() <= WGW.innerHeight + 1) break; e.style.display = "none"; } } catch (e) {}
  }
  function wgFit() {
    try {
      const d = WGW.document, root = d.getElementById("wg"); if (!root || !root.children.length) return; [".bdc", ".sb", ".r3"].forEach(q => { const e = root.querySelector(q); if (e) e.style.display = ""; });
      const sc = wgScale(), extra = Math.max(0, (WGW.outerHeight || 0) - (WGW.innerHeight || 0)), want = Math.ceil(wgNeed() + extra + 2);
      if (want > 60) { const ch = Math.ceil(want / sc); if (WG.ch !== ch) { WG.ch = ch; wgSave(); } if (Math.abs(want - WGW.outerHeight) > 3) WGW.resizeTo(WGW.outerWidth || Math.round(340 * sc), want); }
    } catch (e) {} wgSq();
  }
  async function wgOpen() {
    if (wgOpened()) { WG.want = false; wgSave(); wgBnr(); try { WGW.close(); } catch (e) {} WGW = null; edRefresh(); return; }
    try { WGW = window.documentPictureInPicture ? await window.documentPictureInPicture.requestWindow({ width: 340, height: wgH() }) : window.open("", "wpwg", "popup,width=340,height=" + wgH() + ""); }
    catch (e) { toast("Не удалось открыть окошко: " + (e && e.message || e)); return; }
    if (!WGW) { toast("Браузер не открыл окно — разреши для сайта всплывающие окна"); return; }
    WG.want = true; wgSave(); wgBnr(); wgSetup();
    if (window.__wga) { const gp = window.__wga === 2; window.__wga = 0; setTimeout(() => { if (wgOpened() && !WGF) { wgEnter.w = 1; gp ? wgFirstGap() : wgForm(true); } }, 200); }
  }
  /* клик по уведомлению «Что делал?»: виджет открыт — сразу форма «Засечка»; закрыт — плашка «Вернуть виджет», после клика по ней виджет откроется уже с формой */
  function wgFirstGap() { WGD = ""; const I = wgDayInfo(todayISO()), g = I.gaps.filter(x => x[1] - x[0] >= 5 * 60000)[0]; if (g) wgForm(true, { a: g[0], b: g[1], day: todayISO() }); else wgForm(true); }
  window.__wgGo = gap => { try { if (wgOpened()) { if (!WGF) { wgEnter.w = 1; gap ? wgFirstGap() : wgForm(true); } try { WGW.focus(); } catch (e) {} } else { window.__wga = gap ? 2 : 1; WG.want = true; wgSave(); wgBnr(); } } catch (e) {} };
  if (/[?&]wga=1/.test(location.search)) window.__wgGo(/[?&]gap=1/.test(location.search));
  /* после перезагрузки страницы/браузера окно виджета пропадает, а открыть его без клика Chrome не даёт — показываем кнопку «Вернуть виджет» */
  let wgUnl = false; window.addEventListener("beforeunload", () => { wgUnl = true; }); window.addEventListener("pagehide", () => { wgUnl = true; });
  function wgBnr() {
    let b = document.getElementById("wg-back"); const need = WG.want && !wgOpened();
    if (!need) { if (b) b.remove(); return; }
    if (b) return; b = document.createElement("div"); b.id = "wg-back";
    b.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;gap:6px;align-items:center;background:var(--solid,#fff);color:inherit;border:1px solid rgba(0,0,0,.2);border-radius:12px;padding:8px 10px;box-shadow:0 6px 24px rgba(0,0,0,.28);font:14px system-ui,sans-serif";
    b.innerHTML = '<button type="button" id="wg-back-go" style="font:inherit;font-weight:600;padding:8px 14px;border-radius:9px;border:0;background:#2a78d6;color:#fff;cursor:pointer">🪟 Вернуть виджет</button><button type="button" id="wg-back-x" title="Не нужен" aria-label="Не возвращать виджет" style="font:inherit;padding:6px 9px;border:0;background:transparent;color:inherit;cursor:pointer;opacity:.6">✕</button>';
    document.body.appendChild(b);
    b.querySelector("#wg-back-go").onclick = () => { b.remove(); wgOpen(); };
    b.querySelector("#wg-back-x").onclick = () => { WG.want = false; wgSave(); b.remove(); };
  }
  setTimeout(wgBnr, 300); setInterval(wgBnr, 3000);
  window.__wgBusy = () => wgOpened();
  /* оформление виджета: правый клик → панель «Оформление» (темы, цвета, размер и шрифт); хранится в WG.ap, действует и на окно ввода */
  const WGAP_TH = [["Светлая", { bg: "#ffffff", tx: "#1d1d1f", acc: "#2a78d6" }], ["Тёмная", { bg: "#1e1f22", tx: "#e8e8ea", acc: "#4aa3ff" }], ["Контраст", { bg: "#000000", tx: "#f5d90a", acc: "#f5d90a" }], ["Мята", { bg: "#0f2a1f", tx: "#d7ffe6", acc: "#2ecc71" }], ["Тепло", { bg: "#f5f1e6", tx: "#3b2f1e", acc: "#eb6834" }], ["Сумерки", { bg: "#2a1a3a", tx: "#f1e6ff", acc: "#b388ff" }]];
  const WGAP_SW = { bg: ["#ffffff", "#f5f1e6", "#e8eef7", "#1e1f22", "#141414", "#0f2a1f", "#2a1a3a", "#000000"], tx: ["#1d1d1f", "#ffffff", "#f5d90a", "#7cfc9a", "#ff6b6b", "#4aa3ff", "#cfcfcf", "#5a3e00"], acc: ["#2a78d6", "#2f9e5f", "#eb6834", "#d6336c", "#7c4dff", "#f0b400", "#00a6a6", "#8b919b"] };
  const WGAP_FS = [0.9, 1, 1.15, 1.3], wgScale = () => (WG.ap && WG.ap.fs) || 1;
  function wgApCSS() {
    const a = WG.ap || {}; let r = "";
    if (a.bg) r += "--bg:" + a.bg + ";"; if (a.tx) r += "--tx:" + a.tx + ";"; if (a.acc) r += "--acc:" + a.acc + ";";
    if (a.bg || a.tx) r += "--sub:color-mix(in srgb,var(--tx) 62%,var(--bg));--ln:color-mix(in srgb,var(--tx) 24%,var(--bg));";
    let c = ":root{" + r + "}";
    if (a.fs && a.fs !== 1) c += "#wg{zoom:" + a.fs + "}";
    if (a.ff === "mono") c += "body,input,button{font-family:ui-monospace,Consolas,monospace}"; if (a.ff === "bold") c += "body{font-weight:600}.lb{font-weight:800}";
    return c + "#wg-ap{position:fixed;inset:0;z-index:60;background:var(--bg);color:var(--tx);overflow:auto;padding:10px 12px;font-size:13px;zoom:1}#wg-ap .ck{display:flex;gap:6px;align-items:center;margin:5px 0;font-size:13px}#wg-ap .sl{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:5px 0;font-size:13px}#wg-ap select{font:inherit;font-size:12.5px;padding:3px 6px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx);max-width:60%}#wg-ap .tb2{display:flex;gap:4px}#wg-ap .tb2 button.on{background:var(--acc);color:#fff;border-color:var(--acc)}#wg-ap .ah{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}#wg-ap .at{font-size:11px;font-weight:700;letter-spacing:.06em;color:var(--sub);margin:9px 0 4px}#wg-ap .ar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#wg-ap button{font:inherit;font-size:12.5px;padding:4px 9px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer}#wg-ap button.on{border-color:var(--acc);color:var(--acc);font-weight:700}#wg-ap .sw{width:22px;height:22px;padding:0;border-radius:50%;border:2px solid var(--ln)}#wg-ap .sw.on{border-color:var(--tx);box-shadow:0 0 0 2px var(--bg),0 0 0 3px var(--tx)}#wg-ap input[type=color]{width:30px;height:24px;padding:0;border:1px solid var(--ln);border-radius:6px;background:transparent;cursor:pointer}";
  }
  function wgApStyle(d) { try { let el = d.getElementById("wg-ap-css"); if (!el) { el = d.createElement("style"); el.id = "wg-ap-css"; d.head.appendChild(el); } el.textContent = wgApCSS(); } catch (e) {} }
  const wgApAll = () => { new Set([WGW, WGPIP, WGPOP]).forEach(w => { try { if (w && !w.closed) wgApStyle(w.document); } catch (e) {} }); };
  function wgApSet(patch, redraw) { WG.ap = Object.assign({}, WG.ap, patch); wgSave(); wgApAll(); if (redraw && WGW) wgApOpen(WGW.document); }
  let WGAPT = "a";
  function wgSetPanel() {
    const ck = (k, t) => '<label class="ck"><input type="checkbox" data-ws="' + k + '"' + (WG[k] ? " checked" : "") + "> " + t + "</label>";
    const sel = (k, o, t) => '<label class="sl"><span>' + t + '</span><select data-ws="' + k + '">' + o.map(x => '<option value="' + x[0] + '"' + (String(x[0]) === String(WG[k]) ? " selected" : "") + ">" + x[1] + "</option>").join("") + "</select></label>";
    const mins = a => [[0, "выкл"]].concat(a.map(m => [m, m + " мин"]));
    return '<div class="at">НАПОМИНАНИЯ</div>' + ck("on", "Напоминания") + ck("snd", "Звук") + ck("spk", "Голос")
      + sel("ask", [[0, "выкл"], [10, "10 мин"], [15, "15 мин"], [20, "20 мин"], [30, "30 мин"]], "Спрашивать «Что делал?»")
      + sel("ev", [[0, "выкл"], [1020, "17:00"], [1050, "17:30"], [1110, "18:30"]], "Итог дня — в")
      + sel("ids", [[0, "выкл"], [5, "5 мин"], [10, "10 мин"], [15, "15 мин"], [30, "30 мин"]], "Простой: спросить, если не было")
      + sel("gp", [[0, "выкл"], [990, "16:30"], [1010, "16:50"], [1050, "17:30"], [1110, "18:30"]], "О пропусках за день — в")
      + '<div class="at">ЕЩЁ</div>' + sel("trm", mins([3, 5, 10]), "Предупредить о смене дела за") + ck("ns", "Ещё раз, когда дело началось")
      + sel("idle", [["free", "«Свободно до …»"], ["next", "Следующая задача"], ["none", "Ничего"]], "Если слота нет")
      + '<div class="ar" style="margin-top:10px"><button type="button" data-ap="xl" title="Журнал за неделю или день строками для Excel">⧉ Факт для Excel</button><button type="button" data-ap="test">Проверить уведомление</button></div>';
  }
  function wgApHTML() {
    const tabs = '<span class="tb2"><button type="button" data-ap="tab" data-v="s" class="' + (WGAPT === "s" ? "on" : "") + '">Настройки</button><button type="button" data-ap="tab" data-v="a" class="' + (WGAPT === "a" ? "on" : "") + '">Оформление</button></span>';
    if (WGAPT === "s") return '<div class="ah">' + tabs + '<button type="button" data-ap="x">✕ Готово</button></div>' + wgSetPanel();
    return wgApHTML0().replace('<div class="ah"><b>Оформление</b>', '<div class="ah">' + tabs);
  }
  function wgApHTML0() {
    const a = WG.ap || {}, sw = k => WGAP_SW[k].map(c => '<button type="button" class="sw' + (String(a[k]).toLowerCase() === c ? " on" : "") + '" style="background:' + c + '" data-ap="c" data-k="' + k + '" data-v="' + c + '" title="' + c + '"></button>').join("") + '<input type="color" data-apc="' + k + '" value="' + (a[k] || WGAP_SW[k][0]) + '" title="Свой цвет">';
    return '<div class="ah"><b>Оформление</b><button type="button" data-ap="x">✕ Готово</button></div><div class="at">ТЕМЫ</div><div class="ar">' + WGAP_TH.map((t, i) => '<button type="button" data-ap="th" data-i="' + i + '" style="background:' + t[1].bg + ";color:" + t[1].tx + ";border-color:" + t[1].acc + '">' + t[0] + "</button>").join("") + '</div><div class="at">ФОН</div><div class="ar">' + sw("bg") + '</div><div class="at">ТЕКСТ</div><div class="ar">' + sw("tx") + '</div><div class="at">АКЦЕНТ (кнопки, отметки)</div><div class="ar">' + sw("acc") + '</div><div class="at">РАЗМЕР ШРИФТА</div><div class="ar"><button type="button" data-ap="fs" data-v="-1">A−</button><button type="button" data-ap="fs" data-v="0">A</button><button type="button" data-ap="fs" data-v="1">A+</button><span style="color:var(--sub)">' + Math.round(wgScale() * 100) + '%</span></div><div class="at">ШРИФТ</div><div class="ar">'
      + [["", "Обычный"], ["mono", "Моно"], ["bold", "Жирный"]].map(f => '<button type="button" data-ap="ff" data-v="' + f[0] + '" class="' + ((a.ff || "") === f[0] ? "on" : "") + '">' + f[1] + "</button>").join("") + '</div><div class="ar" style="margin-top:12px"><button type="button" data-ap="reset">↺ Сбросить оформление</button></div>';
  }
  function wgApOpen(d, tab) { if (tab) WGAPT = tab; let el = d.getElementById("wg-ap"); if (!el) { el = d.createElement("div"); el.id = "wg-ap"; d.body.appendChild(el); if (!WGENT) wgResize(Math.max(wgH(), 420)); } el.innerHTML = wgApHTML(); }
  function wgApClose(d) { const el = d.getElementById("wg-ap"); if (el) el.remove(); if (!WGENT) wgResize(wgH()); }
  function wgApInit(d) {
    d.addEventListener("contextmenu", ev => { const t = ev.target; if ((t.closest && t.closest("#wg-ap")) || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return; ev.preventDefault(); wgApOpen(d, "a"); });
    d.addEventListener("change", ev => { const t = ev.target, k = t.dataset && t.dataset.ws; if (!k) return; const was = WG.on; WG[k] = t.type === "checkbox" ? t.checked : (k === "idle" ? t.value : +t.value); wgSave(); WGH = ""; if (k === "ids" && +WG.ids && window.IdleDetector) { try { IdleDetector.requestPermission().then(r => { if (r !== "granted") toast("Без разрешения на определение простоя эта функция не работает"); }); } catch (e) {} } if (k === "on" && WG.on && !was) { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().then(p => { if (p !== "granted") toast("Без разрешения браузера напоминания будут только внутри приложения"); }); else toast("Напоминания включены"); } });
    d.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-ap]"); if (!b) return; const k = b.dataset.ap, v = b.dataset.v;
      if (k === "x") wgApClose(d); else if (k === "tab") { WGAPT = v; wgApOpen(d); } else if (k === "xl") wgExcel(WGW); else if (k === "test") wgNotify("Проверка", "Так будут выглядеть напоминания", "wg-t"); else if (k === "th") wgApSet(WGAP_TH[+b.dataset.i][1], true); else if (k === "c") wgApSet({ [b.dataset.k]: v }, true); else if (k === "ff") wgApSet({ ff: v }, true);
      else if (k === "reset") { WG.ap = {}; wgSave(); wgApAll(); wgApOpen(d); if (!WGENT) wgResize(Math.max(wgH(), 420)); }
      else if (k === "fs") { let i = WGAP_FS.indexOf(wgScale()); if (i < 0) i = 1; i = v === "0" ? 1 : Math.max(0, Math.min(WGAP_FS.length - 1, i + +v)); wgApSet({ fs: WGAP_FS[i] }, true); if (!WGENT) wgResize(Math.max(wgH(), 420)); } });
    d.addEventListener("input", ev => { const t = ev.target; if (t.dataset && t.dataset.apc) wgApSet({ [t.dataset.apc]: t.value }); });
    d.addEventListener("keydown", ev => { if (ev.key === "Escape" && d.getElementById("wg-ap")) { ev.preventDefault(); ev.stopPropagation(); wgApClose(d); } }, true);
  }
  function wgSetup() {
    hwPull();
    const W0 = WGW, d = WGW.document, cs = getComputedStyle(document.getElementById("app") || document.documentElement), v = (n, f) => cs.getPropertyValue(n).trim() || f;
    ["keydown", "mousedown", "mousemove", "wheel", "input", "touchstart"].forEach(ev => W0.addEventListener(ev, () => wgAct(WGF), { passive: true, capture: true }));
    W0.addEventListener("resize", wgSq);
    d.head.innerHTML = '<meta charset="utf-8"><style>:root{--bg:' + v("--card", v("--bg", "#fff")) + ";--tx:" + v("--tx", "#1d1d1f") + ";--sub:" + v("--sub", "#777") + ";--ln:" + v("--ln", "#ddd") + ";--acc:" + v("--acc", "#2a78d6") + "}"
      + "html,body{margin:0;height:100%}body{background:var(--bg);color:var(--tx);font:14px/1.35 system-ui,Segoe UI,Roboto,sans-serif}#wg{padding:12px 14px;box-sizing:border-box;height:100%;display:flex;flex-direction:column;gap:3px}"
      + ".lb{font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--sub)}.ti{font-size:19px;font-weight:700;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.tm{color:var(--sub)}.tm b{color:var(--tx)}"
      + ".cp{display:flex;flex-direction:column;gap:6px;justify-content:center}.cp .r1,.cp .r2{display:flex;align-items:center;gap:8px;min-width:0}.cp .r1 i{width:10px;height:10px;border-radius:50%;flex:none}.cp .r1 b{flex:1;min-width:0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cp .r2{justify-content:space-between;font-size:12.5px;color:var(--sub)}.cp .r2.late{color:#c98500}.cp button{font:inherit;font-size:12.5px;padding:3px 9px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer;white-space:nowrap}.dt{font-size:13px;line-height:1.35;margin:3px 0;overflow:auto;max-height:84px;white-space:pre-wrap}.bar{height:6px;border-radius:3px;background:var(--ln);overflow:hidden;margin:4px 0}.bar i{display:block;height:100%}.ct{font-size:13px;color:var(--sub)}.ct b{color:var(--tx)}.ak{font:11.5px/1.3 ui-monospace,Consolas,monospace;color:var(--sub);background:color-mix(in srgb,var(--ln) 40%,transparent);border-radius:6px;padding:3px 6px;margin:2px 0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer}.tk{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;padding-top:6px;border-top:1px solid var(--ln);font-size:12.5px;color:var(--sub)}.tk b{color:var(--tx)}.tk.late{color:#c98500}.tk.off .tl b{font-size:15px;font-weight:600;opacity:.75}#wg button{transition:background-color .15s,transform .12s,opacity .15s,border-color .15s,box-shadow .15s}#wg button:active{transform:scale(.95)}#wg .bb i{transition:width .8s cubic-bezier(.2,.7,.2,1),background-color .5s}#wg .sb u{transition:left 1s linear}#wg .sb i{transform-origin:left center}#wg .sb i.nw{animation:wgin .55s ease-out both}#wg .ti.sw{animation:wgsw .4s ease-out both}@keyframes wgin{from{opacity:0;transform:scaleX(.25)}to{opacity:1;transform:none}}@keyframes wgsw{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){#wg *{animation:none!important;transition:none!important}}.sgh{font-size:11px;color:var(--sub);padding:2px 8px}.cp .r1,.cp .r2,.cp .r3,.cp .sb,.cp .bdc{flex:none}.cp .r2>span:first-child{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cp .r2 .rg{flex:none}.cp .r2 b.clk{font-size:20px;line-height:1.15;font-weight:700;color:var(--tx);font-variant-numeric:tabular-nums}.cp .r2.late b.clk{color:#b87400}#wg .cp button.mk{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.cp s{text-decoration:none}@media(max-width:300px){.cp s{display:none}}.cp .od{flex:none;width:9px;height:9px;border-radius:50%;background:#e0902b}.tk .tl{display:flex;flex-direction:column;line-height:1.15}.tk .tl b{font-size:22px;font-weight:700}.tk .tl em{font-style:normal;font-size:11.5px}.tk .tb{display:flex;gap:5px;align-items:center}.tk .tb button[data-g=done]{background:var(--acc);border-color:var(--acc);color:#fff;padding:4px 9px}.tk button{font:inherit;font-size:12.5px;padding:4px 10px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer;white-space:nowrap}.tk.late button{background:#c98500;border-color:#c98500;color:#fff}.cx2{display:flex;gap:6px;align-items:flex-start}.cx2 #wf-c{flex:1}.wx{margin-top:5px;flex:none;font:inherit;font-size:12px;padding:6px 9px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--sub);cursor:pointer;white-space:nowrap}.wx.on{background:#d64545;border-color:#d64545;color:#fff}#wf-c,textarea#wf-d,input#wf-m{font:inherit;font-size:13px;padding:6px 8px;margin-top:5px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);width:100%;box-sizing:border-box}.rc,.pl{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;font-size:12px;color:var(--sub);align-items:center}.rc button,.pl button{font:inherit;font-size:12px;padding:2px 8px;border:1px solid var(--ln);border-radius:12px;background:transparent;color:var(--tx);cursor:pointer}.er{color:#d9534f;font-size:12px;min-height:14px;margin-top:3px}.nx{font-size:12.5px;color:var(--sub);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.nx b{color:var(--tx)}"
      + ".sg{display:flex;flex-direction:column;gap:2px;margin:4px 0;max-height:150px;overflow:auto}.sg button{display:flex;justify-content:space-between;gap:8px;text-align:left;font:inherit;font-size:12.5px;padding:4px 8px;border:1px solid transparent;border-radius:7px;background:transparent;color:var(--tx);cursor:pointer}.sg button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.sg button em{font-style:normal;color:var(--sub);white-space:nowrap;font-size:11.5px}.sg button.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,transparent)}.bt{display:flex;gap:8px;margin-top:6px;padding-top:2px}.cp .r3{font-size:12.5px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-left:18px}.cs-x{}#wg-cs{position:fixed;z-index:50;max-height:180px;overflow:auto;background:var(--bg);border:1px solid var(--ln);border-radius:9px;box-shadow:0 6px 18px rgba(0,0,0,.18);padding:3px}#wg-cs .cs{display:flex;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:6px;font-size:13px;cursor:pointer}#wg-cs .cs em{font-style:normal;color:var(--sub);font-size:11.5px;white-space:nowrap}#wg-cs .cs.on,#wg-cs .cs:hover{background:color-mix(in srgb,var(--acc) 14%,transparent)}.hr2.st{margin:4px 0}.hr2.st span{color:var(--sub);font-size:12.5px}.hr2.st input{font:inherit;font-size:13px;padding:5px 7px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx);width:64px;box-sizing:border-box}.hr2.st button{margin-left:auto;font:inherit;font-size:12px;padding:4px 8px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer}#wb-m{width:130px}.tk.rp.run b{color:#2f9e5f}.rpb{white-space:nowrap}.rpb.run{border-color:#2f9e5f!important;color:#2f9e5f!important}.cp .rg{display:flex;gap:6px}.bl{display:flex;flex-direction:column;gap:2px;max-height:190px;overflow:auto;margin:4px 0}.br{display:flex;gap:8px;align-items:baseline;font-size:12.5px;padding:3px 4px;border-radius:7px;background:color-mix(in srgb,var(--ln) 30%,transparent)}.br .t,.br .d{color:var(--sub);white-space:nowrap}.br .x{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.br button{border:0;background:transparent;color:var(--sub);cursor:pointer;font-size:12px}.hn{font-size:12px;color:var(--sub);margin:2px 0 4px}"
      + ".bd{margin:8px 0;padding:7px 9px;border:1px solid var(--ln);border-radius:9px;font-size:12px}.bd .bt{display:flex;justify-content:space-between;gap:8px}.bd .bt span{color:var(--sub)}.bd .bw{margin-top:5px;font-size:11.5px}.bb{height:6px;border-radius:4px;background:color-mix(in srgb,var(--sub) 22%,transparent);overflow:hidden;margin:4px 0}.bb i{display:block;height:100%;border-radius:4px}.bx{color:#d93636;font-weight:600;margin:4px 0;font-size:12px}.bdc{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:11px}.bdc .bb{flex:1;margin:0}.mr{display:flex;gap:6px}.mr textarea#wf-d{flex:1;min-width:0;width:auto;resize:none;field-sizing:content;min-height:3.1em;max-height:9.5em;overflow:auto;line-height:1.35}.mr input#wf-m{width:64px;flex:none;text-align:center}.ft{font-size:12px;color:var(--sub);margin-top:6px}#wb-d,#wb-m,#wb-c{font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);box-sizing:border-box}#wb-d{width:100%}.hl{margin-top:8px;border-top:1px solid var(--ln);padding-top:6px;flex:1;min-height:0;overflow:auto}.hh{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--sub);margin-bottom:4px}.hh b{color:var(--tx);font-size:12.5px}.he{font-size:12.5px;color:var(--sub)}.hr{display:flex;gap:8px;align-items:baseline;font-size:12.5px;padding:4px 4px;border-radius:7px;cursor:pointer}.hr:hover{background:color-mix(in srgb,var(--ln) 45%,transparent)}.hr .t{color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}.hr .d{color:var(--sub);white-space:nowrap;min-width:46px}.hr .x{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.he2{border:1px solid var(--acc);border-radius:10px;padding:8px;margin:4px 0;display:flex;flex-direction:column;gap:5px}.he2 input{font:inherit;font-size:13px;padding:5px 7px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx);width:100%;box-sizing:border-box}.hr2{display:flex;gap:6px;align-items:center}.hr2 input{width:70px}.he2 .bt button:first-child{background:var(--acc);color:#fff}.he2 .bt .dng{color:#d9534f;border-color:#d9534f;flex:none}.bt button{flex:1;font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer}.bt button:first-child{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.sb{position:relative;height:7px;margin:5px 0 2px;border-radius:4px;background:color-mix(in srgb,var(--sub) 22%,transparent);overflow:hidden}.sb i{position:absolute;top:0;bottom:0}.sb u{position:absolute;top:-1px;bottom:-1px;width:2px;background:var(--tx);text-decoration:none}.of{font-size:11.5px;color:#c98500;margin:2px 0}.nt{display:flex;gap:4px;margin-top:8px}.nt input{flex:1;min-width:0;font:inherit;font-size:12.5px;padding:4px 7px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx)}.nt button{font:inherit;font-size:11.5px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx);cursor:pointer;padding:2px 7px}.db{display:flex;gap:3px;align-items:stretch;margin-bottom:6px}.db button{font:inherit;font-size:12px;border:1px solid var(--ln);border-radius:7px;background:transparent;color:var(--tx);cursor:pointer;padding:2px 5px;line-height:1.15;position:relative}.db .dc{flex:1;display:flex;flex-direction:column;align-items:center}.db .dc small{font-size:10.5px;color:var(--sub)}.db .dc.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,transparent)}.db .dc.ms::after{content:\"\";position:absolute;top:2px;right:3px;width:6px;height:6px;border-radius:50%;background:#e0902b}.ds{margin-top:6px;border-top:1px solid var(--ln);padding-top:6px}.dsh{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--sub)}.dsh b{color:var(--tx)}.dsm{font-size:12.5px;color:#c98500;margin:2px 0 4px}.dsm.ok{color:#2f9e5f}.csm{margin:4px 0 6px}.csm>button.ct{all:unset;cursor:pointer;font-size:12.5px;color:var(--sub);padding:2px 0;display:block;width:100%}.csm>button.ct:hover{color:var(--tx)}.csm .cb{margin-top:4px}.csm .ctb{display:flex;gap:4px;margin-bottom:5px}.csm .ctb button{all:unset;cursor:pointer;font-size:11.5px;padding:2px 9px;border-radius:99px;border:1px solid var(--ln);color:var(--sub)}.csm .ctb button.on{background:var(--acc);border-color:var(--acc);color:#fff}.csm .cr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 8px;align-items:center;font-size:12px;margin:3px 0}.csm .cr .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.csm .cr .v{font-variant-numeric:tabular-nums;font-weight:700}.csm .cr .br{grid-column:1/3;height:4px;border-radius:3px;background:color-mix(in srgb,var(--ln) 60%,transparent);overflow:hidden}.csm .cr .br i{display:block;height:100%;border-radius:3px;transition:width .35s ease}.csm .cr.ab{opacity:.7}.csm .tt{display:flex;justify-content:space-between;font-size:12px;margin-top:5px;padding-top:4px;border-top:1px solid var(--ln)}.dsr{font-size:12.5px;color:var(--sub);margin:0 0 4px}.dsr b{color:var(--tx)}.gl{max-height:132px;overflow:auto;display:flex;flex-direction:column;gap:2px}.gp{display:flex;gap:8px;align-items:baseline;font-size:12.5px;padding:3px 6px;border-radius:7px;border:1px dashed color-mix(in srgb,#e0902b 70%,transparent);cursor:pointer}.gp:hover{background:color-mix(in srgb,#e0902b 12%,transparent)}.gp .t,.gp .d{white-space:nowrap}.gp .d{color:var(--sub)}.gp .x{flex:1;text-align:right;color:var(--sub);font-size:11.5px}"
      + "#wg .db1{display:flex;gap:4px;margin-bottom:4px}#wg .db1 button{font:inherit;font-size:12.5px;padding:3px 9px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer}#wg .db1 .dl{flex:1;color:var(--sub)}#wg .db1 button:disabled{opacity:.35;cursor:default}.mdot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#e0902b;vertical-align:middle}#wg .db{align-items:center}"
      + ".tr{display:flex;align-items:center;gap:8px}.tr .ti{flex:1;min-width:0}.tr .tg{margin-left:auto;flex:none}.tg{font-size:11px;font-weight:600;padding:1px 7px;border-radius:9px;background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--acc);margin-left:4px;white-space:nowrap}"
      + "#wg .ad{margin:2px 0 4px}#wg .ab{font:inherit;font-size:12px;padding:3px 10px;border-radius:12px;border:1px dashed var(--ln);background:transparent;color:var(--acc);cursor:pointer}#wg .ab:hover{background:color-mix(in srgb,var(--acc) 12%,transparent)}#wg .tk{flex-direction:column;align-items:stretch;gap:8px}#wg .tk .tt{display:flex;align-items:center;gap:10px}#wg .tk .tl{flex-direction:row;align-items:baseline;gap:8px}#wg .tk .tl b{font-size:24px;line-height:1}#wg .tk .tl em{font-size:12px}#wg .lt{font-size:12px;font-weight:600;padding:3px 10px;border-radius:12px;background:#c98500;color:#fff;white-space:nowrap}#wg .tk .tb{display:flex;gap:6px}#wg .tk .tb button{background:transparent;border-color:var(--ln);color:var(--tx)}#wg .tk .tb .mk{flex:none;font-size:13px;font-weight:600;padding:5px 12px;background:var(--acc);border-color:var(--acc);color:#fff}#wg .tk .tb .mk kbd{font:inherit;font-size:11px;opacity:.75;border:1px solid currentColor;border-radius:4px;padding:0 4px;margin-left:4px}#wg .tk .tb .ic{width:30px;padding:5px 0;text-align:center;font-size:13px}#wg .tk .tb [data-g=set]{margin-left:auto}#wg .tk .tb .sm{font-size:12.5px;padding:5px 9px}#wg .adl{display:block;border:0;background:none;padding:3px 0;font:600 12.5px/1.4 system-ui,sans-serif;color:var(--acc);cursor:pointer}#wg .adl:hover{text-decoration:underline}#wg .pst{display:flex;gap:6px;margin:4px 0}#wg .pst button{font:inherit;font-size:13px;border:1px solid var(--ln);border-radius:8px;background:transparent;color:var(--tx);cursor:pointer}#wg .pst .mk{flex:1;padding:7px 12px;font-weight:600;background:var(--acc);border-color:var(--acc);color:#fff}#wg .pst .ic{width:32px}#wg{padding:9px 12px;gap:2px}#wg .db1{margin-bottom:2px}#wg .tk{gap:6px;margin-top:4px;padding-top:5px}#wg .bd{margin:4px 0 0}#wg .hl{margin-top:4px;padding-top:4px}#wg .tk .tb button[data-g=done]{color:#2f9e5f;border-color:#2f9e5f;background:transparent}#wg .tk.late .tb button{background:transparent}#wg .tk.late .tb .mk{background:var(--acc)}"
      + "#wg .al{display:flex;align-items:center;gap:7px;width:100%;box-sizing:border-box;min-height:30px;padding:4px 9px;margin:0 0 4px;border:0;border-radius:8px;background:#b45309;color:#fff;font:inherit;font-size:13px;text-align:left;cursor:pointer;flex:none}#wg .cp .al{margin:0}#wg .al svg{flex:none}#wg .al b{flex:1;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#wg .al em{font-style:normal}#wg .al span{flex:none;text-decoration:underline;text-underline-offset:2px}#wg .bd{border:0;padding:2px 0;margin:6px 0 2px}#wg .bd .bt{font-size:12.5px}#wg .bd .bt span{color:var(--sub)}#wg .bd .bw{font-size:11.5px;margin-top:2px}#wg .hl{margin-top:6px}#wg .hl .hh{font-size:12.5px;align-items:center}#wg .hl .hh span{margin-left:auto}#wg .hl .hh .pl{display:flex;align-items:center;justify-content:center;min-width:0;width:26px;height:26px;padding:0;border-radius:8px;border:1px solid var(--ln);background:transparent;color:var(--acc);font-size:15px;line-height:1;cursor:pointer;flex:none}#wg .hl .hh .pl:hover{border-color:var(--acc)}#wg .hl .hh b{font-size:13.5px}#wg .hl .hh span b{color:var(--tx)}#wg .bb.dp{height:5px;margin:3px 0 4px}#wg .hl .gp,#wg .hl .hr{margin:1px 0}#wg .hw{margin:3px 0}#wg .hw>button{border:0;background:none;color:var(--acc);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;padding:2px 0}#wg .hwb{max-height:230px;overflow:auto;font-size:13px;line-height:1.4;background:color-mix(in srgb,var(--tx) 6%,transparent);border-radius:8px;padding:8px;margin-top:3px}#wg .hwm{display:flex;gap:6px;margin-top:6px}#wg .hwm img{flex:1;min-width:0;max-width:100%;max-height:96px;object-fit:cover;border-radius:6px;cursor:zoom-in;border:1px solid var(--ln)}</style>";
    { const st = d.createElement("style"); st.textContent = CKWCSS; d.head.appendChild(st); } wgApStyle(d); d.title = "Сейчас по плану"; d.body.innerHTML = '<div id="wg"></div>'; WGH = "";
    d.getElementById("wg").addEventListener("click", ev => { const b = ev.target.closest("[data-g]"); if (!b) return; const g0 = b.dataset.g;
      if (g0 === "alert") { window.__big.raise(true); return; }
      if (g0 === "how") { HW.o = !HW.o; WGH = ""; wgDraw(); return; }
      if (g0 === "ck") { ckTick(b.dataset.k, b.dataset.id, b.dataset.d); WGH = ""; wgDraw(); return; }
      if (g0 === "ckt") { CKO = !CKO; WGH = ""; wgDraw(); return; }
      if (g0 === "ckx") { CKX = CKX === b.dataset.k ? "" : b.dataset.k; WGH = ""; wgDraw(); return; }
      if (g0 === "ckc") { CKO = true; WG.cm = false; wgSave(); wgResize(wgH()); WGH = ""; wgDraw(); return; }
      if (g0 === "hwc") { HW.o = true; WG.cm = false; wgSave(); wgResize(wgH()); WGH = ""; wgDraw(); return; }
      if (g0 === "hwimg") { const c = wgState().cur, h = c && hwOf(c.t), im = h && h.im && h.im[+b.dataset.i]; if (im) wgHwBig(WGW.document, im); return; }
      if (g0 === "set") { const D2 = WGW.document; if (D2.getElementById("wg-ap")) wgApClose(D2); else wgApOpen(D2, "s"); return; } if (g0 === "cm") { WG.cm = !WG.cm; wgSave(); if (!WG.cm) wgResize(wgH()); WGH = ""; wgDraw(); return; } if (g0 === "csum") { WG.cs = !WG.cs; wgSave(); WGH = ""; wgDraw(); return; } if (g0 === "cstab") { WG.ct = b.dataset.t === "w" ? "w" : "d"; wgSave(); WGH = ""; wgDraw(); return; } if (g0 === "dtog") { WGDX = !WGDX; WGH = ""; wgDraw(); return; } if (g0 === "dprev" || g0 === "dnext" || g0 === "dsel" || g0 === "dtoday") { if (g0 === "dsel") WGDX = false; const td = todayISO(); let nd = g0 === "dprev" ? addDays(wgDay(), -1) : g0 === "dnext" ? addDays(wgDay(), 1) : g0 === "dsel" ? b.dataset.d : td; if (nd > td) nd = td; WGD = nd === td ? "" : nd; WGH = ""; wgDraw(); return; } if (g0 === "addany") { const day = wgDay(), td = todayISO(); if (day === td) { wgForm(true); return; } const I = wgDayInfo(day), g = I.gaps[0], a = I.last || wgMs(WS(), day), e = wgMs(1439, day); if (g) { wgForm(true, { a: g[0], b: g[1], day }); return; } wgForm(true, { a: Math.min(a, e - 3600000), b: e, day }); return; } if (g0 === "gap") { wgForm(true, { a: +b.dataset.a, b: +b.dataset.b, day: wgDay() }); return; } if (g0 === "same") { wgSame(); return; } if (g0 === "nt0" || g0 === "nt1") { wgNewTask(g0 === "nt1" ? 1 : 0); return; } if (g0 === "mark") { wgForm(true); return; } if (g0 === "cancel") { wgForm(false); return; } if (g0 === "wx") { if (WGF) { WGF.x = !WGF.x; b.classList.toggle("on", WGF.x); } return; } if (g0 === "save") { wgFCommit(true); return; }
      if (g0 === "ludel") { if (WGF) { WGF.lunch = null; WGF.lunchOff = 1; wgFInfo(); } return; } if (g0 === "fdel") { if (WGF) { WGF.rows.splice(+b.dataset.i, 1); wgFInfo(); } return; }
      if (g0 === "ed") { WGE = { id: b.dataset.id }; const r = WGW.document.getElementById("wg"); WGH = ""; WGE0 = 1; r.innerHTML = wgBody(wgState()) + wgTimer() + wgListHTML(); return; } if (g0 === "ecancel") { WGE = null; WGH = ""; wgDraw(); return; } if (g0 === "esave") { wgEditSave(); return; }
      if (g0 === "edel") { if (!WGE) return; if (!WGE.del) { WGE.del = 1; WGW.document.getElementById("wg").innerHTML = wgBody(wgState()) + wgTimer() + wgListHTML(); return; } const id = WGE.id; WGE = null; delLog(id); WGH = ""; toast("Запись удалена"); render(); wgDraw(); return; }
      if (g0 === "sg") { if (ev.detail >= 2) wgFCommit(false); else wgPick(+b.dataset.i); return; } if (g0 === "pickc") { WGW.document.getElementById("wf-c").value = b.dataset.v; WGW.document.getElementById("wf-d").focus(); return; }
      if (g0 === "plan") { const t = S.tasks[b.dataset.id]; if (t && WGF) { const m = catMain(t); WGW.document.getElementById("wf-c").value = m ? m.name : ""; WGW.document.getElementById("wf-d").value = t.title || ""; WGF.tid = t.id; WGW.document.getElementById("wf-d").focus(); } return; }
      const c = wgState().cur; if (!c) return;
      if (b.dataset.g === "ahk") { const tx = wgAhk(c.t); const ok = () => { b.dataset.old = b.dataset.old || b.textContent; b.textContent = "✓ скопировано"; setTimeout(() => { b.textContent = b.dataset.old; }, 1200); }; try { (WGW.navigator.clipboard || navigator.clipboard).writeText(tx).then(ok, () => navigator.clipboard.writeText(tx).then(ok, () => toast("Не удалось скопировать"))); } catch (e) { toast("Не удалось скопировать"); } return; }
      if (b.dataset.g === "done") toggleDone(c.t.id); else upd(c.t.id, { est_minutes: Math.min(960, (c.t.est_minutes || 30) + 15) });
      WGH = ""; render(); wgDraw(); });
    d.addEventListener("keydown", wgHotkey);
    d.getElementById("wg").addEventListener("keydown", ev => { if (WGE) { if (ev.key === "Escape") { ev.preventDefault(); WGE = null; WGH = ""; wgDraw(); } else if (ev.key === "Enter") { ev.preventDefault(); wgEditSave(); } return; } const f = WGF; if (!f) return; const t = ev.target;
      if (ev.key === "Escape") { ev.preventDefault(); wgForm(false); return; }
      if (t.id === "wf-d" && (ev.key === "ArrowDown" || ev.key === "ArrowUp") && f.sg.length && !((t.clientHeight > (parseFloat(getComputedStyle(t).lineHeight) || 20) * 1.6) && !ev.altKey && (ev.key === "ArrowUp" ? t.selectionStart > 0 : t.selectionEnd < t.value.length))) { ev.preventDefault(); f.si = (f.si + (ev.key === "ArrowDown" ? 1 : f.sg.length - 1)) % f.sg.length; f.nav = true; f.catAuto = true; wgSugDraw(); return; }
      if (ev.key !== "Enter") return; ev.preventDefault();
      const D = WGW.document;
      if (t.id === "wf-d") { const e = f.sg[f.si]; if (e && f.nav && wnrm(e.t) !== wnrm(t.value)) { f.nav = false; wgPick(f.si); return; } if (!t.value.trim() && f.rows.length && !D.getElementById("wf-m").value.trim()) { wgFCommit(true); return; } D.getElementById("wf-m").focus(); return; }
      if (t.id === "wf-m" || t.id === "wf-t0" || t.id === "wf-t1") { if (t.id !== "wf-m") { D.getElementById("wf-d").focus(); return; } const r = wgResolve(D.getElementById("wf-c").value); if (!r || Array.isArray(r)) { D.getElementById("wf-c").focus(); return; } wgFCommit(false); return; }
      if (!t.value.trim()) { const rc = wgRecent()[0]; if (rc) t.value = rc; } const r = wgResolve(t.value); if (r && !Array.isArray(r)) t.value = r; wgFCommit(false); });
    d.getElementById("wg").addEventListener("keydown", ev => { if (ev.target && ev.target.id === "wg-nt" && ev.key === "Enter") { ev.preventDefault(); wgNewTask(ev.shiftKey ? 1 : 0); } });
    d.getElementById("wg").addEventListener("input", ev => { if (!WGF) return; if (ev.target.id === "wf-d") { const f0 = WGF, base = f0.pk && wnrm(f0.pk.t), cur = wnrm(ev.target.value); f0.nav = false; if (base && cur.indexOf(base) === 0) { f0.tid = f0.pk.tid; f0.catAuto = false; if (f0.pk.cat && !d.getElementById("wf-c").value.trim()) d.getElementById("wf-c").value = f0.pk.cat; } else { f0.pk = null; f0.tid = null; f0.catAuto = true; } f0.si = 0; wgSugDraw(); } else if (ev.target.id === "wf-c") WGF.catAuto = false; });
    wgCsInit(d); wgApInit(d);
    W0.addEventListener("pagehide", () => { if (!WGENT && W0 === WGW && !wgUnl) { WG.want = false; wgSave(); } if (!WGENT && W0 !== WGW) return; if (WGENT) { if (W0 === WGPOP) { wgEnd(); return; } if (W0 === WGPIP) { WGPIP = null; return; } } WGE = null; WGW = null; WGH = ""; wgRepAcc(); WGF = null; edRefresh(); });
    wgDraw(); edRefresh();
  }
  let AC = null;
  function wgBeep() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.25); } catch (e) {} }
  function wgNotify(title, body, tag, data) {
    let shown = false;
    try { if ("Notification" in window && Notification.permission === "granted") { shown = true; const o = { body, tag, renotify: true }; if (data) o.data = data;
      (navigator.serviceWorker ? navigator.serviceWorker.getRegistration() : Promise.resolve(null)).then(r => r ? r.showNotification(title, o) : new Notification(title, o)).catch(() => { try { new Notification(title, o); } catch (e) {} }); } } catch (e) {}
    if (!shown) toast(title + " — " + body, { ms: 8000 });
    if (WG.snd) wgBeep();
    if (WG.spk) try { const u = new SpeechSynthesisUtterance(title + ". " + body); u.lang = "ru-RU"; speechSynthesis.speak(u); } catch (e) {}
  }
  const wgSent = (() => { try { const o = JSON.parse(localStorage.getItem("mytasks_wpwg_sent") || "{}"); if (o.d === todayISO() && o.k) return o; } catch (e) {} return { d: todayISO(), k: {} }; })();
  function wgOnce(key) { if (wgSent.d !== todayISO()) { wgSent.d = todayISO(); wgSent.k = {}; } if (wgSent.k[key]) return false; wgSent.k[key] = 1; try { localStorage.setItem("mytasks_wpwg_sent", JSON.stringify(wgSent)); } catch (e) {} return true; }
  /* простой: Idle Detection (нужно разрешение Chrome) — вернулся после паузы → «Что это было?» на этот отрезок */
  let WGIDLE = 0, WGIDD = null;
  function wgIdleStart() {
    if (WGIDD || !+WG.ids || !window.IdleDetector) return;
    try { navigator.permissions.query({ name: "idle-detection" }).then(r => { if (r.state !== "granted" || WGIDD) return; WGIDD = new IdleDetector();
      WGIDD.addEventListener("change", () => { const us = WGIDD.userState;
        if (us === "idle") WGIDLE = Date.now() - Math.max(60000, WG.ids * 60000);
        else if (us === "active" && WGIDLE) { const a = WGIDLE, b = Date.now(); WGIDLE = 0; const n = new Date(), h = n.getHours() * 60 + n.getMinutes();
          if (b - a >= WG.ids * 60000 && !dayOff(todayISO()) && h >= WS() && h <= 1439 && a > wgMarkMs() - 60000) { wgNotify("Тебя не было " + wgHM(a) + "–" + wgHM(b), "Что это было? Нажми — внести отрезок.", "wg-i", { wga: 1, gap: 1 }); try { if (wgOpened() && !WGF) wgForm(true, { a, b, day: todayISO() }); } catch (e) {} } } });
      WGIDD.start({ threshold: Math.max(60000, WG.ids * 60000) }).catch(() => { WGIDD = null; }); }).catch(() => {}); } catch (e) {}
  }
  /* ===== крупное предупреждение о совещании (за 10 мин): плашка на странице + в окне виджета, системное уведомление, звук ===== */
  const MT = { snz: {}, on: null, shown: null };
  const mtLead = () => { try { const v = +localStorage.getItem("mytasks_mtlead"); return v > 0 ? v : 10; } catch (e) { return 10; } };
  const mtOnCfg = () => { try { return localStorage.getItem("mytasks_mtoff") !== "1"; } catch (e) { return true; } };
  const isMeet = t => /совещан|отсутств/i.test(t.category || "");   // встреча — по сохранённой категории дела, даже если в аналитике она идёт под своей
  function mtList() { const td = todayISO(), n = wgNow(), a = []; for (const id in S.tasks) { const t = S.tasks[id]; if (t.done || !t.plan_start || dayOf(t.plan_start) !== td) continue; if (!isMeet(t)) continue; const s = minOf(t.plan_start), e = Math.min(s + (t.est_minutes || 30), 1440); if (n < e) a.push({ t, s, e, k: t.id + "@" + t.plan_start }); } return a.sort((x, y) => x.s - y.s); }
  /* крупное окно «переход»: за N мин до конца текущей плановой задачи (и начала следующей); совещания/отсутствие — своей плашкой */
  function mtTr(n) {
    const lead = +WG.trm; if (!lead) return null; const st = wgState(), c = st.cur, x = st.nxt, isM = isMeet, cc = c && !isM(c.t) ? c : null, xx = x && !isM(x.t) ? x : null;
    if (cc && x && isM(x.t) && x.s - cc.e <= 15 && mtLead() >= lead) return null;   // дальше совещание — о нём отдельное окно, второй сигнал не нужен
    if (cc && cc.e - n <= lead && cc.e - cc.s > lead) { const nx = xx && xx.s - cc.e <= 15 ? xx : null; return { k: "tr" + cc.t.id + ">" + (nx ? nx.t.id : "") + "@" + cc.e, s: cc.e, a: tName(cc.t), b: nx ? tName(nx.t) : "", bs: nx ? nx.s : 0, left: cc.e - n, tr: 1 }; }
    if (!cc && xx && xx.s - n <= lead && xx.s >= n) return { k: "tr>" + xx.t.id + "@" + xx.s, s: xx.s, a: "", b: tName(xx.t), bs: xx.s, left: xx.s - n, tr: 1 };
    return null;
  }
  function mtHTML(m, n) {
    if (m.tr) { const L = wgDur(Math.max(1, m.left)), two = m.a && m.b;
      return window.__big.card({ i: "next", c: "#7048b8", h: "Через " + L + (m.a ? " заканчивай" : " начинай"), n: two ? m.b : (m.b || m.a), t: two ? "Сейчас: " + m.a + ", до " + hh(m.s) + (m.bs && m.bs !== m.s ? ". Следующее с " + hh(m.bs) : "") : m.a ? "До " + hh(m.s) + ", дальше свободно" : "Начало в " + hh(m.s), b: [["hide", "Понял", "p"]] }); }
    const left = m.s - n, ab = isAbsT(m.t), ww = ab ? "Отсутствие" : "Совещание"; let rm = ""; try { rm = roomFor(m.t) || ""; } catch (e) {}
    return window.__big.card({ i: ab ? "door" : "cal", c: "#c2410c", h: left > 0 ? ww + " через " + wgDur(left) : ww + " уже идёт", n: tName(m.t), t: hh(m.s) + "–" + hh(m.e) + (typeof rm === "string" && rm ? ", " + rm : ""), b: [["hide", "Понял", "p"], ["snz", "Напомнить через 5 мин"]] }); }
  window.__brHook = { win: () => { try { return WGPIP && !WGPIP.closed ? WGPIP : wgOpened() ? WGW : null; } catch (e) { return null; } }, draw: () => { try { const s = wgAlert(); if (s !== WGAL) { WGAL = s; wgDraw(); } } catch (e) {} } };
  /* в виджете — только строка «ждёт ответа», клик открывает окно по центру */
  let WGAL = "";
  function wgAlert() { let q = null; try { q = window.__big && window.__big.wide() ? window.__big.strip() : null; } catch (e) {} if (!q) return "";
    return '<button type="button" class="al" data-g="alert" title="Открыть окно напоминания"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg><b>' + esc(q.t) + "</b>" + (q.n > 1 ? "<em>+" + (q.n - 1) + "</em>" : "") + "<span>Открыть</span></button>"; }
  function mtHide(snooze) { const m = MT.shown; if (!m) return; if (snooze) MT.snz[m.k] = Date.now() + 5 * 60000; else wgOnce("mtd" + m.k); MT.shown = null; window.__big.draw(); }
  window.__big.set("mt", { html: () => MT.shown ? mtHTML(MT.shown, wgNow()) : "", act: a => mtHide(a === "snz"), strip: () => { const m = MT.shown; return m ? { t: m.tr ? "Через " + wgDur(Math.max(1, m.left)) + ": " + (m.b || "конец дела") : hh(m.s) + " " + tName(m.t), n: 1 } : null; } });
  function mtShow(m, n) {
    const first = !MT.shown || MT.shown.k !== m.k; MT.shown = m; if (!first) { window.__big.draw(); return; }
    window.__big.raise();
    if (m.tr) { wgNotify("Через " + wgDur(Math.max(1, m.left)) + (m.b ? ": " + m.b : " конец дела"), m.a ? "Сейчас: " + m.a + ", до " + hh(m.s) : "Начало в " + hh(m.s), "wg-tr", { wga: 0 }); return; }
    wgNotify((isAbsT(m.t) ? "Отсутствие" : "Совещание") + (m.s > n ? " через " + wgDur(m.s - n) : " уже идёт") + ": " + tName(m.t), hh(m.s) + "–" + hh(m.e), "meet-" + m.t.id, { wga: 0 });
    let k = 1; const bp = () => { if (!WG.snd || MT.shown !== m) return; wgBeep(); if (++k < 3) setTimeout(bp, 700); }; setTimeout(bp, 700);
  }
  function mtTick() {
    if (!mtOnCfg()) { if (MT.shown) mtHide(true); return; }
    const n = wgNow(), lead = mtLead(), list = mtList(), sent = k => { try { return !!wgSent.k[k]; } catch (e) { return false; } };
    const mDue = list.filter(m => m.s - n <= lead && n < m.e && !((MT.snz[m.k] || 0) > Date.now()) && !sent("mtd" + m.k));
    if (MT.shown && MT.shown.tr) { const t2 = mtTr(n); if (!t2 || t2.k !== MT.shown.k || Date.now() - MT.shown.at > 120000 || mDue.length) mtHide(false); else { MT.shown.left = t2.left; mtShow(MT.shown, n); return; } }
    if (MT.shown && !list.some(x => x.k === MT.shown.k)) { mtHide(true); return; }
    if (MT.shown) { mtShow(list.find(x => x.k === MT.shown.k), n); return; }
    for (const m of list) { if (m.s - n > lead || n >= m.e) continue; if ((MT.snz[m.k] || 0) > Date.now()) continue; try { if (wgSent.k["mtd" + m.k]) continue; } catch (e) {} mtShow(m, n); break; }
    if (!MT.shown && WG.on) { const t2 = mtTr(n); if (t2 && !sent("mtd" + t2.k)) { t2.at = Date.now(); mtShow(t2, n); } }
  }
  function wgTick() {
    try { mtTick(); } catch (e) {}
    wgDraw(); if (!WG.on) return;
    const st = wgState(), n = st.n, c = st.cur, x = st.nxt;
    if (+WG.gp && !WGF) { const nd = new Date(), nm = nd.getHours() * 60 + nd.getMinutes();
      if (!dayOff(todayISO()) && nm >= +WG.gp && nm < +WG.gp + 90) { const I = wgDayInfo(todayISO()), gs = I.gaps.filter(g => g[1] - g[0] >= 5 * 60000);
        if (gs.length && wgOnce("g" + todayISO())) wgNotify("Есть пропуски за сегодня", gs.slice(0, 3).map(g => wgHM(g[0]) + "–" + wgHM(g[1])).join(", ") + (gs.length > 3 ? " и ещё " + (gs.length - 3) : "") + " · не хватает " + wgDur(Math.round(Math.max(0, I.norm - I.rec))) + ". Нажми — внести.", "wg-g", { wga: 1, gap: 1 }); } }
    wgIdleStart();
    if (+WG.ev && !WGF) { const nd = new Date(), nm = nd.getHours() * 60 + nd.getMinutes();
      if (!dayOff(todayISO()) && nm >= +WG.ev && nm < +WG.ev + 90 && wgOnce("ev" + todayISO())) { const I = wgDayInfo(todayISO()), by = {}; for (const id in S.time_log) { const l = S.time_log[id]; if (l.kind === "p" || !l.start_at || !l.end_at || dayOf(l.start_at) !== todayISO() || !l.wcat || catGroup(l.wcat) === "Обед") continue; by[l.wcat] = (by[l.wcat] || 0) + (Date.parse(l.end_at) - Date.parse(l.start_at)) / 60000; }
        const top = Object.keys(by).sort((a, b) => by[b] - by[a]).slice(0, 3).map(k => k + " " + wgDur(Math.round(by[k]))).join(", "), gs = I.gaps.filter(g => g[1] - g[0] >= 5 * 60000);
        wgNotify("Итог дня: " + wgDur(Math.round(I.rec)) + " из " + wgDur(Math.round(I.norm)), (top || "записей нет") + (gs.length ? " · пропусков: " + gs.length + " (" + wgDur(Math.round(gs.reduce((q, g) => q + (g[1] - g[0]) / 60000, 0))) + ")" : " · пропусков нет"), "wg-ev", gs.length ? { wga: 1, gap: 1 } : { wga: 1 }); } }
    if (WG.ask && !WGF && !wgWk() && new Date().getHours() < 17) { const m = wgMarkMs(); if (m) { const base = Math.max(m, WG.lastAsk || 0), wait = WG.lastAsk && WG.lastAsk > m ? Math.max(5, Math.round(WG.ask / 3)) : WG.ask; if (!WGIDLE && Date.now() - base >= wait * 60000) { WG.lastAsk = Date.now(); wgNotify("Что делал?", "Прошло " + wgDur((Date.now() - m) / 60000) + " с " + wgHM(m) + ". Нажми — откроется «Засечка».", "wg-a", { wga: 1 }); } } }
    if (c) { const k = c.t.id + "@" + c.t.plan_start;
      if (WG.ns && n - c.s < 5 && wgOnce("s" + k)) wgNotify("Сейчас: " + tName(c.t), hh(c.s) + "–" + hh(c.e) + " · " + wgDur(c.e - c.s), "wg-s");
    }
  }
  setInterval(() => { [WGW, WGPIP].forEach(w => { try { if (!w || w.closed) return; const d = w.document, m = wgMarkMs(); if (m) d.querySelectorAll(".clk").forEach(e => { e.textContent = wgClk(Date.now() - m); }); if (WGF) { const e = d.getElementById("wf-ft"); if (e) e.textContent = wgFtTxt(); } } catch (e) {} }); }, 1000);
  setInterval(wgTick, 10000); setTimeout(wgTick, 3000);
  function wgExcel(win) {
    const ds = W.v === "day" ? [W.day || todayISO()] : days(), f = d => d.slice(8, 10) + "." + d.slice(5, 7) + "." + d.slice(0, 4), rows = [];
    ds.forEach(d => { const L = Object.values(S.time_log).filter(l => l.start_at && l.end_at && l.wcat && l.kind !== "p" && dayOf(l.start_at) === d).sort((a, b) => (a.start_at > b.start_at ? 1 : -1)); L.forEach(l => rows.push([f(d), hh(minOf(l.start_at)), hh(minOf(l.end_at)), "", l.wcat, catGroup(l.wcat), String(l.title || "").replace(/[\t\r\n]+/g, " ")].join("\t"))); });
    if (!rows.length) { toast("За показанный период нет записей журнала с категорией"); return; }
    const tx = rows.join("\n"); ((win && win.navigator.clipboard || navigator.clipboard) ? (win && win.navigator.clipboard || navigator.clipboard).writeText(tx) : Promise.reject()).then(() => toast("Скопировано строк: " + rows.length + " — вставь в таблицу Excel"), () => toast("Не удалось скопировать"));
  }
  /* ===== Мастер «Спланировать неделю» (🧙): средние по истории → слоты (задачи-заготовки в «Копиях плана») на выбранную неделю ===== */
  /* «План недели»: окна под совещания из утверждённого плана (пока в них ничего не стоит) */
  function wpWinHTML(d, lo, PM) { try { if (dayOff(d) || W.md === "f") return ""; const R = revGet(W.mon).revs, x = R[R.length - 1], i = days().indexOf(d); if (!x || !x.state || i < 0) return ""; return (x.state.r || []).filter(q => wzIsWin(q) && q.days[i] && q.st != null && q.st >= lo * 60 && q.st + q.dur <= W.hi * 60 && !planOf(d).some(t => t.s < q.st + q.dur && t.s + t.d > q.st)).map(q => '<div class="wp-ln ww" style="top:' + (q.st - lo * 60) * PM + "px;height:" + q.dur * PM + 'px"><span>под совещания</span></div>').join(""); } catch (e) { return ""; } }
  const catCanon = n => { const q = String(n || "").trim().toLowerCase(), g = catDict(); for (const k in g) { const f = g[k].find(x => String(x).toLowerCase() === q); if (f) return f; } return String(n || "").trim(); };
  const WZ = { pt: {}, ly: "w", pin: {}, debt: {}, dov: {}, ed: null, undo: [], redo: [], z: 1.05, zx: 1, rd: 5, open: false, st: 1, per: 4, wk: [], cats: [], rules: [], order: [], ovr: {}, skip: {}, lay: null, drag: null };
  const WZD = ["Пн", "Вт", "Ср", "Чт", "Пт"], WZK = "mytasks_wpwz";
  try { const o = JSON.parse(localStorage.getItem(WZK) || "{}"); if (o.rules) WZ.rules = o.rules; if (o.order) WZ.order = o.order; if (o.per) WZ.per = o.per; if (o.off) WZ.offs = o.off; } catch (e) {}
  const wzSave = () => { try { localStorage.setItem(WZK, JSON.stringify({ rules: WZ.rules.filter(r => !r.ev), order: WZ.order, per: WZ.per, off: WZ.cats.filter(c => !c.on && !c.cu).map(c => c.k) })); } catch (e) {} wzRulesUp(); };
  /* постоянные правила («Каждую неделю» и окна под совещания) — в общих настройках, чтобы не терялись при смене адреса сайта и были на телефоне */
  const wzStd = l => (l || []).filter(x => !x.ev && !x.b24 && (x.n || "").trim()).map(x => ({ kind: x.kind, n: x.n, st: x.st, dur: x.dur, days: x.days.slice(), cat: x.cat }));
  function wzRulesUp() { const l = wzStd(WZ.rules); if (!l.length && !(PR.wrul && PR.wrul.length)) return; if (JSON.stringify(l) === JSON.stringify(PR.wrul || [])) return; PR.wrul = l; if (X.savePrefs) X.savePrefs(); }
  const wzPrevRev = () => { for (let k = 1; k <= 5; k++) { const R = revGet(addDays(W.mon, -7 * k)).revs, x = R[R.length - 1]; if (x && x.slots && x.slots.length) return x; } return null; };
  function wzRulesIn() {   // новая неделя: общие настройки → то, что в этом браузере → прошлый утверждённый план
    const loc = wzStd(WZ.rules), pv = wzPrevRev(), src = PR.wrul && PR.wrul.length ? PR.wrul : loc.length ? loc : wzStd(pv && pv.state && pv.state.r); WZ.rules = JSON.parse(JSON.stringify(src || [])); wzRulesUp();
  }
  const WZWN = "Окно под совещания", wzIsWin = x => x.kind === "free" && !x.ev;
  /* сколько времени недели держим под совещания: окна минус обед, нерабочее время и то, что в них уже стоит */
  function wzWinMin(L) { let m = 0; days().forEach((d, i) => { if (wzLeft().indexOf(i) < 0 || !L.days[d]) return; const A = new Uint8Array(1440); L.days[d].busy.forEach(b => { if (b[2] === "свободно") A.fill(1, Math.max(b[0], WS()), Math.max(0, Math.min(b[1], WE()))); }); A.fill(0, LUNCH[0], LUNCH[1]); L.days[d].sl.forEach(x => A.fill(0, x.s, x.s + x.d)); m += A.reduce((a, v) => a + v, 0); }); return m; }
  const wzWinHTML = () => { const l = WZ.rules.map((x, i) => [x, i]).filter(x => wzIsWin(x[0]));
    return '<h4>Окна под совещания<button type="button" class="wz-lk" data-z="wwadd">+ Добавить</button></h4>' + (l.length ? l.map(x => { const q = x[0], i = x[1]; return '<div class="wz-ww"><div><input class="wz-in" data-z="wws" data-i="' + i + '" value="' + (q.st == null ? "" : hh(q.st)) + '" inputmode="numeric" aria-label="Начало окна"><span>–</span><input class="wz-in" data-z="wwe" data-i="' + i + '" value="' + (q.st == null ? "" : hh(q.st + (q.dur || 0))) + '" inputmode="numeric" aria-label="Конец окна"><button type="button" class="wz-ibt" data-z="rx" data-i="' + i + '" title="Убрать окно" aria-label="Убрать окно">' + wi("x") + "</button></div>" + wzDays(q.days, "rdy", i) + "</div>"; }).join("") + '<p class="wz-hn">Каждую неделю остаются пустыми: сюда могут поставить совещание</p>' : '<p class="wz-hn">Не заданы. Добавь часы, которые мастер каждую неделю будет оставлять пустыми, чтобы туда могли поставить совещание</p>'); };
  /* порядок дел в дне берём из прошлого утверждённого плана, один и тот же на все дни */
  function wzSeq() {
    const pv = wzPrevRev(); if (!pv) return; const all = {};
    pv.slots.forEach(x => { if (x.ev || x.ot || !x.k || /^(r:|ot:)|~v\d$/.test(x.k)) return; const k = x.k.split("~")[0]; (all[k] = all[k] || []).push(x.s); });
    const med = {}; Object.keys(all).forEach(k => { const a = all[k].sort((p, q) => p - q); med[k] = a[a.length >> 1]; }); const pos = {}; WZ.order.forEach((k, i) => { pos[k] = 1e5 + i; });
    const srt = f => WZ.order.slice().sort((a, b) => f(a) - f(b)); WZ.order = srt(k => med[k] != null ? med[k] : pos[k]); WZ.ovr = {};
  }
  const wzCmK = "mytasks_wpwz_cm", wzCmG = () => { try { return JSON.parse(localStorage.getItem(wzCmK) || "{}"); } catch (e) { return {}; } };
  const wzCmS = (n, c) => { try { const m = wzCmG(), k = wnrm(n); if (!k) return; if (c) m[k] = c; else delete m[k]; localStorage.setItem(wzCmK, JSON.stringify(m)); } catch (e) {} };
  const wzRCat = r => r.cat != null ? (r.cat || null) : (wzCmG()[wnrm(r.n)] || (catGroup(r.n) ? catCanon(r.n) : null) || (/^совещ/i.test(String(r.n || "").trim()) && catGroup("Совещание") ? catCanon("Совещание") : null) || null);   // категория фикс-дела/события: выбрана вручную → запомненная по названию → по справочнику
  const wzR15 = m => Math.max(0, Math.round(m / 15) * 15);
  const wzPh = s => { s = String(s || "").trim().replace(",", "."); if (!s) return 0; if (/^\d+:\d{1,2}$/.test(s)) { const p = s.split(":"); return +p[0] * 60 + +p[1]; } const v = parseFloat(s); return isNaN(v) ? 0 : v * 60; };   // «4,5» = часы, «2:30»
  const wzPt = s => { s = String(s || "").trim().replace(".", ":"); let m = s.match(/^(\d{1,2}):?(\d{2})?$/); return m ? +m[1] * 60 + +(m[2] || 0) : null; };
  const wzFh = m => { const h = Math.round(m / 6) / 10; return String(h).replace(".", ",") + " ч"; };
  const wzIn = m => (Math.round(m / 6) / 10).toString().replace(".", ",");
  const wzWeeks = () => { const a = []; for (let k = 1; k <= 8; k++) a.push(addDays(W.mon, -7 * k)); return a; };
  /* история: часы по категориям за каждую из последних 8 недель (только рабочие записи, без обеда) */
  function wzHist() {
    const ws = AN.ws; AN.ws = "w"; const out = []; try { wzWeeks().forEach(mon => { const rows = anRows(mon, addDays(mon, 6)), cat = {}, dw = {}; let tot = 0, unc = 0; rows.forEach(r => { tot += r.d; if (!r.cat) { unc += r.d; return; } cat[r.cat] = (cat[r.cat] || 0) + r.d; const wd = (parseISO(r.day).getDay() + 6) % 7; (dw[r.cat] = dw[r.cat] || [0, 0, 0, 0, 0, 0, 0])[wd] += r.d; }); out.push({ mon, cat, dw, tot, unc }); }); } finally { AN.ws = ws; }
    return out;
  }
  const wzH = () => WZ.H || (WZ.H = wzHist());
  /* дни категории: по умолчанию недельные часы делятся поровну на все рабочие дни; свой выбор («Разово» или дни) помнится в PR.wdy и действует на следующих неделях */
  const WZEV = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };
  function wzEven(c) { const L = wzLeft(), n = Math.min(L.length, Math.max(1, Math.floor((c.min || 0) / 15))), pick = n >= L.length ? L : L.length === 5 ? WZEV[n] : L.slice(0, n); c.days = [0, 1, 2, 3, 4].map(i => n >= L.length || pick.indexOf(i) >= 0); c.ad = 1; return c; }   // меньше 15 минут в день не дробим
  function wzDaysIn(c) { const m = (PR.wdy || {})[c.k], L = wzLeft(); if (!m) return wzEven(c); c.days = m.slice(); delete c.ad; if (L.length && !L.some(i => c.days[i])) { const w = m.findIndex(Boolean); c.days[L.slice().sort((a, b) => Math.abs(a - w) - Math.abs(b - w))[0]] = true; } return c; }
  function wzDaysKeep(c, own) { if (c.cu || c.ot || c.cp) return; const m = Object.assign({}, PR.wdy); if (own && c.days.some(Boolean) && !c.days.every(Boolean)) m[c.k] = c.days.slice(); else delete m[c.k]; if (JSON.stringify(m) === JSON.stringify(PR.wdy || {})) return; PR.wdy = m; if (X.savePrefs) X.savePrefs(); }
  const wzClrPos = c => [WZ.pin, WZ.dov, WZ.skip].forEach(o => Object.keys(o).forEach(q => { if (q === c.k || q.indexOf(c.k + "|") === 0) delete o[q]; }));
  /* несколько заходов в день: первый заход — сама категория (c.vn = сколько заходов), остальные — отдельные плашки «k~v2», «k~v3» (c.vp = чей заход, c.vi = какой по счёту). У каждого захода свои часы недели, в сумме — часы категории */
  const wzKids = c => WZ.cats.filter(x => x.vp === c.k), wzGrp = c => { const p = c.vp ? WZ.cats.find(x => x.k === c.vp) || c : c; return [p].concat(wzKids(p)); };
  const wzGm = c => c.min + (c.vn > 1 ? wzKids(c).reduce((a, x) => a + x.min, 0) : 0);
  const wzCl = c => { if (c.vn > 1) { c.min = wzGm(c); wzKids(c).forEach(x => { x.min = 0; }); } };   // собрать часы заходов в категорию; после правки wzFan раздаёт обратно
  function wzFan(c, say) {
    const T = c.min, L = wzDays5(c).length || 1, D = Math.max(5, Math.round(T / L / 5) * 5), want = c.vn || 1, n = T > 0 ? Math.min(want, Math.max(1, Math.floor(D / 5))) : want;
    if (n < want && say !== false) toast("«" + c.t + "»: " + wzFh(T) + " на " + want + " раза в день слишком мало, меньше 5 минут за раз. Поставил " + (n > 1 ? n + " раза" : "один раз"));
    if (n > 1) c.vn = n; else delete c.vn; wzKids(c).filter(x => x.vi > n).forEach(x => wzUnplace(x.k)); if (n < 2) return;
    const u = Math.max(n, Math.round(D / 5)), part = i => Math.floor(u / n) + (i < u % n ? 1 : 0);   // доли по 5 минут, лишнее — первым заходам
    for (let i = 1; i < n; i++) { const k = c.k + "~v" + (i + 1); let x = WZ.cats.find(q => q.k === k); if (!x) { x = { k, vp: c.k, vi: i + 1, cp: true, cu: false, avg: 0 }; WZ.cats.push(x); if (WZ.order.indexOf(k) < 0) WZ.order.push(k); } Object.assign(x, { t: c.t, cat: c.cat, g: c.g, on: c.on, days: c.days.slice(), min: T * part(i) / u }); wzDovClr(x); }
    c.min = T * part(0) / u;
  }
  function wzVnKeep(c) { if (c.cu || c.ot || c.cp) return; const m = Object.assign({}, PR.wvn); if (c.vn > 1) m[c.k] = c.vn; else delete m[c.k]; if (JSON.stringify(m) === JSON.stringify(PR.wvn || {})) return; PR.wvn = m; if (X.savePrefs) X.savePrefs(); }
  /* день, где есть дела на несколько заходов: первый заход до обеда (место под него держим), второй сразу после обеда, третий под конец дня; остальное — в свободные места по порядку */
  function wzFlowV(flow, busy, dur, by) {
    const occ = busy.map(b => [b[0], b[1]]), S0 = WS(), E0 = WE(), A1 = LUNCH[0], P0 = LUNCH[1], out = {}, vi = k => { const c = by(k); return c.vp ? c.vi : c.vn > 1 ? 1 : 0; };
    const fit = (O, d, a, e) => { let t = a; for (let g = 0; g < 60; g++) { if (t + d > e) return null; const b = O.filter(x => x[0] < t + d && x[1] > t).sort((p, q) => q[1] - p[1])[0]; if (!b) return t; t = b[1]; } return null; };
    const last = (O, d, a, e) => { let t = e - d; for (let g = 0; g < 60; g++) { if (t < a) return null; const b = O.filter(x => x[0] < t + d && x[1] > t).sort((p, q) => p[0] - q[0])[0]; if (!b) return t; t = b[0] - d; } return null; };
    const put = (k, t) => { if (t == null) return false; out[k] = t; occ.push([t, t + dur(k)]); return true; }, rk = k => WZ.order.indexOf(by(k).vp || k), V = n => flow.filter(k => vi(k) === n).sort((a, b) => rk(a) - rk(b)), late = [];
    let v1 = V(1); flow.filter(k => vi(k) < 2).forEach(k => { const t = fit(occ, dur(k), S0, A1); if (t == null) { late.push(k); v1 = v1.filter(x => x !== k); return; }
      if (!vi(k)) { const O = occ.concat([[t, t + dur(k)]]); if (!v1.filter(x => fit(occ, dur(x), S0, A1) != null).every(x => { const q = fit(O, dur(x), S0, A1); if (q != null) O.push([q, q + dur(x)]); return q != null; })) { late.push(k); return; } }
      put(k, t); v1 = v1.filter(x => x !== k); });
    V(3).reverse().forEach(k => { if (!put(k, last(occ, dur(k), P0, E0))) late.push(k); });
    V(2).forEach(k => { if (!put(k, fit(occ, dur(k), P0, E0))) late.push(k); });
    late.forEach(k => put(k, fit(occ, dur(k), vi(k) > 1 ? P0 : S0, 21 * 60)));
    return out;
  }
  const wzUneven = () => { const L = wzLeft(); return WZ.cats.filter(c => c.on && c.min > 0 && !c.cu && !c.ot && !c.cp && !c.ad && !(PR.wdy || {})[c.k] && !L.every(i => c.days[i])); };
  function wzBuild() {
    const H = WZ.H || (WZ.H = wzHist()), sel = H.filter((w, i) => WZ.wk[i]), n = sel.length || 1, old = {}; WZ.cats.forEach(c => { old[c.k] = c; });
    const sum = {}; sel.forEach(w => Object.keys(w.cat).forEach(c => { sum[c] = (sum[c] || 0) + w.cat[c]; }));
    const cd = catDict(), offs = WZ.offs || [], res = [];
    Object.keys(sum).filter(c => catGroup(c) !== "Обед").forEach(c => {
      const avg = sum[c] / n; if (avg < 15) return; const g = catGroup(c) || "Прочее", o = old[c];
      res.push(o && !o.cu ? Object.assign(o, { avg, g }) : wzDaysIn({ k: c, t: c, cat: c, g, avg, min: wzR15(avg * wzLeft().length / 5), on: g === "Обязательные" ? offs.indexOf(c) < 0 : false, cu: false }));
    });
    WZ.cats.filter(c => c.cu || c.ot || c.cp || (c.add && !sum[c.k])).forEach(c => res.push(c)); const fresh = res.filter(c => !old[c.k]); fresh.forEach(c => { const n = (PR.wvn || {})[c.k]; if (n > 1) c.vn = n; });
    res.sort((a, b) => (a.g === b.g ? b.avg - a.avg : a.g === "Обязательные" ? -1 : b.g === "Обязательные" ? 1 : a.g < b.g ? -1 : 1));
    { const pm = addDays(W.mon, -7), pv = revGet(pm).revs.slice(-1)[0], cy = {}; ((pv && pv.debt) || []).forEach(x => { if (x.ch === "next") cy[x.c] = x.owe; });
      Object.keys(cy).forEach(k => { let c = res.find(x => x.k === k); if (!c) { const g = catGroup(k) || "Прочее"; c = { k, t: k, cat: k, g, avg: 0, min: 0, days: [true, true, true, true, true], on: true, cu: false }; res.push(c); } if (!c.cd) { wzCl(c); if (fresh.indexOf(c) < 0) fresh.push(c); c.min += wzR15(cy[k]); c.carry = cy[k]; c.cd = true; c.on = true; } }); }
    WZ.cats = res.filter(c => !c.vp || res.some(x => x.k === c.vp)); fresh.forEach(c => { if (c.vn > 1) wzFan(c, false); }); const keys = WZ.cats.map(c => c.k); WZ.order = WZ.order.filter(k => keys.indexOf(k) >= 0).concat(keys.filter(k => WZ.order.indexOf(k) < 0));
  }
  /* раскладка недели: общий порядок дня, у каждой категории одинаковая длительность во все её дни; жёсткие правила, обед, уже стоящие плитки и «свободные окна» обходим */
  function wzLayout() {
    const ds = days(), act = WZ.cats.filter(c => c.on && c.min > 0), rl = WZ.rules.map((r, ri) => Object.assign({}, r, { ri })).filter(r => r.n && r.dur > 0 && r.st != null);
    const S0 = WS(), E0 = WE(), res = { days: {}, over: [], tot: {}, clash: [] };
    const from = wzFrom(), rv = revGet(W.mon).revs, pr = rv[rv.length - 1], pids = {}; if (pr) pr.slots.forEach(x => { if (x.id) pids[x.id] = 1; });
    ds.forEach((d, i) => {
      if (d < from) { const sl0 = [], bz = [[LUNCH[0], LUNCH[1], "обед"]]; if (pr) pr.slots.filter(x => x.day === d).forEach(x => sl0.push({ k: x.k, t: String(x.t || "").split("__")[0], cat: x.cat, s: x.s, d: x.m, lk: true, ev: !!x.ev })); sl0.sort((a, b) => a.s - b.s); res.days[d] = { sl: sl0, busy: bz, lk: true }; sl0.forEach(x => { res.tot[x.k] = (res.tot[x.k] || 0) + x.d; }); return; }
      const off = dayOff(d), busy = off ? [] : [[LUNCH[0], LUNCH[1], "обед"]], sl = [];
      planAll(d).forEach(x => { if (x.t && pids[x.t.id]) return; if (x.t && isP(x.t)) return; busy.push([x.s, x.s + x.d, "в плане", x.t && tName(x.t), 0]); });
      rl.filter(r => r.days[i] && (r.ev || !off)).forEach(r => { busy.push([r.st, r.st + r.dur, r.kind === "free" ? "свободно" : r.n]); if (r.kind === "slot") sl.push({ k: "r:" + r.ri, t: r.n, cat: wzRCat(r), s: r.st, d: r.dur, fx: true, ri: r.ri, ev: !!r.ev }); });
      const fixN = rl.filter(r => r.kind === "slot" && r.days[i]).map(r => wnrm(r.n));
      let ord = (WZ.ovr[d] ? WZ.ovr[d].concat(WZ.order.filter(k => WZ.ovr[d].indexOf(k) < 0)) : WZ.order).filter(k => { const c = WZ.cats.find(x => x.k === k); return c && c.on && c.min > 0 && c.days[i] && (!off || c.ot || (c.cp && !c.vp)) && fixN.indexOf(wnrm(c.t)) < 0 && !WZ.skip[k + "|" + d]; });
      (WZ.ovr[d] || []).length || 0; let t = S0;
      const flow = []; ord.forEach(k => { const c = WZ.cats.find(x => x.k === k), dur = wzDurC(c, i), pn = WZ.pin[k + "|" + d] != null ? WZ.pin[k + "|" + d] : WZ.pin[k]; if (pn != null) { const ps = clamp(pn, 0, 1440 - dur); sl.push({ k, t: c.t, cat: c.cat, s: ps, d: dur, pin: true, ov: busy.some(b => b[2] !== "свободно" && b[0] < ps + dur && b[1] > ps), rsv: busy.some(b => b[2] === "свободно" && b[0] < ps + dur && b[1] > ps), late: ps + dur > E0 }); busy.push([ps, ps + dur, "pin"]); } else flow.push(k); });
      const by = k => WZ.cats.find(x => x.k === k), vis = flow.some(k => by(k).vp || by(k).vn > 1);
      if (vis) { const P = wzFlowV(flow, busy, k => wzDurC(by(k), i), by); flow.forEach(k => { const c = by(k), dur = wzDurC(c, i); if (P[k] == null) res.over.push({ d, t: c.t, m: dur }); else sl.push({ k, t: c.t, cat: c.cat, s: P[k], d: dur, late: P[k] + dur > E0 }); }); }
      else flow.forEach(k => { const c = WZ.cats.find(x => x.k === k), dur = wzDurC(c, i); let s = t, g = 0; for (;;) { const b = busy.filter(x => x[0] < s + dur && x[1] > s).sort((p, q) => q[1] - p[1])[0]; if (!b || g++ > 30) break; s = b[1]; } if (s + dur > 21 * 60) { res.over.push({ d, t: c.t, m: dur }); return; } sl.push({ k, t: c.t, cat: c.cat, s, d: dur, late: s + dur > E0 }); t = s + dur; });
      sl.forEach((a, ia) => { sl.forEach((b, ib) => { if (ib > ia && a.s < b.s + b.d && b.s < a.s + a.d) { a.ov = b.ov = true; res.clash.push({ d, a: a.t, b: b.t, s: Math.max(a.s, b.s) }); } }); if (a.fx) busy.forEach(bz => { if (bz[2] === "в плане" && a.s < bz[1] && bz[0] < a.s + a.d) { a.ov = true; res.clash.push({ d, a: a.t, b: bz[3] || "задача в плане", s: Math.max(a.s, bz[0]) }); } }); });
      sl.sort((a, b) => a.s - b.s); res.days[d] = { sl, busy }; sl.forEach(x => { res.tot[x.k] = (res.tot[x.k] || 0) + x.d; });
    });
    WZ.lay = res; return res;
  }
  const wzDays5 = c => { const L = wzLeft(); return [0, 1, 2, 3, 4].filter(i => c.days[i] && L.indexOf(i) >= 0); };
  /* план впервые составляется посреди недели: часы и норму считаем только на оставшиеся дни */
  const wzBase = () => { const R = revGet(W.mon).revs; return R.length ? (R[0].state && R[0].state.b) || days()[0] : wzFrom(); };   // с какого дня действует план недели: у новых ревизий записано в state.b
  const wzPart = () => wzBase() > days()[0];
  const wzLeft = () => { const f = wzBase(), ds = days(), p = wzPart(); return [0, 1, 2, 3, 4].filter(i => (!p || ds[i] >= f) && !dayOff(ds[i])); };
  const wzShare = (c, bd) => { const all = [0, 1, 2, 3, 4].filter(i => c.days[i] && (!bd || (days()[i] >= bd && !dayOff(days()[i])))).length; return all ? wzDays5(c).length / all : 0; };
  function wzRescale() {   // черновик начат в другой день — оставшихся дней стало меньше
    if (revGet(W.mon).revs.length || !wzPart() || !WZ.bd || WZ.bd >= wzFrom()) { WZ.bd = WZ.bd || wzFrom(); return; }
    WZ.cats.slice().forEach(c => { if (!c.ot && !c.cp) { wzCl(c); c.min = wzR15(c.min * wzShare(c, WZ.bd)); if (c.vn > 1) wzFan(c, false); } }); WZ.bd = wzFrom();
  }
  const wzDurC = (c, di) => { const v = WZ.dov[c.k + "|" + days()[di]]; return v != null ? v : Math.max(c.vp || c.vn > 1 ? 5 : 15, (WZ.rd === 5 || c.vp || c.vn > 1 ? x => Math.round(x / 5) * 5 : wzR15)(c.min / (wzDays5(c).length || 1))); };   // новые планы — с шагом 5 мин (часы сходятся с заложенными), прежние ревизии — как были, по 15
  const wzDovClr = c => { Object.keys(WZ.dov).forEach(k => { if (k.indexOf(c.k + "|") === 0) delete WZ.dov[k]; }); };
  const wzPd = s => { s = String(s || "").trim().replace(",", "."); if (!s) return 0; if (/^\d+:\d{1,2}$/.test(s)) { const p = s.split(":"); return +p[0] * 60 + +p[1]; } const v = parseFloat(s); if (isNaN(v)) return 0; return /\./.test(s) || v <= 8 ? Math.round(v * 60) : Math.round(v); };   // 90 = мин, 2 = ч, 1,5 = ч, 1:30
  const wzPal = ["#2a78d6", "#1baf7a", "#6250d6", "#eb6834", "#d4537e", "#0f8fa8", "#eda100", "#7b8794"];
  const wzCol = k => { const c = WZ.cats && WZ.cats.find(x => x.k === k), cc = c && (c.cat ? catCol(c.cat) : colorOf({ title: c.t })); if (cc) return cc; const i = WZ.order.indexOf(k); return wzPal[(i < 0 ? 7 : i) % wzPal.length]; };
  const wzDays = (arr, a, i) => '<span class="wz-dy">' + WZD.map((n, j) => '<u class="' + (arr[j] ? "on" : "") + (a === "dy" && wzLeft().indexOf(j) < 0 ? " gone" : "") + '" data-z="' + a + '" data-i="' + i + '" data-j="' + j + '">' + n + "</u>").join("") + "</span>";
  const wzNorm = () => ((PR.wlim && +PR.wlim) || 40) * 60 * wzLeft().length / 5;
  /* шаг «Из списка «Работа»»: разовые дела недели раскладываем по свободным окнам, оставив часы на реактивное */
  const OTK = "mytasks_wpwz_ot", OTP = "ot:";
  const wzOtNew = () => { let r = 240; try { const v = JSON.parse(localStorage.getItem(OTK) || "{}"); if (v.res >= 0) r = v.res; } catch (e) {} return { sel: {}, est: {}, f: "all", res: r, kc: false, fit: {}, day: {}, free: 0, avail: 0, used: 0, sel0: 0 }; };
  const wzOt = () => WZ.ot || (WZ.ot = wzOtNew());
  const otFmt = m => m < 60 ? String(m) : Math.floor(m / 60) + ":" + pad2(m % 60);
  function wzOtTasks() {
    const R = revGet(W.mon).revs, pr = R[R.length - 1], fr = wzFrom(), mine = {}; if (pr) pr.slots.forEach(x => { if (x.ot && x.id && x.day >= fr) mine[x.id] = 1; });
    const ls = {}; Object.values(S.lists).forEach(l => { if (!l.archived && l.group_name !== ARCH && l.name !== CPN && /работ/i.test(l.name || "")) ls[l.id] = 1; });
    const out = []; for (const id in S.tasks) { const t = S.tasks[id]; if (t.done || t.parent_id || t.status === "someday" || !ls[t.list_id]) continue; if (t.plan_start && !mine[id]) continue; out.push(t); }
    out.sort((a, b) => { const x = a.due || "9", y = b.due || "9"; return x < y ? -1 : x > y ? 1 : String(a.title || "").localeCompare(String(b.title || "")); });
    return { list: out, mine };
  }
  const wzOtSel = (t, O, mine) => O.sel[t.id] != null ? !!O.sel[t.id] : !!mine[t.id];
  const wzOtEst = (t, O, kc) => Math.max(5, Math.round((O.est[t.id] != null ? O.est[t.id] : (t.est_minutes || 30)) * (kc || 1)));
  const wzOtEff = (t, O, k) => { const m = O.est[t.id] != null ? O.est[t.id] : (t.est_minutes || 30), e = O.kc && k ? m * k : m; return Math.max(15, wzR15(e)); };
  function wzOtFree(L) { const S0 = WS(), E0 = WE(); return days().map(d => { if (dayOff(d)) return 0; const D = L.days[d]; let iv = D.sl.map(x => [x.s, x.s + x.d]).concat(D.busy.filter(b => b[2] !== "свободно" && b[2] !== "pin").map(b => [b[0], b[1]])).map(a => [Math.max(a[0], S0), Math.min(a[1], E0)]).filter(a => a[1] > a[0]).sort((a, b) => a[0] - b[0]), occ = 0, cur = null; iv.forEach(a => { if (!cur || a[0] > cur[1]) { if (cur) occ += cur[1] - cur[0]; cur = [a[0], a[1]]; } else cur[1] = Math.max(cur[1], a[1]); }); if (cur) occ += cur[1] - cur[0]; return Math.max(0, E0 - S0 - occ); }); }
  function wzOtSync() {
    const O = wzOt(), ds = days(), fr = wzFrom(), T = wzOtTasks(), kc = O.kc ? kCoef().k : 0, keep = {};
    T.list.forEach(t => { if (wzOtSel(t, O, T.mine)) keep[t.id] = t; });
    const drop = WZ.cats.filter(c => c.ot && !keep[c.ot] && !(T.mine[c.ot] && S.tasks[c.ot] && S.tasks[c.ot].done)).map(c => c.k);
    if (drop.length) { WZ.cats = WZ.cats.filter(c => drop.indexOf(c.k) < 0); WZ.order = WZ.order.filter(k => drop.indexOf(k) < 0); drop.forEach(k => Object.keys(WZ.pin).forEach(q => { if (q === k || q.indexOf(k + "|") === 0) delete WZ.pin[q]; })); }
    O.fit = {}; O.day = {}; O.used = 0; O.sel0 = 0; O.np = 0;
    const L0 = wzLayout(), fi = ds.findIndex(d => d >= fr), free = wzOtFree(L0);
    O.free = fi < 0 ? 0 : free.slice(fi).reduce((a, b) => a + b, 0); O.avail = Math.max(0, O.free - O.res);
    Object.keys(keep).forEach(id => { const t = keep[id], c = WZ.cats.find(x => x.ot === id && x.on); if (c) { O.fit[id] = true; const i = c.days.findIndex(Boolean); if (i >= 0) O.day[id] = ds[i]; O.used += c.min; } else { O.np++; O.sel0 += wzOtEst(t, O, kc); } });
    wzLayout();
  }
  /* вставка списком: по строке на дело, в конце можно время («проверить КЗ 1,5ч», «позвонить 20 мин») */
  const wzWorkList = () => { const l = Object.values(S.lists).find(l => !l.archived && l.group_name !== ARCH && l.name !== CPN && /работ/i.test(l.name || "")); return l ? l.id : null; };
  function wzPasteParse(txt) { return String(txt || "").split(/\r?\n/).map(x => x.replace(/^[\s•·▪\-–—*]+/, "").replace(/^\d+[.)]\s+/, "").trim()).filter(Boolean).map(x => { let m = 0; const r = x.match(/^(.*?)[\s,;]+(\d+(?:[.,]\d+)?)\s*(ч|час[а-я]*|h|м|мин[а-я]*|m)\.?$/i); if (r && r[1].trim()) { const v = parseFloat(r[2].replace(",", ".")); m = /^(ч|час|h)/i.test(r[3]) ? Math.round(v * 60) : Math.round(v); x = r[1].trim(); } return { t: x, m: m > 0 ? Math.max(5, m) : 30 }; }); }
  function wzPaste(txt, lid0) { const lid = lid0 && S.lists[lid0] ? lid0 : wzWorkList(); if (!lid) { toast("Нет списка «Работа» — создай его, и вставка заработает"); return []; } const O = wzOt(), out = []; wzPasteParse(txt).forEach(p => { const t = addTask({ title: p.t, list_id: lid, est_minutes: p.m }); if (t && t.id) { O.sel[t.id] = 1; out.push(t); } }); return out; }
  /* поставить отобранное дело ровно в выбранное время дня */
  function wzPlaceOt(t, d, s0, part, du) {   // part — ключ части, если задача разбита на куски
    const ds = days(), di = ds.indexOf(d); if (di < 0) return false; const O = wzOt(), est = du || wzOtEst(t, O, O.kc ? kCoef().k : 0), k = OTP + t.id + (part || "");
    if (WZ.cats.some(c => c.k === k)) return false;
    const cm = catMain(t), c = { k, t: tName(t), cat: cm ? cm.name : null, g: "Из «Работа»", avg: 0, min: est, days: [0, 1, 2, 3, 4].map(j => j === di), on: true, cu: false, ot: t.id }; if (part) c.pr = 1;
    WZ.cats.push(c); WZ.order.push(k); WZ.dov[k + "|" + d] = est; WZ.pin[k + "|" + d] = s0; wzFit(k, d); wzResolve(k, d); return true;
  }
  function wzPlaceCat(k, d, s0) {
    const c = WZ.cats.find(x => x.k === k), di = days().indexOf(d); if (!c || di < 0) return false;
    if (c.days[di] && c.on) { toast("«" + c.t + "» в этот день уже стоит — двигай её плашку"); return false; }
    const per = wzR15(c.min / (wzDays5(c).length || 1)) || 60; c.on = true; c.min = (c.on && c.days.some(Boolean) ? c.min : 0) + per; c.days[di] = true; WZ.pin[k + "|" + d] = s0; wzFit(k, d); wzResolve(k, d); return true;
  }
  function wzPkHTML() {
    const P = WZ.pk; if (!P) return ""; const ds = days(), di = ds.indexOf(P.d), O = wzOt(), T = wzOtTasks(), kc = O.kc ? kCoef().k : 0;
    const pool = T.list.filter(t => wzOtSel(t, O, T.mine) && !WZ.cats.some(c => c.ot === t.id));
    const tabs = [["paste", "＋ Новое дело", null], ["pool", "Отобранные", pool.length], ["cat", "Категории", null]].map(x => '<span class="wz-chip' + (P.tab === x[0] ? " on" : "") + '" data-z="pktab" data-v="' + x[0] + '">' + x[1] + (x[2] != null ? " <i>" + x[2] + "</i>" : "") + "</span>").join("");
    let body = "";
    if (P.tab === "pool") body = pool.length ? '<div class="pk-l">' + pool.map(t => '<div class="pk-i" data-z="pkp" data-id="' + t.id + '" role="button" tabindex="0"><span class="pk-t">' + esc(tName(t)) + '</span><span class="pk-m">' + fdur(wzOtEst(t, O, kc)) + "</span></div>").join("") + "</div>" : '<div class="wz-n">Отобранных дел, которым ещё нет места, нет. Добавь дело плюсом в списке «Ещё из «Работы»» или впиши новое на соседней вкладке.</div>';
    else if (P.tab === "cat") { const cs = WZ.cats.filter(c => !c.ot && !c.cu && !c.vp); const gr = g => cs.filter(c => (g === "m") === (c.g === "Обязательные")); body = '<div class="pk-l">' + [["m", "Обязательные"], ["r", "Резервные и остальные"]].map(g => '<div class="pk-h">' + g[1] + "</div>" + gr(g[0]).map(c => '<div class="pk-i" data-z="pkc" data-k="' + esc(c.k) + '" role="button" tabindex="0"><span class="pk-t"><span class="dot" style="background:' + wzCol(c.k) + '"></span>' + esc(c.t) + '</span><span class="pk-m">' + (c.days[di] && c.on ? "уже в этот день" : fdur(wzR15(c.min / (wzDays5(c).length || 1)) || 60)) + "</span></div>").join("")).join("") + "</div>"; }
    else body = '<div class="wz-n">Название дела, в конце можно время: «проверить КЗ 1,5ч», «позвонить 20 мин» (без времени — 30 мин). Несколько дел — по одному в строке, встанут подряд с выбранного времени.</div><div style="margin:8px 0 0"><label class="wz-n">Куда сохранить: <select id="wz-pkl" class="wz-in">' + (() => { const w = wzWorkList(); return Object.values(S.lists).filter(l => !l.archived && l.group_name !== ARCH && l.name !== CPN).sort((a, b) => (a.id === w ? -1 : b.id === w ? 1 : String(a.name).localeCompare(String(b.name)))).map(l => '<option value="' + l.id + '"' + (l.id === (P.l || w) ? " selected" : "") + ">" + esc(l.name || "") + (l.id === w ? " (по умолчанию)" : "") + "</option>").join(""); })() + '</select></label></div><textarea id="wz-pkt" class="wz-in" rows="4" style="width:100%;margin:8px 0" placeholder="Согласовать ТЗ 1ч" autofocus></textarea><button type="button" class="wz-b p" data-z="pkpaste">Добавить и поставить с ' + hh(P.s) + "</button>";
    return '<div class="wz-pp pk" data-z="pkbk"><div class="pk-c"><div class="pk-hd"><b>' + WZD[di] + " " + parseISO(P.d).getDate() + " · с " + hh(P.s) + '</b><button type="button" class="wz-x" data-z="pkx" aria-label="Закрыть">✕</button></div><div class="wz-ch" style="margin:8px 0">' + tabs + "</div>" + body + "</div></div>";
  }
  /* свободные промежутки дня (в рабочем окне, сегодня — с «сейчас»): и для рамок «свободно», и для «поставить в ближайшее окно» */
  function wzGaps(L, d) {
    if (dayOff(d) || d < wzFrom()) return []; const D = L.days[d]; let t = WS(); if (d === todayISO()) { const n = new Date(); t = Math.max(t, Math.ceil((n.getHours() * 60 + n.getMinutes()) / 5) * 5); }
    const out = [], iv = D.sl.map(x => [x.s, x.s + x.d]).concat(D.busy.map(b => [b[0], b[1]])).sort((a, b) => a[0] - b[0]);
    iv.concat([[WE(), WE()]]).forEach(a => { const e = Math.min(a[0], WE()); if (e - t >= 10) out.push([t, e]); t = Math.max(t, a[1]); }); return out;
  }
  /* части одной задачи: сама задача («ot:id») всегда последняя по времени, остальные — «ot:id~pN». Отметил последнюю — задача сделана */
  const wzPos = c => { const i = c.days.findIndex(Boolean), d = days()[i]; return { d, s: WZ.pin[c.k + "|" + d], m: WZ.dov[c.k + "|" + d] != null ? WZ.dov[c.k + "|" + d] : c.min }; };
  const wzParts = id => WZ.cats.filter(c => c.ot === id && c.on && (c.pr || c.k === OTP + id)).map(c => ({ c, p: wzPos(c) })).sort((x, y) => (x.p.d + pad2(Math.floor((x.p.s || 0) / 60)) + pad2((x.p.s || 0) % 60) < y.p.d + pad2(Math.floor((y.p.s || 0) / 60)) + pad2((y.p.s || 0) % 60) ? -1 : 1));
  const wzPartNo = k => { if (k.indexOf(OTP) !== 0) return null; const c = WZ.cats.find(x => x.k === k); if (!c || c.cp) return null; const L = wzParts(c.ot); return L.length > 1 ? [L.findIndex(x => x.c === c) + 1, L.length] : null; };
  function wzPartsFix() {   // части передвинули руками: последней по времени снова должна быть сама задача
    const seen = {}; WZ.cats.filter(c => c.pr).forEach(c => { if (seen[c.ot]) return; seen[c.ot] = 1; const L = wzParts(c.ot), i = L.findIndex(x => !x.c.pr), n = L.length - 1; if (i < 0 || i === n || L[i].p.d < wzFrom()) return; const A = L[i], B = L[n];
      [A, B].forEach(x => { delete WZ.pin[x.c.k + "|" + x.p.d]; delete WZ.dov[x.c.k + "|" + x.p.d]; }); [[A.c, B.p], [B.c, A.p]].forEach(q => { q[0].days = days().map(d => d === q[1].d); q[0].min = q[1].m; WZ.pin[q[0].k + "|" + q[1].d] = q[1].s; WZ.dov[q[0].k + "|" + q[1].d] = q[1].m; }); });
    WZ.lay = null;
  }
  const wzUnTask = id => WZ.cats.filter(c => c.ot === id && !c.cp).map(c => c.k).forEach(wzUnplace);
  /* мастер сам ставит взятые задачи в свободные места: просроченные и срочные первыми, не позже срока, мимо окон под совещания; рутину не двигает */
  const wzAuSig = id => wzParts(id).map(x => [x.p.d, x.p.s, x.p.m].join("|")).join(";");
  const WZPM = 30;   // короче получаса задачу не дробим
  function wzAuto(ids) {
    const O = wzOt(), au = O.au || (O.au = {}), man = O.man || (O.man = {}), fr = wzFrom(), ds = days(); O.nofit = ids ? O.nofit || {} : {};
    if (!ids) Object.keys(au).forEach(id => { if (wzAuSig(id) === au[id]) wzUnTask(id); delete au[id]; });
    const key = t => !t.due ? "9" : t.due < fr ? fr : t.due, L = wzWait().filter(t => ids ? ids.indexOf(t.id) >= 0 : !man[t.id]).sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : wzOtEst(b, O, 0) - wzOtEst(a, O, 0); }); let n = 0, sp = 0;
    const cand = t => { const lay = wzLayout(), G = {}, sm = {}, hot = t.due && t.due <= fr; let c = ds.filter(d => d >= fr && !dayOff(d)); c.forEach(d => { G[d] = wzGaps(lay, d); sm[d] = G[d].reduce((a, g) => a + g[1] - g[0], 0); }); if (t.due && !hot) c = c.filter(d => d <= t.due); if (!hot) c.sort((a, b) => sm[b] - sm[a] || (a < b ? -1 : 1)); return { G, c, hot }; };
    const done = t => { au[t.id] = wzAuSig(t.id); delete O.nofit[t.id]; delete man[t.id]; n++; return true; };
    const whole = t => { const du = wzOtEst(t, O, 0), Q = cand(t); for (const d of Q.c) { const g = Q.G[d].filter(x => x[1] - x[0] >= du).sort((a, b) => (a[1] - a[0]) - (b[1] - b[0]) || a[0] - b[0])[0]; if (g && wzPlaceOt(t, d, g[0])) return done(t); } return false; };
    const split = t => {   // частей как можно меньше: берём самые большие свободные места, каждая часть от получаса
      const du = wzOtEst(t, O, 0); if (du < WZPM * 2) return false; const Q = cand(t), F = []; Q.c.forEach(d => Q.G[d].forEach(g => { if (g[1] - g[0] >= WZPM) F.push({ d, s: g[0], m: g[1] - g[0] }); })); F.sort((a, b) => b.m - a.m || (a.d + a.s < b.d + b.s ? -1 : 1));
      let P = null; for (let k = 2, sum = F.length ? F[0].m : 0; k <= F.length && k * WZPM <= du; k++) { sum += F[k - 1].m; if (sum < du) continue; let rest = du - k * WZPM; P = F.slice(0, k).map(f => { const x = Math.min(f.m - WZPM, rest); rest -= x; return { d: f.d, s: f.s, m: WZPM + x }; }); break; }
      if (!P) return false; P.sort((a, b) => (a.d === b.d ? a.s - b.s : a.d < b.d ? -1 : 1)); P.forEach((x, i) => wzPlaceOt(t, x.d, x.s, i < P.length - 1 ? "~p" + (i + 1) : "", x.m)); O.est[t.id] = du; sp++; return done(t);
    };
    [L.filter(t => key(t) <= ds[4]), L.filter(t => key(t) > ds[4])].forEach(A => { const B = A.filter(t => !whole(t));   // сначала дела со сроком на неделе (целые, потом по частям), затем остальные
      B.forEach(t => { if (split(t)) return; const Q = cand(t), du = wzOtEst(t, O, 0); O.nofit[t.id] = t.due && !Q.hot && t.due <= ds[4] ? "до срока нет места на " + fdur(du) : "нет места на " + fdur(du); }); });
    wzOtSync(); return { n, sp, no: L.length - n };
  }
  const wzAutoSay = R => { if (R.n) toast("Расставил задач: " + R.n + (R.sp ? ", из них по частям: " + R.sp : ""), { ms: 4000 }); else if (R.no && WZ._am) toast("Свободного места не нашлось", { ms: 3500 }); };
  function wzOtDur(id, v) { const O = wzOt(), c = WZ.cats.find(x => x.k === OTP + id); O.est[id] = v; if (!c) return; if (wzParts(id).length > 1) { wzUnTask(id); if (O.au) delete O.au[id]; return; } const mineAu = O.au && O.au[id] === wzAuSig(id), d = days()[c.days.findIndex(Boolean)]; c.min = v; WZ.dov[c.k + "|" + d] = v; if (mineAu) O.au[id] = wzAuSig(id); }
  function wzOff(k) {   // убрали задачу с сетки руками: снимается целиком, со всеми частями, и ждёт слева
    const c = WZ.cats.find(x => x.k === k); if (!c || !c.ot || c.cp) return false; const O = wzOt(), n = wzParts(c.ot).length; (O.man = O.man || {})[c.ot] = 1; wzUnTask(c.ot); if (n > 1) toast("Убрал все части, задача ждёт слева"); return true;
  }
  /* шаг 1: новые задачи из «Работы» — берут то, что осталось после рутины */
  function wzTkRows() {
    const O = wzOt(), T = wzOtTasks(), q = (WZ.oq || "").trim().toLowerCase(), all = T.list.filter(t => !q || String(t.title || "").toLowerCase().indexOf(q) >= 0), on = t => wzOtSel(t, O, T.mine), lim = WZ.tkall || q ? 80 : 6; let free = 0;
    const l = all.filter(t => on(t) || free++ < lim), rest = all.length - l.length;
    return l.map(t => { const s = on(t), d = otDue(t), e = wzOtEst(t, O, 0), nm = esc(tName(t)), cm = catMain(t); return '<div class="wz-r wz-tk' + (s ? " on" : "") + '"><button type="button" class="wz-ck" role="checkbox" aria-checked="' + s + '" data-z="tkt" data-id="' + t.id + '" title="' + (s ? "Не брать на эту неделю" : "Взять на эту неделю") + '"><i>' + (s ? wi("check") : "") + '</i><span>' + nm + (cm ? "<small>" + esc(cm.name) + "</small>" : "") + '</span></button><small class="' + d[0] + '">' + d[1] + "</small>" + (s ? '<span class="wz-stp"><button type="button" data-z="tkm" data-id="' + t.id + '" data-v="-1" aria-label="Меньше">−</button><input data-z="ote" data-id="' + t.id + '" value="' + (e < 60 ? e : String(Math.round(e / 0.6) / 100).replace(".", ",")) + '" inputmode="decimal" title="45 минут, 2 часа, 1,5 или 1:30" aria-label="Сколько займёт"><u>' + (e < 60 ? "мин" : "ч") + '</u><button type="button" data-z="tkm" data-id="' + t.id + '" data-v="1" aria-label="Больше">+</button></span>' : "<span></span>") + "</div>"; }).join("") +
      (l.length ? "" : '<div class="wz-em">' + (q ? "Ничего не нашлось" : "В «Работе» нет открытых задач. Добавь новую справа.") + "</div>") + (rest > 0 && !q ? '<button type="button" class="wz-lk wz-tkm" data-z="tkall">Показать ещё ' + rest + "</button>" : WZ.tkall && !q && all.length > 6 ? '<button type="button" class="wz-lk wz-tkm" data-z="tkall">Свернуть</button>' : "");
  }
  const wzTkSel = () => { const O = wzOt(), T = wzOtTasks(), l = T.list.filter(t => wzOtSel(t, O, T.mine)); return { n: l.length, m: l.reduce((a, t) => a + wzOtEst(t, O, 0), 0), wait: l.filter(t => !wzPlaced(t)).reduce((a, t) => a + wzOtEst(t, O, 0), 0) }; };
  const otDue = t => { const fr = wzFrom(), end = days()[4], dt = t.due ? parseISO(t.due) : null; return !dt ? ["", "без срока"] : t.due < fr ? ["rd", "просрочено"] : [t.due <= end ? "am" : "", (t.due === todayISO() ? "срок сегодня" : "срок " + WDSH[dt.getDay()].toLowerCase() + " " + dt.getDate() + (t.due <= end ? "" : " " + MON[dt.getMonth()]))]; };
  const wzPlaced = t => WZ.cats.some(c => c.ot === t.id && c.on);
  const wzWait = () => { const O = wzOt(), T = wzOtTasks(); return T.list.filter(t => wzOtSel(t, O, T.mine) && !wzPlaced(t)); };
  function wzRestHTML() {
    const O = wzOt(), T = wzOtTasks(), q = (WZ.oq || "").trim().toLowerCase(), l = T.list.filter(t => !wzOtSel(t, O, T.mine) && !wzPlaced(t) && (!q || String(t.title || "").toLowerCase().indexOf(q) >= 0));
    return l.slice(0, 60).map(t => { const d = otDue(t); return '<button type="button" class="wz-li" data-z="ots" data-id="' + t.id + '" data-v="1" title="Взять на эту неделю: ' + esc(String(t.title || "")) + '"><span>' + esc(tName(t)) + (t.due ? '<small class="' + d[0] + '">' + d[1] + "</small>" : "") + "</span>" + wi("plus") + "</button>"; }).join("") + (l.length > 60 ? '<p class="wz-hn">И ещё ' + (l.length - 60) + ", найди по названию</p>" : l.length ? "" : '<p class="wz-hn">' + (q ? "Ничего не нашлось" : "Больше дел нет") + "</p>");
  }
  function wzPool() {
    if (WZ.ly === "p") return '<div class="wz-pl">' + pPool() + "</div>";
    const O = wzOt(), L = wzWait(), nar = narrow(), DB = (() => { try { return wzDebt(); } catch (e) { return []; } })();
    const cards = L.map(t => { const d = otDue(t), e = wzOtEst(t, O, 0); return '<div class="wz-wc" data-z="wcp" data-id="' + t.id + '" data-du="' + e + '" role="button" tabindex="0" title="' + (nar ? "Нажми: встанет в свободное окно" : "Перетащи на сетку или нажми: встанет в ближайшее свободное окно") + '"><b>' + esc(tName(t)) + "</b>" + (O.nofit && O.nofit[t.id] ? '<small class="am nf1">' + O.nofit[t.id] + "</small>" : "") + '<div><small class="' + d[0] + '">' + d[1] + '</small><input data-z="ote" data-id="' + t.id + '" value="' + fdur(e) + '" title="Сколько займёт: 45 минут, 2 часа или 1:30" aria-label="Сколько займёт"><button type="button" class="wz-ibt" data-z="ots" data-id="' + t.id + '" data-v="1" title="Не брать на эту неделю" aria-label="Не брать">' + wi("x") + "</button></div></div>"; }).join("");
    return '<div class="wz-pl">' + (DB.length ? '<button type="button" class="wz-dbt" data-z="dopen">Недоделано за прошлые дни <b>' + DB.length + "</b></button>" : "") + '<h4>Ждут места' + (L.length ? " <em>" + L.length + '</em><button type="button" class="wz-lk" data-z="autop" title="Поставить всё, что поместится, в свободные места">Расставить</button>' : "") + "</h4>" + (L.length ? '<div class="wz-wcs">' + cards + "</div>" : '<p class="wz-hn">' + (nar ? "Нажми на свободное место в дне или возьми дело из списка." : "Всё расставлено. Возьмёшь задачу плюсом из списка ниже, она сама встанет в свободное место.") + "</p>") +
      '<div class="wz-rs2' + (WZ.ro2 ? " op" : "") + '"><button type="button" class="wz-rh2" data-z="ro2">Ещё из «Работы»' + wi("dn") + '</button><h4>Ещё из «Работы»<button type="button" class="wz-lk" data-z="po">Вставить списком</button></h4><div class="wz-rs3">' + (WZ.po ? '<textarea id="wz-pst" class="wz-in" rows="4" placeholder="По делу в строке, в конце можно время: проверить КЗ 1,5ч"></textarea><button type="button" class="wz-b" data-z="pstadd">Добавить в «Работу» и взять на неделю</button>' : "") + '<input id="wz-oq" class="wz-in" placeholder="Найти дело" autocomplete="off" value="' + esc(WZ.oq || "") + '"><div id="wz-rest">' + wzRestHTML() + "</div></div></div></div>";
  }
  function wzNear(id) {   // нажал на дело — встаёт в ближайшее свободное окно
    const t = S.tasks[id]; if (!t) return; const du = wzOtEst(t, wzOt(), 0), L = wzLayout(), ds = days(), ord = ds.slice(); if (narrow() && WZ.di != null) ord.sort((a, b) => (b === ds[WZ.di]) - (a === ds[WZ.di]) || (a < b ? -1 : 1));
    for (const d of ord) { const g = wzGaps(L, d).find(x => x[1] - x[0] >= du); if (g) { wzPlaceOt(t, d, g[0]); WZ.di = ds.indexOf(d); wzOtSync(); wzSave(); toast("Поставил: " + WZD[ds.indexOf(d)] + " " + hh(g[0]) + "–" + hh(g[0] + du)); return; } }
    if (wzAuto([id]).n) { const l = wzParts(id); wzSave(); toast("Одним куском не влезло, поставил по частям: " + l.map(x => WZD[ds.indexOf(x.p.d)] + " " + hh(x.p.s)).join(", "), { ms: 5000 }); return; }
    toast("Свободного места на " + fdur(du) + " на неделе нет, даже по частям. Укороти дело или поставь его вручную на нужное место", { ms: 6000 });
  }
  function wzUnplace(k) { WZ.cats = WZ.cats.filter(c => c.k !== k); WZ.order = WZ.order.filter(x => x !== k); [WZ.pin, WZ.dov, WZ.skip].forEach(o => Object.keys(o).forEach(q => { if (q === k || q.indexOf(k + "|") === 0) delete o[q]; })); }   // дело из «Работы» убрали с сетки — снова ждёт места
  const wzSteps = () => '<div class="wz-ss">' + [[1, "Сколько времени на что"], [6, "Расставить по дням"]].map((x, i) => '<button type="button" class="' + (WZ.st === x[0] && !WZ.hs ? "on" : "") + '" data-z="go" data-i="' + x[0] + '"' + (WZ.st === x[0] ? ' aria-current="step"' : "") + "><i>" + (i + 1) + "</i><span>" + x[1] + "</span></button>").join("") + "</div>";
  const wzStp = (z, i, v, a) => '<span class="wz-stp"><button type="button" data-z="' + z + '" data-i="' + i + '" data-v="-30" aria-label="Меньше на полчаса">−</button><input data-z="' + a + '" data-i="' + i + '" value="' + v + '" inputmode="decimal" aria-label="Часов"><u>ч</u><button type="button" data-z="' + z + '" data-i="' + i + '" data-v="30" aria-label="Больше на полчаса">+</button></span>';
  const wzDTx = c => { const l = wzDays5(c); return l.length === 5 ? "Пн–Пт" : l.map(i => WZD[i]).join(", ") || "дней нет"; };
  function wzRow(c, i) {
    const av = c.cu ? "" : c.avg ? "обычно " + wzFh(c.avg) : "давно не было";
    return '<div class="wz-r' + (c.on ? "" : " off") + (WZ.ro === c.k ? " op" : "") + '"><div class="n" data-z="ro" data-k="' + esc(c.k) + '"><i style="background:' + wzCol(c.k) + '"></i><div>' + (c.cu ? '<input class="wz-in" data-z="ctl" data-i="' + i + '" value="' + esc(c.t) + '" placeholder="Название, например: подготовка к проверке">' : esc(c.t)) + '<small>' + [av, c.carry ? "в том числе " + wzFh(c.carry) + " долга" : ""].filter(Boolean).join(", ") + '<span class="mo">' + (av ? ", " : "") + (c.on ? wzDTx(c) + (c.vn > 1 ? ", " + c.vn + " раза в день" : "") : "не ставлю") + "</span>" + (() => { const k = ckKey(c.t, c.cat || c.t), n = k ? ckItems(k, W.mon > todayISO() ? W.mon : todayISO()).length : 0; return '<button type="button" class="wz-ckb' + (k ? " has" : "") + '" data-z="ckOpen" data-i="' + i + '" title="Чек-лист и как делать">' + (k ? "чек-лист · " + n : "+ чек-лист") + "</button>"; })() + "</small></div></div>" + '<div class="av">' + av + (c.carry ? '<span title="Перенесено с прошлой недели"> +' + wzFh(c.carry) + " долга</span>" : "") + "</div>" + wzStp("mn", i, wzIn(wzGm(c)), "hrs") + (() => { const n = wzDays5(c).length, one = n === 1 && wzLeft().length > 1, v = c.vn || 1, per = wzGrp(c).map(x => fdur(Math.max(5, Math.round(x.min / (n || 1) / 5) * 5))).join(" + ");
      return '<span class="wz-ho" role="group" aria-label="Сколько раз в день">' + [1, 2, 3].map(q => '<button type="button" class="' + (!one && v === q ? "on" : "") + '" aria-pressed="' + (!one && v === q) + '" data-z="vis" data-v="' + q + '" data-i="' + i + '" title="' + (!one && v === q && n ? "Каждый день " + per : ["Один раз в день", "Два раза: до обеда и после", "Три раза: до обеда, после обеда и под конец дня"][q - 1]) + '">' + (q === 1 ? "1 раз" : q) + "</button>").join("") + '<em>в день</em><button type="button" class="' + (one ? "on" : "") + '" aria-pressed="' + one + '" data-z="done1" data-i="' + i + '" title="Все часы одним куском в один день">Разово</button></span>'; })() + wzDays(c.days, "dy", i) +
      (c.cu ? '<button type="button" class="wz-ibt" data-z="cudel" data-i="' + i + '" title="Убрать" aria-label="Убрать">' + wi("x") + "</button>" : '<button type="button" class="wz-tgl" role="switch" aria-checked="' + !!c.on + '" data-z="tog" data-i="' + i + '" title="' + (c.on ? "Не ставить в план" : "Поставить в план") + '" aria-label="' + esc(c.t) + '"></button>') + "</div>";
  }
  const wzFxMin = L => { let m = 0; const on = {}; WZ.cats.forEach(c => { if (c.on && c.min > 0) on[wnrm(c.t)] = 1; }); days().forEach(d => L.days[d].sl.forEach(x => { if (x.fx && !on[wnrm(x.t)]) m += x.d; })); return m; };
  const wzOnMin = c => c.on && c.min > 0 && (c.ot || wzDays5(c).length) ? wzGm(c) : 0;
  function wzStep1() {
    const all = WZ.cats.map((c, i) => [c, i]), G = f => all.filter(x => f(x[0])), sum = a => a.reduce((s, x) => s + wzOnMin(x[0]), 0), O = wzOt(), L = wzLayout(), N = wzNorm(), H = wzH(), ds = days(), fr = wzFrom();
    const m = G(c => !c.cu && !c.ot && !c.cp && c.g === "Обязательные"), r = G(c => !c.cu && !c.ot && !c.cp && c.g !== "Обязательные"), cu = G(c => c.cu);
    const fx = wzFxMin(L), TS = wzTkSel(), rt0 = sum(m) + sum(r) + sum(cu) + fx, ot = sum(G(c => c.ot || (c.cp && !c.vp))) + TS.wait, T = rt0 + ot, WM = wzWinMin(L), F = N - T - WM, M = F - O.res;
    const hd = (t, s, b) => '<div class="wz-gh2"><b>' + t + "</b><small>" + s + "</small>" + b + "</div>";
    const seg = m.concat(r, cu).filter(x => wzOnMin(x[0])).map(x => [wzGm(x[0]), wzCol(x[0].k), x[0].t]).concat(fx ? [[fx, "#8aa59a", "Каждую неделю и события"]] : [], ot ? [[ot, "#1f3f66", "Новые задачи"]] : [], WM ? [[WM, "repeating-linear-gradient(135deg,#8fb0ea 0 3px,#dbe6fa 3px 6px)", "Окна под совещания"]] : []);
    const tb = '<div class="wz-tb1">' + wzPartNote() + (wzUneven().length ? '<div class="wz-bn wz-evn"><span>Не на все дни разложено: ' + esc(wzUneven().map(c => c.t).join(", ")) + '</span><button type="button" class="wz-lk" data-z="even">Разложить поровну</button></div>' : "") + hd("Обязательные", wzFh(sum(m)), wzAddSel("m")) + (m.map(x => wzRow(x[0], x[1])).join("") || '<div class="wz-em">За выбранные недели записей с такими категориями нет. Добавь категорию справа или выбери другие недели.</div>') +
      hd("Резервные", sum(r) ? wzFh(sum(r)) : "включай, если хочешь занять под них время", wzAddSel("r")) + r.map(x => wzRow(x[0], x[1])).join("") +
      hd("Новые задачи из «Работы»", TS.n ? TS.n + (TS.n % 10 === 1 && TS.n % 100 !== 11 ? " задача, " : TS.n % 10 > 1 && TS.n % 10 < 5 && (TS.n % 100 < 12 || TS.n % 100 > 14) ? " задачи, " : " задач, ") + wzFh(TS.m) : "отметь, что берёшь на эту неделю", '<button type="button" class="wz-lk" data-z="po">+ Новая задача</button>') +
      (WZ.po ? '<div class="wz-tkn"><textarea id="wz-pst" class="wz-in" rows="2" placeholder="По задаче в строке, в конце можно время: проверить КЗ 1,5ч"></textarea><button type="button" class="wz-b" data-z="pstadd">Добавить в «Работу» и взять</button></div>' : "") +
      (wzOtTasks().list.length > 8 ? '<input id="wz-oq" class="wz-in wz-tkq" placeholder="Найти задачу" autocomplete="off" value="' + esc(WZ.oq || "") + '">' : "") + '<div id="wz-tks">' + wzTkRows() + "</div>" +
      hd("Своё на эту неделю", sum(cu) ? wzFh(sum(cu)) : "", '<button type="button" class="wz-lk" data-z="cuadd">+ Добавить</button>') + cu.map(x => wzRow(x[0], x[1])).join("") + "</div>";
    const hol = ds.map((d, i) => dayOff(d) ? WZD[i] + " " + parseISO(d).getDate() : "").filter(Boolean), sel = H.filter((q, i) => WZ.wk[i]).length, uc = H.filter((q, i) => WZ.wk[i]).reduce((s, q) => s + q.unc, 0);
    const wk = n => n + (n % 10 === 1 && n % 100 !== 11 ? " неделя" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? " недели" : " недель");
    return '<div class="wz-g1">' + tb + '<div class="wz-s1"><div class="big' + (F < 0 ? " bad" : "") + '"><b>' + wzIn(T) + "</b> из " + wzFh(N) + '</div><div class="wz-sg2">' + seg.map(s => '<i style="width:' + (s[0] / Math.max(N, T + WM, 1) * 100).toFixed(2) + "%;background:" + s[1] + '" title="' + esc(s[2] || "") + " " + wzFh(s[0]) + '"></i>').join("") + '</div>' + (() => { const K = (t, v, c) => '<div class="kv' + (c || "") + '"><span>' + t + "</span><b>" + wzFh(v) + "</b></div>"; return K("Рутина", rt0) + K("Новые задачи", ot) + (WM ? K("Окна под совещания", WM) : "") + K(F < 0 ? "Перебор" : "Свободно", Math.abs(F), F < 0 ? " bad" : ""); })() + (F < 0 ? '<p class="wz-hn am">Убавь рутину или сними часть задач: на ' + wzFh(-F) + " больше, чем есть в неделе.</p>" : "") + wzFitWarn() + "</div>" +
      '<div class="wz-s2">' + (fx ? '<div class="kv"><span>Из них каждую неделю и события</span><b>' + wzFh(fx) + "</b></div>" : "") + '<div class="kv"><span>Оставить на отвлечения</span>' + wzStp("otr", 0, wzIn(O.res), "otres") + '</div><div class="kv' + (M < 0 && F >= 0 ? " am" : "") + '"><span>' + (M < 0 && F >= 0 ? "Съедено из запаса" : "Можно взять ещё задач на") + "</span><b>" + wzFh(M < 0 && F >= 0 ? -M : Math.max(0, M)) + "</b></div>" + wzWinHTML() +
      '<h4>Рабочие дни<button type="button" class="wz-lk" data-z="offw">' + (ds.filter(d => d >= fr).every(dayOff) ? "Вся неделя рабочая" : "Вся неделя нерабочая") + '</button></h4><div class="wz-wd">' + ds.map((d, i) => '<button type="button" class="' + (dayOff(d) ? "" : "on") + '" data-z="offd" data-j="' + i + '"' + (d < fr ? " disabled" : "") + ' aria-pressed="' + !dayOff(d) + '" title="' + (dayOff(d) ? "Сделать рабочим" : "Сделать нерабочим") + '">' + WZD[i] + "<small>" + parseISO(d).getDate() + "</small></button>").join("") + '</div><p class="wz-hn">' + (hol.length ? "Нерабочие: " + esc(hol.join(", ")) + ". Рабочие дела туда не ставятся" : "Праздник или отпуск: нажми на день, и он станет нерабочим") + "</p>" +
      '<h4>По каким неделям считать «обычно»</h4><button type="button" class="wz-hs' + (WZ.ho ? " on" : "") + '" data-z="ho" aria-expanded="' + !!WZ.ho + '">' + (sel === WZ.per && WZ.wk.slice(0, WZ.per).every(Boolean) ? (WZ.per === 1 ? "Прошлая неделя" : wk(WZ.per) + " до этой") : "Выбрано: " + wk(sel)) + wi("dn") + "</button>" +
      (WZ.ho ? '<div class="wz-hw2"><div class="wz-pr">' + [1, 2, 4, 8].map(n => '<button type="button" class="' + (WZ.per === n ? "on" : "") + '" data-z="per" data-n="' + n + '" title="' + wk(n) + '">' + n + "</button>").join("") + "<span>недель назад</span></div>" + H.map((q, i) => { const a = parseISO(q.mon), b = parseISO(addDays(q.mon, 4)); return '<label class="' + (WZ.wk[i] ? "" : "off") + '"><input type="checkbox" data-z="wk" data-i="' + i + '"' + (WZ.wk[i] ? " checked" : "") + ">" + a.getDate() + "." + pad2(a.getMonth() + 1) + "–" + b.getDate() + "." + pad2(b.getMonth() + 1) + "<b>" + (q.tot - q.unc >= 15 ? wzFh(q.tot - q.unc) : "нет записей") + "</b></label>"; }).join("") + '<p class="wz-hn">Сними галочку с отпуска или болезни, чтобы они не портили среднее.</p></div>' : "") +
      (uc >= 30 ? '<p class="wz-hn am">В этих неделях ' + wzFh(uc) + " записей без категории, в расчёт они не попали. Поправить можно в «Аналитика → Обзор».</p>" : "") + "</div></div>";
  }
  /* ===== Личное в мастере недели. Личное дело на сетке — это plan_start/est_minutes самой задачи: сохраняется сразу, утверждение плана его не касается.
     Граница та же, что у ссылки руководителю (persOk) + у дела должен быть список. Отобранные на неделю — PR.psel {понедельник: [id]}, часы — PR.pwin {wd, we} (окна конкретного дня из `pp:` главнее). */
  const WZD7 = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], PCL = "#4c9a48";
  const pDays = () => [0, 1, 2, 3, 4, 5, 6].map(i => addDays(W.mon, i));
  const pDL = d => WZD7[(parseISO(d).getDay() + 6) % 7] + " " + parseISO(d).getDate();
  const pNow = () => { const n = new Date(); return Math.ceil((n.getHours() * 60 + n.getMinutes()) / 5) * 5; };
  const pDefW = () => Object.assign({ wd: [1110, 1350], we: [600, 1200] }, PR.pwin || {});
  const pWin = d => { const M = X.plm && X.plm(), w = M && M.winOf ? M.winOf(d) : null; return w || [pDefW()[dayOff(d) ? "we" : "wd"]]; };
  const pEst = t => t.est_minutes > 0 ? t.est_minutes : 30;
  const pBlocks = (d, ex) => planAll(d).filter(x => isP(x.t) && x.t.id !== ex);
  const pSlots = d => { const D = (WZ.lay || wzLayout()).days[d]; return D ? D.sl : []; };
  const pMinus = (iv, busy) => { let a = iv.map(x => x.slice()); busy.forEach(b => { const o = []; a.forEach(x => { if (b[1] <= x[0] || b[0] >= x[1]) return o.push(x); if (b[0] > x[0]) o.push([x[0], b[0]]); if (b[1] < x[1]) o.push([b[1], x[1]]); }); a = o; }); return a; };
  const pWork = d => dayOff(d) ? [] : [[WS(), WE()]];
  function pCap(d) { const t = todayISO(); if (d < t) return []; return pMinus(pWin(d), pWork(d).concat(d === t ? [[0, pNow()]] : [], pHab(d).map(x => [x.s, x.e]))).filter(x => x[1] - x[0] >= 10); }
  const pFree = (d, ex) => pMinus(pCap(d), planAll(d).filter(x => x.t.id !== ex).map(x => [x.s, x.e]).concat(pSlots(d).map(x => [x.s, x.s + x.d]))).filter(x => x[1] - x[0] >= 10);
  function pBad(d, s, du) {
    if (d < todayISO()) return "Этот день уже прошёл"; if (s + du > 1440) return "Не помещается до конца дня";
    const hit = (a, b) => s < b && s + du > a; return !dayOff(d) && (hit(WS(), LUNCH[0]) || hit(LUNCH[1], WE())) ? "Это рабочее время. Если день нерабочий, отметь это на первом шаге" : "";
  }
  const pOpen = t => t && !t.done && !t.parent_id && t.status !== "someday" && isP(t);
  const pOn = t => { const d = t.plan_start && dayOf(t.plan_start); return !!d && d >= todayISO(); };   // уже стоит на времени (не в прошлом)
  const pSel = () => ((PR.psel || {})[W.mon] || []).filter(id => pOpen(S.tasks[id]));
  function pSelSet(a) { const o = {}, lim = addDays(wkMon(todayISO()), -7), src = PR.psel || {}; Object.keys(src).forEach(m => { if (m >= lim && src[m].length) o[m] = src[m]; }); if (a.length) o[W.mon] = a; else delete o[W.mon]; PR.psel = o; if (X.savePrefs) X.savePrefs(); }
  const pTake = id => { const a = pSel(); if (a.indexOf(id) < 0) pSelSet(a.concat([id])); };
  const pDrop = id => pSelSet(pSel().filter(x => x !== id));
  const pDueK = t => t.due || "9999";
  const pWait = () => pSel().map(id => S.tasks[id]).filter(t => !pOn(t)).sort((a, b) => pDueK(a) < pDueK(b) ? -1 : pDueK(a) > pDueK(b) ? 1 : 0);
  function pSet(id, p) { const t = S.tasks[id]; if (!t) return; if (!WZ.pt[id]) WZ.pt[id] = { plan_start: t.plan_start || null, est_minutes: t.est_minutes || null, due: t.due || null }; const l = U.lock; U.lock = true; try { upd(id, p); } finally { U.lock = l; } WZ.pch = true; WZ.lay = null; }
  const pSnap = () => { const o = {}; Object.keys(WZ.pt).forEach(id => { const t = S.tasks[id]; if (t) o[id] = { plan_start: t.plan_start || null, est_minutes: t.est_minutes || null, due: t.due || null }; }); return o; };
  function pBack(snap, sel, hb) { if (hb && JSON.stringify(hb) !== JSON.stringify([habL(), PR.phx || {}])) habSet(hb[0], hb[1]); Object.keys(WZ.pt).forEach(id => { const t = S.tasks[id], v = (snap || {})[id] || WZ.pt[id]; if (t && ["plan_start", "est_minutes", "due"].some(k => (t[k] || null) !== v[k])) pSet(id, Object.assign({}, v)); }); if (sel && JSON.stringify(sel) !== JSON.stringify(pSel())) pSelSet(sel); }
  function pPlace(id, d, s, du) {
    const t = S.tasks[id]; if (!t) return false; du = du || pEst(t); s = Math.max(0, Math.round(s)); const bad = pBad(d, s, du), was = t.plan_start && dayOf(t.plan_start) === d && pBad(d, minOf(t.plan_start), pEst(t)) === bad; if (bad && !was) { toast(bad, { ms: 6000 }); return false; }
    const p = { plan_start: isoAt(d, s), est_minutes: du }; const od = (WZ.pt[id] || t).due; if (od && od < todayISO()) p.due = d; else if (t.due && t.due < d) toast("Поставил позже срока: срок был " + pDL(t.due) + ". Сам срок не менял", { ms: 7000 }); pSet(id, p); return true;
  }
  /* куда поставить само: со сроком на этой неделе или просроченное — пораньше, без срока — в самый свободный день */
  function pBest(t, first) {
    const du = pEst(t), ds = pDays(), F = ds.map(d => [d, pFree(d)]).filter(x => x[1].some(g => g[1] - g[0] >= du)); if (!F.length) return null;
    let c = first && F.find(x => x[0] === first); if (!c) { if (t.due && t.due <= ds[6]) c = F[0]; else { const sum = x => x[1].reduce((a, g) => a + g[1] - g[0], 0); c = F.reduce((a, x) => sum(x) > sum(a) ? x : a); } }
    return [c[0], c[1].find(g => g[1] - g[0] >= du)[0]];
  }
  function pNear(id) {
    const t = S.tasks[id]; if (!t) return; const b = pBest(t, narrow() && WZ.di != null ? pDays()[WZ.di] : null); if (!b) { toast("Свободного окна на " + fdur(pEst(t)) + " на этой неделе нет. Укороти дело или добавь часы в «Когда я свободен»", { ms: 6000 }); return; }
    if (pPlace(id, b[0], b[1])) { WZ.di = pDays().indexOf(b[0]); toast("Поставил: " + pDL(b[0]) + ", " + hh(b[1]) + "–" + hh(b[1] + pEst(t))); }
  }
  function pSpread() { let n = 0; const L = pWait(); L.forEach(t => { const b = pBest(t); if (b && pPlace(t.id, b[0], b[1])) n++; }); toast(n ? "Разложил дел: " + n + (n < L.length ? ", не поместилось: " + (L.length - n) : "") : "Свободных окон не хватило", { ms: 5000 }); }
  /* --- личное каждую неделю (зал, урок): только время на сетке, в списки дел не попадает.
     PR.phab [{id, n, d:[пн…вс], s — начало, u — минут}], PR.phx {"id|день": 0 — пропустить | {d, s, u} — в этот раз иначе} --- */
  const habL = () => PR.phab || [];
  function pHab(d, ex) {
    const o = [], X0 = PR.phx || {}, wd = (parseISO(d).getDay() + 6) % 7;
    habL().forEach(h => {
      if (h.d[wd] && X0[h.id + "|" + d] === undefined) o.push({ h, od: d, s: h.s, u: h.u });
      Object.keys(X0).forEach(k => { const v = X0[k]; if (v && v.d === d && k.indexOf(h.id + "|") === 0) o.push({ h, od: k.slice(h.id.length + 1), s: v.s, u: v.u, ch: 1 }); });
    });
    return o.filter(x => x.h.id + "|" + x.od !== ex).map(x => Object.assign(x, { e: Math.min(1440, x.s + x.u) })).sort((a, b) => a.s - b.s);
  }
  function habSet(l, x) { const lim = addDays(todayISO(), -14), o = {}; Object.keys(x).forEach(k => { const id = k.split("|")[0], d = k.split("|")[1]; if (d >= lim && l.some(h => h.id === id)) o[k] = x[k]; }); PR.phab = l; PR.phx = o; if (X.savePrefs) X.savePrefs(); WZ.pch = true; WZ.lay = null; }
  const habX = (k, v) => { const x = Object.assign({}, PR.phx); if (v === undefined) delete x[k]; else x[k] = v; habSet(habL(), x); };
  const habDays = h => { const n = h.d.filter(Boolean).length; return n === 7 ? "каждый день" : n === 5 && !h.d[5] && !h.d[6] ? "Пн–Пт" : WZD7.filter((q, i) => h.d[i]).join(", "); };
  const habTx = h => habDays(h) + ", " + hh(h.s) + "–" + hh(h.s + h.u);
  const habRows = () => habL().map(h => '<button type="button" class="wz-li wz-hbl" data-z="phe" data-h="' + h.id + '"><span>' + esc(h.n) + "<small>" + habTx(h) + "</small></span>" + wi("rep") + "</button>").join("");
  const habHd = '<button type="button" class="wz-lk" data-z="phadd">+ Добавить</button>';
  function habOpen(o) { WZ.pp = WZ.pe = null; WZ.pq = ""; WZ.ph = Object.assign({ id: null, n: "", d: [false, false, false, false, false, false, false], s: 1140, u: 90, od: null }, o); wzDraw(); const i = document.getElementById("wz-phn"); if (i && !WZ.ph.id && !narrow()) i.focus(); }
  function habEd(id, od) { const h = habL().find(q => q.id === id); if (h) habOpen({ id, n: h.n, d: h.d.slice(), s: h.s, u: h.u, od: od || null }); }
  const habSync = () => { const E = WZ.ph, g = i => document.getElementById(i); if (!E || !g("wz-phn")) return; E.n = g("wz-phn").value; const s = wzPt(g("wz-phs").value), u = wzPd(g("wz-phm").value); if (s != null) E.s = clamp(s, 0, 1435); if (u > 0) E.u = Math.max(5, Math.min(u, 1440 - E.s)); };
  function habHTML() {
    const E = WZ.ph; if (!E) return ""; const k = E.id + "|" + E.od, v = (PR.phx || {})[k];
    return '<div class="wz-pp" data-z="phbk"><div class="wz-pe"><div class="pk-hd"><b>' + (E.id ? "Каждую неделю" : "Новое на каждую неделю") + '</b><button type="button" class="wz-x" data-z="phx" aria-label="Закрыть">✕</button></div><p class="wz-hn">Занимает время в плане. В списки дел не попадает.</p><label class="wz-pfn">Название<input id="wz-phn" class="wz-in" autocomplete="off" placeholder="Зал" value="' + esc(E.n) + '"></label><div class="wz-wd">' + WZD7.map((n, i) => '<button type="button" class="' + (E.d[i] ? "on" : "") + '" data-z="phd" data-j="' + i + '" aria-pressed="' + !!E.d[i] + '">' + n + "</button>").join("") + '</div><div class="wz-pf"><label>Начало<input id="wz-phs" class="wz-in" inputmode="numeric" autocomplete="off" value="' + hh(E.s) + '"></label><label>Сколько займёт<input id="wz-phm" class="wz-in" autocomplete="off" value="' + fdur(E.u) + '" title="45 минут, 2 часа или 1:30"></label></div><div class="wz-bt"><button type="button" class="wz-b p" data-z="phok">' + (E.id ? "Сохранить" : "Добавить") + "</button>" + (E.id && E.od ? (v !== undefined ? '<button type="button" class="wz-b" data-z="phres">Вернуть ' + pDL(E.od) + " как обычно</button>" : "") + '<button type="button" class="wz-b" data-z="phskip">Пропустить ' + pDL(E.od) + "</button>" : "") + (E.id ? '<button type="button" class="wz-b" data-z="phdel">Удалить совсем</button>' : "") + "</div></div></div>";
  }
  function habSave() {
    habSync(); const E = WZ.ph, n = E.n.trim(); if (!n) { toast("Впиши название"); return; } if (!E.d.some(Boolean)) { toast("Выбери хотя бы один день"); return; }
    const hit = (a, b) => E.s < b && E.s + E.u > a; if (E.d.slice(0, 5).some(Boolean) && (hit(WS(), LUNCH[0]) || hit(LUNCH[1], WE()))) { toast("Это рабочее время. Поставь до работы, в обед или после", { ms: 6000 }); return; }
    const id = E.id || "h" + Date.now().toString(36), q = { id, n, d: E.d.map(Boolean), s: E.s, u: E.u }; habSet(E.id ? habL().map(h => h.id === id ? q : h) : habL().concat([q]), PR.phx || {}); WZ.ph = null; wzDraw();
  }
  function habMove(g) { const bad = pBad(g.nd, g.ns, g.nu); if (bad) { toast(bad, { ms: 6000 }); return; } habX(g.h + "|" + g.od, { d: g.nd, s: g.ns, u: g.nu }); toast("Перенёс только в этот раз, дальше как обычно", { ms: 5000 }); }
  /* --- куски экрана --- */
  const pLs = () => { const o = {}; for (const id in S.tasks) { const t = S.tasks[id]; if (pOpen(t)) o[t.list_id] = 1; } Object.values(S.lists).forEach(l => { if (!l.archived && l.group_name !== ARCH && l.name !== CPN && !/работ/i.test(l.name || "")) o[l.id] = 1; }); return Object.keys(o).map(id => S.lists[id]).filter(Boolean).sort((a, b) => String(a.name).localeCompare(String(b.name))); };
  const pNewL = () => { const L = pLs(); let k = WZ.pl; if (!k) { try { k = localStorage.getItem("mytasks_wppl"); } catch (e) {} } if (L.find(l => l.id === k)) return L.find(l => l.id === k); const n = {}; for (const id in S.tasks) { const t = S.tasks[id]; if (pOpen(t)) n[t.list_id] = (n[t.list_id] || 0) + 1; } return L.slice().sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0))[0] || null; };
  const pLn = t => esc((S.lists[t.list_id] || {}).name || "");
  const pDue = t => { if (!t.due) return ""; const td = todayISO(), x = parseISO(t.due); return t.due < td ? '<i class="rd">просрочено</i>' : t.due === td ? '<i class="am">срок сегодня</i>' : '<i class="' + (t.due <= pDays()[6] ? "am" : "") + '">срок ' + WZD7[(x.getDay() + 6) % 7].toLowerCase() + " " + x.getDate() + (t.due <= pDays()[6] ? "" : " " + MON[x.getMonth()]) + "</i>"; };
  const pMeta = t => [pLn(t), pDue(t)].filter(Boolean).join(", ");
  const pEstIn = t => '<input data-z="pest" data-id="' + t.id + '" value="' + fdur(pEst(t)) + '" title="Сколько займёт: 45 минут, 2 часа или 1:30" aria-label="Сколько займёт">';
  const pSums = () => { let cap = 0, on = 0; pDays().forEach(d => { cap += pCap(d).reduce((a, g) => a + g[1] - g[0], 0); if (d >= todayISO()) on += pBlocks(d).filter(x => !x.t.done).reduce((a, x) => a + x.d, 0); }); return { cap, on, wait: pWait().reduce((a, t) => a + pEst(t), 0) }; };
  function pRestHTML() {
    const raw = (WZ.pq || "").trim(), P = raw ? wzPasteParse(raw)[0] : null, q = P ? P.t.toLowerCase() : "", sel = pSel(), out = [];
    for (const id in S.tasks) { const t = S.tasks[id]; if (!pOpen(t) || sel.indexOf(id) >= 0 || pOn(t) || (WZ.pl && t.list_id !== WZ.pl) || (q && String(t.title || "").toLowerCase().indexOf(q) < 0)) continue; out.push(t); }
    out.sort((a, b) => pDueK(a) < pDueK(b) ? -1 : pDueK(a) > pDueK(b) ? 1 : String(a.title).localeCompare(String(b.title)));
    const nl = pNewL(), add = P && nl ? '<button type="button" class="wz-li nw1" data-z="pnew"><span>Создать «' + esc(P.t) + "»<small>в список «" + esc(nl.name) + "», " + fdur(P.m) + "</small></span>" + wi("plus") + "</button>" : "";
    return (out.length ? "" : add) + out.slice(0, 40).map(t => '<button type="button" class="wz-li" data-z="psel" data-id="' + t.id + '"><span>' + esc(tName(t)) + "<small>" + pMeta(t) + "</small></span>" + wi("plus") + "</button>").join("") + (out.length ? add : "") + (out.length > 40 ? '<p class="wz-hn">И ещё ' + (out.length - 40) + ", найди по названию</p>" : !out.length && !add ? '<p class="wz-hn">Свободных дел здесь нет. Впиши новое в строку выше.</p>' : "");
  }
  const pPick = () => { const L = pLs(); return '<div class="wz-pk1"><input id="wz-ppq" class="wz-in" autocomplete="off" placeholder="Найти или вписать новое" value="' + esc(WZ.pq || "") + '">' + (L.length > 1 ? '<select class="wz-in" data-z="ppl" aria-label="Список"><option value="">Все личные списки</option>' + L.map(l => '<option value="' + l.id + '"' + (WZ.pl === l.id ? " selected" : "") + ">" + esc(l.name || "") + "</option>").join("") + "</select>" : "") + '<div id="wz-prest">' + pRestHTML() + "</div></div>"; };
  const pWinHTML = () => { const D = pDefW(), r = (k, t) => '<div class="wz-pw"><span>' + t + "</span>" + [0, 1].map(j => '<input class="wz-in" data-z="pw" data-k="' + k + '" data-j="' + j + '" inputmode="numeric" value="' + (D[k][j] === 1440 ? "24:00" : hh(D[k][j])) + '" aria-label="' + t + (j ? ", до" : ", с") + '">').join("<i>–</i>") + "</div>"; return '<h4>Когда я свободен</h4>' + r("wd", "Рабочие дни") + r("we", "Нерабочие дни"); };
  /* шаг 1: личные дела отдельным списком */
  const pCards = () => pWait().map(t => '<div class="wz-wc" data-p="1" data-z="pcp" data-id="' + t.id + '" data-du="' + pEst(t) + '" role="button" tabindex="0" title="' + (narrow() ? "Нажми: встанет в свободное окно" : "Перетащи на сетку или нажми: встанет в свободное окно") + '"><b>' + esc(tName(t)) + "</b><div><small>" + pMeta(t) + "</small>" + pEstIn(t) + '<button type="button" class="wz-ibt" data-z="prm" data-id="' + t.id + '" title="Не брать на эту неделю" aria-label="Не брать">' + wi("x") + "</button></div></div>").join("");
  function pPool() {
    const n = pWait().length, nar = narrow();
    return "<h4>Личные дела" + (n ? " <em>" + n + '</em><button type="button" class="wz-lk" data-z="pall" title="Расставить по свободным окнам">Разложить</button>' : "") + "</h4>" + (n ? '<div class="wz-wcs">' + pCards() + "</div>" : '<p class="wz-hn">' + (nar ? "Нажми на свободное место в дне или возьми дело из списка." : "Возьми дела плюсом из списка ниже или нажми на свободное место в сетке.") + "</p>") +
      '<div class="wz-rs2' + (WZ.ro2 ? " op" : "") + '"><button type="button" class="wz-rh2" data-z="ro2">Личные списки и часы' + wi("dn") + '</button><h4>Из личных списков</h4><div class="wz-rs3">' + (WZ.pp ? "" : pPick()) + "<h4>Каждую неделю" + habHd + "</h4>" + habRows() + pWinHTML() + "</div></div>";
  }
  /* плашки личных дел дня */
  function pTiles(d, lo, PM) {
    const B = pBlocks(d), sl = pSlots(d), past = d < todayISO(), HB = pHab(d);
    return HB.map(x => { const ht = Math.max(14, x.u * PM - 2), tm = hh(x.s) + "–" + hh(x.e), ov = !past && (B.some(y => !y.t.done && y.s < x.e && y.e > x.s) || HB.some(y => y !== x && y.s < x.e && y.e > x.s) || sl.some(y => y.s < x.e && y.s + y.d > x.s));
      return '<div class="wz-sl2 wz-pt wz-hab' + (past ? " lk" : "") + (ov ? " ov" : "") + (ht < 34 ? " s" : ht < 54 ? " m" : "") + (ht < 18 ? " xs" : "") + '" data-z="pt" data-h="' + x.h.id + '" data-od="' + x.od + '" data-d="' + d + '" data-s="' + x.s + '" data-du="' + x.u + '" style="top:' + ((x.s - lo) * PM + 1) + "px;height:" + ht + "px;--c:" + PCL + '" title="' + esc(x.h.n) + ", " + tm + ". Каждую неделю: " + habTx(x.h) + (x.ch ? ". В этот раз иначе" : "") + (past ? "" : ". Перетащишь — изменится только этот раз; нажми, чтобы изменить всегда") + '">' + wi("rep") + "<b>" + esc(x.h.n) + "</b><small>" + tm + "</small>" + (past ? "" : ["1", ""].map(tp => '<i class="wz-rh wz-prh' + (tp ? " wz-rt" : "") + '" data-tp="' + tp + '"></i>').join("")) + "</div>"; }).join("") + B.map(x => { const t = x.t, ht = Math.max(14, x.d * PM - 2), lk = past || t.done, tm = hh(x.s) + "–" + hh(x.e), ov = !lk && (B.some(y => y !== x && !y.t.done && y.s < x.e && y.e > x.s) || sl.some(y => y.s < x.e && y.s + y.d > x.s) || HB.some(y => y.s < x.e && y.e > x.s)), at = ' data-id="' + t.id + '" data-d="' + d + '" data-s="' + x.s + '" data-du="' + x.d + '"';
      return '<div class="wz-sl2 wz-pt' + (lk ? " lk" : "") + (t.done ? " dn" : "") + (ov ? " ov" : "") + (ht < 34 ? " s" : ht < 54 ? " m" : "") + (ht < 18 ? " xs" : "") + '" data-z="pt"' + at + ' style="top:' + ((x.s - lo) * PM + 1) + "px;height:" + ht + "px;--c:" + PCL + '" title="' + esc(tName(t)) + ", " + tm + " (" + fdur(x.d) + "), " + pLn(t) + (t.done ? ". Сделано" : lk ? "" : (ov ? ". Пересекается с другим делом" : "") + ". Тяни, чтобы переставить; нажми, чтобы изменить") + '">' + (t.done ? wi("check") : "") + "<b>" + esc(tName(t)) + "</b><small>" + tm + "</small>" + (lk ? "" : '<em data-z="psx" data-id="' + t.id + '" title="Убрать с сетки">' + wi("x") + "</em>" + ["1", ""].map(tp => '<i class="wz-rh wz-prh' + (tp ? " wz-rt" : "") + '" data-tp="' + tp + '" title="Потяни, чтобы изменить длительность"></i>').join("")) + "</div>"; }).join("");
  }
  const pBand = (d, lo, hi, PM) => { const b = (a, e, t) => { a = Math.max(a, lo); e = Math.min(e, hi); return e > a ? '<div class="wz-bz" style="top:' + (a - lo) * PM + "px;height:" + (e - a) * PM + 'px"><span>' + t + "</span></div>" : ""; }; return pWork(d).map(x => b(x[0], x[1], "работа")).join("") + pSlots(d).filter(x => dayOff(d) || x.s >= WE() || x.s + x.d <= WS()).map(x => b(x.s, x.s + x.d, esc(x.t))).join(""); };
  const pFreeHTML = (d, lo, PM) => pFree(d).map(g => { const ht = (g[1] - g[0]) * PM - 2; return '<div class="wz-fre pf" style="top:' + ((g[0] - lo) * PM + 1) + "px;height:" + ht + 'px" title="Свободно ' + hh(g[0]) + "–" + hh(g[1]) + '. Нажми, чтобы поставить сюда личное дело">' + (ht >= 15 ? "свободно " + fdur(g[1] - g[0]) : "") + "</div>"; }).join("");
  /* окно «что поставить сюда» и окно правки личной плашки */
  function pPopHTML() {
    if (WZ.ph) return habHTML();
    if (WZ.pp) return '<div class="wz-pp pk" data-z="ppbk"><div class="pk-c"><div class="pk-hd"><b>Личное: ' + pDL(WZ.pp.d) + ", с " + hh(WZ.pp.s) + '</b><button type="button" class="wz-x" data-z="ppx" aria-label="Закрыть">✕</button></div>' + pPick() + '<button type="button" class="wz-lk wz-phl" data-z="phnew">' + wi("rep") + "Повторять каждую неделю</button></div></div>";
    const E = WZ.pe, t = E && S.tasks[E.id]; if (!t) return ""; const td = todayISO();
    return '<div class="wz-pp" data-z="pebk"><div class="wz-pe"><div class="pk-hd"><b>' + esc(tName(t)) + '</b><button type="button" class="wz-x" data-z="pex" aria-label="Закрыть">✕</button></div><p class="wz-hn">' + pMeta(t) + '</p><div class="wz-wd">' + pDays().map(d => '<button type="button" class="' + (d === E.d ? "on" : "") + '" data-z="ped" data-d="' + d + '"' + (d < td ? " disabled" : "") + ">" + pDL(d).split(" ")[0] + "<small>" + parseISO(d).getDate() + "</small></button>").join("") + '</div><div class="wz-pf"><label>Начало<input id="wz-pes" class="wz-in" inputmode="numeric" autocomplete="off" value="' + hh(E.s) + '"></label><label>Сколько займёт<input id="wz-pem" class="wz-in" autocomplete="off" value="' + fdur(E.du) + '" title="45 минут, 2 часа или 1:30"></label></div><div class="wz-bt"><button type="button" class="wz-b p" data-z="peok">Сохранить</button><button type="button" class="wz-b" data-z="peoff">Убрать с сетки</button><button type="button" class="wz-b" data-z="pedn">Сделано</button></div></div></div>';
  }
  const pESync = () => { const E = WZ.pe, a = document.getElementById("wz-pes"), b = document.getElementById("wz-pem"); if (!E) return; if (a) { const v = wzPt(a.value); if (v != null) E.s = clamp(v, 0, 1435); } if (b) { const v = wzPd(b.value); if (v > 0) E.du = Math.max(5, v); } };
  const pUnplace = id => { pSet(id, { plan_start: null }); pTake(id); };
  function pUse(id) { if (WZ.pp) { const P = WZ.pp; if (pPlace(id, P.d, P.s)) { WZ.pp = null; WZ.pq = ""; } } else { pTake(id); WZ.pq = ""; WZ.po1 = true; } }
  function pClick(z, el, ev) {
    const id = el.dataset.id;
    if (z === "pwk") { openPers(addDays(W.mon, 7 * +el.dataset.v)); return true; }
    if (z === "po1") { WZ.po1 = !(WZ.po1 || !pSel().length); wzDraw(); return true; }
    if (z === "pcp") { if (!ev.target.closest("input")) { pNear(id); wzDraw(); } return true; }
    if (z === "prm") { const t = S.tasks[id]; if (t && pOn(t)) pSet(id, { plan_start: null }); pDrop(id); wzDraw(); return true; }
    if (z === "psel") { pUse(id); wzDraw(); return true; }
    if (z === "pnew") { const P = wzPasteParse(WZ.pq || "")[0], l = pNewL(); if (!P || !l) return true; const t = addTask({ title: P.t, list_id: l.id, est_minutes: P.m }); if (t && t.id) { try { localStorage.setItem("mytasks_wppl", l.id); } catch (e) {} WZ.pch = true; pUse(t.id); } wzDraw(); const e = document.getElementById("wz-ppq"); if (e && !narrow()) e.focus(); return true; }
    if (z === "pall") { pSpread(); wzDraw(); return true; }
    if (z === "psx") { ev.stopPropagation(); pUnplace(id); wzDraw(); return true; }
    if (z === "phadd") { habOpen({}); return true; } if (z === "phe") { habEd(el.dataset.h); return true; }
    if (z === "phnew") { const P = WZ.pp, q = wzPasteParse(WZ.pq || "")[0], dd = [false, false, false, false, false, false, false]; dd[(parseISO(P.d).getDay() + 6) % 7] = true; habOpen({ n: q ? q.t : "", d: dd, s: P.s, u: q && /\d/.test(WZ.pq) ? q.m : 60 }); return true; }
    if (z === "phx" || (z === "phbk" && ev.target === el)) { WZ.ph = null; wzDraw(); return true; } if (z === "phbk") return true;
    if (z === "phd") { habSync(); const j = +el.dataset.j; WZ.ph.d[j] = !WZ.ph.d[j]; wzDraw(); return true; }
    if (z === "phok") { habSave(); return true; }
    if (z === "phskip" || z === "phres") { habX(WZ.ph.id + "|" + WZ.ph.od, z === "phskip" ? 0 : undefined); WZ.ph = null; wzDraw(); return true; }
    if (z === "phdel") { const i = WZ.ph.id; habSet(habL().filter(h => h.id !== i), PR.phx || {}); WZ.ph = null; toast("Удалил из плана. Вернуть: Ctrl+Z или «Отменить» в меню"); wzDraw(); return true; }
    if (z === "pt" && el.dataset.h) { if (Date.now() - (WZ.pdx || 0) > 300) habEd(el.dataset.h, el.dataset.od); return true; }
    if (z === "pt") { if (Date.now() - (WZ.pdx || 0) > 300) { WZ.pe = { id, d: el.dataset.d, s: +el.dataset.s, du: +el.dataset.du }; wzDraw(); } return true; }
    if (z === "ppx" || (z === "ppbk" && ev.target === el)) { WZ.pp = null; WZ.pq = ""; wzDraw(); return true; } if (z === "ppbk") return true;
    if (z === "pex" || (z === "pebk" && ev.target === el)) { WZ.pe = null; wzDraw(); return true; } if (z === "pebk") return true;
    if (z === "ped") { pESync(); WZ.pe.d = el.dataset.d; wzDraw(); return true; }
    if (z === "peok") { pESync(); const E = WZ.pe; if (pPlace(E.id, E.d, E.s, E.du)) { WZ.pe = null; if (narrow()) WZ.di = pDays().indexOf(E.d); wzDraw(); } return true; }
    if (z === "peoff") { pUnplace(WZ.pe.id); WZ.pe = null; wzDraw(); return true; }
    if (z === "pedn") { const i = WZ.pe.id; WZ.pe = null; X.toggleDone(i); WZ.pch = true; WZ.lay = null; wzDraw(); return true; }
    return false;
  }
  function pChange(z, el) {
    if (z === "pest") { const v = wzPd(el.value); if (v > 0) pSet(el.dataset.id, { est_minutes: Math.max(5, v) }); wzDraw(); return true; }
    if (z === "ppl") { WZ.pl = el.value; wzDraw(); return true; }
    if (z === "pw") { const s = String(el.value).trim(), v = /^24(:?00)?$/.test(s) ? 1440 : wzPt(s), D = pDefW(), k = el.dataset.k, w = D[k].slice(); if (v == null) { toast("Время вида 18:30"); wzDraw(); return true; } w[+el.dataset.j] = v; if (w[1] - w[0] < 15) { toast("Конец должен быть позже начала"); wzDraw(); return true; } PR.pwin = Object.assign({}, D, { [k]: w }); if (X.savePrefs) X.savePrefs(); WZ.pch = true; wzDraw(); return true; }
    return false;
  }
  const pMag = (g, d, s) => { const E = []; pWin(d).forEach(w => E.push(w[0], w[1])); pWork(d).forEach(w => E.push(w[0], w[1])); pBlocks(d, g.id).concat(pHab(d, g.h ? g.h + "|" + g.od : null)).forEach(x => E.push(x.s, x.e)); pSlots(d).forEach(x => E.push(x.s, x.s + x.d)); const th = Math.max(3, Math.round(8 / WZ.z)); for (const e of E) { if (Math.abs(e - s) <= th) return e; if (Math.abs(e - (s + g.du)) <= th) return e - g.du; } return s; };
  const pCol = ev => { let col = null; document.querySelectorAll("#wz-ov .wz-gc").forEach(c => { const r = c.getBoundingClientRect(); if (ev.clientX >= r.left && ev.clientX < r.right) col = c; }); return col; };
  document.addEventListener("pointerdown", ev => { const e = WZ.open && !ev.button && ev.target.closest && ev.target.closest("#wz-ov .wz-pt"); if (!e || e.classList.contains("lk") || ev.target.closest("em")) return; const h = ev.target.closest(".wz-prh"); WZ.pd = { h: e.dataset.h || null, od: e.dataset.od, id: e.dataset.id, d: e.dataset.d, st: +e.dataset.s, du: +e.dataset.du, el: e, x: ev.clientX, y: ev.clientY, md: h ? (h.dataset.tp ? "t" : "b") : "m" }; });
  document.addEventListener("pointermove", ev => { const g = WZ.pd; if (!g) return; if (!g.mv && Math.abs(ev.clientY - g.y) < 5 && Math.abs(ev.clientX - g.x) < 8) return; if (!g.mv) { g.mv = true; g.el.classList.add(g.md === "m" ? "dg" : "rz"); }
    const dm = Math.round((ev.clientY - g.y) / WZ.z / 5) * 5; g.nd = g.d; g.ns = g.st; g.nu = g.du;
    if (g.md === "b") g.nu = clamp(g.du + dm, 5, 1440 - g.st); else if (g.md === "t") { g.ns = clamp(g.st + dm, 0, g.st + g.du - 5); g.nu = g.st + g.du - g.ns; }
    else { const c = pCol(ev); if (c) g.nd = c.dataset.d; g.ns = pMag(g, g.nd, clamp(g.st + dm, 0, 1440 - g.du)); document.querySelectorAll("#wz-ov .wz-gc.dt").forEach(q => q.classList.remove("dt")); if (c && g.nd !== g.d) c.classList.add("dt"); }
    g.el.style.transform = "translate(" + (g.nd !== g.d ? ev.clientX - g.x : 0) + "px," + (g.ns - g.st) * WZ.z + "px)"; if (g.md !== "m") g.el.style.height = Math.max(14, g.nu * WZ.z - 2) + "px"; const b = pBad(g.nd, g.ns, g.nu); wzTT(ev, b ? b.split(".")[0] : (g.nd !== g.d ? pDL(g.nd) + ", " : "") + hh(g.ns) + "–" + hh(g.ns + g.nu)); });
  document.addEventListener("pointerup", () => { const g = WZ.pd; if (!g) return; WZ.pd = null; if (!g.mv) return; WZ.pdx = Date.now(); wzTT(null, ""); document.querySelectorAll("#wz-ov .wz-gc.dt").forEach(q => q.classList.remove("dt")); if (g.nd !== g.d || g.ns !== g.st || g.nu !== g.du) wzTx(() => g.h ? habMove(g) : pPlace(g.id, g.nd, g.ns, g.nu)); wzDraw(); });
  document.addEventListener("input", ev => { if (WZ.open && ev.target.id === "wz-ppq") { WZ.pq = ev.target.value; const e = document.getElementById("wz-prest"); if (e) e.innerHTML = pRestHTML(); } });
  document.addEventListener("keydown", ev => { if (!WZ.open) return;
    if (ev.key === "Escape" && (WZ.pp || WZ.pe || WZ.ph)) { ev.preventDefault(); ev.stopImmediatePropagation(); WZ.pp = WZ.pe = WZ.ph = null; WZ.pq = ""; wzDraw(); }
    else if (ev.key === "Enter" && ev.target.id === "wz-ppq") { ev.preventDefault(); ev.stopImmediatePropagation(); const b = document.querySelector("#wz-prest .wz-li"); if (b && (WZ.pq || "").trim()) b.click(); }
    else if (ev.key === "Enter" && /^wz-ph[nsm]$/.test(ev.target.id)) { ev.preventDefault(); ev.stopImmediatePropagation(); wzTx(habSave); }
    else if (ev.key === "Enter" && (ev.target.id === "wz-pes" || ev.target.id === "wz-pem")) { ev.preventDefault(); ev.stopImmediatePropagation(); const b = document.querySelector("#wz-ov [data-z=peok]"); if (b) b.click(); } }, true);
  const wzLeftT = () => { const l = wzLeft(); return l.map(i => WZD[i]).join(", "); };
  const wzPartNote = () => wzPart() && wzLeft().length ? '<div class="wz-n wz-pn">' + (revGet(W.mon).revs.length ? "План составлен посреди недели" : "Неделя уже идёт") + ": часы и норма посчитаны только на " + wzLeftT() + ". Чтобы спланировать следующую, закрой мастер и перелистни неделю стрелкой.</div>" : "";
  function wzFitWarn() { try { const L = wzLayout(), by = {}; let tot = 0; (L.over || []).forEach(o => { by[o.t] = (by[o.t] || 0) + o.m; tot += o.m; }); const ks = Object.keys(by); if (!ks.length) return ""; return '<p class="wz-hn am">Не помещается ' + wzFh(tot) + ": " + ks.map(k => esc(k) + " " + wzFh(by[k])).join(", ") + ". Убери часы или освободи время.</p>"; } catch (e) { return ""; } }
  function wzAddSel(grp) { const have = WZ.cats.map(c => c.k), cd = catDict(); let o = ""; Object.keys(cd).filter(g => g !== "Обед" && g !== "Отсутствие" && (grp === "m") === (g === "Обязательные")).forEach(g => { const l = cd[g].filter(c => have.indexOf(c) < 0); if (l.length) o += '<optgroup label="' + esc(g) + '">' + l.map(c => "<option>" + esc(c) + "</option>").join("") + "</optgroup>"; }); return o ? '<label class="wz-lk">+ Категория<select class="wz-ac" aria-label="Добавить категорию"><option value="">Какую добавить?</option>' + o + "</select></label>" : ""; }

  /* --- быстрый ввод события: «совещание с НИИ вт 10:30 1ч» --- */
  function wzQaParse(txt) {
    let t = " " + String(txt || "").replace(/\s+/g, " ").trim() + " ", dur = null, st = null, di = null, m;
    if ((m = t.match(/\s(\d+(?:[.,]\d+)?)\s*(?:ч|час(?:а|ов)?|h)(?![а-яёa-z])/i))) { dur = Math.round(parseFloat(m[1].replace(",", ".")) * 60); t = t.replace(m[0], " "); }
    else if ((m = t.match(/\s(\d+)\s*(?:мин(?:ут[ыа]?)?|м)(?![а-яёa-z])/i))) { dur = +m[1]; t = t.replace(m[0], " "); }
    if ((m = t.match(/\s(?:в\s+)?(\d{1,2})[:.](\d{2})(?!\d)/i))) { st = +m[1] * 60 + +m[2]; t = t.replace(m[0], " "); }
    else if ((m = t.match(/\sв\s+(\d{1,2})(?![\d:.])/i))) { st = +m[1] * 60; t = t.replace(m[0], " "); }
    if ((m = t.match(/\s(?:во?\s+)?(пн|вт|ср|чт|пт|пон[а-яё]*|вто[а-яё]*|сре[а-яё]*|чет[а-яё]*|пят[а-яё]*|сегодня|завтра)(?=\s)/i))) {
      const w = m[1].toLowerCase(); if (w === "сегодня" || w === "завтра") { const td = todayISO(), dd = w === "сегодня" ? td : addDays(td, 1); di = days().indexOf(dd); if (di < 0) di = -1; }
      else di = /^(пн|пон)/.test(w) ? 0 : /^(вт|вто)/.test(w) ? 1 : /^ср/.test(w) ? 2 : /^(чт|чет)/.test(w) ? 3 : 4;
      t = t.replace(m[0], " ");
    }
    const n = t.replace(/\s+/g, " ").replace(/^\s*(?:в|на)\s+|\s+(?:в|на)\s*$/gi, " ").trim();
    return { n, di, st, dur };
  }
  function wzFreeSpot(d, dur, from, mine) {
    const L = WZ.lay || wzLayout(), D = L.days[d]; if (!D) return null;
    const iv = D.busy.filter(b => b[2] !== "свободно" && !(mine && b[0] === mine.st && b[1] === mine.st + mine.dur && b[2] === mine.n)).map(b => [b[0], b[1]]);
    let t = Math.ceil(Math.max(from, WS()) / 5) * 5;
    for (let g = 0; g < 80; g++) { const hit = iv.find(b => b[0] < t + dur && b[1] > t); if (!hit) return t + dur <= 1440 ? t : null; t = Math.ceil(hit[1] / 5) * 5; }
    return null;
  }
  function wzQaRes(txt) {
    const q = wzQaParse(txt), ds = days(), fr = wzFrom(); if (!q.n) return { err: "Напиши название" };
    let di = q.di; if (di === -1) return { err: "Это не рабочий день недели" };
    if (di == null) { di = ds.indexOf(todayISO()); if (di < 0 || ds[di] < fr) di = ds.findIndex(d => d >= fr); if (di < 0) return { err: "Нет доступных дней" }; }
    if (ds[di] < fr) return { err: WZD[di] + " уже прошёл — план прошедших дней не меняем" };
    const dur = q.dur || 60; let st = q.st, auto = false;
    if (st == null) { st = wzFreeSpot(ds[di], dur, WS(), null); auto = true; if (st == null) return { err: "В " + WZD[di] + " нет свободного окна на " + fdur(dur) }; }
    if (st < 0 || st >= 1440) return { err: "Не понял время" };
    return { n: q.n, di, st, dur, auto, cat: wzRCat({ n: q.n }) };
  }
  function wzQpHTML(txt) {
    if (!String(txt || "").trim()) return '<span class="wz-n" style="margin:0">Например: «планёрка пн 10:00 1ч» или «вт 14:30 консультации 90м». Без времени — первое свободное окно.</span>';
    const r = wzQaRes(txt); if (r.err) return '<b class="bad">' + esc(r.err) + "</b>";
    return "<b>" + esc(r.n) + "</b><b>" + WZD[r.di] + "</b><b>" + hh(r.st) + "–" + hh(Math.min(1439, r.st + r.dur)) + (r.auto ? " (свободное окно)" : "") + "</b><b>" + (r.cat ? "категория: " + esc(r.cat) : "без категории") + "</b>";
  }
  /* кликабельные подсказки под строкой ввода: день / свободное время / длительность — вставляются в текст и разбираются как обычно */
  function wzQsHTML(txt) {
    const q = wzQaParse(txt); if (!q.n) return ""; const ds = days(), fr = wzFrom();
    let di = q.di; if (di === -1) return ""; if (di == null) { di = ds.indexOf(todayISO()); if (di < 0 || ds[di] < fr) di = ds.findIndex(d => d >= fr); } if (di < 0 || ds[di] < fr) return "";
    const chip = (t, label) => '<button type="button" class="wz-sg" data-z="qsg" data-t="' + esc(t) + '">' + esc(label || t) + "</button>", dur = q.dur || 60; let h = "";
    if (q.di == null) h += "<span>день:</span>" + ds.map((d, j) => d >= fr ? chip(["пн", "вт", "ср", "чт", "пт"][j], WZD[j]) : "").join("");
    if (q.st == null) { const sp = []; let t = WS(); for (let k = 0; k < 5; k++) { const f = wzFreeSpot(ds[di], dur, t, null); if (f == null) break; sp.push(f); t = f + Math.max(dur, 30); } if (sp.length) h += "<span>свободно " + WZD[di] + ":</span>" + sp.map(f => chip(hh(f), hh(f) + "–" + hh(Math.min(1439, f + dur)))).join(""); }
    if (q.dur == null) h += "<span>длительность:</span>" + [["30м", "30 мин"], ["1ч", "1 ч"], ["1,5ч", "1,5 ч"], ["2ч", "2 ч"]].map(x => chip(x[0], x[1])).join("");
    return h;
  }
  /* встречи из календаря Битрикс24 → события мастера (занятые окна); повторная загрузка обновляет прежние (перенос/удаление встречи), категории и ручные правки по id сохраняются */
  /* встречи Битрикс24 прямо на сетке «Плана недели»: подтягиваются сами для любой недели, только показ (не задачи); если встреча уже стоит плиткой — не дублируем */
  let B24V = {};
  function b24View(mon) {
    const c = B24V[mon]; if (c && Date.now() - c.t < 120000) return c; if (c && c.busy) return c;
    if (!S.user || !sb()) return c || null; const n = B24V[mon] = { t: c ? c.t : 0, busy: true, j: c ? c.j : null };
    b24Get(addDays(mon, 0), addDays(mon, 4)).then(j => { B24V[mon] = { t: Date.now(), busy: false, j: j && j.ok ? j : null }; if ((viewOn() && W.mon === mon && !W.an) || X.view() === "today") render(); }).catch(() => { B24V[mon] = { t: Date.now(), busy: false, j: null }; });
    return n;
  }
  function b24GhostHTML(d, pl, lo) {
    const c = b24View(W.mon); if (!c || !c.j) return ""; let o = "";
    (c.j.events || []).forEach(e => {
      if (e.allDay || String(e.at).slice(0, 10) !== d) return; if (b24Dis()[e.id + "|" + d]) return; const sp = b24Span(e); if (!sp || sp.a + sp.d <= lo * 60 || sp.a >= W.hi * 60) return;
      if (pl.some(x => x.s < sp.a + sp.d && x.e > sp.a && (x.t.title || "").trim().toLowerCase() === String(e.name || "").trim().toLowerCase())) return;
      const col = catCol(b24Cat(e.name)) || "#7b8794", top = (sp.a - lo * 60) * PM, ht = Math.max(16, sp.d * PM - 2);
      o += '<div class="wp-bx' + (ht <= 35 ? " sm" : "") + '" style="top:' + top + "px;height:" + ht + "px;--c:" + col + '" title="' + esc("Встреча из календаря Битрикс24: " + e.name + " " + hh(sp.a) + "–" + hh(sp.a + sp.d) + ". Нажми ✕, чтобы скрыть") + '"><button type="button" class="bxx" data-a="wpbxhide" data-k="' + esc(e.id + "|" + d) + '" aria-label="Скрыть">✕</button><b>📅 ' + esc(e.name || "Встреча") + '</b><span>' + hh(sp.a) + "–" + hh(sp.a + sp.d) + "</span>" + (e.loc && RM.ok && rmId(e.loc) ? '<span class="wp-rm">🚪 ' + esc(rmShort(rmId(e.loc)).replace(/^\d\s*этаж\s*/i, "")) + "</span>" : "") + "</div>";
    });
    return o;
  }
  async function b24Get(from, to) {
    try { const c = sb(), ss = (await c.auth.getSession()).data.session; const r = await fetch(c.supabaseUrl + "/functions/v1/b24-cal", { method: "POST", signal: AbortSignal.timeout(30000), headers: { "Content-Type": "application/json", Authorization: "Bearer " + ss.access_token, apikey: c.supabaseKey }, body: JSON.stringify({ a: "events", from, to }) }); return await r.json(); } catch (e) { return { ok: false, error: String(e.message || e) }; }
  }
  /* выгрузка занятости в календарь Битрикс24: смежные плашки недели (без встреч из Битрикса) → блоки «Занят (план)» */
  function busyBlocks() {
    const R = revGet(W.mon), rv = R.revs[R.revs.length - 1], bx = {}; if (rv) rv.slots.forEach(x => { if (x.b24 && x.id) bx[x.id] = 1; });
    const td = todayISO(), out = [];
    days().forEach(d => { if (d < td) return; const L = planOf(d).filter(x => !bx[x.t.id] && !/совещ|отсутств/i.test(x.t.category || "")).map(x => [x.s, x.e]); const M = [];
      L.forEach(x => { const l = M[M.length - 1]; if (l && x[0] <= l[1] + 5) l[1] = Math.max(l[1], x[1]); else M.push(x.slice()); });
      M.forEach(m => out.push({ d, s: hh(m[0]).padStart(5, "0"), e: hh(m[1]).padStart(5, "0") })); });
    return out;
  }
  async function b24Export(clear) {
    const bl = clear ? [] : busyBlocks(); if (!clear && !bl.length) { toast("На этой неделе нет плашек, которые можно выгрузить (сегодня и позже)"); return; }
    const txt = clear ? "Убрать из календаря Битрикс24 все блоки «Занят (план)» этой недели?" : "Выгрузить в календарь Битрикс24 (" + bl.length + " закрытых блока «Занят (план)»):\n\n" + bl.map(b => WZD[days().indexOf(b.d)] + " " + b.s + "–" + b.e).join("\n") + "\n\nПрежние выгруженные блоки этой недели заменятся. Встречи из Битрикса и пустые окна не трогаются.";
    if (!confirm(txt)) return;
    try { const c = sb(), ss = (await c.auth.getSession()).data.session, ds = days(); toast("Битрикс24: отправляю…");
      const r = await fetch(c.supabaseUrl + "/functions/v1/b24-cal", { method: "POST", signal: AbortSignal.timeout(90000), headers: { "Content-Type": "application/json", Authorization: "Bearer " + ss.access_token, apikey: c.supabaseKey }, body: JSON.stringify({ a: "wsync", from: ds[0], to: ds[4], blocks: bl, tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) }), j = await r.json();
      B24V = {}; toast(j.ok ? "Битрикс24: добавлено " + j.added + ", убрано старых " + j.deleted + (j.skipped > 0 ? ". Не принято блоков: " + j.skipped : "") : "Битрикс24: не получилось" + (j.step ? " (" + j.step + ")" : "") + " — " + (j.error || "ошибка") + (j.added ? ". Успело добавиться: " + j.added : ""), { ms: 9000 });
    } catch (e) { toast("Битрикс24: " + (e && e.message || e)); }
  }
  /* отправка нового времени встреч (организатор — ты) в Битрикс24; вызывается при утверждении плана */

  /* переговорки 2–3 этажа: занятость из календаря-«мест проведения» Битрикс24 (только чтение), смена комнаты уходит при «Утвердить» */
  const RM = { wk: "", rooms: [], busy: {}, ok: false, busyLoad: false };
  const rmId = loc => (/^calendar_(\d+)/.exec(String(loc || "")) || [])[1] || "";
  const rmName = id => { const r = RM.rooms.find(x => x.id === id); return r ? r.name : ""; };
  const rmShort = id => rmName(id).replace(/\s*\(.*$/, "");
  async function rmLoad(force) {
    if (RM.wk === W.mon && (RM.ok || RM.busyLoad) && !force) return; RM.wk = W.mon; RM.busyLoad = true; const ds = days();
    try { const c = sb(), ss = (await c.auth.getSession()).data.session; const r = await fetch(c.supabaseUrl + "/functions/v1/b24-cal", { method: "POST", signal: AbortSignal.timeout(40000), headers: { "Content-Type": "application/json", Authorization: "Bearer " + ss.access_token, apikey: c.supabaseKey }, body: JSON.stringify({ a: "occ", from: ds[0], to: ds[4] }) }), j = await r.json();
      if (j && j.ok) { RM.rooms = j.rooms || []; RM.busy = j.busy || {}; RM.ok = true; } else RM.ok = false;
    } catch (e) { RM.ok = false; }
    RM.busyLoad = false; if (WZ.open) { WZ.lay = null; wzDraw(); }
  }
  const rmOrig = r => r.b24o || { st: r.st, dur: r.dur, day: wzDayOf(r) };
  const rmChanged = r => r.b24 && ((r.loc || "") !== (r.loc0 || "") || (r.b24o && (r.st !== r.b24o.st || r.dur !== r.b24o.dur || (r.b24o.day && wzDayOf(r) !== r.b24o.day))));
  /* кто занимает комнату в это время (свою бронь этой встречи не считаем) */
  function rmBusy(room, day, st, dur, r) {
    const o = r ? rmOrig(r) : null, out = [];
    ((RM.busy || {})[room] || []).forEach(ev => {
      if (!ev || ev.err || String(ev.at).slice(0, 10) !== day) return;
      const a = b24Mm(ev.at); if (a == null) return; let b = b24Mm(ev.end); if (b == null || b <= a || String(ev.end).slice(0, 10) !== day) b = String(ev.end).slice(0, 10) !== day ? 1440 : a + 60;
      if (!(st < b && a < st + dur)) return;
      if (r && o && room === r.loc0 && day === o.day && a === o.st && b === o.st + o.dur) return;
      out.push({ a, b, who: ev.who });
    });
    return out;
  }
  function rmConf(r) {
    if (!RM.ok || !r || !r.b24 || !r.loc || !RM.rooms.some(x => x.id === r.loc) || !rmChanged(r)) return [];
    return rmBusy(r.loc, wzDayOf(r), r.st, r.dur, r);
  }
  const rmAll = () => WZ.rules.map((r, i) => ({ r, i, c: rmConf(r) })).filter(x => x.c.length);
  const rmTag = s => { const r = s.fx && s.ri != null && WZ.rules[s.ri]; if (!r || !r.loc || !RM.ok) return ""; const n = rmShort(r.loc); return n ? ' <span class="rmt" title="Переговорка: ' + esc(rmName(r.loc)) + '">🚪' + esc(n.replace(/^\d\s*этаж\s*/i, "")) + "</span>" : ""; };
  /* комната встречи для плитки/виджета: ищем встречу календаря с тем же названием и началом */
  function roomFor(t) {
    try {
      if (!t || !t.plan_start) return ""; const d = dayOf(t.plan_start), mon = addDays(d, -((parseISO(d).getDay() + 6) % 7)), c = b24View(mon);
      if (!RM.ok && !RM.busyLoad && !RM.tried) { RM.tried = 1; rmLoad().then(() => { if ((viewOn() && !W.an) || X.view() === "today") render(); }); }
      if (!c || !c.j || !RM.ok) return ""; const s0 = minOf(t.plan_start), nm = wnrm(t.title || "");
      const cs = (c.j.events || []).filter(x => !x.allDay && String(x.at).slice(0, 10) === d && b24Mm(x.at) === s0 && x.loc);
      const e = cs.find(x => wnrm(x.name || "") === nm) || cs.find(x => { const q = wnrm(x.name || ""); return q && nm && (q.includes(nm) || nm.includes(q)); }) || (cs.length === 1 && /совещ|встреч|отсутств/i.test((t.category || "") + " " + (t.title || "")) ? cs[0] : null);
      return e && e.loc ? rmShort(rmId(e.loc)).replace(/^\d\s*этаж\s*/i, "") : "";
    } catch (e) { return ""; }
  }
  const rmCls = s => { const r = s.fx && s.ri != null && WZ.rules[s.ri]; return r && rmConf(r).length ? " rcf" : ""; };
  function rmNearest(r, room) {
    const d = wzDayOf(r), out = []; for (let t = WS(); t + r.dur <= 21 * 60; t += 15) if (!rmBusy(room, d, t, r.dur, r).length) out.push(t);
    return out.sort((x, y) => Math.abs(x - r.st) - Math.abs(y - r.st)).slice(0, 4).sort((x, y) => x - y);
  }
  function wzRmHTML() {
    const E = WZ.rm; if (!E) return ""; const r = WZ.rules[E.ri]; if (!r) return ""; const d = wzDayOf(r), cur = r.loc, cc = rmConf(r);
    if (!RM.ok) return '<div class="wz-pp"><div><b>🚪 Переговорка</b><div class="wz-n" style="margin:10px 0">' + (RM.busyLoad ? "Смотрю занятость комнат…" : "Не получилось узнать занятость комнат (нужен вебхук Битрикс24 с правом «Календарь»).") + '</div><div class="wz-bt"><button type="button" class="wz-b" data-z="rmx">Закрыть</button></div></div></div>';
    let h = '<div class="wz-pp"><div style="width:min(520px,94%)"><b>🚪 Переговорка · ' + esc(r.n) + "</b><div class=\"wz-n\" style=\"margin:6px 0 8px\">" + WZD[days().indexOf(d)] + " " + hh(r.st) + "–" + hh(r.st + r.dur) + (cur ? ". Сейчас: " + esc(rmShort(cur) || "комната " + cur) : ". Комната не указана") + "</div>";
    if (cc.length) h += '<div class="wz-warn">⛔ ' + esc(rmShort(cur)) + " занята в это время: " + cc.map(x => hh(x.a) + "–" + hh(x.b) + " " + esc(x.who)).join("; ") + ". Выбери другую комнату или другое время — пока не решишь, план не утвердить.</div>";
    h += '<div class="wz-bt" style="max-height:46vh;overflow:auto">';
    RM.rooms.forEach(x => { const b = rmBusy(x.id, d, r.st, r.dur, r), me = x.id === cur; h += '<button type="button" class="wz-b' + (me && !b.length ? " p" : "") + '" data-z="rmp" data-id="' + esc(x.id) + '"' + (b.length ? ' disabled style="opacity:.6"' : "") + ">" + (b.length ? "⛔ " : "✓ ") + esc(x.name) + (me ? " — сейчас" : "") + (b.length ? " · занята: " + b.map(q => hh(q.a) + "–" + hh(q.b) + " " + esc(q.who)).join(", ") : " · свободна") + "</button>"; });
    h += "</div>";
    if (cur && rmBusy(cur, d, r.st, r.dur, r).length) { const nr = rmNearest(r, cur); h += '<div class="wz-n" style="margin:10px 0 4px">Ближайшее время, когда ' + esc(rmShort(cur)) + " свободна:</div>" + (nr.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + nr.map(t => '<button type="button" class="wz-b" data-z="rmt" data-v="' + t + '">' + hh(t) + "–" + hh(t + r.dur) + "</button>").join("") + "</div>" : '<div class="wz-n">в этот день свободных окон нет</div>'); }
    return h + '<div class="wz-bt" style="margin-top:12px"><button type="button" class="wz-b" data-z="rmx">Закрыть</button></div></div></div>';
  }
  async function b24Push(items) {
    if (!items.length) return;
    try { const c = sb(), ss = (await c.auth.getSession()).data.session;
      const r = await fetch(c.supabaseUrl + "/functions/v1/b24-cal", { method: "POST", signal: AbortSignal.timeout(60000), headers: { "Content-Type": "application/json", Authorization: "Bearer " + ss.access_token, apikey: c.supabaseKey }, body: JSON.stringify({ a: "wupd", items: items.map(x => ({ id: x.id, from: x.from, to: x.to, loc: x.loc })), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }) }), j = await r.json();
      B24V = {};
      if (!j.ok) { toast("📅 Битрикс24: время встреч не записалось — " + (j.error === "no_hook" ? "вебхук не задан (Настройки → Интеграции)" : (j.error || "ошибка")) + ". В плане оно изменено", { ms: 12000 }); return; }
      const ok = (j.res || []).filter(x => x.ok).length, bad = (j.res || []).filter(x => !x.ok);
      toast("📅 Битрикс24: перенесено встреч " + ok + (bad.length ? ". Не записал: " + bad.map(x => { const it = items.find(i => i.id === x.id); return "«" + (it ? it.n : x.id) + "» — " + x.why; }).join("; ") : ""), { ms: bad.length ? 14000 : 6000 });
    } catch (e) { toast("📅 Битрикс24: " + (e && e.message || e) + ". В плане время изменено", { ms: 10000 }); }
  }
  const b24Moved = from => WZ.rules.filter(r => r.b24 && r.b24o && ((r.loc || "") !== (r.loc0 || "") || r.st !== r.b24o.st || r.dur !== r.b24o.dur || (r.b24o.day && wzDayOf(r) !== r.b24o.day)) && r.org !== false && !r.rec).map(r => { const day = wzDayOf(r) || r.b24.slice(-10); return day >= from ? { id: r.b24.split("|")[0], from: day + " " + hh(r.st), to: day + " " + hh(r.st + r.dur), n: r.n, r, loc: (r.loc || "") !== (r.loc0 || "") ? "calendar_" + r.loc : undefined } : null; }).filter(Boolean);
  const b24Mm = x => { const m = /(\d{2}):(\d{2})$/.exec(x || ""); return m ? +m[1] * 60 + +m[2] : null; };
  const b24Span = e => { const a = b24Mm(e.at); if (a == null) return null; let b = b24Mm(e.end); if (b == null || b <= a || String(e.end).slice(0, 10) !== String(e.at).slice(0, 10)) b = a + 60; return { a, d: Math.max(5, Math.min(600, b - a)) }; };
  /* встречи календаря, убранные вручную, не возвращаем при следующем подтягивании */
  const B24X = "mytasks_wpwz_b24x";
  const b24Dis = () => { try { return JSON.parse(localStorage.getItem(B24X) || "{}") || {}; } catch (e) { return {}; } };
  function wzRmRule(i) { const r = WZ.rules[i]; if (r && r.b24) { const m = b24Dis(), id = String(r.b24).split("|")[0]; m[r.b24] = 1; m[id + "|" + String(r.b24).slice(-10)] = 1; const k = Object.keys(m); if (k.length > 300) k.slice(0, k.length - 300).forEach(x => delete m[x]); try { localStorage.setItem(B24X, JSON.stringify(m)); } catch (e) {} } WZ.rules.splice(i, 1); }
  /* то же совещание уже стоит своим событием/правилом (пересекается по времени, категория или название «совещ…») — календарную копию не ставим */
  const wzMeetDup = (rules, di, sp) => rules.some(r => !r.b24 && r.kind === "slot" && r.days && r.days[di] && r.st != null && r.st < sp.a + sp.d && sp.a < r.st + (r.dur || 30) && (/совещ/i.test(r.n || "") || /совещ/i.test(wzRCat(r) || "")));
  const b24Sig = rs => rs.filter(r => r.b24).map(r => [r.b24, r.st, r.dur, r.n, r.cat].join("|")).sort().join(";");
  const b24Cat = n => /отсутств/i.test(n || "") ? "Отсутствие" : "Совещание";   // событие календаря со словом «отсутствие» — не совещание
  async function wzB24(silent) {
    const ds = days(), fr = wzFrom(); if (!silent) toast("📅 Спрашиваю календарь…");
    const j = await b24Get(ds[0], ds[4]); if (silent && !WZ.open) return;
    if (!j || !j.ok) { if (!silent) toast(j && j.error === "no_hook" ? "📅 Вебхук не задан: Настройки → Календарь" : "📅 Не вышло: " + ((j && j.error) || "нет ответа")); return; }
    WZ.allday = (j.events || []).filter(e => e.allDay && ds.indexOf(String(e.at).slice(0, 10)) >= 0 && String(e.at).slice(0, 10) >= fr).map(e => ({ day: String(e.at).slice(0, 10), n: e.name }));
    const old = {}; WZ.rules.forEach(r => { if (r.b24) old[r.b24] = r; });
    const before = b24Sig(WZ.rules), keep = WZ.rules.filter(r => !(r.b24 && ds.indexOf(r.b24.slice(-10)) >= 0 && r.b24.slice(-10) >= fr)); let n = 0, skip = 0, dup = 0; const dis = b24Dis();
    (j.events || []).forEach(e => {
      const di = ds.indexOf(String(e.at).slice(0, 10)); if (di < 0 || ds[di] < fr || e.allDay) { if (di >= 0 && e.allDay) skip++; return; }
      const sp = b24Span(e); if (!sp) return; if (dis[e.id + "|" + ds[di]]) return; if (wzMeetDup(keep, di, sp)) { dup++; return; }
      const dd = [false, false, false, false, false]; dd[di] = true; const o = old[e.id + "|" + ds[di]] || old[e.id];
      const od = o && o.b24o && o.b24o.day || ds[di], mvd = o && o.b24o && o.b24o.st === sp.a && o.b24o.dur === sp.d && od === ds[di] && (o.st !== sp.a || o.dur !== sp.d || wzDayOf(o) !== ds[di]);   // время в календаре то же, а ты его сдвинул — сохраняем твоё
      keep.push({ kind: "slot", ev: true, n: e.name, st: mvd ? o.st : sp.a, dur: mvd ? o.dur : sp.d, days: mvd ? o.days.slice() : dd, b24: e.id + "|" + ds[di], cat: (o && o.cat) || b24Cat(e.name), org: e.org, rec: e.rec || undefined, loc0: rmId(e.loc), loc: (o && o.loc0 === rmId(e.loc) && o.loc) || rmId(e.loc), b24o: (mvd || (o && o.b24o && o.loc !== o.loc0 && o.b24o.st === sp.a && o.b24o.dur === sp.d)) ? (o && o.b24o && mvd ? { st: sp.a, dur: sp.d, day: ds[di] } : { st: sp.a, dur: sp.d, day: ds[di] }) : undefined }); n++;
    });
    const adSig = JSON.stringify(WZ.allday); if (silent && b24Sig(keep) === before && adSig === WZ.adSig) return; WZ.adSig = adSig;
    WZ.rules = keep; if (!silent && !WZ.am) WZ.am = "e"; WZ.lay = null; WZ.nw = null; wzDraw();
    toast("📅 Встреч на неделе: " + n + (skip ? " (+" + skip + " на весь день — не ставил)" : "") + (dup ? " (" + dup + " уже есть у тебя своим событием — не дублировал)" : "") + (silent ? " — обновил из календаря" : "") + (n ? ". Пересечения с планом отмечены красным" : ""), { ms: 6000 });
  }
  /* автоподхват встреч для утверждённых недель: свободное окно — просто занимаем (задача «Совещание» + слот ревизии), пересечение с делом плана — предупреждение, править в мастере */
  let B24RUN = false;
  function b24Note(head, text, day) {   // отмена/перенос встречи: тост + системное уведомление + крупное окно (ПК)
    try { wgNotify("🗓 " + head, text.replace(/\n/g, " · "), "wg-b24x", {}); } catch (e) {}
    let big = false; try { big = !!window.__bigNote && window.__bigNote(head, text, () => { try { if (day) { W.mon = wkMon(day); } X.goView ? X.goView("wkplan") : 0; render(); } catch (e) {} }); } catch (e) {}
    if (!big) toast("🗓 " + head + ": " + text.replace(/\n/g, " "), { ms: 20000 });
  }
  async function b24Auto() {
    if (B24RUN || !S.user || !sb() || document.visibilityState !== "visible") return; B24RUN = true;
    try {
      const t = todayISO(), m0 = wkMon(t), ms = [m0, addDays(m0, 7)];
      for (const m of ms) await revPull(m);
      const act = ms.filter(m => revGet(m).revs.length); if (!act.length) return;
      const j = await b24Get(t, addDays(ms[1], 4)); if (!j || !j.ok) return;
      let any = false;
      for (const m of act) {
        const R = revGet(m), rev = R.revs[R.revs.length - 1], H = R.b24 || (R.b24 = {}), dm = [0, 1, 2, 3, 4].map(i => addDays(m, i)); let ch = 0;
        const evk = {}; (j.events || []).forEach(e => { if (!e.allDay) evk[e.id + "|" + String(e.at).slice(0, 10)] = e; });
        const tr = rev.slots.filter(x => x.b24 && x.day >= t), M = R.b24m || (R.b24m = {});
        // встреча перенесена на другой день или отменена — убираем свою плашку; сдвинута по времени — двигаем, если нет пересечения
        if (!(j.events || []).length && tr.length >= 3) { /* пустой ответ при многих плашках — не доверяем, ничего не удаляем */ } else tr.forEach(x => {
          const e = evk[x.b24];
          if (!e) { if (x.id && S.tasks[x.id] && !S.tasks[x.id].done) { U.lock = true; try { deleteTask(x.id); } finally { U.lock = false; } } rev.slots.splice(rev.slots.indexOf(x), 1); delete H[x.b24]; ch++; b24Note("Встреча отменена или перенесена", "«" + x.t + "»\nбыло " + wzDL(x.day) + " " + hh(x.s) + "–" + hh(x.s + x.m) + ". Убрал из плана — окно освободилось", x.day); return; }
          const sp = b24Span(e); if (!sp || (sp.a === x.s && sp.d === x.m)) return;
          const cf = planAll(x.day).filter(q => q.t.id !== x.id && !q.t.done && q.s < sp.a + sp.d && q.e > sp.a), lu = sp.a < LUNCH[1] && sp.a + sp.d > LUNCH[0], sig = sp.a + "-" + sp.d;
          if (cf.length || lu) { if (M[x.b24] !== sig) { M[x.b24] = sig; ch++; b24Note("Встреча сдвинута", "«" + x.t + "» теперь " + hh(sp.a) + "–" + hh(sp.a + sp.d) + " и " + (cf.length ? "пересекается с «" + (cf[0].t.title || "делом плана") + "»" : "попадает на обед") + ".\nПоправь план в мастере", x.day); } return; }
          if (x.id && S.tasks[x.id]) { U.lock = true; try { upd(x.id, { plan_start: isoAt(x.day, sp.a), est_minutes: sp.d }); } finally { U.lock = false; } }
          b24Note("Встреча перенесена", "«" + x.t + "»\nбыло " + wzDL(x.day) + " " + hh(x.s) + ", стало " + hh(sp.a) + "–" + hh(sp.a + sp.d) + ". Окно в плане освободилось", x.day); x.s = sp.a; x.m = sp.d; delete M[x.b24]; ch++;
        });
        // события «на весь день» (командировка, отпуск, выходной): план такого дня стоит пересмотреть — один раз предупреждаем
        (j.events || []).forEach(e => { const day = String(e.at).slice(0, 10); if (!e.allDay || dm.indexOf(day) < 0 || day < t) return; const k = "ad|" + e.id + "|" + day; if (H[k]) return; H[k] = 2; ch++; toast("🗓 На весь день " + wzDL(day) + ": «" + e.name + "». План этого дня стоит пересмотреть в мастере", { ms: 20000 }); });
        (j.events || []).forEach(e => {
          const day = String(e.at).slice(0, 10); if (dm.indexOf(day) < 0 || day < t || e.allDay) return;
          const key = e.id + "|" + day; if (H[key] === 1 || H[key] === 2 || rev.slots.some(x => x.b24 === key)) return;
          const sp = b24Span(e); if (!sp) return;
          const cf = planAll(day).filter(x => !x.t.done && x.s < sp.a + sp.d && x.e > sp.a), lu = sp.a < LUNCH[1] && sp.a + sp.d > LUNCH[0];
          if (cf.length || lu) { H[key] = 2; ch++; toast("🗓 Встреча «" + e.name + "» (" + wzDL(day) + " " + hh(sp.a) + "–" + hh(sp.a + sp.d) + ") " + (cf.length ? "пересекается с «" + (cf[0].t.title || "делом плана") + "»" : "попадает на обед") + ". Поправь план в мастере", { ms: 20000 }); return; }
          U.lock = true; let tk; try { tk = mkQ({ title: e.name, category: b24Cat(e.name), d: sp.d }, day, sp.a); } finally { U.lock = false; }
          rev.slots.push({ day, t: e.name, cat: b24Cat(e.name), s: sp.a, m: sp.d, k: "b24", ev: 1, id: tk && tk.id, b24: key }); H[key] = 1; ch++;
        });
        if (ch) { any = true; await revPush(m); }
      }
      if (any && viewOn()) render();
    } catch (e) {} finally { B24RUN = false; }
  }
  setTimeout(b24Auto, 6000); setInterval(b24Auto, 600000);
  function wzQaAdd() {
    const r = wzQaRes(WZ.qa || ""); if (r.err) { toast(r.err); return; }
    const dd = [false, false, false, false, false]; dd[r.di] = true;
    const nr = { kind: "slot", ev: true, n: r.n, st: r.st, dur: r.dur, days: dd }; WZ.rules.push(nr);
    if (!WZ.am) WZ.am = "e"; WZ.qa = ""; WZ.er = null; WZ.nw = { r: nr, hl: true, ok: false, fresh: true }; WZ.lay = null;
    wzDraw(); const e = document.getElementById("wz-qa"); if (e) e.focus(); const c = document.querySelector("#wz-ov .wz-it.new"); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest" });
    const ref = nr; setTimeout(() => { if (WZ.open && WZ.nw && WZ.nw.r === ref) { WZ.nw.hl = false; wzDraw(); } }, 7000);
  }
  function wzNwHTML() {
    const N = WZ.nw; if (!N || N.ok) return ""; const r = N.r, ri = WZ.rules.indexOf(r); if (ri < 0) { WZ.nw = null; return ""; }
    const j = r.days.indexOf(true), d = days()[j], L = WZ.lay || wzLayout(), D = L.days[d]; if (!D || r.st == null) return "";
    const cf = D.busy.filter(b => b[2] !== "свободно" && !(b[0] === r.st && b[1] === r.st + r.dur && b[2] === r.n) && b[0] < r.st + r.dur && b[1] > r.st);
    if (!cf.length) return N.hl ? '<div class="wz-ok">✓ «' + esc(r.n) + '» встало ' + WZD[j] + " " + hh(r.st) + "–" + hh(r.st + r.dur) + " без пересечений</div>" : "";
    const c0 = cf[0], nm = c0[3] || (c0[2] === "pin" ? "закреплённое дело" : c0[2]), t1 = wzFreeSpot(d, r.dur, c0[1], r), t2 = wzFreeSpot(d, r.dur, WS(), r);
    const fr = N.fresh; N.fresh = false; let h = '<div class="wz-warn' + (fr ? ' wz-shk' : '') + '">⛔ «' + esc(r.n) + '» пересекается с «' + esc(nm) + "» (" + WZD[j] + " " + hh(c0[0]) + "–" + hh(c0[1]) + ")" + (cf.length > 1 ? " и ещё " + (cf.length - 1) : "") + '<div class="b">';
    if (t1 != null) h += '<button type="button" class="wz-b" data-z="qmv" data-v="' + t1 + '">Сдвинуть на ' + hh(t1) + "</button>";
    if (t2 != null && t2 !== t1) h += '<button type="button" class="wz-b" data-z="qmv" data-v="' + t2 + '">В свободное окно ' + hh(t2) + "</button>";
    return h + '<button type="button" class="wz-b" data-z="qok">Оставить как есть</button></div></div>';
  }
  function wzQaHTML() { return '<div class="wz-qa"><input id="wz-qa" class="wz-in" autocomplete="off" placeholder="совещание с НИИ вт 10:30 1ч" value="' + esc(WZ.qa || "") + '"><button type="button" class="wz-b p" data-z="qadd">Добавить</button><button type="button" class="wz-b" data-z="b24ev" title="Подтянуть встречи недели из календаря Битрикс24 (вебхук — Настройки → Календарь)">Встречи из Битрикс24</button></div><div class="wz-qp" id="wz-qp">' + wzQpHTML(WZ.qa || "") + '</div><div class="wz-qs" id="wz-qs">' + wzQsHTML(WZ.qa || "") + "</div>" + wzNwHTML(); }
  function wzCard(r, i) {
    const open = WZ.er === i, nw = !!(WZ.nw && WZ.nw.hl && WZ.nw.r === r), cat = r.kind === "slot" ? wzRCat(r) : "", col = (cat && catCol(cat)) || (r.kind === "free" ? "#9fb0c3" : "#8aa59a");
    const dd = WZD.filter((n, j) => r.days[j]), dt = dd.length === 5 ? "Пн–Пт" : dd.join(" ");
    return '<div class="wz-it' + (nw ? " new" : "") + (r.kind === "free" ? " fr" : "") + '" data-z="cedit" data-i="' + i + '" role="button" tabindex="0" title="Клик — править"><i style="background:' + col + '"></i><div class="t">' + (r.st == null ? "—" : hh(r.st)) + "<small>" + (r.dur ? fdur(r.dur) : "") + '</small></div><div class="n">' + esc(r.n || "Без названия") + "<small>" + esc((r.kind === "free" ? "свободное окно" : cat || "без категории") + " · " + (r.ev ? "только " : "") + dt) + '</small></div><button type="button" class="wz-x" data-z="rx" data-i="' + i + '" title="Убрать" aria-label="Убрать">✕</button></div>' + (open ? wzRule(r, i) : "");
  }
  function wzListHTML(mode) {
    const ds = days(), all = WZ.rules.map((r, i) => [r, i]), evs = all.filter(x => x[0].ev), rls = all.filter(x => !x[0].ev); let h = "";
    if (mode !== "r") { ds.forEach((d, j) => { const a = evs.filter(x => x[0].days[j]).sort((p, q) => ((WZ.nw && WZ.nw.r === q[0]) ? 1 : 0) - ((WZ.nw && WZ.nw.r === p[0]) ? 1 : 0) || (p[0].st || 0) - (q[0].st || 0)); if (a.length) h += '<div class="wz-dh">' + WZD[j] + " " + parseISO(d).getDate() + "</div>" + a.map(x => wzCard(x[0], x[1])).join(""); });
    if (!evs.length) h += '<div class="wz-n">Событий на этой неделе пока нет.</div>'; }
    if (mode !== "e") h += '<div class="wz-dh">Каждую неделю</div>' + rls.map(x => wzCard(x[0], x[1])).join("") + '<div class="wz-n" style="margin:4px 0 8px">Слот — фиксированное время («приём отчётов 8:30, 30 мин, Пн–Пт»). Свободно — окно, которое остаётся твоим.</div>';
    return h;
  }
  function wzRule(r, i) { return '<div class="wz-rl' + (r.ev ? " ev" : "") + '">' + (r.ev ? '<span class="wz-n" style="margin:0">Событие</span>' : '') + '<select data-z="rk" data-i="' + i + '"' + (r.ev ? ' hidden' : '') + '><option value="slot"' + (r.kind === "slot" ? " selected" : "") + '>Слот</option><option value="free"' + (r.kind === "free" ? " selected" : "") + '>Свободно</option></select><input class="wz-in" data-z="rn" data-i="' + i + '" list="wz-cl" value="' + esc(r.n) + '" placeholder="Название">' + (r.kind === "slot" ? '<input class="wz-in" style="width:130px" data-z="rc" data-i="' + i + '" list="wz-cl" title="Категория работы: в итоге недели время пойдёт в неё" value="' + esc(wzRCat(r) || "") + '" placeholder="категория">' : '') + '<input class="wz-in s" data-z="rs" data-i="' + i + '" value="' + (r.st == null ? "" : hh(r.st)) + '" placeholder="8:30"><input class="wz-in s" data-z="rd" data-i="' + i + '" value="' + (r.dur ? r.dur : "") + '" placeholder="мин">' + wzDays(r.days, "rdy", i) + '<button type="button" class="wz-x" data-z="rx" data-i="' + i + '">✕</button></div>'; }
  function wzPrev() {
    const L = WZ.lay || wzLayout(), ly = WZ.ly, wd5 = days(), ds = ly === "w" ? wd5 : pDays(), nar = narrow(), fr = wzFrom(), NO = { sl: [], busy: [] }; let lo = WS(), hi = WE();
    if (nar && (WZ.di == null || !ds[WZ.di])) { WZ.di = ds.findIndex(d => ly === "w" ? d >= fr && !dayOff(d) : d >= todayISO()); if (WZ.di < 0) WZ.di = 0; }
    const show = nar ? [ds[WZ.di]] : ds; const vis = b => !b[4] || (ly === "w" && b[0] < WE() && b[1] > WS()), mm = (a, b) => { lo = Math.min(lo, a); hi = Math.max(hi, b); };
    if (ly === "p") { lo = 1440; hi = 0; } else wd5.forEach(d => { L.days[d].sl.forEach(x => mm(x.s, x.s + x.d)); L.days[d].busy.filter(vis).forEach(b => mm(b[0], b[1])); });
    if (ly !== "w") { ds.forEach(d => { if (d >= todayISO()) pWin(d).forEach(q => mm(q[0], q[1])); pBlocks(d).concat(pHab(d)).forEach(x => mm(x.s, x.e)); }); if (nar && ly === "p") { const d = ds[WZ.di], c = pCap(d); lo = 1440; hi = 0; (c.length ? c : pWin(d)).forEach(q => mm(q[0], q[1])); pBlocks(d).concat(pHab(d)).forEach(x => mm(x.s, x.e)); } if (hi <= lo) { lo = 480; hi = 1320; } }
    lo = Math.floor(lo / 60) * 60; hi = Math.min(1440, Math.ceil(hi / 60) * 60); WZ.glo = lo; WZ.gm = hi - lo; const PM = WZ.z, cap = WE() - WS() - (LUNCH[1] - LUNCH[0]);
    let h = nar ? '<div class="wz-dtw"><div class="wz-dt2">' + ds.map((d, i) => '<button type="button" class="' + (i === WZ.di ? "on" : "") + (dayOff(d) ? " of" : "") + '" data-z="gdi" data-j="' + i + '">' + WZD7[i] + (ds.length > 5 ? "<br>" : " ") + parseISO(d).getDate() + (L.clash.some(c => c.d === d) ? '<i class="bad"></i>' : "") + "</button>").join("") + "</div></div>" : "";
    h += '<div class="wz-g' + (!nar && ds.length > 5 ? " d7" : "") + '" style="--hh:' + (hi - lo) * PM + "px;--hp:" + 60 * PM + 'px"><div class="wz-gt">';
    for (let m = lo; m <= hi; m += 60) h += '<span style="top:' + (m - lo) * PM + 'px">' + (m / 60) + ":00</span>"; h += "</div>";
    show.forEach(d => { const i = ds.indexOf(d), x = L.days[d] || NO, off = dayOff(d), wk = ly !== "p" && wd5.indexOf(d) >= 0, pc1 = ly === "w" ? 0 : pCap(d).reduce((a, g) => a + g[1] - g[0], 0), po = ly === "w" ? 0 : pBlocks(d).filter(q => !q.t.done).reduce((a, q) => a + q.d, 0), ld = x.sl.reduce((s, q) => s + q.d, 0), pc = ld / cap * 100;
      h += '<div class="wz-gc' + (off ? " off" : "") + (d === todayISO() ? " tdy" : "") + '" data-d="' + d + '"><div class="wz-gh">' + (nar ? "" : "<b>" + WZD7[i] + " " + parseISO(d).getDate() + "</b>") + "<span>" + (!wk ? (pc1 || po ? '<span title="Поставлено личных дел ' + fdur(po) + ', свободных часов ' + fdur(pc1) + '">' + fdur(po) + "/" + fdur(pc1) + "</span>" : "") : off ? "нерабочий" : wzIn(ld) + " из " + wzFh(cap)) + "</span>" + (!wk ? '<u><i class="pb" style="width:' + (pc1 ? Math.min(100, po / pc1 * 100).toFixed(1) : po ? 100 : 0) + '%"></i></u>' : off ? "" : '<u><i style="width:' + Math.min(100, pc).toFixed(1) + "%" + (pc > 100.5 ? ";background:#d97706" : "") + '"></i></u>') + '</div><div class="wz-gb">';
      if (!wk) h += pBand(d, lo, hi, PM) + pFreeHTML(d, lo, PM) + pTiles(d, lo, PM);
      if (wk) x.busy.filter(vis).forEach(b => { if (b[2] === "pin" || (b[2] !== "обед" && b[2] !== "свободно" && b[2] !== "в плане")) return; h += '<div class="wz-bz' + (b[2] === "свободно" ? " fr" : "") + '" style="top:' + (b[0] - lo) * PM + "px;height:" + (b[1] - b[0]) * PM + 'px"><span>' + esc(b[3] || (b[2] === "свободно" ? "под совещания" : b[2])) + "</span></div>"; });
      if (wk) wzGaps(L, d).forEach(g => { const ht = (g[1] - g[0]) * PM - 2; h += '<div class="wz-fre" style="top:' + ((g[0] - lo) * PM + 1) + "px;height:" + ht + 'px" title="Свободно ' + hh(g[0]) + "–" + hh(g[1]) + '. Нажми, чтобы поставить сюда дело">' + (ht >= 15 ? "свободно " + fdur(g[1] - g[0]) : "") + "</div>"; });
      if (wk) x.sl.forEach(s => { const ht = Math.max(14, s.d * PM - 2), at = ' data-k="' + esc(s.k) + '" data-d="' + d + '" data-s="' + s.s + '" data-du="' + s.d + '" data-ri="' + (s.ri == null ? "" : s.ri) + '"', tm = hh(s.s) + "–" + hh(s.s + s.d), pn = s.lk ? null : wzPartNo(s.k);
        h += '<div class="wz-sl2' + (s.lk ? " lk" : "") + (s.pin ? " pin" : "") + (s.ov ? " ov" : "") + (s.rsv && !s.ov ? " rsv" : "") + (s.cat || s.lk ? "" : " nc") + (s.fx ? " fx" : "") + rmCls(s) + (ht < 34 ? " s" : ht < 54 ? " m" : "") + (ht < 18 ? " xs" : "") + (WZ.nw && WZ.nw.hl && s.fx && s.ri != null && WZ.rules[s.ri] === WZ.nw.r ? " nwz" : "") + '" data-z="' + (s.lk ? "lk" : "slot") + '"' + at + ' style="top:' + ((s.s - lo) * PM + 1) + "px;height:" + ht + "px;--c:" + (s.fx ? (s.cat && catCol(s.cat)) || "#6f8a80" : wzCol(s.k)) + '" title="' + esc(s.t) + (pn ? ", часть " + pn[0] + " из " + pn[1] : "") + ", " + tm + " (" + fdur(s.d) + ")" + (s.lk ? "" : (s.cat ? "" : ". Нет категории: правый клик, «Категория…»") + (s.ov ? ". Пересекается с другим делом" : "") + (s.fx ? ". Фиксированное дело" : "") + (s.pin ? ". Время поставлено вручную" : "") + ". Тяни, чтобы переставить; Ctrl — копия; правый клик — меню") + '">' + (s.fx ? wi("lock") : "") + (pn ? '<span class="pn">' + pn[0] + "/" + pn[1] + "</span>" : "") + "<b>" + esc(s.t) + "</b>" + (hwHas(s.t, s.cat) ? '<span class="hw" title="Есть инструкция «Как делать»">' + wi("link") + "</span>" : "") + rmTag(s) + "<small>" + tm + "</small>" + (s.lk || (s.fx && !s.ev) ? "" : '<em data-z="sx" data-k="' + esc(s.k) + '" data-d="' + d + '" title="Убрать из этого дня">' + wi("x") + "</em>") + (s.lk ? "" : ["1", ""].map(tp => '<i class="wz-rh' + (tp ? " wz-rt" : "") + '"' + (tp ? ' data-top="1"' : "") + at + ' data-fx="' + (s.fx ? 1 : "") + '" title="Потяни, чтобы изменить длительность"></i>').join("")) + "</div>"; });
      h += "</div></div>"; });
    return h + "</div>";
  }
  function wzDropBlank() { const n = WZ.rules.length; WZ.rules = WZ.rules.filter(r => r.ev || r.b24 || (r.n || "").trim()); if (WZ.rules.length !== n) { WZ.er = null; try { wzSave(); } catch (e) {} } }
  const wzClashTxt = L => L.clash.map(c => WZD[days().indexOf(c.d)] + " " + hh(c.s) + " «" + esc(c.a || "?") + "» и «" + esc(c.b || "?") + "»").join("; ");
  const wzAdHTML = () => (WZ.allday && WZ.allday.length) ? '<div class="wz-bn">Весь день занят в календаре: ' + WZ.allday.map(x => WZD[days().indexOf(x.day)] + " «" + esc(x.n) + "»").join(", ") + ". Если это нерабочий день, отметь его на первом шаге.</div>" : "";
  const wzClashHTML = L => L.clash && L.clash.length ? '<div class="wz-bn bad">Пересекаются: ' + wzClashTxt(L) + "</div>" : "";
  function wzPmHTML() {
    if (WZ.st !== 6 || WZ.hs || !WZ.am) return ""; let ttl, body;
    if (WZ.am === "r") { ttl = "Правила — повторяются каждую неделю"; body = wzListHTML("r") + '<button type="button" class="wz-b wz-add" data-z="radd2">＋ Добавить правило</button>'; }
    else if (WZ.am === "e") { ttl = "Разовые события этой недели"; body = wzQaHTML() + wzListHTML("e"); }
    else { const DB = wzDebt(); if (!DB.length) return ""; ttl = "Недоделано за прошлые дни"; body = wzDebtHTML(true); }
    return '<div class="wz-pmb" data-z="pmbk"><div class="wz-pmc" role="dialog" aria-label="' + esc(ttl) + '"><div class="wz-pmh"><b>' + esc(ttl) + '</b><button type="button" class="wz-x" data-z="pmx" aria-label="Закрыть">✕</button></div><div class="wz-pmbd">' + body + "</div></div></div>";
  }
  function wzHdrBtns() {
    const nE = WZ.rules.filter(r => r.ev).length, nR = WZ.rules.filter(r => !r.ev && ((r.n || "").trim() || r.b24)).length, bt = (z, t, n, on, tt) => '<button type="button" class="wz-hb' + (on ? " on" : "") + '" data-z="' + z + '" title="' + tt + '">' + t + (n ? "<em>" + n + "</em>" : "") + "</button>";
    return (WZ.ly === "p" ? "" : bt("radd", "Каждую неделю", nR, WZ.am === "r", "Дела с постоянным временем: приём отчётов 8:30, Пн–Пт") + bt("eadd", "+ Событие", nE, WZ.am === "e", "Совещание, встреча, разовое дело на этой неделе"));
  }
  function wzStep5() {
    const L = wzLayout(), cd = catDict();
    return '<datalist id="wz-cl">' + Object.keys(cd).filter(g => g !== "Обед" && g !== "Отсутствие").reduce((a, g) => a.concat(cd[g]), []).map(c => '<option value="' + esc(c) + '">').join("") + "</datalist>" + wzPool() + '<div class="wz-gs">' + wzClashHTML(L) + wzAdHTML() + wzPrev() + "</div>";
  }
  function wzMnHTML() {
    if (!WZ.mn) return ""; const n = revGet(W.mon).revs.length, it = (z, t, ic, at) => '<button type="button" data-z="' + z + '"' + (at || "") + ">" + wi(ic) + t + "</button>";
    return '<div class="wz-mn" role="menu">' + it("undo", "Отменить <kbd>Ctrl+Z</kbd>", "undo") + it("redo", "Вернуть <kbd>Ctrl+Y</kbd>", "redo") + (WZ.st === 6 ? (narrow() && WZ.ly !== "p" ? it("radd", "Дела каждую неделю", "lock") + it("eadd", "Добавить событие", "plus") : "") + it("zm", "Сетка крупнее", "plus", ' data-v="0.15"') + it("zm", "Сетка мельче", "minus", ' data-v="-0.15"') : "") + (WZ.ly === "p" ? "" : (n ? it("hist", "Ревизии (" + n + ")", "book") : "") + it("fresh", "Начать заново…", "x")) + "<small>Сборка " + (X.build ? esc(X.build()) : "") + "</small></div>";
  }
  function wzFoot() {
    if (WZ.hs) return '<span class="sp"></span><button type="button" class="wz-b p" data-z="hist">Вернуться к плану</button>';
    if (WZ.st !== 6) return '<span class="sp"></span><button type="button" class="wz-b p" data-z="next">' + (narrow() ? "Дальше" : "Дальше: расставить по дням") + "</button>";
    if (WZ.ly === "p") { const Z = pSums(), pw = pWait().length; return '<span class="nf">Поставлено <b>' + wzFh(Z.on) + '</b></span><span class="nf">Свободных часов <b>' + wzFh(Z.cap) + "</b></span>" + (pw ? '<span class="wn">Ждут места: ' + pw + "</span>" : "") + '<span class="nf wz-ntt">Сохраняется сразу, руководителю не видно</span><span class="sp"></span><button type="button" class="wz-b p" data-z="close">Готово</button>'; }
    const L = WZ.lay || wzLayout(), WM = wzWinMin(L), ds = days(), tot = ds.reduce((s, d) => s + L.days[d].sl.reduce((a, x) => a + x.d, 0), 0), fr = ds.reduce((s, d) => s + wzGaps(L, d).reduce((a, g) => a + g[1] - g[0], 0), 0), n = wzWait().length, om = L.over.reduce((s, o) => s + o.m, 0);
    return '<span class="nf">В плане <b>' + wzFh(tot) + '</b></span><span class="nf">Свободно <b>' + wzFh(fr) + "</b></span>" + (WM ? '<span class="nf">Под совещания <b>' + wzFh(WM) + "</b></span>" : "") + (om ? '<span class="wn" title="' + esc(L.over.map(o => o.t + " (" + WZD[ds.indexOf(o.d)] + ")").join(", ")) + '">Не поместилось ' + wzFh(om) + "</span>" : "") + (n ? '<span class="wn">Ждут места: ' + n + "</span>" : "") + '<span class="sp"></span><button type="button" class="wz-b" data-z="back">Назад</button><button type="button" class="wz-b p" data-z="chk">' + (revGet(W.mon).revs.length ? "Утвердить изменения" : "Утвердить план") + "</button>";
  }
  function wzEdHTML() {
    const E = WZ.ed; if (!E) return ""; const hm = m => fdur(m); let body = "", ttl = "";
    if (E.k.indexOf("r:") === 0) { const r = WZ.rules[+E.k.slice(2)]; if (!r) return ""; ttl = r.n; body = '<div class="wz-n">Сейчас ' + hm(r.dur) + ". Это правило ставится в несколько дней — длительность поменяется во всех днях правила.</div><div class=\"wz-bt\"><button type=\"button\" class=\"wz-b p\" data-z=\"edR\">Применить: " + hm(E.v) + '</button><button type="button" class="wz-b" data-z="edx">Отмена</button></div>'; }
    else { const c = WZ.cats.find(x => x.k === E.k); if (!c) return ""; const di = days().indexOf(E.d), ids = wzDays5(c), old = wzDurC(c, di), wk = ids.reduce((q, j) => q + wzDurC(c, j), 0), oth = ids.length - 1, nw = wk - old + E.v, rem = wk - E.v, v5 = c.vp || c.vn > 1, each = oth > 0 ? v5 ? Math.max(5, Math.round(rem / oth / 5) * 5) : Math.max(15, wzR15(rem / oth)) : 0, ok = oth > 0 && rem >= (v5 ? 5 : 15) * oth; ttl = c.t;
      body = '<div class="wz-n">Сейчас в этот день ' + hm(old) + ". Это меняет длительность «" + esc(c.t) + (c.vp || c.vn > 1 ? "» (заход " + (c.vi || 1) + " из " + wzGrp(c).length + ")" : "»") + " на неделе (сейчас " + wzFh(wk) + ").</div><div class=\"wz-bt\"><button type=\"button\" class=\"wz-b p\" data-z=\"edA\">Только этот день, неделя станет " + wzFh(nw) + '</button><button type="button" class="wz-b" data-z="edC">Во все дни: каждый день по ' + hm(E.v) + (ids.length > 1 ? ", неделя станет " + wzFh(E.v * ids.length) : "") + '</button><button type="button" class="wz-b" data-z="edB"' + (ok ? "" : " disabled") + ">Пересчитать остальные дни: неделя останется " + wzFh(wk) + (ok ? ", в остальные " + oth + " дн. по " + hm(each) : " (остальных дней нет или не хватает времени)") + '</button><button type="button" class="wz-b" data-z="edx">Отмена</button></div>'; }
    return '<div class="wz-pp"><div><b>' + esc(ttl) + " · " + (E.d ? WZD[days().indexOf(E.d)] : "") + '</b><div style="margin:10px 0">Длительность: <input class="wz-in s" id="wz-edv" data-z="edv" value="' + hm(E.v) + '" size="6"> <span class="wz-n">90 = минуты, 2 или 1,5 = часы, 1:30</span></div>' + body + "</div></div>";
  }
  const wzSlot = (d, k) => { const D = WZ.lay && WZ.lay.days[d]; return D && D.sl.find(x => x.k === k); };
  /* фиксированное дело/событие нельзя перетащить на другой день — переносим через меню: ПКМ → «Перенести на: Пн Вт …» */
  const wzMvRow = cur => { const fr = wzFrom(), ds = days().filter(d => d !== cur && d >= fr); if (!ds.length) return ""; return '<div class="wz-ci sep" style="cursor:default;display:flex;flex-wrap:wrap;gap:4px;align-items:center"><span class="wz-n" style="margin:0 4px 0 0">Перенести на:</span>' + ds.map(d => '<span class="wz-ci" data-z="cm" data-a="mvd' + days().indexOf(d) + '" style="padding:2px 9px;border:1px solid rgba(110,125,145,.45);border-radius:6px;min-width:0">' + WZD[days().indexOf(d)] + "</span>").join("") + "</div>"; };
  function wzCmHTML() {
    const m = WZ.cm; if (!m) return ""; const sl = wzSlot(m.d, m.k); if (!sl) return ""; const pinned = Object.keys(WZ.pin).some(q => q === m.k || q.indexOf(m.k + "|") === 0), it = (a, t, sep) => '<div class="wz-ci' + (sep ? " sep" : "") + '" data-z="cm" data-a="' + a + '">' + t.replace(/^[^\p{L}(]+/u, "") + "</div>"; let h;
    if (sl.fx) h = it("dur", "⏱ Длительность…") + it("time", "🕒 Время начала…") + it("cat", "🏷 Категория…" + (sl.cat ? " (" + esc(sl.cat) + ")" : "")) + it("how", "Чек-лист и как делать…" + (hwHas(sl.t, sl.cat) || ckKey(sl.t, sl.cat) ? " ✓" : "")) + ((WZ.rules[+m.ri] || {}).b24 && (WZ.rules[+m.ri] || {}).org !== false ? it("room", "🚪 Переговорка…" + ((WZ.rules[+m.ri] || {}).loc && RM.ok ? " (" + esc(rmShort(WZ.rules[+m.ri].loc)) + ")" : "")) : "") + wzMvRow(m.d) + (sl.ev ? it("rmev", "🗑 Удалить событие", 1) : it("rmday", "✕ Убрать из этого дня", 1));
    else h = it("dur", "⏱ Длительность…") + it("time", "🕒 Время начала…") + it("cat", "🏷 Категория…" + (sl.cat ? " (" + esc(sl.cat) + ")" : "")) + it("how", "Чек-лист и как делать…" + (hwHas(sl.t, sl.cat) || ckKey(sl.t, sl.cat) ? " ✓" : "")) + it("pinday", "📍 Закрепить на " + hh(sl.s) + " в этом дне", 1) + it("pinall", "📍 Это время — во все дни") + it("durall", "⏱ Эта длительность (" + fdur(sl.d) + ") — во все дни") + (pinned ? it("unpin", "↺ Вернуть в общий поток (убрать ручное время)") : "") + it("skipday", "✕ Убрать из этого дня", 1) + it("skipwk", "⛔ Убрать с недели");
    return '<div class="wz-cm" style="left:' + Math.min(m.x, innerWidth - 270) + "px;top:" + Math.min(m.y, innerHeight - 260) + 'px"><div class="wz-n" style="margin:2px 10px 4px">' + esc(sl.t) + ", " + WZD[days().indexOf(m.d)] + " " + hh(sl.s) + "–" + hh(sl.s + sl.d) + "</div>" + h + "</div>";
  }
  function wzCtHTML() {
    const E = WZ.ct; if (!E) return "";
    return '<div class="wz-pp"><div><b>Категория: ' + esc(E.t) + '</b><div style="margin:10px 0"><input class="wz-in" id="wz-ctv" data-z="ctv" list="wz-cl" value="' + esc(E.v) + '" placeholder="начни вводить: найм, коорд…" style="width:260px"> <span class="wz-n">Enter — применить' + (E.fx ? ". Запомнится по названию дела" : "") + '</span></div><div class="wz-bt"><button type="button" class="wz-b p" data-z="ctA">Применить</button><button type="button" class="wz-b" data-z="ctN">Без категории</button><button type="button" class="wz-b" data-z="ctx">Отмена</button></div></div></div>';
  }
  function wzEpHTML() {
    const E = WZ.ep; if (!E) return ""; const c = E.fx ? null : WZ.cats.find(x => x.k === E.k), r = E.fx ? WZ.rules[E.ri] : null; if (!c && !r) return "";
    const body = E.fx ? '<div class="wz-n">Это закреплённое дело — время поменяется во всех днях правила.</div><div class="wz-bt"><button type="button" class="wz-b p" data-z="epR">Применить: ' + hh(E.v) + '</button><button type="button" class="wz-b" data-z="epx">Отмена</button></div>' : '<div class="wz-bt"><button type="button" class="wz-b p" data-z="epA">Поставить на ' + hh(E.v) + ' во все дни</button><button type="button" class="wz-b" data-z="epD">Только в этот день</button><button type="button" class="wz-b" data-z="epx">Отмена</button></div>';
    return '<div class="wz-pp"><div><b>' + esc(E.fx ? r.n : c.t) + " · " + WZD[days().indexOf(E.d)] + '</b><div style="margin:10px 0">Начало: <input class="wz-in s" id="wz-epv" data-z="epv" value="' + hh(E.v) + '" size="6"> <span class="wz-n">9:30 или 930. Дело встанет ровно в это время, остальные сдвинутся</span></div>' + body + "</div></div>";
  }
  function wzHTML() {
    const st = WZ.st, M = days(), t = parseISO(M[0]), e = parseISO(st === 6 && WZ.ly !== "w" ? addDays(M[0], 6) : M[4]), n = revGet(W.mon).revs.length, nar = narrow(), dr = t.getDate() + (t.getMonth() === e.getMonth() ? "" : " " + MON[t.getMonth()]) + "–" + e.getDate() + " " + MON[e.getMonth()];
    const P = WZ.ly === "p", cur = wkMon(todayISO()), wn = P ? '<span class="wz-wn"><button type="button" class="wz-ibt" data-z="pwk" data-v="-1"' + (W.mon <= cur ? " disabled" : "") + ' title="Прошлая неделя" aria-label="Прошлая неделя">' + wi("l") + "</button>" + (nar ? "" : "<b>" + dr + "</b>") + '<button type="button" class="wz-ibt" data-z="pwk" data-v="1" title="Следующая неделя" aria-label="Следующая неделя">' + wi("r") + "</button></span>" : "";
    const b = WZ.hs ? wzHistHTML() : st === 6 ? wzStep5() : wzStep1();
    return '<div class="wz-m' + (nar ? " nar" : "") + '" role="dialog" aria-label="' + (P ? "Личный план" : "Мастер плана недели") + '"><div class="wz-hdr">' + (nar ? '<button type="button" class="wz-ibt" data-z="' + (st === 6 && !P ? "back" : "close") + '" aria-label="Назад">' + wi("l") + "</button>" : "") + "<h2>" + (P ? "Личный план" + (nar ? "<small>" + dr + "</small>" : "") + "</h2>" + wn : (WZ.hs ? "Ревизии плана" : nar ? (st === 6 ? "2. Расставить по дням" : "1. Время на неделю") : "План недели, " + dr) + (n && !WZ.hs || nar ? "<small>" + (nar ? dr : "") + (n && !WZ.hs ? (nar ? ", " : "") + "правка ревизии " + n + ", меняется с " + wzDL(wzFrom()) : "") + "</small>" : "") + "</h2>") + (nar || P ? "" : wzSteps()) + '<span class="sp"></span>' + (st === 6 && !WZ.hs && !nar ? wzHdrBtns() : "") + '<span class="wz-mw"><button type="button" class="wz-ibt" data-z="menu" aria-haspopup="true" aria-expanded="' + !!WZ.mn + '" title="Отмена, масштаб, ревизии" aria-label="Ещё">' + wi("dots") + "</button>" + wzMnHTML() + "</span>" + (nar && (st !== 6 || P) ? "" : '<button type="button" class="wz-ibt" data-z="close" title="Закрыть (Esc)' + (P ? "" : ". Черновик сохранится") + '" aria-label="Закрыть">' + wi("x") + "</button>") + '</div><div class="wz-bd' + (st === 6 && !WZ.hs ? " g2" : "") + '">' + b + "</div>" + wzPmHTML() + wzEdHTML() + wzPkHTML() + pPopHTML() + wzCtHTML() + wzHwHTML() + wzEpHTML() + wzRmHTML() + wzCmHTML() + wzRsHTML() + '<div class="wz-ft">' + wzFoot() + "</div></div>";
  }
  const wzState = () => JSON.stringify({ c: WZ.cats, r: WZ.rules, o: WZ.order, v: WZ.ovr, s: WZ.skip, d: WZ.dov, g: WZ.debt, p: WZ.pin, t: WZ.ot, b: wzBase(), q: WZ.rd, pp: pSnap(), ps: pSel(), ph: [habL(), PR.phx || {}] });
  const wzRestore = t => { const o = JSON.parse(t); WZ.cats = o.c; WZ.rules = o.r; WZ.order = o.o; WZ.ovr = o.v; WZ.skip = o.s; WZ.dov = o.d; WZ.debt = o.g || {}; WZ.pin = o.p || {}; WZ.ot = o.t || null; WZ.rd = o.q || 15; WZ.ed = null; pBack(o.pp, o.ps, o.ph); wzSave(); wzDraw(); };
  function wzRsvN() { try { const L = wzLayout(); let n = 0; days().forEach(d => { const D = L.days[d]; if (D && D.sl) D.sl.forEach(x => { if (x.rsv && !x.ov) n++; }); }); return n; } catch (e) { return 0; } }
  function wzTx(fn) { const b = wzState(), r0 = wzRsvN(); fn(); const a = wzState(); if (wzRsvN() > r0) toast("На это время заложены резервы под совещания");  if (a !== b) { WZ.undo.push(b); if (WZ.undo.length > 60) WZ.undo.shift(); WZ.redo = []; } }
  function wzUndo(back) { const from = back ? WZ.undo : WZ.redo, to = back ? WZ.redo : WZ.undo, t = from.pop(); if (t == null) { toast(back ? "Нечего отменять" : "Нечего возвращать"); return; } to.push(wzState()); wzRestore(t); }
  const wzCSS = '#wz-ov{position:fixed;inset:0;z-index:9000;background:rgba(20,28,40,.5);display:flex;align-items:center;justify-content:center;font:14px system-ui;--wzb:#fff;--wzt:#1d2733;--wzl:#e5e9ef;--wzm:#6b7785;--wzs:#f3f6fa}.wz-m{background:var(--wzb);color:var(--wzt);border-radius:16px;box-shadow:0 12px 40px #0005;width:min(1560px,98vw);max-height:97vh;height:97vh;display:flex;flex-direction:column;overflow:hidden}.wz-hdr{padding:14px 22px 10px;border-bottom:1px solid var(--wzl);position:relative}.wz-hdr>b{font-size:17px}.wz-hdr .wz-x{position:absolute;right:14px;top:12px}.wz-hdr .wz-fr{right:48px;font-size:12px;top:14px}.wz-st{display:flex;gap:6px;margin-top:10px}.wz-st i{flex:1;height:5px;border-radius:3px;background:#dde3ea}.wz-st i.on{background:#2a78d6}.wz-sl{display:flex;justify-content:space-between;font-size:11px;color:#7b8794;margin-top:5px}.wz-sl span{cursor:pointer}.wz-sl .on{color:#2a78d6;font-weight:600}.wz-bd{padding:14px 22px;overflow:auto;flex:1}.wz-n{color:var(--wzm);font-size:12.5px;margin-bottom:8px}.wz-t{width:100%;border-collapse:collapse}.wz-t th{font-size:11px;color:#7b8794;text-align:left;padding:4px 6px;font-weight:600}.wz-t td{padding:6px;border-top:1px solid #eef1f5;vertical-align:middle}.wz-t tr.off td{opacity:.45}.wz-t tr.off td:last-child{opacity:1}.wz-m .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px}.wz-sp{display:inline-flex;align-items:center;border:1px solid #cfd7e1;border-radius:8px;overflow:hidden}.wz-sp b{padding:4px 10px;background:var(--wzs);cursor:pointer;user-select:none}.wz-in{border:1px solid #cfd7e1;border-radius:7px;padding:5px 8px;background:var(--wzb);color:var(--wzt);font:inherit;min-width:0}.wz-in.n{width:54px;text-align:center;border:0;border-radius:0}.wz-in.s{width:62px}.wz-dy{display:inline-flex;gap:3px}.wz-dy u{text-decoration:none;width:24px;height:24px;border-radius:6px;background:#eef1f5;color:#9aa5b1;font-size:11px;display:flex;align-items:center;justify-content:center;cursor:pointer}.wz-dy u.on{background:#2a78d6;color:#fff}.wz-dy u.gone{opacity:.35;pointer-events:none}.wz-av{display:none}@media(max-width:759px){.wz-cr,.wz-cr tbody{display:block}.wz-cr tr{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;padding:10px 0;border-top:1px solid #eef1f5}.wz-cr tr:first-child{display:none}.wz-cr td{border:0!important;padding:0!important}.wz-cr td:nth-child(1){grid-area:1/1;font-weight:600}.wz-cr td:nth-child(5){grid-area:1/2}.wz-cr td:nth-child(2){grid-area:2/1;font-size:12.5px;color:#7b8794}.wz-cr td:nth-child(3){grid-area:2/2}.wz-cr td:nth-child(4){grid-area:3/1/auto/span 2}.wz-cr td[colspan]{grid-area:1/1/auto/span 2;font-weight:400}.wz-cr .wz-av{display:inline}.wz-cr .wz-dy u{width:100%;height:36px;font-size:13px}.wz-cr .wz-dy{display:flex;gap:6px}}.wz-ft .wz-b{flex:none}@media(max-width:759px){.wz-ft .wz-b:last-child{flex:0 1 auto}}.wz-pn{padding:8px 12px;border-radius:10px;background:rgba(42,120,214,.09);margin-bottom:8px}.wz-x{border:0;background:transparent;color:#7b8794;cursor:pointer;font-size:15px;padding:3px 7px;border-radius:6px}.wz-x:hover{background:#eef1f5}.wz-sum{margin-top:12px;padding:10px 14px;border-radius:10px;background:#eef5ff;display:flex;justify-content:space-between;gap:10px}.wz-sum .warn,.warn{color:#c2410c;font-weight:600}.wz-bar{height:8px;border-radius:4px;background:#dde3ea;margin-top:6px;overflow:hidden}.wz-bar i{display:block;height:100%}.wz-ft{display:flex;justify-content:space-between;padding:12px 22px;border-top:1px solid var(--wzl);background:var(--wzs)}.wz-b{padding:8px 18px;border-radius:9px;border:1px solid #cfd7e1;background:var(--wzb);color:var(--wzt);cursor:pointer;font:inherit}.wz-b.p{background:#2a78d6;color:#fff;border-color:#2a78d6;font-weight:600}.wz-b:disabled{opacity:.4;cursor:default}.wz-add{margin-top:10px}.wz-add select{padding:8px 10px;border:1px dashed #b9c4d1;border-radius:10px;color:#2a78d6;background:var(--wzb);font:inherit;max-width:100%}.wz-ch{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}.wz-ch button{padding:6px 14px;border-radius:18px;border:1px solid #cfd7e1;background:var(--wzb);color:var(--wzt);cursor:pointer}.wz-ch button.on{background:#2a78d6;color:#fff;border-color:#2a78d6}.wz-two{display:grid;grid-template-columns:minmax(300px,340px) 1fr;gap:18px}@media(max-width:900px){.wz-two{grid-template-columns:1fr}}.wz-hd{font-weight:600;margin-bottom:6px}.wz-ab{display:flex;gap:6px;margin-bottom:8px}.wz-ac{display:flex;align-items:center;gap:7px;padding:8px 10px;border:1px solid rgba(110,125,145,.35);border-radius:9px;cursor:pointer;margin:6px 0;user-select:none}.wz-ac:hover{background:rgba(110,125,145,.08)}.wz-ac.on{border-color:#2a78d6}.wz-ac i{font-style:normal;width:12px;color:#7a8594}.wz-ac .wz-n{margin:0 0 0 auto;font-size:12px;text-align:right}.wz-acb{padding:6px 2px 4px}.wz-rl{display:flex;gap:5px;align-items:center;margin-bottom:6px;flex-wrap:wrap;padding:6px;background:var(--wzs);border-radius:9px}.wz-rl select{padding:5px;border-radius:7px;border:1px solid #cfd7e1;background:var(--wzb);color:var(--wzt)}.wz-rl .wz-in:nth-of-type(1){flex:1;min-width:110px}.wz-or{display:flex;align-items:center;gap:4px;padding:3px 6px;border-radius:8px}.wz-or .nm{flex:1}.wz-or.off{opacity:.5}.wz-g{display:grid;grid-template-columns:44px repeat(5,1fr);position:relative}.wz-gt{position:relative;margin-top:24px;height:var(--hh)}.wz-gt span{position:absolute;right:5px;font-size:10px;color:#9aa5b1;transform:translateY(-6px)}.wz-gh{height:24px;text-align:center;font-weight:600;font-size:12px;color:#6b7785}.wz-gc{border-left:1px solid #eef1f5;min-width:0}.wz-gb{position:relative;height:var(--hh);background:repeating-linear-gradient(to bottom,rgba(110,125,145,.5) 0 1px,transparent 1px var(--hp)),repeating-linear-gradient(to bottom,rgba(110,125,145,.16) 0 1px,transparent 1px var(--hp)) 0 calc(var(--hp)/2)/100% 100% no-repeat}.wz-sl2{position:absolute;left:2px;right:2px;border-radius:6px;padding:2px 5px;font-size:11px;color:#fff;background:var(--c);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;border:1px dashed #fff9;cursor:grab;user-select:none;touch-action:none}.wz-sl2.fx{cursor:default;color:#12372c}.wz-sl2.late{outline:2px solid #e11d48}.wz-sl2 em{position:absolute;right:3px;top:1px;font-style:normal;opacity:.0;cursor:pointer}.wz-sl2:hover em{opacity:.9}.wz-sl2.dg{opacity:.5}.wz-bz{position:absolute;left:2px;right:2px;border-radius:6px;background:repeating-linear-gradient(45deg,#fff0,#fff0 4px,#8882 4px,#8882 8px);font-size:10px;color:#9aa5b1;overflow:hidden;padding:1px 4px}.wz-bz.fr{background:#1baf7a14;border:1px dashed #1baf7a88;color:#1baf7a}.wz-m{position:relative}.wz-pp{position:absolute;inset:0;background:#0005;display:flex;align-items:center;justify-content:center;z-index:5}.wz-pp>div{background:var(--wzb);border-radius:14px;padding:18px 20px;width:min(480px,92%);box-shadow:0 10px 30px #0006}.wz-bt{display:flex;flex-direction:column;gap:6px}.wz-bt .wz-b{text-align:left}.wz-dtb{box-shadow:0 -3px 0 0 #2a78d6}.wz-dta{box-shadow:0 3px 0 0 #2a78d6}.wz-zm{display:flex;gap:4px;align-items:center;justify-content:flex-end}.wz-sl2.fx{cursor:grab}.wz-rl.ev{background:#eef5ff}.wz-sl2{font-size:11px;line-height:1.15}.wz-rh{position:absolute;left:0;right:0;bottom:0;height:7px;cursor:ns-resize;touch-action:none}.wz-rh::after{content:"";position:absolute;left:35%;right:35%;bottom:2px;height:2px;border-radius:2px;background:#fff;opacity:0;transition:opacity .12s}.wz-cmpb{position:fixed;inset:0;z-index:9100;background:rgba(20,28,40,.5);display:flex;align-items:center;justify-content:center;font:14px system-ui}.wz-cmpc{background:#fff;color:#1d2733;border-radius:16px;padding:20px 24px;width:min(640px,94vw);max-height:90vh;overflow:auto;box-shadow:0 12px 40px #0006;animation:wz-in .25s ease both}.wz-cmph{display:flex;justify-content:space-between;align-items:center;font-size:18px;margin-bottom:10px}.wz-cmps{display:flex;gap:18px;flex-wrap:wrap;align-items:baseline;padding:10px 14px;background:#f3f6fa;border-radius:10px;font-size:15px}.wz-cmps .ok{color:#1baf7a;font-weight:600}.wz-cmps .df{color:#b9770e;font-weight:600}.wz-cmpe{margin:10px 0;color:#4a5665}.wz-cmpc .wz-t{width:100%}.wz-cmpc .wz-bt{margin-top:14px;display:flex;justify-content:flex-end}.wz-rt{top:0;bottom:auto}.wz-rt::after{top:2px;bottom:auto}.wz-sl2:hover .wz-rh::after,.wz-sl2.rz .wz-rh::after{opacity:.85}.wz-sl2.rz{box-shadow:0 0 0 2px #fff8;z-index:5}';
  const wzCSS3 = '#wz-ov .wz-ot{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:18px;align-items:start}#wz-ov .wz-or,#wz-ov .wz-orh{display:grid;grid-template-columns:66px minmax(0,1fr) 104px 84px 74px;gap:10px;align-items:center;padding:8px 6px;border-top:1px solid var(--wzl);font-size:13.5px}#wz-ov .wz-orh{font-size:11px;color:var(--wzm);font-weight:600;border-top:0;padding-bottom:4px}#wz-ov .wz-or input[type=checkbox]{width:17px;height:17px;margin:0}#wz-ov .wz-or:not(.on) .ot-t{color:var(--wzm)}#wz-ov .wz-or.nf{background:#fff3f0}#wz-ov .ot-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#wz-ov .ot-d{font-size:12px;color:var(--wzm)}#wz-ov .ot-d.w{color:#b9770e}#wz-ov .ot-d.d{color:#d13438;font-weight:600}#wz-ov .ot-w em{white-space:nowrap;font-style:normal;font-size:12px;padding:2px 8px;border-radius:99px}#wz-ov .ot-w em.ok{background:#e1f5ee;color:#0f6e56}#wz-ov .ot-w em.bad{background:#fdeaea;color:#b3261e}#wz-ov .wz-or .wz-in.n{width:64px;text-align:center}#wz-ov .wz-oc{position:sticky;top:0;background:var(--wzs);border:1px solid var(--wzl);border-radius:12px;padding:14px 16px}#wz-ov .wz-oc h4{margin:0 0 8px;font-size:15px}#wz-ov .ot-m{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;font-size:13.5px}#wz-ov .ot-bar{height:10px;border-radius:99px;background:var(--wzl);margin:8px 0 6px;overflow:hidden}#wz-ov .ot-bar i{display:block;height:100%;background:#2a78d6;border-radius:99px;transition:width .2s}#wz-ov .ot-bar i.o{background:#d13438}#wz-ov .wz-n.bad{color:#b3261e}#wz-ov .ot-k{display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:12.5px;color:var(--wzm)}#wz-ov .wz-chip i{font-style:normal;opacity:.7;margin-left:3px}@media(max-width:900px){#wz-ov .wz-ot{grid-template-columns:minmax(0,1fr)}#wz-ov .wz-or,#wz-ov .wz-orh{grid-template-columns:66px minmax(0,1fr) 64px 60px}#wz-ov .wz-or .ot-d,#wz-ov .wz-orh span:nth-child(3){display:none}}' + '#wz-ov .wz-tg{display:flex;gap:3px}#wz-ov .wz-tg b{width:28px;height:28px;border-radius:8px;border:1.5px solid var(--wzl);display:flex;align-items:center;justify-content:center;cursor:pointer;font-weight:700;color:var(--wzm);font-size:14px;user-select:none}#wz-ov .wz-tg b:hover{border-color:#2a78d6;color:#2a78d6}#wz-ov .wz-tg b.on{background:#2a78d6;border-color:#2a78d6;color:#fff}#wz-ov .wz-tg b.x{background:#eef0f3;color:#8a94a3;border-color:#c9d0da}#wz-ov .wz-or.sk .ot-t{text-decoration:line-through;color:var(--wzm)}#wz-ov .ot-w em.wt{background:#fff6e6;color:#a96a00}#wz-ov .wz-pst{margin:0 0 10px;border:1.5px dashed var(--wzl);border-radius:10px;padding:8px 12px}#wz-ov .wz-pst summary{cursor:pointer;font-weight:600}#wz-ov .pk-c{max-height:86%;overflow:auto;width:min(560px,94%)!important}#wz-ov .pk-hd{display:flex;justify-content:space-between;align-items:center;font-size:16px}#wz-ov .pk-l{display:flex;flex-direction:column;gap:5px;max-height:52vh;overflow:auto}#wz-ov .pk-i{display:flex;justify-content:space-between;gap:10px;padding:10px 12px;border:1.5px solid var(--wzl);border-radius:10px;cursor:pointer}#wz-ov .pk-i:hover,#wz-ov .pk-i:focus{border-color:#2a78d6;background:var(--wzs);outline:0}#wz-ov .pk-m{color:var(--wzm);white-space:nowrap}#wz-ov .pk-h{font-size:11px;font-weight:700;color:var(--wzm);margin:8px 0 2px;text-transform:uppercase}#wz-ov .wz-gb{cursor:cell}#wz-ov .wz-gc.dt .wz-gb{background:rgba(42,120,214,.10);outline:2px dashed #2a78d6;outline-offset:-2px}#wz-ov .wz-gb .wz-sl2{cursor:grab}';
  const wzCSS5 = 'body:has(#wz-ov) #toasts{bottom:88px!important}#wz-cmp .wz-bt{flex-direction:row;justify-content:space-between;gap:10px;flex-wrap:wrap}#wz-cmp .wz-bt .wz-b{height:42px;padding:0 20px;width:auto;display:inline-flex;align-items:center;justify-content:center}[data-a=wzopen].bsy{opacity:.6;cursor:progress}@media(max-width:760px){#wz-ov .wz-hdr{padding:12px 14px 8px}#wz-ov .wz-hdr .wz-hr{position:static;flex-wrap:wrap;margin:8px 0 2px}#wz-ov .wz-hdr .wz-hr .wz-zm .wz-n{display:none}#wz-ov .wz-hbs{margin-right:0}#wz-ov .wz-hdr>.wz-n{max-width:100%}#wz-ov .wz-sl span{flex:none;min-width:30px;font-size:0;padding:4px 6px}#wz-ov .wz-sl span::first-letter{font-size:14px}#wz-ov .wz-sl span.on{flex:1;font-size:14px}#wz-ov .wz-bd{padding:12px 14px}}';
  const wzCSS4 = '#wz-ov .wz-hwz{margin:10px 0;border:2px dashed #8aa0b866;border-radius:10px;padding:8px;transition:background .15s}#wz-ov .wz-hwz.dr{background:#2a78d622;border-color:#2a78d6}#wz-ov .wz-hwb{min-height:0;height:30px;padding:0 12px;font-size:13px}#wz-ov .wz-hwl{display:flex;gap:8px;flex-wrap:wrap;align-items:center}#wz-ov .wz-hwi{position:relative;display:inline-block}#wz-ov .wz-hwi img{height:110px;border-radius:8px;border:1px solid #8883;display:block}#wz-ov .wz-hwi button{position:absolute;top:3px;right:3px;width:24px;height:24px;border-radius:50%;padding:0;background:#fffe;color:#222;border:1px solid #0003;cursor:pointer}';
  const wzCSS2 = '.wz-sl2.rcf{outline:3px solid #f08c00!important;outline-offset:-3px;box-shadow:0 0 0 2px #fff,0 0 10px 2px rgba(240,140,0,.8)}.wz-sl2 .rmt{font-size:10px;opacity:.9;background:rgba(255,255,255,.55);border-radius:5px;padding:0 4px;margin-left:3px}.wz-sl2.rsv{outline:2px dashed #e0a100;outline-offset:-2px}.wz-sl2.rsv::after{content:"резерв";position:absolute;right:3px;top:2px;font-size:10px;font-weight:700;color:#8a5a00;background:#ffe9a8;border-radius:6px;padding:0 5px}.wz-bz.fr{background:repeating-linear-gradient(135deg,rgba(120,150,190,.20) 0 6px,rgba(120,150,190,.06) 6px 12px)!important}.wz-bz.fr span{font-weight:600;color:#4a6a92}.wz-sm td:nth-child(n+2),.wz-sm th:nth-child(n+2){white-space:nowrap;text-align:right;padding-left:8px}.wz-sl2.fx{cursor:grab}.wz-sl2.pin{border-style:solid}.wz-sl2.ov{outline:2px solid #e5484d;outline-offset:-2px}.wz-sl2.nc::after{content:"";position:absolute;right:4px;top:4px;width:7px;height:7px;border-radius:50%;background:#e5484d;box-shadow:0 0 0 1.5px rgba(255,255,255,.85)}.wz-cm{position:fixed;z-index:9200;background:var(--wzb);color:var(--wzt);border:1px solid var(--wzl);border-radius:10px;box-shadow:0 8px 28px #0005;padding:4px;min-width:250px}.wz-ci{padding:7px 12px;border-radius:6px;cursor:pointer;font-size:13px}.wz-ci:hover{background:var(--wzs)}.wz-ci.sep{border-top:1px solid var(--wzl);margin-top:4px}#wz-tt{position:fixed;z-index:9300;background:#1d2733;color:#fff;font-size:12px;padding:2px 7px;border-radius:5px;pointer-events:none}.wz-sl2.lk{opacity:.85;cursor:default;filter:grayscale(.85) brightness(.82);pointer-events:none;text-shadow:0 1px 1px rgba(0,0,0,.35)}.wz-rsb{position:fixed;inset:0;background:rgba(20,28,40,.45);display:flex;align-items:center;justify-content:center;z-index:9100}.wz-rs{background:var(--wzb);color:var(--wzt);border-radius:14px;padding:18px 20px;width:min(560px,94vw);box-shadow:0 10px 36px #0006}.wz-chip{display:inline-block;padding:4px 10px;margin:2px 4px 2px 0;border-radius:14px;border:1px solid var(--wzl);cursor:pointer;font-size:12.5px}.wz-chip.on{background:#2a78d6;color:#fff;border-color:#2a78d6}.wz-rv{border:1px solid var(--wzl);border-radius:10px;padding:10px 14px;margin:8px 0}.wz-rvr{margin:6px 0}.wz-debt{border:1px solid #eda100;background:#fff8e6;border-radius:10px;padding:10px 12px;margin-bottom:12px}.wz-dr{margin:8px 0}.wz-dr>div{margin-top:4px;display:flex;gap:4px;flex-wrap:wrap}.wz-dr .wz-b{padding:4px 9px;font-size:12px}.wz-qa{display:flex;gap:6px;margin-bottom:6px}.wz-qa input{flex:1;border:2px solid #2a78d6;border-radius:10px;padding:8px 11px;font:inherit}.wz-qs{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin:-4px 0 10px;font-size:12px}.wz-qs span{color:#6b7785}.wz-sg{border:1px dashed #2a78d6;background:transparent;color:#2a78d6;border-radius:12px;padding:2px 9px;font:inherit;cursor:pointer}.wz-sg:hover{background:rgba(42,120,214,.12)}.wz-qp{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px;font-size:12px}.wz-qp b{background:rgba(42,120,214,.14);color:#2a78d6;border-radius:6px;padding:2px 8px;font-weight:600}.wz-qp b.bad{background:rgba(229,72,77,.14);color:#c0272d}.wz-warn{background:#fdecec;border:1px solid #f1a9a9;color:#b42318;border-radius:10px;padding:8px 10px;font-size:12.5px;margin-bottom:10px}.wz-warn .b{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.wz-warn .wz-b{padding:3px 9px;font-size:12px}.wz-ok{background:#e8f6ee;border:1px solid #9bd3b2;color:#17693f;border-radius:10px;padding:6px 10px;font-size:12.5px;margin-bottom:10px}.wz-dh{font-size:11px;font-weight:700;letter-spacing:.04em;color:#6b7785;margin:12px 0 5px;text-transform:uppercase}.wz-it{display:grid;grid-template-columns:5px 56px 1fr auto;gap:10px;align-items:center;background:var(--wzs);border-radius:10px;padding:7px 6px 7px 0;margin-bottom:5px;overflow:hidden;cursor:pointer}.wz-it>i{align-self:stretch;border-radius:0 3px 3px 0}.wz-it .t{font-weight:700;font-size:15px;font-variant-numeric:tabular-nums;line-height:1.1}.wz-it .t small,.wz-it .n small{display:block;font-weight:500;color:#6b7785;font-size:11px}.wz-it .n{font-weight:600;line-height:1.2;min-width:0;overflow:hidden;text-overflow:ellipsis}.wz-it.fr{opacity:.8}.wz-it.new{background:#eaf2ff;box-shadow:0 0 0 2px #2a78d6;animation:wzp 1.2s infinite}.wz-m.wz-in{animation:wzpop .26s cubic-bezier(.2,.8,.2,1) both}#wz-ov{animation:wzfd .2s ease-out both}.wz-m.wz-sw .wz-bd{animation:wzsl .24s cubic-bezier(.2,.8,.2,1) both}.wz-m.wz-sw .wz-sl2,.wz-m.wz-in .wz-sl2{animation:wzgrow .32s cubic-bezier(.2,.8,.2,1) both}.wz-m.wz-sw .wz-gc:nth-child(3) .wz-sl2{animation-delay:.04s}.wz-m.wz-sw .wz-gc:nth-child(4) .wz-sl2{animation-delay:.08s}.wz-m.wz-sw .wz-gc:nth-child(5) .wz-sl2{animation-delay:.12s}.wz-m.wz-sw .wz-gc:nth-child(6) .wz-sl2{animation-delay:.16s}.wz-shk{animation:wzshk .42s ease-in-out both}.wz-b,.wz-x,.wz-it,.wz-ac,.wz-dy u{transition:background-color .15s,border-color .15s,box-shadow .15s,transform .12s,opacity .15s}.wz-b:active,.wz-x:active{transform:scale(.96)}.wz-it:hover{box-shadow:0 1px 6px rgba(0,0,0,.12)}.wz-st i,.wz-bar i{transition:width .4s ease,background-color .3s}.wz-okf{position:fixed;left:50%;top:50%;z-index:9999;transform:translate(-50%,-50%);background:#fff;color:#1d2733;border-radius:18px;box-shadow:0 14px 48px rgba(0,0,0,.28);padding:22px 38px;display:flex;flex-direction:column;align-items:center;gap:4px;animation:wzok 1.7s ease both;pointer-events:none}.wz-okf b{font-size:17px}.wz-okf span{font-size:12px;color:#6b7785}.wz-okf svg circle{stroke-dasharray:145;stroke-dashoffset:145;animation:wzdr .5s .05s ease-out forwards}.wz-okf svg path{stroke-dasharray:44;stroke-dashoffset:44;animation:wzdr .35s .4s ease-out forwards}@keyframes wzpop{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}@keyframes wzfd{from{background:rgba(20,28,40,0)}}@keyframes wzsl{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}@keyframes wzgrow{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}@keyframes wzshk{0%,100%{transform:none}20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(3px)}}@keyframes wzdr{to{stroke-dashoffset:0}}@keyframes wzok{0%{opacity:0;transform:translate(-50%,-46%) scale(.92)}14%,80%{opacity:1;transform:translate(-50%,-50%)}100%{opacity:0;transform:translate(-50%,-54%)}}@media(prefers-reduced-motion:reduce){#wz-ov,#wz-ov *,.wz-okf,.wz-okf *{animation:none!important;transition:none!important}}.wz-sl2.nwz{outline:3px solid #2a78d6;outline-offset:1px;animation:wzq 1.2s infinite;z-index:3}@keyframes wzp{50%{box-shadow:0 0 0 5px rgba(42,120,214,.35)}}@keyframes wzq{50%{outline-color:rgba(42,120,214,0)}}#wz-ov .wz-b{min-height:40px;padding:9px 20px;border-radius:12px;font-weight:600;font-size:14px;border:1px solid #c5cfdb;background:var(--wzb);box-shadow:0 1px 2px rgba(20,28,40,.06);display:inline-flex;align-items:center;justify-content:center;gap:6px}#wz-ov .wz-b:hover:not(:disabled){border-color:#2a78d6;color:#1f64b8;background:rgba(42,120,214,.07)}#wz-ov .wz-b.p{background:linear-gradient(135deg,#2f80e0,#2268c4);color:#fff;border-color:transparent;box-shadow:0 2px 8px rgba(42,120,214,.35)}#wz-ov .wz-b.p:hover:not(:disabled){filter:brightness(1.08);color:#fff;background:linear-gradient(135deg,#2f80e0,#2268c4)}#wz-ov .wz-ft .wz-b{min-height:44px;padding:10px 26px;font-size:15px}#wz-ov .wz-x{min-width:34px;min-height:34px;padding:4px 9px;border:1px solid #d5dce6;background:var(--wzb);color:#44505e;border-radius:10px;font-size:15px;line-height:1;display:inline-flex;align-items:center;justify-content:center;gap:5px}#wz-ov .wz-x:hover{background:rgba(42,120,214,.09);border-color:#2a78d6;color:#1f64b8}#wz-ov .wz-fr{min-height:34px;padding:4px 12px;font-size:13px;font-weight:500}#wz-ov .wz-ch button{min-height:36px;padding:7px 18px;font-weight:500;box-shadow:0 1px 2px rgba(20,28,40,.05)}#wz-ov .wz-ch button:hover:not(.on){border-color:#2a78d6;color:#1f64b8}#wz-ov .wz-ch button.on{box-shadow:0 2px 8px rgba(42,120,214,.35)}#wz-ov .wz-sg{min-height:28px;padding:4px 12px;font-size:13px;border-radius:14px;border:1px solid #9cc0ee;background:rgba(42,120,214,.06)}#wz-ov .wz-bd .wz-b[data-z=radd],#wz-ov .wz-bd .wz-b[data-z=eadd],#wz-ov .wz-bd .wz-b[data-z=eadd0]{min-height:42px;padding:9px 18px;font-size:14px}@media(max-width:760px){#wz-ov .wz-b{min-height:44px}#wz-ov .wz-x{min-width:40px;min-height:40px}}#wz-ov .wz-hdr .wz-x{top:8px!important;height:30px;min-height:30px!important;min-width:30px;padding:0 10px}#wz-ov .wz-hdr .wz-x:not(.wz-fr){width:30px;border-radius:50%;padding:0;right:14px}#wz-ov .wz-hdr .wz-fr{right:54px!important;padding:0 12px}#wz-ov .wz-ab{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 8px}#wz-ov .wz-ab .wz-b{display:flex;align-items:center;justify-content:center;gap:8px;height:42px;margin:0;border-radius:12px;font-weight:600;border:1px solid rgba(42,120,214,.35);background:rgba(42,120,214,.08);color:#2a78d6;box-shadow:none}#wz-ov .wz-ab .wz-b b{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#2a78d6;color:#fff;font-size:15px;line-height:1}#wz-ov .wz-ab .wz-b:hover{background:rgba(42,120,214,.16);transform:translateY(-1px)}#wz-ov .wz-ac{padding:11px 12px;border-radius:12px;background:var(--wzs,rgba(110,125,145,.06));margin:8px 0;gap:9px}#wz-ov .wz-ac b{font-weight:600}#wz-ov .wz-ac i{width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:rgba(110,125,145,.16);font-size:11px;color:#556;flex:none}#wz-ov .wz-ac.on i{background:#2a78d6;color:#fff}#wz-ov .wz-ac .wz-n{background:rgba(110,125,145,.14);border-radius:999px;padding:2px 9px;font-size:11.5px;color:#556}#wz-ov .wz-acb{padding:4px 0 6px}#wz-ov .wz-sl span.on{background:rgba(42,120,214,.12)}#wz-ov .wz-st{gap:6px}#wz-ov .wz-st i{height:6px}#wz-ov .wz-hdr .wz-hr{position:absolute;right:14px;top:8px;display:flex;align-items:center;gap:8px}#wz-ov .wz-hdr .wz-hr .wz-x,#wz-ov .wz-hdr .wz-hr .wz-fr{position:static!important;right:auto!important;white-space:nowrap;flex:none;width:auto}#wz-ov .wz-hdr .wz-hr .wz-x:not(.wz-fr){width:30px}#wz-ov .wz-hdr>.wz-n{white-space:nowrap}#wz-ov .wz-zm{height:42px;margin:0 0 8px;align-items:center}#wz-ov .wz-zm .wz-x{min-width:36px;min-height:36px;width:36px;height:36px;padding:0}#wz-ov .wz-qa{flex-wrap:wrap;gap:8px}#wz-ov .wz-qa input{flex:1 0 100%;height:40px;box-sizing:border-box;padding:0 12px;border-width:1.5px}#wz-ov .wz-qa .wz-b{flex:1 1 0;height:38px;min-height:38px;padding:0 10px;font-size:13px;white-space:nowrap}#wz-ov .wz-sl{display:flex;justify-content:flex-start;gap:6px;font-size:14px;margin-top:8px}#wz-ov .wz-sl span{flex:1 1 0;min-width:0;text-align:center;font-weight:500;padding:4px 2px}#wz-ov .wz-sl span.on{font-weight:700}#wz-ov .wz-hdr .wz-hr .wz-zm{display:flex;align-items:center;gap:6px;height:auto;margin:0 6px 0 0}#wz-ov .wz-hdr .wz-hr .wz-zm .wz-x{width:30px;height:30px;min-width:30px;min-height:30px!important}#wz-ov .wz-debt .wz-b{min-height:28px;height:28px;padding:0 9px;font-size:12px;border-radius:8px;box-shadow:none}#wz-ov .wz-debt .wz-dr{padding:7px 9px;margin:5px 0;border-radius:10px}#wz-ov .wz-debt .wz-dr>div{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}#wz-ov .wz-debt .wz-n{font-size:11.5px;line-height:1.35}#wz-ov .wz-sl2.ov{outline:3px solid #ff1f3d!important;outline-offset:-3px;box-shadow:0 0 0 2px #fff,0 0 12px 3px rgba(255,31,61,.85);z-index:6;animation:wzov 1.4s ease-in-out infinite}#wz-ov .wz-sl2.ov::before{content:"⚠";position:absolute;right:4px;bottom:2px;font-size:13px;color:#fff;background:#ff1f3d;border-radius:5px;padding:0 4px;line-height:16px}@keyframes wzov{50%{box-shadow:0 0 0 2px #fff,0 0 4px 1px rgba(255,31,61,.5)}}@media(prefers-reduced-motion:reduce){#wz-ov .wz-sl2.ov{animation:none}}#wz-ov .wz-ab .wz-tb em{font-style:normal;font-size:11.5px;min-width:20px;height:20px;line-height:20px;border-radius:999px;background:rgba(42,120,214,.16);color:#2a78d6;text-align:center;padding:0 6px}#wz-ov .wz-ab .wz-tb.on{background:#2a78d6;color:#fff;border-color:#2a78d6}#wz-ov .wz-ab .wz-tb.on em{background:rgba(255,255,255,.25);color:#fff}#wz-ov .wz-blk{padding:2px 0 8px}#wz-ov button.wz-add{width:100%;height:38px;margin-top:6px;border-style:dashed}#wz-ov .wz-ab .wz-tb{white-space:nowrap;font-size:13px;padding:0 8px;gap:6px}#wz-ov .wz-one{display:block}#wz-ov .wz-hbs{display:inline-flex;gap:8px;margin-right:10px;vertical-align:middle}#wz-ov .wz-hb{height:34px;padding:0 14px;border-radius:10px;border:1px solid rgba(42,120,214,.4);background:rgba(42,120,214,.08);color:#2a78d6;font:600 13px system-ui;cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;transition:background-color .15s,transform .12s}#wz-ov .wz-hb:hover{background:rgba(42,120,214,.16);transform:translateY(-1px)}#wz-ov .wz-hb.on{background:#2a78d6;color:#fff;border-color:#2a78d6}#wz-ov .wz-hb em{font-style:normal;font-size:11.5px;min-width:20px;height:20px;line-height:20px;text-align:center;border-radius:999px;background:rgba(42,120,214,.18);padding:0 6px}#wz-ov .wz-hb.on em{background:rgba(255,255,255,.25)}#wz-ov .wz-hb[data-z=dopen]{border-color:rgba(217,119,6,.5);background:rgba(217,119,6,.1);color:#b45309}#wz-ov .wz-hb[data-z=dopen].on{background:#d97706;color:#fff;border-color:#d97706}#wz-ov .wz-hb[data-z=dopen] em{background:rgba(217,119,6,.2)}#wz-ov .wz-pmb{position:absolute;inset:0;z-index:30;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding-top:76px;animation:wzpf .18s ease}#wz-ov .wz-pmc{background:var(--wzb);color:var(--wzt);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.35);width:min(640px,92%);max-height:calc(100% - 110px);display:flex;flex-direction:column;overflow:hidden}#wz-ov .wz-pmh{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--wzl);font-size:16px}#wz-ov .wz-pmh .wz-x{position:static!important;width:32px;height:32px;min-width:32px;min-height:32px!important;border-radius:50%;padding:0}#wz-ov .wz-pmbd{padding:14px 18px 18px;overflow:auto}@keyframes wzpf{from{opacity:0}}@media(prefers-reduced-motion:reduce){#wz-ov .wz-pmb{animation:none}}#wz-ov .wz-hdr>.wz-n{display:inline-block;max-width:max(150px,calc(100% - 1000px));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}';
  /* вид мастера в два шага (v523): одна шкала размеров, спокойные плашки; идёт последним и перебивает прежние блоки */
  const CKECSS = '#wz-ov .wz-ckm{max-height:88vh;overflow:auto;box-sizing:border-box}#wz-ov .wz-ckh{font-weight:700;font-size:14px;margin:10px 0 6px}#wz-ov .wz-ckh small{font-weight:400;font-size:12px;color:var(--wzm);margin-left:8px}#wz-ov .wz-ckr{display:grid;grid-template-columns:18px minmax(0,1fr) 188px 30px;gap:8px;align-items:center;padding:4px 0}#wz-ov .wz-ckg{cursor:grab;color:var(--wzm);user-select:none;text-align:center}#wz-ov .wz-ckr .wz-in{width:100%;height:36px;box-sizing:border-box;font-size:14px;margin:0}#wz-ov .wz-ckr .wz-x{position:static;width:30px;height:30px}#wz-ov .wz-ckd{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:4px;align-items:center}#wz-ov .wz-ckd button{font:inherit;font-size:12.5px;min-width:40px;height:28px;border:1px solid var(--wzl);border-radius:8px;background:transparent;color:inherit;cursor:pointer}#wz-ov .wz-ckd button.no{border-style:dashed;opacity:.6}#wz-ov .wz-ckd button.on{background:#2563cf;border-color:#2563cf;color:#fff;opacity:1}#wz-ov .wz-ckd em{font-style:normal;font-size:12px;color:#b9770e;margin-left:6px}#wz-ov .wz-ckb{font:inherit;font-size:12px;border:0;background:transparent;color:#2563cf;cursor:pointer;padding:0;margin-left:8px;opacity:.75}#wz-ov .wz-ckb.has{opacity:1;font-weight:600}#wz-ov .wz-ckb:hover{text-decoration:underline;opacity:1}@media(max-width:600px){#wz-ov .wz-ckr{grid-template-columns:18px minmax(0,1fr) 30px}#wz-ov .wz-ckr .wz-cks{grid-column:2;grid-row:2}#wz-ov .wz-ckd{grid-row:3}}';
  const wzCSS6 = `.wz-okf,#wz-tt,#wz-cmp{font-family:Inter,system-ui,sans-serif!important}.wz-okf span{font-size:13px}#wz-tt{padding:4px 9px;border-radius:7px;font-size:13px}#wz-ov{--wa:#2563cf;font:14px/1.35 Inter,system-ui,sans-serif;--wzt:#1d232c;--wzm:#5b6472;--wzl:#e4e8ee;--wzs:#f6f8fb}
#wz-ov .wz-m{width:min(1680px,98vw);height:96vh;border-radius:16px;color-scheme:light}#wz-ov .wz-hdr{display:flex;align-items:center;gap:10px;padding:0 16px 0 22px;height:60px;flex:none;border-bottom:1px solid var(--wzl)}#wz-ov .wz-hdr h2{margin:0 8px 0 0;font-size:18px;font-weight:700;line-height:1.2;white-space:nowrap}#wz-ov .wz-hdr h2 small{display:block;font-size:12.5px;font-weight:500;color:var(--wzm)}#wz-ov .sp{flex:1}
#wz-ov .wz-ibt{width:38px;height:38px;border:1px solid transparent;border-radius:10px;background:none;color:#4a5260;display:grid;place-items:center;cursor:pointer;padding:0;flex:none}#wz-ov .wz-ibt:hover{background:#edf0f5;color:#1d232c}
#wz-ov .wz-ss{display:flex;gap:4px}#wz-ov .wz-ss button{display:flex;align-items:center;gap:8px;height:38px;padding:0 14px 0 9px;border:0;border-radius:10px;background:none;font:inherit;font-weight:500;color:var(--wzm);cursor:pointer;white-space:nowrap}#wz-ov .wz-ss button:hover{background:#edf0f5}#wz-ov .wz-ss i{font-style:normal;width:22px;height:22px;border-radius:50%;background:#dfe4ec;color:#3d4552;display:grid;place-items:center;font-size:13px;font-weight:650}#wz-ov .wz-ss .on{background:#e8effb;color:#1f57b8;font-weight:650}#wz-ov .wz-ss .on i{background:var(--wa);color:#fff}
#wz-ov .wz-hb{height:38px;padding:0 14px;border:1px solid #cfd5df;background:#fff;color:#1d232c;font:600 14px Inter,system-ui,sans-serif;border-radius:10px;transform:none!important}#wz-ov .wz-hb:hover{background:#f3f6fa;border-color:#aeb8c7}#wz-ov .wz-hb.on{background:#e8effb;border-color:var(--wa);color:#1f57b8}#wz-ov .wz-hb em,#wz-ov .wz-hb.on em{background:#e3e8f0;color:#3d4552;font-size:12px}
#wz-ov .wz-mw{position:relative}#wz-ov .wz-mn{position:absolute;right:0;top:44px;z-index:40;background:#fff;border:1px solid var(--wzl);border-radius:12px;box-shadow:0 14px 36px rgba(20,30,50,.24);padding:6px;min-width:250px}#wz-ov .wz-mn button{display:flex;align-items:center;gap:10px;width:100%;height:38px;padding:0 10px;border:0;border-radius:8px;background:none;font:inherit;color:inherit;cursor:pointer;text-align:left}#wz-ov .wz-mn button:hover{background:#f0f3f8}#wz-ov .wz-mn svg{color:var(--wzm)}#wz-ov .wz-mn kbd{margin-left:auto;font:inherit;font-size:12px;color:var(--wzm)}#wz-ov .wz-mn small{display:block;color:var(--wzm);font-size:12px;padding:7px 10px 4px;border-top:1px solid var(--wzl);margin-top:4px}
#wz-ov .wz-ft{align-items:center;justify-content:flex-start;gap:20px;height:66px;padding:0 22px;flex:none;background:#fff}#wz-ov .wz-ft .nf{color:var(--wzm)}#wz-ov .wz-ft .nf b{color:#1d232c;font-size:16px;font-variant-numeric:tabular-nums}#wz-ov .wz-ft .wn{background:#fdf1d6;color:#7a4b00;border-radius:9px;padding:7px 12px;font-weight:600}#wz-ov .wz-ft .wz-b+.wz-b{margin-left:-8px}
#wz-ov .wz-b,#wz-cmp .wz-b{min-height:40px;border-radius:10px;border:1px solid #cfd5df;box-shadow:none;padding:0 18px;font-weight:600;font-size:14px}#wz-ov .wz-b.p,#wz-ov .wz-b.p:hover:not(:disabled),#wz-cmp .wz-b.p{background:#2563cf;border-color:#2563cf;box-shadow:none;color:#fff}#wz-ov .wz-b.p:hover:not(:disabled),#wz-cmp .wz-b.p:hover{filter:brightness(1.07)}#wz-ov .wz-ft .wz-b{min-height:44px;font-size:15px;padding:0 24px}
#wz-ov .wz-bd{padding:0;min-height:0}#wz-ov .wz-bd:not(.g2):has(>.wz-rv),#wz-ov .wz-bd:has(>.wz-n){padding:16px 22px}#wz-ov .wz-bd.g2{display:flex;overflow:hidden}
#wz-ov .wz-g1{display:grid;grid-template-columns:minmax(0,1fr) 340px;grid-template-rows:auto 1fr;min-height:100%}#wz-ov .wz-tb1{grid-row:1/3;padding:6px 26px 26px 22px;min-width:0}#wz-ov .wz-s1,#wz-ov .wz-s2{background:var(--wzs);border-left:1px solid var(--wzl);padding:0 20px}#wz-ov .wz-s1{padding-top:18px}#wz-ov .wz-s2{padding-bottom:20px}
#wz-ov .wz-gh2{display:flex;align-items:baseline;gap:10px;padding:16px 0 6px;font-size:15px}#wz-ov .wz-gh2 b{font-weight:700}#wz-ov .wz-gh2 small{font-size:13px;color:var(--wzm)}#wz-ov .wz-gh2>.wz-lk{margin-left:auto}#wz-ov .wz-lk{position:relative;border:0;background:none;font:600 13px Inter,system-ui,sans-serif;color:#1f57b8;cursor:pointer;padding:4px 0}#wz-ov .wz-lk:hover{text-decoration:underline}#wz-ov .wz-lk select{all:unset;position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}
#wz-ov .wz-r{display:grid;grid-template-columns:minmax(0,1fr) 118px auto auto auto 38px;align-items:center;gap:14px;min-height:44px;border-top:1px solid #edf0f4}#wz-ov .wz-r .n{display:flex;align-items:center;gap:10px;font-weight:550;min-width:0}#wz-ov .wz-r .n>i{width:10px;height:10px;border-radius:50%;flex:none}#wz-ov .wz-r .n>div{flex:1;min-width:0}#wz-ov .wz-r .n small{display:none}#wz-ov .wz-r .n input{width:100%;max-width:420px;height:34px;box-sizing:border-box}#wz-ov .wz-r .av{color:var(--wzm);font-size:13px}#wz-ov .wz-r .av span{color:#7a4b00}#wz-ov .wz-r.off .n,#wz-ov .wz-r.off .av,#wz-ov .wz-r.off .wz-stp,#wz-ov .wz-r.off .wz-dy{opacity:.5}
#wz-ov .wz-stp{display:inline-flex;align-items:center;height:34px;border:1px solid #cfd5df;border-radius:9px;background:#fff;overflow:hidden;flex:none}#wz-ov .wz-stp button{width:32px;height:100%;border:0;background:none;font-size:17px;color:#4a5260;cursor:pointer;padding:0}#wz-ov .wz-stp button:hover{background:#edf2fb;color:#1f57b8}#wz-ov .wz-stp input{width:38px;border:0;background:none;text-align:right;font:650 14px Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;color:inherit;padding:0}#wz-ov .wz-stp u{text-decoration:none;padding:0 6px 0 4px;color:var(--wzm)}#wz-ov .wz-stp:focus-within{border-color:var(--wa);box-shadow:0 0 0 2px #2563cf33}
#wz-ov .wz-dy{gap:4px}#wz-ov .wz-dy u{width:32px;height:28px;border-radius:7px;font-size:12.5px;font-weight:600;background:#f1f3f6;color:#7c8492}#wz-ov .wz-dy u.on{background:#dde8fb;color:#1f57b8}#wz-ov .wz-dy u:hover{box-shadow:inset 0 0 0 1px #9db8e8}
#wz-ov .wz-tgl{width:36px;height:21px;border-radius:11px;border:0;background:#c5ccd7;position:relative;cursor:pointer;padding:0;transition:background .15s}#wz-ov .wz-tgl::after{content:"";position:absolute;left:2px;top:2px;width:17px;height:17px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0003;transition:transform .15s}#wz-ov .wz-tgl[aria-checked=true]{background:var(--wa)}#wz-ov .wz-tgl[aria-checked=true]::after{transform:translateX(15px)}#wz-ov .wz-em{color:var(--wzm);padding:8px 0 12px;border-top:1px solid #edf0f4}
#wz-ov .big{font-size:16px;color:var(--wzm)}#wz-ov .big b{font-size:32px;font-weight:750;letter-spacing:-.5px;color:#1d232c;font-variant-numeric:tabular-nums}#wz-ov .big.bad b,#wz-ov .kv.bad b{color:#c4262e}#wz-ov .wz-sg2{display:flex;height:14px;border-radius:7px;overflow:hidden;background:#dde2ea;margin:10px 0 8px;gap:1px}#wz-ov .kv{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:42px;border-top:1px solid var(--wzl)}#wz-ov .wz-s1 .kv{border-top:0}#wz-ov .kv b{font-variant-numeric:tabular-nums;white-space:nowrap}
#wz-ov .wz-s2 h4,#wz-ov .wz-pl h4{margin:18px 0 8px;font-size:14px;font-weight:650;display:flex;align-items:center;gap:7px}#wz-ov .wz-hn{margin:7px 0 0;font-size:13px;color:var(--wzm);line-height:1.4}#wz-ov .wz-hn.am{color:#7a4b00;background:#fdf1d6;border-radius:9px;padding:8px 11px}
#wz-ov .wz-wd{display:flex;gap:6px}#wz-ov .wz-wd button{flex:1;height:46px;border-radius:10px;border:1px dashed #b5bfcd;background:#fff;font:600 13.5px/1.15 Inter,system-ui,sans-serif;color:#7c8492;cursor:pointer;padding:0}#wz-ov .wz-wd button small{display:block;font-size:12px;font-weight:500}#wz-ov .wz-wd button.on{background:#dde8fb;border:1px solid transparent;color:#1f57b8}#wz-ov .wz-wd button:hover:not(:disabled){border-color:var(--wa)}#wz-ov .wz-wd button:disabled{opacity:.5;cursor:default}
#wz-ov .wz-hs{display:flex;align-items:center;justify-content:space-between;width:100%;height:38px;border:1px solid #cfd5df;border-radius:10px;background:#fff;padding:0 12px;font:inherit;color:inherit;cursor:pointer}#wz-ov .wz-hs svg{transition:transform .18s;color:var(--wzm)}#wz-ov .wz-hs.on svg{transform:rotate(180deg)}#wz-ov .wz-pr{display:flex;align-items:center;gap:5px;margin:10px 0 6px;color:var(--wzm);font-size:13px}#wz-ov .wz-pr button{width:38px;height:32px;border-radius:8px;border:1px solid #cfd5df;background:#fff;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;color:#1d232c}#wz-ov .wz-pr button.on{background:var(--wa);border-color:var(--wa);color:#fff}#wz-ov .wz-pr span{margin-left:5px}#wz-ov .wz-hw2 label{display:flex;align-items:center;gap:9px;height:32px;border-top:1px solid var(--wzl);cursor:pointer;font-size:13.5px}#wz-ov .wz-hw2 label b{margin-left:auto;font-weight:600}#wz-ov .wz-hw2 label.off{color:var(--wzm)}#wz-ov .wz-hw2 label.off b{font-weight:500}#wz-ov .wz-hw2 input{width:16px;height:16px;margin:0;accent-color:#2563cf}
#wz-ov .wz-pl{width:290px;flex:none;border-right:1px solid var(--wzl);background:var(--wzs);padding:0 14px 16px;overflow:auto;box-sizing:border-box}#wz-ov .wz-pl>h4{margin-top:14px}#wz-ov .wz-pl h4 em{font-style:normal;background:#fbe6bd;color:#7a4b00;border-radius:9px;padding:1px 8px;font-size:12.5px}#wz-ov .wz-pl h4 .wz-lk{margin-left:auto;padding:0}
#wz-ov .wz-wc{background:#fff;border:1px solid #d9dee7;border-radius:10px;padding:9px 6px 5px 11px;margin-bottom:7px;cursor:grab;box-shadow:0 1px 2px #0000000d;user-select:none;touch-action:manipulation}#wz-ov .wz-wc:hover{border-color:#8fb0ea}#wz-ov .wz-wc.dg{opacity:.45}#wz-ov .wz-wc b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-weight:550;line-height:1.3;padding-right:5px}#wz-ov .wz-wc div{display:flex;align-items:center;gap:2px;margin-top:2px}#wz-ov .wz-wc small{flex:1;font-size:12.5px;color:var(--wzm)}#wz-ov small.rd{color:#c4262e!important;font-weight:600}#wz-ov small.am{color:#8a5600!important}#wz-ov .wz-wc input{width:64px;height:28px;box-sizing:border-box;border:1px solid transparent;border-radius:7px;background:none;text-align:right;font:600 13px Inter,system-ui,sans-serif;color:#1d232c;padding:0 6px}#wz-ov .wz-wc input:hover,#wz-ov .wz-wc input:focus{border-color:#cfd5df;background:#fff}#wz-ov .wz-wc .wz-ibt{width:28px;height:28px;color:#7c8492}#wz-ov .wz-wc .wz-ibt svg{width:15px;height:15px}
#wz-ov .wz-rh2{display:none}#wz-ov .wz-rs3 .wz-in{width:100%;height:36px;box-sizing:border-box;margin-bottom:4px}#wz-ov .wz-rs3 textarea.wz-in{height:auto}#wz-ov .wz-rs3 .wz-b{width:100%;margin:2px 0 10px;padding:0 8px;font-size:13px}#wz-ov .wz-li{display:flex;align-items:center;gap:8px;width:100%;border:0;border-top:1px solid var(--wzl);background:none;font:inherit;font-size:13.5px;color:#343b46;text-align:left;padding:8px 2px;cursor:pointer}#wz-ov .wz-li:first-child{border-top:0}#wz-ov .wz-li span{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.3}#wz-ov .wz-li small{display:block;font-size:12.5px;color:var(--wzm)}#wz-ov .wz-li svg{color:#1f57b8;flex:none}#wz-ov .wz-li:hover{background:#e9eff9}
#wz-ov .wz-dbt{width:100%;margin-top:14px;height:38px;border:1px solid #ecc67a;border-radius:10px;background:#fdf1d6;color:#7a4b00;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}
#wz-ov .wz-pp .wz-bt .wz-b{padding:9px 16px;line-height:1.3;justify-content:flex-start}#wz-ov .wz-sl2.m b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#wz-ov .wz-sl2.m>svg{float:left;margin-top:2px}#wz-ov .wz-gs{position:relative;isolation:isolate;flex:1;min-width:0;overflow:auto;padding:0 14px 0 4px}#wz-ov .wz-bn,#wz-cmp .wz-bn{background:#fdf1d6;color:#7a4b00;border-radius:9px;padding:8px 12px;margin:10px 0 2px 10px;font-weight:550;line-height:1.4}#wz-cmp .wz-bn{margin:0 0 10px}#wz-ov .wz-bn.bad,#wz-cmp .wz-bn.bad{background:#fdeaea;color:#a51d24}
#wz-ov .wz-g{grid-template-columns:46px repeat(5,minmax(0,1fr))}#wz-ov .nar .wz-g,#wz-ov .wz-m.nar .wz-g{grid-template-columns:46px minmax(0,1fr)}#wz-ov .wz-gt{margin-top:52px}#wz-ov .wz-gt span{font-size:12px;color:var(--wzm);right:7px;transform:translateY(-50%);font-variant-numeric:tabular-nums}#wz-ov .wz-gc{border-left:1px solid var(--wzl)}#wz-ov .wz-gh{position:sticky;top:0;z-index:9;background:#fff;height:52px;box-sizing:border-box;padding:9px 9px 0;display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:space-between;font-size:12.5px;font-weight:500;color:var(--wzm);text-align:left;font-variant-numeric:tabular-nums}#wz-ov .wz-gh b{font-size:14px;color:#1d232c;font-weight:700}#wz-ov .wz-gc.tdy .wz-gh b{color:#1f57b8}#wz-ov .wz-gh u{flex:0 0 100%;height:5px;border-radius:3px;background:#e3e7ee;margin-top:6px;overflow:hidden;text-decoration:none}#wz-ov .wz-gh u i{display:block;height:100%;border-radius:3px;background:#2a9d62;transition:width .25s}
#wz-ov .wz-gb{cursor:cell;background:repeating-linear-gradient(to bottom,#e8ecf2 0 1px,transparent 1px var(--hp))}#wz-ov .wz-gc.off .wz-gb{background:repeating-linear-gradient(-45deg,#f4f6f9 0 8px,#fafbfc 8px 16px)}
#wz-ov .wz-bz{left:0;right:0;border-radius:0;padding:0;display:grid;place-items:center;font-size:12px;color:#5f6876;background:repeating-linear-gradient(-45deg,#f0f2f6 0 6px,#f8f9fb 6px 12px)}#wz-ov .wz-bz.fr{border:0;margin:0 3px;border-radius:6px;background:repeating-linear-gradient(135deg,rgba(37,99,207,.13) 0 6px,rgba(37,99,207,.04) 6px 12px)!important}#wz-ov .wz-bz.fr span{color:#2b4f8f}
#wz-ov .wz-fre{position:absolute;left:3px;right:4px;border:1.5px dashed #b5bfcd;border-radius:7px;background:#fff;color:#5b6472;font-size:12.5px;display:grid;place-items:center;overflow:hidden;box-sizing:border-box;cursor:pointer}#wz-ov .wz-fre:hover{border-color:var(--wa);color:#1f57b8;background:#f4f8ff}
#wz-ov .wz-sl2{left:3px;right:4px;box-sizing:border-box;border:0;border-left:4px solid var(--c);border-radius:6px;background:color-mix(in srgb,var(--c) 17%,#fff);color:#1d232c;font-size:13px;line-height:1.25;padding:4px 7px;white-space:normal;text-shadow:none}#wz-ov .wz-sl2 b{font-weight:600;overflow-wrap:anywhere}#wz-ov .wz-sl2 small{display:block;font-size:12px;color:#444c58;font-variant-numeric:tabular-nums}#wz-ov .wz-sl2:hover{box-shadow:0 0 0 1.5px var(--c);z-index:4}#wz-ov .wz-sl2.s{display:flex;align-items:center;gap:6px;padding:0 7px;font-size:12.5px;white-space:nowrap}#wz-ov .wz-sl2.s b{overflow:hidden;text-overflow:ellipsis}#wz-ov .wz-sl2.xs{font-size:12px;line-height:14px}#wz-ov .wz-sl2.s small{margin-left:auto;flex:none}#wz-ov .wz-sl2.xs small{display:none}#wz-ov .wz-sl2>svg,#wz-ov .wz-sl2 .hw svg{display:inline-block;width:13px;height:13px;vertical-align:-2px;margin-right:4px;flex:none;color:#4a5260}#wz-ov .wz-sl2.s>svg{margin:0}#wz-ov .wz-sl2 em{top:3px;right:3px;width:22px;height:22px;display:grid;place-items:center;border-radius:6px;background:#fff;color:#4a5260;z-index:3}#wz-ov .wz-sl2.s em{top:50%;transform:translateY(-50%);height:min(22px,100%)}#wz-ov .wz-sl2 em svg{width:14px;height:14px}#wz-ov .wz-sl2:hover em{opacity:1}#wz-ov .wz-rh::after{background:var(--c)}#wz-ov .wz-sl2.xs .wz-rh{height:4px}#wz-ov .wz-sl2 .rmt{font-size:12px;background:none;padding:0}
#wz-ov .wz-sl2.lk{background:#eceff3;border-left-color:#b9c1cd;color:#5b6472;filter:none;opacity:1}#wz-ov .wz-sl2.ov{outline:2px solid #d3212b!important;outline-offset:-2px;box-shadow:none;animation:none}#wz-ov .wz-sl2.ov::before{content:none}#wz-ov .wz-sl2.rz{box-shadow:0 0 0 2px var(--c)}#wz-ov .wz-gst{position:absolute;left:3px;right:4px;border:2px dashed #2563cf;background:#e3ecfccc;border-radius:7px;padding:2px 7px;font-size:12.5px;font-weight:600;color:#1f57b8;overflow:hidden;box-sizing:border-box;pointer-events:none;z-index:8}body.wz-dgg,body.wz-dgg *{cursor:grabbing!important;user-select:none!important}
#wz-ov .wz-pn{margin:12px 0 0;background:#e8effb;color:#1f3f7a;font-size:13.5px}#wz-ov .wz-cm{padding:6px;border-radius:12px}#wz-ov .wz-ci{font-size:14px;padding:8px 11px}#wz-ov .wz-ci.sep{border-radius:0 0 6px 6px}
@media(max-width:1500px){#wz-ov .wz-r{grid-template-columns:minmax(0,1fr) auto auto auto 38px;min-height:50px}#wz-ov .wz-r .av{display:none}#wz-ov .wz-r .n small{display:block;font-weight:500;font-size:12.5px;color:var(--wzm)}#wz-ov .wz-r .n small .mo{display:none}}
@media(max-width:1240px){#wz-ov .wz-pl{width:250px}#wz-ov .wz-g1{grid-template-columns:minmax(0,1fr) 300px}#wz-ov .wz-r{grid-template-columns:minmax(0,1fr) auto auto auto 38px;gap:10px}#wz-ov .wz-r .av{display:none}#wz-ov .wz-r .n small{display:block;font-weight:500;font-size:12.5px;color:var(--wzm)}#wz-ov .wz-r .n small .mo{display:none}#wz-ov .wz-r{min-height:50px}}
@media(max-width:759px){#wz-ov .wz-m{width:100vw;height:100dvh;max-height:none;border-radius:0}#wz-ov .wz-hdr{height:58px;padding:0 8px 0 6px;gap:4px}#wz-ov .wz-hdr h2{font-size:18px;white-space:normal;margin:0}#wz-ov .wz-hdr h2 small{font-size:13px}#wz-ov .wz-ibt{width:44px;height:44px}#wz-ov .wz-mn button{height:46px;font-size:16px}#wz-ov .wz-mn kbd{display:none}
#wz-ov .wz-bd:not(.g2){background:#fff}#wz-ov .wz-g1{display:flex;flex-direction:column}#wz-ov .wz-s1{order:0;position:sticky;top:0;z-index:5;border:0;border-bottom:1px solid var(--wzl);padding:10px 16px 6px}#wz-ov .wz-tb1{order:1;padding:0 16px 8px}#wz-ov .wz-s2{order:2;border:0;border-top:1px solid var(--wzl);padding:6px 16px 24px}#wz-ov .big{font-size:16px}#wz-ov .big b{font-size:26px}#wz-ov .wz-sg2{margin:4px 0 0}#wz-ov .wz-s1 .kv{min-height:34px}#wz-ov .kv{font-size:16px;min-height:50px}#wz-ov .wz-s2 h4,#wz-ov .wz-pl h4{font-size:16px}#wz-ov .wz-hn{font-size:14px}#wz-ov .wz-gh2{font-size:17px}#wz-ov .wz-gh2 small{font-size:14px;flex:1}#wz-ov .wz-lk{font-size:15px;padding:8px 0;white-space:nowrap}
#wz-ov .wz-r{grid-template-columns:minmax(0,1fr) auto;gap:8px 10px;min-height:62px;padding:6px 0;box-sizing:border-box}#wz-ov .wz-r .n{font-size:16px;line-height:1.25;min-height:44px;cursor:pointer}#wz-ov .wz-r .n small{display:block;font-size:14px;font-weight:500;color:var(--wzm)}#wz-ov .wz-r .n small .mo{display:inline}#wz-ov .wz-r .n input{height:44px;font-size:16px}#wz-ov .wz-r .av{display:none}#wz-ov .wz-stp{height:44px}#wz-ov .wz-stp button{width:42px;font-size:20px}#wz-ov .wz-stp input{font-size:16px;width:40px}#wz-ov .wz-r .wz-dy{display:none;grid-column:1}#wz-ov .wz-r .wz-ho{display:none;grid-column:1/-1}#wz-ov .wz-r.op .wz-ho{display:flex}#wz-ov .wz-ho button{flex:1;height:40px;font-size:15px}#wz-ov .wz-r.op .wz-dy{display:flex}#wz-ov .wz-dy u{width:auto;flex:1;height:42px;font-size:14px}#wz-ov .wz-tgl{width:50px;height:30px;border-radius:15px;justify-self:end}#wz-ov .wz-tgl::after{width:26px;height:26px}#wz-ov .wz-tgl[aria-checked=true]::after{transform:translateX(20px)}#wz-ov .wz-r:not(.off):not(.op) .wz-tgl,#wz-ov .wz-r:not(.op) .wz-ibt{display:none}#wz-ov .wz-r .wz-ibt{justify-self:end}#wz-ov .wz-r.off .wz-stp,#wz-ov .wz-r.off .wz-dy{display:none}#wz-ov .wz-wd button{height:52px;font-size:15px}#wz-ov .wz-wd button small{font-size:13px}#wz-ov .wz-hs{height:46px;font-size:16px}#wz-ov .wz-pr button{width:46px;height:44px}#wz-ov .wz-pr{font-size:14px}#wz-ov .wz-hw2 label{height:44px;font-size:16px}#wz-ov .wz-hw2 input{width:20px;height:20px}
#wz-ov .wz-ft{height:auto;min-height:66px;padding:9px 14px calc(9px + env(safe-area-inset-bottom));gap:10px}#wz-ov .wz-ft .nf,#wz-ov .wz-ft .wn,#wz-ov .wz-ft .sp,#wz-ov .wz-ft [data-z=back]{display:none}#wz-ov .wz-ft .wz-b{flex:1!important;min-height:48px;font-size:16px;margin:0!important}
#wz-ov .wz-bd.g2{flex-direction:column-reverse}#wz-ov .wz-gs{padding:0 10px 0 0}#wz-ov .wz-dt2{display:flex;gap:6px;padding:10px 0 4px 10px;position:sticky;top:0;background:#fff;z-index:10}#wz-ov .wz-dt2 button{flex:1;height:44px;border:0;border-radius:11px;background:#edf0f5;color:#3d4552;font:600 14.5px Inter,system-ui,sans-serif;padding:0;position:relative}#wz-ov .wz-dt2 .of{color:#7c8492;background:#f6f7f9}#wz-ov .wz-dt2 .on{background:var(--wa);color:#fff}#wz-ov .wz-dt2 i{position:absolute;right:5px;top:5px;width:8px;height:8px;border-radius:50%;background:#d3212b;box-shadow:0 0 0 2px #fff}#wz-ov .wz-gh{position:static;height:34px;padding-top:6px;flex-wrap:nowrap;align-items:center;gap:12px;font-size:14px}#wz-ov .wz-gh u{flex:1;margin:0}#wz-ov .wz-gt{margin-top:34px}#wz-ov .wz-gt span{font-size:13px}#wz-ov .wz-sl2{font-size:15px}#wz-ov .wz-sl2.s{font-size:14px}#wz-ov .wz-sl2.xs{font-size:12.5px}#wz-ov .wz-sl2 small{font-size:13px}#wz-ov .wz-sl2 em{display:none}#wz-ov .wz-fre{font-size:14px}
#wz-ov .wz-pl{width:auto;max-height:46%;border:0;border-top:1px solid var(--wzl);padding:0 12px 8px}#wz-ov .wz-pl>h4{margin:9px 0 7px}#wz-ov .wz-pl>p{margin:0 0 4px}#wz-ov .wz-wcs{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -12px;padding:0 12px}#wz-ov .wz-wc{flex:0 0 210px;margin:0 0 6px}#wz-ov .wz-wc b{font-size:15px;-webkit-line-clamp:2}#wz-ov .wz-wc small{font-size:13.5px}#wz-ov .wz-wc input{height:40px;font-size:16px}#wz-ov .wz-wc .wz-ibt{width:40px;height:40px}#wz-ov .wz-rh2{display:flex;align-items:center;justify-content:center;gap:5px;width:100%;height:42px;border:0;background:none;font:600 15px Inter,system-ui,sans-serif;color:#1f57b8}#wz-ov .wz-rs2.op .wz-rh2 svg{transform:rotate(180deg)}#wz-ov .wz-rs2 h4{margin:0 0 8px}#wz-ov .wz-rs2:not(.op) h4,#wz-ov .wz-rs2:not(.op) .wz-rs3{display:none}#wz-ov .wz-rs3 .wz-in{height:44px;font-size:16px}#wz-ov .wz-li{font-size:16px;min-height:46px}#wz-ov .wz-li small{font-size:13.5px}#wz-ov .wz-ci{padding:12px;font-size:16px}}
#wz-cmp .wz-t td:nth-child(n+2){white-space:nowrap}#wz-cmp .wz-t th{font-size:12px}@media(max-width:759px){#wz-cmp .wz-cmpc{padding:18px 16px}#wz-cmp .wz-bt .wz-b{flex:1 1 100%;height:48px;font-size:16px}#wz-cmp .wz-bt .p{order:-1}#wz-ov .wz-pp .wz-in,#wz-ov .wz-pmc .wz-in{font-size:16px}}
#wz-ov .wz-wn{display:inline-flex;align-items:center;gap:2px}#wz-ov .wz-wn b{min-width:118px;text-align:center;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}#wz-ov .wz-wn button:disabled{opacity:.3;cursor:default;background:none}
#wz-ov .wz-g.d7 .wz-sl2.s small{display:none}#wz-ov .wz-ft .nf,#wz-ov .wz-ft .wn{white-space:nowrap}#wz-ov .wz-g.d7 .wz-gh{flex-wrap:wrap}#wz-ov .wz-g.d7 .wz-gh span{white-space:nowrap}#wz-ov .wz-g.d7{grid-template-columns:46px repeat(7,minmax(0,1fr))}#wz-ov .wz-gh u i.pb{background:#4c9a48}#wz-ov .wz-fre.pf{border-color:#a5cba2;background:#fbfdfb}#wz-ov .wz-fre.pf:hover{border-color:#4c9a48;color:#2c6e29;background:#f2f9f1}#wz-ov .wz-pt.dn b{text-decoration:line-through}#wz-ov .wz-gc.dt .wz-gb{box-shadow:inset 0 0 0 2px #8fb0ea}
#wz-ov .wz-p1{display:grid;grid-template-columns:minmax(0,1fr) auto 76px 38px;align-items:center;gap:14px;min-height:46px;border-top:1px solid #edf0f4}#wz-ov .wz-p1 .n{display:flex;align-items:center;gap:10px;font-weight:550;min-width:0}#wz-ov .wz-p1 .n>i{width:10px;height:10px;border-radius:50%;flex:none}#wz-ov .wz-p1 .n>div{min-width:0;overflow-wrap:anywhere}#wz-ov .wz-p1 small{display:block;font-size:12.5px;font-weight:500;color:var(--wzm)}#wz-ov .wz-p1 .av{font-size:13px;color:#2c6e29;font-weight:600;white-space:nowrap}#wz-ov .wz-p1>input{width:100%;height:34px;box-sizing:border-box;border:1px solid #cfd5df;border-radius:9px;background:#fff;text-align:right;font:650 14px Inter,system-ui,sans-serif;color:inherit;padding:0 10px}
#wz-ov small i,#wz-ov .wz-pe p i{font-style:normal}#wz-ov .wz-pe .wz-bt{flex-direction:row;flex-wrap:wrap;gap:8px}#wz-ov .wz-pe p i.rd{color:#c4262e}#wz-ov .wz-pe p i.am{color:#8a5600}#wz-ov small i.rd{color:#c4262e;font-weight:600}#wz-ov small i.am{color:#8a5600}#wz-ov .wz-tb1 .wz-pk1{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:8px;background:var(--wzs);border:1px solid var(--wzl);border-radius:12px;padding:12px;margin:8px 0}#wz-ov .wz-pk1 .wz-in{width:100%;height:36px;box-sizing:border-box}#wz-ov .wz-tb1 #wz-prest{grid-column:1/-1;max-height:270px;overflow:auto}#wz-ov .wz-pl .wz-pk1 .wz-in,#wz-ov .pk-c .wz-pk1 .wz-in{margin-bottom:6px}#wz-ov .pk-c #wz-prest{max-height:46vh;overflow:auto}#wz-ov .wz-li.nw1 span{color:#1f57b8;font-weight:600}
#wz-ov .wz-pw{display:flex;align-items:center;gap:6px;min-height:42px;border-top:1px solid var(--wzl)}#wz-ov .wz-pw span{flex:1}#wz-ov .wz-pw i{font-style:normal;color:var(--wzm)}#wz-ov .wz-pw .wz-in,#wz-ov .wz-rs3 .wz-pw .wz-in{width:62px;height:34px;box-sizing:border-box;text-align:center;font-weight:600;margin:0;padding:0 4px}
#wz-ov .wz-pe{width:min(470px,94vw);box-sizing:border-box}#wz-ov .wz-pe .wz-wd{margin:12px 0}#wz-ov .wz-pfn{display:block;margin-top:12px;font-size:13px;color:var(--wzm)}#wz-ov .wz-pfn input{display:block;width:100%;height:40px;box-sizing:border-box;margin-top:4px;font-size:15px;font-weight:600}#wz-ov .wz-tb1 .wz-hbl{font-size:14px;font-weight:550;color:inherit;border-top:1px solid #edf0f4;padding:6px 10px 6px 20px}#wz-ov .wz-hbl small{font-weight:500}#wz-ov .wz-hbl svg{width:15px;height:15px}#wz-ov .wz-phl{display:flex;align-items:center;gap:7px;margin-top:8px}#wz-ov .wz-phl svg{width:15px;height:15px}#wz-ov .wz-hab{border-left-style:dashed}#wz-ov .wz-pf{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}#wz-ov .wz-pf label{font-size:13px;color:var(--wzm)}#wz-ov .wz-pf input{display:block;width:100%;height:40px;box-sizing:border-box;margin-top:4px;font-size:15px;font-weight:600}#wz-ov .wz-ft .wz-ntt{font-size:13px}
@media(max-width:1500px){#wz-ov .wz-ft .wz-ntt{display:none}}@media(max-width:1300px){#wz-ov .wz-ss button:not(.on) span{display:none}#wz-ov .wz-ss button{padding:0 9px}}
@media(max-width:759px){#wz-ov .wz-dtw{position:sticky;top:0;z-index:10;background:#fff;padding:8px 0 0 10px}#wz-ov .wz-dtw .wz-dt2{position:static;padding:7px 0 4px}#wz-ov .wz-wn{margin-left:auto}#wz-ov .wz-wn b{min-width:0;font-size:14.5px}#wz-ov .wz-dt2 button:has(br){font-size:13px;line-height:1.2}#wz-ov .wz-p1{grid-template-columns:minmax(0,1fr) 76px 44px;gap:8px;min-height:62px}#wz-ov .wz-p1 .n{font-size:16px;line-height:1.25}#wz-ov .wz-p1 small{font-size:14px}#wz-ov .wz-p1 .av{grid-column:1;grid-row:2;padding:0 0 8px 20px;font-size:14px}#wz-ov .wz-p1>input{height:44px;font-size:16px}#wz-ov .wz-tb1 .wz-pk1{grid-template-columns:1fr}#wz-ov .wz-pk1 .wz-in{height:46px;font-size:16px}#wz-ov .wz-pw{font-size:16px;min-height:52px}#wz-ov .wz-pw .wz-in,#wz-ov .wz-rs3 .wz-pw .wz-in{width:74px;height:44px;font-size:16px}#wz-ov .wz-pf input,#wz-ov .wz-pfn input{height:46px;font-size:16px}#wz-ov .wz-tb1 .wz-hbl{font-size:16px;padding-left:20px}#wz-ov .wz-hbl small{font-size:14px}#wz-ov .wz-pe .wz-bt .wz-b{flex:1 1 100%;height:48px;font-size:16px;justify-content:center}}
#wz-ov .wz-ho{display:inline-flex;background:#edf0f5;border-radius:9px;padding:2px}#wz-ov .wz-ho button{height:28px;padding:0 9px;border:0;border-radius:7px;background:none;font:600 12.5px Inter,system-ui,sans-serif;color:#5b6472;cursor:pointer;white-space:nowrap}#wz-ov .wz-ho em{align-self:center;font:500 12.5px Inter,system-ui,sans-serif;color:#5b6472;padding:0 8px 0 4px;white-space:nowrap}#wz-ov .wz-ho button:hover{color:#1f57b8}#wz-ov .wz-ho .on{background:#fff;color:#1f57b8;box-shadow:0 1px 2px #0002}#wz-ov .wz-r.off .wz-ho{opacity:.5}#wz-ov .wz-evn{display:flex;align-items:center;gap:14px;margin:12px 0 0}#wz-ov .wz-evn span{flex:1}#wz-ov .wz-evn .wz-lk{flex:none}
#wz-ov .wz-r.wz-tk{grid-template-columns:minmax(0,1fr) 128px 126px}#wz-ov .wz-tk .wz-stp{justify-self:end}#wz-ov .wz-tk .wz-stp input{width:42px}#wz-ov .wz-ck{display:flex;align-items:center;gap:12px;border:0;background:none;font:inherit;color:inherit;text-align:left;padding:8px 0;cursor:pointer;min-width:0}#wz-ov .wz-ck i{flex:none;width:20px;height:20px;box-sizing:border-box;border:1.5px solid #aeb8c7;border-radius:6px;background:#fff;color:#fff;display:grid;place-items:center}#wz-ov .wz-ck:hover i{border-color:var(--wa)}#wz-ov .wz-tk.on .wz-ck i{background:var(--wa);border-color:var(--wa)}#wz-ov .wz-ck i svg{width:14px;height:14px;stroke-width:3}#wz-ov .wz-ck span{min-width:0;overflow-wrap:anywhere;line-height:1.3}#wz-ov .wz-tk.on .wz-ck span{font-weight:600}#wz-ov .wz-tk small{font-size:12.5px;color:var(--wzm)}#wz-ov .wz-ck small{margin-left:9px;font-weight:500}#wz-ov .wz-tkm{display:block;padding:10px 0}#wz-ov .wz-tkq{width:100%;max-width:320px;height:36px;box-sizing:border-box;margin:2px 0 10px}#wz-ov .wz-tkn{display:flex;gap:8px;align-items:flex-start;margin:2px 0 10px}#wz-ov .wz-tkn textarea{flex:1;box-sizing:border-box}#wz-ov .wz-tkn .wz-b{flex:none}#wz-ov .wz-s2 h4 .wz-lk{margin-left:auto;padding:0}#wz-ov .wz-ww{border-top:1px solid var(--wzl);padding:8px 0}#wz-ov .wz-ww>div{display:flex;align-items:center;gap:7px;margin-bottom:7px}#wz-ov .wz-ww .wz-in{width:66px;height:34px;box-sizing:border-box;text-align:center;font-weight:600}#wz-ov .wz-ww .wz-ibt{margin-left:auto}#wz-ov .wz-ww .wz-dy{display:flex}#wz-ov .wz-ww .wz-dy u{flex:1}#wz-ov .kv.am b{color:#8a5600}#wz-ov .wz-s1 .kv{min-height:32px}#wz-ov .wz-s1{padding-bottom:8px}#wz-ov .wz-sl2 .pn{display:inline-block;flex:none;margin-right:5px;padding:0 5px;border-radius:5px;background:color-mix(in srgb,var(--c) 32%,#fff);font-size:12px;font-weight:650;font-variant-numeric:tabular-nums}#wz-ov .wz-sl2.m .pn{float:left}#wz-ov .wz-wc small.nf1{display:block;margin-top:3px}
@media(max-width:759px){#wz-ov .wz-gh2{flex-wrap:wrap;gap:2px 10px}#wz-ov .wz-gh2 small{order:3;flex:1 1 100%}#wz-ov .wz-r.wz-tk{grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:4px 0}#wz-ov .wz-ck{grid-column:1/-1;font-size:16px;min-height:44px;padding:4px 0}#wz-ov .wz-tk:not(.on) .wz-ck{grid-column:1}#wz-ov .wz-tk.on .wz-ck{grid-row:1}#wz-ov .wz-tk.on>small{padding-left:36px}#wz-ov .wz-ck i{width:24px;height:24px}#wz-ov .wz-tk small{font-size:14px}#wz-ov .wz-tk>span:empty{display:none}#wz-ov .wz-tkq,#wz-ov .wz-ww .wz-in{height:44px;font-size:16px;max-width:none}#wz-ov .wz-ww .wz-in{width:80px}#wz-ov .wz-tkn{flex-direction:column}#wz-ov .wz-tkn textarea{width:100%;font-size:16px;flex:none}#wz-ov .wz-tkn .wz-b{width:100%;min-height:46px}#wz-ov .wz-s1 .kv:not(:last-of-type){display:none}}
@media(prefers-reduced-motion:reduce){#wz-ov .wz-tgl::after,#wz-ov .wz-gh u i{transition:none}}`;
  const WZDK = "mytasks_wpwz_draft";
  function wzPersist(open) { if (WZ.np) return; try { if (open === null) { localStorage.removeItem(WZDK); return; } localStorage.setItem(WZDK, JSON.stringify({ open: open !== false, mon: W.mon, st: WZ.st, per: WZ.per, wk: WZ.wk, cats: WZ.cats, rules: WZ.rules, order: WZ.order, ovr: WZ.ovr, skip: WZ.skip, dov: WZ.dov, debt: WZ.debt, pin: WZ.pin, ot: WZ.ot, bd: WZ.bd, rd: WZ.rd, ver: 4, zx: WZ.zx })); } catch (e) {} }
  function wzFitZ() {   // весь рабочий день помещается в окно без прокрутки; крупнее/мельче — через «⋯»
    const gs = document.querySelector("#wz-ov .wz-gs"), g = gs && gs.querySelector(".wz-gb"); if (!g || !WZ.gm) return false;
    const top = g.getBoundingClientRect().top - gs.getBoundingClientRect().top + gs.scrollTop, z = Math.max(narrow() ? 0.95 : WZ.ly !== "w" ? 0.62 : 0.8, Math.min(1.8, (gs.clientHeight - top - 12) / WZ.gm)) * (WZ.zx || 1);
    if (Math.abs(z - WZ.z) < 0.01) return false; WZ.z = z; return true;
  }
  function wzDraw() {
    wzDraw0(); if (!WZ.open || WZ.st !== 6 || WZ.hs) return; const gs = document.querySelector("#wz-ov .wz-gs");
    if (gs && gs.clientHeight < 120) { if (!WZ._rf) WZ._rf = requestAnimationFrame(() => { WZ._rf = 0; if (WZ.open && WZ.st === 6 && !WZ.drag && !WZ.rsz && !WZ.pg && wzFitZ()) wzDraw0(); }); return; }   // окно ещё не разложено браузером
    if (wzFitZ()) wzDraw0();
  }
  window.addEventListener("resize", () => { if (!WZ.open || !document.getElementById("wz-ov")) return; clearTimeout(WZ._rz); WZ._rz = setTimeout(() => { const a = document.activeElement; if (WZ.open && !(a && /INPUT|TEXTAREA/.test(a.tagName) && a.closest("#wz-ov"))) wzDraw(); }, 150); });
  function wzDraw0() { if (WZ.open) wzPersist(); const ov = document.getElementById("wz-ov"); if (!ov) return; const SQ = [".wz-bd", ".wz-gs", ".wz-pl", ".wz-s2", ".wz-tb1", ".wz-wcs", ".wz-pmbd", ".wz-ckm"], sc = WZ._ls === WZ.st ? SQ.map(q => { const e = ov.querySelector(q); return e ? [e.scrollTop, e.scrollLeft] : null; }) : []; ov.innerHTML = wzHTML(); SQ.forEach((q, i) => { const e = sc[i] && ov.querySelector(q); if (e) { e.scrollTop = sc[i][0]; e.scrollLeft = sc[i][1]; } });
    { const cm = ov.querySelector(".wz-cm"); if (cm) { const q = cm.getBoundingClientRect(); if (q.bottom > innerHeight - 8) cm.style.top = Math.max(8, innerHeight - 8 - q.height) + "px"; if (q.right > innerWidth - 8) cm.style.left = Math.max(8, innerWidth - 8 - q.width) + "px"; } }
    const mm = ov.querySelector(".wz-m"); if (mm) { if (!ov.dataset.sh) { ov.dataset.sh = "1"; mm.classList.add("wz-in"); } else if (WZ._ls !== WZ.st) mm.classList.add("wz-sw"); WZ._ls = WZ.st; clearTimeout(WZ._at); WZ._at = setTimeout(() => { const q = document.querySelector("#wz-ov .wz-m"); if (q) q.classList.remove("wz-in", "wz-sw"); }, 900); } }
  function wzOpen(fresh) { hwPull(); if (X.loadPers && X.plm && !X.plm()) X.loadPers(); wzOpen0(fresh); if (WZ.open) { const n0 = WZ.rules.length; if (!revGet(W.mon).revs.length && WZ.ly !== "p" && !WZ.rules.some(wzIsWin)) (PR.wrul || []).filter(wzIsWin).forEach(x => WZ.rules.push(JSON.parse(JSON.stringify(x)))); wzDropBlank(); if (WZ.rules.length !== n0) wzDraw(); } if (WZ.open) setTimeout(() => { wzB24(true); rmLoad(true); }, 60); }
  function wzOpen0(fresh) {
    if (!document.getElementById("wz-css")) { const s = document.createElement("style"); s.id = "wz-css"; s.textContent = wzCSS + wzCSS2 + wzCSS3 + wzCSS4 + wzCSS5 + wzCSS6 + CKECSS; document.head.appendChild(s); }
    let d = null; if (!fresh) { try { d = JSON.parse(localStorage.getItem(WZDK) || "null"); } catch (e) {} if (d && (d.mon !== W.mon || !d.cats)) d = null; }
    if (!d && !fresh) { const rv = revGet(W.mon).revs, lr = rv[rv.length - 1]; if (lr && lr.state) { const o = lr.state; Object.assign(WZ, { cats: o.c, rules: o.r || [], order: o.o || [], ovr: o.v || {}, skip: o.s || {}, dov: o.d || {}, debt: o.g || {}, pin: o.p || {}, ot: o.t || null, rd: o.q || 15, mn: false, di: null, ep: null, cm: null, st: 6, per: lr.per || WZ.per, wk: lr.wk && lr.wk.length === 8 ? lr.wk : [true, true, true, true, false, false, false, false], ed: null, undo: [], redo: [], pt: {}, pp: null, pe: null, ph: null, pq: "", H: null, lay: null, rs: null, hs: false }); WZ.open = true; let ov1 = document.getElementById("wz-ov"); if (!ov1) { ov1 = document.createElement("div"); ov1.id = "wz-ov"; document.body.appendChild(ov1); } wzDraw(); return; } }
    if (d) { Object.assign(WZ, { rs: null, hs: false, cats: d.cats, rules: d.rules || [], order: d.order || [], ovr: d.ovr || {}, skip: d.skip || {}, dov: d.dov || {}, debt: d.debt || {}, pin: d.pin || {}, ot: d.ot || null, ep: null, cm: null, rd: d.rd || 15, mn: false, di: null, st: d.st >= (d.ver >= 2 ? 6 : 5) ? 6 : 1, per: d.per || WZ.per, wk: d.wk && d.wk.length === 8 ? d.wk : [true, true, true, true, false, false, false, false], zx: d.zx || 1, ed: null, undo: [], redo: [], pt: {}, pp: null, pe: null, ph: null, pq: "", H: null, lay: null, bd: d.bd || W.mon }); wzRescale(); if (!(d.ver >= 4) && !revGet(W.mon).revs.length) { WZ.ovr = {}; WZ.cats.forEach(c => { if (!c.cu && !c.ot && !c.cp && !Object.keys(WZ.pin).concat(Object.keys(WZ.dov), Object.keys(WZ.skip)).some(q => q === c.k || q.indexOf(c.k + "|") === 0)) wzDaysIn(c); }); } WZ.open = true; let ov0 = document.getElementById("wz-ov"); if (!ov0) { ov0 = document.createElement("div"); ov0.id = "wz-ov"; document.body.appendChild(ov0); } wzDraw(); return; }
    WZ.rs = null; WZ.pk = null; WZ.hs = false; WZ.debt = {}; WZ.pin = {}; WZ.ep = null; WZ.ct = null; WZ.cm = null; WZ.rules = WZ.rules.filter(r => !r.ev); WZ.dov = {}; WZ.ed = null; WZ.undo = []; WZ.redo = []; WZ.pt = {}; WZ.pp = WZ.pe = WZ.ph = null; WZ.pq = ""; WZ.H = null; WZ.cats = []; WZ.ovr = {}; WZ.skip = {}; WZ.lay = null; WZ.ot = null; WZ.rd = 5; WZ.mn = false; WZ.di = null; WZ.bd = wzFrom(); WZ.st = 1; WZ.wk = [false, false, false, false, false, false, false, false]; wzPer(WZ.per); WZ.H = wzHist();
    WZ.wk = WZ.H.map((w, i) => i < WZ.per && (w.tot - w.unc) >= 15); if (!WZ.wk.some(Boolean)) WZ.wk = WZ.H.map((w, i) => i < WZ.per); wzRulesIn(); wzBuild(); wzSeq(); WZ.open = true;
    let ov = document.getElementById("wz-ov"); if (!ov) { ov = document.createElement("div"); ov.id = "wz-ov"; document.body.appendChild(ov); } wzDraw();
  }
  function wzPer(n) { WZ.per = n; }
  const wzClose = () => { if (WZ.open) wzPersist(false); WZ.np = 0; if (WZ.ly === "p") { WZ.ly = "w"; if (WZ.wm) W.mon = WZ.wm; WZ.wm = null; } WZ.pp = WZ.pe = WZ.ph = null; if (WZ.pch) { WZ.pch = false; setTimeout(render, 0); } WZ.open = false; WZ.rs = null; WZ.hs = false; WZ.ep = null; WZ.ct = null; WZ.cm = null; const o = document.getElementById("wz-ov"); if (o) o.remove(); };
  /* ---- ревизии утверждённых планов недели: user_settings «wp:rev:<понедельник>» + локальная копия ---- */
  const REVD = {}, REVK = m => "wp:rev:" + m, REVL = m => "mytasks_wprev_" + m;
  function revGet(m) { if (!REVD[m]) { try { REVD[m] = JSON.parse(localStorage.getItem(REVL(m)) || "null"); } catch (e) {} if (!REVD[m] || !REVD[m].revs) REVD[m] = { revs: [] }; } return REVD[m]; }
  async function revPush(m) {
    const R = revGet(m); try { localStorage.setItem(REVL(m), JSON.stringify(R)); } catch (e) {}
    const c = sb(); if (!c || !S.user) return false;
    try { const r = await c.from("user_settings").upsert({ user_id: S.user.id, key: REVK(m), data: R, updated_at: nowStr() }, { onConflict: "user_id,key" }); return !r.error; } catch (e) { return false; }
  }
  async function revPull(m) {
    const c = sb(); if (!c || !S.user) return; try { const r = await c.from("user_settings").select("data").eq("user_id", S.user.id).eq("key", REVK(m)).maybeSingle(); if (r.error) return; const d = r.data && r.data.data, loc = revGet(m);
      if (d && d.revs && d.revs.length > loc.revs.length) { REVD[m] = d; try { localStorage.setItem(REVL(m), JSON.stringify(d)); } catch (e) {} } else if (loc.revs.length && (!d || !d.revs || d.revs.length < loc.revs.length)) revPush(m); } catch (e) {}
  }
  const wzFrom = () => { const ds = days(), t = todayISO(); return t > ds[0] ? t : ds[0]; };
  const WZCH = ["срочная задача", "совещание", "не успел", "болезнь", "наверстываю", "списываю", "переношу", "своё"];
  const wzSig = a => a.map(x => [x.day, x.t, x.s, x.m].join("|")).sort().join(";");
  const wzSumOf = a => { const o = {}; a.forEach(x => { const n = String(x.t || "").split("__")[0]; o[n] = (o[n] || 0) + x.m; }); return o; };
  const wzDelta = (a, b) => { const k = Object.keys(Object.assign({}, a, b)), o = []; k.forEach(n => { const d = (b[n] || 0) - (a[n] || 0); if (d) o.push(esc(n) + " <b>" + (d > 0 ? "+" : "−") + wzFh(Math.abs(d)) + "</b>"); }); return o; };
  const wzAt = a => { const d = new Date(a); return isNaN(d) ? String(a) : pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); };
  const wzDL = x => { const d = parseISO(x); return WZD[(d.getDay() + 6) % 7] + " " + d.getDate(); };
  const wzTt = s => { const c = s.k.indexOf("~p") > 0 && WZ.cats.find(x => x.k === s.k && x.pr), n = c && wzPartNo(s.k); return n ? s.t + "__часть " + n[0] + " из " + n[1] : s.t; };   // название части в плане: до «__» — короткое, после — «часть 1 из 3»
  function wzNewSlots() { const L = WZ.lay || wzLayout(), from = wzFrom(), ns = []; days().forEach(d => { if (d < from) return; L.days[d].sl.forEach(s => ns.push({ day: d, t: wzTt(s), cat: s.cat || null, s: s.s, m: s.d, k: s.k, ev: s.ev ? 1 : 0 })); }); return ns; }
  /* долг: план прошедших дней (по последней ревизии) минус рабочий факт тех же дней, по категориям */
  function wzDebt() {
    const from = wzFrom(), ds = days(), rv = revGet(W.mon).revs, pr = rv[rv.length - 1]; if (!pr || from <= ds[0]) return [];
    const plan = {}; pr.slots.filter(x => x.day < from && !x.ev).forEach(x => { const c = catOwn(x.t, x.cat) || x.cat || x.t; plan[c] = (plan[c] || 0) + x.m; });
    const ws = AN.ws; AN.ws = "w"; let rows = []; try { rows = anRows(ds[0], addDays(from, -1)); } finally { AN.ws = ws; }
    const fact = {}; rows.forEach(r => { if (r.cat) fact[r.cat] = (fact[r.cat] || 0) + r.d; });
    return Object.keys(plan).map(c => ({ c, plan: plan[c], fact: fact[c] || 0, owe: plan[c] - (fact[c] || 0) })).filter(x => x.owe >= 15).sort((a, b) => b.owe - a.owe);
  }
  const wzRem = c => { const ds = days(), from = wzFrom(), k = WZ.cats.find(x => x.on && (x.t === c || x.cat === c)); return k ? ds.map((d, i) => i).filter(i => ds[i] >= from && k.days[i] && !dayOff(ds[i])) : []; };
  function wzDebtSet(c, ch) {
    const k = WZ.cats.find(x => x.on && (x.t === c || x.cat === c)), ds = days(), o = WZ.debt[c];
    if (o && o.ch === "catch" && k) ds.forEach(d => { delete WZ.dov[k.k + "|" + d]; });
    const dl = wzDebt().find(x => x.c === c); if (!dl || ch === "keep") { delete WZ.debt[c]; return; }
    if (ch === "catch") { const rem = wzRem(c); if (!k || !rem.length) { toast("Нет оставшихся дней у этой категории — включи ей день на первом шаге"); return; } const per = Math.ceil(dl.owe / rem.length / 15) * 15; rem.forEach(i => { WZ.dov[k.k + "|" + ds[i]] = Math.max(15, wzR15(k.min / (k.days.filter(Boolean).length || 1))) + per; }); }
    WZ.debt[c] = { ch, owe: dl.owe };
  }
  function wzDebtHTML(bare) {
    const L = wzDebt(); if (!L.length) return ""; const B = [["keep", "Не менять"], ["catch", "Наверстать"], ["drop", "Смириться"], ["next", "На след. неделю"]];
    let h = '<div class="wz-debt">' + (bare ? "" : '<div class="wz-hd">Недоделано за прошедшие дни</div>') + '<div class="wz-n">План по ревизии vs факт. По умолчанию ничего не меняется. «Смириться» долг не прячет: в сравнении с ревизией 1 он останется.</div>';
    L.forEach(x => { const cur = (WZ.debt[x.c] || {}).ch || "keep", rem = wzRem(x.c).length; h += '<div class="wz-dr"><b>' + esc(x.c) + '</b> <span class="wz-n">план ' + wzFh(x.plan) + " · сделано " + wzFh(x.fact) + " · долг <b>" + wzFh(x.owe) + "</b>" + (rem ? " · дней впереди " + rem + ", +" + wzFh(Math.ceil(x.owe / rem / 15) * 15) + " в день" : " · впереди дней нет") + '</span><div>' + B.map(b => '<button type="button" class="wz-b' + (cur === b[0] ? " p" : "") + '" data-z="dbt" data-c="' + esc(x.c) + '" data-v="' + b[0] + '">' + b[1] + "</button>").join("") + "</div></div>"; });
    return h + "</div>";
  }
  /* после «Принять план»: что хотел заложить (шаги 2–4) против того, что получилось в сетке после ручных правок */
  function wzCmpData(L) {
    const ds = days(), got = {}, fxm = {}, base = c => WZ.cats.find(q => q.on && !q.ot && !q.cp && wnrm(q.t) === wnrm(c.t));
    ds.forEach(d => L.days[d].sl.forEach(x => {
      if (x.fx) { const c = x.cat && WZ.cats.find(q => q.on && q.min > 0 && !q.ot && !q.cp && wnrm(q.t) === wnrm(x.cat)); if (c) got[c.k] = (got[c.k] || 0) + x.d; else { const n = x.cat || x.t; fxm[n] = (fxm[n] || 0) + x.d; } return; }
      const c = WZ.cats.find(q => q.k === x.k); if (!c || c.ot) return; const b = c.cp ? (base(c) || c) : c; got[b.k] = (got[b.k] || 0) + x.d;
    }));
    const rows = []; WZ.cats.forEach(c => { if (!c.on || c.ot || c.cp || !(c.min > 0)) return; rows.push({ t: c.t, k: c.k, want: wzGm(c), got: got[c.k] || 0 }); });
    const own = k => k.indexOf(OTP) !== 0, ed = { pin: Object.keys(WZ.pin).filter(own).length, dur: Object.keys(WZ.dov).filter(own).length, skip: Object.keys(WZ.skip).length, cp: WZ.cats.filter(c => c.cp && !c.vp).length };
    return { rows, fx: Object.keys(fxm).map(n => ({ t: n, got: fxm[n] })), ed, n: ed.pin + ed.dur + ed.skip + ed.cp, want: rows.reduce((a, r) => a + r.want, 0), got: rows.reduce((a, r) => a + r.got, 0) };
  }
  function wzCmpShow(C, n) {
    const old = document.getElementById("wz-cmp"); if (old) old.remove();
    const dl = m => (m > 0 ? "+" : m < 0 ? "−" : "") + wzFh(Math.abs(m)), D = C.got - C.want;
    let h = '<div class="wz-cmpc" role="dialog" aria-label="Что получилось"><div class="wz-cmph"><b>' + (n == null ? "Проверь перед утверждением" : "План утверждён, ревизия " + n) + '</b><button type="button" class="wz-x" id="wz-cmpx" aria-label="Закрыть">✕</button></div>'; if (n == null) { const Lq = WZ.lay || wzLayout(), wt = wzWait(), W2 = []; if (Lq.clash.length) W2.push(["bad", "Пересекаются: " + wzClashTxt(Lq)]); if (wt.length) W2.push(["", "Останутся без времени (" + wt.length + "): " + wt.slice(0, 4).map(t => "«" + esc(tName(t)) + "»").join(", ") + (wt.length > 4 ? " и другие" : "")]); if (Lq.over.length) W2.push(["", "Не поместилось: " + Lq.over.map(o => esc(o.t) + " (" + WZD[days().indexOf(o.d)] + ")").join(", ")]); h += W2.map(x => '<div class="wz-bn ' + x[0] + '">' + x[1] + "</div>").join(""); }
    h += '<div class="wz-cmps"><span>Заложил <b>' + wzFh(C.want) + '</b></span><span>В плане <b>' + wzFh(C.got) + '</b></span><span class="' + (Math.abs(D) < 20 ? "ok" : "df") + '">' + (Math.abs(D) < 20 ? "совпало" : "разница " + dl(D)) + '</span></div>';
    h += '<div class="wz-cmpe">' + (C.n ? "Ручных правок: <b>" + C.n + "</b>" + " (" + [C.ed.pin ? "время поставлено вручную — " + C.ed.pin : "", C.ed.dur ? "длительность изменена — " + C.ed.dur : "", C.ed.skip ? "убрано из дня — " + C.ed.skip : "", C.ed.cp ? "копий — " + C.ed.cp : ""].filter(Boolean).join(", ") + ")" : "Ручных правок нет: план собрался из того, что ты заложил.") + "</div>";
    h += '<table class="wz-t"><tr><th>Дело<th>Хотел<th>Получилось<th>Разница</tr>';
    C.rows.slice().sort((a, b) => Math.abs(b.got - b.want) - Math.abs(a.got - a.want)).forEach(r => { const d = r.got - r.want, ok = Math.abs(d) < 15; h += '<tr><td><span class="dot" style="background:' + wzCol(r.k) + '"></span>' + esc(r.t) + "<td>" + wzFh(r.want) + "<td><b>" + wzFh(r.got) + '</b><td style="color:' + (ok ? "#1b7a4b" : "#a15c00") + '">' + (ok ? "✓" : dl(d)) + "</tr>"; });
    C.fx.forEach(f => { h += '<tr><td><span class="dot" style="background:#8aa59a"></span>' + esc(f.t) + "<td>—<td><b>" + wzFh(f.got) + "</b><td></tr>"; });
    h += '</table><div class="wz-bt">' + (n == null ? '<button type="button" class="wz-b" id="wz-cmpok">Вернуться к правке</button><button type="button" class="wz-b p" id="wz-cmpgo">Утвердить ' + (revGet(W.mon).revs.length ? "изменения" : "план") + '</button>' : '<button type="button" class="wz-b p" id="wz-cmpok">Понятно</button>') + '</div></div>';
    const d = document.createElement("div"); d.id = "wz-cmp"; d.className = "wz-cmpb"; d.innerHTML = h; document.body.appendChild(d);
    const close = () => { d.remove(); document.removeEventListener("keydown", kd, true); }, kd = ev => { if (ev.key === "Escape") { ev.stopImmediatePropagation(); close(); } };
    d.addEventListener("click", ev => { if (ev.target === d || ev.target.id === "wz-cmpok" || ev.target.id === "wz-cmpx") close(); else if (ev.target.id === "wz-cmpgo") { close(); WZ.clashOk = WZ.npOk = 1; try { wzAccept(); } finally { WZ.clashOk = WZ.npOk = 0; } } }); document.addEventListener("keydown", kd, true);
  }
  function wzOkAnim(n) { try { const d = document.createElement("div"); d.className = "wz-okf"; d.innerHTML = '<svg viewBox="0 0 52 52" width="64" height="64" aria-hidden="true"><circle cx="26" cy="26" r="23" fill="none" stroke="#1baf7a" stroke-width="3"/><path d="M15 27l8 8 15-17" fill="none" stroke="#1baf7a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><b>План утверждён</b><span>ревизия ' + n + '</span>'; document.body.appendChild(d); setTimeout(() => d.remove(), 1700); } catch (e) {} }
  function wzAccept() {
    const L0 = wzLayout(); if (L0.clash.length && !WZ.clashOk) { toast("⛔ В плане есть наложения (" + L0.clash.length + "): " + L0.clash.slice(0, 3).map(c => WZD[days().indexOf(c.d)] + " " + hh(c.s) + " «" + (c.a || "?") + "» × «" + (c.b || "?") + "»").join("; ") + (L0.clash.length > 3 ? "…" : ""), { ms: 12000, buttons: [["Принять всё равно", () => { WZ.clashOk = 1; wzAccept(); WZ.clashOk = 0; }]] }); return; }
    { const rc = rmAll(); if (rc.length) { toast("🚪 Переговорка занята: " + rc.slice(0, 3).map(x => "«" + x.r.n + "» — " + rmShort(x.r.loc) + " " + hh(x.c[0].a) + "–" + hh(x.c[0].b) + " (" + x.c[0].who + ")").join("; ") + ". Выбери другую комнату или время (правый клик → «Переговорка…»)", { ms: 14000 }); WZ.rm = { ri: rc[0].i }; wzDraw(); return; } }
    { const O = wzOt(), T = wzOtTasks(), un = T.list.filter(t => wzOtSel(t, O, T.mine) && !WZ.cats.some(c => c.ot === t.id && c.on)); if (un.length && !WZ.npOk) { toast("📌 Отобрано, но не поставлено в сетку: " + un.length + " — " + un.slice(0, 3).map(t => "«" + tName(t) + "»").join(", ") + (un.length > 3 ? "…" : "") + ". Они останутся без времени.", { ms: 12000, buttons: [["Принять всё равно", () => { WZ.npOk = 1; wzAccept(); WZ.npOk = 0; }]] }); return; } }
    const from = wzFrom(), rv = revGet(W.mon).revs, pr = rv[rv.length - 1], ns = wzNewSlots();
    if (pr && wzSig(ns) === wzSig(pr.slots.filter(x => x.day >= from))) { toast("Ничего не изменилось, утверждать нечего"); return; }
    if (!ns.length && !pr) { toast("Нечего добавлять — слоты не набраны"); return; }
    if (pr) { const all = pr.slots.filter(x => x.day < from).concat(ns), ch = []; Object.keys(WZ.debt).forEach(c => { const i = { catch: 4, drop: 5, next: 6 }[WZ.debt[c].ch]; if (i != null && ch.indexOf(i) < 0) ch.push(i); }); WZ.rs = { chips: ch, text: "", sum: wzSumOf(all) }; return wzDraw(); }
    wzCommit(null);
  }
  function wzCommit(rs) {
    wzPartsFix(); if (WZ.ot) WZ.ot.au = {};   // утверждённое мастер сам больше не переставляет
    const from = wzFrom(), R = revGet(W.mon), pr = R.revs[R.revs.length - 1], L = WZ.lay || wzLayout(), slots = [];
    const B24U = (() => { try { return b24Moved(from); } catch (e) { return []; } })();
    B24U.forEach(it => { const r = it.r, nd = it.from.slice(0, 10); if (r.b24.slice(-10) !== nd) { r.b24 = r.b24.split("@")[0] + "@" + nd + "|" + nd; r.b24o.day = nd; } delete it.r; r.b24o.st = r.st; r.b24o.dur = r.dur; r.loc0 = r.loc; });
    U.lock = true;
    try {
      const old = [];   // прежние плашки (сегодня и дальше): совпавшие по названию и дню остаются теми же задачами (с отметкой «выполнено» и связью с журналом), лишние удаляются
      if (pr) pr.slots.forEach(x => { if (x.day < from) slots.push(x); else if (x.id && S.tasks[x.id]) { if (x.ot) upd(x.id, { plan_start: null }); else old.push(x); } });
      const reuse = {}, isOt = s => s.k.indexOf(OTP) === 0 && s.k.indexOf("~") < 0;
      [(o, s) => o.s === s.s, () => true].forEach(ok => days().forEach(d => { if (d < from) return; L.days[d].sl.forEach((s, i) => { if (isOt(s) || reuse[d + "|" + i]) return; const j = old.findIndex(o => o.day === d && wnrm(o.t) === wnrm(wzTt(s)) && ok(o, s)); if (j >= 0) reuse[d + "|" + i] = old.splice(j, 1)[0].id; }); }));
      old.forEach(o => deleteTask(o.id));
      days().forEach(d => { if (d < from) return; L.days[d].sl.forEach((s, si) => { if (isOt(s)) { const rid = s.k.slice(OTP.length), rt = S.tasks[rid]; if (rt) { upd(rid, { plan_start: isoAt(d, clamp(Math.round(s.s), 0, 1440 - 5)), est_minutes: s.d }); slots.push({ day: d, t: s.t, cat: s.cat || null, s: s.s, m: s.d, k: s.k, ev: 0, id: rid, ot: 1 }); } return; } let t; const ru = reuse[d + "|" + si]; if (ru) { upd(ru, { title: wzTt(s), category: s.cat || null, est_minutes: s.d, plan_start: isoAt(d, clamp(Math.round(s.s), 0, 1440 - 5)) }); t = S.tasks[ru]; } else t = mkQ({ title: wzTt(s), category: s.cat, d: s.d }, d, s.s); slots.push({ day: d, t: wzTt(s), cat: s.cat || null, s: s.s, m: s.d, k: s.k, ev: s.ev ? 1 : 0, id: t && t.id, b24: (s.fx && WZ.rules[s.ri] && WZ.rules[s.ri].b24) || undefined }); }); });
    } finally { U.lock = false; }
    const debt = wzDebt().map(x => ({ c: x.c, plan: x.plan, fact: x.fact, owe: x.owe, ch: (WZ.debt[x.c] || {}).ch || "keep" })), rev = { debt, n: R.revs.length + 1, at: nowStr(), from, reason: rs ? rs.text.trim() : "", chips: rs ? rs.chips.map(i => WZCH[i]) : [], slots, sum: wzSumOf(slots), state: (() => { const o = JSON.parse(wzState()); delete o.pp; delete o.ps; delete o.ph; return o; })(), per: WZ.per, wk: WZ.wk };
    R.revs.push(rev); { const H = R.b24 || (R.b24 = {}); WZ.rules.forEach(r => { if (r.b24) H[r.b24] = 1; }); } wzSave(); WZ.open = false; wzPersist(null); WZ.np = 0; WZ.pch = false; WZ.rs = null; WZ.hs = false; { const o = document.getElementById("wz-ov"); if (o) o.remove(); } wzOkAnim(rev.n);
    revPush(W.mon).then(ok => { if (!ok) toast("План утверждён, но пока только на этом устройстве. В облако отправлю, когда снова откроешь мастер"); }); render();
    if (B24U.length) b24Push(B24U);
  }
  function wzRsHTML() {
    const r = WZ.rs; if (!r) return ""; const R = revGet(W.mon).revs, pr = R[R.length - 1], dl = pr ? wzDelta(pr.sum, r.sum) : [];
    return '<div class="wz-rsb"><div class="wz-rs" role="dialog" aria-label="Причина изменения плана"><b>Ревизия ' + (R.length + 1) + ': почему меняешь план?</b><div class="wz-n" style="margin:4px 0 8px">Действует с ' + wzDL(wzFrom()) + '. ' + (dl.length ? "Изменилось: " + dl.join(", ") + "." : "Часы по категориям те же, поменялось расположение.") + '</div><div class="wz-ch">' + WZCH.map((c, i) => '<span class="wz-chip' + (r.chips.indexOf(i) >= 0 ? " on" : "") + '" data-z="rch" data-i="' + i + '">' + esc(c) + "</span>").join("") + '</div><textarea id="wz-rtx" class="wz-in" rows="3" placeholder="Что случилось, какие проблемы вынудили поменять план (можно пропустить)" style="width:100%;margin:8px 0">' + esc(r.text) + '</textarea><div class="wz-ft" style="padding:0;border:0;background:transparent;justify-content:flex-end;gap:8px"><button type="button" class="wz-b" data-z="rcancel">Отмена</button><button type="button" class="wz-b" data-z="rno">Без причины</button><button type="button" class="wz-b p" data-z="rok">Утвердить ревизию</button></div></div></div>';
  }
  function wzHistHTML() {
    const R = revGet(W.mon).revs; if (!R.length) return '<div class="wz-n">Утверждённых ревизий пока нет.</div>';
    let h = '<div class="wz-n">Все утверждённые версии плана этой недели. Изменения — относительно предыдущей ревизии.</div>';
    R.slice().reverse().forEach(r => { const p = R[r.n - 2], dl = p ? wzDelta(p.sum, r.sum) : wzDelta({}, r.sum), tot = Object.keys(r.sum).reduce((a, k) => a + r.sum[k], 0);
      h += '<div class="wz-rv"><b>Ревизия ' + r.n + "</b> <span class=\"wz-n\">" + esc(wzAt(r.at)) + " · действует с " + wzDL(r.from) + " · всего " + wzFh(tot) + "</span>" + ((r.chips && r.chips.length) || r.reason ? '<div class="wz-rvr">' + (r.chips || []).map(c => '<span class="wz-chip on">' + esc(c) + "</span>").join("") + (r.reason ? " " + esc(r.reason) : "") + "</div>" : (p ? '<div class="wz-n">Причина не указана</div>' : "")) + '<div class="wz-n">' + (dl.length ? dl.join(" · ") : "Часы те же, поменялось расположение") + "</div>" + ((r.debt || []).length ? '<div class="wz-n">Долг на тот момент: ' + r.debt.map(x => esc(x.c) + " " + wzFh(x.owe) + " — " + ({ keep: "не менял", catch: "наверстываю", drop: "смирился", next: "на след. неделю" })[x.ch]).join("; ") + "</div>" : "") + "</div>"; });
    return h;
  }
  function wzMove(k, d, tk, after, one) {
    if (k === tk) return; const L = WZ.lay, ord = (WZ.ovr[d] || WZ.order).slice(); const base = one ? ord : WZ.order.slice(); const from = base.indexOf(k); if (from < 0) return; base.splice(from, 1); let i = base.indexOf(tk); if (i < 0) return; base.splice(after ? i + 1 : i, 0, k);
    if (one) WZ.ovr[d] = base; else { WZ.order = base; WZ.ovr = {}; } wzSave(); wzDraw();
  }
  const wzClick = ev => wzTx(() => wzClick0(ev));
  const wzClick0 = ev => {
    if (WZ.cm && !(ev.target.closest && ev.target.closest(".wz-cm"))) { WZ.cm = null; wzDraw(); return; }
    const el = ev.target.closest("[data-z]"); if (!el || !document.getElementById("wz-ov").contains(el)) { if (ev.target.id === "wz-ov") wzClose(); return; } const z = el.dataset.z, i = +el.dataset.i, c = WZ.cats[i];
    if (z === "hwx") { WZ.hw = null; return wzDraw(); }
    if (z === "hwf") { const f = document.getElementById("wz-hwfile"); if (f) f.click(); return; }
    if (z === "hwi") { hwSync(); WZ.hw.im.splice(+el.dataset.i, 1); return wzDraw(); }
    if (z === "hwS" || z === "hwD") { hwSync(); const H = WZ.hw; if (!H) return; const v = (H.v || "").trim(), empty = z === "hwD" || (!v && !H.im.length), o = HW.d[H.k], chg = empty ? !!o : !o || (o.t || "") !== v || ckStable(o.im || []) !== ckStable(H.im); let ok = true; if (chg) { if (empty) delete HW.d[H.k]; else HW.d[H.k] = { t: v, im: H.im.slice(), at: Date.now() }; ok = hwSaveL(); hwPush(H.k).then(r => { if (!r) toast("На сервер не ушло — сохранено только в этом браузере"); }); } const c2 = ckSaveEd(H); WZ.hw = null; WGH = ""; try { wgDraw(); } catch (e) {} if (ok && (chg || c2)) toast("Сохранено"); return wzDraw(); }
    if (z === "ckAdd") { hwSync(); WZ.hw.ck.push(ckNew()); wzDraw(); return ckFocus(WZ.hw.ck.length - 1); }
    if (z === "ckDel") { hwSync(); WZ.hw.ck.splice(+el.dataset.i, 1); if (!WZ.hw.ck.length) WZ.hw.ck.push(ckNew()); return wzDraw(); }
    if (z === "ckDay") { hwSync(); const it = WZ.hw.ck[+el.dataset.i], n = +el.dataset.v; it.days = (it.days || []).includes(n) ? it.days.filter(x => x !== n) : (it.days || []).concat(n); return wzDraw(); }
    if (z === "ckOpen") { const c0 = WZ.cats[+el.dataset.i]; if (c0 && ckOpenEd(c0.t, c0.cat || c0.t)) { wzDraw(); ckFocus(0); } return; }
    if (z === "menu") { WZ.mn = !WZ.mn; return wzDraw(); } if (WZ.mn && !(el.closest(".wz-mn") && z === "zm")) { WZ.mn = false; if (!el.closest(".wz-mn")) wzDraw(); }
    if (z === "undo" || z === "redo") { setTimeout(() => wzUndo(z === "undo"), 0); return; }
    if (z === "ro") { WZ.ro = WZ.ro === el.dataset.k ? null : el.dataset.k; return narrow() ? wzDraw() : undefined; }
    if (z === "ro2") { WZ.ro2 = !WZ.ro2; return wzDraw(); } if (z === "ho") { WZ.ho = !WZ.ho; return wzDraw(); } if (z === "po") { WZ.po = !WZ.po; wzDraw(); const e = document.getElementById("wz-pst"); if (e) e.focus(); return; }
    if (z === "gdi") { WZ.di = +el.dataset.j; return wzDraw(); }
    if (z === "wcp") { if (!ev.target.closest("input")) { wzNear(el.dataset.id); wzDraw(); } return; }
    if (z === "cudel" && c) { wzGrp(c).forEach(x => wzUnplace(x.k)); wzSave(); return wzDraw(); }
    if (pClick(z, el, ev)) return;
    if (z === "offd" || z === "offw") { const D = z === "offd" ? [days()[+el.dataset.j]] : days().filter(x => x >= wzFrom()), n0 = WZ.cats.map(x => wzDays5(x).length), was = D.every(dayOff); PR.offd = Object.assign({}, PR.offd); D.forEach(d => { PR.offd[d] = was ? 0 : 1; }); if (X.savePrefs) X.savePrefs(); WZ.lay = null;
      WZ.cats.slice().forEach((x, q) => { const n1 = wzDays5(x).length; if (!x.ot && !x.cp && n0[q] && n1) { wzCl(x); const mh = x.mh || (x.mh = {}); mh[n0[q]] = x.min; x.min = mh[n1] != null ? mh[n1] : wzR15(x.min * n1 / n0[q]); wzDovClr(x); if (x.vn > 1) wzFan(x, false); } }); wzOtSync(); return wzDraw(); }
    { const ta = document.getElementById("wz-rtx"); if (ta && WZ.rs) WZ.rs.text = ta.value; }
    if (z === "rch") { const j = WZ.rs.chips.indexOf(i); if (j >= 0) WZ.rs.chips.splice(j, 1); else WZ.rs.chips.push(i); return wzDraw(); }
    if (z === "rcancel") { WZ.rs = null; return wzDraw(); }
    if (z === "rno") { WZ.rs.chips = []; WZ.rs.text = ""; return wzCommit(WZ.rs); }
    if (z === "rok") return wzCommit(WZ.rs);
    if (z === "hist") { WZ.hs = !WZ.hs; return wzDraw(); }
    if (z === "dbt") { wzDebtSet(el.dataset.c, el.dataset.v); return wzDraw(); }
    if (z === "cm") { const m = WZ.cm, a = el.dataset.a; WZ.cm = null; const sl = m && wzSlot(m.d, m.k); if (!sl) return wzDraw(); const di = days().indexOf(m.d), ri = m.ri;
      if (a === "room") { const r0 = WZ.rules[+ri]; if (r0) { WZ.rm = { ri: +ri }; rmLoad(); } return wzDraw(); }
      if (a === "dur") { WZ.ed = { k: sl.fx ? "r:" + ri : m.k, d: m.d, v: sl.d }; wzDraw(); const i = document.getElementById("wz-edv"); if (i) { i.focus(); i.select(); } return; }
      if (a === "how") { if (!ckOpenEd(sl.t, sl.cat)) return wzDraw(); wzDraw(); return ckFocus(WZ.hw.ck.length - 1); }
      if (a === "cat") { WZ.ct = { k: m.k, ri, fx: sl.fx ? 1 : 0, v: sl.cat || "", t: sl.t }; wzDraw(); const i = document.getElementById("wz-ctv"); if (i) { i.focus(); i.select(); } return; }
      if (a === "time") { WZ.ep = { k: m.k, d: m.d, fx: sl.fx ? 1 : 0, ri, v: sl.s }; wzDraw(); const i = document.getElementById("wz-epv"); if (i) { i.focus(); i.select(); } return; }
      if (a === "pinall") { Object.keys(WZ.pin).forEach(q => { if (q.indexOf(m.k + "|") === 0) delete WZ.pin[q]; }); WZ.pin[m.k] = sl.s; }
      else if (a === "pinday") WZ.pin[m.k + "|" + m.d] = sl.s;
      else if (a === "durall") { const c0 = WZ.cats.find(x => x.k === m.k); if (c0) { const ids = wzDays5(c0); ids.forEach(j => { WZ.dov[c0.k + "|" + days()[j]] = sl.d; }); c0.min = sl.d * ids.length; } }
      else if (a === "unpin") Object.keys(WZ.pin).forEach(q => { if (q === m.k || q.indexOf(m.k + "|") === 0) delete WZ.pin[q]; });
      else if ((a === "skipday" || a === "skipwk") && wzOff(m.k)) { /* задача снова ждёт места */ }
      else if (a === "skipday") WZ.skip[m.k + "|" + m.d] = 1;
      else if (a === "skipwk") { const c0 = WZ.cats.find(x => x.k === m.k); if (c0) { const G = wzGrp(c0); G.forEach(x => { x.on = false; }); if (G.length > 1) toast("Убрал с недели все заходы: «" + c0.t + "»"); } }
      else if (a === "rmev") wzRmRule(+ri);
      else if (/^mvd\d$/.test(a)) { const r0 = WZ.rules[+ri], j = +a.slice(3); if (r0 && di >= 0 && j >= 0) { const nm = wzNoDay(r0); if (nm) { toast(nm); } else { wzMv0(r0); r0.days[di] = false; r0.days[j] = true; } } }
      else if (a === "rmday") { const r0 = WZ.rules[+ri]; if (r0 && di >= 0) r0.days[di] = false; }
      if (a === "pinall" || a === "pinday") wzResolve(m.k, a === "pinday" ? m.d : null); wzSave(); return wzDraw(); }
    if (z === "rmx") { WZ.rm = null; return wzDraw(); }
    if (z === "rmp") { const r = WZ.rm && WZ.rules[WZ.rm.ri]; if (r) { wzMv0(r); r.loc = el.dataset.id; wzSave(); WZ.lay = null; } WZ.rm = null; return wzDraw(); }
    if (z === "rmt") { const r = WZ.rm && WZ.rules[WZ.rm.ri]; if (r) { wzMv0(r); r.st = +el.dataset.v; wzSave(); WZ.lay = null; } return wzDraw(); }
    if (z === "epx") { WZ.ep = null; return wzDraw(); }
    if (z === "ctx") { WZ.ct = null; return wzDraw(); }
    if (z === "ctA" || z === "ctN") { const E = WZ.ct; if (!E) return; const inp = document.getElementById("wz-ctv"), v = z === "ctN" ? "" : (inp ? inp.value.trim() : E.v), cc = v ? (catCanon(v) || v) : ""; if (E.fx) { const r = WZ.rules[+E.ri]; if (r) { r.cat = cc; wzCmS(r.n, cc); } } else { const c = WZ.cats.find(x => x.k === E.k); if (c) wzGrp(c).forEach(x => { x.cat = cc || null; }); } WZ.ct = null; wzSave(); return wzDraw(); }
    if (z === "epR") { const r = WZ.rules[+WZ.ep.ri]; if (r) { wzMv0(r); r.st = clamp(WZ.ep.v, 0, 1440 - r.dur); } WZ.ep = null; wzSave(); return wzDraw(); }
    if (z === "epA" || z === "epD") { const E = WZ.ep; if (z === "epA") { Object.keys(WZ.pin).forEach(q => { if (q.indexOf(E.k + "|") === 0) delete WZ.pin[q]; }); WZ.pin[E.k] = E.v; } else WZ.pin[E.k + "|" + E.d] = E.v; wzResolve(E.k, z === "epD" ? E.d : null); WZ.ep = null; wzSave(); return wzDraw(); }
    if (z === "edx") { WZ.ed = null; return wzDraw(); }
    if (z === "edR") { const r = WZ.rules[+WZ.ed.k.slice(2)]; if (r) r.dur = Math.max(5, WZ.ed.v); WZ.ed = null; wzSave(); return wzDraw(); }
    if (z === "edC") { const E = WZ.ed, c = WZ.cats.find(x => x.k === E.k); if (!c) return; const ids = wzDays5(c), v = Math.max(5, E.v); ids.forEach(j => { WZ.dov[c.k + "|" + days()[j]] = v; }); c.min = v * ids.length; WZ.ed = null; return wzDraw(); }
    if (z === "edA" || z === "edB") { const E = WZ.ed, c = WZ.cats.find(x => x.k === E.k); if (!c) return; const di = days().indexOf(E.d), ids = wzDays5(c), wk = ids.reduce((q, j) => q + wzDurC(c, j), 0), v = Math.max(5, E.v);
      if (z === "edA") { const cur = ids.map(j => wzDurC(c, j)); ids.forEach((j, q) => { WZ.dov[c.k + "|" + days()[j]] = j === di ? v : cur[q]; }); c.min = wk - cur[ids.indexOf(di)] + v; }
      else { const oth = ids.filter(j => j !== di), v5 = c.vp || c.vn > 1, each = v5 ? Math.max(5, Math.round((wk - v) / oth.length / 5) * 5) : Math.max(15, wzR15((wk - v) / oth.length)); ids.forEach(j => { WZ.dov[c.k + "|" + days()[j]] = j === di ? v : each; }); }
      WZ.ed = null; return wzDraw(); }
    if (z === "fresh") { if (!confirm("Сбросить настройки мастера и начать заново?")) return; wzPersist(null); return wzOpen(true); }
    if (z === "next" || z === "back" || z === "go") WZ.pk = null; if (z === "close") return wzClose(); if (z === "next" || (z === "go" && i === 6)) { const s1 = WZ.st !== 6; WZ.st = 6; WZ.hs = false; wzOtSync(); if (s1) { const R = wzAuto(); wzAutoSay(R); } return wzDraw(); } if (z === "back" || z === "go") { WZ.st = 1; WZ.hs = false; WZ.am = null; return wzDraw(); }
    if (z === "autop") { const R = wzAuto(wzWait().map(t => t.id)); WZ._am = 1; wzAutoSay(R); WZ._am = 0; return wzDraw(); }
    if (z === "tkall") { WZ.tkall = !WZ.tkall; return wzDraw(); }
    if (z === "tkt") { const O = wzOt(), id = el.dataset.id, t = S.tasks[id]; if (!t) return; const on = wzOtSel(t, O, wzOtTasks().mine); O.sel[id] = on ? 0 : 1; if (O.man) delete O.man[id]; wzOtSync(); return wzDraw(); }
    if (z === "tkm") { const t = S.tasks[el.dataset.id]; if (!t) return; const e = wzOtEst(t, wzOt(), 0), up = +el.dataset.v > 0, st = up ? (e < 60 ? 15 : 30) : (e <= 60 ? 15 : 30); wzOtDur(t.id, Math.max(15, up ? Math.floor(e / st) * st + st : Math.ceil(e / st) * st - st)); wzOtSync(); return wzDraw(); }
    if (z === "wwadd") { WZ.rules.push({ kind: "free", n: WZWN, st: LUNCH[1], dur: 60, days: [true, true, true, true, true] }); wzSave(); wzDraw(); const e = [...document.querySelectorAll("#wz-ov [data-z=wws]")].pop(); if (e) { e.focus(); e.select(); } return; }
    if (z === "ots") { const O = wzOt(), id = el.dataset.id, v = +el.dataset.v, cur = O.sel[id], mine = wzOtTasks().mine; wzTx(() => { if (cur === v) { if (v === 1 && mine[id]) O.sel[id] = 0; else delete O.sel[id]; } else O.sel[id] = v; wzOtSync(); if (WZ.st === 6 && O.sel[id] === 1) { const R = wzAuto([id]), c1 = wzParts(id); if (R.n && c1.length) toast((c1.length > 1 ? "Поставил по частям: " : "Поставил: ") + c1.map(x => WZD[days().indexOf(x.p.d)] + " " + hh(x.p.s)).join(", ")); else if (R.no) toast("Свободного места не нашлось, задача ждёт слева"); } }); return wzDraw(); }
    if (z === "pstadd") { const tx = document.getElementById("wz-pst"), v = tx && tx.value.trim(); if (!v) return; let n = 0; WZ.po = false; wzTx(() => { const l = wzPaste(v); n = l.length; wzOtSync(); if (n && WZ.st === 6) wzAuto(l.map(t => t.id)); }); if (n) toast("Добавил в «Работу» и взял на неделю: " + n); return wzDraw(); }
    if (z === "pkx") { WZ.pk = null; return wzDraw(); } if (z === "pkbk") { if (ev.target === el) { WZ.pk = null; return wzDraw(); } return; } if (z === "pktab") { WZ.pk.tab = el.dataset.v; return wzDraw(); }
    if (z === "pkp") { const P = WZ.pk, t = S.tasks[el.dataset.id]; if (!P || !t) return; let ok = false; wzTx(() => { ok = wzPlaceOt(t, P.d, P.s); wzOtSync(); }); WZ.pk = null; if (ok) wzSave(); return wzDraw(); }
    if (z === "pkc") { const P = WZ.pk; if (!P) return; let ok = false; wzTx(() => { ok = wzPlaceCat(el.dataset.k, P.d, P.s); }); if (ok) { WZ.pk = null; wzSave(); } return wzDraw(); }
    if (z === "pkpaste") { const P = WZ.pk, tx = document.getElementById("wz-pkt"), v = tx && tx.value.trim(); if (!P || !v) return; let n = 0, cur = P.s; wzTx(() => { const ls0 = document.getElementById("wz-pkl"); wzPaste(v, ls0 && ls0.value).forEach(t => { if (wzPlaceOt(t, P.d, cur)) { n++; cur += wzOtEst(t, wzOt(), 0); } }); wzOtSync(); }); WZ.pk = null; if (n) { toast((n === 1 ? "Поставил на " : "Поставил подряд (" + n + "), начиная с ") + hh(P.s)); wzSave(); } return wzDraw(); }
    if (z === "otc") { wzOt().sel[el.dataset.id] = el.checked ? 1 : 0; wzOtSync(); return wzDraw(); } if (z === "otf") { wzOt().f = el.dataset.v; return wzDraw(); } if (z === "otr") { const O = wzOt(); O.res = Math.max(0, O.res + (+el.dataset.v)); try { localStorage.setItem(OTK, JSON.stringify({ res: O.res })); } catch (e) {} wzOtSync(); return wzDraw(); } if (z === "otk") { wzOt().kc = !!el.checked; wzOtSync(); return wzDraw(); }
    if (z === "ok") return wzAccept(); if (z === "per") { WZ.per = +el.dataset.n; WZ.wk = wzH().map((w, k) => k < WZ.per && (w.tot - w.unc) >= 15); if (!WZ.wk.some(Boolean)) WZ.wk = wzH().map((w, k) => k < WZ.per); wzBuild(); return wzDraw(); }
    if (z === "wk") { WZ.wk[i] = el.checked; wzBuild(); return wzDraw(); }
    if (z === "mn" && c) { wzCl(c); c.min = Math.max(0, c.min + +el.dataset.v); delete c.mh; wzDovClr(c); if (c.ad) wzEven(c); wzFan(c); return wzDraw(); } if (z === "dy" && c) { wzCl(c); c.days[+el.dataset.j] = !c.days[+el.dataset.j]; delete c.mh; delete c.ad; wzDovClr(c); wzDaysKeep(c, true); wzFan(c); return wzDraw(); }
    if (z === "vis" && c) { const v = +el.dataset.v, L = wzLeft(), n0 = wzDays5(c).length, one = n0 === 1 && L.length > 1, all = one || !n0 || v === (c.vn || 1); wzCl(c); wzGrp(c).forEach(wzClrPos); if (!c.on) { c.on = true; if (!c.min) c.min = 60; } delete c.mh;
      if (all) { c.days = [true, true, true, true, true]; c.ad = 1; wzDaysKeep(c, false); if (c.min < 15 * L.length) { wzEven(c); if (wzDays5(c).length < L.length) toast("«" + c.t + "»: " + wzFh(c.min) + " на все дни слишком мало, меньше 15 минут в день. Дней поставил: " + wzDays5(c).length); } }
      if (v > 1) c.vn = v; else delete c.vn; wzFan(c); wzVnKeep(c); return wzDraw(); }
    if (z === "done1" && c) { const L = wzLeft(); if (!L.length) return; const lay = wzLayout(), ds = days(), ld = i => lay.days[ds[i]].sl.filter(x => x.k !== c.k && x.k.indexOf(c.k + "~v") !== 0).reduce((a, x) => a + x.d, 0), j = L.slice().sort((a, b) => ld(a) - ld(b) || a - b)[0]; wzCl(c); wzGrp(c).forEach(wzClrPos); delete c.vn; wzFan(c); wzVnKeep(c); c.days = [0, 1, 2, 3, 4].map(i => i === j); delete c.mh; delete c.ad; if (!c.on) c.on = true; wzDaysKeep(c, true); return wzDraw(); }
    if (z === "even") { wzUneven().forEach(q => { wzCl(q); wzGrp(q).forEach(wzClrPos); wzEven(q); wzFan(q); }); WZ.ovr = {}; return wzDraw(); } if (z === "tog" && c) { c.on = !c.on; if (c.on && !c.min) { c.min = 60; wzFan(c); } wzKids(c).forEach(x => { x.on = c.on; }); wzSave(); return wzDraw(); }
    if (z === "cuadd") { WZ.cats.push({ k: "cu" + Date.now(), t: "", cat: null, g: "Своё", avg: 0, min: 60, days: [true, true, true, true, true], on: true, cu: true }); { const q = WZ.cats[WZ.cats.length - 1]; WZ.order.push(q.k); WZ.ro = q.k; } wzDraw(); { const e = [...document.querySelectorAll("#wz-ov [data-z=ctl]")].pop(); if (e) e.focus(); } return; }
    if (z === "chk") { try { wzCmpShow(wzCmpData(WZ.lay), null); } catch (e) { toast("Не получилось посчитать"); } return; } if (z === "eadd") { if (WZ.am === "e") { WZ.am = null; return wzDraw(); } WZ.am = "e"; wzDropBlank(); wzDraw(); const e0 = document.getElementById("wz-qa"); if (e0) e0.focus(); return; } if (z === "eadd0") { if (!WZ.am) WZ.am = "e"; const wd = (parseISO(todayISO()).getDay() + 6) % 7, di = days().indexOf(todayISO()), dd = [false, false, false, false, false]; dd[di >= 0 ? di : Math.min(wd, 4)] = true; WZ.rules.push({ kind: "slot", ev: true, n: "", st: 600, dur: 60, days: dd }); return wzDraw(); }
    if (z === "zm") { WZ.zx = Math.max(0.7, Math.min(2.5, +((WZ.zx || 1) + +el.dataset.v).toFixed(2))); return wzDraw(); }
    if (z === "radd") { WZ.am = WZ.am === "r" ? null : "r"; wzDropBlank(); WZ.er = null; return wzDraw(); } if (z === "dopen") { WZ.am = WZ.am === "d" ? null : "d"; wzDropBlank(); WZ.er = null; return wzDraw(); } if (z === "pmx") { WZ.am = null; wzDropBlank(); WZ.er = null; return wzDraw(); } if (z === "pmbk") { if (ev.target === el) { WZ.am = null; wzDropBlank(); WZ.er = null; wzDraw(); } return; } if (z === "radd2") { WZ.am = "r"; let q = WZ.rules.findIndex(r0 => !r0.ev && !r0.b24 && !(r0.n || "").trim()); if (q < 0) { WZ.rules.push({ kind: "slot", n: "", st: 510, dur: 30, days: [true, true, true, true, true] }); q = WZ.rules.length - 1; } WZ.er = q; return wzDraw(); } if (z === "qadd") return wzQaAdd(); if (z === "b24ev") return wzB24(false); if (z === "qsg") { const e = document.getElementById("wz-qa"); WZ.qa = ((WZ.qa || "").trim() + " " + el.dataset.t).trim(); if (e) { e.value = WZ.qa; e.focus(); } const q = document.getElementById("wz-qp"); if (q) q.innerHTML = wzQpHTML(WZ.qa); const q2 = document.getElementById("wz-qs"); if (q2) q2.innerHTML = wzQsHTML(WZ.qa); return; } if (z === "qok") { if (WZ.nw) WZ.nw.ok = true; return wzDraw(); } if (z === "qmv") { if (WZ.nw) { WZ.nw.r.st = +el.dataset.v; WZ.lay = null; } return wzDraw(); } if (z === "cedit") { WZ.er = WZ.er === i ? null : i; return wzDraw(); } if (z === "rx") { ev.stopPropagation && ev.stopPropagation(); WZ.er = null; if (WZ.nw && WZ.nw.r === WZ.rules[i]) WZ.nw = null; wzRmRule(i); wzSave(); return wzDraw(); } if (z === "rdy") { const r = WZ.rules[i]; if (r.ev) r.days = r.days.map((x, q) => q === +el.dataset.j); else r.days[+el.dataset.j] = !r.days[+el.dataset.j]; wzSave(); return wzDraw(); }
    if (z === "up" || z === "dn") { const o = WZ.order, j = i + (z === "up" ? -1 : 1); const vis = o.map((k, q) => q).filter(q => { const cc = WZ.cats.find(x => x.k === o[q]); return cc && cc.on && cc.min > 0; }), p = vis.indexOf(i), t2 = vis[p + (z === "up" ? -1 : 1)]; if (t2 == null) return; const tmp = o[i]; o[i] = o[t2]; o[t2] = tmp; WZ.ovr = {}; wzSave(); return wzDraw(); }
    if (z === "sx") { ev.stopPropagation(); const ri = el.closest(".wz-sl2").dataset.ri; if (ri !== "") { const r = WZ.rules[+ri]; if (r && r.ev) wzRmRule(+ri); } else if (wzOff(el.dataset.k)) { /* задача снова ждёт места */ } else WZ.skip[el.dataset.k + "|" + el.dataset.d] = 1; return wzDraw(); }
  };
  const wzChange = ev => wzTx(() => wzChange0(ev));
  const wzChange0 = ev => {
    const el = ev.target; if (WZ.hw || !el.dataset || !document.getElementById("wz-ov") || !document.getElementById("wz-ov").contains(el)) return; const z = el.dataset.z, i = +el.dataset.i, c = WZ.cats[i];
    if (el.classList.contains("wz-ac")) { const v = el.value; if (!v) return; const g = catGroup(v) || "Прочее"; WZ.cats.push({ k: v, t: v, cat: v, g, avg: 0, min: 60, days: [true, true, true, true, true], on: true, cu: false, add: true }); if (WZ.order.indexOf(v) < 0) WZ.order.push(v); return wzDraw(); }
    if (pChange(z, el)) return;
    if (z === "wws" || z === "wwe") { const q = WZ.rules[i], v = wzPt(el.value); if (!q || v == null) { toast("Время вида 14:00"); return wzDraw(); } if (z === "wws") q.st = clamp(v, 0, 1380); else if (v > q.st) q.dur = Math.min(v, 1440) - q.st; else { toast("Конец окна должен быть позже начала"); return wzDraw(); } wzSave(); return wzDraw(); }
    if (z === "ote") { const v = wzPd(el.value); if (v > 0) wzOtDur(el.dataset.id, Math.max(5, v)); wzOtSync(); return wzDraw(); } if (z === "otres") { const O = wzOt(); O.res = Math.max(0, wzR15(wzPh(el.value))); try { localStorage.setItem(OTK, JSON.stringify({ res: O.res })); } catch (e) {} wzOtSync(); return wzDraw(); }
    if (z === "hrs" && c) { wzCl(c); c.min = wzR15(wzPh(el.value)); delete c.mh; wzDovClr(c); if (c.ad) wzEven(c); wzFan(c); return wzDraw(); } if (z === "epv" && WZ.ep) { const v = wzPt(el.value); if (v != null) WZ.ep.v = clamp(v, 0, 1439); return wzDraw(); } if (z === "edv" && WZ.ed) { WZ.ed.v = Math.max(5, wzPd(el.value) || WZ.ed.v); return wzDraw(); } if (z === "ctl" && c) { c.t = el.value.trim(); c.cat = catGroup(c.t) ? catCanon(c.t) : null; wzKids(c).forEach(x => { x.t = c.t; x.cat = c.cat; }); return wzDraw(); }
    if (z === "rk") { WZ.rules[i].kind = el.value; wzSave(); return wzDraw(); } if (z === "rc") { const r = WZ.rules[i], v = el.value.trim(); r.cat = v ? (catCanon(v) || v) : ""; wzCmS(r.n, r.cat); wzSave(); return wzDraw(); } if (z === "rn") { WZ.rules[i].n = el.value.trim(); wzSave(); return wzDraw(); } if (z === "rs") { WZ.rules[i].st = wzPt(el.value); wzSave(); return wzDraw(); } if (z === "rd") { WZ.rules[i].dur = Math.max(0, parseInt(el.value, 10) || 0); wzSave(); return wzDraw(); }
  };
  /* перетаскивание слота: переставляет его в порядке дня — во всех днях сразу, с Shift — только в этом */
  document.addEventListener("pointerdown", ev => { const s = ev.target.closest && ev.target.closest(".wz-sl2:not(.wz-pt)"); if (!s || s.classList.contains("lk") || ev.target.closest("em") || ev.target.closest(".wz-rh") || !document.getElementById("wz-ov") || ev.button) return; WZ.drag = { k: s.dataset.k, d: s.dataset.d, el: s, y: ev.clientY, x: ev.clientX, nd: null, mv: false, fx: s.classList.contains("fx"), ri: s.dataset.ri === "" ? -1 : +s.dataset.ri, st: +s.dataset.s, du: +s.dataset.du || 15, ns: null }; });
  /* растяжка длительности мышкой за нижний край плашки */
  document.addEventListener("pointerdown", ev => { const h = ev.target.closest && ev.target.closest(".wz-rh:not(.wz-prh)"); if (!h || ev.button || !document.getElementById("wz-ov")) return; ev.preventDefault(); ev.stopPropagation(); const el = h.closest(".wz-sl2"); WZ.rsz = { top: !!h.dataset.top, k: h.dataset.k, d: h.dataset.d, el, y: ev.clientY, st: +h.dataset.s, du: +h.dataset.du, nd: +h.dataset.du, fx: !!h.dataset.fx, ri: h.dataset.ri === "" ? -1 : +h.dataset.ri, mv: false }; try { h.setPointerCapture(ev.pointerId); } catch (e) {} el.classList.add("rz"); });
  document.addEventListener("pointermove", ev => { const g = WZ.rsz; if (!g) return; g.mv = true;
    if (g.top) { const e0 = g.st + g.du, ns = clamp(g.st + Math.round((ev.clientY - g.y) / WZ.z / 5) * 5, Math.max(0, e0 - 600), e0 - 5), nd = e0 - ns; g.ns = ns; g.nd = nd; g.el.style.height = Math.max(14, nd * WZ.z - 1) + "px"; g.el.style.transform = "translateY(" + (ns - g.st) * WZ.z + "px)"; wzTT(ev, hh(ns) + "–" + hh(e0) + " · " + fdur(nd)); return; }
    const nd = clamp(g.du + Math.round((ev.clientY - g.y) / WZ.z / 5) * 5, 5, Math.min(600, 1440 - g.st)); g.nd = nd; g.el.style.height = Math.max(14, nd * WZ.z - 1) + "px"; wzTT(ev, hh(g.st) + "–" + hh(g.st + nd) + " · " + fdur(nd)); });
  document.addEventListener("pointerup", ev => { const g = WZ.rsz; if (!g) return; WZ.rsz = null; wzTT(null, ""); g.el.classList.remove("rz"); g.el.style.transform = ""; if (!g.mv || g.nd === g.du) { g.el.style.height = ""; wzDraw(); return; }
    wzTx(() => { const v = g.nd;
      if (g.fx) { const r0 = WZ.rules[g.ri]; if (r0) { wzMv0(r0); r0.dur = v; if (g.top && g.ns != null) r0.st = g.ns; } }
      else { const c = WZ.cats.find(x => x.k === g.k); if (!c) return; const ids = wzDays5(c), di = days().indexOf(g.d);
        { const cur = ids.map(j => wzDurC(c, j)); ids.forEach((j, q) => { WZ.dov[c.k + "|" + days()[j]] = j === di ? v : cur[q]; }); c.min = cur.reduce((q, x) => q + x, 0) - cur[ids.indexOf(di)] + v; } }
      if (g.top && g.ns != null && !g.fx) { const c = WZ.cats.find(x => x.k === g.k); if (c) { WZ.pin[c.k + "|" + g.d] = g.ns; wzResolve(c.k, g.d); } }
      wzSave(); wzDraw(); }); }, true);
  const wzClr = () => document.querySelectorAll(".wz-dtb,.wz-dta").forEach(x => x.classList.remove("wz-dtb", "wz-dta"));
  /* куда упадёт слот: по Y в колонке своего дня — перед первым слотом, чья середина ниже курсора, иначе в конец дня (мелкие слоты не нужно «ловить») */
  function wzDrop(ev, g) { const col = document.querySelector('.wz-gc[data-d="' + g.d + '"]'); if (!col) return null; const L = [...col.querySelectorAll(".wz-sl2:not(.fx)")].filter(e => e !== g.el); if (!L.length) return null; for (const e of L) { const r = e.getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) return { el: e, after: false }; } return { el: L[L.length - 1], after: true }; }
  /* вставил закреплённое дело поверх другого закреплённого — нижнее сдвигается вниз (цепочкой), как при вставке в список */
  /* бросил дело в окошко меньше его длительности: дело сокращается до края окна (следующее дело/обед/событие), а не налезает на соседа */
  function wzFit(k, d1) {
    const cut = []; wzLayout();
    (d1 ? [d1] : days()).forEach(d => { const D = WZ.lay.days[d]; if (!D || D.lk) return; const me = D.sl.find(x => x.k === k); if (!me || !me.pin) return;
      const bl = []; D.sl.forEach(x => { if (x.k !== k) bl.push([x.s, x.s + x.d]); }); D.busy.forEach(b => { if (b[2] !== "pin") bl.push([b[0], b[1]]); });
      if (bl.some(b => b[0] <= me.s && me.s < b[1])) return;   // попал внутрь другого дела — это настоящее наложение, не трогаем
      const nx = Math.min(...bl.filter(b => b[0] > me.s).map(b => b[0]), 1e9); if (nx >= me.s + me.d) return;
      const nd = nx - me.s; if (nd < 5) return; WZ.dov[k + "|" + d] = nd; cut.push(nd); });
    if (cut.length) toast("Влезло в окно: сократил до " + Math.min(...cut) + " мин" + (cut.length > 1 ? " (в " + cut.length + " днях)" : "") + ". Вернуть — Ctrl+Z");
  }
  function wzResolve(k, d1) { (d1 ? [d1] : days()).forEach(d => { for (let n = 0; n < 12; n++) { wzLayout(); const sl = WZ.lay.days[d] && WZ.lay.days[d].sl.filter(x => x.pin).sort((a, b) => a.s - b.s || (a.k === k ? -1 : b.k === k ? 1 : 0)) || []; let ch = false; for (let i = 1; i < sl.length && !ch; i++) { const p = sl[i - 1], q = sl[i]; if (q.s < p.s + p.d) { WZ.pin[q.k + "|" + d] = p.s + p.d; ch = true; } } if (!ch) break; } }); }
  /* Ctrl + перетаскивание = копия плашки на новое место (оригинал остаётся) */
  function wzCopySlot(g) {
    const ds = days(), nd = g.nd || g.d, nj = ds.indexOf(nd); if (nj < 0) return;
    if (nd < wzFrom()) { toast("Прошедший день менять нельзя"); wzDraw(); return; }
    const ns = g.ns != null ? g.ns : g.st, n = (m => m);
    if (g.fx) {
      const r = g.ri >= 0 ? WZ.rules[g.ri] : null; if (!r || !g.nd) { wzDraw(); return; }
      const dd = [false, false, false, false, false]; dd[nj] = true; const r2 = Object.assign({}, JSON.parse(JSON.stringify(r)), { ev: true, days: dd }); delete r2.b24; delete r2.b24o; delete r2.org; delete r2.rec;
      wzTx(() => { WZ.rules.push(r2); WZ.lay = null; }); toast("Копия на " + WZD[nj] + " · Ctrl+Z вернёт"); wzSave(); wzDraw(); return;
    }
    const c = WZ.cats.find(x => x.k === g.k); if (!c) { wzDraw(); return; }
    wzTx(() => {
      const k2 = c.k.replace(/~.*$/, "") + "~" + Date.now().toString(36) + Math.floor(Math.random() * 99), dur = g.du, dd = [false, false, false, false, false]; dd[nj] = true;
      const c2 = { k: k2, t: c.t, cat: c.cat || null, g: c.g, avg: 0, min: dur, days: dd, on: true, cu: false, cp: true };
      WZ.cats.push(c2); WZ.order.push(k2); WZ.dov[k2 + "|" + nd] = dur; WZ.pin[k2 + "|" + nd] = ns; wzFit(k2, nd); wzResolve(k2, nd);
    });
    toast("Копия: " + WZD[nj] + " " + hh(ns) + " · Ctrl+Z вернёт"); wzSave(); wzDraw();
  }
  /* 🔒 дело/событие/встреча: запоминаем исходное время встречи из Битрикса (чтобы понять, что её сдвинули) */
  const wzDayOf = r => { const i = (r.days || []).findIndex(Boolean); return i >= 0 ? days()[i] : null; };
  const wzMv0 = r => { if (r && r.b24 && !r.b24o) r.b24o = { st: r.st, dur: r.dur, day: wzDayOf(r) }; };
  const wzNoDay = r => r && r.b24 && (r.org === false || r.rec) ? (r.org === false ? "Эту встречу организует не ты — Битрикс24 её не перенесёт, переноси там" : "Повторяющуюся встречу на другой день не переношу (в Битриксе сдвинулась бы вся серия) — переноси там") : "";
  /* перетащил 🔒-плашку по вертикали: меняется время (только этого дня; если правило на несколько дней — этот день выделяется в своё событие) */
  function wzFxTime(g) {
    const r = g.ri >= 0 ? WZ.rules[g.ri] : null; if (!r) { wzDraw(); return; }
    const ds = days(), di = ds.indexOf(g.d), ns = clamp(Math.round(g.ns), 0, 1440 - (r.dur || g.du)), many = (r.days || []).filter(Boolean).length > 1;
    wzTx(() => {
      let t = r;
      if (many && di >= 0) { const dd = [false, false, false, false, false]; dd[di] = true; t = Object.assign({}, JSON.parse(JSON.stringify(r)), { ev: true, days: dd }); delete t.b24; delete t.b24o; delete t.org; r.days[di] = false; WZ.rules.push(t); }
      wzMv0(t); t.st = ns; WZ.lay = null;
    });
    wzSave(); wzDraw();
    toast("🕒 " + g.d.slice(8) + "." + g.d.slice(5, 7) + " " + hh(ns) + (many ? " · только этот день" : "") + " · Ctrl+Z вернёт" + (r.b24 ? (r.org === false ? ". ⚠ Организатор не ты — в Битрикс24 это время не запишется, только в плане" : (r.rec ? ". ⚠ Повторяющаяся встреча — в Битрикс24 не пишу, правь там" : ". В Битрикс24 уйдёт при утверждении плана")) : ""), { ms: 6000 });
  }
  /* перетащил плашку в колонку другого дня: переносится только этот слот */
  function wzMoveDay(g) {
    const ds = days(), di = ds.indexOf(g.d), nj = ds.indexOf(g.nd); if (di < 0 || nj < 0) return;
    if (g.nd < wzFrom()) { toast("Прошедший день менять нельзя"); wzDraw(); return; }
    if (g.fx) { const r = g.ri >= 0 ? WZ.rules[g.ri] : null; if (!r) { wzDraw(); return; } if (r.days[nj]) { toast("В этот день такое дело уже есть"); wzDraw(); return; } { const nm = wzNoDay(r); if (nm) { toast(nm); wzDraw(); return; } } wzTx(() => { wzMv0(r); r.days[di] = false; r.days[nj] = true; if (g.ns != null && g.ns !== g.st) r.st = clamp(Math.round(g.ns), 0, 1440 - (r.dur || g.du)); }); toast("Перенёс на " + WZD[nj]); wzSave(); wzDraw(); return; }
    const c = WZ.cats.find(x => x.k === g.k); if (!c) { wzDraw(); return; } if (c.days[nj]) { const k = c.k, od = ds[di], nd = ds[nj], tot = Math.min(600, (g.du || 0) + (wzSlot(nd, k) ? wzSlot(nd, k).d : 0)); wzTx(() => { c.days[di] = false; delete WZ.skip[k + "|" + od]; delete WZ.skip[k + "|" + nd]; delete WZ.dov[k + "|" + od]; delete WZ.pin[k + "|" + od]; WZ.dov[k + "|" + nd] = tot; wzResolve(k, nd); }); toast("«" + c.t + "» в " + WZD[nj] + " уже было — объединил: " + fdur(tot) + " · Ctrl+Z вернёт"); wzSave(); wzDraw(); return; }
    wzTx(() => {
      const ns = g.ns != null ? g.ns : g.st, k = c.k, od = ds[di], nd = ds[nj], dv = WZ.dov[k + "|" + od];
      c.days[di] = false; c.days[nj] = true; delete WZ.skip[k + "|" + od]; delete WZ.skip[k + "|" + nd]; if (dv != null) { WZ.dov[k + "|" + nd] = dv; delete WZ.dov[k + "|" + od]; }
      delete WZ.pin[k + "|" + od]; WZ.pin[k + "|" + nd] = ns; if (c.ot && WZ.ot) WZ.ot.day[c.ot] = nd;
      wzFit(k, nd); wzResolve(k, nd);
    });
    toast("Перенёс на " + WZD[nj] + " · Ctrl+Z вернёт"); wzSave(); wzDraw();
  }
  const wzMag = (g, ns) => { const D = WZ.lay && WZ.lay.days[g.d]; if (!D) return ns; const E = []; D.sl.forEach(x => { if (x.k !== g.k) { E.push(x.s, x.s + x.d); } }); D.busy.forEach(b => { if (b[2] !== "pin") E.push(b[0], b[1]); }); const th = Math.max(3, Math.round(8 / WZ.z)); for (const e of E) { if (Math.abs(e - ns) <= th) return e; if (Math.abs(e - (ns + g.du)) <= th) return e - g.du; } return ns; };
  const wzTT = (ev, txt) => { let t = document.getElementById("wz-tt"); if (!txt) { if (t) t.remove(); return; } if (!t) { t = document.createElement("div"); t.id = "wz-tt"; document.body.appendChild(t); } t.textContent = txt; t.style.left = ev.clientX + 14 + "px"; t.style.top = ev.clientY - 28 + "px"; };
  document.addEventListener("pointermove", ev => { const g = WZ.drag; if (!g) return; if (!g.mv && Math.abs(ev.clientY - g.y) < 5 && Math.abs(ev.clientX - g.x) < 8) return; g.mv = true; g.el.classList.add("dg");
    let col = null; document.querySelectorAll("#wz-ov .wz-gc").forEach(c => { const r = c.getBoundingClientRect(); if (ev.clientX >= r.left && ev.clientX < r.right) col = c; }); if (col && days().indexOf(col.dataset.d) < 0) col = null; g.nd = col && col.dataset.d && col.dataset.d !== g.d ? col.dataset.d : null;
    document.querySelectorAll("#wz-ov .wz-gc.dt").forEach(c => c.classList.remove("dt")); if (g.nd && col) col.classList.add("dt");
    const dm = Math.round((ev.clientY - g.y) / WZ.z / 5) * 5, ns = wzMag(g, clamp(g.st + dm, 0, 1440 - g.du)); g.ns = ns; g.el.style.transform = "translate(" + (g.nd ? ev.clientX - g.x : 0) + "px," + (ns - g.st) * WZ.z + "px)"; wzTT(ev, (ev.ctrlKey || ev.metaKey ? "копия · " : "") + (g.nd ? WZD[days().indexOf(g.nd)] + " · " : "") + hh(ns) + "–" + hh(ns + g.du)); });
  document.addEventListener("pointerup", ev => {
    const g = WZ.drag; WZ.drag = null; wzTT(null, ""); if (!g) return; g.el.classList.remove("dg"); g.el.style.transform = ""; document.querySelectorAll("#wz-ov .wz-gc.dt").forEach(c => c.classList.remove("dt")); wzClr(); if (!g.mv) { if (g.fx) return; if (g.k && !ev.target.closest("em")) { const c = WZ.cats.find(x => x.k === g.k), L = WZ.lay; const sl = L && L.days[g.d] && L.days[g.d].sl.find(x => x.k === g.k); if (sl) { WZ.ed = { k: g.k, d: g.d, v: sl.d }; wzDraw(); const i = document.getElementById("wz-edv"); if (i) { i.focus(); i.select(); } } } return; } if (ev.ctrlKey || ev.metaKey) { wzCopySlot(g); return; } if (g.nd) { wzMoveDay(g); return; } wzTx(() => {
    if (g.ns == null || g.ns === g.st) return;
    if (g.fx) { wzFxTime(g); return; }
    WZ.pin[g.k + "|" + g.d] = g.ns; wzFit(g.k, g.d); wzResolve(g.k, g.d); wzSave(); wzDraw(); });
  });
  /* клик по пустому месту сетки → окно «что поставить сюда» */
  document.addEventListener("click", ev => {
    if (!WZ.open || WZ.st !== 6 || WZ.hs || ev.button || WZ.ed || WZ.ct || WZ.cm || WZ.ep || WZ.rs || WZ.am || WZ.pk || WZ.pp || WZ.pe || WZ.ph || Date.now() - (WZ.pdx || 0) < 300) return;
    const gb = ev.target.closest && ev.target.closest(".wz-gb"); if (!gb || ev.target.closest(".wz-sl2") || WZ.glo == null || WZ.mn) return;
    const gc = gb.closest(".wz-gc"), d = gc && gc.dataset.d; if (!d) return; if (d < todayISO()) { toast("Этот день уже прошёл, менять его нельзя"); return; }
    const m0 = Math.max(0, Math.min(1425, Math.round((WZ.glo + (ev.clientY - gb.getBoundingClientRect().top) / WZ.z) / 15) * 15)), raw = WZ.glo + (ev.clientY - gb.getBoundingClientRect().top) / WZ.z;
    if (WZ.ly === "p") { const g = pFree(d).find(q => raw >= q[0] && raw < q[1]), s = g ? clamp(m0, g[0], Math.max(g[0], g[1] - 15)) : m0, bad = pBad(d, s, 5); if (bad) { toast(bad, { ms: 6000 }); return; } WZ.pp = { d, s }; WZ.pq = ""; wzDraw(); const i = document.getElementById("wz-ppq"); if (i && !narrow()) i.focus(); return; }
    if (days().indexOf(d) < 0) return;
    const m = Math.max(0, Math.min(1425, Math.round((WZ.glo + (ev.clientY - gb.getBoundingClientRect().top) / WZ.z) / 15) * 15)), O = wzOt(), T = wzOtTasks();
    WZ.pk = { d, s: m, tab: T.list.some(t => wzOtSel(t, O, T.mine) && !WZ.cats.some(c => c.ot === t.id)) ? "pool" : "paste" }; wzDraw(); { const i = document.getElementById("wz-pkt"); if (i) i.focus(); }
  });
  document.addEventListener("keydown", ev => { if (WZ.open && WZ.pk && ev.key === "Escape") { ev.stopImmediatePropagation(); WZ.pk = null; wzDraw(); } }, true);
  document.addEventListener("input", ev => { if (WZ.open && ev.target.id === "wz-oq") { WZ.oq = ev.target.value; const e = document.getElementById("wz-rest"); if (e) e.innerHTML = wzRestHTML(); const e1 = document.getElementById("wz-tks"); if (e1) e1.innerHTML = wzTkRows(); } });
  document.addEventListener("click", ev => { if (WZ.open && WZ.mn && !(ev.target.closest && ev.target.closest(".wz-mw"))) { WZ.mn = false; wzDraw(); } }, true);
  document.addEventListener("keydown", ev => { if (!WZ.open) return; if (ev.key === "Escape" && WZ.mn) { ev.stopImmediatePropagation(); WZ.mn = false; wzDraw(); } else if ((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("wz-wc")) { ev.preventDefault(); ev.stopImmediatePropagation(); ev.target.click(); } }, true);
  /* дело из левой колонки — мышью прямо на сетку (на сенсорном — нажатием, чтобы не мешать прокрутке) */
  document.addEventListener("pointerdown", ev => { const e = WZ.open && !ev.button && ev.pointerType !== "touch" && ev.target.closest && ev.target.closest(".wz-wc"); if (!e || ev.target.closest("input,button")) return; WZ.pg = { p: !!e.dataset.p, k: "", id: e.dataset.id, du: +e.dataset.du || 30, el: e, x: ev.clientX, y: ev.clientY }; });
  document.addEventListener("pointermove", ev => { const g = WZ.pg; if (!g) return; if (!g.mv && Math.abs(ev.clientX - g.x) + Math.abs(ev.clientY - g.y) < 6) return; if (!g.mv) { g.mv = true; g.el.classList.add("dg"); document.body.classList.add("wz-dgg"); g.gh = document.createElement("div"); g.gh.className = "wz-gst"; g.gh.textContent = g.el.querySelector("b").textContent; }
    let col = null; document.querySelectorAll("#wz-ov .wz-gc").forEach(c => { const r = c.getBoundingClientRect(); if (ev.clientX >= r.left && ev.clientX < r.right) col = c; }); const gb = col && col.querySelector(".wz-gb"); g.d = null;
    if (!gb || col.dataset.d < todayISO() || (!g.p && days().indexOf(col.dataset.d) < 0)) { g.gh.remove(); wzTT(ev, !col ? "Веди на нужный день" : col.dataset.d < todayISO() ? "Этот день уже прошёл" : "Рабочие дела ставятся на Пн–Пт"); return; }
    g.d = col.dataset.d; const y = ev.clientY - gb.getBoundingClientRect().top; g.ns = (g.p ? (q, s) => pMag(q, g.d, s) : wzMag)(g, clamp(Math.round((WZ.glo + y / WZ.z - Math.min(g.du / 2, 15)) / 5) * 5, WZ.glo, 1440 - g.du)); gb.appendChild(g.gh); g.gh.style.top = (g.ns - WZ.glo) * WZ.z + "px"; g.gh.style.height = Math.max(16, g.du * WZ.z) + "px"; { const b = g.p && pBad(g.d, g.ns, g.du); wzTT(ev, b ? b.split(".")[0] : pDL(g.d) + ", " + hh(g.ns) + "–" + hh(g.ns + g.du)); } });
  document.addEventListener("pointerup", () => { const g = WZ.pg; if (!g) return; WZ.pg = null; if (!g.mv) return; wzTT(null, ""); if (g.gh) g.gh.remove(); g.el.classList.remove("dg"); document.body.classList.remove("wz-dgg"); if (!g.d) return; const t = S.tasks[g.id]; WZ.pdx = Date.now(); if (t && g.p) wzTx(() => pPlace(t.id, g.d, g.ns)); else if (t) { wzTx(() => { wzPlaceOt(t, g.d, g.ns); wzOtSync(); }); wzSave(); } wzDraw(); });
  document.addEventListener("input", ev => { if (WZ.open && ev.target.id === "wz-qa") { WZ.qa = ev.target.value; const q = document.getElementById("wz-qp"); if (q) q.innerHTML = wzQpHTML(WZ.qa); const q2 = document.getElementById("wz-qs"); if (q2) q2.innerHTML = wzQsHTML(WZ.qa); } });
  document.addEventListener("keydown", ev => { if (WZ.open && ev.target.id === "wz-qa" && ev.key === "Enter") { ev.preventDefault(); ev.stopPropagation(); wzTx(wzQaAdd); } }, true);
  document.addEventListener("keydown", ev => { const t = ev.target; if (!WZ.open || !WZ.hw || !t.classList || !t.classList.contains("wz-ckt")) return; const i = +t.dataset.i, H = WZ.hw;
    if (ev.key === "Enter") { ev.preventDefault(); hwSync(); H.ck.splice(i + 1, 0, ckNew()); wzDraw(); ckFocus(i + 1); }
    else if (ev.key === "Backspace" && !t.value && H.ck.length > 1) { ev.preventDefault(); hwSync(); H.ck.splice(i, 1); wzDraw(); ckFocus(Math.max(0, i - 1)); }
    else if (ev.altKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) { ev.preventDefault(); hwSync(); const j = i + (ev.key === "ArrowUp" ? -1 : 1); ckMove(i, j); ckFocus(Math.max(0, Math.min(H.ck.length - 1, j))); } });
  document.addEventListener("change", ev => { if (!WZ.open || !WZ.hw || !ev.target.classList || !ev.target.classList.contains("wz-cks")) return; hwSync(); const it = WZ.hw.ck[+ev.target.dataset.i]; if (it) { it.r = ev.target.value; it.days = it.days || []; if (it.r !== "1") delete it.wk; wzDraw(); } });
  let ckDrag = -1;
  document.addEventListener("dragstart", ev => { const g = ev.target.closest && ev.target.closest(".wz-ckg"); if (!g || !WZ.hw) return; const r = g.closest(".wz-ckr"); ckDrag = +r.dataset.i; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", String(ckDrag)); ev.dataTransfer.setDragImage(r, 12, 16); });
  document.addEventListener("dragover", ev => { if (ckDrag >= 0 && ev.target.closest && ev.target.closest(".wz-ckr")) ev.preventDefault(); });
  document.addEventListener("drop", ev => { const r = ckDrag >= 0 && ev.target.closest && ev.target.closest(".wz-ckr"); if (!r || !WZ.hw) return; ev.preventDefault(); hwSync(); const from = ckDrag; ckDrag = -1; ckMove(from, +r.dataset.i); });
  document.addEventListener("dragend", () => { ckDrag = -1; });
  document.addEventListener("paste", ev => { if (!WZ.open || !WZ.hw) return; const fs = [...(ev.clipboardData && ev.clipboardData.files || [])].filter(f => /^image\//.test(f.type)); if (fs.length) { ev.preventDefault(); hwAdd(fs); } });
  document.addEventListener("dragover", ev => { const z = ev.target.closest && ev.target.closest("#wz-hwz"); if (WZ.hw && z) { ev.preventDefault(); z.classList.add("dr"); } });
  document.addEventListener("dragleave", ev => { const z = document.getElementById("wz-hwz"); if (z) z.classList.remove("dr"); });
  document.addEventListener("drop", ev => { const z = ev.target.closest && ev.target.closest("#wz-hwz"); if (!WZ.hw || !z) return; ev.preventDefault(); z.classList.remove("dr"); hwAdd([...ev.dataTransfer.files]); });
  document.addEventListener("change", ev => { if (WZ.hw && ev.target.id === "wz-hwfile") { const f = [...ev.target.files]; ev.target.value = ""; hwAdd(f); } });
  document.addEventListener("click", ev => { if (WZ.open) wzClick(ev); }); document.addEventListener("change", ev => { if (WZ.open) wzChange(ev); }); document.addEventListener("keydown", ev => { if (WZ.open && (ev.key === "Enter" || ev.key === " ") && ev.target && ev.target.classList && ev.target.classList.contains("wz-ac")) { ev.preventDefault(); ev.target.click(); return; } if (WZ.open && ev.key === "Enter" && ev.target && ev.target.id === "wz-ctv") { ev.preventDefault(); const b = document.querySelector("[data-z=ctA]"); if (b) b.click(); return; } if (WZ.open && ev.key === "Escape") { if (WZ.hw) { hwSync(); WZ.hw = null; wzDraw(); } else if (WZ.am && !WZ.ct && !WZ.cm && !WZ.ep && !WZ.rs && !WZ.hs && !WZ.ed) { WZ.am = null; wzDropBlank(); WZ.er = null; wzDraw(); } else if (WZ.ct) { WZ.ct = null; wzDraw(); } else if (WZ.cm) { WZ.cm = null; wzDraw(); } else if (WZ.ep) { WZ.ep = null; wzDraw(); } else if (WZ.rs) { WZ.rs = null; wzDraw(); } else if (WZ.hs) { WZ.hs = false; wzDraw(); } else if (WZ.ed) { WZ.ed = null; wzDraw(); } else wzClose(); } });
  window.addEventListener("keydown", ev => { if (!WZ.open || !(ev.ctrlKey || ev.metaKey) || ev.altKey) return; const k = ev.code; if (k !== "KeyZ" && k !== "KeyY") return; if (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return; ev.preventDefault(); ev.stopImmediatePropagation(); wzUndo(k === "KeyZ" && !ev.shiftKey ? true : false); }, true);
  document.addEventListener("contextmenu", ev => { if (!WZ.open) return; if (!ev.target.closest || !ev.target.closest("#wz-ov")) return; const pt = ev.target.closest(".wz-pt"); if (pt && pt.dataset.h) { ev.preventDefault(); if (!pt.classList.contains("lk")) habEd(pt.dataset.h, pt.dataset.od); return; } if (pt && !pt.classList.contains("lk")) { ev.preventDefault(); WZ.pe = { id: pt.dataset.id, d: pt.dataset.d, s: +pt.dataset.s, du: +pt.dataset.du }; wzDraw(); return; } const s = ev.target.closest(".wz-sl2:not(.wz-pt)"); if (!s || s.classList.contains("lk")) { if (WZ.cm) { WZ.cm = null; wzDraw(); } return; } ev.preventDefault(); WZ.cm = { x: ev.clientX, y: ev.clientY, k: s.dataset.k, d: s.dataset.d, ri: s.dataset.ri }; wzDraw(); });
  /* «Личный план» (меню): тот же мастер, но только личное и сразу сетка. Рабочий черновик не пишется вовсе (WZ.np), неделя «Плана недели» возвращается при закрытии (WZ.wm) */
  const openPers = async mon => { const m = mon || wkMon(todayISO()); if (!WZ.open) WZ.wm = W.mon; try { await Promise.race([revPull(m), new Promise(r => setTimeout(r, 1200))]); } catch (e) {} if (WZ.open && WZ.ly !== "p") return; W.mon = m; WZ.np = 1; WZ.ly = "p"; wzOpen(); WZ.st = 6; WZ.hs = false; WZ.di = null; WZ.am = null; wzOtSync(); wzDraw(); };
  acts.wzopen = async () => { document.querySelectorAll("[data-a=wzopen]").forEach(b => b.classList.add("bsy")); try { await Promise.race([Promise.all([revPull(W.mon), revPull(addDays(W.mon, -7))]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {} document.querySelectorAll("[data-a=wzopen].bsy").forEach(b => b.classList.remove("bsy")); wzOpen(); };
  try { const dr = JSON.parse(localStorage.getItem(WZDK) || "null"); if (dr && dr.open && dr.cats) { W.mon = dr.mon || W.mon; setTimeout(() => { if (!WZ.open && X.view() !== "today") { wzOpen(); setTimeout(() => { if (WZ.open) wzDraw(); }, 3500); } }, 1200); } } catch (e) {}
  if (window.APP_CONFIG && APP_CONFIG.TEST && window.__wkp) window.__wkp.wz = { sbRef: sb, b24Auto, b24Get, fit: wzFit, resolve: wzResolve, cd: () => catDict(), WZ, open: wzOpen, build: wzBuild, layout: wzLayout, accept: wzAccept, b24Moved, revGet, wzFrom, commit: wzCommit, debt: wzDebt }, window.__wkp.ck = { CK, ckItems, ckDone, ckTick, ckMerge };
  /* блоки дня для экрана «Сегодня»: плитки плана + встречи календаря, которых в плане ещё нет */
  function day(d) {
    if (!W.mon) W.mon = startMon();
    const pl = planAll(d), r = pl.map(x => ({ id: x.t.id, s: x.s, e: x.e, n: tName(x.t), c: isP(x.t) ? PCL : colorOf(x.t), pers: isP(x.t) ? 1 : 0, done: !!x.t.done, room: roomFor(x.t) })), mon = addDays(d, -((parseISO(d).getDay() + 6) % 7)), c = parseISO(d).getDay() % 6 ? b24View(mon) : null, dis = b24Dis();
    if (c && c.j) (c.j.events || []).forEach(e => {
      if (e.allDay || String(e.at).slice(0, 10) !== d || dis[e.id + "|" + d]) return; const sp = b24Span(e); if (!sp) return;
      if (pl.some(x => x.s < sp.a + sp.d && x.e > sp.a && (x.t.title || "").trim().toLowerCase() === String(e.name || "").trim().toLowerCase())) return;
      r.push({ s: sp.a, e: sp.a + sp.d, n: e.name || "Встреча", c: catCol(b24Cat(e.name)) || "#7b8794", cal: 1, room: e.loc && RM.ok && rmId(e.loc) ? rmShort(rmId(e.loc)).replace(/^\d\s*этаж\s*/i, "") : "" });
    });
    pHab(d).forEach(x => r.push({ s: x.s, e: x.e, n: x.h.n, c: PCL, pers: 1, hab: 1 }));   // зал, урок: только на шкале времени
    return r;
  }
  return { html, day, off: dayOff, openPers, hab: d => pHab(d).map(x => [x.s, x.e]) };
};
