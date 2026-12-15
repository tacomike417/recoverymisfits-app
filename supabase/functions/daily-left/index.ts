// THE DAILY "WHAT'S LEFT" EMAIL (8 Dec 2026, Mike: "an email to go out to me every day that tells me
// how many memes and reels are left for infinitepulls, recoverymisfits, ohiopeersupporter").
//
// One short email at 5 AM New York time. Runs here on the server, not on Mike's computer.
//
//   Recovery Misfits memes  = memes in the rotation that have never run yet ("left" in the site's
//                             data/meme-days.json, written by scripts/build_pages.py). At 0 the
//                             meme of the day starts repeating the oldest ones.
//   Recovery Misfits reels  = none loaded (the 6:30 video slots wait for the new reels)
//   Infinite Pulls reels    = the shop's Loops not yet sent out (asked from its own poster, pulls-post?check=1)
//   Infinite Pulls memes    = none set up on the server
//   Ohio Peer Supporter     = none set up (Mike, 8 Dec: "Say 'none set up' for now")
//
// THE HOUSE POSTING SCHEDULE (12 Dec 2026, Mike: "add this posting schedule to the email you send me
// daily"). The house accounts' scheduled Porch posts (porch_house_queue, run by porch-queue): what goes
// up today and at what time, and how many each account has left. The Ohio Peer Supporter ones go up on
// Facebook and Instagram at the same time.
//
// HOUSE LIKES AND COMMENTS (14 Dec 2026, Mike: "a line in your morning email saying how many likes and comments
// went out"). What porch-house-buzz did in the last 24 hours, whether it is paused, and if Claude is answering.
//
// The cron job calls this every hour; it only sends in the 5 AM New York hour, once a day
// (daily_left_log). That way daylight saving never moves it.
//
//   ?check=1  sends nothing, just shows the numbers and the email it would send
//   ?test=1   sends the email right now (for trying it out)
//
// Secrets: RESEND_API_KEY (already set), REPORT_TO (the address the report goes to)
// Deploy:  npx supabase functions deploy daily-left --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = "https://recoverymisfits.org";
const IP_CHECK = "https://rrkyvcouxdmurwdyuugv.supabase.co/functions/v1/pulls-post?check=1";
const FROM = "Recovery Misfits <hello@recoverymisfits.org>";
const SLOT = 5;                 // 5 AM New York
const IP_PER_DAY = 2;           // Infinite Pulls sends two videos a day (noon and 7 PM)

const say = (o: unknown, status = 200) => new Response(JSON.stringify(o, null, 2), { status, headers: { "Content-Type": "application/json" } });
function ny() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

async function rmMemes(today: string) {
  try {
    const r = await fetch(SITE + "/data/meme-days.json", { headers: { "Cache-Control": "no-cache", "User-Agent": "daily-left" } });
    if (!r.ok) return null;
    const j = await r.json();
    if (typeof j.left !== "number") return null;
    return { left: j.left as number, rotation: Number(j.rotation) || 0, today: !!(j.days || {})[today] };
  } catch { return null; }
}
async function ipReels() {
  try {
    const r = await fetch(IP_CHECK, { headers: { "User-Agent": "daily-left" } });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || typeof j.waiting !== "number") return null;
    return { left: j.waiting as number };
  } catch { return null; }
}
function niceDay(d: string | null) {
  if (!d) return "";
  const [y, m, dd] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dd, 12)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
}

const HOUSE_NAMES: Record<string, string> = { ohiopeersupporter: "Ohio Peer Supporter", skivvies: "Skivvies", burnpad: "Burn Pad" };
const houseName = (h: string) => HOUSE_NAMES[h] || h;
async function houseSchedule(sb: any, today: string) {
  try {
    const { data, error } = await sb.from("porch_house_queue").select("handle, post_at, body, photo_paths, status").in("status", ["waiting", "missed"]).order("post_at", { ascending: true }).limit(1000);
    if (error) return null;
    const nyDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
    const nyTime = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).replace(":00", "");
    const rows = (data || []) as any[];
    const waiting = rows.filter((r) => r.status === "waiting");
    const todays = waiting.filter((r) => nyDay(r.post_at) === today).map((r) => {
      const first = String(r.body || "").split("\n").map((x) => x.trim()).find(Boolean) || ((r.photo_paths || []).length ? "(picture)" : "");
      return `  ${nyTime(r.post_at)}  ${houseName(r.handle)}${r.handle === "ohiopeersupporter" ? " (+ Facebook/Instagram)" : ""}: ${first.length > 60 ? first.slice(0, 57) + "..." : first}`;
    });
    const by: Record<string, { n: number; last: string }> = {};
    waiting.forEach((r) => { const b = by[r.handle] || (by[r.handle] = { n: 0, last: "" }); b.n++; b.last = nyDay(r.post_at); });
    const left = Object.keys(by).sort().map((h) => `  ${houseName(h)}: ${by[h].n} left (last one ${niceDay(by[h].last)})`);
    const missed = rows.filter((r) => r.status === "missed").map((r) => `${houseName(r.handle)} ${niceDay(nyDay(r.post_at))}`);
    // The quiet accounts only ever have a post or two waiting, on purpose (15 Dec 2026, Mike: "you can take
    // them out"). They stay in the Left list but never count as running low.
    const { data: qa } = await sb.from("house_accounts").select("handle").ilike("source", "%quiet 40%");
    const quiet = new Set(((qa || []) as any[]).map((r) => r.handle));
    const low = Object.keys(by).filter((h) => by[h].n <= 3 && !quiet.has(h)).map(houseName);
    return { todays, left, missed, low, total: waiting.length };
  } catch { return null; }
}

// THE GROUPS THAT RUN THEMSELVES (15 Dec 2026, Mike: "i just need to know when they are going to run out so i
// can refill"). Tape Traders was written ahead of time and has an end date. The AA crew is written fresh by
// Claude and never runs out, so it only shows up here if it has stopped writing.
async function groupsLeft(sb: any) {
  try {
    const { data: last } = await sb.from("house_tape_plan").select("due_at").eq("kind", "post").is("done_at", null).order("due_at", { ascending: false }).limit(1);
    const { count } = await sb.from("house_tape_plan").select("id", { count: "exact", head: true }).eq("kind", "post").is("done_at", null);
    const end = last && last[0] ? last[0].due_at : null;
    const days = end ? Math.max(0, Math.ceil((new Date(end).getTime() - Date.now()) / 864e5)) : 0;
    const late = new Date(Date.now() - 3 * 3600e3).toISOString();
    const { count: stuck } = await sb.from("house_aa_plan").select("id", { count: "exact", head: true }).eq("kind", "post").is("done_at", null).lt("due_at", late);
    const nyDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
    const low: string[] = [];
    if (days < 14) low.push("Tape Traders talks");
    if ((stuck || 0) > 0) low.push("AA crew has stopped posting");
    const text = `GROUPS ON AUTOPILOT\n` +
      `  Tape Traders: ` + (end ? `${count || 0} talks left, ${plural(days, "day")} (runs out ${niceDay(nyDay(end))})` : `0 left. REFILL.`) + `\n` +
      `  AA crew: ` + ((stuck || 0) > 0 ? `STOPPED. ${plural(stuck || 0, "post")} overdue.` : `running, never runs out (Claude writes it)`) + `\n`;
    return { text, low };
  } catch { return { text: `GROUPS ON AUTOPILOT\n  couldn't read it today\n`, low: [] as string[] }; }
}

async function houseBuzz(sb: any) {
  try {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const [{ data: cfg }, { data: log }] = await Promise.all([
      sb.from("porch_house_buzz").select("paused, likes_per_day, comments_per_day").eq("id", 1).maybeSingle(),
      sb.from("porch_house_buzz_log").select("kind, how, body, handle").gte("at", since),
    ]);
    const rows = (log || []) as any[];
    const likes = rows.filter((r) => r.kind === "like").length, comments = rows.filter((r) => r.kind === "comment");
    const byClaude = comments.filter((r) => r.how === "claude");
    const samples = byClaude.slice(0, 3).map((r) => `    ${r.handle}: "${r.body}"`);
    return `HOUSE LIKES AND COMMENTS (last 24 hours)\n` +
      (cfg && cfg.paused ? `  PAUSED\n` : "") +
      `  ${plural(likes, "like")}, ${plural(comments.length, "comment")} (${byClaude.length} written by Claude)\n` +
      (samples.length ? `  Some of Claude's:\n${samples.join("\n")}\n` : "");
  } catch { return `HOUSE LIKES AND COMMENTS\n  couldn't read it today\n`; }
}

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const check = u.searchParams.has("check"), test = u.searchParams.has("test");
  const { day, hour } = ny();
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  if (!check && !test) {
    if (hour !== SLOT) return say({ ok: true, skipped: "not the 5 AM hour (" + hour + ")" });
    const { data: done } = await sb.from("daily_left_log").select("day").eq("day", day).maybeSingle();
    if (done) return say({ ok: true, skipped: "today's email already went out" });
  }

  const [memes, reels, house, buzz, groups] = await Promise.all([rmMemes(day), ipReels(), houseSchedule(sb, day), houseBuzz(sb), groupsLeft(sb)]);

  const rmMemeLine = memes === null ? "couldn't count today" : memes.left === 0 ? "0 new ones left. It's repeating old ones. MAKE MORE."
    : `${memes.left} new ones left (one a day, then it starts repeating old ones)`;
  const ipReelLine = reels === null ? "couldn't count today" : reels.left === 0 ? "0 left. MAKE MORE."
    : `${reels.left} left (about ${plural(Math.ceil(reels.left / IP_PER_DAY), "day")} at ${IP_PER_DAY} a day)`;

  // anything under a week gets called out up top
  const low: string[] = [];
  if (memes && memes.left < 7) low.push("Recovery Misfits memes");
  if (reels && reels.left < 7 * IP_PER_DAY) low.push("Infinite Pulls reels");
  if (house) house.low.forEach((h) => low.push(h + " scheduled posts"));
  groups.low.forEach((g) => low.push(g));
  const houseText = house === null ? `HOUSE POSTING SCHEDULE\n  couldn't read it today\n` :
    `HOUSE POSTING SCHEDULE (the Porch)\n` +
    `  Today:\n` + (house.todays.length ? house.todays.map((x) => "  " + x).join("\n") : "    nothing scheduled today") + "\n" +
    `  Left:\n` + (house.left.length ? house.left.map((x) => "  " + x).join("\n") : "    none left. LOAD MORE.") + "\n" +
    (house.missed.length ? `  Missed (skipped, too late): ${house.missed.join(", ")}\n` : "");

  const text =
    (low.length ? `RUNNING LOW: ${low.join(", ")}\n\n` : "") +
    `RECOVERY MISFITS\n` +
    `  Memes: ${rmMemeLine}\n` +
    `  Reels: none loaded (waiting on the new reels)\n\n` +
    `INFINITE PULLS\n` +
    `  Memes: none set up\n` +
    `  Reels: ${ipReelLine}\n\n` +
    `OHIO PEER SUPPORTER\n` +
    `  Memes: none set up\n` +
    `  Reels: none set up\n\n` +
    houseText + "\n" + groups.text + "\n" + buzz;
  const subject = `What's left: ${memes ? memes.left : "?"} RM memes, ${reels ? reels.left : "?"} IP reels` + (low.length ? " (running low)" : "");

  if (check) return say({ ok: true, mode: "check", day, subject, text, to: Deno.env.get("REPORT_TO") ? "set" : "NOT SET" });

  const to = (Deno.env.get("REPORT_TO") || "").trim(), key = Deno.env.get("RESEND_API_KEY") || "";
  if (!to || !key) return say({ ok: false, error: !to ? "REPORT_TO isn't set" : "RESEND_API_KEY isn't set" }, 500);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, text }),
  });
  if (!r.ok) return say({ ok: false, error: "The email didn't send (" + r.status + ")" }, 502);
  if (!test) await sb.from("daily_left_log").upsert({ day });
  return say({ ok: true, sent: true, subject });
});
