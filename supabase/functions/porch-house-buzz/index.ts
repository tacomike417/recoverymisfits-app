/* HOUSE BUZZ (14 Dec 2026, Mike: house accounts "liking stuff, commenting on stuff, brief comments, little emoji
 * comments... to kind of encourage other people to start using this thing so it doesn't look like a dead social
 * media thing". Then: "Is there a way to set up like Claude API thing to just kind of automate this").
 *
 * Mike's picks, 14 Dec 2026:
 *   - who:     everybody: house posts and real members' posts, Public and Members-only
 *   - how much: about 25 likes and 8 comments a day, all house accounts together (porch_house_buzz)
 *   - when:    spread out over hours. A post has to be 30 minutes old, and gets at most 3 house likes and
 *              1 house comment, trickled out across the 2 days after it goes up
 *   - comments: both kinds. Mostly canned emoji and short lines; now and then a line Claude writes in that
 *              character's voice (from house_accounts.persona, plus any comment_lines ChatGPT put in a ZIP)
 *   - off limits: hard posts (relapse, loss, grief, crisis). A word list catches the obvious ones, and Claude
 *              reads every post before any house account touches it. If Claude can't be reached, only
 *              likes go out, and only on posts the word list passes
 *   - never:   messages, follows, replies to replies, a house account on its own post, group posts,
 *              hidden or held posts, the same house account twice on one post
 *   - pause:   porch_house_buzz.paused = true stops all of it
 * The house accounts are the characters in house_accounts (not the brand pages like Skivvies or Burn Pad).
 * Runs once an hour at :41 (cron 'porch-house-buzz'), only 8 AM to 11 PM New York time.
 *
 *   ?check=1   does nothing, shows what it would do
 *
 * v2 (19 Dec 2026, Mike: "there's supposed to be a lot of people commenting... the AA guys are commenting, the old
 *   timers are commenting, everybody should be commenting"). Only 3 of the first 11 Porch posts had a comment:
 *   the old 8-a-day, 1-per-post limits from 14 Dec were starving it. Now:
 *   - up to 4 house comments a post, 2 at most per run, newest posts first (a fresh post gets talked about
 *     in its first couple of hours); day total comes from porch_house_buzz.comments_per_day (set to 160)
 *   - every comment is written by Claude in the character's voice and sees what's already been said, so a
 *     second or third comment can play off the first; canned lines only if Claude can't be reached
 *   - the old-timers (persona.role "oldtimer") comment again, now and then, short and wise; still no likes
 *
 * Secrets: ANTHROPIC_API_KEY (Mike's Claude API key; his Max plan's API credits cover it)
 * Deploy:  npx supabase functions deploy porch-house-buzz --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp --yes
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d, null, 2), { status, headers: { "Content-Type": "application/json" } });
const MODEL = "claude-haiku-5-5";
const HOURS = 16;                                   /* 8 AM through 11 PM: 16 runs a day */
const MIN_AGE = 15 * 60 * 1000, MAX_AGE = 48 * 3600 * 1000;
const MAX_LIKES_PER_POST = 4, MAX_COMMENTS_PER_POST = 4, PER_RUN_PER_POST = 2;

const CANNED = ["🙌", "💪", "❤️", "🔥", "👏", "🙏", "This.", "Proud of you", "Keep going", "Needed this today",
  "Love this", "One day at a time", "Facts", "So real"];
const FUNNY = ["Ha! 😂", "😂", "🤣"];
/* the obvious hard ones. Claude reads every post too; this is the net under it. */
const HARD = /\b(relaps\w*|slipp?ed|slip up|used again|drank again|picked up|funeral|passed away|died|death|dead|rip\b|r\.i\.p|lost my|grief|griev\w*|suicid\w*|kill myself|end it|self[- ]?harm|cutting|overdos\w*|\bod\b|hospital|er\b|icu|rehab again|detox again|rock bottom|rough day|hard day|bad day|struggling|can'?t do this|hopeless|crisis|abuse\w*|assault\w*|arrest\w*|jail|court|custody|divorce|cancer|diagnos\w*)\b/i;

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* a whole number around x: 1.56 is 1 most of the time and 2 now and then, so the day adds up to the target */
const around = (x: number) => Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0);
function nyHour() { return Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hour12: false }).format(new Date())) % 24; }

type Post = { id: string; user_id: string; body: string | null; photo_paths: string[] | null; need: string; created_at: string; link_preview: any };
type House = { handle: string; user_id: string; persona: any };

/* Claude reads the posts: which are hard (skip), which are funny, and writes the few comments asked for */
async function askClaude(posts: Post[], jobs: { post: Post; house: House }[], already: Map<string, string[]>) {
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) return null;
  const list = posts.map((p) => ({ id: p.id, text: String(p.body || "").slice(0, 600), has_picture: !!(p.photo_paths || []).length,
    link: p.link_preview && p.link_preview.title ? String(p.link_preview.title).slice(0, 120) : undefined, spin: p.need === "moment" || undefined,
    already_said: (already.get(p.id) || []).slice(-4) }));
  const writers = jobs.map((j) => {
    const e = (j.house.persona && j.house.persona.editorial_persona) || {};
    return { post_id: j.post.id, as: j.house.handle, old_timer: j.house.persona && j.house.persona.role === "oldtimer" || undefined, bio: j.house.persona && j.house.persona.bio || undefined, personality: e.personality, humor: e.humor, writing_style: e.writing_style,
      vocabulary: e.common_vocabulary, example_lines: (j.house.persona && j.house.persona.comment_lines || []).slice(0, 12) };
  });
  const prompt = `You help run house accounts on Recovery Misfits, a social site for people in recovery from addiction.

POSTS (from the last 2 days):
${JSON.stringify(list)}

1. For EVERY post, decide:
   - "hard": true only if the words or link title show it touches relapse, a slip, using or drinking again, cravings someone is fighting right now, death, loss, grief, illness, crisis, abuse, legal trouble, a breakup, or someone having a rough time. When the words hint at any of that and you are unsure, true. A picture, reel, video or link with no words, or with words that are plainly upbeat, funny or everyday, is NOT hard.
   - "funny": true if it is clearly a joke or meme meant to be laughed at.
2. For each item in WRITE, if its post is not hard, write ONE comment as that character on that post:
   - 2 to 18 words. Typed fast on a phone: lowercase is fine, a typo now and then, an emoji only if it fits the character.
   - React to what the post actually says or shows. If "already_said" has comments, you can play off them (agree, tease, add on) the way friends do in a comment section. Never repeat what was already said.
   - Every character sounds different: use their personality, humor and example lines. Mix it up: some funny, some warm, some blunt.
   - A character marked old_timer is a longtime sober person: one short line of plain, kind wisdom from experience, never preachy.
   - No hashtags, no @names, no links, no advice lectures. A short question to the poster is fine now and then.
   - Nothing preachy or salesy, no "journey", no "warrior", no program bashing.
   - Never mention alcohol, drinking or boozy things, not even as a joke (no eggnog, wine, champagne, beer, hangovers). Everyone here is sober.
   If the post is hard, give "comment": null.

WRITE:
${JSON.stringify(writers)}

Answer in this shape:
{"posts":[{"id":"...","hard":false,"funny":false}],"comments":[{"post_id":"...","as":"...","comment":"..."}]}`;
  /* v2.2 (19 Dec 2026, Porch Manager): about half the hourly runs wrote zero comments because Claude's JSON came back
     broken (a stray quote or a missing comma). Now: tidy the usual slips, and if it still won't parse, ask once more. */
  /* v2.3 (20 Dec 2026, Porch Manager): v2.2's tidy-up wasn't enough: 3 of 6 runs this morning still wrote zero
     comments ("Expected ',' or ']' after array element": a quote inside a comment). Claude now answers through a
     tool, whose input always comes back as real JSON, so a quote in a comment can't break it. */
  const ANSWER_TOOL = { name: "answer", description: "Your verdicts on the posts and the comments you wrote.",
    input_schema: { type: "object", properties: {
      posts: { type: "array", items: { type: "object", properties: { id: { type: "string" }, hard: { type: "boolean" }, funny: { type: "boolean" } }, required: ["id", "hard", "funny"] } },
      comments: { type: "array", items: { type: "object", properties: { post_id: { type: "string" }, as: { type: "string" }, comment: { type: ["string", "null"] } }, required: ["post_id", "as", "comment"] } } },
      required: ["posts", "comments"] } };
  let last = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: MODEL, max_tokens: 3000, tools: [ANSWER_TOOL], tool_choice: { type: "tool", name: "answer" },
          messages: [{ role: "user", content: prompt + "\n\nGive your answer by calling the answer tool." }] }),
      });
      if (!r.ok) { last = "Claude said " + r.status + ": " + (await r.text()).slice(0, 200); continue; }
      const j = await r.json();
      const tu = (j.content || []).find((c: any) => c.type === "tool_use" && c.input && Array.isArray(c.input.posts));
      if (tu) return tu.input;
      const t = String((j.content || []).map((c: any) => c.text || "").join("")).trim();
      const m = t.match(/\{[\s\S]*\}/); if (!m) { last = "Claude's answer wasn't JSON"; continue; }
      try { return JSON.parse(m[0]); } catch (pe) {
        const fixed = m[0].replace(/\}\s*\{/g, "},{").replace(/,\s*([\]\}])/g, "$1");
        try { return JSON.parse(fixed); } catch (pe2) { last = String((pe as Error).message || pe); }
      }
    } catch (e) { last = String((e as Error).message || e); }
  }
  return { error: last || "Claude didn't answer" };
}

async function run(check: boolean) {
  const hour = nyHour();
  if (!check && (hour < 8 || hour > 23)) return { skipped: "outside 8 AM to 11 PM (" + hour + ")" };
  const { data: cfg } = await admin.from("porch_house_buzz").select("*").eq("id", 1).maybeSingle();
  if (!cfg) return { error: "no porch_house_buzz row" };
  if (cfg.paused && !check) return { skipped: "paused" };

  /* the house characters, and their user ids on the Porch */
  const { data: ha } = await admin.from("house_accounts").select("handle, persona");
  const handles = (ha || []).map((h: any) => h.handle);
  const { data: mem } = await admin.from("porch_members").select("user_id, handle, frozen_at, away_at").in("handle", handles.length ? handles : ["-"]);
  /* v3.72 (18 Dec 2026): the old-timers (persona.role "oldtimer") never do drive-by emoji comments or likes.
     They only speak in the drama threads (porch-drama). */
  const houses: House[] = (mem || []).filter((m: any) => !m.frozen_at && !m.away_at)
    .map((m: any) => ({ handle: m.handle, user_id: String(m.user_id), persona: ((ha || []).find((h: any) => h.handle === m.handle) || {}).persona || {} }));
  if (!houses.length) return { error: "no house accounts on the Porch" };
  const houseIds = new Set(houses.map((h) => h.user_id));

  /* the posts they can touch: 30 minutes to 2 days old, out in the open, not in a group */
  const now = Date.now();
  const { data: raw } = await admin.from("porch_posts").select("id, user_id, body, photo_paths, need, created_at, link_preview, group_id, hidden_at, held_at")
    .gte("created_at", new Date(now - MAX_AGE).toISOString()).lte("created_at", new Date(now - MIN_AGE).toISOString())
    .is("hidden_at", null).is("held_at", null).is("group_id", null).order("created_at", { ascending: false }).limit(200);
  let posts = ((raw || []) as any[]).filter((p) => !HARD.test(String(p.body || "")) && !HARD.test(String((p.link_preview && p.link_preview.title) || "")));
  if (!posts.length) return { done: 0, why: "no posts to touch right now" };
  const ids = posts.map((p) => p.id);

  /* what the house has already done on them */
  const [{ data: rx }, { data: cm }] = await Promise.all([
    admin.from("porch_reactions").select("post_id, user_id").in("post_id", ids),
    admin.from("porch_comments").select("post_id, user_id").in("post_id", ids),
  ]);
  const liked = new Map<string, Set<string>>(), said = new Map<string, Set<string>>();
  (rx || []).forEach((r: any) => { if (houseIds.has(String(r.user_id))) (liked.get(r.post_id) || liked.set(r.post_id, new Set()).get(r.post_id)!).add(String(r.user_id)); });
  (cm || []).forEach((r: any) => { if (houseIds.has(String(r.user_id))) (said.get(r.post_id) || said.set(r.post_id, new Set()).get(r.post_id)!).add(String(r.user_id)); });

  /* how many this hour, and never past the day's total (so an extra knock can't add more) */
  const { data: today } = await admin.from("porch_house_buzz_log").select("kind").gte("at", new Date(now - 24 * 3600 * 1000).toISOString());
  const doneL = (today || []).filter((x: any) => x.kind === "like").length, doneC = (today || []).filter((x: any) => x.kind === "comment").length;
  const nLikes = Math.min(around(cfg.likes_per_day / HOURS), Math.max(0, cfg.likes_per_day - doneL));
  const nComments = Math.min(around(cfg.comments_per_day / HOURS), Math.max(0, cfg.comments_per_day - doneC));
  if (!nLikes && !nComments) return { done: 0, why: "a quiet hour" };

  /* v2: fresh posts first (under 6 hours), then the ones with the fewest house comments */
  const fresh = (p: Post) => now - new Date(p.created_at).getTime() < 6 * 3600 * 1000 ? 0 : 1;
  posts = shuffle(posts).sort((a, b) => fresh(a) - fresh(b) || (said.get(a.id)?.size || 0) - (said.get(b.id)?.size || 0));
  const isOld = (h: House) => h.persona && h.persona.role === "oldtimer";
  const whoCan = (p: Post, done: Map<string, Set<string>>) => shuffle(houses.filter((h) => h.user_id !== p.user_id && !done.get(p.id)?.has(h.user_id)
    && !liked.get(p.id)?.has(h.user_id) && !said.get(p.id)?.has(h.user_id)));

  const likeJobs: { post: Post; house: House }[] = [], commentJobs: { post: Post; house: House; claude: boolean }[] = [];
  const planned = new Map<string, Set<string>>();
  const plan = (p: Post, h: House) => (planned.get(p.id) || planned.set(p.id, new Set()).get(p.id)!).add(h.user_id);
  for (const p of posts) {
    if (commentJobs.length >= nComments) break;
    let room = Math.min(PER_RUN_PER_POST, MAX_COMMENTS_PER_POST - (said.get(p.id)?.size || 0));
    while (room-- > 0 && commentJobs.length < nComments) {
      /* old-timers take about 1 comment in 6 */
      const can = whoCan(p, planned), old = can.filter(isOld), rest = can.filter((h) => !isOld(h));
      const h = (old.length && Math.random() < 0.17) ? old[0] : rest[0] || old[0]; if (!h) break;
      commentJobs.push({ post: p, house: h, claude: true }); plan(p, h);
    }
  }
  for (const p of posts) {
    if (likeJobs.length >= nLikes) break;
    if ((liked.get(p.id)?.size || 0) >= MAX_LIKES_PER_POST) continue;
    const h = whoCan(p, planned).filter((x) => !isOld(x))[0]; if (!h) continue;
    likeJobs.push({ post: p, house: h }); plan(p, h);
  }

  /* Claude reads every post about to be touched */
  const touched = [...new Map([...likeJobs, ...commentJobs].map((j) => [j.post.id, j.post])).values()];
  const { data: saidRows } = await admin.from("porch_comments").select("post_id, body, created_at").in("post_id", touched.map((p) => p.id)).order("created_at");
  const already = new Map<string, string[]>(); (saidRows || []).forEach((r: any) => (already.get(r.post_id) || already.set(r.post_id, []).get(r.post_id)!).push(String(r.body || "").slice(0, 160)));
  const ai: any = await askClaude(touched, commentJobs.filter((j) => j.claude), already);
  const aiOk = ai && !ai.error && Array.isArray(ai.posts);
  const verdict = new Map<string, any>(); if (aiOk) ai.posts.forEach((x: any) => verdict.set(x.id, x));
  const written = new Map<string, string>();
  if (aiOk && Array.isArray(ai.comments)) ai.comments.forEach((c: any) => { if (c && c.comment) written.set(c.post_id + "|" + c.as, String(c.comment).trim()); });
  /* hard (or Claude unsure about it) means hands off. No Claude at all means likes only. */
  const okPost = (p: Post) => aiOk ? (verdict.has(p.id) && verdict.get(p.id).hard === false) : true;

  const out: any = { hour, likes: [], comments: [], claude: aiOk ? "ok" : (ai && ai.error) || "no key" };
  for (const j of likeJobs) {
    if (!okPost(j.post)) { out.likes.push({ skipped: "hard", post: j.post.id }); continue; }
    /* v2.1 (19 Dec 2026, Mike: "I want the house to use new reactions too. Hell yeah"): mostly hearts, Funny on
       the funny ones, Hug now and then (Been there was dropped 19 Dec) */
    const fv = verdict.get(j.post.id) || {}, roll = Math.random();
    const kind = fv.funny ? (roll < 0.6 ? "laugh" : "proud") : roll < 0.7 ? "proud" : "hug";
    if (check) { out.likes.push({ as: j.house.handle, post: j.post.id, kind }); continue; }
    const { error } = await admin.from("porch_reactions").insert({ post_id: j.post.id, user_id: j.house.user_id, kind });
    if (error) { out.likes.push({ error: error.message, post: j.post.id }); continue; }
    await admin.from("porch_house_buzz_log").insert({ handle: j.house.handle, post_id: j.post.id, kind: "like" });
    out.likes.push({ as: j.house.handle, post: j.post.id, kind });
  }
  for (const j of commentJobs) {
    if (!aiOk || !okPost(j.post)) { out.comments.push({ skipped: aiOk ? "hard" : "no Claude, likes only", post: j.post.id }); continue; }
    const v = verdict.get(j.post.id) || {};
    let body = j.claude ? written.get(j.post.id + "|" + j.house.handle) || "" : "";
    let how = "claude";
    if (!body || body.length > 140 || /[@#]|https?:/i.test(body)) { body = v.funny ? pick(FUNNY.concat(["🔥", "Facts"])) : pick(CANNED); how = "canned"; }
    if (check) { out.comments.push({ as: j.house.handle, post: j.post.id, body, how }); continue; }
    const { error } = await admin.from("porch_comments").insert({ post_id: j.post.id, user_id: j.house.user_id, body });
    if (error) { out.comments.push({ error: error.message, post: j.post.id }); continue; }
    await admin.from("porch_house_buzz_log").insert({ handle: j.house.handle, post_id: j.post.id, kind: "comment", body, how });
    out.comments.push({ as: j.house.handle, post: j.post.id, body, how });
  }
  return out;
}

Deno.serve(async (req) => {
  const check = new URL(req.url).searchParams.has("check");
  try { return json({ ok: true, check, ...(await run(check)) }); }
  catch (e) { return json({ ok: false, error: String((e as Error).message || e) }, 500); }
});
