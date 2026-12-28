/* jc-load (28 Dec 2026): loads Joe & Charlie's ready-made Spin videos into Bunny Stream for porch_jc_parts.
 * Each part's mp4 sits on a temporary repo branch "jc-spins-<tag>" as "jc-part-NNN.mp4" (public, then removed).
 * POST {} (no body needed):
 *   - a part with no video_guid: ask Bunny to fetch its mp4 from the release, then find the new video's guid
 *   - a part with a guid but no resolutions yet: read Bunny; once encoded (status 4) store length + resolutions
 * Only touches porch_jc_parts rows that aren't posted yet. Nothing goes public here (porch_jc_tick does that at 8 AM).
 * Secrets: BUNNY_STREAM_KEY, BUNNY_STREAM_LIBRARY (already set for spins). */
import { createClient } from "jsr:@supabase/supabase-js@2";

const KEY = Deno.env.get("BUNNY_STREAM_KEY") || "";
const LIB = Deno.env.get("BUNNY_STREAM_LIBRARY") || "";
const REL = "https://raw.githubusercontent.com/tacomike417/recoverymisfits-app/";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const bunny = (path: string, init: RequestInit = {}) =>
  fetch(`https://video.bunnycdn.com/library/${LIB}${path}`, { ...init, headers: { AccessKey: KEY, accept: "application/json", "content-type": "application/json" } });
const J = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  let tag = "jan";
  try { const b = await req.json(); if (/^[a-z0-9-]{1,20}$/.test(b?.tag || "")) tag = b.tag; } catch { /* default */ }
  const { data: rows } = await admin.from("porch_jc_parts").select("part_no, video_guid, resolutions").is("posted_at", null).order("part_no");
  const out: string[] = [];
  for (const r of rows || []) {
    const title = `jc-part-${String(r.part_no).padStart(3, "0")}`;
    if (!r.video_guid) {
      // already asked before? find it by title first so a second run never makes a duplicate
      let guid = "";
      const s = await bunny(`/videos?search=${title}&itemsPerPage=5`);
      if (s.ok) { const l = await s.json(); guid = (l.items || []).find((v: any) => v.title === title)?.guid || ""; }
      if (!guid) {
        const f = await bunny(`/videos/fetch`, { method: "POST", body: JSON.stringify({ url: `${REL}jc-spins-${tag}/${title}.mp4`, title }) });
        const fj = await f.json().catch(() => ({}));
        guid = fj.id || fj.guid || "";
        out.push(`${title} fetch ${f.status} ${guid || JSON.stringify(fj).slice(0, 120)}`);
      }
      if (guid) await admin.from("porch_jc_parts").update({ video_guid: guid }).eq("part_no", r.part_no);
      continue;
    }
    if (!r.resolutions) {
      const v = await bunny(`/videos/${r.video_guid}`);
      if (!v.ok) { out.push(`${title} read ${v.status}`); continue; }
      const j = await v.json();
      if (Number(j.status) === 4) {
        await admin.from("porch_jc_parts").update({ length_s: Number(j.length) || null, resolutions: String(j.availableResolutions || "") || null }).eq("part_no", r.part_no);
        out.push(`${title} ready ${j.length}s ${j.availableResolutions}`);
      } else out.push(`${title} status ${j.status} ${j.encodeProgress || 0}%`);
    }
  }
  return J({ done: out });
});
