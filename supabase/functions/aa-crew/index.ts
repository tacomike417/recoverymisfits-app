// THE AA CREW WRITER (15 Dec 2026, Mike: "i need these guys on auto pilot through an ai api").
//
// Twelve house accounts on the AA path (house_aa_crew). The planner (house_aa_plan_through, in the database)
// decides WHO posts WHAT kind of thing and WHEN, with random phases. This function writes the words with the
// Claude API, in each member's own voice, and the database's house_aa_tick() puts them on the Porch when due.
//
// Books: Big Book quotes come ONLY from house_aa_quotes (checked against AA's own posted chapters, first 164
// pages). Daily Reflections and Twenty-Four Hours a Day are never copied: the writer reads that day's page,
// writes a hot take in the member's own words (one short phrase quoted at most) and links to the official page.
// Daily Reflections is read from aa.org/api/reflections/MM/DD. Hazelden's page can't be read by a server yet, so
// the planner does not hand out "tf" (Twenty-Four Hours a Day) for now.
//
//   (no parameter)  plan through tomorrow, then write what is due in the next 36 hours   <- the hourly cron
//   ?write=1        only write
//   ?verify=1       check the Big Book quote table against aa.org's chapter PDFs
//   ?check=1        show counts, change nothing
//
// Secrets: ANTHROPIC_API_KEY (the same one porch-house-buzz uses)
// Deploy:  npx supabase functions deploy aa-crew --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp
import { createClient } from "npm:@supabase/supabase-js@2";

const MODELS = ["claude-sonnet-5-5", "claude-haiku-5-5"];
const KEY = Deno.env.get("ANTHROPIC_API_KEY") || Deno.env.get("CLAUDE_API_KEY") || "";
const DR_URL = "https://www.aa.org/daily-reflections";
const TF_URL = "https://www.hazeldenbettyford.org/thought-for-the-day";
const BUDGET_MS = 105000;

const say = (o: unknown, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "Content-Type": "application/json" } });
const nyDay = (d: Date | string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));
const longDay = (d: Date | string) => new Date(d).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "long", day: "numeric" });
const weekDay = (d: Date | string) => new Date(d).toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "long", month: "long", day: "numeric" });
function partOfDay(d: string) {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", hour12: false }).format(new Date(d))) % 24;
  return h < 9 ? "early morning" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "late night";
}
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean);

async function claude(system: string, user: string, maxTokens = 3500): Promise<string> {
  let last = "";
  for (const model of MODELS) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
    });
    if (r.ok) { const j = await r.json(); return (j.content || []).map((c: any) => c.text || "").join(""); }
    last = model + " " + r.status + " " + (await r.text()).slice(0, 200);
    if (r.status !== 404 && r.status !== 400) break;
  }
  throw new Error(last);
}
function parseList(t: string): { id: number; body: string }[] {
  const a = t.indexOf("["), b = t.lastIndexOf("]");
  if (a < 0 || b < a) return [];
  try { const j = JSON.parse(t.slice(a, b + 1)); return Array.isArray(j) ? j.filter((x) => x && typeof x.body === "string") : []; } catch { return []; }
}
const strip = (h: string) => h.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&mdash;|&ndash;/g, ", ")
  .replace(/\s+/g, " ").trim();
async function pageText(url: string, json = false): Promise<string | null> {
  try {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 15000);
    const r = await fetch(url, { signal: ac.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; RecoveryMisfits/1.0; +https://recoverymisfits.org)", "Accept": json ? "application/json" : "text/html" } });
    clearTimeout(tm);
    if (!r.ok) return null;
    if (json) { const j = await r.json(); return typeof j?.data === "string" ? strip(j.data) : null; }
    return strip(await r.text());
  } catch { return null; }
}
const cache: Record<string, string | null> = {};
async function reading(kind: string, due: string, sb: any): Promise<string | null> {
  const day = nyDay(due), k = kind + day;
  if (k in cache) return cache[k];
  let out: string | null = null;
  if (kind === "dr") {
    // aa.org fills its Daily Reflections page from this address (the page itself always starts on January 1)
    const [, mo, dd] = day.split("-");
    const t = await pageText(`https://www.aa.org/api/reflections/${mo}/${dd}`, true), md = longDay(due);
    if (t && t.includes(md)) { const i = t.indexOf(md), e = t.indexOf("From the book", i); out = t.slice(0, e > i ? e : i + 1500); }
  } else if (kind === "tf") {
    if (day === nyDay(new Date())) {
      const t = await pageText(TF_URL), md = longDay(due);
      if (t && t.indexOf(md) >= 0 && /Twenty[- ]Four Hours/i.test(t)) out = t.slice(t.indexOf(md), t.indexOf(md) + 1800);
    }
  } else if (kind === "ads") {
    const { data: m } = await sb.from("porch_members").select("user_id").eq("handle", "anotherdaysober").maybeSingle();
    if (m) {
      const from = new Date(new Date(due).getTime() - 30 * 3600e3).toISOString(), to = new Date(new Date(due).getTime() + 30 * 3600e3).toISOString();
      const { data: ps } = await sb.from("porch_posts").select("body, created_at").eq("user_id", m.user_id).gte("created_at", from).lte("created_at", to);
      const p = (ps || []).find((x: any) => nyDay(x.created_at) === day);
      const u = p && String(p.body || "").match(/https:\/\/recoverymisfits\.org\/another-day-sober\/[^\s]+/);
      if (u) { const t = await pageText(u[0]); if (t && t.length > 400) out = t.slice(0, 3800); }
    }
  }
  cache[k] = out && out.length > 200 ? out : null;
  return cache[k];
}

const RULES = `You write for ONE member of Recovery Misfits, a recovery social network. This member is a house character on the AA path. Write only as this person, the way they would type on their phone.

Hard rules:
- Sound like a real person, not a writer. Plain words. Uneven. No polish.
- Length varies a lot. Most posts are 1 to 3 sentences. Some are one line. Porch posts go on a colored card, so a Porch post (not a reading, not a photo caption, not a group thread) stays under 280 characters.
- Never open two posts the same way. Do not open with any of the "openers already used" you are given.
- No hashtags. No em dashes. No "journey", "grateful heart", "blessed", "vibes", "unpack". No therapy talk. No greeting like "Hey friends".
- Never put down any way of getting sober (NA, church, SMART, medication, counseling). Never mean to anyone.
- Never give a sobriety date, a day count or an anniversary.
- AA flavor is welcome: meetings, sponsor, steps, coffee, the rooms, the Big Book.
- Do not quote any book, reading, prayer or song from memory. The only quoted words allowed are ones handed to you in the item.
- "bb" items hand you an exact Big Book quote. Put it in the post exactly, in quotation marks, followed by (Big Book, p. N). Then your reaction.
- "reading" items hand you today's reading. Give YOUR hot take: how it hit you, where you disagree, what it reminded you of. You may quote ONE phrase of at most 6 words. Never retell or summarize the reading. Say which reading it is and the date in your own way, and ask what other people thought, each time in a different way. Do not paste any link, it is added for you.
- "photo" items are a caption for a picture of your own ordinary good life. One or two sentences. Recovery optional.
- Group items are in "The Meeting After the Meeting", the parking-lot talk after a meeting: grittier, specific, honest, a little raw. Ask for experience, do not hand out advice.
- Follow the "style" of each item loosely. It is a nudge for the shape, not a script.
- Comments answer the post you are shown, in 3 to 30 words, in your voice. "encourage_the_younger_one" means an old-timer telling a younger member, warmly and without preaching, to stick around and go further into this. "author_replies_to_the_thread" means you started the thread and are thanking people or saying what you will try.

Answer with JSON only: [{"id": 123, "body": "..."}] with one entry per item.`;

async function pool<T>(tasks: (() => Promise<T>)[], n: number, until: number) {
  let i = 0, done = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < tasks.length && Date.now() < until) { const t = tasks[i++]; try { await t(); done++; } catch (e) { console.error("task", String(e).slice(0, 300)); } }
  }));
  return { done, left: tasks.length - i };
}
const chunk = <T>(a: T[], n: number) => { const o: T[][] = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
function clean(b: string, keepDashes = false) {
  let s = String(b || "").trim().replace(/^["“]([\s\S]*)["”]$/, (m, x) => (x.includes('"') || x.includes("“") ? m : x));
  if (!keepDashes) s = s.replace(/\s*[—–]\s*/g, ", ");
  return s.replace(/#\w+/g, "").replace(/[ \t]+\n/g, "\n").trim().slice(0, 1900);
}
function copiesTooMuch(body: string, src: string, run = 8) {
  const a = words(body), set = new Set<string>(), s = words(src);
  for (let i = 0; i + run <= s.length; i++) set.add(s.slice(i, i + run).join(" "));
  for (let i = 0; i + run <= a.length; i++) if (set.has(a.slice(i, i + run).join(" "))) return true;
  return false;
}

async function write(sb: any, until: number) {
  const horizon = new Date(Date.now() + 36 * 3600e3).toISOString();
  const { data: crewRows } = await sb.from("house_aa_crew").select("user_id, name, grp, voice");
  const crew: Record<string, any> = {}; (crewRows || []).forEach((c: any) => (crew[c.user_id] = c));
  const out: any = { posts: 0, comments: 0, skipped: 0, left: 0 };

  // ---- posts ----
  const { data: posts } = await sb.from("house_aa_plan").select("*").eq("kind", "post").is("body", null).lte("due_at", horizon).order("due_at").limit(500);
  const { data: qs } = await sb.from("house_aa_quotes").select("id, page, body").eq("ok", true);
  const quotes: Record<number, any> = {}; (qs || []).forEach((q: any) => (quotes[q.id] = q));
  const { data: recent } = await sb.from("house_aa_plan").select("body").eq("kind", "post").not("body", "is", null).order("made_at", { ascending: false }).limit(70);
  const openers = Array.from(new Set((recent || []).map((r: any) => words(r.body).slice(0, 5).join(" ")))).slice(0, 50);

  const ready: any[] = [];
  for (const p of (posts || []) as any[]) {
    if (["dr", "tf", "ads"].includes(p.topic)) {
      const txt = await reading(p.topic, p.due_at, sb);
      if (!txt) {
        const late = new Date(p.due_at).getTime() < Date.now() - 2 * 3600e3 || (p.topic === "tf" && nyDay(p.due_at) < nyDay(new Date()));
        if (late) { p.topic = "gratitude"; p.extra = { ...p.extra, need: "win", angle: "a small ordinary thing today" }; await sb.from("house_aa_plan").update({ topic: p.topic, extra: p.extra }).eq("id", p.id); }
        else { out.skipped++; continue; }
      } else p._reading = txt;
    }
    if (p.topic === "bb" && !quotes[p.quote_id]) { p.topic = "slogan"; p.extra = { ...p.extra, need: "strength", angle: "Keep it simple" }; await sb.from("house_aa_plan").update({ topic: p.topic, extra: p.extra, quote_id: null }).eq("id", p.id); }
    ready.push(p);
  }
  const by: Record<string, any[]> = {}; ready.forEach((p) => (by[p.user_id] = by[p.user_id] || []).push(p));
  const postTasks: (() => Promise<void>)[] = [];
  for (const uid of Object.keys(by)) for (const group of chunk(by[uid], 7)) postTasks.push(async () => {
    const c = crew[uid]; if (!c) return;
    const items = group.map((p: any) => {
      const where = p.place === "group" ? "group: The Meeting After the Meeting" : "the Porch (main feed)";
      let what = "";
      if (p.topic === "bb") { const q = quotes[p.quote_id]; what = `bb. Exact quote: "${q.body}" (Big Book, p. ${q.page})`; }
      else if (p.topic === "dr") what = `reading. Today's (${longDay(p.due_at)}) Daily Reflections. READING TEXT: ${p._reading}`;
      else if (p.topic === "tf") what = `reading. Today's (${longDay(p.due_at)}) Twenty-Four Hours a Day thought for the day. READING TEXT: ${p._reading}`;
      else if (p.topic === "ads") what = `You are resharing today's Another Day Sober reading (a Recovery Misfits daily reading) with your own take in 1 to 3 sentences. Do not retell it. PAGE TEXT (ignore menus): ${p._reading}`;
      else if (p.topic === "life") what = `photo. The picture: ${p.extra?.what || "an ordinary good day"}`;
      else if (p.topic === "gritty") what = `Group thread starter, real talk about: ${p.extra?.subject}. 2 to 5 sentences.`;
      else what = `${({ slogan: "The AA slogan", n90: "Meetings", step: "Step work", sponsor: "Sponsorship", service: "Service", gratitude: "Gratitude", newcomer: "A word for the newer people" } as any)[p.topic] || p.topic}: ${p.extra?.angle || ""}`;
      return { id: p.id, where, when: weekDay(p.due_at) + ", " + partOfDay(p.due_at), style: p.style, item: what };
    });
    const user = `WHO YOU ARE: ${JSON.stringify(c.voice)}\n\nOPENERS ALREADY USED (do not start like these): ${JSON.stringify(openers)}\n\nWRITE ONE POST FOR EACH ITEM:\n${JSON.stringify(items, null, 1)}`;
    const got = parseList(await claude(RULES, user));
    for (const g of got) {
      const p = group.find((x: any) => Number(x.id) === Number(g.id)); if (!p) continue;
      let body = clean(g.body, p.topic === "bb");
      if (!body) continue;
      if (p.topic === "bb") { const q = quotes[p.quote_id]; if (!norm(body).includes(norm(q.body))) body = `"${q.body}" (Big Book, p. ${q.page})\n\n${body}`; }
      if (p._reading && p.topic !== "ads" && copiesTooMuch(body, p._reading)) continue;        // too close to the book: try again next round
      if (p._reading && p.topic === "ads" && copiesTooMuch(body, p._reading, 25)) continue;
      if (p.topic === "dr") body += "\n\n" + DR_URL;
      if (p.topic === "tf") body += "\n\n" + TF_URL;
      const { error } = await sb.from("house_aa_plan").update({ body }).eq("id", p.id).is("body", null);
      if (!error) out.posts++;
    }
  });
  const pr = await pool(postTasks, 4, until);
  out.left += pr.left;
  if (pr.left > 0 || Date.now() > until - 20000) return out;

  // ---- comments (need the post's words first) ----
  const { data: cms } = await sb.from("house_aa_plan").select("*").eq("kind", "comment").is("body", null).lte("due_at", horizon).order("due_at").limit(700);
  const keys = Array.from(new Set((cms || []).map((c: any) => c.post_key)));
  const parents: Record<string, any> = {};
  for (const ks of chunk(keys, 200)) { const { data } = await sb.from("house_aa_plan").select("id, body, user_id").in("id", ks).not("body", "is", null); (data || []).forEach((p: any) => (parents[p.id] = p)); }
  const cby: Record<string, any[]> = {}; (cms || []).forEach((c: any) => { if (parents[c.post_key]) (cby[c.user_id] = cby[c.user_id] || []).push(c); else out.skipped++; });
  const cTasks: (() => Promise<void>)[] = [];
  for (const uid of Object.keys(cby)) for (const group of chunk(cby[uid], 10)) cTasks.push(async () => {
    const c = crew[uid]; if (!c) return;
    const items = group.map((m: any) => {
      const par = parents[m.post_key], pc = crew[par.user_id];
      return { id: m.id, tone: m.style, where: m.place === "group" ? "group thread" : "Porch post", post_by: m.user_id === par.user_id ? "you" : `${pc?.name || "a member"} (${pc?.grp === "younger" ? "newer, late 20s" : "old-timer"})`, post: String(par.body).slice(0, 600) };
    });
    const user = `WHO YOU ARE: ${JSON.stringify(c.voice)}\n\nWRITE ONE COMMENT FOR EACH ITEM (reply to the post shown, follow the tone loosely, never repeat a comment):\n${JSON.stringify(items, null, 1)}`;
    const got = parseList(await claude(RULES, user, 2500));
    for (const g of got) {
      const m = group.find((x: any) => Number(x.id) === Number(g.id)); if (!m) continue;
      const body = clean(g.body).replace(/https?:\/\/\S+/g, "").trim().slice(0, 600); if (!body) continue;
      const { error } = await sb.from("house_aa_plan").update({ body }).eq("id", m.id).is("body", null);
      if (!error) out.comments++;
    }
  });
  const cr = await pool(cTasks, 4, until);
  out.left += cr.left;
  return out;
}

async function verify(sb: any) {
  const { extractText, getDocumentProxy } = await import("npm:unpdf");
  let corpus = ""; const loaded: number[] = [], failed: string[] = [];
  for (let n = 1; n <= 11; n++) {
    const u = `https://www.aa.org/sites/default/files/2021-11/en_bigbook_chapt${n}.pdf`;
    try {
      const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; RecoveryMisfits/1.0)" } });
      if (!r.ok) { failed.push(n + ":" + r.status); continue; }
      const pdf = await getDocumentProxy(new Uint8Array(await r.arrayBuffer()));
      const { text } = await extractText(pdf, { mergePages: true });
      corpus += " " + (Array.isArray(text) ? text.join(" ") : text); loaded.push(n);
    } catch (e) { failed.push(n + ":" + String(e).slice(0, 80)); }
  }
  const big = norm(corpus);
  const { data: qs } = await sb.from("house_aa_quotes").select("id, body");
  let ok = 0; const bad: string[] = [];
  if (loaded.length) for (const q of (qs || []) as any[]) {
    const hit = big.includes(norm(q.body));
    await sb.from("house_aa_quotes").update({ ok: hit }).eq("id", q.id);
    if (hit) ok++; else bad.push(q.body.slice(0, 60));
  }
  return { loaded, failed, chars: corpus.length, ok, bad };
}

Deno.serve(async (req) => {
  const u = new URL(req.url), until = Date.now() + BUDGET_MS;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  try {
    if (u.searchParams.has("check")) {
      const { count: waiting } = await sb.from("house_aa_plan").select("id", { count: "exact", head: true }).is("body", null).neq("kind", "like");
      const { count: okq } = await sb.from("house_aa_quotes").select("id", { count: "exact", head: true }).eq("ok", true);
      return say({ ok: true, key: KEY ? "set" : "NOT SET", waiting_for_words: waiting, verified_quotes: okq });
    }
    if (u.searchParams.has("verify")) return say({ ok: true, ...(await verify(sb)) });
    if (!KEY) return say({ ok: false, error: "ANTHROPIC_API_KEY isn't set" }, 500);
    let planned = null;
    if (!u.searchParams.has("write")) {
      const t = new Date(Date.now() + 24 * 3600e3);
      const { data, error } = await sb.rpc("house_aa_plan_through", { p_to: nyDay(t) });
      planned = error ? "error: " + error.message : data;
    }
    const w = await write(sb, until);
    return say({ ok: true, planned, ...w });
  } catch (e) { return say({ ok: false, error: String(e).slice(0, 500) }, 500); }
});
