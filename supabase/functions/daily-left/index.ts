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

  const [memes, reels] = await Promise.all([rmMemes(day), ipReels()]);

  const rmMemeLine = memes === null ? "couldn't count today" : memes.left === 0 ? "0 new ones left. It's repeating old ones. MAKE MORE."
    : `${memes.left} new ones left (one a day, then it starts repeating old ones)`;
  const ipReelLine = reels === null ? "couldn't count today" : reels.left === 0 ? "0 left. MAKE MORE."
    : `${reels.left} left (about ${plural(Math.ceil(reels.left / IP_PER_DAY), "day")} at ${IP_PER_DAY} a day)`;

  // anything under a week gets called out up top
  const low: string[] = [];
  if (memes && memes.left < 7) low.push("Recovery Misfits memes");
  if (reels && reels.left < 7 * IP_PER_DAY) low.push("Infinite Pulls reels");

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
    `  Reels: none set up\n`;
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
