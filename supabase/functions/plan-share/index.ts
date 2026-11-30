// Публичный просмотр «Плана недели»: токен + пароль → снимок (только чтение). verify_jwt = false.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: CORS });
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hash(pass: string, salt: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256));
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return out({ error: "post" }, 405);
  let b: { t?: string; p?: string } = {};
  try { b = await req.json(); } catch { return out({ error: "bad" }, 400); }
  const t = String(b.t || "").slice(0, 80), p = String(b.p || "").slice(0, 200);
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(t) || !p) return out({ error: "forbidden" }, 403);
  const sk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, base = Deno.env.get("SUPABASE_URL") + "/rest/v1/plan_shares";
  const r = await fetch(base + "?token=eq." + t + "&select=salt,pass_hash,snapshot,updated_at,revoked,names,mode", { headers: { apikey: sk, Authorization: "Bearer " + sk } });
  const rows = r.ok ? await r.json() : [];
  const row = rows[0];
  const ok = row && !row.revoked && (await hash(p, row.salt)) === row.pass_hash;
  if (!ok) { await new Promise((z) => setTimeout(z, 600)); return out({ error: "forbidden" }, 403); }   // задержка против перебора
  return out({ snapshot: row.snapshot, updated_at: row.updated_at, names: row.names, mode: row.mode });
});
