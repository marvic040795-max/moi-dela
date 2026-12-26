/* «Личный план» — личные дела на день с ёмкостью: ты сам задаёшь окна (когда реально свободен), берёшь дела из своих списков,
   видишь, влезают ли они, и сколько запаса осталось. Всё отдельно от рабочего «Плана недели»: не попадает ни в ссылку руководителю,
   ни в рабочую аналитику. Грузится лениво (loadPers в index.html), 7 дней Пн–Вс, работает и на телефоне.
   Хранение: на неделю одна строка user_settings `pp:<понедельник>` {d:{<дата>:{w:[[с,по]…] окна в минутах, q:[id дел по порядку], f:[id главных]}}, at}
   + localStorage `mytasks_pp_<пн>`; оценка длительности — обычное поле задачи est_minutes. Миграция не нужна. */
window.PERS_INIT = function (X) {
  const { S, ic, esc, $, render, toast, mtopHTML, upd, toggleDone, todayISO, addDays, parseISO, pad2, acts, isPers, wkMon } = X;
  const sbg = () => X.sb(), viewg = () => X.view();
  const KEY = d => "mytasks_pp_" + d, DK = d => "pp:" + d;
  const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"], WD = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"], WDL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
  const P = { d: todayISO(), cache: {}, ls: "", q: "", more: 0, od: false, doneOpen: false, win: { a: "", b: "" } };
  const jg = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const js = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const hh = m => pad2(Math.floor(m / 60) % 24) + ":" + pad2(m % 60), fh = m => { m = Math.max(0, Math.round(m)); return Math.floor(m / 60) + ":" + pad2(m % 60); };
  const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const dayLbl = d => { const x = parseISO(d); return WD[x.getDay()] + " " + x.getDate() + " " + MON[x.getMonth()]; };
  const dur = t => t.est_minutes > 0 ? t.est_minutes : 30;

  /* ---------- хранение недели ---------- */
  const wkOf = d => { const m = wkMon(d); if (!P.cache[m]) { const c = jg(KEY(m), null); P.cache[m] = c && c.d ? c : { d: {}, at: 0 }; } return P.cache[m]; };
  const dget = d => { const w = wkOf(d); return w.d[d] || { w: [], q: [], f: [] }; };
  const dedit = d => { const w = wkOf(d); if (!w.d[d]) w.d[d] = { w: [], q: [], f: [] }; return w.d[d]; };
  const pt = {};
  async function push(m) {
    const c = sbg(); if (!c || !S.user) return false; const w = P.cache[m]; if (!w) return false;
    try { const r = await c.from("user_settings").upsert({ user_id: S.user.id, key: DK(m), data: w, updated_at: new Date().toISOString() }, { onConflict: "user_id,key" }); if (r.error) throw r.error; return true; } catch (e) { return false; }
  }
  const save = d => { const m = wkMon(d), w = wkOf(d); w.at = Date.now(); js(KEY(m), w); clearTimeout(pt[m]); pt[m] = setTimeout(() => push(m), 700); };
  const pulled = {};
  async function pull(d) {
    const m = wkMon(d); if (pulled[m]) return; const c = sbg(); if (!c || !S.user) return; pulled[m] = 1;
    try { const r = await c.from("user_settings").select("data").eq("user_id", S.user.id).eq("key", DK(m)).maybeSingle(); if (r.error) { pulled[m] = 0; return; } const rd = r.data && r.data.data, loc = wkOf(d);
      if (rd && rd.d && (rd.at || 0) > (loc.at || 0)) { P.cache[m] = rd; js(KEY(m), rd); if (viewg() === "pers") rr(); else if (viewg() === "today") render(); } else if ((loc.at || 0) && (!rd || (rd.at || 0) < loc.at)) push(m); } catch (e) { pulled[m] = 0; }
  }

  /* ---------- окна ---------- */
  const normW = ws => { const a = ws.filter(x => x[1] - x[0] >= 5).sort((x, y) => x[0] - y[0]), o = []; a.forEach(x => { const l = o[o.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else o.push([x[0], x[1]]); }); return o; };
  function pTime(s) { s = String(s || "").trim().replace(/\s+/g, ""); let m = s.match(/^(\d{1,2})[:.](\d{2})$/) || s.match(/^(\d{1,2})(\d{2})$/) || s.match(/^(\d{1,2})$/); if (!m) return null; const h = +m[1], mi = m[2] ? +m[2] : 0; if (h > 24 || mi > 59 || (h === 24 && mi)) return null; return h * 60 + mi; }
  /* часы дня: вписанные на этот день; если не вписаны — обычные из мастера недели (PR.pwin); x = «в этот день свободного времени нет» */
  const winOf = d => { const D = dget(d); return D.w.length || D.x ? D.w : null; }, wn = d => winOf(d) || (X.PR && X.PR.pwin ? [X.PR.pwin[X.dayOff(d) ? "we" : "wd"].slice()] : []);
  const wedit = d => { const w = wn(d).map(x => x.slice()), D = dedit(d); D.w = w; return D; };
  const capTotal = d => wn(d).reduce((s, x) => s + x[1] - x[0], 0);

  /* ---------- дела ---------- */
  const alive = id => { const t = S.tasks[id]; return t && !t.parent_id ? t : null; };
  function qOf(d) { return dget(d).q.map(alive).filter(Boolean); }
  function queuedAnywhere() { const s = new Set(); Object.keys(P.cache).forEach(m => { const w = P.cache[m]; Object.keys(w.d).forEach(dd => (w.d[dd].q || []).forEach(id => { const t = S.tasks[id]; if (t && !t.done) s.add(id); })); }); return s; }
  function flow(d) {
    const D = dget(d), today = todayISO(), now = d === today ? nowMin() : d < today ? 1441 : 0, f = D.f || [];
    const onT = Object.values(S.tasks).filter(t => t.plan_start && !t.done && X.dayOf(t.plan_start) === d).map(t => { const s = X.minOf(t.plan_start); return [s, s + dur(t), t.id]; }).concat(X.hab(d)), pl = new Set(onT.map(x => x[2]));
    let ws = wn(d).map(x => [Math.max(x[0], now), x[1]]); onT.forEach(b => { const o = []; ws.forEach(x => { if (b[1] <= x[0] || b[0] >= x[1]) return o.push(x); if (b[0] > x[0]) o.push([x[0], b[0]]); if (b[1] < x[1]) o.push([b[1], x[1]]); }); ws = o; }); ws = ws.filter(x => x[1] - x[0] >= 5);
    const tasks = qOf(d), open = tasks.filter(t => !t.done && !pl.has(t.id)).sort((a, b) => (f.includes(b.id) ? 1 : 0) - (f.includes(a.id) ? 1 : 0)), done = tasks.filter(t => t.done);
    let wi = 0, cur = ws.length ? ws[0][0] : 0; const rows = [];
    open.forEach(t => { const du = dur(t); let s = null; while (wi < ws.length) { if (cur < ws[wi][0]) cur = ws[wi][0]; if (cur + du <= ws[wi][1]) { s = cur; cur += du; break; } wi++; } rows.push({ t, du, s, e: s == null ? null : s + du }); });
    const cap = ws.reduce((x, y) => x + y[1] - y[0], 0), plan = open.reduce((x, t) => x + dur(t), 0), dn = done.reduce((x, t) => x + dur(t), 0);
    return { rows, done, cap, plan, dn, free: cap - plan, total: capTotal(d) };
  }
  function addTo(id, d) {
    const t = S.tasks[id]; if (!t) return; Object.keys(P.cache).forEach(m => { const w = P.cache[m]; Object.keys(w.d).forEach(dd => { const D = w.d[dd]; if ((D.q || []).includes(id)) { D.q = D.q.filter(x => x !== id); D.f = (D.f || []).filter(x => x !== id); w.at = Date.now(); js(KEY(m), w); } }); });
    const D = dedit(d); D.q.push(id); save(d); const old = t.due;
    if (old && old < d) { upd(id, { due: d }); toast("В плане на " + dayLbl(d) + ". Срок сдвинут: был " + old.slice(8, 10) + "." + old.slice(5, 7), { buttons: [["Вернуть срок", () => { upd(id, { due: old }); rr(); }]] }); }
    rr();
  }
  const dropFrom = (id, d) => { const D = dedit(d); D.q = D.q.filter(x => x !== id); D.f = (D.f || []).filter(x => x !== id); save(d); };

  /* ---------- отрисовка ---------- */
  const svg = (p, s) => '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>";
  const UP = svg('<path d="M6 15l6-6 6 6"/>'), DN = svg('<path d="M6 9l6 6 6-6"/>');
  function weekHTML() {
    const m = wkMon(P.d), today = todayISO();
    return '<div class="pp-wk"><button class="pp-nv" data-a="ppwk" data-n="-7" aria-label="Неделя назад">' + svg('<path d="M15 6l-6 6 6 6"/>', 18) + '</button><div class="pp-days">' + [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(m, i), x = parseISO(d), fl = flow(d), tot = fl.total, used = fl.plan + fl.dn, pc = tot ? used / tot : 0, cl = !tot ? "" : pc > 1 ? " rd" : pc > .8 ? " am" : " gn";
      return '<button class="pp-dy' + (d === P.d ? " on" : "") + (d === today ? " td" : "") + cl + '" data-a="ppday" data-d="' + d + '"><b>' + WD[x.getDay()] + "</b><span>" + x.getDate() + "</span><i><u style=\"width:" + Math.min(100, Math.round(pc * 100)) + '%"></u></i><em>' + (tot ? fh(used) + "/" + fh(tot) : "нет окон") + "</em></button>";
    }).join("") + '</div><button class="pp-nv" data-a="ppwk" data-n="7" aria-label="Неделя вперёд">' + svg('<path d="M9 6l6 6-6 6"/>', 18) + '</button><button class="pp-tb" data-a="pptoday">Сегодня</button></div>';
  }
  function winHTML() {
    const D = dget(P.d), prev = dget(addDays(P.d, -1)), week = wkOf(P.d);
    return '<section class="pp-c"><div class="pp-h"><b>Окна: когда ты свободен</b><span>' + (D.w.length ? fh(capTotal(P.d)) + " всего" : "") + '</span></div><div class="pp-chs">' + (D.w.length ? D.w.map((x, i) => '<span class="pp-ch">' + hh(x[0]) + "–" + (x[1] === 1440 ? "24:00" : hh(x[1])) + '<button data-a="ppwdel" data-i="' + i + '" aria-label="Убрать окно">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 13) + "</button></span>").join("") : '<span class="pp-mt">Окон нет: добавь время, в которое реально можешь заниматься делами. Без окон нечем мерить, влезает план или нет.</span>') + '</div>'
      + '<div class="pp-wf"><input class="pp-in" id="pp-wa" data-pp="wa" placeholder="с 19:00" value="' + esc(P.win.a) + '" inputmode="numeric" autocomplete="off"><span>–</span><input class="pp-in" id="pp-wb" data-pp="wb" placeholder="до 22:00" value="' + esc(P.win.b) + '" inputmode="numeric" autocomplete="off"><button class="pp-b ok" data-a="ppwadd">＋ Окно</button></div>'
      + '<div class="pp-ac">' + (prev.w.length && !D.w.length ? '<button class="pp-lk" data-a="ppwcp" data-k="prev">Как вчера</button>' : "") + (D.w.length ? '<button class="pp-lk" data-a="ppwcp" data-k="week">Скопировать на дни недели без окон</button><button class="pp-lk" data-a="ppwclr">Очистить</button>' : "") + (!D.w.length && !prev.w.length && Object.keys(week.d).length === 0 && jg(KEY(addDays(wkMon(P.d), -7)), null) ? '<button class="pp-lk" data-a="ppwcp" data-k="lastw">Как на прошлой неделе</button>' : "") + "</div></section>";
  }
  function sumHTML(fl) {
    const today = todayISO(), isT = P.d === today; if (!fl.total) return "";
    const used = fl.plan, pc = fl.cap ? used / fl.cap : (used ? 2 : 0), cl = pc > 1 ? "rd" : pc > .8 ? "am" : "gn";
    return '<section class="pp-c pp-sm ' + cl + '"><div class="pp-bar"><i style="width:' + Math.min(100, Math.round(pc * 100)) + '%"></i></div><div class="pp-nums"><span>' + (isT ? "Осталось в окнах" : "В окнах") + " <b>" + fh(fl.cap) + "</b></span><span>В плане <b>" + fh(used) + "</b></span><span>" + (fl.free >= 0 ? "Запас <b>" + fh(fl.free) + "</b>" : "Не влезает <b>" + fh(-fl.free) + "</b>") + "</span>" + (fl.dn ? "<span>Сделано <b>" + fh(fl.dn) + "</b></span>" : "") + "</div>"
      + '<div class="pp-tip">' + (fl.free < 0 ? "План больше окон: убери дело или сдвинь на другой день. Лучше решить сейчас, чем вечером «в шоке»." : pc > .8 ? "Плотно. Всё идёт впритык, первая же задержка сдвинет остальное. Оставь запас хотя бы на пятую часть." : used ? "Запас есть: это нормально, он защищает от срыва плана." : "Возьми дела из списка ниже.") + "</div></section>";
  }
  const estIn = t => '<input class="pp-est" data-pp="est" data-id="' + t.id + '" value="' + (t.est_minutes > 0 ? t.est_minutes : "") + '" placeholder="30" inputmode="numeric" title="Сколько займёт, минут (можно 1,5ч)" aria-label="Минут">';
  const lsName = t => { const l = S.lists[t.list_id]; return l ? l.name : ""; };
  function planHTML(fl) {
    const f = dget(P.d).f || []; let h = '<section class="pp-c"><div class="pp-h"><b>План на день</b><span>' + (fl.rows.length ? fl.rows.length + " дел" : "") + "</span></div>";
    if (!fl.rows.length) h += '<div class="pp-mt pp-pad">' + (fl.done.length ? "Всё из плана сделано." : "Пока пусто. Возьми дела из списка ниже кнопкой «＋ В день».") + "</div>";
    fl.rows.forEach((r, i) => { const t = r.t, st = f.includes(t.id);
      h += '<div class="pp-r' + (r.s == null ? " ov" : "") + '"><button class="pp-ck" data-a="ppdone" data-id="' + t.id + '" aria-label="Готово"></button><div class="pp-tm">' + (r.s == null ? "не влезает" : hh(r.s) + "–" + hh(r.e)) + '</div><div class="pp-tt">' + esc(t.title) + (lsName(t) ? "<small>" + esc(lsName(t)) + "</small>" : "") + "</div>" + estIn(t)
        + '<div class="pp-ib"><button class="pp-ic' + (st ? " on" : "") + '" data-a="ppstar" data-id="' + t.id + '" title="Главное на день (до трёх)" aria-label="Главное">' + ic("star", 16) + '</button><button class="pp-ic" data-a="ppmv" data-id="' + t.id + '" data-n="-1" aria-label="Выше"' + (i ? "" : " disabled") + ">" + UP + '</button><button class="pp-ic" data-a="ppmv" data-id="' + t.id + '" data-n="1" aria-label="Ниже"' + (i < fl.rows.length - 1 ? "" : " disabled") + ">" + DN + '</button><button class="pp-ic" data-a="ppdrop" data-id="' + t.id + '" title="Убрать из дня" aria-label="Убрать из дня">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 15) + "</button></div></div>"; });
    if (fl.rows.length) h += '<div class="pp-ac"><button class="pp-lk" data-a="pptom">Невыполненное → на ' + dayLbl(addDays(P.d, 1)) + "</button></div>";
    if (fl.done.length) h += '<button class="pp-more" data-a="ppdo">' + (P.doneOpen ? "Скрыть сделанное" : "Сделано: " + fl.done.length) + "</button>" + (P.doneOpen ? fl.done.map(t => '<div class="pp-r dn"><button class="pp-ck on" data-a="ppdone" data-id="' + t.id + '" aria-label="Вернуть">' + svg('<path d="M5 12l5 5 9-10"/>', 14) + '</button><div class="pp-tm"></div><div class="pp-tt">' + esc(t.title) + "</div></div>").join("") : "");
    return h + "</section>";
  }
  function poolList() {
    const q = P.q.trim().toLowerCase(), qd = queuedAnywhere(), today = todayISO();
    return Object.values(S.tasks).filter(t => !t.done && !t.parent_id && t.status !== "someday" && !qd.has(t.id) && isPers(t) && (!P.ls || t.list_id === P.ls) && (!q || String(t.title).toLowerCase().includes(q)) && (!P.od || (t.due && t.due < today)))
      .sort((a, b) => (a.due || "9999") < (b.due || "9999") ? -1 : (a.due || "9999") > (b.due || "9999") ? 1 : 0);
  }
  function poolHTML() {
    const today = todayISO(), all = Object.values(S.tasks).filter(t => !t.done && !t.parent_id && t.status !== "someday" && isPers(t)), od = all.filter(t => t.due && t.due < today), list = poolList(), lim = 25 + P.more * 25, ls = {};
    all.forEach(t => { if (t.list_id && S.lists[t.list_id]) ls[t.list_id] = S.lists[t.list_id].name; });
    let h = '<section class="pp-c"><div class="pp-h"><b>Взять в день</b><span>' + list.length + " из " + all.length + "</span></div>";
    if (od.length) h += '<div class="pp-od"><span>Просрочено: <b>' + od.length + '</b>. Это уже долг, а не план. Из просрочки тяжело выбирать.</span><button class="pp-b" data-a="ppodf">' + (P.od ? "Показать все" : "Только просроченные") + '</button><button class="pp-b" data-a="ppodc">Убрать срок у всех просроченных</button></div>';
    h += '<div class="pp-fl"><select class="pp-in" data-pp="ls" aria-label="Список"><option value="">Все списки</option>' + Object.keys(ls).sort((a, b) => ls[a].localeCompare(ls[b])).map(id => '<option value="' + id + '"' + (P.ls === id ? " selected" : "") + ">" + esc(ls[id]) + "</option>").join("") + '</select><input class="pp-in" data-pp="q" placeholder="Поиск" value="' + esc(P.q) + '" autocomplete="off"></div><div id="pp-pl">' + poolRows(list, lim) + "</div></section>";
    return h;
  }
  function poolRows(list, lim) {
    const today = todayISO(); if (!list.length) return '<div class="pp-mt pp-pad">Ничего не найдено.</div>';
    return list.slice(0, lim).map(t => { const dd = t.due ? Math.round((parseISO(today) - parseISO(t.due)) / 864e5) : null, dc = dd == null ? "" : dd > 0 ? '<span class="pp-due rd">просрочено на ' + dd + " дн</span>" : dd === 0 ? '<span class="pp-due am">сегодня</span>' : '<span class="pp-due">до ' + t.due.slice(8, 10) + "." + t.due.slice(5, 7) + "</span>";
      return '<div class="pp-r pp-pr"><div class="pp-tt">' + esc(t.title) + "<small>" + esc(lsName(t)) + "</small></div>" + dc + estIn(t) + '<button class="pp-b ok" data-a="ppadd" data-id="' + t.id + '">＋ В день</button></div>'; }).join("") + (list.length > lim ? '<button class="pp-more" data-a="ppmore">Показать ещё (' + (list.length - lim) + ")</button>" : "");
  }
  function body() {
    const fl = flow(P.d), x = parseISO(P.d), isT = P.d === todayISO();
    return weekHTML() + '<div class="pp-dl">' + (isT ? "Сегодня, " : "") + WDL[x.getDay()] + ", " + x.getDate() + " " + MON[x.getMonth()] + "</div>" + winHTML() + sumHTML(fl) + planHTML(fl) + poolHTML();
  }
  const rr = () => { const r = $("pp-root"); if (!r) return; const a = document.activeElement, id = a && a.id, st = r.closest(".scroll") ? r.closest(".scroll").scrollTop : 0; r.innerHTML = body(); const sc = r.closest(".scroll"); if (sc) sc.scrollTop = st; if (id) { const e = $(id); if (e) { e.focus(); try { e.setSelectionRange(e.value.length, e.value.length); } catch (x) {} } } };
  function html(vi) {
    pull(P.d); styles();
    return '<div id="main" class="pane" style="flex:1">' + mtopHTML(vi, 1, "") + '<div class="scroll" id="list"><div class="pp"><div class="pp-sheet"><div class="pp-title"><button class="pp-b" data-a="view" data-v="today">← Сегодня</button><h1>Личный план</h1><span>окна, дела на день и запас: влезает ли план</span></div><div id="pp-root">' + body() + "</div></div></div></div></div>";
  }

  /* ---------- действия ---------- */
  const A = {
    ppday(a) { P.d = a.dataset.d; P.win = { a: "", b: "" }; pull(P.d); rr(); },
    pptoday() { P.d = todayISO(); P.win = { a: "", b: "" }; pull(P.d); rr(); },
    ppwk(a) { P.d = addDays(P.d, +a.dataset.n); P.win = { a: "", b: "" }; pull(P.d); rr(); },
    ppwadd() { const s = pTime($("pp-wa") && $("pp-wa").value), e = pTime($("pp-wb") && $("pp-wb").value); if (s == null || e == null || e - s < 5) { toast("Впиши окно: например с 19:00 до 22:00"); return; } const D = dedit(P.d); D.w = normW(D.w.concat([[s, e]])); save(P.d); P.win = { a: "", b: "" }; rr(); const i = $("pp-wa"); if (i) i.focus(); },
    ppwdel(a) { const D = dedit(P.d); D.w.splice(+a.dataset.i, 1); save(P.d); rr(); },
    ppwclr() { const D = dedit(P.d); D.w = []; save(P.d); rr(); },
    ppwcp(a) {
      const k = a.dataset.k; if (k === "prev") { const D = dedit(P.d); D.w = dget(addDays(P.d, -1)).w.map(x => x.slice()); save(P.d); }
      else if (k === "week") { const src = dget(P.d).w, m = wkMon(P.d); let n = 0; for (let i = 0; i < 7; i++) { const d = addDays(m, i); if (d !== P.d && !dget(d).w.length) { dedit(d).w = src.map(x => x.slice()); save(d); n++; } } toast("Окна скопированы на дней: " + n); }
      else if (k === "lastw") { const m = wkMon(P.d), pm = addDays(m, -7), pw = jg(KEY(pm), null); let n = 0; if (pw && pw.d) for (let i = 0; i < 7; i++) { const s = pw.d[addDays(pm, i)]; if (s && s.w && s.w.length) { dedit(addDays(m, i)).w = s.w.map(x => x.slice()); n++; } } if (n) save(m); else toast("На прошлой неделе окон не было"); }
      rr();
    },
    ppadd(a) { addTo(a.dataset.id, P.d); },
    ppdrop(a) { dropFrom(a.dataset.id, P.d); rr(); },
    ppdone(a) { const id = a.dataset.id; toggleDone(id); render(); },
    ppstar(a) { const D = dedit(P.d), id = a.dataset.id; D.f = D.f || []; if (D.f.includes(id)) D.f = D.f.filter(x => x !== id); else if (D.f.length >= 3) { toast("Главных на день не больше трёх: выбери самое важное"); return; } else D.f.push(id); save(P.d); rr(); },
    ppmv(a) { const D = dedit(P.d), id = a.dataset.id, n = +a.dataset.n, open = qOf(P.d).filter(t => !t.done).map(t => t.id), i = open.indexOf(id), j = i + n; if (i < 0 || j < 0 || j >= open.length) return; const o2 = open.slice(); o2.splice(i, 1); o2.splice(j, 0, id); const rest = D.q.filter(x => !o2.includes(x)); D.q = o2.concat(rest); save(P.d); rr(); },
    pptom() { const open = qOf(P.d).filter(t => !t.done), tom = addDays(P.d, 1); if (!open.length) return; const D = dedit(P.d), T = dedit(tom); open.forEach(t => { D.q = D.q.filter(x => x !== t.id); D.f = (D.f || []).filter(x => x !== t.id); T.q.push(t.id); }); save(P.d); save(tom); toast("Перенёс на " + dayLbl(tom) + ": " + open.length); rr(); },
    ppdo() { P.doneOpen = !P.doneOpen; rr(); },
    ppmore() { P.more++; rr(); },
    ppodf() { P.od = !P.od; P.more = 0; rr(); },
    ppodc() {
      const today = todayISO(), od = Object.values(S.tasks).filter(t => !t.done && !t.parent_id && t.status !== "someday" && isPers(t) && t.due && t.due < today); if (!od.length) return;
      if (!confirm("Убрать срок у просроченных дел: " + od.length + "?\nСами дела останутся в списках, пропадёт только красная просрочка. Это можно отменить сразу после.")) return;
      const old = od.map(t => [t.id, t.due]); old.forEach(o => upd(o[0], { due: null })); toast("Срок убран у дел: " + old.length, { ms: 12000, buttons: [["Вернуть", () => { old.forEach(o => upd(o[0], { due: o[1] })); rr(); }]] }); rr();
    }
  };
  Object.assign(acts, A);

  document.addEventListener("change", e => {
    const el = e.target, k = el && el.dataset && el.dataset.pp; if (!k || viewg() !== "pers") return;
    if (k === "est") { const t = S.tasks[el.dataset.id]; if (!t) return; const v = parseEst(el.value); upd(t.id, { est_minutes: v }); rr(); }
    else if (k === "ls") { P.ls = el.value; P.more = 0; rr(); }
  });
  document.addEventListener("input", e => {
    const el = e.target, k = el && el.dataset && el.dataset.pp; if (!k || viewg() !== "pers") return;
    if (k === "q") { P.q = el.value; P.more = 0; const p = $("pp-pl"); if (p) p.innerHTML = poolRows(poolList(), 25); }
    else if (k === "wa") P.win.a = el.value; else if (k === "wb") P.win.b = el.value;
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" || !e.target || viewg() !== "pers") return; const k = e.target.dataset && e.target.dataset.pp;
    if (k === "wa") { e.preventDefault(); const b = $("pp-wb"); if (b) b.focus(); } else if (k === "wb") { e.preventDefault(); A.ppwadd(); }
    else if (k === "est") { e.preventDefault(); e.target.blur(); }
  });
  function parseEst(s) {   // «45» мин; «1,5ч»/«2ч» часы; «1:30» ч:мм; пусто — убрать оценку (по умолчанию 30)
    s = String(s || "").trim().toLowerCase().replace(/\s+/g, ""); if (!s) return null; let m;
    if ((m = s.match(/^(\d+):(\d{1,2})$/))) return Math.max(1, +m[1] * 60 + +m[2]);
    if ((m = s.match(/^(\d+(?:[.,]\d+)?)(ч|h|час|часа|часов)$/))) return Math.max(1, Math.round(parseFloat(m[1].replace(",", ".")) * 60));
    if ((m = s.match(/^(\d+)(м|m|мин)?$/))) return Math.max(1, +m[1]);
    if ((m = s.match(/^(\d+[.,]\d+)$/))) return Math.max(1, Math.round(parseFloat(m[1].replace(",", ".")) * 60));
    return null;
  }

  let st = false;
  function styles() {
    if (st) return; st = true; const s = document.createElement("style");
    s.textContent = ".pp{width:100%;max-width:860px;margin:0 auto;padding:4px 0 90px}.pp-sheet{background:var(--solid);border:1px solid var(--ln);border-radius:22px;padding:2px 22px 26px;color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.05),0 10px 34px rgba(0,0,0,.06)}"
      + ".pp-title{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;padding:20px 2px 10px}.pp-title h1{font-size:30px;font-weight:700;letter-spacing:-.01em}.pp-title span{color:var(--sub);font-size:13px}"
      + ".pp-wk{display:flex;align-items:stretch;gap:6px;margin:4px 0 8px}.pp-days{flex:1;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;min-width:0}"
      + ".pp-nv,.pp-tb{border:1px solid var(--ln);background:var(--hov);color:var(--tx);border-radius:12px;cursor:pointer;font:inherit;display:flex;align-items:center;justify-content:center;padding:0 9px}.pp-tb{font-size:13px;padding:0 12px}.pp-nv:hover,.pp-tb:hover{background:var(--ln)}"
      + ".pp-dy{border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:14px;padding:8px 4px 7px;cursor:pointer;font:inherit;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;transition:border-color .15s,background .15s}.pp-dy b{font-size:12px;color:var(--sub);font-weight:600}.pp-dy span{font-size:17px;font-weight:700}.pp-dy em{font-style:normal;font-size:10.5px;color:var(--sub);white-space:nowrap}"
      + ".pp-dy i{display:block;width:78%;height:4px;border-radius:9px;background:var(--hov);overflow:hidden;margin:2px 0}.pp-dy u{display:block;height:100%;background:var(--sub);border-radius:9px;transition:width .4s}.pp-dy.gn u{background:#22c55e}.pp-dy.am u{background:#f59e0b}.pp-dy.rd u{background:#ef4444}"
      + ".pp-dy.td b{color:var(--acc)}.pp-dy.on{border-color:var(--acc);background:var(--hov);box-shadow:0 0 0 1px var(--acc) inset}"
      + ".pp-dl{font-size:15px;font-weight:600;margin:12px 2px 8px}.pp-dl::first-letter{text-transform:uppercase}"
      + ".pp-c{border:1px solid var(--ln);border-radius:16px;margin:0 0 12px;background:var(--solid);padding:12px 14px}.pp-h{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}.pp-h b{font-size:15.5px}.pp-h span{color:var(--sub);font-size:12.5px;margin-left:auto}"
      + ".pp-chs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.pp-ch{display:inline-flex;align-items:center;gap:6px;background:rgba(34,197,94,.14);color:#15803d;border-radius:999px;padding:5px 6px 5px 13px;font-size:14px;font-weight:600}.pp-ch button{border:0;background:transparent;color:inherit;cursor:pointer;padding:3px;border-radius:50%;display:inline-flex;opacity:.7}.pp-ch button:hover{opacity:1;background:rgba(0,0,0,.08)}"
      + ".pp-mt{color:var(--sub);font-size:13px;line-height:1.45}.pp-pad{padding:6px 2px 8px}.pp-wf{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.pp-wf span{color:var(--sub)}.pp-wf .pp-in{width:104px}"
      + ".pp-in{box-sizing:border-box;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:11px;padding:8px 11px;font:inherit;font-size:14px}.pp-in:focus,.pp-est:focus{outline:2px solid var(--acc);outline-offset:-1px}"
      + ".pp-b{display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:11px;padding:8px 13px;font:inherit;font-size:13.5px;cursor:pointer;white-space:nowrap;transition:transform .15s,background .15s}.pp-b:hover{background:var(--hov)}.pp-b:active{transform:scale(.97)}.pp-b.ok{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.pp-b.ok:hover{filter:brightness(1.07);background:var(--acc)}"
      + ".pp-ac{display:flex;gap:14px;flex-wrap:wrap;margin-top:8px}.pp-lk{border:0;background:transparent;color:var(--acc);font:inherit;font-size:13px;cursor:pointer;padding:4px 0}.pp-lk:hover{text-decoration:underline}"
      + ".pp-sm{border-width:1px}.pp-bar{height:9px;border-radius:99px;background:var(--hov);overflow:hidden}.pp-bar i{display:block;height:100%;border-radius:99px;background:#22c55e;transition:width .5s ease}.pp-sm.am .pp-bar i{background:#f59e0b}.pp-sm.rd .pp-bar i{background:#ef4444}"
      + ".pp-nums{display:flex;gap:6px 18px;flex-wrap:wrap;margin-top:9px;font-size:13px;color:var(--sub)}.pp-nums b{color:var(--tx);font-size:15px;margin-left:2px}.pp-tip{margin-top:7px;font-size:12.5px;color:var(--sub);line-height:1.45}.pp-sm.rd .pp-tip{color:#dc2626}.pp-sm.am .pp-tip{color:#b45309}"
      + ".pp-r{display:flex;align-items:center;gap:10px;padding:9px 2px;border-top:1px solid var(--ln)}.pp-r:first-of-type{border-top:0}.pp-tt{flex:1;min-width:0;font-size:14.5px;line-height:1.35;overflow-wrap:anywhere}.pp-tt small{display:block;color:var(--sub);font-size:11.5px;margin-top:1px}"
      + ".pp-tm{width:92px;flex:none;font-size:13px;font-weight:600;color:var(--acc);font-variant-numeric:tabular-nums}.pp-r.ov .pp-tm{color:#dc2626}.pp-r.dn .pp-tt{text-decoration:line-through;color:var(--sub)}.pp-r.dn{padding:6px 2px}"
      + ".pp-ck{width:24px;height:24px;border-radius:50%;border:2px solid var(--sub);background:transparent;cursor:pointer;padding:0;flex:none;display:inline-flex;align-items:center;justify-content:center;color:#fff;transition:background .15s,border-color .15s}.pp-ck:hover{border-color:var(--acc)}.pp-ck.on{background:var(--acc);border-color:var(--acc)}"
      + ".pp-est{width:54px;flex:none;box-sizing:border-box;text-align:center;border:1px solid var(--ln);background:transparent;color:var(--tx);border-radius:9px;padding:6px 4px;font:inherit;font-size:13px}"
      + ".pp-ib{display:flex;gap:2px;flex:none}.pp-ic{border:0;background:transparent;color:var(--sub);cursor:pointer;border-radius:8px;padding:5px;display:inline-flex}.pp-ic:hover:not(:disabled){background:var(--hov);color:var(--tx)}.pp-ic:disabled{opacity:.25;cursor:default}.pp-ic.on{color:#f59e0b}.pp-ic.on svg{fill:#f59e0b}"
      + ".pp-more{border:0;background:transparent;color:var(--sub);font:inherit;font-size:13px;cursor:pointer;padding:8px 2px}.pp-more:hover{color:var(--tx)}"
      + ".pp-od{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;background:rgba(239,68,68,.08);border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:13px;color:var(--tx)}.pp-od span{flex:1 1 240px;line-height:1.4}.pp-od b{color:#dc2626}"
      + ".pp-fl{display:flex;gap:8px;margin-bottom:6px;flex-wrap:wrap}.pp-fl .pp-in{flex:1 1 160px;min-width:0}.pp-pr{gap:8px}.pp-due{font-size:11.5px;color:var(--sub);white-space:nowrap}.pp-due.rd{color:#dc2626;font-weight:600}.pp-due.am{color:#b45309;font-weight:600}"
      + "@media(max-width:700px){.pp-sheet{padding:2px 10px 20px;border-radius:16px}.pp-title h1{font-size:25px}.pp-wk{flex-wrap:wrap}.pp-days{order:3;flex-basis:100%}.pp-nv{padding:8px 12px}.pp-tb{margin-left:auto;padding:8px 12px}.pp-r{flex-wrap:wrap}.pp-tm{width:auto;order:2}.pp-tt{flex-basis:100%;order:3}.pp-ck{order:1}.pp-est{order:4}.pp-ib{order:5;margin-left:auto}.pp-pr .pp-b{order:6}.pp-dy em{font-size:9px}}"
      + "@media(prefers-reduced-motion:reduce){.pp-bar i,.pp-dy u,.pp-b,.pp-dy{transition:none}}";
    document.head.appendChild(s);
  }
  /* ---------- блок для экрана «Сегодня» ---------- */
  const tw = { a: "", b: "" };
  function day(d) { pull(d); const fl = flow(d); return { ids: new Set(qOf(d).map(t => t.id)), win: wn(d), rows: fl.rows.map(r => ({ id: r.t.id, n: r.t.title, s: r.s, e: r.e })) }; }
  const loose = () => { const t0 = todayISO(), q = queuedAnywhere(); return Object.values(S.tasks).filter(t => !t.done && !t.parent_id && t.status !== "someday" && !q.has(t.id) && !t.plan_start && isPers(t) && (t.due === t0 || t.my_day_date === t0)); };
  function todayCard() {
    styles(); const t0 = todayISO(), D = { w: wn(t0) }, fl = flow(t0), L = loose(), prev = dget(addDays(t0, -1)), out = fl.rows.filter(r => r.s == null).length, dl = n => n + " " + (n % 10 === 1 && n % 100 !== 11 ? "дело" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "дела" : "дел");
    const txt = !D.w.length ? "Впиши, когда сегодня свободен, и разложу личные дела по часам." : out ? "Не влезает: " + dl(out) + ". Добавь время или сними лишнее." : fl.cap > 0 ? "Свободно ещё " + fh(fl.free) + " из " + fh(fl.cap) + "." : "Свободное время на сегодня прошло.";
    return '<div class="td-pc"><h4>Свободное время' + (X.lite() ? '<button class="ln" data-a="view" data-v="pers">Вся неделя</button>' : '<button class="ln" data-a="wzpers" title="Личные дела на сетке недели">Вся неделя</button>') + '</h4><p class="' + (out ? "wr" : "") + '">' + txt + '</p><div class="td-ch">' + D.w.map((x, i) => '<span class="c">' + hh(x[0]) + "–" + (x[1] === 1440 ? "24:00" : hh(x[1])) + '<button data-a="tdwdel" data-i="' + i + '" title="Убрать" aria-label="Убрать время">' + ic("x", 14) + "</button></span>").join("") +
      '<input id="td-wa" placeholder="19:00" inputmode="numeric" autocomplete="off" aria-label="Свободен с" value="' + esc(tw.a) + '">–<input id="td-wb" placeholder="22:00" inputmode="numeric" autocomplete="off" aria-label="Свободен до" value="' + esc(tw.b) + '"><button class="tool" data-a="tdwadd">Добавить</button>' + (prev.w.length && !D.w.length ? '<button class="tool" data-a="tdwprev">Как вчера</button>' : "") + "</div>" +
      (D.w.length && fl.cap > 0 && L.length ? '<button class="btn" data-a="tdput">Разложить ' + dl(L.length) + "</button>" : "") + "</div>";
  }
  Object.assign(acts, {
    tdwadd() { const s = pTime(tw.a), e = pTime(tw.b); if (s == null || e == null || e - s < 5) { toast("Впиши время, например 19:00 и 22:00"); return; } const t0 = todayISO(), D = wedit(t0); D.w = normW(D.w.concat([[s, e]])); delete D.x; save(t0); tw.a = tw.b = ""; ["td-wa", "td-wb"].forEach(i => { const x = $(i); if (x) x.value = ""; }); render(); },
    tdwdel(a) { const t0 = todayISO(), D = wedit(t0); D.w.splice(+a.dataset.i, 1); D.x = D.w.length ? 0 : 1; save(t0); render(); },
    tdwprev() { const t0 = todayISO(), D = dedit(t0); D.w = dget(addDays(t0, -1)).w.map(x => x.slice()); save(t0); render(); },
    tdput() { const t0 = todayISO(), L = loose(), D = dedit(t0), ids = L.map(t => t.id); D.q = D.q.concat(ids); save(t0); render(); toast("Разложено по свободному времени: " + ids.length, { buttons: [["Вернуть", () => { const E = dedit(t0); E.q = E.q.filter(x => !ids.includes(x)); save(t0); render(); }]] }); }
  });
  document.addEventListener("input", e => { const i = e.target && e.target.id; if (i === "td-wa") tw.a = e.target.value; else if (i === "td-wb") tw.b = e.target.value; });
  document.addEventListener("keydown", e => { const i = e.target && e.target.id; if (e.key !== "Enter" || (i !== "td-wa" && i !== "td-wb")) return; e.preventDefault(); e.stopPropagation(); if (i === "td-wa") { const b = $("td-wb"); if (b) b.focus(); } else acts.tdwadd(); }, true);
  return { html, day, todayCard, winOf };
};
