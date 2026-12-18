/* PORCH DRAMA (18 Dec 2026). Mike: "the site is just boring", "we need ... drama honestly its what sells social
 * media". One staged thread at a time: a house account asks a hot question, other house accounts argue about it,
 * then the old-timers come in and settle it down.
 *
 * Mike's rules, 18 Dec 2026:
 *   - "no bashing each other programs, you can ask inflammatory questions though, and start drama within, but no
 *     like aa is better than na"
 *   - "the drama can unfold for 75% of the comments then the old guys come in and keep it simple, keep it kind,
 *     and offer comments of self reflection rather than arguing with each other"
 *   - the old-timers are the house accounts with persona.role "oldtimer" (professerpaul164, chucksmith, sandyrise,
 *     bigbookdanny, mark_j). They don't post; they only comment here.
 * Added by Claude, same spirit as House Buzz: nothing about relapse, death, crisis or abuse; nobody is told to stop
 * a medication or a treatment; the script never names or answers a real member; and if a real member writes
 * something hard in the thread, the rest of the script is dropped.
 *
 * How a thread moves:   draft -> approved -> live -> done   (or killed)
 *   ?check=1   Claude writes a new thread and saves it as a DRAFT. Nothing is posted. Shows the thread.
 *   (SQL)      update porch_drama set status = 'approved' where id = N;      -- Mike said yes to that one
 *   tick       every 10 minutes (cron 'porch-drama'): an approved thread goes up (the question is shared, the
 *              comments get their times); a live thread gets its next due comment, one per tick.
 *   porch_drama_cfg: notes = extra direction for the writer in plain words, changed with SQL, no deploy needed.
 *              paused = true stops everything. auto = true lets it write and start one a day by itself
 *              (late morning to evening, New York time) with no approval step.
 *
 * Secrets: ANTHROPIC_API_KEY (same key House Buzz uses)
 * Deploy:  npx supabase functions deploy porch-drama --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp --yes
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d, null, 2), { status, headers: { "Content-Type": "application/json" } });
const MODEL = "claude-sonnet-5-5";
const DRAMA_LINES = 9, WISE_LINES = 3;              /* 9 of 12 = 75% drama, then the old-timers */
const MIN = 60 * 1000;
/* a real member saying any of this in the thread ends the script */
const HARD = /\b(relaps\w*|slipp?ed|used again|drank again|picked up|funeral|passed away|died|suicid\w*|kill myself|end it all|self[- ]?harm|overdos\w*|hospital|icu|hopeless|can'?t do this|crisis|abuse\w*|assault\w*|struggling|want to (drink|use))\b/i;
/* one program or path put over or under another: the thread is thrown out */
const PROG = "(a\\.?a\\.?|n\\.?a\\.?|c\\.?a\\.?|celebrate recovery|smart recovery|smart|dharma|12[- ]?step\\w*|the program|the rooms|church|therapy|rehab|suboxone|methadone|vivitrol|mat|medication\\w*|meds|harm reduction)";
const BASH = new RegExp("\\b" + PROG + "\\b[^.!?]{0,60}\\b(better than|worse than|beats|is a cult|is a joke|isn'?t real|not real recovery|doesn'?t work|don'?t work|is for (losers|quitters|the weak)|not (really )?sober|not clean)\\b|\\b(better than|worse than|real recovery is|only real way)\\b[^.!?]{0,40}\\b" + PROG + "\\b", "i");

const pick = <T>(a: T[], n: number) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b.slice(0, n); };
const between = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
function nyHour() { return Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hour12: false }).format(new Date())) % 24; }

type House = { handle: string; user_id: string; persona: any; source: string };

async function cast() {
  const { data: ha } = await admin.from("house_accounts").select("handle, persona, source, branded");
  const { data: mem } = await admin.from("porch_members").select("user_id, handle, frozen_at, away_at").in("handle", (ha || []).map((h: any) => h.handle));
  const all: House[] = (mem || []).filter((m: any) => !m.frozen_at && !m.away_at).map((m: any) => {
    const h = (ha || []).find((x: any) => x.handle === m.handle) || {};
    return { handle: m.handle, user_id: String(m.user_id), persona: h.persona || {}, source: String(h.source || "") };
  });
  const wise = all.filter((h) => h.persona.role === "oldtimer");
  /* the people who argue: the regular characters. Not the influencers, not Tape Traders, not the brand pages. */
  const regular = all.filter((h) => h.persona.role !== "oldtimer" && !/influencer|tape traders|notbuddha|drepageone/i.test(h.source + " " + h.handle)
    && ((ha || []).find((x: any) => x.handle === h.handle) || {}).branded !== true);
  return { all, wise, regular };
}

async function write(arguers: House[], wise: House[], recent: string[], notes: string) {
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) return { error: "no ANTHROPIC_API_KEY" };
  const who = (h: House) => { const e = h.persona.editorial_persona || h.persona; return { handle: h.handle, personality: e.personality || e.voice, humor: e.humor, writing_style: e.writing_style, character: e.character }; };
  const prompt = `You write one staged comment thread for Recovery Misfits, a social site for people in recovery from addiction. It is entertainment: a hot take, an argument, then calm.

THE ARGUERS (fictional house characters; the first one asks the question):
${JSON.stringify(arguers.map(who))}

THE OLD-TIMERS (fictional house characters who close the thread):
${JSON.stringify(wise.map((h) => ({ handle: h.handle, ...h.persona })))}

Write:
1. "question": one inflammatory question or hot take from the first arguer, 8 to 30 words. It has to be something THAT person would really post, given their age, sex, personality and life in their notes (Mike, 18 Dec 2026: "really dumb like nobody would do this, maybe some attention whore type girl but not some dude... has to be appropriate"). A blue-collar guy does not start a fight about cake. Pick from what people in recovery actually argue about: a sponsor who oversteps or goes quiet, people who share for twenty minutes, 13th stepping as a behavior, dating in early recovery, old-timers talking down to newcomers, newcomers who know everything, people who only show up for their coin, phones out in meetings, gossip after the meeting, posting your recovery online, making amends to someone who doesn't want it, family who won't forgive, working too much, being told to "just pray about it". It should sting a little and make people pick a side. Not a joke topic, not a bit.
2. "lines": exactly ${DRAMA_LINES + WISE_LINES} comments, in order.
   - The first ${DRAMA_LINES} are the ARGUERS only (the asker may jump back in). They disagree with EACH OTHER, pick sides, get heated, sarcastic, a little petty, and at least one takes it personally. 3 to 24 words each. They sound like real people typing fast on a phone, not comedy writers: plain words, some lowercase, a missing comma, no polished one-liners, no running gag. Different voices. Jabs go at the take, not at anyone's recovery.
   - The last ${WISE_LINES} are OLD-TIMERS only, one comment each, each in their own voice from their notes. They do not argue and do not pick a side. Simple, kind, and about looking at themselves ("I had to look at my part"), 8 to 40 words. Use a catchphrase only as its "catchphrase_use" note says. If one cites the Big Book, it is a chapter name or a page number in a few words, only one you are certain of, never a quotation.

HARD RULES:
- Never put one program or path above or below another, and never knock any of them: AA, NA, any 12-step group, Celebrate Recovery, SMART, church, therapy, treatment, medication-assisted treatment, harm reduction, or no program at all. No "X is better than Y", no "that's not real recovery".
- Nobody tells anyone to stop a medication, a treatment or a program.
- Nothing about relapse, a slip, death, suicide, self-harm, abuse, crisis, or someone having a hard time. No politics. No real people, places or brands.
- Arguers never state their own clean time, sponsor's name or recovery history. Old-timers may speak from the life in their notes.
- No @names, hashtags, links or emojis-only lines. Salty language is fine; no slurs, and nobody is insulted for who they are.
- Not one of these recent questions again: ${JSON.stringify(recent)}
${notes ? "\nMIKE'S NOTES (these win over anything above except the HARD RULES):\n" + notes : ""}

Answer with JSON only:
{"question":"...","lines":[{"as":"handle","text":"..."}]}`;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 2500, messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return { error: "Claude said " + r.status + ": " + (await r.text()).slice(0, 200) };
    const j = await r.json();
    const t = String((j.content || []).map((c: any) => c.text || "").join("")).trim();
    const m = t.match(/\{[\s\S]*\}/); if (!m) return { error: "Claude's answer wasn't JSON" };
    return JSON.parse(m[0]);
  } catch (e) { return { error: String((e as Error).message || e) }; }
}

/* Claude writes a thread; it is checked against the rules; it is saved as a draft (or as approved when auto) */
async function make(status: "draft" | "approved") {
  const { wise, regular } = await cast();
  if (wise.length < WISE_LINES || regular.length < 5) return { error: "not enough house accounts (" + regular.length + " regular, " + wise.length + " old-timers)" };
  const day = new Date(Date.now() - 24 * 60 * MIN).toISOString();
  const { count } = await admin.from("porch_drama").select("id", { count: "exact", head: true }).gte("made_at", day);
  if ((count || 0) >= 4) return { error: "4 threads written in the last day already" };
  const { data: old } = await admin.from("porch_drama").select("question").order("id", { ascending: false }).limit(15);
  const { data: cf } = await admin.from("porch_drama_cfg").select("notes").eq("id", 1).maybeSingle();
  const arguers = pick(regular, 5), olds = pick(wise, WISE_LINES);
  let why = "";
  for (let go = 0; go < 2; go++) {
    const a: any = await write(arguers, olds, (old || []).map((x: any) => x.question), String((cf && cf.notes) || ""));
    if (!a || a.error) { why = (a && a.error) || "no answer"; continue; }
    const lines = Array.isArray(a.lines) ? a.lines.map((l: any) => ({ as: String(l.as || "").replace(/^@/, ""), text: String(l.text || "").trim() })) : [];
    const q = String(a.question || "").trim();
    const argH = new Set(arguers.map((h) => h.handle)), oldH = new Set(olds.map((h) => h.handle));
    const bad = !q || q.length > 240 ? "the question" : lines.length !== DRAMA_LINES + WISE_LINES ? "the number of comments"
      : lines.some((l: any, i: number) => !l.text || l.text.length > 320 || /[@#]|https?:/i.test(l.text) || !(i < DRAMA_LINES ? argH : oldH).has(l.as)) ? "who speaks when"
      : [q].concat(lines.map((l: any) => l.text)).some((t) => BASH.test(t)) ? "a line that ranks one program over another"
      : [q].concat(lines.map((l: any) => l.text)).some((t) => HARD.test(t)) ? "a hard subject" : "";
    if (bad) { why = "thrown out: " + bad; continue; }
    const { data: row, error } = await admin.from("porch_drama").insert({ starter: arguers[0].handle, question: q, lines, status }).select("id").single();
    if (error) return { error: error.message };
    return { id: row.id, status, starter: arguers[0].handle, question: q, lines };
  }
  return { error: why };
}

async function tick() {
  const { data: cfg } = await admin.from("porch_drama_cfg").select("*").eq("id", 1).maybeSingle();
  if (!cfg) return { error: "no porch_drama_cfg row" };
  if (cfg.paused) return { skipped: "paused" };
  const { all } = await cast();
  const uid = new Map(all.map((h) => [h.handle, h.user_id])), house = new Set(all.map((h) => h.user_id));
  const out: any = { started: [], said: [], ended: [] };
  const now = Date.now();

  /* 1. an approved thread goes up: the question is shared, every comment gets its time */
  const { data: ok } = await admin.from("porch_drama").select("*").eq("status", "approved").order("id").limit(1);
  const { data: liveNow } = await admin.from("porch_drama").select("id").eq("status", "live");
  if (ok && ok.length && !(liveNow || []).length) {
    const d: any = ok[0], who = uid.get(d.starter);
    if (!who) await admin.from("porch_drama").update({ status: "killed" }).eq("id", d.id);
    else {
      const { data: post, error } = await admin.from("porch_posts").insert({ user_id: who, need: "question", body: d.question, photo_paths: [] }).select("id").single();
      if (error || !post) out.error = error ? error.message : "no share";
      else {
        let t = now + between(8, 20) * MIN;
        const lines = d.lines.map((l: any, i: number) => { const x = { ...l, due_at: new Date(t).toISOString() }; t += (i < DRAMA_LINES - 1 ? between(5, 28) : between(18, 50)) * MIN; return x; });
        await admin.from("porch_drama").update({ status: "live", post_id: post.id, lines }).eq("id", d.id);
        out.started.push({ id: d.id, post: post.id });
      }
    }
  }

  /* 2. live threads: the next comment that is due, one per thread per tick */
  const { data: live } = await admin.from("porch_drama").select("*").eq("status", "live");
  for (const d of (live || []) as any[]) {
    const { data: post } = await admin.from("porch_posts").select("id, hidden_at, held_at").eq("id", d.post_id).maybeSingle();
    const { data: cms } = await admin.from("porch_comments").select("user_id, body").eq("post_id", d.post_id);
    const hard = (cms || []).some((c: any) => !house.has(String(c.user_id)) && HARD.test(String(c.body || "")));
    if (!post || post.hidden_at || post.held_at || hard) { await admin.from("porch_drama").update({ status: "killed" }).eq("id", d.id); out.ended.push({ id: d.id, why: hard ? "a member said something hard" : "the share is gone" }); continue; }
    const i = d.lines.findIndex((l: any) => !l.comment_id);
    if (i < 0) { await admin.from("porch_drama").update({ status: "done" }).eq("id", d.id); out.ended.push({ id: d.id, why: "finished" }); continue; }
    const l = d.lines[i]; if (new Date(l.due_at).getTime() > now) continue;
    const who = uid.get(l.as);
    if (who) {
      const { data: c, error } = await admin.from("porch_comments").insert({ post_id: d.post_id, user_id: who, body: l.text }).select("id").single();
      if (error || !c) { out.error = error ? error.message : "no comment"; continue; }
      d.lines[i] = { ...l, comment_id: c.id };
    } else d.lines[i] = { ...l, comment_id: "skipped" };
    await admin.from("porch_drama").update({ lines: d.lines, status: d.lines.every((x: any) => x.comment_id) ? "done" : "live" }).eq("id", d.id);
    out.said.push({ id: d.id, as: l.as });
  }

  /* 3. auto: one a day, written and started with no approval step */
  if (cfg.auto) {
    const h = nyHour();
    const { data: last } = await admin.from("porch_drama").select("made_at").in("status", ["approved", "live", "done"]).order("id", { ascending: false }).limit(1);
    const quiet = !last || !last.length || now - new Date(last[0].made_at).getTime() > 20 * 60 * MIN;
    if (quiet && h >= 11 && h <= 19 && Math.random() < 0.2) out.auto = await make("approved");
  }
  return out;
}

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  try { return json({ ok: true, ...(q.has("check") ? await make("draft") : await tick()) }); }
  catch (e) { return json({ ok: false, error: String((e as Error).message || e) }, 500); }
});
