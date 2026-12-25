/* «Знания» — личная база знаний: слева список по статусам, справа чтение (на телефоне карточка — отдельный экран). Грузится после index.html и knowledge-data.js.
   Хранение: user_settings (ключ kn:<id>, по строке на карточку; мета kn:_meta) — миграция не нужна; кэш в localStorage. */
window.KNOW_INIT = function (X) {
  const { S, ic, esc, $, render, toast, mtopHTML, uid, nowISO, acts } = X;
  const sbg = () => X.sb(), viewg = () => X.view();
  const KEY = "mytasks_know", KPEND = "mytasks_know_p";
  const K = { items: {}, loaded: false, busy: false, uid: null, q: "", tag: "", sel: null, det: false, edit: null, fail: false, gc: {}, ls: 0 };
  const jg = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const js = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const LV = { new: "Новое", learn: "Изучаю", known: "Усвоил" }, ORD = ["learn", "new", "known"], lvOf = c => LV[c.level] ? c.level : "new";
  K.gc = Object.assign({ known: 1 }, jg("mytasks_kngc", {}));   // свёрнутые группы
  const saveLocal = () => { if (K.uid) js(KEY, { u: K.uid, items: K.items }); };
  const pend = () => jg(KPEND, {});
  const setPend = (id, op) => { const p = pend(); if (op) p[id] = op; else delete p[id]; js(KPEND, p); };

  async function pushOne(id, op) {
    const sb = sbg(); if (!sb || !S.user) return false;
    try {
      if (op === "del") { const r = await sb.from("user_settings").delete().eq("user_id", S.user.id).eq("key", "kn:" + id); if (r.error) throw r.error; }
      else { const c = K.items[id]; if (!c) return true; const r = await sb.from("user_settings").upsert({ user_id: S.user.id, key: "kn:" + id, data: c, updated_at: nowISO() }, { onConflict: "user_id,key" }); if (r.error) throw r.error; }
      setPend(id, null); return true;
    } catch (e) { setPend(id, op); return false; }
  }
  async function flush() { const p = pend(); for (const id of Object.keys(p)) await pushOne(id, p[id]); }
  const put = c => { c.updated = nowISO(); K.items[c.id] = c; saveLocal(); setPend(c.id, "set"); pushOne(c.id, "set"); };

  function boot() {
    if (!S.user || K.uid === S.user.id) return;
    K.uid = S.user.id; const c = jg(KEY, null); K.items = c && c.u === K.uid ? c.items || {} : {};
  }
  async function load() {
    const sb = sbg(); if (!sb || !S.user || K.busy) return; K.busy = true;
    try {
      await flush();
      const r = await sb.from("user_settings").select("key,data").eq("user_id", S.user.id).like("key", "kn:%");
      if (r.error) throw r.error;
      const rows = r.data || [], meta = rows.find(x => x.key === "kn:_meta"), p = pend(), items = {};
      rows.forEach(x => { if (x.key !== "kn:_meta" && x.data && x.data.id && !(p[x.data.id] === "del")) items[x.data.id] = x.data; });
      Object.keys(K.items).forEach(id => { if (p[id] === "set" && K.items[id]) items[id] = K.items[id]; });
      if (!meta && !Object.keys(items).length && window.KNOW_SEED) {
        const t0 = Date.now();
        window.KNOW_SEED.forEach((s, i) => { items[s.id] = Object.assign({ level: "new", lastOpened: null, created: new Date(t0 + i).toISOString(), n: i + 1 }, JSON.parse(JSON.stringify(s))); });
        for (const id of Object.keys(items)) { K.items[id] = items[id]; await pushOne(id, "set"); }
        await sb.from("user_settings").upsert({ user_id: S.user.id, key: "kn:_meta", data: { seeded: nowISO() }, updated_at: nowISO() }, { onConflict: "user_id,key" });
      }
      K.items = items; K.loaded = true; K.fail = false; saveLocal();
    } catch (e) { K.fail = true; K.loaded = true; }
    K.busy = false; if (viewg() === "know") render();
  }

  // ---- мини-markdown ----
  const inl = s => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])[_*]([^_*]+)[_*](?=[\s).,:;!?]|$)/g, "$1<i>$2</i>").replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  function md(src) {
    const out = []; let ul = false;
    String(src || "").split("\n").forEach(l => {
      const t = l.trim();
      if (/^[-*] /.test(t)) { if (!ul) { out.push("<ul>"); ul = true; } out.push("<li>" + inl(t.slice(2)) + "</li>"); return; }
      if (/^\d+\. /.test(t)) { if (!ul) { out.push("<ul>"); ul = true; } out.push("<li>" + inl(t.replace(/^\d+\.\s*/, "")) + "</li>"); return; }
      if (ul) { out.push("</ul>"); ul = false; }
      if (!t) return;
      if (/^###? /.test(t)) out.push("<h4>" + inl(t.replace(/^#+\s*/, "")) + "</h4>"); else out.push("<p>" + inl(t) + "</p>");
    });
    if (ul) out.push("</ul>"); return out.join("");
  }

  const ago = iso => { if (!iso) return "ещё не открывал"; const d = Math.floor((Date.now() - new Date(iso)) / 864e5); return d <= 0 ? "открывал сегодня" : d === 1 ? "открывал вчера" : "открывал " + d + " дн. назад"; };
  const cards = () => Object.values(K.items).sort((a, b) => (a.n || 999) - (b.n || 999) || String(a.created).localeCompare(String(b.created)));
  const hay = c => (c.title + " " + c.short + " " + c.details + " " + (c.tags || []).join(" ")).toLowerCase();
  const vis = () => { const q = K.q.trim().toLowerCase(); return cards().filter(c => (!K.tag || (c.tags || []).indexOf(K.tag) >= 0) && (!q || hay(c).indexOf(q) >= 0)); };
  const allTags = () => { const m = {}; cards().forEach(c => (c.tags || []).forEach(t => { m[t] = (m[t] || 0) + 1; })); return Object.keys(m).sort((a, b) => m[b] - m[a] || a.localeCompare(b)); };

  const mob = () => window.innerWidth <= 760, dot = l => '<i class="kn-o ' + l + '"></i>';
  /* что открыто справа: выбранная карточка, иначе первая «Изучаю», иначе первая */
  const cur = () => { const c = K.items[K.sel]; if (c) return c; const a = cards(); return a.find(x => lvOf(x) === "learn") || a.find(x => lvOf(x) === "new") || a[0] || null; };
  const nextOf = c => { const a = cards().filter(x => x.id !== c.id && lvOf(x) !== "known"); if (!a.length) return null; const all = cards(), i = all.indexOf(c); return a.find(x => all.indexOf(x) > i) || a[0]; };
  function rowHTML(c, on) { return '<button type="button" class="kn-r' + (on ? " on" : "") + '" data-a="knopen" data-id="' + esc(c.id) + '"' + (on ? ' aria-current="true"' : "") + ">" + dot(lvOf(c)) + "<span><b>" + esc(c.title) + "</b><em>" + esc(c.short) + "</em></span></button>"; }
  function artHTML() {
    if (K.edit) { const e = K.edit === "new" ? { id: "new", tags: [], sources: [] } : K.items[K.edit]; if (e) return editHTML(e); }
    const c = cur(); if (!c) return '<div class="kn-e">' + (K.loaded ? "Добавь первую карточку: мысль коротко, ниже подробности и ссылки" : "Загружаю «Знания»…") + "</div>";
    const l = lvOf(c), nx = nextOf(c), src = (c.sources || []).map(s => '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t || s.u) + "</a>").join("");
    return '<div class="kn-ah"><span class="kn-seg" role="group" aria-label="Насколько усвоил">' + ["new", "learn", "known"].map(x => '<button type="button" class="' + (x === l ? "on" : "") + '" data-a="knlv" data-id="' + esc(c.id) + '" data-v="' + x + '" aria-pressed="' + (x === l) + '">' + dot(x) + LV[x] + "</button>").join("") + '</span><span class="sp"></span><button type="button" class="kn-i" data-a="knedit" data-id="' + esc(c.id) + '" title="Править" aria-label="Править">' + ic("pen", 18) + '</button><button type="button" class="kn-i" data-a="kndel" data-id="' + esc(c.id) + '" title="Удалить" aria-label="Удалить">' + ic("trash", 18) + "</button></div>"
      + '<div class="kn-tx"><h2>' + esc(c.title) + '</h2><div class="kn-m">' + esc((c.tags || []).concat(ago(c.lastOpened)).join(" · ")) + "</div>" + (c.short ? '<p class="kn-lead">' + esc(c.short) + "</p>" : "") + '<div class="kn-md">' + md(c.details) + "</div>" + (src ? '<div class="kn-src"><span>Источники</span>' + src + "</div>" : "") + "</div>"
      + (nx ? '<button type="button" class="kn-nx" data-a="knopen" data-id="' + esc(nx.id) + '"><span>Дальше</span><b>' + esc(nx.title) + "</b>" + ic("chevr", 18) + "</button>" : "");
  }
  function editHTML(c) {
    const n = c.id === "new"; if (K.dr) c = Object.assign({}, c, K.dr);   // K.dr — набранное, но не сохранённое: фоновая перерисовка и поиск его не стирают
    return '<div class="kn-ed"><h2>' + (n ? "Новая карточка" : "Правка карточки") + '</h2><input id="kn-et" class="kn-in" placeholder="Название" value="' + esc(c.title || "") + '"><input id="kn-eg" class="kn-in" placeholder="Теги через запятую" value="' + esc(K.dr && K.dr.tagsT != null ? K.dr.tagsT : (c.tags || []).join(", ")) + '"><label>Кратко (1–3 строки, видно всегда)</label><textarea id="kn-es" class="kn-in" rows="3">' + esc(c.short || "") + '</textarea><label>Подробно (markdown: ### заголовок, - список, **жирный**)</label><textarea id="kn-ed" class="kn-in" rows="12">' + esc(c.details || "") + '</textarea><label>Источники (по строке: название | ссылка)</label><textarea id="kn-er" class="kn-in" rows="3">' + esc(K.dr && K.dr.srcT != null ? K.dr.srcT : (c.sources || []).map(s => (s.t ? s.t + " | " : "") + s.u).join("\n")) + '</textarea><div class="kn-bt"><button class="kn-b kn-ok" data-a="knsave" data-id="' + esc(c.id) + '">Сохранить</button><button class="kn-b" data-a="kncancel">Отмена</button></div></div>';
  }
  const listHTML = () => {
    if (!K.loaded && !Object.keys(K.items).length) return '<div class="kn-e">Загружаю «Знания»…</div>';
    const v = vis(), on = !mob() && !(K.edit === "new") && cur(), find = !!(K.q.trim() || K.tag);
    if (!v.length) return '<div class="kn-e">' + (K.fail && !Object.keys(K.items).length ? "Нет связи с базой. Попробуй позже." : find ? "Ничего не найдено" : "Пока пусто") + "</div>";
    return ORD.map(l => { const a = v.filter(c => lvOf(c) === l); if (!a.length) return ""; const shut = K.gc[l] && !find; return '<button type="button" class="kn-g" data-a="kngrp" data-k="' + l + '" aria-expanded="' + !shut + '">' + LV[l] + "<span>" + a.length + "</span>" + ic(shut ? "chevr" : "chevd", 16) + "</button>" + (shut ? "" : a.map(c => rowHTML(c, on && on.id === c.id)).join("")); }).join("");
  };
  const chipsHTML = () => { const t = allTags(); return t.length < 2 ? "" : '<button type="button" class="kn-chip' + (K.tag ? "" : " on") + '" data-a="kntag" data-t="">Все</button>' + t.map(x => '<button type="button" class="kn-chip' + (K.tag === x ? " on" : "") + '" data-a="kntag" data-t="' + esc(x) + '">' + esc(x) + "</button>").join(""); };
  const progHTML = () => { const a = cards(), n = a.length, k = a.filter(c => lvOf(c) === "known").length, l = a.filter(c => lvOf(c) === "learn").length; return n ? '<div class="kn-pg"><i style="width:' + k / n * 100 + '%"></i><i class="l" style="width:' + l / n * 100 + '%"></i></div><span>усвоено ' + k + " из " + n + "</span>" : ""; };

  function html(vi) {
    boot(); if (!K.loaded && !K.busy) setTimeout(load, 0);
    styles(); const m = mob(), det = m && (K.det || K.edit);
    const sw = '<div class="kn-sw">' + ic("search", 16) + '<input id="kn-q" class="kn-q" placeholder="Поиск по тексту" value="' + esc(K.q) + '" autocomplete="off"></div>', add = '<button type="button" class="kn-b kn-ok" data-a="knnew">' + ic("plus", 17) + "Добавить</button>", dl = '<button type="button" class="' + (m ? "ibtn" : "kn-i") + '" data-a="knexp" title="Скачать всё одним файлом .md" aria-label="Скачать всё">' + ic("dl", m ? 20 : 18) + "</button>";
    if (det) return '<div id="main" class="pane" style="flex:1"><div class="mtop"><button class="ibtn" data-a="knback" aria-label="Назад">' + ic("arrowl", 22) + '</button><span class="mttl"><span class="mtn">Знания</span></span><span style="flex:1"></span></div><div class="scroll" id="list"><div class="kn"><div class="kn-art" id="kn-art">' + artHTML() + "</div></div></div></div>";
    const list = '<div class="kn-chips" id="kn-chips">' + chipsHTML() + '</div><div class="kn-list" id="kn-list">' + listHTML() + "</div>";
    if (m) return '<div id="main" class="pane" style="flex:1">' + mtopHTML(vi, 1, dl) + '<div class="scroll" id="list"><div class="kn"><div class="kn-p" id="kn-p">' + progHTML() + '</div><div class="kn-bar">' + sw + add + "</div>" + list + "</div></div></div>";
    return '<div id="main" class="pane" style="flex:1"><div class="scroll" id="list"><div class="kn"><div class="kn-top"><h1>Знания</h1><div class="kn-p" id="kn-p">' + progHTML() + '</div><span class="sp"></span>' + sw + add + dl + '</div><div class="kn-two"><div class="kn-col">' + list + '</div><div class="kn-art" id="kn-art">' + artHTML() + "</div></div></div></div></div>";
  }
  const relist = () => { const l = $("kn-list"); if (l) l.innerHTML = listHTML(); const c = $("kn-chips"); if (c) c.innerHTML = chipsHTML(); const p = $("kn-p"); if (p) p.innerHTML = progHTML(); };
  const reart = top => { const a = $("kn-art"); if (a) { a.innerHTML = artHTML(); if (top) a.scrollTop = 0; } };
  /* телефон: список ↔ карточка — отдельные экраны, прокрутка списка запоминается */
  function goDet(on) { const l = $("list"); if (on && !K.det && l) K.ls = l.scrollTop; K.det = on; render(); const n = $("list"); if (n) n.scrollTop = on ? 0 : K.ls; }
  const show = top => { if (mob()) render(); else { relist(); reart(top); } };

  function exportMd() {
    const t = cards().map(c => "# " + c.title + "\n\n" + (c.tags || []).map(x => "#" + x).join(" ") + "\n\n> " + c.short + "\n\n" + c.details + "\n" + ((c.sources || []).length ? "\n" + c.sources.map(s => "- [" + (s.t || s.u) + "](" + s.u + ")").join("\n") + "\n" : "")).join("\n---\n\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/markdown" })); a.download = "znaniya.md"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  const A = {
    knopen(a) {
      const id = a.dataset.id, c = K.items[id]; if (!c) return;
      if (K.edit) { if (K.dr && !confirm("Закрыть правку без сохранения?")) return; K.edit = null; K.dr = null; }
      K.sel = id; const was = c.lastOpened;
      if (mob()) goDet(true); else { relist(); reart(true); }
      if (!was || Date.now() - new Date(was) > 36e5) { c.lastOpened = nowISO(); saveLocal(); setPend(id, "set"); pushOne(id, "set"); }
    },
    kngrp(a) { K.gc[a.dataset.k] = K.gc[a.dataset.k] ? 0 : 1; js("mytasks_kngc", K.gc); relist(); },
    kntag(a) { K.tag = a.dataset.t || ""; relist(); },
    knback() { if (back()) render(); const n = $("list"); if (n && !K.det) n.scrollTop = K.ls; },
    knnew() { if (K.edit !== "new") K.dr = null; const l = $("list"); if (mob() && !K.det && l) K.ls = l.scrollTop; K.edit = "new"; show(true); const e = $("kn-et"); if (e) e.focus(); },
    knedit(a) { K.dr = null; K.edit = a.dataset.id; show(true); const e = $("kn-et"); if (e && !mob()) e.focus(); },
    kncancel() { K.edit = null; K.dr = null; show(true); },
    knsave(a) {
      const id = a.dataset.id, g = x => ($(x) ? $(x).value : ""), title = g("kn-et").trim(); if (!title) { toast("Нужно название"); return; }
      const src = g("kn-er").split("\n").map(l => l.trim()).filter(Boolean).map(l => { const p = l.split("|"); const u = (p.pop() || "").trim(); return { t: p.join("|").trim(), u }; }).filter(s => /^https?:\/\//.test(s.u));
      const tags = g("kn-eg").split(",").map(t => t.trim().replace(/^#/, "").toLowerCase()).filter(Boolean);
      const base = id === "new" ? { id: uid(), level: "new", lastOpened: null, created: nowISO(), n: Math.max(0, ...cards().map(c => c.n || 0)) + 1 } : K.items[id];
      const c = Object.assign({}, base, { title, tags, short: g("kn-es").trim(), details: g("kn-ed"), sources: src }); put(c); K.edit = null; K.dr = null; K.sel = c.id; if (mob()) K.det = true; show(true); toast("Сохранено");
    },
    kndel(a) {
      const id = a.dataset.id, c = K.items[id]; if (!c) return;
      delete K.items[id]; if (K.sel === id) K.sel = null; K.det = false; saveLocal(); setPend(id, "del"); pushOne(id, "del"); show(true);
      toast("Удалено: «" + c.title + "»", { ms: 9000, buttons: [["Вернуть", () => { put(c); K.sel = id; if (viewg() === "know") show(true); }]] });
    },
    knlv(a) { const c = K.items[a.dataset.id]; if (!c || c.level === a.dataset.v) return; c.level = a.dataset.v; K.sel = c.id; put(c); relist(); reart(); },
    knexp() { exportMd(); }
  };
  Object.assign(acts, A);
  /* шаг назад: правка → карточка → список (кнопка «Назад» телефона, стрелка в шапке, Esc) */
  const layers = () => (mob() && K.det ? 1 : 0) + (K.edit ? 1 : 0);
  function back() { if (K.edit) { if (K.dr && !confirm("Закрыть правку без сохранения?")) return true; K.edit = null; K.dr = null; return true; } if (mob() && K.det) { K.det = false; setTimeout(() => { const n = $("list"); if (n && viewg() === "know") n.scrollTop = K.ls; }, 0); return true; } return false; }

  const DRF = { "kn-et": "title", "kn-eg": "tagsT", "kn-es": "short", "kn-ed": "details", "kn-er": "srcT" };
  document.addEventListener("input", e => { const f = e.target && DRF[e.target.id]; if (f) { (K.dr || (K.dr = {}))[f] = e.target.value; return; } if (e.target && e.target.id === "kn-q") { K.q = e.target.value; relist(); } });
  window.addEventListener("online", () => { flush(); });

  let st = false;
  function styles() {
    if (st) return; st = true; const s = document.createElement("style");
    s.textContent = ".kn{color:var(--tx);font-size:calc(14px*var(--z,1));line-height:1.45;box-sizing:border-box;padding:12px 0 24px;display:flex;flex-direction:column}.kn-top{display:flex;align-items:center;gap:10px;margin-bottom:12px}.kn-top h1{margin:0 6px 0 0;font:700 calc(24px*var(--z,1)) var(--ff,system-ui)}.kn .sp{flex:1}"
      + ".kn-p{display:flex;align-items:center;gap:10px;color:var(--sub);font-size:calc(13px*var(--z,1));white-space:nowrap}.kn-pg{width:130px;height:6px;border-radius:3px;background:color-mix(in srgb,var(--tx) 12%,transparent);overflow:hidden;display:flex}.kn-pg i{height:100%;background:#2a9d62;transition:width .25s}.kn-pg i.l{background:#e08a00}"
      + ".kn-bar{display:flex;gap:8px;margin:0 0 10px}.kn-sw{flex:0 1 280px;min-width:0;height:36px;box-sizing:border-box;display:flex;align-items:center;gap:8px;background:var(--solid);border:1px solid var(--ln);border-radius:10px;padding:0 11px;color:var(--sub)}.kn-sw:focus-within{border-color:var(--acc)}.kn-q{flex:1;border:0;background:transparent;color:var(--tx);font:inherit;padding:0;outline:none;min-width:0}"
      + ".kn-b{display:inline-flex;align-items:center;gap:6px;height:36px;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:10px;padding:0 14px;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap}.kn-ok{background:var(--acc);color:#fff;border-color:transparent}.kn-i{width:36px;height:36px;flex:none;border:1px solid var(--ln);border-radius:10px;background:var(--solid);color:var(--sub);display:grid;place-items:center;cursor:pointer}.kn-i:hover{color:var(--acc);border-color:var(--acc)}"
      + ".kn-two{display:grid;grid-template-columns:minmax(290px,400px) minmax(0,1fr);gap:14px;flex:1;min-height:0}.kn-col,.kn-art{background:var(--solid);border:1px solid var(--ln);border-radius:14px;min-width:0}.kn-col{display:flex;flex-direction:column;min-height:0}.kn-art{overflow:auto;padding:18px 28px 26px}.kn-list{padding:4px 6px 10px;overflow:auto;min-height:0}"
      + ".kn-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 10px 4px;flex:none}.kn-chips:empty{display:none}.kn-chip{border:0;background:color-mix(in srgb,var(--tx) 6%,transparent);color:var(--sub);border-radius:8px;padding:5px 10px;font:inherit;font-size:calc(13px*var(--z,1));cursor:pointer;white-space:nowrap;flex:none}.kn-chip.on{background:color-mix(in srgb,var(--acc) 15%,transparent);color:var(--tx);font-weight:600}"
      + ".kn-g{display:flex;align-items:center;gap:8px;width:100%;font:inherit;font-weight:650;color:var(--tx);border:0;background:none;padding:12px 10px 5px;cursor:pointer;text-align:left}.kn-g span{font-weight:400;color:var(--sub)}.kn-g svg{margin-left:auto;color:var(--sub)}.kn-r{display:flex;gap:11px;width:100%;box-sizing:border-box;font:inherit;color:var(--tx);border:0;background:none;border-radius:10px;padding:9px 10px;cursor:pointer;text-align:left;transition:background .15s}.kn-r:hover{background:color-mix(in srgb,var(--acc) 7%,transparent)}.kn-r.on{background:color-mix(in srgb,var(--acc) 14%,transparent)}.kn-r span{min-width:0}.kn-r b{display:block;font-weight:600;font-size:calc(14.5px*var(--z,1));line-height:1.35}.kn-r em{font-style:normal;color:var(--sub);font-size:calc(13px*var(--z,1));display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}"
      + ".kn-o{width:15px;height:15px;box-sizing:border-box;border-radius:50%;flex:none;margin-top:2px;border:2px solid color-mix(in srgb,var(--tx) 38%,transparent)}.kn-o.learn{border-color:#e08a00;background:linear-gradient(90deg,#e08a00 50%,transparent 50%)}.kn-o.known{border-color:#2a9d62;background:#2a9d62 url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.8 6.300l2.200 2.200 4.200-4.700' fill='none' stroke='white' stroke-width='1.900' stroke-linecap='round'/%3E%3C/svg%3E\") center/contain no-repeat}"
      + ".kn-ah{display:flex;align-items:center;gap:8px;margin-bottom:16px}.kn-seg{display:inline-flex;background:color-mix(in srgb,var(--tx) 7%,transparent);border-radius:11px;padding:3px}.kn-seg button{display:flex;align-items:center;gap:7px;font:inherit;font-size:calc(13px*var(--z,1));color:var(--tx);border:0;background:none;border-radius:8px;padding:6px 12px;cursor:pointer}.kn-seg .kn-o{margin:0;width:13px;height:13px}.kn-seg button.on{background:var(--solid);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.18)}"
      + ".kn-tx{max-width:760px}.kn-tx h2,.kn-ed h2{margin:0;font-size:calc(22px*var(--z,1));line-height:1.25;font-weight:700}.kn-m{color:var(--sub);font-size:calc(13px*var(--z,1));margin-top:4px}.kn-lead{font-size:calc(16px*var(--z,1));line-height:1.5;margin:14px 0 18px;padding:2px 0 2px 14px;border-left:3px solid var(--acc)}"
      + ".kn-md{line-height:1.6;font-size:calc(15px*var(--z,1))}.kn-md h4{font-size:calc(15.5px*var(--z,1));margin:18px 0 4px}.kn-md p{margin:6px 0}.kn-md ul{margin:6px 0;padding-left:20px}.kn-md li{margin:4px 0}.kn-md code{background:color-mix(in srgb,var(--tx) 8%,transparent);border-radius:5px;padding:1px 5px;font-size:.92em}.kn-md a,.kn-src a{color:var(--acc)}.kn-src{display:flex;gap:6px 16px;flex-wrap:wrap;margin:20px 0 0;font-size:calc(13.5px*var(--z,1))}.kn-src span{color:var(--sub)}"
      + ".kn-nx{display:flex;align-items:center;gap:10px;max-width:760px;width:100%;box-sizing:border-box;margin-top:24px;font:inherit;color:var(--tx);text-align:left;border:1px solid var(--ln);background:none;border-radius:12px;padding:12px 14px;cursor:pointer}.kn-nx:hover{border-color:var(--acc)}.kn-nx span{color:var(--sub)}.kn-nx b{flex:1;font-weight:600;min-width:0}"
      + ".kn-bt{display:flex;gap:8px;margin-top:12px}.kn-ed{max-width:760px;display:flex;flex-direction:column;gap:6px}.kn-ed h2{margin-bottom:8px}.kn-ed label{font-size:calc(13px*var(--z,1));color:var(--sub);margin-top:8px}.kn-in{width:100%;box-sizing:border-box;border:1px solid var(--ln);background:var(--solid);color:var(--tx);border-radius:10px;padding:9px 12px;font:inherit;resize:vertical}.kn-in:focus{outline:none;border-color:var(--acc)}.kn-e{padding:44px 14px;text-align:center;color:var(--sub)}"
      + "@media(min-width:761px){#list:has(>.kn){overflow:hidden;padding-bottom:0}.kn{height:100%}}@media(max-width:760px){.kn{font-size:calc(15px*var(--z,1));padding:4px 0 60px}.kn-p{margin:0 2px 10px}.kn-pg{flex:1}.kn-sw{flex:1;height:44px}.kn-b{height:44px}.kn-i{width:44px;height:44px}.kn-chips{padding:0 0 8px}.kn-chip{padding:9px 13px}.kn-list{background:var(--solid);border:1px solid var(--ln);border-radius:14px;overflow:visible}.kn-r b{font-size:calc(16px*var(--z,1))}.kn-r em{font-size:calc(14px*var(--z,1))}.kn-g{min-height:44px}.kn-art{padding:14px 16px 20px;overflow:visible}.kn-ah{gap:6px}.kn-seg{flex:1}.kn-seg button{flex:1;justify-content:center;padding:0 4px;min-height:38px;gap:5px}.kn-tx h2{font-size:calc(21px*var(--z,1))}.kn-md{font-size:calc(16px*var(--z,1))}}@media(prefers-reduced-motion:reduce){.kn-r,.kn-pg i{transition:none}}";
    document.head.appendChild(s);
  }
  return { html, layers, back };
};
