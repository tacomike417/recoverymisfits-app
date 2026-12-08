/* THE NEW WAY IN (8 Dec 2026, Mike: "same log in system as ops ... we need to be able to
 * get a hold of people ... have a password reset, etc").
 *
 * Signing in with an emailed code, and the door that keeps old usernames working.
 *
 *   code_send   { email }            -> { ok: true }   emails a 6-number code
 *   code_verify { email, code }      -> { ok: true, session }   signed in; the account is made
 *                                                              the first time
 *   login       { handle, password } -> { ok: true, session }   an old username + password,
 *                                       for an account that has since added a real email
 *                                       (its sign-in address is no longer <name>@rm.invalid)
 *
 * The codes are sent by this function through Resend (the same sender the Porch codes use),
 * so nothing has to be set up in Supabase's own mailer.
 *
 * Limits: 5 codes an hour per email; 5 wrong tries kills a code; codes last 10 minutes.
 *         10 password tries per username per 15 minutes.
 *
 * Secrets (already set for porch-confirm): RESEND_API_KEY, PORCH_PEPPER
 *
 * Deploy:
 *   npx supabase functions deploy rm-auth --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_BASE, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const PEPPER = Deno.env.get("PORCH_PEPPER") || "";
const RESEND = Deno.env.get("RESEND_API_KEY") || "";
const FROM = "Recovery Misfits <hello@recoverymisfits.org>";

async function sha(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(PEPPER + "|" + s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const cleanEmail = (e: unknown) => String(e || "").trim().toLowerCase();
const looksLikeEmail = (e: string) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) && !e.endsWith("@rm.invalid");

async function sendCode(to: string, code: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + RESEND, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM, to: [to],
      subject: `${code} is your Recovery Misfits code`,
      text: `Your code is ${code}\n\nType it into Recovery Misfits to sign in. It works for 10 minutes.\n\n` +
            `Nobody on the Porch will ever see your email.\n` +
            `If you didn't ask for this, you can ignore it.\n\n— Recovery Misfits`,
    }),
  });
  return r.ok;
}

/* a signed-in session for this email, minted the way a tapped sign-in link would */
async function sessionFor(email: string) {
  const made = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (made.error && !/already|registered|exists/i.test(made.error.message || "")) return null;
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const th = link.data?.properties?.hashed_token;
  if (link.error || !th) return null;
  const r = await fetch(URL_BASE + "/auth/v1/verify", {
    method: "POST", headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "magiclink", token_hash: th }),
  });
  const j = await r.json().catch(() => null);
  return r.ok && j && j.access_token ? j : null;
}
const slim = (j: any) => ({ access_token: j.access_token, refresh_token: j.refresh_token, expires_in: j.expires_in, user: { id: j.user?.id } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!PEPPER || !RESEND) return json({ error: "Signing in by email isn't switched on yet." }, 503);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty */ }

  if (body.action === "code_send" || body.action === "code_verify") {
    const email = cleanEmail(body.email);
    if (!looksLikeEmail(email)) return json({ error: "That email doesn't look right." }, 400);
    const key = await sha("login:" + email);
    const { data: row } = await admin.from("rm_login_codes").select("*").eq("k", key).maybeSingle();

    if (body.action === "code_send") {
      const fresh = !row || Date.now() - new Date(row.sends_since).getTime() > 3_600_000;
      const sends = fresh ? 0 : row.sends;
      if (sends >= 5) return json({ error: "Too many codes. Try again in an hour." }, 429);
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
      const up = await admin.from("rm_login_codes").upsert({
        k: key, code_hash: await sha("code:" + email + ":" + code),
        expires: new Date(Date.now() + 10 * 60_000).toISOString(), tries: 0,
        sends: sends + 1, sends_since: fresh ? new Date().toISOString() : row.sends_since,
      });
      if (up.error) return json({ error: "Something went wrong. Try again." }, 500);
      if (!(await sendCode(email, code))) return json({ error: "The email didn't send. Check the address and try again." }, 502);
      return json({ ok: true });
    }

    const code = String(body.code || "").replace(/\D/g, "");
    if (!row || !row.code_hash) return json({ error: "Ask for a code first." }, 400);
    if (new Date(row.expires).getTime() < Date.now()) return json({ error: "That code ran out. Ask for a new one." }, 400);
    if (row.tries >= 5) return json({ error: "Too many tries. Ask for a new code." }, 429);
    if ((await sha("code:" + email + ":" + code)) !== row.code_hash) {
      await admin.from("rm_login_codes").update({ tries: row.tries + 1 }).eq("k", key);
      return json({ error: "That code didn't work. Check it, or send a new one." }, 400);
    }
    await admin.from("rm_login_codes").update({ code_hash: null, tries: 0 }).eq("k", key);
    const s = await sessionFor(email);
    if (!s) return json({ error: "That didn't work. Try again." }, 500);
    return json({ ok: true, session: slim(s) });
  }

  if (body.action === "login") {
    const WRONG = { error: "That name or password isn't right." };
    const h = String(body.handle || "").trim().toLowerCase();
    const pw = String(body.password || "");
    if (!/^[a-z0-9._-]{3,32}$/.test(h) || !pw) return json(WRONG, 400);
    const key = await sha("pw:" + h);
    const { data: row } = await admin.from("rm_login_codes").select("*").eq("k", key).maybeSingle();
    const fresh = !row || Date.now() - new Date(row.sends_since).getTime() > 900_000;
    const n = fresh ? 0 : row.sends;
    if (n >= 10) return json({ error: "Too many tries. Wait a few minutes." }, 429);
    await admin.from("rm_login_codes").upsert({ k: key, sends: n + 1, sends_since: fresh ? new Date().toISOString() : row.sends_since, tries: 0 });

    const { data: nm } = await admin.from("rm_names").select("user_id").eq("handle", h).maybeSingle();
    if (!nm) return json(WRONG, 400);
    const { data: u } = await admin.auth.admin.getUserById(nm.user_id);
    const email = u?.user?.email;
    if (!email) return json(WRONG, 400);
    const r = await fetch(URL_BASE + "/auth/v1/token?grant_type=password", {
      method: "POST", headers: { apikey: ANON, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: pw }),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || !j.access_token) return json(WRONG, 400);
    return json({ ok: true, session: slim(j) });
  }

  return json({ error: "Unknown action" }, 400);
});
