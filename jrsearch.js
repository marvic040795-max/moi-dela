/* Журнал: вкладки «Записи» (поиск по личным делам: словоформы, опечатки, даты и условия словами, фильтры), «Итоги», «Теги».
   Подключается лениво: index.html → loadJrs() → window.JRS_INIT(ctx). Записи берёт из jrAll() — одинаковые куски подряд уже склеены. */
(function () {
  "use strict";
  window.JRS_INIT = function (X) {
    const { S, ic, $, esc, nrm, render, toast, acts, isMobile, todayISO, addDays, parseISO, pad2, MONS, WDS, MSH, MFULL, MGEN, WDF, JV, jrState, jrAll, jrIt, jrN, jrGo, jrDur, jrMon, jrMonthShift, jrTagsOf, jrCleanTag, jrToMark, jrChange, jrRemove, jrRevGet, jrXlsx, jrCzHTML, aiBox, aiCall, updLog, jfHM, jfDur, jfStyle, jfVN, jfBar, jfDots, jfRow, jfForm, jfD, jfTags } = X;

    /* ───────── нормализация и стеммер (упрощённый «Snowball» для русского) ───────── */
    const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е");
    const WORD = /[\p{L}\p{N}]+/gu;
    const STOP = new Set(["и", "в", "во", "на", "по", "с", "со", "к", "ко", "у", "о", "об", "от", "до", "за", "из", "для", "что", "как", "а", "но", "или", "не", "то", "это", "же", "ли", "бы", "при", "про", "над", "под", "без", "me", "the", "of", "a", "to"]);
    const V = "аеиоуыэюя";
    const endRe = a => new RegExp("(?:" + a.sort((x, y) => y.length - x.length).join("|") + ")$");
    const PG1 = endRe(["вшись", "вши", "в"]), PG2 = endRe(["ившись", "ывшись", "ивши", "ывши", "ив", "ыв"]);
    const REFL = /(?:ся|сь)$/;
    const ADJ = endRe(["ее", "ие", "ые", "ое", "ими", "ыми", "ей", "ий", "ый", "ой", "ем", "им", "ым", "ом", "его", "ого", "ему", "ому", "их", "ых", "ую", "юю", "ая", "яя", "ою", "ею"]);
    const PART1 = endRe(["ем", "нн", "вш", "ющ", "щ"]), PART2 = endRe(["ивш", "ывш", "ующ"]);
    const VERB1 = endRe(["ла", "на", "ете", "йте", "ли", "й", "л", "ем", "н", "ло", "но", "ет", "ют", "ны", "ть", "ешь", "нно"]);
    const VERB2 = endRe(["ила", "ыла", "ена", "ейте", "уйте", "ите", "или", "ыли", "ей", "уй", "ил", "ыл", "им", "ым", "ен", "ило", "ыло", "ено", "ят", "ует", "уют", "ит", "ыт", "ены", "ить", "ыть", "ишь", "ую", "ю"]);
    const NOUN = endRe(["иями", "ями", "ами", "ией", "иям", "ием", "иях", "ев", "ов", "ие", "ье", "еи", "ии", "ей", "ой", "ий", "ям", "ем", "ам", "ом", "ах", "ях", "ию", "ью", "а", "е", "и", "й", "о", "у", "ы", "ь", "ю", "я"]);
    const SUP = /(?:ейше|ейш)$/, DER = /(?:ость|ост)$/;
    const stemRu = w => {
      let i = 0; while (i < w.length && V.indexOf(w[i]) < 0) i++;
      const rv = i + 1; if (rv >= w.length) return w;           // нет гласной / слишком коротко
      const head = w.slice(0, rv); let r = w.slice(rv);
      const cut = (re, set) => { const m = re.exec(r); if (!m) return false; if (set) { if (!(r.length > m[0].length && "ая".indexOf(r[r.length - m[0].length - 1]) >= 0)) return false; } r = r.slice(0, r.length - m[0].length); return true; };
      const cut2 = re => { const m = re.exec(r); if (!m) return false; r = r.slice(0, r.length - m[0].length); return true; };
      if (!(cut(PG1, true) || cut2(PG2))) {
        cut2(REFL);
        if (cut2(ADJ)) { if (!cut(PART1, true)) cut2(PART2); }
        else if (!(cut(VERB1, true) || cut2(VERB2))) cut2(NOUN);
      }
      if (/и$/.test(r)) r = r.slice(0, -1);
      if (r.length > 3) cut2(DER);
      if (/нн$/.test(r)) r = r.slice(0, -1); else { cut2(SUP); if (/нн$/.test(r)) r = r.slice(0, -1); }
      if (/ь$/.test(r)) r = r.slice(0, -1);
      return head + r;
    };
    const stem = w => /[а-я]/.test(w) ? stemRu(w) : w;

    // расстояние Дамерау–Левенштейна с ранним выходом (cap)
    function dl(a, b, cap) {
      const n = a.length, m = b.length; if (Math.abs(n - m) > cap) return cap + 1;
      let p2 = null, p1 = Array.from({ length: m + 1 }, (_, j) => j);
      for (let i = 1; i <= n; i++) {
        const cur = [i]; let mn = i;
        for (let j = 1; j <= m; j++) {
          let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
          cur[j] = v; if (v < mn) mn = v;
        }
        if (mn > cap) return cap + 1; p2 = p1; p1 = cur;
      }
      return p1[m];
    }
    // насколько слово документа d={n,s} подходит под слово запроса q={n,s}: 3 точно · 2 словоформа · 1.4 часть слова · 1 опечатка · 0 нет
    function match(q, d) {
      if (q.n === d.n) return 3;
      const a = q.s, b = d.s, mn = Math.min(a.length, b.length);
      if (a === b) return 2;
      let cp = 0; while (cp < mn && a[cp] === b[cp]) cp++;
      if (mn >= 3 && cp >= (mn <= 4 ? mn : Math.max(4, Math.ceil(mn * 0.8)))) return 2;
      if (q.n.length >= 4 && d.n.indexOf(q.n) >= 0) return 1.4;
      if (q.n.length >= 5 && d.n.length >= 4 && cp < 2) { /* опечатка в первых буквах — всё равно проверим ниже */ }
      if (a.length >= 5) { const cap = a.length >= 9 ? 2 : 1; if (dl(a, b, cap) <= cap) return 1; if (dl(q.n, d.n, cap) <= cap) return 1; }
      return 0;
    }

    /* ───────── индекс: слова названия, заметки и тегов ───────── */
    const DOC = new Map(); let DF = new Map(), DFA = null, DOCS = [];
    function docOf(it) {
      const sig = it.t + "\u0001" + it.note + "\u0001" + it.cat; let d = DOC.get(it.id); if (d && d.sig === sig) return d;
      const text = it.t + (it.note ? " ¶ " + it.note : ""), words = []; let m; WORD.lastIndex = 0;
      while ((m = WORD.exec(text))) { const n = norm(m[0]); if (n.length < 2 && !/\d/.test(n)) continue; words.push({ n, s: stem(n), i: m.index, j: m.index + m[0].length }); }
      WORD.lastIndex = 0; while ((m = WORD.exec(it.cat))) { const n = norm(m[0]); if (n.length > 1) words.push({ n, s: stem(n), i: -1 }); }
      d = { sig, text, tn: norm(text + " " + it.cat), words }; DOC.set(it.id, d); return d;
    }
    function docs() {
      const A = jrAll(); if (DFA === A) return DOCS; DFA = A; DF = new Map();
      DOCS = A.list.map(it => ({ it, l: { id: it.id, title: it.t, note: it.note }, d: docOf(it) }));
      DOCS.forEach(o => new Set(o.d.words.map(w => w.s)).forEach(s => DF.set(s, (DF.get(s) || 0) + 1))); return DOCS;
    }

    /* ───────── понимание запроса: даты, длительность, оценка, время суток, #тег — словами ───────── */
    const MRE = ["январ[ьяе]|янв", "феврал[ьяе]|фев", "март[аеу]?", "апрел[ьяе]|апр", "ма[йяе]", "июн[ьяе]", "июл[ьяе]", "август[ае]?|авг", "сентябр[ьяе]|сен", "октябр[ьяе]|окт", "ноябр[ьяе]|ноя", "декабр[ьяе]|дек"], MANY = "(" + MRE.join("|") + ")";
    const mIx = s => MRE.findIndex(r => new RegExp("^(?:" + r + ")$").test(s));
    const L0 = "(?<=\\s|^)", L1 = "(?=[\\s,.;!?]|$)", R = s => new RegExp(L0 + s + L1, "g"), iso = (y, m, d) => y + "-" + pad2(m) + "-" + pad2(d), mLast = (y, m) => new Date(y, m, 0).getDate();
    const okD = (y, m, d) => m > 0 && m < 13 && d > 0 && d <= mLast(y, m), shD = d => +d.slice(8) + " " + MONS[+d.slice(5, 7) - 1] + (d.slice(0, 4) !== todayISO().slice(0, 4) ? " " + d.slice(0, 4) : "");
    const DW = [["вс", "воскресень\\S*"], ["пн", "понедельник\\S*"], ["вт", "вторник\\S*"], ["ср", "сред[уаыеми]\\S*"], ["чт", "четверг\\S*"], ["пт", "пятниц\\S*"], ["сб", "суббот\\S*"]];
    const TOD = { m: ["Утро", 300, 720], d: ["День", 720, 1020], e: ["Вечер", 1020, 1440], n: ["Ночь", 0, 300] };
    const per = (a, b, lab) => ({ k: "per", a, b, lab });
    function rules() {
      const t = todayISO(), Y = +t.slice(0, 4), wk = jrMon(t);
      return [
        [R("(?:за\\s+|с\\s+)?(\\d{1,2})\\s+" + MANY + "(?:\\s+(20\\d\\d))?"), m => { const mo = mIx(m[2]) + 1; let y = +m[3] || Y; if (!okD(y, mo, +m[1])) return null; let d = iso(y, mo, +m[1]); if (!m[3] && d > t) d = iso(--y, mo, +m[1]); return per(d, d, shD(d)); }],
        [R("(\\d{1,2})\\.(\\d{1,2})(?:\\.(20\\d\\d|\\d\\d))?"), m => { let y = m[3] ? +m[3] + (m[3].length < 4 ? 2000 : 0) : Y; if (!okD(y, +m[2], +m[1])) return null; let d = iso(y, +m[2], +m[1]); if (!m[3] && d > t) d = iso(--y, +m[2], +m[1]); return per(d, d, shD(d)); }],
        [R("(?:(?:в|за|с)\\s+)?" + MANY + "(?:\\s+(20\\d\\d))?"), m => { const mo = mIx(m[1]) + 1; let y = +m[2] || Y; if (!m[2] && iso(y, mo, 1) > t) y--; return per(iso(y, mo, 1), iso(y, mo, mLast(y, mo)), MFULL[mo - 1] + " " + y); }],
        [R("(позавчера|вчера|сегодня)"), m => { const d = addDays(t, { позавчера: -2, вчера: -1, сегодня: 0 }[m[1]]); return per(d, d, m[1]); }],
        [R("(?:(?:на|за)\\s+)?(эт|прошл)\\S*\\s+недел\\S*"), m => m[1] === "эт" ? per(wk, addDays(wk, 6), "эта неделя") : per(addDays(wk, -7), addDays(wk, -1), "прошлая неделя")],
        [R("(?:(?:в|за)\\s+)?(эт|прошл)\\S*\\s+месяц\\S*"), m => { const a = jrMonthShift(t.slice(0, 8) + "01", m[1] === "эт" ? 0 : -1); return per(a, addDays(jrMonthShift(a, 1), -1), m[1] === "эт" ? "этот месяц" : "прошлый месяц"); }],
        [R("(?:(?:в|за)\\s+)?(эт|прошл)\\S*\\s+год\\S*"), m => { const y = m[1] === "эт" ? Y : Y - 1; return per(y + "-01-01", y + "-12-31", y + " год"); }],
        [R("за\\s+(?:последн\\S+\\s+)?(\\d+)?\\s*(дн\\S*|день|сут\\S*|недел\\S*|месяц\\S*|год\\S*|лет)"), m => { const n = +m[1] || 1, u = m[2][0], d = /^(дн|де|су)/.test(m[2]) ? n : u === "н" ? n * 7 : u === "м" ? n * 30 : n * 365; return per(addDays(t, 1 - d), t, "последние " + jrN(d, "день", "дня", "дней")); }],
        [R("(?:(?:в|за)\\s+)?(20\\d\\d)(?:\\s*(?:год\\S*|г))?"), m => per(m[1] + "-01-01", m[1] + "-12-31", m[1] + " год")],
        [R("(летом|зимой|весной|осенью)"), m => ({ k: "mon", v: { летом: [6, 7, 8], зимой: [12, 1, 2], весной: [3, 4, 5], осенью: [9, 10, 11] }[m[1]], lab: m[1] })],
        [R("(>|<|дольше|длиннее|больше|более|короче|меньше|менее)\\s*(\\d+(?:[.,]\\d+)?)?\\s*(ч|час|часа|часов|м|мин|минут|минуты)"), m => { const n = (m[2] ? parseFloat(m[2].replace(",", ".")) : 1) * (m[3][0] === "ч" ? 60 : 1), lt = /^(<|кор|мен)/.test(m[1]); return { k: "dur", lt, n, lab: (lt ? "короче " : "дольше ") + jfDur(Math.round(n)) }; }],
        [R("(без\\s+оценки|не\\s*оценен\\S*)"), () => ({ k: "val", v: "o", lab: "без оценки" })],
        [R("(?:без\\s+(?:тега|тегов|темы))"), () => ({ k: "tag", v: "", lab: "без тега" })],
        [R("(зря|впустую|бесполезн\\S*)"), () => ({ k: "val", v: "x", lab: "зря" })],
        [R("(полезн\\S*|с\\s+пользой)"), () => ({ k: "val", v: "u", lab: "полезно" })],
        [R("(нейтральн\\S*)"), () => ({ k: "val", v: "n", lab: "нейтрально" })],
        [R("#([\\p{L}\\p{N}_-]+)").source, m => ({ k: "tagw", v: m[1], lab: "тег " + m[1] }), "gu"],
        [R("(утром|днем|вечером|вечерами|ночью|ночами)"), m => { const v = { у: "m", д: "d", в: "e", н: "n" }[m[1][0]]; return { k: "tod", v, lab: m[1] }; }],
        [R("(?:по|в)\\s+выходн\\S*"), () => ({ k: "wd", v: [0, 6], lab: "выходные" })],
        [R("(?:по|в)\\s+будн\\S*"), () => ({ k: "wd", v: [1, 2, 3, 4, 5], lab: "будни" })],
      ].concat(DW.map((w, i) => [R("(?:по|в|во)\\s+" + w[1]), () => ({ k: "wd", v: [i], lab: w[0] })]));
    }
    let UQ = null;
    function parse(raw) {
      const key = raw + "|" + todayISO(); if (UQ && UQ.key === key) return UQ;
      const P = { key, w: [], not: [], ph: [], conds: [] }; let s = norm(raw);   // norm не меняет длину — позиции совпадают с набранным
      const hole = (a, b) => { s = s.slice(0, a) + " ".repeat(b - a) + s.slice(b); };
      let m; const qr = /"([^"]+)"/g; while ((m = qr.exec(s))) { const n = m[1].trim().replace(/\s+/g, " "); if (n) P.ph.push(n); hole(m.index, m.index + m[0].length); }
      rules().forEach(r => { const re = typeof r[0] === "string" ? new RegExp(r[0], r[2]) : r[0]; let g = 0; while (g++ < 5 && (re.lastIndex = 0, m = re.exec(s))) { const c = r[1](m); const a = m.index, b = a + m[0].length; if (!c) { s = s.slice(0, a) + s.slice(a, b).replace(/\s/g, "\u0002") + s.slice(b); break; } c.a0 = a; c.b0 = b; P.conds.push(c); hole(a, b); } });
      s = s.replace(/\u0002/g, " ").replace(/(^|\s)-([\p{L}\p{N}]+)/gu, (_, sp, w) => { P.not.push({ n: w, s: stem(w) }); return " "; }).replace(/\s*\|\s*/g, "|");
      s.split(/\s+/).forEach(x => { const al = x.split("|").map(y => (y.match(WORD) || [])).map(a => a.filter(n => !STOP.has(n) && (n.length >= 2 || /\d/.test(n)))).filter(a => a.length); if (!al.length) return; if (al.length === 1) al[0].forEach(n => P.w.push([{ n, s: stem(n) }])); else P.w.push(al.map(a => ({ n: a[0], s: stem(a[0]) }))); });
      P.text = !!(P.w.length || P.not.length || P.ph.length); return UQ = P;
    }
    function searchWords(P, ds) {
      const N = Math.max(ds.length, 1), res = [], idf = P.w.map(al => Math.log(1 + N / (1 + Math.min.apply(null, al.map(t => DF.get(t.s) || 0)))));
      for (const o of ds) {
        const d = o.d; if (P.ph.some(p => d.tn.indexOf(p) < 0) || P.not.some(t => d.words.some(w => w.n === t.n || w.s === t.s))) continue;
        let got = 0, sc = 0;
        for (let k = 0; k < P.w.length; k++) { let best = 0; for (const t of P.w[k]) for (const w of d.words) { const r = match(t, w); if (r > best) best = r; if (best === 3) break; } if (best) { got++; sc += best * idf[k]; } }
        if (P.w.length && !got) continue; res.push({ o, got, sc });
      }
      const full = res.filter(r => r.got === P.w.length); return full.length || P.w.length < 2 ? { items: full, partial: false } : { items: res, partial: true };
    }

    /* ───────── состояние поиска ───────── */
    const DEF = () => ({ q: "", per: "all", from: "", to: "", val: [], tag: [], tod: [], wd: [], dur: "", work: false, grp: "d", sort: "new", gs: "sum", sem: false, lim: 150, sel: {}, last: "", open: false, exp: {}, ttl: "" });
    const st = () => { const J = jrState(); return J.q || (J.q = DEF()); };
    const DURS = { a: ["до 30 мин", 0, 30], b: ["30 мин – 1 ч", 30, 60], c: ["1 – 2 ч", 60, 120], d: ["дольше 2 ч", 120, 1e9] }, WDG = { b: ["Будни", [1, 2, 3, 4, 5]], w: ["Выходные", [0, 6]] };
    const PRE = [["all", "Всё время"], ["7", "7 дней"], ["30", "30 дней"], ["90", "90 дней"], ["365", "Год"]];
    const rng = s => s.per === "c" ? [s.from || "0000", s.to || "9999"] : s.per === "all" ? ["0000", "9999"] : [addDays(todayISO(), 1 - s.per), "9999"];
    const todOf = it => it.p ? "" : it.a < 300 ? "n" : it.a < 720 ? "m" : it.a < 1020 ? "d" : "e", wdOf = it => parseISO(it.day).getDay();
    const vOf = it => it.val || "o", tagsOf = it => { const a = jrTagsOf(it.cat); return a.length ? a : [""]; };
    let SEM = null, semLoading = false, LAST = null;
    function loadSem(cb) {
      if (SEM) return cb && cb(); if (semLoading) return; semLoading = true;
      const ok = () => { try { SEM = window.JRSEM_INIT({ esc, norm, allDocs: () => docs().filter(o => !o.it.w), wordSet: (q, ds) => { const m = new Set(ds.map(o => o.l.id)); return new Set(searchWords(parse(q), docs().filter(o => m.has(o.l.id))).items.map(r => r.o.l.id)); }, isMobile, refreshOut: () => refresh(true), refreshStatus }); } catch (e) { console.error(e); toast("Не удалось подготовить поиск по смыслу"); } semLoading = false; cb && cb(); };
      if (window.JRSEM_INIT) return ok();
      const sc = document.createElement("script"); sc.src = "jrsem/jrsem.js?v=2"; sc.onload = ok; sc.onerror = () => { semLoading = false; toast("Нет связи: поиск по смыслу не загрузился"); }; document.head.appendChild(sc);
    }
    const semStatus = () => st().sem ? SEM ? SEM.statusHTML({ mode: "s" }) : '<div class="jrs-sem">Загружаю…</div>' : "";
    function refreshStatus() { const o = $("jq-sem"); if (o) o.innerHTML = semStatus(); }
    /* отбор: каждая группа условий отдельной функцией — чтобы в фильтрах показывать, сколько найдётся, если нажать */
    function run() {
      const s = st(), P = parse(s.q), A = docs().filter(o => s.work || !o.it.w), [a, b] = rng(s), out = { s, P, partial: false, sem: false };
      let base = A.map(o => ({ o, got: 0, sc: 0 }));
      if (s.sem && P.text) { out.sem = true; const by = {}; A.forEach(o => { by[o.l.id] = o; }); const r = SEM && SEM.ready() ? SEM.search(s.q.trim(), A) : { items: [], pending: true }; out.pending = r.pending; base = r.items.filter(x => by[x.l.id]).map((x, i) => ({ o: by[x.l.id], sc: 1e6 - i })); }
      else if (P.text) { const r = searchWords(P, A); base = r.items; out.partial = r.partial; }
      const F = {
        per: it => { const e = it.d2 || it.day; return e >= a && it.day <= b; }, val: it => !s.val.length || s.val.indexOf(vOf(it)) >= 0, tag: it => !s.tag.length || tagsOf(it).some(t => s.tag.some(x => nrm(x) === nrm(t))),
        tod: it => !s.tod.length || s.tod.indexOf(todOf(it)) >= 0, wd: it => !s.wd.length || s.wd.some(w => WDG[w][1].indexOf(wdOf(it)) >= 0), dur: it => !s.dur || (it.m >= DURS[s.dur][1] && it.m < DURS[s.dur][2]), ttl: it => !s.ttl || nrm(it.t) === nrm(s.ttl)
      };
      const C = P.conds, cg = k => C.filter(c => c.k === k), any = (k, f) => { const g = cg(k); return !g.length || g.some(f); };
      const qok = it => cg("per").every(c => (it.d2 || it.day) >= c.a && it.day <= c.b) && any("mon", c => c.v.indexOf(+it.day.slice(5, 7)) >= 0) && cg("dur").every(c => !it.p && (c.lt ? it.m < c.n : it.m > c.n)) && any("val", c => vOf(it) === c.v) && any("tag", c => !it.cat) && any("tagw", c => { const q = { n: c.v, s: stem(c.v) }; return tagsOf(it).some(t => (norm(t).match(WORD) || []).some(w => match(q, { n: w, s: stem(w) }) >= 1.4)); }) && any("tod", c => todOf(it) === c.v) && any("wd", c => c.v.indexOf(wdOf(it)) >= 0);
      base = base.filter(x => qok(x.o.it)); const ks = Object.keys(F), but = k => base.filter(x => ks.every(q => q === k || F[q](x.o.it)));
      out.items = base.filter(x => ks.every(q => F[q](x.o.it)));
      const tally = (k, f) => { const c = {}; but(k).forEach(x => f(x.o.it).forEach(v => { const o = c[v] || (c[v] = { n: 0, m: 0 }); o.n++; o.m += x.o.it.m; })); return c; };
      out.f = { val: tally("val", it => it.w ? [] : [vOf(it)]), tag: tally("tag", it => it.w ? [] : tagsOf(it)), tod: tally("tod", it => [todOf(it)]), wd: tally("wd", it => [wdOf(it) % 6 ? "b" : "w"]), dur: tally("dur", it => it.p ? [] : [Object.keys(DURS).find(k => it.m >= DURS[k][1] && it.m < DURS[k][2])]) };
      const key = x => x.o.it.day + pad2(Math.floor(x.o.it.a / 60)) + pad2(x.o.it.a % 60), so = s.sort;
      out.items.sort((x, y) => so === "rel" || (out.sem && so === "new") ? y.got - x.got || y.sc - x.sc || (key(x) < key(y) ? 1 : -1) : so === "long" ? y.o.it.m - x.o.it.m : (key(x) < key(y) ? 1 : -1) * (so === "old" ? -1 : 1));
      return LAST = out;
    }
    const nAct = s => (s.per !== "all" ? 1 : 0) + s.val.length + s.tag.length + s.tod.length + s.wd.length + (s.dur ? 1 : 0) + (s.ttl ? 1 : 0) + (s.work ? 1 : 0);

    /* ───────── «Записи» ───────── */
    function mark(it, P) {
      const d = docOf(it); if (!P.w.length && !P.ph.length) return "";
      let o = "", pos = 0; d.words.forEach(w => { if (w.i < 0 || !(P.w.some(al => al.some(t => match(t, w) >= 1)) || P.ph.some(p => p.split(" ").indexOf(w.n) >= 0))) return; o += esc(d.text.slice(pos, w.i)) + "<mark>" + esc(d.text.slice(w.i, w.j)) + "</mark>"; pos = w.j; });
      if (!pos) return ""; o += esc(d.text.slice(pos)); const k = o.indexOf(" ¶ "); return k < 0 ? o : o.slice(0, k) + "<small>" + o.slice(k + 3) + "</small>";
    }
    const dLab = d => { const x = parseISO(d), t = todayISO(), r = d === t ? "Сегодня, " : d === addDays(t, -1) ? "Вчера, " : ""; const l = r + WDF[x.getDay()] + " " + x.getDate() + " " + MGEN[x.getMonth()] + (x.getFullYear() !== new Date().getFullYear() ? " " + x.getFullYear() : ""); return l.charAt(0).toUpperCase() + l.slice(1); };
    const ago = d => { const n = Math.round((parseISO(todayISO()) - parseISO(d)) / 864e5); return n <= 0 ? "сегодня" : n === 1 ? "вчера" : n < 60 ? jrN(n, "день", "дня", "дней") + " назад" : jrN(Math.round(n / 30), "месяц", "месяца", "месяцев") + " назад"; };
    const rowOf = (x, r, date) => { const F = jrState().f, it = x.o.it; return F && F.ed === it.id ? jfForm(jfD()) : jfRow(it, { ck: true, sel: !!r.s.sel[it.id], date, html: r.sem ? "" : mark(it, r.P) }); };
    function sumHTML(r) {
      const it = r.items.map(x => x.o.it), m = it.reduce((a, x) => a + x.m, 0), days = new Set(it.map(x => x.day)), ds = Array.from(days).sort(), mo = {}; it.forEach(x => { const k = x.day.slice(0, 7), o = mo[k] || (mo[k] = { n: 0, m: 0 }); o.n++; o.m += x.m; });
      const ks = []; if (ds.length) for (let k = ds[0].slice(0, 7) + "-01"; k.slice(0, 7) <= ds[ds.length - 1].slice(0, 7); k = jrMonthShift(k, 1)) ks.push(k.slice(0, 7)); const sh = ks.slice(-18), mx = Math.max.apply(null, sh.map(k => mo[k] ? mo[k].m || mo[k].n : 0).concat([1]));
      const c = (v, t, ti) => '<div' + (ti ? ' title="' + ti + '"' : "") + "><b>" + v + "</b><span>" + t + "</span></div>", n = jrN(it.length, "запись", "записи", "записей").split(" ");
      return '<div class="jx-sum"><div class="jx-ks">' + c(n[0], n[1]) + (m ? c(jfDur(m), "всего") : "") + (days.size > 1 ? c(days.size, jrN(days.size, "день", "дня", "дней").split(" ")[1]) : "") + (m && it.length > 1 ? c(jfDur(Math.round(m / it.length)), "в среднем за раз") : "") + (it.length && (r.P.text || r.P.conds.length || nAct(r.s)) ? c(ago(ds[ds.length - 1]), "последний раз", dLab(ds[ds.length - 1])) : "") + "</div>" +
        (sh.length > 1 ? '<div class="jx-mb" aria-label="По месяцам">' + sh.map(k => { const o = mo[k] || { n: 0, m: 0 }; return '<button data-a="jqmo" data-v="' + k + '" title="' + MFULL[+k.slice(5) - 1] + " " + k.slice(0, 4) + ": " + (o.n ? jrN(o.n, "запись", "записи", "записей") + (o.m ? ", " + jfDur(o.m) : "") : "пусто") + '"' + (o.n ? "" : " disabled") + '><i style="height:' + (o.n ? Math.max(6, (o.m || o.n) / mx * 100) : 0).toFixed(0) + '%"></i><span>' + MSH[+k.slice(5) - 1] + "</span></button>"; }).join("") + "</div>" : "") + "</div>";
    }
    function listHTML(r) {
      const s = r.s; if (r.pending && !r.items.length) return '<div class="jr-empty">' + (SEM && SEM.ready() ? "Ищу по смыслу…" : "Поиск по смыслу пока не готов") + "</div>";
      if (!r.items.length) return '<div class="jr-empty"><b>Ничего не нашлось</b><div class="jr-hint">' + (nAct(s) || r.P.conds.length ? "Попробуй убрать часть условий." : "Попробуй другое слово или начало слова.") + "</div>" + (nAct(s) ? '<button class="btn" data-a="jqreset" style="margin-top:12px">Сбросить фильтры</button>' : "") + "</div>";
      let h = "", lim = s.lim;
      if (s.grp === "t") {
        const g = {}; r.items.forEach(x => { const it = x.o.it, k = nrm(it.t), o = g[k] || (g[k] = { k, t: it.t, n: 0, m: 0, last: "", x: [], cat: "" }); o.n++; o.m += it.m; if (it.day > o.last) { o.last = it.day; o.t = it.t; } o.cat = o.cat || it.cat; o.x.push(x); });
        const a = Object.values(g).sort((p, q) => s.gs === "n" ? q.n - p.n || q.m - p.m : s.gs === "last" ? (p.last < q.last ? -1 : 1) : q.m - p.m || q.n - p.n), mx = Math.max.apply(null, a.map(o => o.m).concat([1]));
        h = '<div class="jx-gh"><span>Дело</span><span>Раз</span><span>Всего</span><span>За раз</span><span>Последний раз</span></div>' + a.slice(0, lim).map(o => { const op = s.exp[o.k]; return '<button class="jx-gr" data-a="jqexp" data-k="' + esc(o.k) + '" aria-expanded="' + !!op + '"><span class="n">' + ic(op ? "chevd" : "chevr", 16) + "<span><b>" + esc(o.t) + "</b>" + (o.cat ? "<small>" + esc(o.cat) + "</small>" : "") + '</span></span><span>' + jrN(o.n, "раз", "раза", "раз") + '</span><span class="m"><i style="width:' + (o.m / mx * 100).toFixed(1) + '%"></i><b>' + (o.m ? jfDur(o.m) : "") + "</b></span><span>" + (o.m ? jfDur(Math.round(o.m / o.n)) : "") + '</span><span title="' + dLab(o.last) + '">' + ago(o.last) + "</span></button>" + (op ? '<div class="jf-w">' + o.x.slice(0, 40).map(x => rowOf(x, r, true)).join("") + (o.x.length > 40 ? '<button class="jf-r more" data-a="jqttl" data-t="' + esc(o.t) + '">Показать все ' + o.x.length + "</button>" : "") + "</div>" : ""); }).join("");
        if (a.length > lim) h += '<button class="jf-r more" data-a="jqmore">Показать ещё, осталось ' + (a.length - lim) + "</button>"; return h;
      }
      const flat = s.sort === "long" || s.sort === "rel" || r.sem; let cd = "", tot = {}; if (!flat) r.items.forEach(x => { const it = x.o.it; tot[it.day] = (tot[it.day] || 0) + it.m; });
      r.items.slice(0, lim).forEach(x => { const d = x.o.it.day; if (!flat && d !== cd) { cd = d; h += '<button class="jx-dh" data-a="jfday" data-d="' + d + '" title="Открыть этот день"><b>' + dLab(d) + "</b>" + ic("chevr", 14) + '<span class="sp"></span><span>' + (tot[d] ? jfDur(tot[d]) : "") + "</span></button>"; } h += rowOf(x, r, flat); });
      if (r.items.length > lim) h += '<button class="jf-r more" data-a="jqmore">Показать ещё, осталось ' + (r.items.length - lim) + "</button>"; return h;
    }
    const chip = (act, v, on, t, n, st2) => '<button class="jx-c' + (on ? " on" : "") + (n === 0 && !on ? " zero" : "") + '" data-a="' + act + '" data-v="' + esc(v) + '" aria-pressed="' + !!on + '"' + (st2 ? ' style="' + st2 + '"' : "") + ">" + (st2 ? "<i></i>" : "") + "<span>" + esc(t) + "</span>" + (n != null ? "<em>" + n + "</em>" : "") + "</button>";
    function facHTML(r) {
      const s = r.s, f = r.f, n = (g, v) => f[g][v] ? f[g][v].n : 0, tg = Object.keys(f.tag).sort((a, b) => (a === "" ? 1 : 0) - (b === "" ? 1 : 0) || f.tag[b].n - f.tag[a].n); s.tag.forEach(t => { if (!tg.some(x => nrm(x) === nrm(t))) tg.push(t); });
      const all = s.tagAll, show = all ? tg : tg.filter((t, i) => i < 12 || t === "" || s.tag.some(x => nrm(x) === nrm(t))), G = (t, h) => '<div class="jx-fg"><h4>' + t + '</h4><div class="jx-cs">' + h + "</div></div>";
      return G("Когда", PRE.map(p => chip("jqper", p[0], s.per === p[0], p[1])).join("") + '<div class="jx-dr"><input type="date" id="jq-from" value="' + esc(s.per === "c" ? s.from : "") + '" aria-label="С"><span>–</span><input type="date" id="jq-to" value="' + esc(s.per === "c" ? s.to : "") + '" aria-label="По"></div>') +
        (JV() ? G("Оценка", ["u", "n", "x", "o"].map(v => chip("jqval", v, s.val.indexOf(v) >= 0, jfVN[v], n("val", v), jfStyle(v))).join("")) : "") +
        G("Тег", show.map(t => chip("jqtag", t, s.tag.some(x => nrm(x) === nrm(t)), t || "без тега", n("tag", t))).join("") + (tg.length > show.length || all ? '<button class="jx-lk" data-a="jqtall">' + (all ? "Свернуть" : "Ещё " + (tg.length - show.length)) + "</button>" : "")) +
        G("Время суток", Object.keys(TOD).map(k => chip("jqtod", k, s.tod.indexOf(k) >= 0, TOD[k][0], n("tod", k))).join("")) + G("Дни недели", Object.keys(WDG).map(k => chip("jqwd", k, s.wd.indexOf(k) >= 0, WDG[k][0], n("wd", k))).join("")) +
        G("Сколько длилось", Object.keys(DURS).map(k => chip("jqdur", k, s.dur === k, DURS[k][0], n("dur", k))).join("")) +
        '<label class="jx-sw"><input type="checkbox" id="jq-work"' + (s.work ? " checked" : "") + "><span>Искать и в рабочих записях</span></label>" + '<div class="jx-fd"><button class="jx-bt pri" data-a="jqopen">Показать ' + jrN(r.items.length, "запись", "записи", "записей") + "</button></div>";
    }
    function condHTML(r) {
      const s = r.s, a = r.P.conds.map((c, i) => '<button class="jx-u" data-a="jqcond" data-i="' + i + '" title="Убрать из запроса">' + esc(c.lab) + ic("x", 13) + "</button>"); if (s.ttl) a.push('<button class="jx-u" data-a="jqttl" data-t="" title="Убрать">только «' + esc(s.ttl) + "»" + ic("x", 13) + "</button>");
      return (a.length ? "<span>" + (r.P.conds.length ? "Понял так:" : "") + "</span>" + a.join("") : "") + (r.partial ? "<span>Всех слов сразу нигде нет, показываю частичные совпадения</span>" : "") + (nAct(s) ? '<button class="jx-lk" data-a="jqreset">Сбросить фильтры</button>' : "");
    }
    const EX = ["зал в декабре", "зря вечером", "дольше 2 ч", "по выходным", "#отдых за 30 дней"];
    function barHTML() {
      const s = st(), ids = Object.keys(s.sel).filter(jrIt); if (!ids.length || jrState().f) return ""; const its = ids.map(jrIt), m = its.reduce((a, x) => a + x.m, 0), left = LAST ? LAST.items.length : 0;
      return '<div class="jx-bar"><button class="ibtn" data-a="jqbx" title="Снять выделение (Esc)" aria-label="Снять выделение">' + ic("x", 18) + "</button><b>Выбрано " + ids.length + "</b><span>" + jfDur(m) + "</span>" + (ids.length < left ? '<button class="jx-lk" data-a="jqall">Выбрать все ' + left + "</button>" : "") + '<span class="sp"></span><input id="jq-bt" list="jr-tl" placeholder="Поставить тег" autocomplete="off" aria-label="Тег для выбранных">' + jfDots("", "jqbv") + '<button class="jf-l del" data-a="jqbdel">Удалить</button></div>';
    }
    function recHTML() {
      const s = st(), r = run(), seg = (act, v, o) => '<div class="sg2">' + o.map(x => '<button class="' + (v === x[0] ? "on" : "") + '" data-a="' + act + '" data-v="' + x[0] + '">' + x[1] + "</button>").join("") + "</div>", na = nAct(s);
      const un = jrToMark().length, so = s.grp === "t" ? [["sum", "Сначала долгие"], ["n", "Сначала частые"], ["last", "Давно не было"]] : [["new", "Сначала новые"], ["old", "Сначала старые"], ["long", "Сначала долгие"], ["rel", "Самые похожие"]];
      return '<div class="jx-g f"><div><div class="jf-card jx-sr"><div class="jx-q">' + ic("search", 20) + '<input id="jq-q" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-label="Поиск" placeholder="' + (s.sem ? "Опиши своими словами: когда я помогал кому-то с переездом" : "Что искать? Слово, дата, тег: зал в декабре") + '" value="' + esc(s.q) + '"><button class="ibtn" data-a="jqclr" id="jq-x" title="Очистить (Esc)" aria-label="Очистить"' + (s.q ? "" : " hidden") + ">" + ic("x", 18) + '</button></div><div class="jx-ex" id="jq-ex"' + (s.q ? " hidden" : "") + "><span>Можно так:</span>" + EX.map(e => '<button class="jx-lk" data-a="jqex" data-t="' + e + '">' + e + "</button>").join("") + '</div><div class="jx-un" id="jq-un">' + condHTML(r) + '</div><div id="jq-sem">' + semStatus() + '</div><div class="jx-tb">' + seg("jqgrp", s.grp, [["d", "По дням"], ["t", "По делам"]]) +
        '<select id="jq-so" aria-label="Порядок">' + so.map(o => '<option value="' + o[0] + '"' + ((s.grp === "t" ? s.gs : s.sort) === o[0] ? " selected" : "") + ">" + o[1] + "</option>").join("") + '</select><button class="jx-bt jx-ff' + (s.open ? " on" : "") + '" data-a="jqopen">' + ic("filter", 16) + "Фильтры" + (na ? " <b>" + na + "</b>" : "") + '</button><span class="sp"></span><button class="jx-bt' + (s.sem ? " on" : "") + '" data-a="jqsem" title="Ищет похожее по смыслу, даже если слова другие. Работает на устройстве, один раз скачивает модель">По смыслу</button><button class="jx-bt xl" data-a="jqxl" aria-label="Скачать в Excel" title="Скачать найденное таблицей">' + ic("dl", 16) + '<span>Excel</span></button></div></div><div id="jq-out">' + outHTML(r) + "</div></div><aside" + (s.open ? ' class="op"' : "") + '><div class="jf-card jx-p" id="jq-fac">' + facHTML(r) + "</div>" +
        (un ? '<div class="jf-card jx-p jx-nt"><p><b>' + jrN(un, "запись", "записи", "записей") + "</b> без тега или оценки. Итоги по ним неточные.</p><button class=\"jx-lk\" data-a=\"jqun\">Показать</button><button class=\"jx-lk\" data-a=\"jrcz\">Разметить с ИИ</button></div>" : "") + '<button class="jx-lk sm" data-a="jrimp">Загрузить записи из файла .json</button></aside></div>';
    }
    const outHTML = r => (r.items.length ? '<div class="jf-card">' + sumHTML(r) + "</div>" : "") + '<div class="jf-card jf-ls">' + listHTML(r) + '</div><div id="jq-bar">' + barHTML() + "</div>";
    function refresh(keep) {   // печатает — меняем только результат, поле не трогаем
      if (!$("jq-out")) return; const s = st(); if (!keep) { s.lim = 150; s.sel = {}; } const r = run(); $("jq-out").innerHTML = outHTML(r); $("jq-fac").innerHTML = facHTML(r); $("jq-un").innerHTML = condHTML(r); $("jq-ex").hidden = !!s.q; $("jq-x").hidden = !s.q;
    }
    const again = () => { const s = st(); s.lim = 150; s.sel = {}; jrState().f = null; const l = $("list"), y = l ? l.scrollTop : 0; render(); if (l && $("list")) $("list").scrollTop = Math.min(y, 0 + y); };
    const flip = (a, v) => { const i = a.findIndex(x => nrm(x) === nrm(v)); if (i >= 0) a.splice(i, 1); else a.push(v); };
    const bids = () => { const o = []; Object.keys(st().sel).forEach(i => { const it = jrIt(i); if (it) it.ids.forEach(x => o.push(x)); }); return o; };

    /* ───────── «Итоги»: неделя · месяц · 3 месяца · год · всё ───────── */
    const SP = [["w", "Неделя"], ["m", "Месяц"], ["q", "3 месяца"], ["y", "Год"], ["a", "Всё время"]];
    const mLab = f => { const x = MFULL[+f.slice(5, 7) - 1]; return x.charAt(0).toUpperCase() + x.slice(1) + " " + f.slice(0, 4); };
    function range() {
      const J = jrState(), t = todayISO(), p = J.sp || (J.sp = "w"), d = J.sd || (J.sd = J.vd || t), m0 = d.slice(0, 8) + "01"; let from, to, pf, lab;
      if (p === "w") { from = jrMon(d); to = addDays(from, 7); pf = addDays(from, -7); const a = parseISO(from), b = parseISO(addDays(from, 6)); lab = a.getDate() + (a.getMonth() === b.getMonth() ? "" : " " + MGEN[a.getMonth()]) + " – " + b.getDate() + " " + MGEN[b.getMonth()] + (b.getFullYear() !== +t.slice(0, 4) ? " " + b.getFullYear() : ""); }
      else if (p === "m") { from = m0; to = jrMonthShift(from, 1); pf = jrMonthShift(from, -1); lab = mLab(from); }
      else if (p === "q") { to = jrMonthShift(m0, 1); from = jrMonthShift(to, -3); pf = jrMonthShift(from, -3); lab = mLab(from).split(" ")[0] + " – " + mLab(m0).toLowerCase(); }
      else if (p === "y") { from = d.slice(0, 4) + "-01-01"; to = (+d.slice(0, 4) + 1) + "-01-01"; pf = (+d.slice(0, 4) - 1) + "-01-01"; lab = d.slice(0, 4) + " год"; }
      else { const A = jrAll().list.find(x => !x.w); from = A ? A.day : t; to = addDays(t, 1); pf = null; lab = "Всё время"; }
      const part = to > addDays(t, 1), el = Math.max(0, Math.round((parseISO(part ? addDays(t, 1) : to) - parseISO(from)) / 864e5));
      return { p, from, to, pf, pt: pf && (part ? (addDays(pf, el) < from ? addDays(pf, el) : from) : from), part, el, lab, cur: from <= t && t < to };
    }
    const shift = n => { const J = jrState(), R0 = range(); J.sd = R0.p === "w" ? addDays(R0.from, 7 * n) : R0.p === "y" ? (+R0.from.slice(0, 4) + n) + "-01-01" : R0.p === "q" ? jrMonthShift(R0.from, 2 + 3 * n) : jrMonthShift(R0.from, n); J.ai = null; render(); };
    function agg(from, to) {
      const o = { v: { u: 0, n: 0, x: 0, o: 0, w: 0 }, tot: 0, cat: {}, cx: {}, cu: {}, days: {}, wd: Array.from({ length: 7 }, () => ({ u: 0, x: 0, r: 0 })), wn: Array(7).fill(0), h: Array.from({ length: 24 }, () => ({ u: 0, x: 0, r: 0 })), ti: {}, by: {}, n: 0 }, A = jrAll().by;
      for (let d = from; d < to; d = addDays(d, 1)) {
        const a = (A[d] || []).filter(x => !x.p); if (!a.length) continue; o.by[d] = a; let any = false; const wd = parseISO(d).getDay();
        a.forEach(it => {
          o.v[it.k] += it.m; if (it.w || !it.m) return; any = true; o.n++; o.tot += it.m; o.days[d] = (o.days[d] || 0) + it.m; const z = it.k === "u" ? "u" : it.k === "x" ? "x" : "r", tg = tagsOf(it);
          tg.forEach(t => { const m = it.m / tg.length; o.cat[t] = (o.cat[t] || 0) + m; if (z === "x") o.cx[t] = (o.cx[t] || 0) + m; if (z === "u") o.cu[t] = (o.cu[t] || 0) + m; });
          const k = nrm(it.t), q = o.ti[k] || (o.ti[k] = { t: it.t, n: 0, m: 0 }); q.n++; q.m += it.m; o.wd[wd][z] += it.m; for (let t = it.a; t < it.b;) { const e = Math.min(it.b, (Math.floor(t / 60) + 1) * 60); o.h[Math.floor(t / 60) % 24][z] += e - t; t = e; }
        }); if (any) o.wn[wd]++;
      }
      return o;
    }
    const leg = v => '<div class="jf-sum">' + ["u", "n", "x", "o", "w"].map(k => v[k] ? '<span style="' + jfStyle(k) + '">' + jfVN[k] + "<b>" + jfDur(v[k]) + "</b></span>" : "").join("") + "</div>";
    function daysHTML(R1, C) {   // неделя и месяц: каждый день одной полосой
      const t = todayISO(), mo = R1.p === "m", st1 = Object.values(C.by).map(a => a[0].a).sort((a, b) => a - b); let lo = 420; if (st1.length && st1[Math.floor(st1.length * .1)] < lo) lo = Math.floor(st1[Math.floor(st1.length * .1)] / 60) * 60;
      const P = m => Math.max(0, (Math.min(m, 1440) - lo) / (1440 - lo) * 100); let h = "", ax = "";
      for (let d = R1.from; d < R1.to && d <= t; d = addDays(d, 1)) { const a = []; (C.by[d] || []).filter(x => x.w).forEach(x => { const q = a[a.length - 1]; if (q && x.a - q.b <= 10) q.b = Math.max(q.b, x.b); else a.push({ a: x.a, b: x.b, k: "w", w: 1, t: "Работа" }); }); (C.by[d] || []).forEach(x => { if (!x.w) a.push(x); }); const me = C.days[d], dt = parseISO(d); h += '<button class="jf-d' + (dt.getDay() % 6 ? "" : " we") + '" data-a="jfday" data-d="' + d + '" title="Открыть день"><span>' + WDS[dt.getDay()] + ", " + dt.getDate() + '</span><i class="' + (mo ? "s" : "") + '">' + a.map(x => { const w = P(x.b) - P(x.a); return '<u class="' + x.k + '" style="left:' + P(x.a).toFixed(2) + "%;width:" + Math.max(.3, w).toFixed(2) + "%;" + jfStyle(x.k) + '" title="' + esc(x.t) + ", " + jfHM(x.a) + "–" + jfHM(x.b) + '">' + (!mo && !isMobile() && !x.w && w > 9 ? "<s>" + esc(x.t) + "</s>" : "") + "</u>"; }).join("") + "</i>" + (me ? "<b>" + jrDur(me) + "</b>" : '<b class="no">' + (a.length ? "работа" : "пусто") + "</b>") + "</button>"; }
      for (let m = Math.ceil(lo / 180) * 180; m <= 1440; m += 180) ax += '<span style="left:' + P(m).toFixed(2) + '%">' + m / 60 + "</span>"; return h ? h + '<div class="jf-d ax"><span></span><div class="jf-ax">' + ax + "</div><b></b></div>" : '<div class="jr-empty">Этот период ещё не наступил</div>';
    }
    const cols = (a, act, H) => { H = H || 84; const mx = Math.max.apply(null, a.map(x => x.v.reduce((s, y) => s + y[1], 0)).concat([1])); return '<div class="jx-cols">' + a.map(x => { const t = x.v.reduce((s, y) => s + y[1], 0), tag = act ? "button" : "div"; return "<" + tag + (act ? ' data-a="' + act + '" data-d="' + x.d + '"' : "") + ' title="' + x.ti + ": " + (t ? jfDur(Math.round(t)) : "пусто") + '"><em>' + (x.em && t ? x.em : "") + '</em><span class="c" style="height:' + (t ? Math.max(2, t / mx * H) : 0).toFixed(1) + 'px">' + x.v.slice().reverse().map(y => y[1] ? '<i style="flex:' + y[1] + ";" + jfStyle(y[0]) + '"></i>' : "").join("") + "</span><small>" + x.lab + "</small></" + tag + ">"; }).join("") + "</div>"; };
    function longHTML(R1, C) {   // 3 месяца — по неделям, год и всё — по месяцам
      const g = {}, wk = R1.p === "q", t = todayISO(), key = d => wk ? jrMon(d) : d.slice(0, 8) + "01", ks = [];
      for (let k = key(R1.from); k < R1.to && k <= t; k = wk ? addDays(k, 7) : jrMonthShift(k, 1)) { ks.push(k); g[k] = { u: 0, n: 0, x: 0, o: 0 }; }
      Object.keys(C.by).forEach(d => C.by[d].forEach(it => { if (!it.w && g[key(d)]) g[key(d)][it.k] += it.m; }));
      return cols(ks.slice(-24).map(k => ({ d: k, ti: wk ? "Неделя с " + shD(k) : mLab(k), lab: wk ? +k.slice(8) + "." + k.slice(5, 7) : MSH[+k.slice(5, 7) - 1], em: Math.round((g[k].u + g[k].n + g[k].x + g[k].o) / 60) + " ч", v: ["u", "n", "o", "x"].map(z => [z, g[k][z]]) })), "jsopen", 130) + '<p class="jx-hint">Нажми на столбик, чтобы открыть ' + (wk ? "неделю" : "месяц") + ".</p>";
    }
    function insights(R1, C, P0) {
      const o = [], f = m => jfDur(Math.round(m)), w = { w: "прошлой неделей", m: "прошлым месяцем", q: "прошлыми тремя месяцами", y: "прошлым годом" }[R1.p], q = t => "«" + esc(t || "без тега") + "»"; if (!C.tot) return o;
      if (P0 && P0.tot) { let up = null, dn = null; Object.keys(Object.assign({}, C.cat, P0.cat)).forEach(t => { if (!t) return; const d = (C.cat[t] || 0) - (P0.cat[t] || 0); if (d > 30 && (!up || d > up[1])) up = [t, d]; if (d < -30 && (!dn || d < dn[1])) dn = [t, d]; }); if (up || dn) o.push("По сравнению с " + w + (R1.part ? " за те же дни" : "") + ": " + (up ? q(up[0]) + " больше на " + f(up[1]) : "") + (up && dn ? ", " : "") + (dn ? q(dn[0]) + " меньше на " + f(-dn[1]) : "") + "."); }
      const x = Object.keys(C.cx).sort((a, b) => C.cx[b] - C.cx[a])[0]; if (x != null && C.cx[x] >= 15) o.push("Больше всего зря: " + q(x) + ", " + f(C.cx[x]) + ".");
      const win = k => { let b = 0, bi = 0; for (let i = 0; i < 22; i++) { const s = C.h[i][k] + C.h[i + 1][k] + C.h[i + 2][k]; if (s > b) { b = s; bi = i; } } return b >= 90 ? bi + ":00 – " + (bi + 3) + ":00" : ""; }; const wu = win("u"), wx = win("x"); if (wu) o.push("Полезное чаще всего получается с " + wu + "." + (wx && wx !== wu ? " Зря время уходит с " + wx + "." : ""));
      const dn = Object.keys(C.days).length; if (R1.p !== "a" && R1.el - dn > 0) o.push("Личное записано за " + dn + " из " + jrN(R1.el, "дня", "дней", "дней") + "."); if (JV() && C.v.o / C.tot > .2) o.push(Math.round(C.v.o / C.tot * 100) + "% времени без оценки, поэтому доля полезного занижена."); return o;
    }
    function sumTab() {
      const J = jrState(), R1 = range(), C = agg(R1.from, R1.to > addDays(todayISO(), 1) ? addDays(todayISO(), 1) : R1.to), P0 = R1.pf ? agg(R1.pf, R1.pt) : null, cats = Object.keys(C.cat).sort((a, b) => C.cat[b] - C.cat[a]), day = R1.p === "w" || R1.p === "m";
      const fa = 'data-from="' + R1.from + '" data-to="' + addDays(R1.to, -1) + '"', top = cats.slice(0, 12), dlt = P0 && P0.tot ? C.tot - P0.tot : null, sg = m => (m > 0 ? "+" : "−") + jrDur(Math.abs(Math.round(m))), dn = Object.keys(C.days).length, ti = Object.values(C.ti).filter(x => x.n > 1).sort((a, b) => b.m - a.m).slice(0, 8), ins = insights(R1, C, P0), rated = C.v.u + C.v.n + C.v.x;
      const hr = C.h.map((h, i) => ({ d: "", ti: i + ":00 – " + (i + 1) + ":00", lab: i % 3 ? "" : i, v: [["u", h.u], ["n", h.r], ["x", h.x]] })), od = [1, 2, 3, 4, 5, 6, 0], wd = od.map(i => { const k = C.wn[i] || 1; return { d: "", ti: "В среднем, " + WDS[i], lab: WDS[i], em: Math.round((C.wd[i].u + C.wd[i].x + C.wd[i].r) / k / 6) / 10 + "", v: [["u", C.wd[i].u / k], ["n", C.wd[i].r / k], ["x", C.wd[i].x / k]] }; });
      return '<div class="jf-nav pd">' + (R1.p === "a" ? "" : '<button class="ibtn" data-a="jsprev" title="Раньше" aria-label="Раньше">' + ic("arrowl", 20) + "</button>") + "<label>" + R1.lab + "</label>" + (R1.p === "a" ? "" : '<button class="ibtn r" data-a="jsnext" title="Позже" aria-label="Позже"' + (R1.to > todayISO() ? " disabled" : "") + ">" + ic("arrowl", 20) + "</button>" + (R1.cur ? "" : '<button class="dn2t" data-a="jsnow">Сейчас</button>')) + '<div class="sg2">' + SP.map(x => '<button class="' + (R1.p === x[0] ? "on" : "") + '" data-a="jssp" data-v="' + x[0] + '">' + x[1] + "</button>").join("") + "</div></div>" +
        '<div class="jx-g"><div><div class="jf-card jf-top">' + leg(C.v) + (day ? daysHTML(R1, C) : longHTML(R1, C)) + "</div>" +
        (C.tot ? '<div class="jf-card jx-p"><h3>Выводы</h3>' + (ins.length ? '<ul class="jx-ul">' + ins.map(x => "<li>" + x + "</li>").join("") + "</ul>" : '<p class="jx-hint">Записей пока мало, чтобы что-то заметить.</p>') + (R1.p === "w" ? '<button class="jx-bt" data-a="jrai">Разбор недели с ИИ</button>' + aiBox(J.ai) : "") + "</div>" : "") + (R1.p === "w" || R1.p === "m" || R1.p === "y" ? revHTML(R1) : "") +
        (C.tot ? '<div class="jx-2"><div class="jf-card jx-p"><h3>В какие часы</h3>' + cols(hr) + '</div><div class="jf-card jx-p"><h3>По дням недели, часов в среднем</h3>' + cols(wd) + "</div></div>" : "") + "</div><aside>" +
        '<div class="jf-card jx-p"><h3>Личное время</h3><div class="jx-big"><b>' + jfDur(C.tot) + "</b><span>" + (dn ? "по " + jfDur(Math.round(C.tot / dn)) + " в день" : "записей нет") + "</span></div>" + (dlt != null ? '<p class="jx-hint">' + (Math.abs(dlt) < 5 ? "Как и" : sg(dlt) + " к тому, что было") + " " + (R1.part ? "за те же дни раньше" : "в прошлый раз") + "</p>" : "") + (JV() && rated ? '<div class="jx-sh" title="Доли от оценённого времени">' + ["u", "n", "x"].map(k => C.v[k] ? '<i style="flex:' + C.v[k] + ";" + jfStyle(k) + '"></i>' : "").join("") + '</div><p class="jx-hint">Полезно ' + Math.round(C.v.u / rated * 100) + "%, зря " + Math.round(C.v.x / rated * 100) + "% от оценённого</p>" : "") + "</div>" +
        (top.length ? '<div class="jf-card jx-p"><h3>На что ушло</h3>' + top.map(t => jfBar(t || "без тега", Math.round(C.cat[t]), C.cat[top[0]], "--c:var(--acc)", 'data-a="jrfind" data-tag="' + esc(t) + '" ' + fa + ' title="Показать записи"', P0 && P0.tot ? (Math.abs(C.cat[t] - (P0.cat[t] || 0)) >= 5 ? sg(C.cat[t] - (P0.cat[t] || 0)) : "") : null)).join("") + (P0 && P0.tot ? '<p class="jx-hint">Справа разница с прошлым периодом</p>' : "") + "</div>" : "") +
        (ti.length ? '<div class="jf-card jx-p"><h3>Повторялось чаще</h3>' + ti.map(x => '<button class="jx-tl" data-a="jrfind" data-ttl="' + esc(x.t) + '" ' + fa + ' title="Показать записи"><span>' + esc(x.t) + "</span><em>" + jrN(x.n, "раз", "раза", "раз") + "</em><b>" + jrDur(x.m) + "</b></button>").join("") + "</div>" : "") + "</aside></div>";
    }
    function revHTML(R1) {
      const cur = jrRevGet(R1.p, R1.from), prv = R1.pf ? jrRevGet(R1.p, R1.pf) : {}, N = { w: ["недели", "следующую неделю"], m: ["месяца", "следующий месяц"], y: ["года", "следующий год"] }[R1.p], br = s => esc(s).replace(/\n/g, "<br>");
      const past = Object.values(S.user_settings).filter(r => r.key && r.key.indexOf("jr:rev:" + R1.p + ":") === 0 && r.data && r.data.from !== R1.from && (r.data.learn || r.data.change)).sort((a, b) => a.data.from < b.data.from ? 1 : -1).slice(0, 12), op = jrState().pastRev;
      const ta = (k, l, ph) => "<label><span>" + l + '</span><textarea class="jr-rv" data-p="' + R1.p + '" data-from="' + R1.from + '" data-k="' + k + '" rows="3" placeholder="' + ph + '">' + esc(cur[k] || "") + "</textarea></label>";
      return '<div class="jf-card jx-p jx-rv"><h3>Мои выводы ' + N[0] + "</h3>" + (prv.change ? '<p class="jx-was"><b>В прошлый раз решил поменять:</b> ' + br(prv.change) + "</p>" : "") + '<div class="jx-2">' + ta("learn", "Что понял", "Что получилось, что нет и почему") + ta("change", "Что меняю на " + N[1], "Одно-два конкретных изменения") + '</div><p class="jx-hint">Сохраняется само.' + (past.length ? ' <button class="jx-lk" data-a="jspast">' + (op ? "Скрыть прошлые" : "Прошлые выводы, " + past.length) + "</button>" : "") + "</p>" + (op ? past.map(r => '<div class="jx-pv"><button class="jx-lk" data-a="jsopen" data-d="' + r.data.from + '" data-p="' + R1.p + '">' + (R1.p === "w" ? shD(r.data.from) + " – " + shD(addDays(r.data.from, 6)) : R1.p === "m" ? mLab(r.data.from) : r.data.from.slice(0, 4)) + "</button>" + (r.data.learn ? "<p>" + br(r.data.learn) + "</p>" : "") + (r.data.change ? "<p>Менял: " + br(r.data.change) + "</p>" : "") + "</div>").join("") : "") + "</div>";
    }

    /* ───────── «Теги» ───────── */
    function tagStat() { const o = {}; jrAll().list.forEach(it => { if (it.w) return; jrTagsOf(it.cat).forEach((t, _, a) => { const k = nrm(t), x = o[k] || (o[k] = { t, n: 0, m: 0, last: "", u: 0, x: 0 }); x.n++; const m = it.m / a.length; x.m += m; if (it.k === "u") x.u += m; if (it.k === "x") x.x += m; if (it.day > x.last) x.last = it.day; }); }); return Object.values(o); }
    function setTag(from, to) {   // to = "" — убрать тег; если новый уже есть — теги сливаются
      const k = nrm(from), old = []; Object.values(S.time_log).forEach(l => { const a = jrTagsOf(l.cat); if (l.wcat || !a.some(x => nrm(x) === k)) return; old.push([l.id, l.cat]); updLog(l.id, { cat: jrCleanTag(a.map(x => nrm(x) === k ? to : x).filter(Boolean).join(", ")) || null }); });
      return () => { old.forEach(o => updLog(o[0], { cat: o[1] })); render(); };
    }
    const undo = (msg, f) => toast(msg, { buttons: [["Вернуть", f]], ms: 8000 });
    function tagTab() {
      const J = jrState(), a = tagStat(), so = J.ts || "m", mx = Math.max.apply(null, a.map(x => x.m).concat([1])); a.sort((x, y) => so === "n" ? y.n - x.n : so === "last" ? (x.last < y.last ? 1 : -1) : so === "t" ? x.t.localeCompare(y.t) : y.m - x.m);
      const sk = t => nrm(t).replace(/[^а-яa-z0-9]/g, ""), sim = []; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = sk(a[i].t), q = sk(a[j].t); if (p.length >= 4 && q.length >= 4 && (p.slice(0, 5) === q.slice(0, 5) || p.indexOf(q) >= 0 || q.indexOf(p) >= 0)) sim.push(a[i].n >= a[j].n ? [a[i], a[j]] : [a[j], a[i]]); }
      const no = jrAll().list.filter(x => !x.w && !x.cat).length, un = jrToMark().length;
      return '<div class="jx-g"><div>' + (J.cz ? jrCzHTML() : "") + '<div class="jf-card jf-ls"><div class="jx-tt"><b>' + jrN(a.length, "тег", "тега", "тегов") + '</b><span class="sp"></span><select id="jt-so" aria-label="Порядок">' + [["m", "Сначала с большим временем"], ["n", "Сначала частые"], ["last", "Сначала недавние"], ["t", "По алфавиту"]].map(o => '<option value="' + o[0] + '"' + (so === o[0] ? " selected" : "") + ">" + o[1] + "</option>").join("") + "</select></div>" +
        (a.map(x => {
          if (J.te === x.t) return '<div class="jx-tr ed"><input id="jt-n" value="' + esc(J.tn != null ? J.tn : x.t) + '" maxlength="60" autocomplete="off" aria-label="Новое название"><button class="btn" data-a="jtsave">Сохранить</button><button class="jf-l" data-a="jtx">Отмена</button><p class="jx-hint">Если такой тег уже есть, они объединятся.</p></div>';
          if (J.tm === x.t) return '<div class="jx-tr ed"><p><b>' + esc(x.t) + "</b> объединить с тегом:</p><div class=\"jx-cs\">" + a.filter(y => y !== x).map(y => '<button class="jx-c" data-a="jtmerge" data-f="' + esc(x.t) + '" data-t="' + esc(y.t) + '"><span>' + esc(y.t) + "</span></button>").join("") + '</div><button class="jf-l" data-a="jtx">Отмена</button></div>';
          return '<div class="jx-tr"><button class="n" data-a="jrfind" data-tag="' + esc(x.t) + '" title="Показать записи"><b>' + esc(x.t) + '</b></button><span class="b" title="Полезно ' + jfDur(Math.round(x.u)) + ", зря " + jfDur(Math.round(x.x)) + '"><i style="width:' + (x.m / mx * 100).toFixed(1) + '%">' + [["u", x.u], ["n", x.m - x.u - x.x], ["x", x.x]].map(y => y[1] > 0 ? '<u style="flex:' + y[1] + ";" + jfStyle(y[0]) + '"></u>' : "").join("") + '</i></span><span class="d">' + jfDur(Math.round(x.m)) + '</span><span class="q">' + jrN(x.n, "запись", "записи", "записей") + '</span><span class="l">' + ago(x.last) + '</span><span class="a"><button data-a="jtren" data-t="' + esc(x.t) + '" title="Переименовать" aria-label="Переименовать">' + ic("pen", 16) + '</button><button data-a="jtmer" data-t="' + esc(x.t) + '" title="Объединить с другим" aria-label="Объединить с другим">' + ic("merge", 16) + '</button><button class="del" data-a="jtdel" data-t="' + esc(x.t) + '" title="Убрать тег из всех записей" aria-label="Убрать тег">' + ic("trash", 16) + "</button></span></div>";
        }).join("") || '<div class="jr-empty">Тегов пока нет. Тег ставится прямо в записи.</div>') + "</div></div><aside>" +
        (sim.length ? '<div class="jf-card jx-p"><h3>Похоже на одно и то же</h3>' + sim.slice(0, 6).map(p => '<div class="jx-si"><span>' + esc(p[1].t) + " → <b>" + esc(p[0].t) + '</b></span><button class="jx-lk" data-a="jtmerge" data-f="' + esc(p[1].t) + '" data-t="' + esc(p[0].t) + '">Объединить</button></div>').join("") + "</div>" : "") +
        (un ? '<div class="jf-card jx-p"><h3>Не размечено</h3><p class="jx-hint">' + jrN(un, "запись", "записи", "записей") + " без тега или оценки" + (no ? ", из них без тега " + no : "") + '.</p><button class="jx-bt" data-a="jqun">Показать записи</button><button class="jx-bt" data-a="jrcz" title="ИИ предложит тег и оценку для 50 записей, ты проверишь и применишь">Разметить с ИИ</button></div>' : "") +
        '<div class="jf-card jx-p"><h3>Сколько тегов нужно</h3><p class="jx-hint">' + (a.length > 10 ? "Сейчас их " + a.length + ". Когда тегов больше десяти, итоги расползаются. Объедини редкие." : "Сейчас их " + a.length + ", в самый раз.") + "</p></div></aside></div>";
    }

    /* ───────── события ───────── */
    let tm = 0;
    document.addEventListener("input", e => { const t = e.target, id = t && t.id; if (id === "jq-q") { st().q = t.value; st().ttl = ""; clearTimeout(tm); tm = setTimeout(() => refresh(), st().sem ? 350 : 120); } else if (id === "jt-n") jrState().tn = t.value; }, true);
    document.addEventListener("change", e => {
      const t = e.target, id = t && t.id, s = st(); if (!id) return;
      if (id === "jq-from" || id === "jq-to") { if (s.per !== "c") { s.from = s.to = ""; s.per = "c"; } s[id === "jq-from" ? "from" : "to"] = t.value; if (!s.from && !s.to) s.per = "all"; again(); }
      else if (id === "jq-so") { s[s.grp === "t" ? "gs" : "sort"] = t.value; again(); } else if (id === "jq-work") { s.work = t.checked; again(); } else if (id === "jt-so") { jrState().ts = t.value; render(); }
      else if (id === "jq-bt" && t.value.trim()) { const ids = bids(), c = jfTags(t.value); t.value = ""; jrChange(ids, { cat: c }, "Тег «" + c + "» поставлен"); st().sel = {}; render(); }
    });
    window.addEventListener("keydown", e => {
      const id = e.target && e.target.id;
      if (id === "jq-q" && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (st().q) acts.jqclr(); else e.target.blur(); }
      else if (id === "jq-q" && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); clearTimeout(tm); refresh(); if (isMobile()) e.target.blur(); }
      else if (id === "jt-n" && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); acts.jtsave(); } else if (id === "jt-n" && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); acts.jtx(); }
      else if (id === "jq-bt" && e.key === "Enter") { e.preventDefault(); e.stopPropagation(); e.target.blur(); }
    }, true);
    const bv = k => a => { const s = st(); flip(s[k], a.dataset.v); again(); };
    Object.assign(acts, {
      jqclr() { const s = st(); s.q = ""; s.ttl = ""; const q = $("jq-q"); if (q) q.value = ""; refresh(); if (q) q.focus(); },
      jqex(a) { const s = st(); s.q = a.dataset.t; const q = $("jq-q"); if (q) q.value = s.q; refresh(); if (q && !isMobile()) q.focus(); },
      jqcond(a) { const s = st(), c = parse(s.q).conds[+a.dataset.i]; if (!c) return; s.q = (s.q.slice(0, c.a0) + " " + s.q.slice(c.b0)).replace(/\s+/g, " ").trim(); const q = $("jq-q"); if (q) q.value = s.q; refresh(); },
      jqreset() { const s = st(), q = s.q, k = s.grp; Object.assign(s, DEF(), { q, grp: k, open: s.open }); again(); },
      jqper(a) { const s = st(); s.per = a.dataset.v; s.from = s.to = ""; again(); }, jqval: bv("val"), jqtag: bv("tag"), jqtod: bv("tod"), jqwd: bv("wd"),
      jqdur(a) { const s = st(); s.dur = s.dur === a.dataset.v ? "" : a.dataset.v; again(); }, jqtall() { const s = st(); s.tagAll = !s.tagAll; render(); },
      jqgrp(a) { st().grp = a.dataset.v; again(); }, jqopen() { const s = st(); s.open = !s.open; render(); },
      jqmo(a) { const s = st(), k = a.dataset.v, f = k + "-01", l = addDays(jrMonthShift(f, 1), -1); if (s.per === "c" && s.from === f && s.to === l) { s.per = "all"; s.from = s.to = ""; } else { s.per = "c"; s.from = f; s.to = l; } again(); },
      jqmore() { st().lim += 200; render(); }, jqexp(a) { const s = st(), k = a.dataset.k; s.exp[k] = !s.exp[k]; render(); }, jqttl(a) { const s = st(); s.ttl = a.dataset.t; if (s.ttl) s.grp = "d"; again(); },
      jqsem() { const s = st(); s.sem = !s.sem; s.lim = 150; render(); if (s.sem) loadSem(() => { if (!SEM) return; SEM.onMode({ mode: "s" }); refreshStatus(); refresh(true); }); }, jrsemgo() { loadSem(() => { SEM.ensure(); refreshStatus(); }); },
      jqxl() { jrXlsx((LAST ? LAST.items : []).map(x => x.o.it)); },
      jqun() { const J = jrState(); J.q = DEF(); J.q.q = "без оценки"; const A = jrAll().list; if (!A.some(x => !x.w && !x.val)) J.q.q = "без тега"; jrGo("r"); },
      jqsel(a, e) {
        const s = st(), id = a.dataset.id, on = !s.sel[id], l = LAST ? LAST.items.map(x => x.o.it.id) : []; if (e && e.shiftKey && s.last && s.grp === "d") { const i = l.indexOf(s.last), j = l.indexOf(id); if (i >= 0 && j >= 0) l.slice(Math.min(i, j), Math.max(i, j) + 1).forEach(x => { if (on) s.sel[x] = 1; else delete s.sel[x]; }); }
        if (on) s.sel[id] = 1; else delete s.sel[id]; s.last = id; render();
      },
      jqall() { const s = st(); LAST.items.forEach(x => { s.sel[x.o.it.id] = 1; }); render(); }, jqbx() { st().sel = {}; render(); },
      jqbv(a) { const v = a.dataset.v; jrChange(bids(), { val: v }, "Оценка «" + jfVN[v].toLowerCase() + "» поставлена"); st().sel = {}; render(); },
      jqbdel() { const n = Object.keys(st().sel).length; jrRemove(bids(), "Удалено: " + jrN(n, "запись", "записи", "записей")); st().sel = {}; render(); },
      jssp(a) { const J = jrState(), R0 = range(), t = todayISO(); J.sp = a.dataset.v; J.sd = R0.cur ? t : addDays(R0.to, -1); J.ai = null; render(); }, jsprev() { shift(-1); }, jsnext() { shift(1); }, jsnow() { jrState().sd = todayISO(); render(); },
      jsopen(a) { const J = jrState(), R0 = range(); J.sp = a.dataset.p || (R0.p === "q" ? "w" : "m"); J.sd = a.dataset.d; J.ai = null; const l = $("list"); if (l) l.scrollTop = 0; render(); }, jspast() { const J = jrState(); J.pastRev = !J.pastRev; render(); },
      jrai() { const J = jrState(), R0 = range(), weeks = []; for (let i = 3; i >= 0; i--) { const w = addDays(R0.from, -7 * i), d = agg(w, addDays(w, 7)), c = {}; Object.keys(d.cat).forEach(k => { c[k || "без категории"] = Math.round(d.cat[k]); }); weeks.push({ week_from: w, minutes_by_category: c, total_minutes: d.tot, days_with_records: Object.keys(d.days).length }); } J.ai = { busy: true }; render(); aiCall("journal", { weeks, focus_week: R0.from }).then(t => { J.ai = { text: t }; render(); }).catch(e => { J.ai = { err: e.message }; render(); }); },
      jtren(a) { const J = jrState(); J.te = a.dataset.t; J.tn = null; J.tm = null; render(); setTimeout(() => { const x = $("jt-n"); if (x) { x.focus(); x.select(); } }, 0); }, jtmer(a) { const J = jrState(); J.tm = a.dataset.t; J.te = null; render(); }, jtx() { const J = jrState(); J.te = J.tm = J.tn = null; render(); },
      jtsave() { const J = jrState(), f = J.te, t = jrTagsOf(J.tn != null ? J.tn : f)[0]; if (!t) { toast("Напиши название"); return; } J.te = J.tn = null; if (t !== f) undo("«" + f + "» теперь «" + t + "»", setTag(f, t)); render(); },
      jtmerge(a) { const J = jrState(), f = a.dataset.f, t = a.dataset.t; J.tm = null; undo("«" + f + "» объединён с «" + t + "»", setTag(f, t)); render(); },
      jtdel(a) { const t = a.dataset.t; undo("Тег «" + t + "» убран, записи остались", setTag(t, "")); render(); }
    });
    return {
      html: t => t === "r" ? recHTML() : t === "s" ? sumTab() : tagTab(),
      find(o) { const J = jrState(); J.q = DEF(); if (o.tag != null) J.q.tag = [o.tag]; if (o.ttl) J.q.ttl = o.ttl; if (o.from) { J.q.per = "c"; J.q.from = o.from; J.q.to = o.to; } const q = $("jq-q"); if (q) q.value = ""; render(); },
      layers: () => { const s = st(), J = jrState(); return (J.tab === "r" && s.open ? 1 : 0) + (J.tab === "r" && Object.keys(s.sel).length ? 1 : 0) + (J.te || J.tm ? 1 : 0) + (J.tab === "t" && J.cz ? 1 : 0); },
      back: () => { const s = st(), J = jrState(); if (J.te || J.tm) { J.te = J.tm = null; return true; } if (J.tab === "r" && Object.keys(s.sel).length) { s.sel = {}; return true; } if (J.tab === "r" && s.open) { s.open = false; return true; } if (J.tab === "t" && J.cz) { J.cz = null; return true; } return false; },
      parse, run, st, agg, range
    };
  };
})();
