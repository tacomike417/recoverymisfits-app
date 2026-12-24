/* FELLOWSHIP REPLIES (24 Dec 2026, Mike: Season 1 "Fellowship of the Spirit", game plan step 2).
 * When a REAL member comments on a crew post (or replies to a crew comment), the right character answers once,
 * in their own voice from fellowship/season-1-personalities.txt (ChatGPT, 24 Dec 2026).
 *   - Only runs while fos_switch.live = true. ?check=1 is a dry run: shows what it would say, posts nothing.
 *   - Crisis, relapse, self-harm, abuse, medical trouble: NO reply, no joke. Mike gets an email instead.
 *   - One reply per member comment, never a DM, never on anyone else's posts. Waits 3+ minutes so it feels human.
 * Secrets: ANTHROPIC_API_KEY (already set), RESEND_API_KEY + REPORT_TO (already set for daily-left)
 * Deploy:  npx supabase functions deploy fos-reply --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp --yes
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d, null, 2), { status, headers: { "Content-Type": "application/json" } });
const MODEL = "claude-sonnet-5-5";
const FROM = "Recovery Misfits <hello@recoverymisfits.org>";
const CREW = ["wildbill", "doc", "ebster", "silky", "iggy", "aa3", "wwjcd", "godsquad", "lois"];
const HARD = /\b(relaps\w*|slipp?ed|used again|drank again|picked up|funeral|passed away|died|suicid\w*|kill myself|end it all|self[- ]?harm|cutting|overdos\w*|od'?d|hospital|icu|hopeless|can'?t do this anymore|crisis|abuse\w*|assault\w*|want to (drink|use)|craving|detox|withdrawal|9-?8-?8|911)\b/i;
/* each character's voice lives in house_accounts.persona.voice (from fellowship/season-1-personalities.txt), so it can change without a deploy */
let VOICES: Record<string, any> = {};
async function loadVoices() {
  if (Object.keys(VOICES).length) return;
  const { data } = await admin.from("house_accounts").select("handle, persona").in("handle", CREW);
  (data || []).forEach((h: any) => { if (h.persona?.voice) VOICES[h.handle] = h.persona.voice; });
}

async function claude(prompt: string) {
  const key = Deno.env.get("ANTHROPIC_API_KEY"); if (!key) throw new Error("no ANTHROPIC_API_KEY");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 400, messages: [{ role: "user", content: prompt }] }),
  });
  if (!r.ok) throw new Error("Claude said " + r.status + ": " + (await r.text()).slice(0, 200));
  const j = await r.json();
  const t = String((j.content || []).map((c: any) => c.text || "").join("")).trim();
  const m = t.match(/\{[\s\S]*\}/); if (!m) throw new Error("not JSON: " + t.slice(0, 120));
  return JSON.parse(m[0]);
}

function prompt(who: string, ctx: string, isComment: boolean, memberName: string, body: string) {
  const v = VOICES[who];
  return `You are ${v.name} (@${who}), a fictional cartoon character on Recovery Misfits, a social site for people in recovery. Season 1 "Fellowship of the Spirit" is open satire: long-gone AA pioneers living their afterlife on the Porch like it's their Facebook. You are a Misfits character inspired by a real person, NOT that person. Never claim to be them, never quote them, never speak for AA.

YOUR PERSONALITY: ${v.personality}
HOW YOU WRITE: ${v.writing}
YOUR CATCHPHRASES (use rarely): ${v.catchphrases}
HOW YOU REPLY TO REAL MEMBERS: ${v.reply}
YOU NEVER: ${v.never}

${isComment ? "Your comment they answered" : "Your post"}: ${JSON.stringify(ctx.slice(0, 600))}
A real member, @${memberName}, wrote: ${JSON.stringify(body)}

First decide: does their comment show crisis, relapse, wanting to drink or use, self-harm, suicide, abuse, a medical emergency, grief, or real pain? If yes, answer {"flag": true, "why": "<few words>"} and nothing else. Comedy stops when someone is hurting; a human will reach out.
Otherwise answer {"flag": false, "reply": "<your reply>"}: warm, funny, in your voice, 1 or 2 short sentences, under 220 characters. Talk TO them. Real member is a participant, never a punchline. No advice like a sponsor, therapist or doctor. No made-up quotes from real people. No links. Answer with the JSON only.`;
}
async function answer(who: string, ctx: string, isComment: boolean, memberName: string, body: string) {
  return await claude(prompt(who, ctx, isComment, memberName, body));
}

async function tellMike(subject: string, text: string) {
  const to = (Deno.env.get("REPORT_TO") || "").trim(), key = Deno.env.get("RESEND_API_KEY") || "";
  if (!to || !key) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], subject, text }),
  });
  return r.ok;
}

Deno.serve(async (req) => {
  const url = new URL(req.url), check = url.searchParams.get("check") === "1";
  await loadVoices();
  /* ?test=1&who=doc&post=...&text=... : try one made-up comment, nothing is read or written */
  if (url.searchParams.get("test") === "1") {
    const who = url.searchParams.get("who") || "doc", text = url.searchParams.get("text") || "";
    if (!VOICES[who]) return json({ error: "who?" }, 400);
    if (HARD.test(text)) return json({ who, flagged: "words" });
    try { return json({ who, ...(await answer(who, url.searchParams.get("post") || "", false, "testmember", text)) }); } catch (e) { return json({ error: String(e) }, 500); }
  }
  const { data: sw } = await admin.from("fos_switch").select("live").eq("id", 1).maybeSingle();
  if (!check && !sw?.live) return json({ ok: true, off: true });

  const { data: crewM } = await admin.from("porch_members").select("user_id, handle").in("handle", CREW);
  const crewOf: Record<string, string> = {}; (crewM || []).forEach((m: any) => crewOf[m.user_id] = m.handle);
  const crewIds = Object.keys(crewOf);
  const { data: ha } = await admin.from("house_accounts").select("handle");
  const { data: hm } = await admin.from("porch_members").select("user_id").in("handle", (ha || []).map((h: any) => h.handle));
  const house = new Set<string>([...(hm || []).map((m: any) => String(m.user_id)), ...crewIds]);

  const since = new Date(Date.now() - 48 * 3600e3).toISOString(), settle = new Date(Date.now() - 3 * 60e3).toISOString();
  const { data: posts } = await admin.from("porch_posts").select("id, user_id, body").in("user_id", crewIds).is("hidden_at", null)
    .gte("created_at", new Date(Date.now() - 30 * 86400e3).toISOString());
  const postOf: Record<string, any> = {}; (posts || []).forEach((p: any) => postOf[p.id] = p);
  const { data: crewC } = await admin.from("porch_comments").select("id, user_id, body, post_id").in("user_id", crewIds).gte("created_at", new Date(Date.now() - 30 * 86400e3).toISOString());
  const crewCom: Record<string, any> = {}; (crewC || []).forEach((c: any) => crewCom[c.id] = c);

  const cand: any[] = [];
  const postIds = Object.keys(postOf);
  if (postIds.length) {
    const { data } = await admin.from("porch_comments").select("id, post_id, user_id, body, parent_id, created_at").in("post_id", postIds)
      .is("hidden_at", null).is("held_at", null).gte("created_at", since).lte("created_at", settle).limit(200);
    (data || []).forEach((c: any) => cand.push(c));
  }
  const crewComIds = Object.keys(crewCom);
  if (crewComIds.length) {
    const { data } = await admin.from("porch_comments").select("id, post_id, user_id, body, parent_id, created_at").in("parent_id", crewComIds)
      .is("hidden_at", null).is("held_at", null).gte("created_at", since).lte("created_at", settle).limit(200);
    (data || []).forEach((c: any) => { if (!cand.find((x) => x.id === c.id)) cand.push(c); });
  }
  const real = cand.filter((c) => !house.has(String(c.user_id)));
  if (!real.length) return json({ ok: true, replied: 0, flagged: 0 });
  const { data: done } = await admin.from("fos_replied").select("comment_id").in("comment_id", real.map((c) => c.id));
  const seen = new Set((done || []).map((d: any) => d.comment_id));
  const todo = real.filter((c) => !seen.has(c.id)).slice(0, 8);

  const out: any[] = [];
  for (const c of todo) {
    const parentCrew = c.parent_id && crewCom[c.parent_id] ? crewOf[crewCom[c.parent_id].user_id] : null;
    const post = postOf[c.post_id] || (await admin.from("porch_posts").select("id, user_id, body").eq("id", c.post_id).maybeSingle()).data;
    const who = parentCrew || (post && crewOf[post.user_id]);
    if (!who) continue;
    const { data: mem } = await admin.from("porch_members").select("handle").eq("user_id", c.user_id).maybeSingle();
    const memberName = mem?.handle || "friend";
    const body = String(c.body || "").replace(/\[pic:[^\]]*\]/g, "[a picture]").slice(0, 800);
    let flag = HARD.test(body), reply = "", why = flag ? "words" : "";
    if (!flag) {
      const res = await answer(who, parentCrew ? String(crewCom[c.parent_id].body || "") : String(post?.body || ""), !!parentCrew, memberName, body);
      flag = !!res.flag; reply = String(res.reply || "").trim().slice(0, 400); why = res.why || "";
    }
    if (flag) {
      if (!check) {
        await admin.from("fos_replied").insert({ comment_id: c.id, handle: who, status: "flagged", note: why });
        await tellMike("Recovery Misfits: a member's comment needs a human", `A real member commented on a Fellowship of the Spirit post and it may need a person, not a joke. The crew did NOT reply.\n\nMember: @${memberName}\nOn ${who}'s ${parentCrew ? "comment" : "post"}\nWhy flagged: ${why}\n\nTheir words:\n${body}\n\nOpen the post: https://recoverymisfits.org/feed/porch?p=${c.post_id}`);
      }
      out.push({ comment: c.id, who, flagged: why }); continue;
    }
    if (!reply) continue;
    if (!check) {
      const crewUid = crewIds.find((u) => crewOf[u] === who)!;
      const { data: ins } = await admin.from("porch_comments").insert({ post_id: c.post_id, user_id: crewUid, body: reply, parent_id: c.parent_id || c.id }).select("id").single();
      await admin.from("fos_replied").insert({ comment_id: c.id, handle: who, status: "replied", reply_id: ins?.id || null });
    }
    out.push({ comment: c.id, member: memberName, who, reply });
  }
  return json({ ok: true, check, results: out });
});
