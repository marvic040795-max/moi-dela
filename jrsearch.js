/* «Поиск по журналу»: слова (словоформы, опечатки) + (позже) смысл.
   Подключается лениво: index.html → loadJrs() → window.JRS_INIT(ctx). Данные берёт из S.time_log, ничего не пишет. */
(function () {
  "use strict";
  window.JRS_INIT = function (X) {
    const { S, esc, render, toast, jrState, jrDay, jrKind, jrMinOf, fmtDurM, hm, minOf, MONS, WDS, MSH, MFULL, todayISO, addDays, parseISO, pad2, acts } = X;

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

    /* ───────── индекс записей ───────── */
    const DOC = new Map(); let DF = new Map(), DFN = -1, VER = 0, SURF = new Map();
    function docOf(l) {
      const sig = (l.title || "") + "\u0001" + (l.note || ""); let d = DOC.get(l.id);
      if (d && d.sig === sig) return d;
      const text = (l.title || "") + (l.note ? " ¶ " + l.note : ""), words = [], ss = new Set(); let m; WORD.lastIndex = 0;
      while ((m = WORD.exec(text))) { const n = norm(m[0]); if (n.length < 2 && !/\d/.test(n)) continue; const s = stem(n); words.push({ n, s, i: m.index, j: m.index + m[0].length }); ss.add(s); }
      d = { sig, text, tn: norm(text), words, ss }; DOC.set(l.id, d); VER++; return d;
    }
    function allDocs() {
      const out = []; let cnt = 0, v0 = VER;
      for (const id in S.time_log) { const l = S.time_log[id]; if (!l || l.deleted || !l.title || !jrDay(l)) continue; out.push({ l, d: docOf(l) }); cnt++; }
      if (VER !== v0 || cnt !== DFN) {
        DF = new Map(); SURF = new Map();
        out.forEach(o => { o.d.ss.forEach(s => DF.set(s, (DF.get(s) || 0) + 1)); o.d.words.forEach(w => { if (w.n.length >= 4 && !STOP.has(w.n)) { let m = SURF.get(w.s); if (!m) SURF.set(w.s, m = new Map()); m.set(w.n, (m.get(w.n) || 0) + 1); } }); });
        DFN = cnt;
      }
      return out;
    }

    /* ───────── разбор запроса ───────── */
    function parse(raw) {
      const P = { w: [], not: [], ph: [] }; let s = String(raw || "");
      s = s.replace(/"([^"]+)"/g, (_, p) => { const n = norm(p).trim().replace(/\s+/g, " "); if (n) P.ph.push(n); return " "; });
      s = s.replace(/(^|\s)-([\p{L}\p{N}]+)/gu, (_, sp, w) => { const n = norm(w); P.not.push({ n, s: stem(n) }); return " "; });
      let m; WORD.lastIndex = 0; const all = [];
      while ((m = WORD.exec(s))) { const n = norm(m[0]); all.push({ n, s: stem(n) }); }
      P.w = all.filter(t => !STOP.has(t.n) && (t.n.length >= 2 || /\d/.test(t.n)));
      if (!P.w.length) P.w = all;
      P.empty = !P.w.length && !P.ph.length; return P;
    }

    /* ───────── поиск по словам ───────── */
    function searchWords(P, docs) {
      const N = Math.max(docs.length, 1), res = [];
      const idf = P.w.map(t => Math.log(1 + N / (1 + (DF.get(t.s) || 0))));
      for (const o of docs) {
        const d = o.d; let ok = true;
        for (const p of P.ph) if (d.tn.indexOf(p) < 0) { ok = false; break; }
        if (!ok) continue;
        for (const t of P.not) { if (d.words.some(w => w.n === t.n || w.s === t.s)) { ok = false; break; } }
        if (!ok) continue;
        let got = 0, sc = 0;
        for (let k = 0; k < P.w.length; k++) { let best = 0; for (const w of d.words) { const r = match(P.w[k], w); if (r > best) { best = r; if (best === 3) break; } } if (best) { got++; sc += best * idf[k]; } }
        if (P.w.length && !got) continue;
        res.push({ l: o.l, d, got, tot: P.w.length, sc: sc + (P.ph.length ? 2 : 0) });
      }
      const full = res.filter(r => r.got === r.tot);
      if (full.length || P.w.length < 2) return { items: full, partial: false };
      return { items: res.filter(r => r.got > 0), partial: true };
    }

    /* ───────── состояние и период ───────── */
    const st = () => { const J = jrState(); return J.srch || (J.srch = { q: "", per: "all", from: "", to: "", sort: "rel", lim: 40, mode: "w" }); };
    function range(s) {
      const t = todayISO();
      if (s.per === "y") return [addDays(t, -364), "9999"]; if (s.per === "q") return [addDays(t, -89), "9999"]; if (s.per === "m") return [addDays(t, -29), "9999"]; if (s.per === "w") return [addDays(t, -6), "9999"];
      if (s.per === "c") return [s.from || "0000", s.to || "9999"]; return ["0000", "9999"];
    }
    let SEM = null, semLoading = false;
    const wordSet = (q, docs) => new Set(searchWords(parse(q), docs).items.map(r => r.l.id));
    function loadSem(cb) {
      if (SEM) return cb && cb();
      if (semLoading) return; semLoading = true;
      const ok = () => { try { SEM = window.JRSEM_INIT({ esc, norm, allDocs, wordSet, isMobile: X.isMobile, refreshOut: () => refresh(true), refreshStatus }); } catch (e) { console.error(e); toast("Не удалось подготовить смысловой поиск"); } semLoading = false; cb && cb(); };
      if (window.JRSEM_INIT) return ok();
      const sc = document.createElement("script"); sc.src = "jrsem/jrsem.js?v=1"; sc.onload = ok; sc.onerror = () => { semLoading = false; toast("Нет связи: смысловой поиск не загрузился"); }; document.head.appendChild(sc);
    }
    function refreshStatus() { const o = document.getElementById("jrs-semst"); if (o) o.innerHTML = semStatus(); }
    const semStatus = () => { const s = st(); return s.mode !== "s" ? "" : SEM ? SEM.statusHTML(s) : '<div class="jrs-sem">Загружаю…</div>'; };
    let LAST = null;   // последний результат — для «Показать ещё» без пересчёта
    function run() {
      const s = st(), P = parse(s.q); const out = { P, s, items: [], partial: false, hasQ: !P.empty };
      if (P.empty) { LAST = out; return out; }
      const [a, b] = range(s), docs = allDocs().filter(o => { const d = jrDay(o.l); return d >= a && d <= b; });
      let r;
      if (s.mode === "s") r = SEM && SEM.ready() ? SEM.search(s.q.trim(), docs) : { items: [], pending: true, sem: true };
      else r = searchWords(P, docs);
      const items = r.items.slice(); out.partial = r.partial; out.sem = !!r.sem; out.pending = !!r.pending;
      const key = it => jrDay(it.l) + " " + (it.l.start_at || "");
      if (out.sem && s.sort !== "date") { /* порядок — по близости смысла, уже отсортирован */ }
      else if (s.sort === "date") items.sort((x, y) => key(y).localeCompare(key(x)));
      else if (!out.sem) items.sort((x, y) => (y.got - x.got) || (y.sc - x.sc) || key(y).localeCompare(key(x)));
      out.items = items; LAST = out; return out;
    }

    /* ───────── вывод ───────── */
    const dlabel = d => { const x = parseISO(d); return WDS[x.getDay()] + ", " + x.getDate() + " " + MONS[x.getMonth()] + (x.getFullYear() !== new Date().getFullYear() ? " " + x.getFullYear() : ""); };
    const fdate = d => d.slice(8) + "." + d.slice(5, 7) + "." + d.slice(0, 4);
    function mark(text, P, d, sem) {
      const keep = new Array(d.words.length).fill(false);
      if (!sem) d.words.forEach((w, k) => { for (const t of P.w) if (match(t, w) >= 1) { keep[k] = true; break; } });
      let o = "", pos = 0;
      d.words.forEach((w, k) => { if (!keep[k]) return; o += esc(text.slice(pos, w.i)) + "<mark>" + esc(text.slice(w.i, w.j)) + "</mark>"; pos = w.j; });
      for (const p of P.ph) { /* фразу подсвечиваем, если слова уже помечены — отдельной работы не требуется */ }
      return (o + esc(text.slice(pos))).replace(/ ¶ /g, '<span class="jrs-nt"> — </span>');
    }
    function itemHTML(it, P, sem) {
      const l = it.l, day = jrDay(l), p = jrKind(l) === "p"; let when, dur = "";
      if (p) when = l.d2 && l.d2 !== l.d1 ? l.d1.slice(8) + "." + l.d1.slice(5, 7) + "–" + l.d2.slice(8) + "." + l.d2.slice(5, 7) : "за день";
      else { when = hm(minOf(l.start_at)) + "–" + (l.end_at ? hm(minOf(l.end_at)) : "…"); const m = jrMinOf(l); if (m) dur = fmtDurM(m); }
      return '<div class="jrs-it" data-a="jrsgo" data-day="' + day + '" data-id="' + esc(l.id) + '" tabindex="0"><div class="jrs-d"><b>' + dlabel(day) + '</b><span>' + when + (dur ? " · " + dur : "") + '</span></div><div class="jrs-t">' + mark(it.d.text, P, it.d, sem) + (it.partial ? "" : "") + "</div>" +
        (it.got != null && it.got < it.tot ? '<div class="jrs-g">совпало ' + it.got + " из " + it.tot + "</div>" : "") + "</div>";
    }
    function sumHTML(r) {
      const it = r.items; if (!it.length) return "";
      const days = new Set(it.map(x => jrDay(x.l))), mins = it.reduce((a, x) => a + jrMinOf(x.l), 0), ds = Array.from(days).sort();
      const mo = {}; it.forEach(x => { const k = jrDay(x.l).slice(0, 7); mo[k] = (mo[k] || 0) + 1; });
      const ks = Object.keys(mo).sort(); let mx = 1; ks.forEach(k => { if (mo[k] > mx) mx = mo[k]; });
      const bars = ks.length > 1 ? '<div class="jrs-mb">' + ks.slice(-24).map(k => '<button class="jrs-b" data-a="jrsmo" data-v="' + k + '" title="' + MFULL[+k.slice(5) - 1] + " " + k.slice(0, 4) + ": " + mo[k] + '"><i style="height:' + Math.max(8, Math.round(mo[k] / mx * 100)) + '%"></i><span>' + MSH[+k.slice(5) - 1] + (k.slice(5) === "01" ? " " + k.slice(2, 4) : "") + "</span></button>").join("") + "</div>" : "";
      return '<div class="jrs-sum"><div class="jrs-k"><b>' + it.length + "</b> " + plural(it.length, "запись", "записи", "записей") + "</div><div class=\"jrs-k\"><b>" + days.size + "</b> " + plural(days.size, "день", "дня", "дней") + "</div>" + (mins ? '<div class="jrs-k"><b>' + fmtDurM(mins) + "</b> всего</div>" : "") +
        '<div class="jrs-k jrs-r">' + (ds.length > 1 ? "с " + fdate(ds[0]) + " по " + fdate(ds[ds.length - 1]) : fdate(ds[0])) + "</div>" + bars + "</div>";
    }
    const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
    function topWords() {
      const arr = []; DF.forEach((n, s) => { const m = SURF.get(s); if (!m || n < 3) return; let best = "", bc = 0; m.forEach((c, w) => { if (c > bc) { bc = c; best = w; } }); arr.push([best, n]); });
      return arr.sort((a, b) => b[1] - a[1]).slice(0, 16).map(x => x[0]);
    }
    function outHTML() {
      const r = run(), s = r.s;
      if (!r.hasQ) {
        allDocs(); const tw = topWords();
        return '<div class="jrs-empty"><div class="jrs-ei">🔎</div>Набери слово или пару слов — найду, когда это было.<div class="jrs-hint">Ищу по словоформам и с опечатками: «согласование» найдёт «согласовывал». <code>"точная фраза"</code> — в кавычках, <code>-слово</code> — исключить.</div>' +
          (tw.length ? '<div class="jrs-hint" style="margin-top:12px">Часто встречается в журнале:</div><div class="jrs-tw">' + tw.map(w => '<button class="jr-chip" data-a="jrsw" data-w="' + esc(w) + '">' + esc(w) + "</button>").join("") + "</div>" : "") + "</div>";
      }
      if (r.pending && !r.items.length) return '<div class="jrs-empty"><div class="jrs-ei">🧠</div>' + (SEM && SEM.ready() ? "Думаю…" : "Смысловой поиск пока не готов") + "</div>";
      if (!r.items.length) return '<div class="jrs-empty"><div class="jrs-ei">🤷</div>Ничего не нашёл' + (s.per !== "all" ? ' за выбранный период<div style="margin-top:10px"><button class="btn ghost" data-a="jrsper" data-v="all">Искать за всё время</button></div>' : "") + '<div class="jrs-hint">Попробуй другое слово или короче (одну основу), либо ' + (s.mode === "s" ? "переформулируй своими словами." : "включи поиск по смыслу 🧠.") + "</div></div>";
      const lim = s.lim, shown = r.items.slice(0, lim); let body = "", lastMo = "";
      shown.forEach(it => { if (s.sort === "date") { const mo = jrDay(it.l).slice(0, 7); if (mo !== lastMo) { lastMo = mo; body += '<div class="jrs-mo">' + MFULL[+mo.slice(5) - 1] + " " + mo.slice(0, 4) + "</div>"; } } body += itemHTML(it, r.P, r.sem); });
      return sumHTML(r) + (r.partial ? '<div class="jrs-note">Ни в одной записи нет всех слов сразу — показываю, где совпала часть.</div>' : "") + '<div class="jrs-list">' + body + "</div>" +
        (r.items.length > shown.length ? '<div style="text-align:center;padding:10px"><button class="btn ghost" data-a="jrsmore">Показать ещё (' + (r.items.length - shown.length) + ")</button></div>" : "");
    }
    function html() {
      const s = st(), chip = (v, t) => '<button class="jr-chip' + (s.per === v ? " on" : "") + '" data-a="jrsper" data-v="' + v + '">' + t + "</button>";
      return '<div class="jrs-box"><div class="jrs-qw"><input id="jrs-q" class="inp jrs-q" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="' + (s.mode === "s" ? "Опиши смысл: когда я разбирался с…" : "Что искал? Слово или несколько слов") + '" value="' + esc(s.q) + '">' + (s.q ? '<button class="ibtn jrs-x" data-a="jrsclr" title="Очистить">✕</button>' : "") + "</div>" +
        '<div class="jr-chips jrs-ch">' + '<button class="jr-chip' + (s.mode === "w" ? " on" : "") + '" data-a="jrsmode" data-v="w">🔤 Слова</button><button class="jr-chip' + (s.mode === "s" ? " on" : "") + '" data-a="jrsmode" data-v="s">🧠 Смысл</button><span class="jrs-sp"></span>' +
        chip("all", "Всё") + chip("y", "Год") + chip("q", "90 дн") + chip("m", "30 дн") + chip("w", "7 дн") + chip("c", "📅 Свой") + '<span class="jrs-sp"></span><button class="jr-chip" data-a="jrsort">' + (s.sort === "date" ? "↓ по дате" : "★ по релевантности") + "</button></div>" +
        (s.per === "c" ? '<div class="jr-f jrs-rg"><input type="date" id="jrs-from" class="inp" value="' + esc(s.from) + '"><span>–</span><input type="date" id="jrs-to" class="inp" value="' + esc(s.to) + '"></div>' : "") + '<div id="jrs-semst">' + semStatus() + "</div></div>" +
        '<div id="jrs-out">' + outHTML() + "</div>";
    }
    function refresh(keepLim) { const o = document.getElementById("jrs-out"); if (!keepLim) st().lim = 40; if (o) o.innerHTML = outHTML(); const q = document.getElementById("jrs-q"); }

    const css = document.createElement("style"); css.textContent = ".jrs-sem{margin:8px 0;padding:10px 14px;border:1px solid var(--ln);border-radius:12px;background:var(--solid,transparent);font-size:calc(12.5px*var(--z,1));line-height:1.45}.jrs-sem.ok{padding:4px 2px;border:0;background:none;color:var(--sub);font-size:calc(11.5px*var(--z,1))}.jrs-sem.err{border-color:#d9534f}.jrs-sm{display:block;margin-top:4px;color:var(--sub);font-size:calc(11.5px*var(--z,1))}.jrs-pb{height:6px;border-radius:3px;background:var(--ln);margin-top:6px;overflow:hidden}.jrs-pb i{display:block;height:100%;background:var(--acc);border-radius:3px;transition:width .25s}"; document.head.appendChild(css);
    /* ───────── события ───────── */
    let tm = 0;
    document.addEventListener("input", e => {
      const t = e.target; if (!t || t.id !== "jrs-q") return; const s = st(); s.q = t.value; clearTimeout(tm);
      const x = t.parentNode.querySelector(".jrs-x"); if (!t.value && x) x.remove(); else if (t.value && !x) { const b = document.createElement("button"); b.className = "ibtn jrs-x"; b.dataset.a = "jrsclr"; b.title = "Очистить"; b.textContent = "✕"; t.parentNode.appendChild(b); }
      tm = setTimeout(() => refresh(), s.mode === "s" ? 350 : 110);
    }, true);
    document.addEventListener("change", e => { const t = e.target; if (!t) return; if (t.id === "jrs-from" || t.id === "jrs-to") { const s = st(); s[t.id === "jrs-from" ? "from" : "to"] = t.value; refresh(); } });
    document.addEventListener("keydown", e => { const t = e.target; if (e.key === "Enter" && t && t.classList && t.classList.contains("jrs-it")) { e.preventDefault(); t.click(); } if (e.key === "Escape" && t && t.id === "jrs-q" && t.value) { t.value = ""; st().q = ""; refresh(); const x = t.parentNode.querySelector(".jrs-x"); if (x) x.remove(); } });

    function goDay(day, id) {
      const J = jrState(); J.sr = false; J.hist = false; J.sum = false; J.an = false; J.mk = false; J.tg = false; J.menu = false; J.cz = null; J.vd = day; J.date = null; J.st = null; J.edit = null; render();
      setTimeout(() => { const el = id && document.querySelector('.jr-it[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.add("jrs-flash"); setTimeout(() => el.classList.remove("jrs-flash"), 2600); } }, 60);
    }
    Object.assign(acts, {
      jrsper(a) { const s = st(); s.per = a.dataset.v; s.lim = 40; if (s.per === "c" && !s.from) { s.from = addDays(todayISO(), -30); } render(); const q = document.getElementById("jrs-q"); if (q && !X.isMobile()) q.focus(); },
      jrsort() { const s = st(); s.sort = s.sort === "date" ? "rel" : "date"; render(); },
      jrsmore() { const s = st(); s.lim += 60; refresh(true); },
      jrsclr() { const s = st(); s.q = ""; render(); setTimeout(() => { const q = document.getElementById("jrs-q"); if (q) q.focus(); }, 0); },
      jrsw(a) { const s = st(); s.q = (s.q ? s.q + " " : "") + a.dataset.w; render(); },
      jrsmo(a) { const s = st(), k = a.dataset.v, y = +k.slice(0, 4), m = +k.slice(5), last = new Date(y, m, 0).getDate(); s.per = "c"; s.from = k + "-01"; s.to = k + "-" + pad2(last); s.lim = 40; render(); },
      jrsgo(a) { goDay(a.dataset.day, a.dataset.id); },
      jrsmode(a) { const s = st(); s.mode = a.dataset.v; render(); if (s.mode === "s") loadSem(() => { SEM.onMode(s); refreshStatus(); refresh(true); }); },
      jrsemgo() { loadSem(() => { SEM.ensure(); refreshStatus(); }); },
    });
    { const s0 = st(); if (s0.mode === "s") loadSem(() => { SEM.onMode(s0); refreshStatus(); }); }
    return { html, refresh, loadSem, run, norm, stem, match, parse, searchWords, docs: allDocs, goDay, st };
  };
})();
