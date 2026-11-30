/* Смысловой поиск по журналу: контроллер (главный поток). Подключается из jrsearch.js при первом включении режима 🧠.
   Векторы записей считаются на устройстве воркером и лежат в IndexedDB (moidela-jrsem); никуда не отправляются. */
(function () {
  "use strict";
  const MODEL_MB = 120, DIM = 384, VER = 1;
  const TOP = 60, BAND = 0.06, MIN_KEEP = 8, LEX_BOOST = 0.06, BATCH = 8;   // подбор порогов — по живым данным
  window.JRSEM_INIT = function (X) {
    const { esc, norm, allDocs, wordSet, refreshOut, refreshStatus, isMobile } = X;
    const S = { phase: "idle", loaded: 0, total: 0, err: "", mock: false, run: false, done: 0, need: 0, n: 0 };
    let W = null, seq = 0; const wait = new Map(), VEC = new Map(), QC = new Map(); let qWait = null, lastItems = [], dbp = null;
    const flag = () => { try { return localStorage.getItem("mytasks_jrsem") === "1"; } catch (e) { return false; } };
    const useMock = () => { try { return localStorage.getItem("mytasks_jrsem_mock") === "1"; } catch (e) { return false; } };

    /* ── IndexedDB ── */
    const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open("moidela-jrsem", 1); r.onupgradeneeded = () => r.result.createObjectStore("vec", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
    async function loadVecs() {
      try { const d = await db(); await new Promise(res => { const q = d.transaction("vec").objectStore("vec").openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return res(); const v = c.value; if (v.ver === VER && v.v) VEC.set(v.id, { h: v.h, v: new Int8Array(v.v) }); c.continue(); }; q.onerror = () => res(); }); } catch (e) {}
    }
    async function saveVecs(rows) { try { const d = await db(), tx = d.transaction("vec", "readwrite"), os = tx.objectStore("vec"); rows.forEach(r => os.put(r)); await new Promise(res => { tx.oncomplete = res; tx.onerror = res; tx.onabort = res; }); } catch (e) {} }

    const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; };
    const textOf = o => ((o.l.title || "") + (o.l.note ? ". " + o.l.note : "")).replace(/\s+/g, " ").slice(0, 500);
    const q8 = (f, off) => { const a = new Int8Array(DIM); for (let i = 0; i < DIM; i++) a[i] = Math.max(-127, Math.min(127, Math.round(f[off + i] * 127))); return a; };

    /* ── воркер ── */
    function post(m) { return new Promise((res, rej) => { const id = ++seq; wait.set(id, { res, rej }); W.postMessage(Object.assign({ id }, m)); }); }
    function startWorker() {
      if (W) return;
      W = new Worker("jrsem/jrsem-worker.js?v=1", { type: "module" });
      W.onmessage = e => {
        const m = e.data;
        if (m.t === "prog") { S.loaded = m.loaded; S.total = m.total; refreshStatus(); }
        else if (m.t === "ready") { const w = wait.get("load"); if (w) { wait.delete("load"); w.res(); } }
        else if (m.t === "vec" || m.t === "err") { const w = wait.get(m.id); if (!w) { if (m.t === "err" && wait.get("load")) { const l = wait.get("load"); wait.delete("load"); l.rej(new Error(m.msg)); } return; } wait.delete(m.id); m.t === "err" ? w.rej(new Error(m.msg)) : w.res(m); }
      };
      W.onerror = ev => { const l = wait.get("load"); const msg = "Воркер не запустился: " + (ev && ev.message || "ошибка загрузки"); if (l) { wait.delete("load"); l.rej(new Error(msg)); } S.phase = "error"; S.err = msg; refreshStatus(); };
    }
    async function ensure() {
      if (S.phase === "ready" || S.phase === "loading") return;
      S.phase = "loading"; S.err = ""; S.loaded = 0; S.total = 0; S.mock = useMock(); refreshStatus();
      try {
        startWorker(); await loadVecs();
        await new Promise((res, rej) => { wait.set("load", { res, rej }); W.postMessage({ t: "load", mock: S.mock }); });
        S.phase = "ready"; try { if (!S.mock) localStorage.setItem("mytasks_jrsem", "1"); } catch (e) {}
        refreshStatus(); index();
      } catch (e) { S.phase = "error"; S.err = String(e && e.message || e); try { W && W.terminate(); } catch (x) {} W = null; refreshStatus(); }
    }

    /* ── индексация записей (в фоне, с возобновлением) ── */
    async function index() {
      if (S.run || S.phase !== "ready") return; S.run = true;
      try {
        const docs = allDocs(), todo = docs.filter(o => { const v = VEC.get(o.l.id); return !v || v.h !== hash(textOf(o)); }); S.need = todo.length; S.done = 0; refreshStatus();
        for (let i = 0; i < todo.length; i += BATCH) {
          const part = todo.slice(i, i + BATCH), r = await post({ t: "embed", texts: part.map(o => "passage: " + textOf(o)) }), rows = [];
          part.forEach((o, k) => { const rec = { id: o.l.id, h: hash(textOf(o)), ver: VER, v: q8(r.data, k * DIM).buffer }; VEC.set(rec.id, { h: rec.h, v: new Int8Array(rec.v) }); rows.push(rec); });
          await saveVecs(rows); S.done = Math.min(todo.length, i + BATCH); refreshStatus(); if (S.done % (BATCH * 4) === 0) refreshOut();
          await new Promise(res => setTimeout(res, isMobile() ? 30 : 0));
        }
      } catch (e) { S.err = String(e && e.message || e); S.phase = "error"; }
      S.run = false; S.need = 0; refreshStatus(); refreshOut();
    }

    /* ── запрос ── */
    function embedQuery(q) {
      if (QC.has(q) || qWait === q) return; qWait = q;
      post({ t: "embed", texts: ["query: " + q] }).then(r => { QC.set(q, q8(r.data, 0)); if (QC.size > 30) QC.delete(QC.keys().next().value); }).catch(e => { S.err = String(e.message || e); }).finally(() => { if (qWait === q) qWait = null; refreshOut(); });
    }
    const dot = (a, b) => { let s = 0; for (let i = 0; i < DIM; i++) s += a[i] * b[i]; return s / 16129; };
    function search(q, docs) {
      if (S.phase !== "ready") return { items: [], pending: true, sem: true };
      const qv = QC.get(q); if (!qv) { embedQuery(q); return { items: lastItems, pending: true, sem: true }; }
      const lex = wordSet(q, docs), sc = [];
      docs.forEach(o => { const v = VEC.get(o.l.id); if (!v) return; sc.push({ l: o.l, d: o.d, sc: dot(qv, v.v) + (lex.has(o.l.id) ? LEX_BOOST : 0) }); });
      sc.sort((a, b) => b.sc - a.sc); const best = sc.length ? sc[0].sc : 0;
      const items = sc.slice(0, TOP).filter((x, i) => i < MIN_KEEP || x.sc >= best - BAND);
      lastItems = items; return { items, partial: false, sem: true, unindexed: docs.length - sc.length };
    }

    /* ── статус в интерфейсе ── */
    const bar = p => '<div class="jrs-pb"><i style="width:' + Math.max(2, Math.min(100, Math.round(p))) + '%"></i></div>';
    function statusHTML(s) {
      if (s.mode !== "s") return "";
      if (S.phase === "error") return '<div class="jrs-sem err">⚠ ' + esc(S.err || "Не получилось включить смысловой поиск") + '<div style="margin-top:6px"><button class="jr-chip" data-a="jrsemgo">↻ Повторить</button></div></div>';
      if (S.phase === "loading") { const p = S.total ? S.loaded / S.total * 100 : 0; return '<div class="jrs-sem">' + (S.total ? "Скачиваю модель… " + Math.round(p) + "% (" + Math.round(S.loaded / 1048576) + " из " + Math.round(S.total / 1048576) + " МБ)" + bar(p) : "Запускаю модель…" + bar(4)) + "</div>"; }
      if (S.phase === "ready") {
        if (S.run && S.need) return '<div class="jrs-sem">Индексирую записи: ' + S.done + " из " + S.need + bar(S.done / S.need * 100) + '<span class="jrs-sm">Поиск уже работает по готовым; можно не ждать.</span></div>';
        return '<div class="jrs-sem ok">В индексе записей: ' + VEC.size + (S.mock ? " · тестовая модель" : "") + "</div>";
      }
      return '<div class="jrs-sem"><b>🧠 Поиск по смыслу</b> работает прямо на устройстве: без интернета, бесплатно, записи никуда не уходят. Один раз нужно скачать языковую модель (~' + MODEL_MB + ' МБ, лучше по Wi-Fi), потом она хранится в браузере.<div style="margin-top:8px"><button class="btn" data-a="jrsemgo">⬇ Скачать и включить</button></div></div>';
    }
    function onMode(s) { if (s.mode === "s" && (flag() || useMock()) && S.phase === "idle") ensure(); else if (s.mode === "s" && S.phase === "ready") index(); }
    return { ready: () => S.phase === "ready", search, statusHTML, onMode, ensure, state: S, vecs: VEC };
  };
})();
