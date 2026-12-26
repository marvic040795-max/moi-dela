// Supabase Edge Function: «смысл видео». Клиент зовёт способы по очереди (stage), у каждого свой запас времени (предел функции — 150 с):
//   video — Gemini смотрит ролик по ссылке; lite — то же, но кадр раз в 10 с и низкое качество (длинные ролики, упёршиеся в лимит);
//   text  — расшифровка речи через Supadata (секрет SUPADATA_API_KEY, без него шаг пропускается) → пересказ Gemini, запасной Groq;
//   web   — поиск по открытым источникам: описание, статьи, обсуждения. Такой пересказ всегда помечен: само видео нейронка не смотрела.
// Секреты: GEMINI_API_KEY (необязательно GEMINI_MODEL), GROQ_API_KEY, SUPADATA_API_KEY.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const PROMPT = `Ты — пересказчик видео. Человек НЕ будет смотреть это видео: твой текст должен полностью заменить просмотр. Ему не нужно оглавление и не нужно «обсуждается тема X» — ему нужно знать, ЧТО ИМЕННО было сказано: тезисы, аргументы, объяснения, примеры, цифры, имена, выводы, советы. Пиши как связный пересказ своими словами, утверждениями («Автор считает, что… потому что…», «Гость объясняет: …»), а не названиями тем. Если это диалог/интервью — передавай, кто что утверждает и в чём они спорят или соглашаются. Если инструкция/обзор — передай сами шаги/характеристики/вердикты. Отвечай по-русски, объём пропорционален длине видео (на час — примерно 1,5–2 страницы текста), без воды и без вступлений. Строго в таком виде:
МИНУТ: <общая длительность видео в минутах, целое число>
**Суть в двух словах:** 2–3 предложения — главная мысль и итог.
**Пересказ:** связный подробный текст по ходу видео, абзацами; в начале абзаца можно указать [мм:сс]. В каждом абзаце — содержание сказанного (утверждения, доводы, цифры, примеры), а не тема.
**Что делать / что запомнить:** конкретные выводы, советы, факты (5–8 пунктов), если они есть.
**Спорное:** что сказано без доказательств или может быть предвзятым (кратко, если есть).
**Можно слушать фоном?** да/нет и одной фразой почему.`;
const API = "https://generativelanguage.googleapis.com/v1beta/";
const modelsOf = (first: (string | undefined)[]) => [...first, Deno.env.get("GEMINI_MODEL"), "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"].filter((m, i, a) => m && a.indexOf(m) === i) as string[];
const errOf = (j: any, r: Response, m: string) => (j?.error?.message || "ошибка " + r.status) + " [" + m + "]";
// схема ответа может меняться: берём текст из шагов model_output, иначе — любой text вне «мыслей»
function textOf(j: any): string {
  const grab = (o: any, out: string[]) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) { o.forEach((x) => grab(x, out)); return; }
    if (/thought|reason/i.test(String(o.type || "")) || o.thought === true) return;
    if (typeof o.text === "string") out.push(o.text);
    for (const k of Object.keys(o)) if (k !== "text" && typeof o[k] === "object") grab(o[k], out);
  };
  const parts: string[] = [], steps = (j.steps || []).filter((s: any) => /model_output|output/i.test(String(s?.type || "")));
  grab(steps.length ? steps : j.candidates ? j.candidates.map((c: any) => c.content) : j.outputs ?? j, parts);
  return (parts.join("\n").trim() || String(j.output_text || "")).trim();
}
// «не могу открыть видео» — это не пересказ
const isRefusal = (t: string) => t.length < 150 || /(не могу|не удалось|не имею возможности|нет доступа|cannot|unable to|can't)[^.\n]{0,60}(видео|ролик|ссылк|video|link|url)/i.test(t.slice(0, 300));
/* цепочка моделей до первого годного ответа; deadline — чтобы функция успела ответить сама */
async function chain(models: string[], deadline: number, call: (m: string, sig: AbortSignal) => Promise<Response>, bad = isRefusal): Promise<{ text: string; model: string }> {
  let last = "нет ответа";
  for (const m of models) {
    const left = deadline - Date.now(); if (left < 12000) break;
    try {
      const r = await call(m, AbortSignal.timeout(Math.min(left - 3000, 110000))), j = await r.json().catch(() => ({}));
      if (!r.ok) { last = errOf(j, r, m); continue; }
      const t = textOf(j); if (t && !bad(t)) return { text: t, model: m };
      last = (t ? "модель не смогла открыть видео" : "пустой ответ") + " [" + m + "]";
    } catch (e) { last = (/timeout|abort/i.test(String(e)) ? "не ответила вовремя" : String(e).slice(0, 80)) + " [" + m + "]"; }
  }
  throw new Error(last);
}
const post = (path: string, key: string, b: unknown, signal: AbortSignal) => fetch(API + path, { method: "POST", signal, headers: { "x-goog-api-key": key, "content-type": "application/json" }, body: JSON.stringify(b) });
async function groq(prompt: string, text: string, signal: AbortSignal): Promise<{ text: string; model: string }> {
  const k = Deno.env.get("GROQ_API_KEY"); if (!k) throw new Error("GROQ_API_KEY не задан"); let last = "";
  for (const model of ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "openai/gpt-oss-20b", "llama-3.1-8b-instant"]) {
    // у бесплатного Groq маленький лимит на запрос: длинный текст прореживаем равномерно, а не отрезаем конец
    const lim = 22000, n = Math.ceil(text.length / lim), t = n < 2 ? text : Array.from({ length: 11 }, (_, i) => text.substr(Math.floor(i * (text.length - 2000) / 10), 2000)).join("\n[…]\n");
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", signal, headers: { Authorization: "Bearer " + k, "content-type": "application/json" }, body: JSON.stringify({ model, temperature: 0.3, messages: [{ role: "system", content: prompt }, { role: "user", content: t }] }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) { last = "Groq: " + errOf(j, r, model); continue; }
    const out = String(j?.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim(); if (out && !isRefusal(out)) return { text: out, model }; last = "Groq: пустой ответ";
  }
  throw new Error(last);
}
async function transcript(url: string, deadline: number): Promise<{ text: string; min: number }> {
  const k = Deno.env.get("SUPADATA_API_KEY"); if (!k) throw new Error("расшифровка не подключена");
  const H = { "x-api-key": k }, base = "https://api.supadata.ai/v1/transcript"; let j: any = {};
  for (const mode of ["native", "auto"]) {   // готовые субтитры стоят 1 запрос; распознавание речи — дороже, только если субтитров нет
    const r = await fetch(base + "?mode=" + mode + "&url=" + encodeURIComponent(url), { headers: H, signal: AbortSignal.timeout(40000) }); j = await r.json().catch(() => ({}));
    if (r.status === 202 && j.jobId) while (deadline - Date.now() > 60000) { await new Promise((z) => setTimeout(z, 4000)); const q = await fetch(base + "/" + j.jobId, { headers: H, signal: AbortSignal.timeout(20000) }); const x = await q.json().catch(() => ({})); if (x.status === "completed" || x.content) { j = x; break; } if (x.status === "failed") break; }
    if (Array.isArray(j.content) ? j.content.length : j.content) break;
    if (r.status === 401 || r.status === 402 || r.status === 429) throw new Error("Supadata: " + (j.message || j.error || r.status));
  }
  if (Array.isArray(j.content) && j.content.length) {
    let last = -1e9; const out: string[] = []; for (const c of j.content) { const s = Math.floor((c.offset || 0) / 1000); if (s - last >= 60) { out.push("\n[" + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") + "]"); last = s; } out.push(c.text); }
    const e = j.content[j.content.length - 1]; return { text: out.join(" ").trim(), min: Math.max(1, Math.round(((e.offset || 0) + (e.duration || 0)) / 60000)) };
  }
  if (typeof j.content === "string" && j.content.length > 100) return { text: j.content, min: 0 };
  throw new Error("расшифровки нет: " + String(j.message || j.error || "речь не распознана").slice(0, 120));
}
const TXT = PROMPT + "\n\nВместо видео тебе дана расшифровка его речи с отметками времени. Опирайся только на неё, ничего не добавляй от себя.";
const WEB = (title: string, author: string, url: string) => `Нужен пересказ видео с ютуба, но посмотреть само видео не удалось. Название: «${title}». Канал: «${author}». Ссылка: ${url}
Найди в интернете описание этого ролика, статьи, обсуждения и другие материалы об этом видео и о том же выступлении/теме этого автора. Напиши по-русски, что в нём, скорее всего, рассказывается: тезисы, факты, цифры, советы. Чётко разделяй: что известно именно про этот ролик, а что — общие сведения по теме. Ничего не выдумывай: если про сам ролик ничего не нашлось, так и напиши и дай полезную выжимку по теме из найденного. Строго в таком виде:
**Суть в двух словах:** 2–3 предложения.
**Что известно про ролик:** …
**По теме из других источников:** …
**Что запомнить:** 3–6 пунктов.`;
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const key = Deno.env.get("GEMINI_API_KEY");
    if (!key) return json({ error: "GEMINI_API_KEY не задан" }, 500);
    const { url: raw, stage = "video", title: t0 = "" } = await req.json(), deadline = Date.now() + 138000;
    const src = String(raw || "").split(/\s/)[0];
    if (!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(src)) return json({ error: "нужна ссылка на ютуб" }, 400);
    const id = (src.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|live|embed)\/)([\w-]{11})/i) || [])[1], url = id ? "https://www.youtube.com/watch?v=" + id : src;   // Shorts, live и хвосты ?si=… приводим к обычной ссылке
    if (stage === "video") {
      const g = await chain(modelsOf([]), deadline, (model, signal) => post("interactions", key, { model, input: [{ type: "text", text: PROMPT }, { type: "video", uri: url }] }, signal));
      return json({ ...g, how: "video" });
    }
    if (stage === "lite") {
      const g = await chain(modelsOf(["gemini-3.5-flash-lite"]), deadline, (model, signal) => post("models/" + model + ":generateContent", key, { contents: [{ parts: [{ file_data: { file_uri: url }, video_metadata: { fps: 0.1 } }, { text: PROMPT }] }], generationConfig: { mediaResolution: "MEDIA_RESOLUTION_LOW" } }, signal));
      return json({ ...g, how: "lite" });
    }
    if (stage === "text") {
      const T = await transcript(url, deadline); let g: { text: string; model: string };
      try { g = await chain(modelsOf(["gemini-3.5-flash-lite"]), deadline - 30000, (model, signal) => post("interactions", key, { model, input: [{ type: "text", text: TXT + "\n\nРАСШИФРОВКА:\n" + T.text.slice(0, 600000) }] }, signal)); }
      catch (_e) { g = await groq(TXT, T.text, AbortSignal.timeout(Math.max(10000, deadline - Date.now()))); }
      return json({ ...g, text: T.min && !/^\s*МИНУТ:/i.test(g.text) ? "МИНУТ: " + T.min + "\n" + g.text : g.text, how: "text" });
    }
    if (stage === "web") {
      let title = String(t0).slice(0, 200), author = "", gone = false;
      try { const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url), { signal: AbortSignal.timeout(8000) }); if (r.ok) { const o = await r.json(); title = o.title || title; author = o.author_name || ""; } else gone = r.status === 404 || r.status === 400; } catch (_e) { /* без названия с ютуба берём название дела */ }
      if (!title.trim() || (/^https?:/i.test(title) && !author)) return json({ error: gone ? "видео удалено или ссылка неверная" : "не удалось узнать название видео", gone }, 502);
      const g = await chain(modelsOf(["gemini-3.5-flash-lite"]), deadline, (model, signal) => post("interactions", key, { model, input: [{ type: "text", text: WEB(title, author || "неизвестен", url) }], tools: [{ type: "google_search" }] }, signal), (t) => t.length < 150);   // здесь «про ролик ничего не нашлось» — честный ответ
      return json({ ...g, how: "web", gone });
    }
    return json({ error: "неизвестный способ" }, 400);
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 502);
  }
});
