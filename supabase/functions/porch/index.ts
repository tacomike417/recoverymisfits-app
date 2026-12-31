/* THE PORCH (30 Sep 2026, Mike). Everything that SAYS something goes through here.
 *
 *   post     { need, body?, photos?: [base64 jpeg], card_style?, sure? }
 *   comment  { post_id, body, parent_id?, sure? }      -- parent_id = replying to a comment
 *   edit     { post_id | comment_id, body, sure? }     -- your own only, same checks
 *   remove   { post_id } | { comment_id }            -- your own only
 *   picture  { slot: "avatar"|"cover", photo }        -- profile pic / header
 *   leave    {}                                        -- delete everything they put on the Porch
 *   dm_send  { to, body?, photos?, sure? }             -- Messages: friends only, rated R not X
 *   dm_unsend { id }                                   -- take back your own message
 *   dm_send { to, poof: true, photos: [one] }          -- a Poof: one picture, opened once, 10 seconds (porch_55_poof.sql)
 *   poof_open / poof_done / poof_report { id }         -- the person it was sent to: open it once, finish, or report it
 *   mod_list / mod_act { key, what, who? }             -- moderators only: the reports screen
 *
 * Checks, in order, before anything is saved:
 *   1. Confirmed member, not paused by reports. (The 3-day wait for new accounts came off 7 Oct 2026.)
 *   2. Rate limits: 10 posts and 60 comments an hour.
 *   3. Words. Rated R, not rated X: cussing is fine. Slurs, sexual talk and
 *      threats are refused.
 *   4. Links: adult sites, short links, and Google's scam/malware list.
 *      Can't check = not posted.
 *   5. Photos: Google Vision SafeSearch. No nudity anywhere. Can't check =
 *      not posted.
 *      7 Oct 2026, Mike: a normal summer selfie was refused ("that is going to
 *      piss off so many people ... we have to use the honor system"). Google's
 *      "racy" score (bare arms, summer clothes) no longer blocks anything. Only
 *      a nudity score of VERY_LIKELY does, and gore. The honor system and the
 *      Report button do the rest: one report hides a share until a moderator
 *      looks (supabase/old sql/porch_66_report_holds.sql).
 *   6. THE PAUSE: if it reads heated, answer { pause: true } instead of
 *      posting. The app asks "Want to talk to a friend about this first?"
 *      and only sends it again with sure: true if they tap Post anyway.
 *   7. If it sounds like someone is thinking about hurting themselves, it
 *      still posts, and the answer carries { care: true } so the app shows
 *      988 and a kind word right then.
 *
 * Secrets: GOOGLE_VISION_KEY (the same Google Cloud key Infinite Pulls uses
 * for photos and the Web Risk link check).
 *
 * Deploy:
 *   npx supabase functions deploy porch --project-ref rlytvfehbglsjfvprtbp
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { decodeBase64, encodeBase64 } from "jsr:@std/encoding@1/base64";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } });
const VISION = Deno.env.get("GOOGLE_VISION_KEY") || "";

/* ---------------- words ---------------- */
const LEET: Record<string, string> = { a: "[a@4*]", e: "[e3*]", i: "[i1!|*]", o: "[o0*]", s: "[s$5*]", u: "[uv*]", t: "[t7+]", g: "[g9]" };
const pat = (w: string) => w.split("").map((c) => (c === " " ? "\\s*" : (LEET[c] || c) + "+")).join("[\\W_]*");
const words = (list: string[]) => new RegExp("(?<![a-z])(?:" + list.map(pat).join("|") + ")(?:e?s|z)?(?![a-z])", "i");

// refused everywhere: slurs and sexual talk
const BLOCK = words([
  "nigger", "nigga", "faggot", "fag", "retard", "tranny", "chink", "spic", "kike", "wetback", "raghead", "towelhead", "gook", "beaner", "dyke",
  "nudes", "send pics", "dick pic", "dickpic", "sext", "sexting", "horny", "porn", "porno", "blowjob", "handjob", "onlyfans", "nsfw",
]);
// refused: threats against somebody else
const THREAT = /\b(i('| a)?m|i will|ima|imma|gonna|going to)\s+(kill|hurt|beat|stab|shoot|jump)\s+(you|u|him|her|them|ya)\b|\bwatch your back\b|\byou('| a)?re dead\b|\bi know where you (live|work)\b/i;
// posts, but shows 988 and a kind word
const CARE = /\b(kill(ing)? myself|end (it all|my life)|want to die|wanna die|suicid|don'?t want to (be here|live)|better off without me|no reason to live|hurt(ing)? myself|cut(ting)? myself)\b/i;
// THE PAUSE: two or more of these and we ask first
const HEAT = [
  /\byou know who you are\b/i, /\bsome people\b/i, /\b(fake|snakes?|backstab\w*|two[- ]faced|liars?)\b/i,
  /\beverybody('?s| is)? (gonna|going to) know\b/i, /\bcalling (you |them )?out\b/i, /\bkarma\b/i,
  /\b(f+u+c+k+|screw) (you|u|them|him|her|this|off)\b/i, /\b(sick|tired) of\b/i, /\bi('?m| am) done with\b/i,
  /\bhate (you|them|him|her|this|everyone|everybody)\b/i, /\bpiece of (shit|crap|garbage)\b/i, /!{3,}/,
];
function heated(t: string) {
  let n = HEAT.filter((r) => r.test(t)).length;
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 20 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6) n++;
  return n >= 2;
}

/* ---------------- links ---------------- */
const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"']+)/gi;
const OURS = ["recoverymisfits.org", "www.recoverymisfits.org"];
const SHORT = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly", "rb.gy", "shorturl.at",
  "tiny.cc", "rebrand.ly", "t.ly", "s.id", "v.gd", "bl.ink", "lnkd.in", "shorte.st", "adf.ly"]);
const ADULT_WORDS = ["porn", "xxx", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "onlyfans", "fansly", "chaturbate",
  "hentai", "nsfw", "stripchat", "livejasmin", "bongacams", "camsoda", "erome", "rule34", "spankbang", "motherless", "brazzers", "escort"];
function linksIn(text: string): URL[] {
  const out: URL[] = [];
  for (const m of text.matchAll(URL_RE)) {
    const raw = m[1].replace(/[.,!?;:)\]}'"]+$/, "");
    try { const u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw); if (/^https?:$/.test(u.protocol)) out.push(u); } catch { /* text */ }
  }
  return out;
}
function looksAdult(u: URL) {
  const h = u.hostname.toLowerCase();
  if (ADULT_WORDS.some((w) => h.includes(w))) return true;
  if (h.split(/[.-]/).some((t) => ["sex", "sexy", "nude", "adult"].includes(t))) return true;
  return /(^|[^a-z])(porn|xxx|nsfw|hentai|onlyfans|nudes?)([^a-z]|$)/.test(decodeURIComponent(u.pathname + u.search).toLowerCase());
}
async function family(u: URL) {
  try {
    const r = await fetch("https://family.cloudflare-dns.com/dns-query?type=A&name=" + encodeURIComponent(u.hostname), { headers: { accept: "application/dns-json" } });
    if (!r.ok) return "error";
    const a: any[] = (await r.json())?.Answer || [];
    return a.some((x) => x?.type === 1 && x?.data === "0.0.0.0") ? "bad" : "ok";
  } catch { return "error"; }
}
async function webRisk(u: URL) {
  const q = new URLSearchParams();
  ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"].forEach((t) => q.append("threatTypes", t));
  q.set("uri", u.href); q.set("key", VISION);
  try { const r = await fetch("https://webrisk.googleapis.com/v1/uris:search?" + q); if (!r.ok) { linkWhy = "the scam check said " + r.status; return "error"; } return (await r.json())?.threat ? "bad" : "ok"; }
  catch { linkWhy = "the scam check didn't answer"; return "error"; }
}
/* why the last link check couldn't finish (for finding out what is down; never shown to members) */
let linkWhy = "";
/* YouTube is YouTube (v184): its links skip the two outside checks, so a check being down never blocks a video.
   The words on the post and the video's thumbnail are still checked like everything else. */
const TRUSTED = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"];
async function checkLinks(text: string): Promise<string | null> {
  linkWhy = "";
  const links = linksIn(text).filter((u) => !OURS.includes(u.hostname.toLowerCase()) && !TRUSTED.includes(u.hostname.toLowerCase()));
  if (!links.length) return null;
  if (links.length > 3) return "That's a lot of links. Use 3 or fewer.";
  if (links.some((u) => SHORT.has(u.hostname.toLowerCase().replace(/^www\./, "")))) return "Short links hide where they go. Paste the full link instead.";
  if (links.some((u) => /^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname) || u.hostname.startsWith("["))) return "That link can't be posted.";
  if (links.some(looksAdult)) return "Adult sites aren't allowed on the Porch.";
  /* ONE OUTSIDE CHECK (4 Oct 2026, Mike: "Use Cloudflare's check alone"). Google's scam check was answering 403 on
     this key, which blocked every link on the Porch. Cloudflare's family filter (malware, scams, adult sites) is the
     check now; the adult-word, short-link and bare-number rules above still apply. webRisk() is left in the file
     unused in case the Google side ever gets switched on. */
  for (const u of links) {
    const f = await family(u);
    if (f !== "ok") { if (f !== "bad") linkWhy = "the family filter didn't answer"; return f === "bad" ? "That link goes to a blocked site." : "Links can't be checked right now, so that wasn't posted."; }
  }
  return null;
}
function checkWords(text: string): string | null {
  if (BLOCK.test(text)) return "That has words the Porch doesn't allow (slurs or sexual stuff), so it wasn't posted.";
  if (THREAT.test(text)) return "That reads like a threat, so it wasn't posted.";
  return null;
}

/* ---------------- photos ---------------- */
const LEVEL: Record<string, number> = { UNKNOWN: 0, VERY_UNLIKELY: 1, UNLIKELY: 2, POSSIBLE: 3, LIKELY: 4, VERY_LIKELY: 5 };
/* FACES NEED AN OK (1 Oct 2026, Mike; the promise in the preview's safety list: "people
   in a photo need the poster's OK"). Every photo is scanned for faces. The app shows a
   box around each face and the person has to push a button ("Yes, it's me" / "Yes,
   everyone said OK") before it goes up; that push arrives here as faces_ok. A photo with
   a face and no OK doesn't go up. It never checks WHO a face is, only where faces are. */
const NEED_FACES = "NEED_FACES";
const FACES_MSG = "Somebody's face is in that photo. Check it and confirm everyone said OK.";
function goodFaces(res: any): any[] {
  return (res?.faceAnnotations || []).filter((f: any) => (Number(f.detectionConfidence) || 0) >= 0.7);
}
function faceCount(res: any): number { return goodFaces(res).length; }
const CHECKS = [{ type: "SAFE_SEARCH_DETECTION" }, { type: "FACE_DETECTION", maxResults: 6 }];

async function photoOk(bytes: Uint8Array, b64: string, facesOk = false): Promise<string | null> {
  if (!VISION) return "Photos aren't switched on yet.";
  if (bytes.length > 3 * 1024 * 1024) return "That photo is too big.";
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8)) return "That photo couldn't be read.";
  try {
    const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(VISION), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ image: { content: b64 }, features: CHECKS }] }),
    });
    if (!r.ok) return "Photos can't be checked right now, so that wasn't posted.";
    const res = (await r.json())?.responses?.[0], s = res?.safeSearchAnnotation;
    if (!s) return "Photos can't be checked right now, so that wasn't posted.";
    if (faceCount(res) > 0 && !facesOk) return NEED_FACES;
    if ((LEVEL[s.adult] || 0) >= LEVEL.VERY_LIKELY) return "That photo isn't allowed on the Porch.";   /* racy alone never blocks (7 Oct 2026) */
    if ((LEVEL[s.violence] || 0) >= LEVEL.VERY_LIKELY) return "That photo is too graphic for the Porch.";
    return null;
  } catch { return "Photos can't be checked right now, so that wasn't posted."; }
}
async function storePhoto(uid: string, bytes: Uint8Array) {
  const path = `${uid}/${crypto.randomUUID()}.jpg`;
  const { error } = await admin.storage.from("porch").upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000" });
  return error ? null : path;
}

async function countSince(table: string, uid: string, minutes: number) {
  const { count } = await admin.from(table).select("id", { count: "exact", head: true })
    .eq("user_id", uid).gt("created_at", new Date(Date.now() - minutes * 60_000).toISOString());
  return count || 0;
}

/* ---------------- link previews (30 Sep 2026) ----------------
   The first link in a share gets a card: title, a line of description, the site
   and its picture. Only links that already passed the safety checks get here, and
   the picture itself goes through SafeSearch too; if it can't be checked, the card
   just shows without a picture. */
function meta(html: string, names: string[]) {
  for (const n of names) {
    const re = new RegExp('<meta[^>]+(?:property|name)=["\']' + n.replace(":", "\\:") + '["\'][^>]*>', "i");
    const tag = html.match(re)?.[0];
    const c = tag?.match(/content=["']([^"']*)["']/i)?.[1];
    if (c) return c;
  }
  return "";
}
const unent = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
/* a YouTube link: its 11-letter video id, or "" (watch?v=, youtu.be/, /shorts/, /live/, /embed/) */
function ytId(u: URL): string {
  const h = u.hostname.replace(/^www\.|^m\./, "");
  let id = "";
  if (h === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (h === "youtube.com" || h === "music.youtube.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
    else { const m = u.pathname.match(/^\/(?:shorts|live|embed)\/([^/?#]+)/); if (m) id = m[1]; }
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
}
/* A FACEBOOK REEL PLAYS IN THE POST (13 Dec 2026, Mike: share a Facebook reel to the Porch and have it play there).
   Facebook's Share button gives a short link (facebook.com/share/r/...). Facebook's player only takes the long one
   (facebook.com/reel/<number>), so follow the short link, read the number, and keep the long link on the card.
   Not a reel or video, or Facebook didn't answer: null, and the link gets the ordinary card. */
const isFb = (u: URL) => /(^|\.)facebook\.com$|^fb\.watch$/i.test(u.hostname);
/* Facebook's titles come with &#x2019; style codes and a "12K views · 198 reactions |" front; clean both off */
const fbText = (x: string) => unent(x.replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(Number(d))));
const FB_UAS = ["Mozilla/5.0 (compatible; RecoveryMisfitsBot/1.0; +https://recoverymisfits.org)",
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"];
/* THE REEL'S PICTURE ON THE CARD (fixed 13 Dec 2026: Facebook reel posts came out as a black box). Google's checker
   can't open Facebook's picture links itself, so the picture was dropped. Now it is downloaded here, the bytes go
   through SafeSearch, and a copy is kept in our storage (Facebook's own picture links stop working after a while).
   Returns the saved picture's address, or "" for none. */
async function fbPic(reelId: string, imageUrl: string): Promise<string> {
  if (!/^https:\/\//.test(imageUrl)) return "";
  try {
    const pr = await fetch(imageUrl, { headers: { "User-Agent": FB_UAS[1], Accept: "image/*" } });
    if (!pr.ok) { console.log("fbPic: fetch", pr.status); return ""; }
    const bytes = new Uint8Array(await pr.arrayBuffer());
    if (bytes.length < 500 || bytes.length > 4 * 1024 * 1024) return "";
    if (VISION) {
      try {
        let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(VISION), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requests: [{ image: { content: btoa(bin) }, features: [{ type: "SAFE_SEARCH_DETECTION" }] }] }),
        });
        const sa = (await r.json())?.responses?.[0]?.safeSearchAnnotation;
        if (sa && !((LEVEL[sa.adult] || 0) < LEVEL.LIKELY && (LEVEL[sa.racy] || 0) < LEVEL.VERY_LIKELY && (LEVEL[sa.violence] || 0) < LEVEL.VERY_LIKELY)) return "";
      } catch (e) { console.log("fbPic: vision", String(e)); }
    }
    const path = `fbthumb/${reelId}.jpg`;
    const up = await admin.storage.from("porch").upload(path, bytes, { contentType: (pr.headers.get("content-type") || "image/jpeg").split(";")[0], upsert: true, cacheControl: "31536000" });
    if (up.error) { console.log("fbPic: upload", up.error.message); return ""; }
    return `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/public/porch/${path}`;
  } catch (e) { console.log("fbPic: failed", String(e)); return ""; }
}
async function fbReel(u: URL) {
  const idIn = (x: string) => x.match(/\/reel\/(\d{6,})/)?.[1] || x.match(/\/videos\/(?:[^/?#"]+\/)?(\d{6,})/)?.[1] || x.match(/[?&]v=(\d{6,})/)?.[1] || "";
  for (const ua of FB_UAS) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(u.href, { signal: ctl.signal, redirect: "follow", headers: { "User-Agent": ua, Accept: "text/html" } });
      const html = r.ok ? (await r.text()).slice(0, 700_000) : "";
      clearTimeout(t);
      const id = idIn(r.url || "") || idIn(u.href) || idIn(meta(html, ["og:url"])) || html.match(/"video_id":"(\d{6,})"/)?.[1] || "";
      if (!id) { console.log("fbReel: no id", r.status, r.url, html.length); continue; }
      const said = fbText(meta(html, ["og:description", "twitter:description"]));
      const head = fbText(meta(html, ["og:title", "twitter:title"])).replace(/^[\d.,]+[KM]?\s+views\s*·\s*[\d.,]+[KM]?\s+reactions\s*\|\s*/i, "");
      const title = (said || head || "Facebook reel").slice(0, 140);
      const image = await fbPic(id, meta(html, ["og:image", "twitter:image"]).replace(/&amp;/g, "&"));
      return { url: "https://www.facebook.com/reel/" + id, title, desc: "", site: "Facebook", image: image || null };
    } catch (e) { console.log("fbReel: failed", String(e)); }
  }
  return null;
}
async function previewFor(text: string) {
  const u = linksIn(text)[0];
  if (!u) return null;
  if (isFb(u)) { const fb = await fbReel(u); if (fb) return fb; }
  /* YouTube (v183): ask YouTube itself for the title, so the card is right every time and the page can play
     the video in place. The thumbnail gets the same picture check as any other preview. */
  const yid = ytId(u);
  if (yid) {
    let title = "YouTube video", by = "";
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(u.href), { signal: ctl.signal });
      clearTimeout(t);
      if (r.ok) { const j = await r.json(); title = String(j.title || title).slice(0, 140); by = String(j.author_name || "").slice(0, 60); }
    } catch { /* the card still works without the title */ }
    let image = "https://i.ytimg.com/vi/" + yid + "/hqdefault.jpg";
    if (!(await imageOk(image))) image = "";
    return { url: u.href, title, desc: by, site: "YouTube", image: image || null };
  }
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000);
    const r = await fetch(u.href, { signal: ctl.signal, redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (compatible; RecoveryMisfitsBot/1.0; +https://recoverymisfits.org)", Accept: "text/html" } });
    clearTimeout(t);
    if (!r.ok || !(r.headers.get("content-type") || "").includes("text/html")) return null;
    const html = (await r.text()).slice(0, 300_000);
    const title = unent(meta(html, ["og:title", "twitter:title"]) || html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "");
    if (!title) return null;
    const desc = unent(meta(html, ["og:description", "twitter:description", "description"]));
    const site = unent(meta(html, ["og:site_name"])) || u.hostname.replace(/^www\./, "");
    let image = meta(html, ["og:image", "og:image:url", "twitter:image"]);
    if (image) {
      try { image = new URL(image, r.url || u.href).href; } catch { image = ""; }
      if (!/^https:\/\//.test(image) || !(await imageOk(image))) image = "";
    }
    return { url: u.href, title: title.slice(0, 140), desc: desc.slice(0, 220), site: site.slice(0, 60), image: image || null };
  } catch { return null; }
}
async function imageOk(url: string) {
  if (!VISION) return false;
  try {
    const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(VISION), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ image: { source: { imageUri: url } }, features: [{ type: "SAFE_SEARCH_DETECTION" }] }] }),
    });
    const s = (await r.json())?.responses?.[0]?.safeSearchAnnotation;
    if (!s) return false;
    return (LEVEL[s.adult] || 0) < LEVEL.LIKELY && (LEVEL[s.racy] || 0) < LEVEL.VERY_LIKELY && (LEVEL[s.violence] || 0) < LEVEL.VERY_LIKELY;
  } catch { return false; }
}

/* MESSAGES photos (30 Sep 2026): rated R, not rated X. Spicy comes through blurred;
   full nudity and gore don't come through at all. Can't check = not sent. */
async function dmPhoto(bytes: Uint8Array, b64: string, facesOk = false): Promise<{ error?: string; racy?: boolean; need?: string }> {
  if (!VISION) return { error: "Photos aren't switched on yet." };
  if (bytes.length > 3 * 1024 * 1024) return { error: "That photo is too big." };
  if (!(bytes[0] === 0xff && bytes[1] === 0xd8)) return { error: "That photo couldn't be read." };
  try {
    const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(VISION), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ image: { content: b64 }, features: CHECKS }] }),
    });
    const res = (await r.json())?.responses?.[0], s = res?.safeSearchAnnotation;
    if (!s) return { error: "Photos can't be checked right now, so that wasn't sent." };
    if (faceCount(res) > 0 && !facesOk) return { error: FACES_MSG, need: "faces" };
    if ((LEVEL[s.adult] || 0) >= LEVEL.VERY_LIKELY) return { error: "Full nudity can't be sent on Recovery Misfits." };
    if ((LEVEL[s.violence] || 0) >= LEVEL.VERY_LIKELY) return { error: "That photo is too graphic to send." };
    return { racy: (LEVEL[s.adult] || 0) >= LEVEL.POSSIBLE || (LEVEL[s.racy] || 0) >= LEVEL.LIKELY };
  } catch { return { error: "Photos can't be checked right now, so that wasn't sent." }; }
}
// in messages, only slurs and threats are stopped (adults can cuss and flirt in private)
const SLURS = words(["nigger", "nigga", "faggot", "fag", "retard", "tranny", "chink", "spic", "kike", "wetback", "raghead", "towelhead", "gook", "beaner", "dyke"]);

/* POOF (4 Oct 2026, Mike: "disappearing pictures ... we're going to call them poof"). One picture, opened once,
   for POOF_SECONDS. It sits in the porch-poof bucket, which no phone can read; only this function hands it over.
   Who may send one is the database's call (porch_poof_can): friends, 5 messages each way, both switched on.
   The picture rule is the Messages rule (dmPhoto): spicy is fine, full nudity is blocked. */
const POOF_SECONDS = 10, POOF_KEEP_MIN = 15, POOF_LIFE_H = 24;
const POOF_WHY: Record<string, string> = {
  friends: "You can only send a Poof to a friend.",
  rapport: "Poof opens up once you two have messaged back and forth a bit more.",
  me_off: "Turn Poof on first.",
  them_off: "They don't have Poof turned on.",
};
/* opened Poofs come off the server 15 minutes later (that window is what lets a report be looked at);
   ones nobody opened go after a day. Reported ones stay until a moderator has looked. */
async function poofSweep() {
  try {
    const seenBefore = new Date(Date.now() - POOF_KEEP_MIN * 60_000).toISOString(), madeBefore = new Date(Date.now() - POOF_LIFE_H * 3600_000).toISOString();
    const { data } = await admin.from("porch_dm").select("id, photo_paths").eq("poof", true).eq("poof_reported", false).neq("photo_paths", "{}")
      .or("poof_seen_at.lt." + seenBefore + ",created_at.lt." + madeBefore).limit(40);
    for (const m of data || []) {
      if (m.photo_paths?.length) await admin.storage.from("porch-poof").remove(m.photo_paths);
      await admin.from("porch_dm").update({ photo_paths: [] }).eq("id", m.id);
    }
  } catch { /* cleaning up never stops a message */ }
}
/* the Poof with this id, if this person is the one it was sent TO */
async function poofFor(id: string, uid: string) {
  const { data: m } = await admin.from("porch_dm").select("id, thread_id, from_id, photo_paths, poof, poof_seen_at, poof_reported, unsent_at, created_at").eq("id", id).maybeSingle();
  if (!m || !m.poof || m.from_id === uid) return null;
  const { data: t } = await admin.from("porch_threads").select("a, b").eq("id", m.thread_id).maybeSingle();
  if (!t || (t.a !== uid && t.b !== uid)) return null;
  return m;
}

/* photos come off the server when the share (or the person) is gone */
async function dropPhotos(paths: string[]) {
  const mine = paths.filter((p) => p && !p.startsWith("/"));
  if (mine.length) await admin.storage.from("porch").remove(mine);
}
async function dropFolder(uid: string) {
  for (let i = 0; i < 20; i++) {
    const { data } = await admin.storage.from("porch").list(uid, { limit: 100 });
    if (!data?.length) return;
    await admin.storage.from("porch").remove(data.map((f) => uid + "/" + f.name));
  }
}

async function isMod(uid: string) {
  const { data } = await admin.from("porch_moderators").select("user_id").eq("user_id", uid).maybeSingle();
  return !!data;
}

/* TAG A GROUP: is this an open, anybody-can-join group this person is in? Gives back its id, or null. */
async function tagGroupOk(g: unknown, uid: string): Promise<string | null> {
  if (typeof g !== "string" || !/^[0-9a-f-]{36}$/i.test(g)) return null;
  const { data: grp } = await admin.from("porch_groups").select("id, status, kind").eq("id", g).maybeSingle();
  if (!grp || grp.status !== "open" || grp.kind !== "open") return null;
  const { data: inIt } = await admin.rpc("porch_in_group", { g, u: uid });
  return inIt ? String(grp.id) : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  let b: Record<string, any> = {};
  try { b = await req.json(); } catch { /* empty */ }
  /* WARM (v4.86, 31 Dec 2026): the app knocks when somebody opens the share box or the comments, so the
     function is already awake when they tap Send. Does nothing and says nothing about anybody. */
  if (b.action === "warm") return json({ ok: true });

  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: who } = await admin.auth.getUser(jwt);
  const user = who?.user;
  if (!user) return json({ error: "Sign in first." }, 401);

  /* LEAVE THE PORCH: everything they ever put here, gone. Their app account
     (sober date, settings) stays. Works even if they're paused. */
  /* DELETE MY APP ACCOUNT (1 Oct 2026, big list): everything on the Porch (same as
     leave), then the app account itself: sober date, settings, username. Gone for good.
     Not while paused, so deleting can't be used to dodge a report. */
  if (b.action === "leave" || b.action === "delete_account") {
    const { data: m } = await admin.from("porch_members").select("frozen_at, handle").eq("user_id", user.id).maybeSingle();
    if (b.action === "delete_account" && m?.frozen_at) return json({ error: "Your account is paused while someone looks at a report. You can delete it once that's done." }, 403);
    await dropFolder(user.id);
    const { data: myThreads } = await admin.from("porch_threads").select("id").or("a.eq." + user.id + ",b.eq." + user.id);
    for (const t of myThreads || []) {
      for (let i = 0; i < 20; i++) {
        const { data } = await admin.storage.from("porch-dm").list(t.id, { limit: 100 });
        if (!data?.length) break;
        await admin.storage.from("porch-dm").remove(data.map((f) => t.id + "/" + f.name));
      }
      try {
        const { data: pf } = await admin.storage.from("porch-poof").list(t.id, { limit: 100 });
        if (pf?.length) await admin.storage.from("porch-poof").remove(pf.map((f) => t.id + "/" + f.name));
      } catch { /* the bucket isn't there until porch_55_poof.sql is run */ }
    }
    if (myThreads?.length) await admin.from("porch_threads").delete().in("id", myThreads.map((t) => t.id));
    // your Spins go too, videos and all (30 Sep 2026)
    const { data: mySpins } = await admin.from("porch_spins").select("id, video_guid").eq("user_id", user.id);
    const BK = Deno.env.get("BUNNY_STREAM_KEY"), BL = Deno.env.get("BUNNY_STREAM_LIBRARY");
    for (const s of mySpins || []) {
      if (BK && BL) { try { await fetch(`https://video.bunnycdn.com/library/${BL}/videos/${s.video_guid}`, { method: "DELETE", headers: { AccessKey: BK } }); } catch { /* gone already */ } }
    }
    await admin.from("porch_respins").delete().eq("user_id", user.id);
    await admin.from("porch_spins").delete().eq("user_id", user.id);
    for (const [t, col] of [["porch_notes", "user_id"], ["porch_notes", "actor_id"], ["porch_saves", "user_id"], ["porch_push", "user_id"],
      ["porch_reactions", "user_id"], ["porch_follows", "follower_id"], ["porch_follows", "followed_id"], ["porch_blocks", "blocker_id"],
      ["porch_reports", "reporter_id"], ["porch_comments", "user_id"], ["porch_posts", "user_id"], ["porch_moderators", "user_id"],
      // 1 Oct 2026: friends, comment hearts and the near-me spot go too
      ["porch_friends", "a"], ["porch_friends", "b"], ["porch_friend_requests", "from_id"], ["porch_friend_requests", "to_id"],
      ["porch_comment_hearts", "user_id"], ["porch_places", "user_id"],
      // and mutes, both ways
      ["porch_mutes", "muter_id"], ["porch_mutes", "muted_id"]] as const) {
      await admin.from(t).delete().eq(col, user.id);
    }
    // out of every group chat, and their photos in them go too (1 Oct 2026)
    const { data: myG } = await admin.from("porch_gdm").select("photo_paths").eq("from_id", user.id).neq("photo_paths", "{}");
    const gPaths = (myG || []).flatMap((x: any) => x.photo_paths || []);
    for (let i = 0; i < gPaths.length; i += 100) await admin.storage.from("porch-dm").remove(gPaths.slice(i, i + 100));
    await admin.rpc("porch_gchats_forget", { p: user.id });
    // out of every group; a Co-keeper steps up; a group with no keeper closes
    await admin.rpc("porch_groups_forget", { p: user.id });
    await admin.from("porch_members").delete().eq("user_id", user.id);
    // a paused person's email stays locked, so leaving can't be used to dodge a report
    if (!m?.frozen_at) await admin.from("porch_identity").delete().eq("user_id", user.id);
    if (b.action === "delete_account") {
      await admin.from("porch_mutes").delete().eq("muter_id", user.id);
      await admin.from("porch_blocks").delete().eq("blocked_id", user.id);
      await admin.from("profiles").delete().eq("id", user.id);
      const del = await admin.auth.admin.deleteUser(user.id);
      if (del.error) return json({ error: "Your Porch stuff is gone, but the account didn't delete. Try again." }, 500);
      /* RETIRED NAMES (3 Oct 2026, Mike: "if they delete their account, their username is
         retired. I don't want anybody to duplicate the account."). Only a scrambled
         fingerprint of the name is kept (supabase/porch_39_break_and_retired.sql). */
      for (const n of [String(user.email || "").toLowerCase().endsWith("@rm.invalid") ? String(user.email).split("@")[0] : "", String((m as any)?.handle || "")]) {
        if (n) { try { await admin.rpc("name_retire", { p_name: n }); } catch { /* the delete still stands */ } }
      }
    }
    return json({ ok: true });
  }

  /* CHECKUP (moderators only, 30 Sep 2026): tests each outside check without posting anything,
     so we can see which one is failing. { action: "diag" } */
  if (b.action === "diag") {
    if (!(await isMod(user.id))) return json({ error: "Moderators only." }, 403);
    const out: Record<string, unknown> = { vision_key_set: !!VISION };
    const tiny = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAQABADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDuKKKK+MPZP//Z";
    try {
      const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(VISION), { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requests: [{ image: { content: tiny }, features: [{ type: "SAFE_SEARCH_DETECTION" }] }] }) });
      out.photos_vision = r.status + " " + (await r.text()).replace(/\s+/g, " ").slice(0, 220);
    } catch (e) { out.photos_vision = "fetch failed: " + String(e).slice(0, 120); }
    try {
      const r = await fetch("https://family.cloudflare-dns.com/dns-query?type=A&name=example.com", { headers: { accept: "application/dns-json" } });
      out.links_family_dns = r.status + " " + (await r.text()).slice(0, 160);
    } catch (e) { out.links_family_dns = "fetch failed: " + String(e).slice(0, 120); }
    try {
      const q = new URLSearchParams(); q.append("threatTypes", "MALWARE"); q.set("uri", "https://example.com/"); q.set("key", VISION);
      const r = await fetch("https://webrisk.googleapis.com/v1/uris:search?" + q);
      out.links_web_risk = r.status + " " + (await r.text()).replace(/\s+/g, " ").slice(0, 220);
    } catch (e) { out.links_web_risk = "fetch failed: " + String(e).slice(0, 120); }
    return json({ ok: true, ...out });
  }

  /* MODERATORS: the reports screen */
  if (b.action === "mod_list" || b.action === "mod_act") {
    if (!(await isMod(user.id))) return json({ error: "Moderators only." }, 403);
    if (b.action === "mod_list") {
      const { data: reps } = await admin.from("porch_reports").select("*").is("handled_at", null).order("created_at", { ascending: true }).limit(200);
      const groups: Record<string, any> = {};
      for (const r of reps || []) {
        const k = r.post_id ? "p:" + r.post_id : r.comment_id ? "c:" + r.comment_id : "m:" + r.member_id;
        (groups[k] ||= { key: k, post_id: r.post_id, comment_id: r.comment_id, member_id: r.member_id, reasons: {}, notes: [], ids: [], first: r.created_at });
        groups[k].reasons[r.reason] = (groups[k].reasons[r.reason] || 0) + 1;
        if (r.note) groups[k].notes.push(r.note);
        groups[k].ids.push(r.id);
      }
      const out = [];
      for (const g of Object.values(groups) as any[]) {
        let who = g.member_id, body = "", photos: string[] = [], post_id = g.post_id, hidden = null, held = false;
        if (g.post_id) {
          const { data: p } = await admin.from("porch_posts").select("user_id, body, photo_paths, hidden_at, held_at").eq("id", g.post_id).maybeSingle();
          if (p) { who = p.user_id; body = p.body || ""; photos = p.photo_paths || []; hidden = p.hidden_at; held = !!p.held_at; }
        } else if (g.comment_id) {
          const { data: c } = await admin.from("porch_comments").select("user_id, body, post_id, hidden_at, held_at").eq("id", g.comment_id).maybeSingle();
          if (c) { who = c.user_id; body = c.body; post_id = c.post_id; hidden = c.hidden_at; held = !!c.held_at; }
        }
        const { data: m } = await admin.from("porch_members").select("handle, avatar_path, frozen_at").eq("user_id", who).maybeSingle();
        /* a reported Poof: the picture is kept so a real person can look (a moderator only, for one hour per look) */
        const poofs: string[] = [];
        if (g.member_id) {
          try {
            const { data: pm } = await admin.from("porch_dm").select("photo_paths").eq("from_id", who).eq("poof", true).eq("poof_reported", true).neq("photo_paths", "{}").limit(8);
            const pp = (pm || []).flatMap((x: any) => x.photo_paths || []);
            if (pp.length) { const { data: sg } = await admin.storage.from("porch-poof").createSignedUrls(pp, 3600); for (const x of sg || []) if (x.signedUrl) poofs.push(x.signedUrl); }
          } catch { /* none */ }
        }
        out.push({ ...g, poofs, who, handle: m?.handle || "misfit", avatar_path: m?.avatar_path || null, frozen: !!m?.frozen_at, body, photos, post_id, hidden, held,
          danger: !!g.reasons.self_harm });
      }
      out.sort((a, b) => (b.danger ? 1 : 0) - (a.danger ? 1 : 0) || (a.first < b.first ? -1 : 1));
      return json({ ok: true, reports: out });
    }
    // mod_act { key, what: "down" | "fine" | "unpause" }
    const k = String(b.key || ""), what = String(b.what || "");
    const [kind, id] = [k.slice(0, 1), k.slice(2)];
    const col = kind === "p" ? "post_id" : kind === "c" ? "comment_id" : "member_id";
    if (!id || !["down", "fine", "unpause"].includes(what)) return json({ error: "Bad request." }, 400);
    /* HELD BY A REPORT (step 66): one report hides a share or a comment until somebody here looks.
       "Take it down" keeps it down for good. "It's fine" puts it back, but only if a report is what
       hid it -- never something its owner or a moderator took down on purpose. */
    if (what === "down" && kind !== "m") {
      await admin.from(kind === "p" ? "porch_posts" : "porch_comments").update({ hidden_at: new Date().toISOString(), held_at: null }).eq("id", id);
    }
    if (what === "fine" && kind !== "m") {
      await admin.from(kind === "p" ? "porch_posts" : "porch_comments").update({ hidden_at: null, held_at: null }).eq("id", id).not("held_at", "is", null);
    }
    if (kind === "m") {                       /* looked at: the reported Poofs from them come off the server now */
      try {
        const { data: pm } = await admin.from("porch_dm").select("id, photo_paths").eq("from_id", id).eq("poof", true).eq("poof_reported", true).neq("photo_paths", "{}").limit(40);
        for (const x of pm || []) { if (x.photo_paths?.length) await admin.storage.from("porch-poof").remove(x.photo_paths); await admin.from("porch_dm").update({ photo_paths: [] }).eq("id", x.id); }
      } catch { /* none */ }
    }
    if (what === "unpause" && b.who) await admin.from("porch_members").update({ frozen_at: null }).eq("user_id", b.who);
    // handling the reports lifts the pause on its own once nothing is left open about them
    await admin.from("porch_reports").update({ handled_at: new Date().toISOString() }).eq(col, id).is("handled_at", null);
    return json({ ok: true });
  }

  /* v4.86 (Mike: posting lags): the lookups a share or a comment always needs start together here instead of one
     after another. The checks below still run in the same order and say the same things. */
  const UUID = /^[0-9a-f-]{36}$/i;
  const isC = b.action === "comment" && UUID.test(String(b.post_id || ""));
  const cntP = b.action === "post" ? countSince("porch_posts", user.id, 60) : b.action === "comment" ? countSince("porch_comments", user.id, 60) : null;
  const cPostP = isC ? admin.from("porch_posts").select("user_id, hidden_at").eq("id", b.post_id).maybeSingle() : null;
  const cSeeP = isC ? admin.rpc("porch_post_ok", { p: b.post_id, u: user.id }) : null;
  const cParP = isC && UUID.test(String(b.parent_id || "")) ? admin.from("porch_comments").select("id, post_id, parent_id, user_id, hidden_at").eq("id", b.parent_id).maybeSingle() : null;
  const { data: me } = await admin.from("porch_members").select("*").eq("user_id", user.id).maybeSingle();
  if (!me?.verified_at) return json({ error: "Confirm who you are to post.", need: "confirm" }, 403);
  if (me.frozen_at) return json({ error: "Your account is paused while someone looks at a report. Hang tight." }, 403);
  /* ASK ME ABOUT (6 Oct 2026, Mike): tap a conversation starter on somebody who isn't your friend yet and
     your note rides along on a friend request. This sits ABOVE the 3-day wait on purpose: the person it is
     for is brand new. The database (porch_ask_send, SQL step 65) holds a new account to 3 asks a day and
     one note per person until they answer. The words get the same checks as a message. */
  if (b.action === "ask_send") {
    const to = String(b.to || ""), note = String(b.body || "").trim(), about = String(b.about || "").trim().slice(0, 40);
    if (!/^[0-9a-f-]{36}$/i.test(to) || to === user.id) return json({ error: "Pick somebody to ask." }, 400);
    if (!note) return json({ error: "Say something first." }, 400);
    if (note.length > 300) return json({ error: "That's too long. Keep it short." }, 400);
    if (SLURS.test(note) || SLURS.test(about)) return json({ error: "That has a slur in it, so it wasn't sent." }, 400);
    if (THREAT.test(note)) return json({ error: "That reads like a threat, so it wasn't sent." }, 400);
    const al = await checkLinks(note); if (al) return json({ error: "No links in an ask. Just say hi." }, 400);
    const { data: state, error: askErr } = await admin.rpc("porch_ask_send", { p_from: user.id, p_to: to, p_about: about, p_note: note });
    if (askErr) return json({ error: /slow down/i.test(askErr.message || "") ? "That's a lot of requests. Take a breather." : "Asks aren't switched on yet." }, 400);
    if (state === "no") return json({ error: "You can't ask them right now." }, 403);
    return json({ ok: state === "ok" || state === "friends_now", state });
  }

  /* NO 3-DAY WAIT (v231, 7 Oct 2026, Mike: "we might want to lift that 3 day posting ban. that's pretty rough
     stuff ... i'd just let them post away and let the report button do the work"). A brand-new member can share
     and comment the minute their email is confirmed. What still stands: one confirmed email per person, the
     hourly limits, the word and link checks, and a report hides a share until a moderator looks. */

  let text = String(b.body || "").trim();

  if (b.action === "post" || b.action === "comment") {
    const isPost = b.action === "post";
    const sofar = (await cntP) || 0;
    if (isPost && sofar >= 10) return json({ error: "That's a lot of posts. Take a breather and try again in a bit." }, 429);
    if (!isPost && sofar >= 60) return json({ error: "That's a lot of comments. Try again in a bit." }, 429);
    if (text.length > (isPost ? 2000 : 1000)) return json({ error: "That's too long." }, 400);

    const w = checkWords(text); if (w) return json({ error: w }, 400);
    const l = await checkLinks(text); if (l) return json({ error: l }, 400);
    if (!b.sure && heated(text)) return json({ pause: true });
    const care = CARE.test(text);

    if (!isPost) {
      /* PICTURES IN COMMENTS (v4.22, 24 Dec 2026, Mike: "i want people to be able to post pictures in comments,
         you can upload or open your camera ... need the facecheck thing too"). One picture per comment, through the
         same photo check as shares. It rides at the end of the body as [pic:<path>]; nobody can type their own. */
      const cphoto = typeof b.photo === "string" && /^data:image\//.test(b.photo) ? b.photo : "";
      const words = text.replace(/\[pic:[^\]]*\]/g, "").trim();
      if (!words && !cphoto) return json({ error: "Say something first." }, 400);
      const post = cPostP ? (await cPostP).data : null;
      if (!post || post.hidden_at) return json({ error: "That post is gone." }, 404);
      const pc = b.parent_id ? (cParP ? (await cParP).data : null) : null;
      /* both "has either one blocked the other" checks go out together (v4.86) */
      const [bl1, bl2] = await Promise.all([
        admin.rpc("porch_blocked", { a: user.id, b: post.user_id }),
        pc ? admin.rpc("porch_blocked", { a: user.id, b: pc.user_id }) : Promise.resolve({ data: false }),
      ]);
      if (bl1.data) return json({ error: "You can't comment there." }, 403);
      // a share in a group: only people who can see it can comment on it (1 Oct 2026)
      const seeIt = cSeeP ? (await cSeeP).data : null;
      if (seeIt === false) return json({ error: "That post is gone." }, 404);
      // a reply hangs under the first comment in its thread (one level deep, like Facebook)
      let parent: string | null = null;
      if (b.parent_id) {
        if (!pc || pc.hidden_at || pc.post_id !== b.post_id) return json({ error: "That comment is gone." }, 404);
        if (bl2.data) return json({ error: "You can't reply there." }, 403);
        parent = pc.parent_id || pc.id;
      }
      let cbody = words;
      if (cphoto) {
        const b64 = cphoto.replace(/^data:image\/\w+;base64,/, "");
        let bytes: Uint8Array;
        try { bytes = decodeBase64(b64); } catch { return json({ error: "That photo couldn't be read." }, 400); }
        const bad = await photoOk(bytes, b64, !!b.faces_ok);
        if (bad === NEED_FACES) return json({ error: FACES_MSG, need: "faces" }, 400);
        if (bad) return json({ error: bad }, 400);
        const path = await storePhoto(user.id, bytes); if (!path) return json({ error: "The photo didn't upload. Try again." }, 500);
        cbody = (words ? words + "\n" : "") + "[pic:" + path + "]";
      }
      const { data, error } = await admin.from("porch_comments").insert({ post_id: b.post_id, user_id: user.id, body: cbody, parent_id: parent }).select("id").single();
      if (error) return json({ error: "That didn't go through. Try again." }, 500);
      return json({ ok: true, id: data.id, parent_id: parent, care, body: cbody });
    }

    // GROUPS (1 Oct 2026): sharing in a group means being in it
    const groupId = typeof b.group_id === "string" && /^[0-9a-f-]{36}$/i.test(b.group_id) ? b.group_id : null;
    if (b.group_id && !groupId) return json({ error: "That group isn't here." }, 400);
    if (groupId) {
      const { data: inIt } = await admin.rpc("porch_in_group", { g: groupId, u: user.id });
      if (!inIt) return json({ error: "Join the group to share in it." }, 403);
    }
    /* TAG A GROUP (4 Oct 2026, Mike: "tag any group you've joined to promote the group if its
       public"). One open, anybody-can-join group the person is in. Not on a share that is
       already inside a group. */
    let tagGroup: string | null = null;
    if (b.tag_group && !groupId) {
      tagGroup = await tagGroupOk(b.tag_group, user.id);
      if (!tagGroup) return json({ error: "You can only tag an open group you're in." }, 400);
    }
    const need = String(b.need || "talk");
    if (!["talk", "experience", "strength", "hope", "question", "win", "hard", "moment"].includes(need)) return json({ error: "Pick what you need." }, 400);
    const photos: string[] = Array.isArray(b.photos) ? b.photos.slice(0, 4) : [];
    /* CELEBRATE A WIN (1 Oct 2026): a coin they've earned, shared whole. Only the app's own coin files. */
    const coin = typeof b.coin === "string" && /^coin-(24-hours|30-days|60-days|90-days|06-months|(0[1-9]|[1-4]\d|5[0-5])-years?)\.webp$/.test(b.coin) ? b.coin : "";
    if (b.coin && !coin) return json({ error: "That coin isn't one of ours." }, 400);
    /* RESHARE (1 Oct 2026): somebody's share, on the Porch again, with your words if you
       have any. Not from a group, not a Spin (that's Respin), not your own, once each.
       Resharing a reshare points at the original. */
    let reshareOf: string | null = null;
    if (b.reshare_of) {
      if (typeof b.reshare_of !== "string" || !/^[0-9a-f-]{36}$/i.test(b.reshare_of)) return json({ error: "That share is gone." }, 404);
      let { data: orig } = await admin.from("porch_posts").select("id, user_id, need, hidden_at, group_id, reshare_of").eq("id", b.reshare_of).maybeSingle();
      if (orig?.reshare_of) ({ data: orig } = await admin.from("porch_posts").select("id, user_id, need, hidden_at, group_id, reshare_of").eq("id", orig.reshare_of).maybeSingle());
      if (!orig || orig.hidden_at) return json({ error: "That share is gone." }, 404);
      if (orig.group_id) return json({ error: "What's shared in a group stays in the group." }, 403);
      if (orig.need === "moment") return json({ error: "That's a Spin. Use Respin." }, 400);
      if (orig.user_id === user.id) return json({ error: "That one's already yours." }, 400);
      const { data: rblocked } = await admin.rpc("porch_blocked", { a: user.id, b: orig.user_id });
      if (rblocked) return json({ error: "That share is gone." }, 404);
      const { data: had } = await admin.from("porch_posts").select("id").eq("user_id", user.id).eq("reshare_of", orig.id).is("hidden_at", null).maybeSingle();
      if (had) return json({ error: "You already reshared that one." }, 409);
      if (groupId || photos.length || coin) return json({ error: "A reshare is just the share and your words." }, 400);
      reshareOf = orig.id;
    }
    /* WRITE ON SOMEBODY'S PAGE (23 Oct 2026, Mike: "post on these peoples feeds like they do in
       facebook"). wall_of = whose page. Any confirmed member, on any member's page, unless one
       has blocked the other. Not inside a group, not a reshare. supabase/porch_74_wall.sql. */
    let wallOf: string | null = null;
    if (b.wall_of) {
      if (typeof b.wall_of !== "string" || !/^[0-9a-f-]{36}$/i.test(b.wall_of)) return json({ error: "That page isn't here." }, 404);
      if (b.wall_of === user.id) return json({ error: "That's your own page. Just share." }, 400);
      if (groupId || reshareOf) return json({ error: "A share on somebody's page is just your words and pictures." }, 400);
      const { data: theirs } = await admin.from("porch_members").select("user_id").eq("user_id", b.wall_of).maybeSingle();
      if (!theirs) return json({ error: "That page isn't here." }, 404);
      const { data: wblocked } = await admin.rpc("porch_blocked", { a: user.id, b: b.wall_of });
      if (wblocked) return json({ error: "You can't write on their page." }, 403);
      wallOf = b.wall_of;
    }
    if (!text && !photos.length && !coin && !reshareOf) return json({ error: "Say something or add a photo." }, 400);
    const paths: string[] = coin ? ["/assets/coins/" + coin] : [];
    /* v4.86: every photo is checked at the same time, and only when ALL of them pass are they saved (also at the
       same time). Same checks, same order of answers; four photos no longer wait in line behind each other. */
    const pics: { b64: string; bytes: Uint8Array }[] = [];
    for (const p of coin ? [] : photos) {
      const b64 = String(p).replace(/^data:image\/\w+;base64,/, "");
      try { pics.push({ b64, bytes: decodeBase64(b64) }); } catch { return json({ error: "That photo couldn't be read." }, 400); }
    }
    const verdicts = await Promise.all(pics.map((x) => photoOk(x.bytes, x.b64, !!b.faces_ok)));
    for (const bad of verdicts) {
      if (bad === NEED_FACES) return json({ error: FACES_MSG, need: "faces" }, 400);
      if (bad) return json({ error: bad }, 400);
    }
    const stored = await Promise.all(pics.map((x) => storePhoto(user.id, x.bytes)));
    if (stored.some((x) => !x)) { await dropPhotos(stored.filter(Boolean) as string[]); return json({ error: "The photo didn't upload. Try again." }, 500); }
    for (const path of stored) paths.push(path as string);
    const style = Number.isInteger(b.card_style) ? Math.max(0, Math.min(23, b.card_style)) : null;
    const link_preview = paths.length ? null : await previewFor(text);
    const { data, error } = await admin.from("porch_posts")
      .insert({ user_id: user.id, need, body: text || null, photo_paths: paths, card_style: paths.length ? null : style, link_preview: reshareOf ? null : link_preview, ...(groupId ? { group_id: groupId } : {}), ...(reshareOf ? { reshare_of: reshareOf } : {}), ...(tagGroup ? { tag_group_id: tagGroup } : {}), ...(wallOf ? { wall_of: wallOf } : {}) })
      .select("id").single();
    if (error) return json({ error: "That didn't go through. Try again." }, 500);
    return json({ ok: true, id: data.id, care });
  }

  /* MESSAGES (30 Sep 2026): friends only. dm_send { to, body?, photos?, sure? } / dm_unsend { id } */
  if (b.action === "dm_send") {
    const to = String(b.to || "");
    if (!to || to === user.id) return json({ error: "Pick a friend to message." }, 400);
    const { data: blocked } = await admin.rpc("porch_blocked", { a: user.id, b: to });
    if (blocked) return json({ error: "You can't message them." }, 403);
    const { data: friendsOk } = await admin.rpc("porch_are_friends", { x: user.id, y: to });
    if (!friendsOk) return json({ error: "You can message friends only.", need: "friend" }, 403);
    const { count: sent } = await admin.from("porch_dm").select("id", { count: "exact", head: true })
      .eq("from_id", user.id).gt("created_at", new Date(Date.now() - 3600_000).toISOString());
    if ((sent || 0) >= 200) return json({ error: "That's a lot of messages. Take a breather and try again in a bit." }, 429);
    if (text.length > 2000) return json({ error: "That's too long." }, 400);
    const photos: string[] = Array.isArray(b.photos) ? b.photos.slice(0, 4) : [];
    const poof = !!b.poof;
    if (poof) {
      if (photos.length !== 1 || text) return json({ error: "A Poof is one picture, nothing else." }, 400);
      const { data: why, error: whyErr } = await admin.rpc("porch_poof_can", { x: user.id, y: to });
      if (whyErr) return json({ error: "Poof isn't switched on yet." }, 400);
      if (why !== "") return json({ error: POOF_WHY[String(why)] || "You can't send them a Poof.", need: "poof_" + why }, 403);
      await poofSweep();
    }
    if (!text && !photos.length) return json({ error: "Say something first." }, 400);
    if (SLURS.test(text)) return json({ error: "That has a slur in it, so it wasn't sent." }, 400);
    if (THREAT.test(text)) return json({ error: "That reads like a threat, so it wasn't sent." }, 400);
    const l = await checkLinks(text); if (l) return json({ error: l }, 400);
    if (!b.sure && heated(text)) return json({ pause: true });
    const [x, y] = user.id < to ? [user.id, to] : [to, user.id];
    let { data: th } = await admin.from("porch_threads").select("id").eq("a", x).eq("b", y).maybeSingle();
    if (!th) {
      const { data: made } = await admin.from("porch_threads").upsert({ a: x, b: y }, { onConflict: "a,b" }).select("id").single();
      th = made;
    }
    if (!th) return json({ error: "That didn't go through. Try again." }, 500);
    const paths: string[] = []; let racy = false;
    for (const p of photos) {
      const b64 = String(p).replace(/^data:image\/\w+;base64,/, "");
      let bytes: Uint8Array;
      try { bytes = decodeBase64(b64); } catch { return json({ error: "That photo couldn't be read." }, 400); }
      const ck = await dmPhoto(bytes, b64, !!b.faces_ok); if (ck.error) return json({ error: ck.error, need: ck.need }, 400);
      racy = racy || !!ck.racy;
      const path = th.id + "/" + crypto.randomUUID() + ".jpg";
      const { error: upErr } = await admin.storage.from(poof ? "porch-poof" : "porch-dm").upload(path, bytes, { contentType: "image/jpeg" });
      if (upErr) return json({ error: "The photo didn't send. Try again." }, 500);
      paths.push(path);
    }
    const { data: msg, error } = await admin.from("porch_dm")
      .insert({ thread_id: th.id, from_id: user.id, body: text || null, photo_paths: paths, racy, ...(poof ? { poof: true } : {}) }).select("*").single();
    if (error) { if (poof && paths.length) await admin.storage.from("porch-poof").remove(paths); return json({ error: "That didn't go through. Try again." }, 500); }
    if (!poof) await poofSweep();
    const preview = poof ? "Sent a Poof" : text ? text.replace(/\s+/g, " ").slice(0, 90) : paths.length > 1 ? "Sent " + paths.length + " photos" : "Sent a photo";
    const mineRead = user.id === x ? { a_read_at: msg.created_at } : { b_read_at: msg.created_at };
    await admin.from("porch_threads").update({ last_at: msg.created_at, last_from: user.id, last_preview: preview, ...mineRead }).eq("id", th.id);
    return json({ ok: true, message: msg, thread_id: th.id, care: CARE.test(text) });
  }
  /* POOF: the person it was sent to opens it ONCE. The picture comes back inside this answer (no link to
     save or pass around), and the row is stamped first, so a second ask gets nothing. */
  if (b.action === "poof_open") {
    const m = await poofFor(String(b.id || ""), user.id);
    if (!m || m.unsent_at) return json({ error: "That Poof is gone." }, 404);
    if (m.poof_seen_at) return json({ error: "You already opened that one." }, 410);
    if (Date.now() - new Date(m.created_at).getTime() > POOF_LIFE_H * 3600_000 || !m.photo_paths?.length) return json({ error: "That Poof is gone." }, 410);
    const { data: blocked } = await admin.rpc("porch_blocked", { a: user.id, b: m.from_id });
    if (blocked) return json({ error: "That Poof is gone." }, 404);
    const { data: got } = await admin.from("porch_dm").update({ poof_seen_at: new Date().toISOString() }).eq("id", m.id).is("poof_seen_at", null).select("id");
    if (!got?.length) return json({ error: "You already opened that one." }, 410);
    const { data: file, error: dlErr } = await admin.storage.from("porch-poof").download(m.photo_paths[0]);
    if (dlErr || !file) return json({ error: "That Poof is gone." }, 410);
    const photo = "data:image/jpeg;base64," + encodeBase64(new Uint8Array(await file.arrayBuffer()));
    await poofSweep();
    return json({ ok: true, photo, seconds: POOF_SECONDS });
  }
  /* the 10 seconds are up (or they closed it). Nobody can open it again. The file itself stays locked away for
     15 more minutes so a report can be looked at, then the sweep takes it off the server. */
  if (b.action === "poof_done") {
    await poofSweep();
    return json({ ok: true });
  }
  /* reported: the picture is KEPT (for moderators only) and a report goes in the pile about the sender */
  if (b.action === "poof_report") {
    const m = await poofFor(String(b.id || ""), user.id);
    if (!m || !m.poof_seen_at) return json({ error: "Open it first, then you can report it." }, 400);
    if (!m.photo_paths?.length) return json({ error: "That Poof is already gone, so there's nothing left to look at. You can still report the person from the chat's menu." }, 410);
    await admin.from("porch_dm").update({ poof_reported: true }).eq("id", m.id);
    await admin.from("porch_reports").insert({ reporter_id: user.id, member_id: m.from_id, reason: "sexual", note: "Reported a Poof they were sent." });
    return json({ ok: true });
  }
  if (b.action === "dm_unsend") {
    const { data: m } = await admin.from("porch_dm").select("id, from_id, thread_id, photo_paths, created_at").eq("id", b.id).maybeSingle();
    if (!m || m.from_id !== user.id) return json({ error: "You can only unsend your own." }, 403);
    if (m.photo_paths?.length) {
      await admin.storage.from("porch-dm").remove(m.photo_paths);
      try { await admin.storage.from("porch-poof").remove(m.photo_paths); } catch { /* not a Poof */ }
    }
    await admin.from("porch_dm").update({ unsent_at: new Date().toISOString(), body: null, photo_paths: [], racy: false }).eq("id", m.id);
    const { data: t } = await admin.from("porch_threads").select("last_at").eq("id", m.thread_id).maybeSingle();
    if (t && t.last_at === m.created_at) await admin.from("porch_threads").update({ last_preview: "Unsent a message" }).eq("id", m.thread_id);
    return json({ ok: true });
  }

  /* CALLS (1 Oct 2026): hands a phone the list of servers it uses to reach the other phone.
     With the Cloudflare relay keys set (CF_TURN_KEY_ID, CF_TURN_KEY_API_TOKEN) that includes
     the relay, good for one hour. Without them, calls still work whenever two phones can
     reach each other directly. The keys never leave the server. */
  if (b.action === "call_ice") {
    const fallback = [{ urls: ["stun:stun.cloudflare.com:3478"] }];
    const kid = Deno.env.get("CF_TURN_KEY_ID"), ktok = Deno.env.get("CF_TURN_KEY_API_TOKEN");
    if (!kid || !ktok) return json({ ok: true, iceServers: fallback, relay: false });
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${kid}/credentials/generate-ice-servers`, {
        method: "POST", headers: { Authorization: "Bearer " + ktok, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 3600 }),
      });
      if (!r.ok) return json({ ok: true, iceServers: fallback, relay: false });
      const j = await r.json();
      // browsers block port 53, and waiting on it slows a call down
      const servers = (j.iceServers || []).map((x: any) => ({ ...x, urls: [].concat(x.urls || []).filter((u: string) => !/:53(\?|$)/.test(u)) }))
        .filter((x: any) => x.urls.length);
      return json({ ok: true, iceServers: servers.length ? servers : fallback, relay: true });
    } catch { return json({ ok: true, iceServers: fallback, relay: false }); }
  }

  /* GROUP CHATS IN MESSAGES (1 Oct 2026, Mike: friends only, capped at 12). Same checks as a
     one-on-one message. Who's in a chat is decided by the database (porch_22_group_chats.sql).
     gdm_send { chat_id, body?, photos?, sure? } / gdm_unsend { id } */
  if (b.action === "gdm_send") {
    const chatId = String(b.chat_id || "");
    if (!/^[0-9a-f-]{36}$/i.test(chatId)) return json({ error: "That chat isn't here." }, 400);
    const { data: inChat } = await admin.rpc("porch_in_gchat", { c: chatId, u: user.id });
    if (!inChat) return json({ error: "You're not in that chat." }, 403);
    const { count: sent } = await admin.from("porch_gdm").select("id", { count: "exact", head: true })
      .eq("from_id", user.id).gt("created_at", new Date(Date.now() - 3600_000).toISOString());
    if ((sent || 0) >= 200) return json({ error: "That's a lot of messages. Take a breather and try again in a bit." }, 429);
    if (text.length > 2000) return json({ error: "That's too long." }, 400);
    const photos: string[] = Array.isArray(b.photos) ? b.photos.slice(0, 4) : [];
    if (!text && !photos.length) return json({ error: "Say something first." }, 400);
    if (SLURS.test(text)) return json({ error: "That has a slur in it, so it wasn't sent." }, 400);
    if (THREAT.test(text)) return json({ error: "That reads like a threat, so it wasn't sent." }, 400);
    const l = await checkLinks(text); if (l) return json({ error: l }, 400);
    if (!b.sure && heated(text)) return json({ pause: true });
    const paths: string[] = []; let racy = false;
    for (const p of photos) {
      const b64 = String(p).replace(/^data:image\/\w+;base64,/, "");
      let bytes: Uint8Array;
      try { bytes = decodeBase64(b64); } catch { return json({ error: "That photo couldn't be read." }, 400); }
      const ck = await dmPhoto(bytes, b64, !!b.faces_ok); if (ck.error) return json({ error: ck.error, need: ck.need }, 400);
      racy = racy || !!ck.racy;
      const path = chatId + "/" + crypto.randomUUID() + ".jpg";
      const { error: upErr } = await admin.storage.from("porch-dm").upload(path, bytes, { contentType: "image/jpeg" });
      if (upErr) return json({ error: "The photo didn't send. Try again." }, 500);
      paths.push(path);
    }
    const { data: msg, error } = await admin.from("porch_gdm")
      .insert({ chat_id: chatId, from_id: user.id, body: text || null, photo_paths: paths, racy }).select("*").single();
    if (error) return json({ error: "That didn't go through. Try again." }, 500);
    const preview = text ? text.replace(/\s+/g, " ").slice(0, 90) : paths.length > 1 ? "Sent " + paths.length + " photos" : "Sent a photo";
    await admin.from("porch_gchats").update({ last_at: msg.created_at, last_from: user.id, last_preview: preview }).eq("id", chatId);
    await admin.from("porch_gchat_members").update({ read_at: msg.created_at }).eq("chat_id", chatId).eq("user_id", user.id);
    return json({ ok: true, message: msg, care: CARE.test(text) });
  }
  if (b.action === "gdm_unsend") {
    const { data: m } = await admin.from("porch_gdm").select("id, from_id, chat_id, photo_paths, created_at").eq("id", b.id).maybeSingle();
    if (!m || m.from_id !== user.id) return json({ error: "You can only unsend your own." }, 403);
    if (m.photo_paths?.length) await admin.storage.from("porch-dm").remove(m.photo_paths);
    await admin.from("porch_gdm").update({ unsent_at: new Date().toISOString(), body: null, photo_paths: [], racy: false }).eq("id", m.id);
    const { data: c } = await admin.from("porch_gchats").select("last_at").eq("id", m.chat_id).maybeSingle();
    if (c && c.last_at === m.created_at) await admin.from("porch_gchats").update({ last_preview: "Unsent a message" }).eq("id", m.chat_id);
    return json({ ok: true });
  }

  /* EDIT your own share or comment: same checks as a new one, stamped "edited" */
  if (b.action === "edit") {
    const isPost = !!b.post_id;
    const table = isPost ? "porch_posts" : "porch_comments";
    const id = b.post_id || b.comment_id;
    const { data: row } = await admin.from(table).select(isPost ? "user_id, hidden_at, photo_paths, card_style, reshare_of, need" : "user_id, hidden_at, body").eq("id", id).maybeSingle();
    if (!row || (row as any).hidden_at) return json({ error: "That's gone." }, 404);
    /* v4.22: a comment's picture stays put on an edit; only the words change, and nobody can type a [pic:] */
    const cpicKeep = !isPost ? ((String((row as any).body || "").match(/\[pic:[^\]]*\]\s*$/) || [""])[0]) : "";
    if ((row as any).user_id !== user.id) return json({ error: "You can only edit your own." }, 403);
    /* PHOTOS CAN CHANGE ON AN EDIT (v223, 7 Oct 2026, Mike: "went to edit, didn't find add more photos like
       expected"). { photos: [...] } is the whole list, in order: a path the share already has is kept, a new
       picture (a data: URL) is checked and stored the same as on a new share. Leave photos out and they are
       not touched. Not for a reshare, a Spin, or a coin share -- those are not the person's own pictures. */
    const had: string[] = isPost ? ((row as any).photo_paths || []) : [];
    const photosEditable = isPost && !(row as any).reshare_of && (row as any).need !== "moment" && !had.some((p) => String(p).startsWith("/"));
    const wanted: unknown[] | null = photosEditable && Array.isArray(b.photos) ? b.photos.slice(0, 4) : null;
    if (wanted && wanted.some((p) => typeof p !== "string" || !(had.includes(p as string) || /^data:image\/\w+;base64,/.test(p as string)))) return json({ error: "That photo couldn't be read." }, 400);
    if (!isPost) text = text.replace(/\[pic:[^\]]*\]/g, "").trim();
    const hasPhotos = wanted ? wanted.length > 0 : (had.length > 0 || !!cpicKeep);
    if (!text && !hasPhotos) return json({ error: "Say something first." }, 400);
    if (text.length > (isPost ? 2000 : 1000)) return json({ error: "That's too long." }, 400);
    if (isPost && (row as any).card_style != null && !hasPhotos && text.length > 150) return json({ error: "Sayings are 150 characters or less." }, 400);
    const w = checkWords(text); if (w) return json({ error: w }, 400);
    const l = await checkLinks(text); if (l) return json({ error: l }, 400);
    if (!b.sure && heated(text)) return json({ pause: true });
    const edited_at = new Date().toISOString();
    const change: Record<string, unknown> = { body: (cpicKeep ? (text ? text + "\n" : "") + cpicKeep : text) || null, edited_at };
    if (isPost && b.need != null) {
      if (!["talk", "experience", "strength", "hope", "question"].includes(String(b.need))) return json({ error: "Pick what you need." }, 400);
      change.need = String(b.need);
    }
    if (isPost && (row as any).card_style != null && Number.isInteger(b.card_style)) change.card_style = Math.max(0, Math.min(23, b.card_style));
    /* the group tag can be changed or taken off when editing (tag_group: "" takes it off) */
    if (isPost && "tag_group" in b) {
      if (!b.tag_group) change.tag_group_id = null;
      else {
        const tg = await tagGroupOk(b.tag_group, user.id);
        if (!tg) return json({ error: "You can only tag an open group you're in." }, 400);
        change.tag_group_id = tg;
      }
    }
    /* the new pictures, last, so nothing is uploaded for an edit that was going to be refused anyway */
    const fresh: string[] = [];
    let paths: string[] | null = null;
    if (wanted) {
      paths = [];
      for (const p of wanted as string[]) {
        if (had.includes(p)) { paths.push(p); continue; }
        const b64 = p.replace(/^data:image\/\w+;base64,/, "");
        let bytes: Uint8Array;
        try { bytes = decodeBase64(b64); } catch { if (fresh.length) await admin.storage.from("porch").remove(fresh); return json({ error: "That photo couldn't be read." }, 400); }
        const bad = await photoOk(bytes, b64, !!b.faces_ok);
        if (bad) { if (fresh.length) await admin.storage.from("porch").remove(fresh); return bad === NEED_FACES ? json({ error: FACES_MSG, need: "faces" }, 400) : json({ error: bad }, 400); }
        const path = await storePhoto(user.id, bytes);
        if (!path) { if (fresh.length) await admin.storage.from("porch").remove(fresh); return json({ error: "The photo didn't upload. Try again." }, 500); }
        fresh.push(path); paths.push(path);
      }
      change.photo_paths = paths;
      if (paths.length) change.card_style = null;          /* a share with a picture is not a card */
    }
    if (isPost && !hasPhotos) change.link_preview = await previewFor(text);
    else if (isPost && wanted) change.link_preview = null;
    const { error } = await admin.from(table).update(change).eq("id", id).eq("user_id", user.id);
    if (error) { if (fresh.length) await admin.storage.from("porch").remove(fresh); return json({ error: "That didn't save. Try again." }, 500); }
    /* pictures they took off come off the server too */
    if (paths) { const gone = had.filter((p) => !paths!.includes(p) && p.startsWith(user.id + "/")); if (gone.length) { try { await admin.storage.from("porch").remove(gone); } catch { /* best effort */ } } }
    return json({ ok: true, edited_at, link_preview: change.link_preview ?? null, care: CARE.test(text), ...(paths ? { photo_paths: paths } : {}) });
  }

  /* TAKE A COMMENT OFF YOUR OWN SHARE (v225, 7 Oct 2026, Mike: "does the user have the ability to hide or
     delete comments on their posts" -> "Take it off"). Whoever made the share can take anybody's comment off
     it. Replies under that comment go with it. Nobody is told. { action: "take_off", comment_id } */
  if (b.action === "take_off") {
    const { data: c } = await admin.from("porch_comments").select("id, post_id").eq("id", b.comment_id).maybeSingle();
    if (!c) return json({ error: "That's gone." }, 404);
    const { data: p } = await admin.from("porch_posts").select("user_id").eq("id", (c as any).post_id).maybeSingle();
    if (!p || (p as any).user_id !== user.id) return json({ error: "You can only do that on your own share." }, 403);
    const now = new Date().toISOString();
    const { error } = await admin.from("porch_comments").update({ hidden_at: now, held_at: null }).eq("id", (c as any).id);
    if (error) return json({ error: "Couldn't take it off." }, 500);
    await admin.from("porch_comments").update({ hidden_at: now }).eq("parent_id", (c as any).id).is("hidden_at", null);
    return json({ ok: true });
  }

  if (b.action === "remove") {
    const table = b.post_id ? "porch_posts" : "porch_comments";
    const id = b.post_id || b.comment_id;
    /* your own, or (a share) one somebody wrote on YOUR page (porch_74): either of you can take it down */
    let q = admin.from(table).update({ hidden_at: new Date().toISOString() }).eq("id", id);
    q = b.post_id ? q.or("user_id.eq." + user.id + ",wall_of.eq." + user.id) : q.eq("user_id", user.id);
    const { data: gone, error } = await q.select(b.post_id ? "photo_paths" : "id");
    if (error) return json({ error: "Couldn't remove it." }, 500);
    if (b.post_id && gone?.[0]) await dropPhotos((gone[0] as any).photo_paths || []);
    return json({ ok: true });
  }

  /* SCAN (1 Oct 2026): before a photo goes anywhere, the app sends it here and gets back
     where the faces are (as fractions of the picture, for the boxes), plus whether it
     would be stopped for nudity or gore. Nothing is kept. { action: "scan", photo, where } */
  /* the preview card while they are still writing (v183): the same safety check and the same card a post gets */
  /* a Facebook reel post of mine that has no picture on its card yet (the first ones didn't get one): get it now */
  if (b.action === "fb_pic") {
    const pid = String(b.id || "");
    if (!/^[0-9a-f-]{36}$/.test(pid)) return json({ ok: false });
    const { data: fp } = await admin.from("porch_posts").select("id, user_id, link_preview").eq("id", pid).maybeSingle();
    const lp = fp?.link_preview as Record<string, unknown> | null;
    const rid = String(lp?.url || "").match(/^https:\/\/www\.facebook\.com\/reel\/(\d{6,})\/?$/)?.[1];
    if (!fp || fp.user_id !== user.id || !lp || !rid) return json({ ok: false });
    if (lp.image) return json({ ok: true, image: lp.image });
    const again = await fbReel(new URL("https://www.facebook.com/reel/" + rid));
    if (!again?.image) return json({ ok: false });
    await admin.from("porch_posts").update({ link_preview: { ...lp, image: again.image } }).eq("id", pid);
    return json({ ok: true, image: again.image });
  }
  if (b.action === "link_preview") {
    const bad = await checkLinks(text);
    if (bad) return json({ ok: true, preview: null, blocked: bad, why: linkWhy || undefined });
    return json({ ok: true, preview: await previewFor(text) });
  }
  if (b.action === "scan") {
    if (!VISION) return json({ error: "Photos aren't switched on yet." }, 503);
    const b64 = String(b.photo || "").replace(/^data:image\/\w+;base64,/, "");
    let bytes: Uint8Array;
    try { bytes = decodeBase64(b64); } catch { return json({ error: "That photo couldn't be read." }, 400); }
    if (bytes.length > 3 * 1024 * 1024) return json({ error: "That photo is too big." }, 400);
    try {
      const r = await fetch("https://vision.googleapis.com/v1/images:annotate?key=" + encodeURIComponent(VISION), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requests: [{ image: { content: b64 }, features: CHECKS }] }),
      });
      const res = (await r.json())?.responses?.[0], s = res?.safeSearchAnnotation;
      if (!s) return json({ error: "Photos can't be checked right now. Try again in a minute." }, 503);
      const dm = b.where === "dm";
      let bad = "";
      if ((LEVEL[s.adult] || 0) >= LEVEL.VERY_LIKELY) bad = dm ? "Full nudity can't be sent on Recovery Misfits." : "That photo isn't allowed on the Porch.";   /* same line for the Porch and for messages now; racy alone never blocks (7 Oct 2026) */
      else if ((LEVEL[s.violence] || 0) >= LEVEL.VERY_LIKELY) bad = "That photo is too graphic for the Porch.";
      // where the faces are, as fractions of the picture's own size
      const W = Number(b.w) || 0, H = Number(b.h) || 0;
      const faces = goodFaces(res).map((f: any) => {
        const v = (f.fdBoundingPoly?.vertices || f.boundingPoly?.vertices || []).map((p: any) => ({ x: Number(p.x) || 0, y: Number(p.y) || 0 }));
        if (!v.length || !W || !H) return null;
        const xs = v.map((p: any) => p.x), ys = v.map((p: any) => p.y);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys);
        return { x: x0 / W, y: y0 / H, w: (x1 - x0) / W, h: (y1 - y0) / H };
      }).filter(Boolean);
      return json({ ok: true, faces, count: goodFaces(res).length, bad: bad || null });
    } catch { return json({ error: "Photos can't be checked right now. Try again in a minute." }, 503); }
  }

  if (b.action === "picture") {
    const slot = b.slot === "cover" ? "cover_path" : "avatar_path";
    const b64 = String(b.photo || "").replace(/^data:image\/\w+;base64,/, "");
    let bytes: Uint8Array;
    try { bytes = decodeBase64(b64); } catch { return json({ error: "That photo couldn't be read." }, 400); }
    const bad = await photoOk(bytes, b64, !!b.faces_ok);
    if (bad === NEED_FACES) return json({ error: FACES_MSG, need: "faces" }, 400);
    if (bad) return json({ error: bad }, 400);
    const path = await storePhoto(user.id, bytes); if (!path) return json({ error: "The photo didn't upload. Try again." }, 500);
    const old = (me as any)[slot];
    await admin.from("porch_members").update({ [slot]: path }).eq("user_id", user.id);
    if (old) await dropPhotos([old]);
    return json({ ok: true, path });
  }

  /* GROUP PICTURES (4 Oct 2026): a group's picture or banner. Its two keepers only. */
  if (b.action === "group_picture") {
    const gid = String(b.group || "");
    if (!/^[0-9a-f-]{36}$/i.test(gid)) return json({ error: "That group isn't here." }, 400);
    const { data: g } = await admin.from("porch_groups").select("id, keeper_id, cokeeper_id, status, avatar_path, cover_path").eq("id", gid).maybeSingle();
    if (!g || g.status !== "open") return json({ error: "That group isn't open." }, 404);
    const ok = g.keeper_id === user.id || g.cokeeper_id === user.id;      // the two keepers only, not moderators (4 Oct 2026)
    if (!ok) return json({ error: "Only the group's keepers can change that." }, 403);
    const slot = b.slot === "cover" ? "cover_path" : "avatar_path";
    const b64 = String(b.photo || "").replace(/^data:image\/\w+;base64,/, "");
    let bytes: Uint8Array;
    try { bytes = decodeBase64(b64); } catch { return json({ error: "That photo couldn't be read." }, 400); }
    const bad = await photoOk(bytes, b64, !!b.faces_ok);
    if (bad === NEED_FACES) return json({ error: FACES_MSG, need: "faces" }, 400);
    if (bad) return json({ error: bad }, 400);
    const path = await storePhoto(user.id, bytes); if (!path) return json({ error: "The photo didn't upload. Try again." }, 500);
    const old = (g as any)[slot];
    await admin.from("porch_groups").update({ [slot]: path }).eq("id", gid);
    if (old) await dropPhotos([old]);
    return json({ ok: true, path });
  }

  return json({ error: "Unknown action" }, 400);
});
