// «b24-cal»: календарь Битрикс24 через ВХОДЯЩИЙ ВЕБХУК, который пользователь сам вписал в Настройки → Календарь
// (хранится в user_settings, ключ b24:cfg, RLS — только владелец). Вызов с сессией пользователя:
//   {a:"test", url}            — проверить вебхук (имя пользователя Битрикс и число встреч на сегодня), ничего не сохраняя
//   {a:"events", from, to}     — встречи за период (YYYY-MM-DD), вебхук берётся из настроек этого пользователя
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const pd = (x: string): string | null => {   // «08.11.2026 09:00:00» или «2026-11-08 09:00:00» -> «2026-11-08 09:00»
  const m1 = /^(\d{2})\.(\d{2})\.(\d{4})[ T](\d{2}:\d{2})/.exec(x || ""), m2 = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(x || "");
  return m1 ? m1[3] + "-" + m1[2] + "-" + m1[1] + " " + m1[4] : m2 ? m2[1] + "-" + m2[2] + "-" + m2[3] + " " + m2[4] : null;
};
const OWN = "Занят (план)";   // имя событий, которые выгружает приложение (в `load` и send-reminders они отбрасываются, чтобы не вернуться как «встречи»)
const hookOk = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && /\/rest\/\d+\/[^/]+\/?$/.test(x.pathname) && !/^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/i.test(x.hostname); } catch { return false; } };

async function load(hook: string, from: string, to: string, uid?: string) {
  const hk = hook.endsWith("/") ? hook : hook + "/";
  if (!uid) { const m = /\/rest\/(\d+)\//.exec(hk); if (m) uid = m[1]; }   // ID пользователя зашит в адрес вебхука — отдельное право «Пользователи» не нужно
  if (!uid) { const ur = await (await fetch(hk + "user.current.json", { signal: AbortSignal.timeout(15000) })).json().catch(() => ({})); if (ur?.error) throw new Error(String(ur.error_description || ur.error)); uid = String(ur?.result?.ID || ""); if (!uid) throw new Error("Битрикс не вернул пользователя"); }
  const er = await (await fetch(hk + "calendar.event.get.json?type=user&ownerId=" + uid + "&from=" + from + "&to=" + to, { signal: AbortSignal.timeout(20000) })).json().catch(() => ({}));
  if (er?.error) throw new Error(String(er.error_description || er.error));
  const raw: any[] = Array.isArray(er?.result) ? er.result : [];
  const evs = raw.filter((e) => e && String(e.NAME || "") !== OWN && e.MEETING_STATUS !== "N" && !["Y", "y", true, "1", 1].includes(e.DELETED)).map((e) => {
    const a = pd(e.DATE_FROM) || "", allDay = e.SKIP_TIME === "Y" || e.DT_SKIP_TIME === "Y";
    let b = pd(e.DATE_TO) || ""; if (!b || b <= a) { const ln = Number(e.DT_LENGTH) || 0; if (ln && a) { const d = new Date(a.replace(" ", "T") + ":00Z"); d.setUTCSeconds(d.getUTCSeconds() + ln); b = d.toISOString().slice(0, 16).replace("T", " "); } }
    return { id: String(e.ID) + "@" + a.slice(0, 10), name: String(e.NAME || "Событие").slice(0, 200), at: a, end: b, allDay, org: e.IS_MEETING === "Y" ? (String(e.MEETING_HOST || e.CREATED_BY || "") === String(uid)) : true, loc: String(e.LOCATION || "").slice(0, 60), rec: !!e.RRULE && !(typeof e.RRULE === "object" && !Object.keys(e.RRULE).length), dbg: [e.DATE_FROM, e.DATE_TO, e.TZ_FROM, e.RRULE ? "повтор" : "", e.DT_LENGTH, e.MEETING_STATUS].join(" | ") };
  }).filter((e) => e.at);
  return { uid, evs };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const SU = Deno.env.get("SUPABASE_URL")!, sk = Deno.env.get("SERVICE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ur = await fetch(SU + "/auth/v1/user", { headers: { Authorization: req.headers.get("authorization") || "", apikey: Deno.env.get("SUPABASE_ANON_KEY") || sk } });
    const u = ur.ok ? await ur.json() : null; if (!u || !u.id) return out({ error: "нет входа" }, 401);
    const b = await req.json().catch(() => ({})), day = (n: number) => new Date(Date.now() + 5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
    if (b.a === "test") {
      const url = String(b.url || "").trim(); if (!hookOk(url)) return out({ ok: false, error: "Это не похоже на входящий вебхук Битрикс24 (нужен адрес вида https://компания.bitrix24.ru/rest/1/код/)" });
      const { evs } = await load(url, day(0), day(0));
      return out({ ok: true, today: evs.filter((e) => e.at.slice(0, 10) === day(0)).length, sample: evs.filter((e) => e.at.slice(0, 10) === day(0)).slice(0, 8).map((e) => e.at.slice(11) + "–" + e.end.slice(11) + " " + e.name) });
    }
    if (b.a === "events") {
      const sb = createClient(SU, sk, { auth: { persistSession: false } });
      const { data: row } = await sb.from("user_settings").select("data").eq("user_id", u.id).eq("key", "b24:cfg").maybeSingle();
      const url = String((row?.data as any)?.url || "").trim(); if (!url) return out({ ok: false, error: "no_hook" });
      if (!hookOk(url)) return out({ ok: false, error: "Сохранённый адрес не похож на вебхук Битрикс24" });
      const f = /^\d{4}-\d{2}-\d{2}$/.test(String(b.from)) ? String(b.from) : day(0), t = /^\d{4}-\d{2}-\d{2}$/.test(String(b.to)) ? String(b.to) : day(7);
      const { evs } = await load(url, f, t);
      return out({ ok: true, events: evs.filter((e) => e.at.slice(0, 10) >= f && e.at.slice(0, 10) <= t) });
    }
    if (b.a === "rooms") {   // диагностика переговорок (только чтение): ресурсы, места проведения, поле LOCATION у моих встреч, брони ресурсов на 7 дней
      const sb = createClient(SU, sk, { auth: { persistSession: false } });
      const { data: row } = await sb.from("user_settings").select("data").eq("user_id", u.id).eq("key", "b24:cfg").maybeSingle();
      const url = String((row?.data as any)?.url || "").trim(); if (!url) return out({ ok: false, error: "no_hook" });
      if (!hookOk(url)) return out({ ok: false, error: "Сохранённый адрес не похож на вебхук Битрикс24" });
      const hk = url.endsWith("/") ? url : url + "/", uid = (/\/rest\/(\d+)\//.exec(hk) || [])[1] || "";
      const call = async (m: string, q: Record<string, string>) => { try { const j = await (await fetch(hk + m + ".json?" + new URLSearchParams(q).toString(), { signal: AbortSignal.timeout(20000) })).json(); return j?.error ? { err: String(j.error_description || j.error).slice(0, 200) } : { res: j?.result }; } catch (e) { return { err: String((e as any)?.message || e).slice(0, 200) }; } };
      const f = day(0), t = day(7);
      const rl = await call("calendar.resource.list", {});
      const rs: any[] = Array.isArray((rl as any).res) ? (rl as any).res : [];
      const sl = await call("calendar.section.get", { type: "location" });
      const sls: any[] = Array.isArray((sl as any).res) ? (sl as any).res : [];
      let bk: any = { skipped: "нет ресурсов" };
      if (rs.length) { try { const q = new URLSearchParams(); rs.slice(0, 30).forEach((r, i) => q.set("filter[resourceTypeIdList][" + i + "]", String(r.ID ?? r.id))); q.set("filter[from]", f); q.set("filter[to]", t); const j = await (await fetch(hk + "calendar.resource.booking.list.json?" + q.toString(), { signal: AbortSignal.timeout(20000) })).json(); bk = j?.error ? { err: String(j.error_description || j.error).slice(0, 200) } : { n: Array.isArray(j?.result) ? j.result.length : 0, sample: (Array.isArray(j?.result) ? j.result : []).slice(0, 5).map((x: any) => ({ id: x.ID, name: x.NAME, from: x.DATE_FROM, to: x.DATE_TO, loc: x.LOCATION, sec: x.SECTION_ID })) }; } catch (e) { bk = { err: String((e as any)?.message || e).slice(0, 200) }; } }
      const ev = await call("calendar.event.get", { type: "user", ownerId: uid, from: f, to: t });
      const evs: any[] = Array.isArray((ev as any).res) ? (ev as any).res : [];
      const withLoc = evs.filter((e) => String(e.LOCATION || "").trim()).slice(0, 12).map((e) => ({ name: String(e.NAME || "").slice(0, 60), at: String(e.DATE_FROM || ""), loc: String(e.LOCATION), meeting: e.IS_MEETING === "Y" }));
      const rid = [...new Set(evs.map((e) => (/^calendar_(\d+)/.exec(String(e.LOCATION || "")) || [])[1]).filter(Boolean))].slice(0, 6);
      const sl0 = await call("calendar.section.get", { type: "location", ownerId: "0" });
      const sl1 = await call("calendar.section.get", { type: "location", ownerId: "0", "filter[ID]": rid[0] || "0" });
      const rooms: any[] = [];
      for (const id of rid) {
        const r: any = { id };
        const a = await call("calendar.event.get", { type: "location", ownerId: "0", from: f, to: t, section: id });
        r.ev = (a as any).err ? { err: (a as any).err } : { n: Array.isArray((a as any).res) ? (a as any).res.length : 0, sample: (Array.isArray((a as any).res) ? (a as any).res : []).slice(0, 4).map((x: any) => ({ name: String(x.NAME || "").slice(0, 40), from: x.DATE_FROM, to: x.DATE_TO, sec: x.SECTION_ID })) };
        try { const q = new URLSearchParams(); q.set("filter[resourceTypeIdList][0]", id); q.set("filter[from]", f); q.set("filter[to]", t); const j = await (await fetch(hk + "calendar.resource.booking.list.json?" + q.toString(), { signal: AbortSignal.timeout(20000) })).json(); r.bk = j?.error ? { err: String(j.error_description || j.error).slice(0, 160) } : { n: Array.isArray(j?.result) ? j.result.length : 0, sample: (Array.isArray(j?.result) ? j.result : []).slice(0, 4).map((x: any) => ({ name: String(x.NAME || "").slice(0, 40), from: x.DATE_FROM, to: x.DATE_TO })) }; } catch (e) { r.bk = { err: String((e as any)?.message || e).slice(0, 160) }; }
        rooms.push(r);
      }
      const secInfo = (x: any) => (x as any).err ? { err: (x as any).err } : { n: Array.isArray((x as any).res) ? (x as any).res.length : 0, items: (Array.isArray((x as any).res) ? (x as any).res : []).slice(0, 30).map((y: any) => ({ id: y.ID, name: y.NAME })) };
      return out({ ok: true, rooms, sec0: secInfo(sl0), sec1: secInfo(sl1), resources: rs.slice(0, 40).map((r) => ({ id: r.ID ?? r.id, name: r.NAME ?? r.name, type: r.TYPE ?? r.type })), resErr: (rl as any).err || "", locSections: sls.slice(0, 40).map((x) => ({ id: x.ID, name: x.NAME, type: x.CAL_TYPE })), locErr: (sl as any).err || "", bookings: bk, myEvents: evs.length, withLocation: withLoc, evErr: (ev as any).err || "" });
    }
    if (b.a === "wtest") {   // проверка права записи: создаёт закрытое событие «Занят (проверка)» на завтра 23:30–23:35 и сразу удаляет
      const sb = createClient(SU, sk, { auth: { persistSession: false } });
      const { data: row } = await sb.from("user_settings").select("data").eq("user_id", u.id).eq("key", "b24:cfg").maybeSingle();
      const url = String((row?.data as any)?.url || "").trim(); if (!url) return out({ ok: false, error: "no_hook" });
      if (!hookOk(url)) return out({ ok: false, error: "Сохранённый адрес не похож на вебхук Битрикс24" });
      const hk = url.endsWith("/") ? url : url + "/", uid = (/\/rest\/(\d+)\//.exec(hk) || [])[1] || "";
      const call = async (m: string, q: Record<string, string>) => (await (await fetch(hk + m + ".json?" + new URLSearchParams(q).toString(), { signal: AbortSignal.timeout(20000) })).json().catch(() => ({})));
      const sec = await call("calendar.section.get", { type: "user", ownerId: uid });
      if (sec?.error) return out({ ok: false, step: "section", error: String(sec.error_description || sec.error) });
      const sid = String((Array.isArray(sec?.result) ? sec.result[0]?.ID : "") || ""); if (!sid) return out({ ok: false, step: "section", error: "в календаре не найден раздел для записи" });
      const d = day(1), ad = await call("calendar.event.add", { type: "user", ownerId: uid, section: sid, from: d + " 23:30:00", to: d + " 23:35:00", name: "Занят (проверка, удалится сразу)", accessibility: "busy", private_event: "Y", is_meeting: "N" });
      if (ad?.error) return out({ ok: false, step: "add", error: String(ad.error_description || ad.error) });
      const eid = String(ad?.result?.id ?? ad?.result ?? ""); let del = { error: "нет id события" } as any;
      if (eid) del = await call("calendar.event.delete", { id: eid, type: "user", ownerId: uid });
      return out({ ok: true, added: !!eid, deleted: !del?.error, eid, delError: del?.error ? String(del.error_description || del.error) : "" });
    }
    if (b.a === "wsync") {   // выгрузка занятости: {from,to,blocks:[{d,s,e}],tz} — удаляет прежние «Занят (план)» за период и создаёт блоки заново; blocks=[] — только убрать
      const sb = createClient(SU, sk, { auth: { persistSession: false } });
      const { data: row } = await sb.from("user_settings").select("data").eq("user_id", u.id).eq("key", "b24:cfg").maybeSingle();
      const url = String((row?.data as any)?.url || "").trim(); if (!url) return out({ ok: false, error: "no_hook" });
      if (!hookOk(url)) return out({ ok: false, error: "Сохранённый адрес не похож на вебхук Битрикс24" });
      const re = /^\d{4}-\d{2}-\d{2}$/, f = String(b.from), t = String(b.to); if (!re.test(f) || !re.test(t)) return out({ ok: false, error: "плохой период" });
      const bl: { d: string; s: string; e: string }[] = (Array.isArray(b.blocks) ? b.blocks : []).map((x: any) => x && { ...x, s: String(x.s || "").replace(/^(\d):/, "0$1:"), e: String(x.e || "").replace(/^(\d):/, "0$1:") }).filter((x: any) => x && re.test(String(x.d)) && /^\d{2}:\d{2}$/.test(String(x.s)) && /^\d{2}:\d{2}$/.test(String(x.e)) && String(x.d) >= f && String(x.d) <= t && String(x.e) > String(x.s)).slice(0, 60);
      const hk = url.endsWith("/") ? url : url + "/", uid = (/\/rest\/(\d+)\//.exec(hk) || [])[1] || "", tz = /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(String(b.tz || "")) ? String(b.tz) : "";
      const call = async (m: string, q: Record<string, string>) => (await (await fetch(hk + m + ".json?" + new URLSearchParams(q).toString(), { signal: AbortSignal.timeout(20000) })).json().catch(() => ({})));
      const er = await call("calendar.event.get", { type: "user", ownerId: uid, from: f, to: t });
      if (er?.error) return out({ ok: false, step: "get", error: String(er.error_description || er.error) });
      const own = (Array.isArray(er?.result) ? er.result : []).filter((e: any) => e && String(e.NAME || "") === OWN && !["Y", "y", true, "1", 1].includes(e.DELETED));
      let del = 0; const ids = new Set<string>(); for (const e of own) { const id = String(e.PARENT_ID || e.ID); if (ids.has(id)) continue; ids.add(id); const r = await call("calendar.event.delete", { id, type: "user", ownerId: uid }); if (!r?.error) del++; }
      let add = 0, fail = ""; if (bl.length) {
        const sec = await call("calendar.section.get", { type: "user", ownerId: uid }); const sid = String((Array.isArray(sec?.result) ? sec.result[0]?.ID : "") || "");
        if (!sid) return out({ ok: false, step: "section", error: "в календаре не найден раздел для записи", deleted: del });
        for (const x of bl) { const q: Record<string, string> = { type: "user", ownerId: uid, section: sid, from: x.d + " " + x.s + ":00", to: x.d + " " + x.e + ":00", name: OWN, accessibility: "busy", private_event: "Y", is_meeting: "N" }; if (tz) { q.timezone_from = tz; q.timezone_to = tz; } const r = await call("calendar.event.add", q); if (r?.error) { fail = String(r.error_description || r.error); break; } add++; }
      }
      return out({ ok: !fail, added: add, deleted: del, skipped: (Array.isArray(b.blocks) ? b.blocks.length : 0) - bl.length, error: fail });
    }
    if (b.a === "occ") {   // занятость переговорок 2–3 этажа: {from,to} → rooms:[{id,name}], busy:{id:[{at,end,who}]}
      const sb = createClient(SU, sk, { auth: { persistSession: false } });
      const { data: row } = await sb.from("user_settings").select("data").eq("user_id", u.id).eq("key", "b24:cfg").maybeSingle();
      const url = String((row?.data as any)?.url || "").trim(); if (!url) return out({ ok: false, error: "no_hook" });
      if (!hookOk(url)) return out({ ok: false, error: "Сохранённый адрес не похож на вебхук Битрикс24" });
      const hk = url.endsWith("/") ? url : url + "/";
      const call = async (m: string, q: Record<string, string>) => { try { const j = await (await fetch(hk + m + ".json?" + new URLSearchParams(q).toString(), { signal: AbortSignal.timeout(20000) })).json(); return j?.error ? { err: String(j.error_description || j.error).slice(0, 200) } : { res: j?.result }; } catch (e) { return { err: String((e as any)?.message || e).slice(0, 200) }; } };
      const f = /^\d{4}-\d{2}-\d{2}$/.test(String(b.from)) ? String(b.from) : day(0), t = /^\d{4}-\d{2}-\d{2}$/.test(String(b.to)) ? String(b.to) : day(7);
      const sl: any = await call("calendar.section.get", { type: "location", ownerId: "0" });
      if (sl.err) return out({ ok: false, error: sl.err });
      const rooms = (Array.isArray(sl.res) ? sl.res : []).filter((x: any) => /^[23]\s*этаж/i.test(String(x.NAME || ""))).map((x: any) => ({ id: String(x.ID), name: String(x.NAME) })).slice(0, 12);
      const busy: Record<string, any[]> = {};
      await Promise.all(rooms.map(async (r: any) => { const g: any = await call("calendar.event.get", { type: "location", ownerId: "0", from: f, to: t, section: r.id }); busy[r.id] = g.err ? [{ err: g.err }] : (Array.isArray(g.res) ? g.res : []).filter((e: any) => e && !["Y", "y", true, "1", 1].includes(e.DELETED)).map((e: any) => ({ at: pd(e.DATE_FROM) || "", end: pd(e.DATE_TO) || "", who: String(e.NAME || "").slice(0, 50) })).filter((e: any) => e.at); }));
      return out({ ok: true, rooms, busy });
    }
    if (b.a === "wupd") {   // перенос встреч, где ты организатор: {items:[{id:"ID@дата", from:"YYYY-MM-DD HH:MM", to:"YYYY-MM-DD HH:MM"}], tz}; повторяющиеся не трогаем (правятся только целиком)
      const sb = createClient(SU, sk, { auth: { persistSession: false } });
      const { data: row } = await sb.from("user_settings").select("data").eq("user_id", u.id).eq("key", "b24:cfg").maybeSingle();
      const url = String((row?.data as any)?.url || "").trim(); if (!url) return out({ ok: false, error: "no_hook" });
      if (!hookOk(url)) return out({ ok: false, error: "Сохранённый адрес не похож на вебхук Битрикс24" });
      const hk = url.endsWith("/") ? url : url + "/", uid = (/\/rest\/(\d+)\//.exec(hk) || [])[1] || "", tz = /^[A-Za-z_]+\/[A-Za-z_\/+-]+$/.test(String(b.tz || "")) ? String(b.tz) : "";
      const call = async (m: string, q: Record<string, string>) => (await (await fetch(hk + m + ".json?" + new URLSearchParams(q).toString(), { signal: AbortSignal.timeout(20000) })).json().catch(() => ({})));
      const rx = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/, res: { id: string; ok: boolean; why?: string }[] = [];
      for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, 20)) {
        const full = String(it?.id || ""), base = full.split("@")[0], day = String(it?.from || "").slice(0, 10), f = String(it?.from || ""), t = String(it?.to || "");
        if (!/^\d+$/.test(base) || !rx.test(f) || !rx.test(t) || t <= f) { res.push({ id: full, ok: false, why: "плохие данные" }); continue; }
        const oday = /^\d{4}-\d{2}-\d{2}$/.test(full.split("@")[1] || "") ? full.split("@")[1] : day;   // искать встречу там, где она стоит сейчас в календаре (старая дата)
        const g = await call("calendar.event.get", { type: "user", ownerId: uid, from: oday, to: oday });
        if (g?.error) { res.push({ id: full, ok: false, why: String(g.error_description || g.error) }); continue; }
        const all = Array.isArray(g?.result) ? g.result : [], e = all.find((x: any) => String(x.ID) === base) || null;
        if (!e) { res.push({ id: full, ok: false, why: "встреча в календаре не найдена (возможно, уже перенесена)" }); continue; }
        const org = e.IS_MEETING === "Y" ? (String(e.MEETING_HOST || e.CREATED_BY || "") === uid) : true;
        if (!org) { res.push({ id: full, ok: false, why: "организатор не ты" }); continue; }
        if (e.RRULE && !(typeof e.RRULE === "object" && !Object.keys(e.RRULE).length)) { res.push({ id: full, ok: false, why: "повторяющаяся встреча — правь в Битриксе" }); continue; }
        const q: Record<string, string> = { id: base, type: "user", ownerId: uid, name: String(e.NAME || "Встреча"), from: f + ":00", to: t + ":00" }, ztz = String(e.TZ_FROM || tz || ""); if (ztz) { q.timezone_from = ztz; q.timezone_to = ztz; }
        if (e.SECTION_ID || e.SECTIONS) q.section = String(e.SECTION_ID || (Array.isArray(e.SECTIONS) ? e.SECTIONS[0] : e.SECTIONS) || ""); if (!q.section) delete q.section;
        if (e.DESCRIPTION) q.description = String(e.DESCRIPTION); if (e.LOCATION) q.location = String(e.LOCATION);
        if (/^calendar_\d+$/.test(String(it?.loc || ""))) q.location = String(it.loc);   // смена переговорки; занята — Битрикс вернёт CALENDAR_LOCATION_OCCUPANCY_CONFLICT
        if (e.IS_MEETING === "Y") { q.is_meeting = "Y"; q.host = uid; const ids = (Array.isArray(e.ATTENDEES_CODES) ? e.ATTENDEES_CODES : []).map((c: string) => /^U(\d+)$/.exec(String(c))?.[1]).filter(Boolean) as string[]; ids.forEach((id, i) => { q["attendees[" + i + "]"] = id; }); q["meeting[notify]"] = "Y"; q["meeting[reinvite]"] = "N"; }
        const r = await call("calendar.event.update", q);
        res.push(r?.error ? { id: full, ok: false, why: String(r.error_description || r.error) } : { id: full, ok: true });
      }
      return out({ ok: true, res });
    }
    return out({ error: "unknown" }, 400);
  } catch (e) { return out({ ok: false, error: String((e as Error).message || e) }, 200); }
});
