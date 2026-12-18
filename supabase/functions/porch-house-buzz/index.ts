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
 * Secrets: ANTHROPIC_API_KEY (Mike's Claude API key; his Max plan's API credits cover it)
 * Deploy:  npx supabase functions deploy porch-house-buzz --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp --yes
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d, null, 2), { status, headers: { "Content-Type": "application/json" } });
const MODEL = "claude-haiku-5-5";
const HOURS = 16;                                   /* 8 AM through 11 PM: 16 runs a day */
const MIN_AGE = 30 * 60 * 1000, MAX_AGE = 48 * 3600 * 1000;
const MAX_LIKES_PER_POST = 3, MAX_COMMENTS_PER_POST = 1;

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
async function askClaude(posts: Post[], jobs: { post: Post; house: House }[]) {
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) return null;
  const list = posts.map((p) => ({ id: p.id, text: String(p.body || "").slice(0, 600), has_picture: !!(p.photo_paths || []).length,
    link: p.link_preview && p.link_preview.title ? String(p.link_preview.title).slice(0, 120) : undefined, spin: p.need === "moment" || undefined }));
  const writers = jobs.map((j) => {
    const e = (j.house.persona && j.house.persona.editorial_persona) || {};
    return { post_id: j.post.id, as: j.house.handle, personality: e.personality, humor: e.humor, writing_style: e.writing_style,
      vocabulary: e.common_vocabulary, example_lines: (j.house.persona && j.house.persona.comment_lines || []).slice(0, 12) };
  });
  const prompt = `You help run house accounts on Recovery Misfits, a social site for people in recovery from addiction.

POSTS (from the last 2 days):
${JSON.stringify(list)}

1. For EVERY post, decide:
   - "hard": true only if the words or link title show it touches relapse, a slip, using or drinking again, cravings someone is fighting right now, death, loss, grief, illness, crisis, abuse, legal trouble, a breakup, or someone having a rough time. When the words hint at any of that and you are unsure, true. A picture, reel, video or link with no words, or with words that are plainly upbeat, funny or everyday, is NOT hard.
   - "funny": true if it is clearly a joke or meme meant to be laughed at.
2. For each item in WRITE, if its post is not hard, write ONE comment as that character on that post:
   - 1 to 8 words. An emoji is fine. Casual, warm, in the character's voice. Like a real person scrolling by.
   - React to what the post actually says. No hashtags, no questions, no advice, no quotes, no @names.
   - Never claim the character's own sobriety, clean time, meetings, sponsor or recovery story.
   - Nothing preachy or salesy, no "journey", no "warrior".
   If the post is hard, give "comment": null.

WRITE:
${JSON.stringify(writers)}

Answer with JSON only, no other words:
{"posts":[{"id":"...","hard":false,"funny":false}],"comments":[{"post_id":"...","as":"...","comment":"..."}]}`;
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 1500, messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return { error: "Claude said " + r.status + ": " + (await r.text()).slice(0, 200) };
    const j = await r.json();
    const t = String((j.content || []).map((c: any) => c.text || "").join("")).trim();
    const m = t.match(/\{[\s\S]*\}/); if (!m) return { error: "Claude's answer wasn't JSON" };
    return JSON.parse(m[0]);
  } catch (e) { return { error: String((e as Error).message || e) }; }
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
  const houses: House[] = (mem || []).filter((m: any) => !m.frozen_at && !m.away_at
      && (((ha || []).find((h: any) => h.handle === m.handle) || {}).persona || {}).role !== "oldtimer")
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
    admin.from("porch_reactions").select("post_id, user_id").in("post_id", ids).eq("kind", "proud"),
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

  /* the posts with the least house attention go first, so it spreads around */
  posts = shuffle(posts).sort((a, b) => ((liked.get(a.id)?.size || 0) + (said.get(a.id)?.size || 0)) - ((liked.get(b.id)?.size || 0) + (said.get(b.id)?.size || 0)));
  const whoCan = (p: Post, done: Map<string, Set<string>>) => shuffle(houses.filter((h) => h.user_id !== p.user_id && !done.get(p.id)?.has(h.user_id)
    && !liked.get(p.id)?.has(h.user_id) && !said.get(p.id)?.has(h.user_id)));

  const likeJobs: { post: Post; house: House }[] = [], commentJobs: { post: Post; house: House; claude: boolean }[] = [];
  const planned = new Map<string, Set<string>>();
  const plan = (p: Post, h: House) => (planned.get(p.id) || planned.set(p.id, new Set()).get(p.id)!).add(h.user_id);
  for (const p of posts) {
    if (commentJobs.length >= nComments) break;
    if ((said.get(p.id)?.size || 0) >= MAX_COMMENTS_PER_POST) continue;
    const h = whoCan(p, planned)[0]; if (!h) continue;
    /* "Both": a picture-only post gets a canned one; otherwise Claude writes about 4 in 10 */
    const words = String(p.body || "").trim().length >= 12;
    commentJobs.push({ post: p, house: h, claude: words && Math.random() < 0.4 }); plan(p, h);
  }
  for (const p of posts) {
    if (likeJobs.length >= nLikes) break;
    if ((liked.get(p.id)?.size || 0) >= MAX_LIKES_PER_POST) continue;
    const h = whoCan(p, planned)[0]; if (!h) continue;
    likeJobs.push({ post: p, house: h }); plan(p, h);
  }

  /* Claude reads every post about to be touched */
  const touched = [...new Map([...likeJobs, ...commentJobs].map((j) => [j.post.id, j.post])).values()];
  const ai: any = await askClaude(touched, commentJobs.filter((j) => j.claude));
  const aiOk = ai && !ai.error && Array.isArray(ai.posts);
  const verdict = new Map<string, any>(); if (aiOk) ai.posts.forEach((x: any) => verdict.set(x.id, x));
  const written = new Map<string, string>();
  if (aiOk && Array.isArray(ai.comments)) ai.comments.forEach((c: any) => { if (c && c.comment) written.set(c.post_id + "|" + c.as, String(c.comment).trim()); });
  /* hard (or Claude unsure about it) means hands off. No Claude at all means likes only. */
  const okPost = (p: Post) => aiOk ? (verdict.has(p.id) && verdict.get(p.id).hard === false) : true;

  const out: any = { hour, likes: [], comments: [], claude: aiOk ? "ok" : (ai && ai.error) || "no key" };
  for (const j of likeJobs) {
    if (!okPost(j.post)) { out.likes.push({ skipped: "hard", post: j.post.id }); continue; }
    if (check) { out.likes.push({ as: j.house.handle, post: j.post.id }); continue; }
    const { error } = await admin.from("porch_reactions").insert({ post_id: j.post.id, user_id: j.house.user_id, kind: "proud" });
    if (error) { out.likes.push({ error: error.message, post: j.post.id }); continue; }
    await admin.from("porch_house_buzz_log").insert({ handle: j.house.handle, post_id: j.post.id, kind: "like" });
    out.likes.push({ as: j.house.handle, post: j.post.id });
  }
  for (const j of commentJobs) {
    if (!aiOk || !okPost(j.post)) { out.comments.push({ skipped: aiOk ? "hard" : "no Claude, likes only", post: j.post.id }); continue; }
    const v = verdict.get(j.post.id) || {};
    let body = j.claude ? written.get(j.post.id + "|" + j.house.handle) || "" : "";
    let how = "claude";
    if (!body || body.length > 80 || /[@#]|https?:/i.test(body)) { body = v.funny ? pick(FUNNY.concat(["🔥", "Facts"])) : pick(CANNED); how = "canned"; }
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
