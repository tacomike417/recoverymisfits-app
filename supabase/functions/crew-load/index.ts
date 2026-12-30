/* crew-load (30 Dec 2026): loads the crew's ready-made Spin videos (Wild Bill's daily reels) into Bunny Stream
 * for fos_queue rows with kind = 'spin'. Same idea as jc-load.
 * Each video sits on a temporary repo branch "crew-spins-<tag>" as "<ref>.mp4" (public, then removed).
 * POST {"tag":"jan"}:
 *   - a spin row with no video_guid: ask Bunny to fetch its mp4, then store the new guid (finds it by title first, so no duplicates)
 *   - a spin row with a guid but no resolutions yet: read Bunny; once encoded (status 4) store length + resolutions
 * Nothing goes public here. fos_tick posts the row when it's due.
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
  const { data: rows } = await admin.from("fos_queue").select("id, ref, video_guid, resolutions").eq("kind", "spin").eq("status", "waiting").order("due");
  const out: string[] = [];
  for (const r of rows || []) {
    const title = r.ref;
    if (!r.video_guid) {
      let guid = "";
      const s = await bunny(`/videos?search=${encodeURIComponent(title)}&itemsPerPage=5`);
      if (s.ok) { const l = await s.json(); guid = (l.items || []).find((v: any) => v.title === title)?.guid || ""; }
      if (!guid) {
        const f = await bunny(`/videos/fetch`, { method: "POST", body: JSON.stringify({ url: `${REL}crew-spins-${tag}/${title}.mp4`, title }) });
        const fj = await f.json().catch(() => ({}));
        guid = fj.id || fj.guid || "";
        out.push(`${title} fetch ${f.status} ${guid || JSON.stringify(fj).slice(0, 120)}`);
      }
      if (guid) await admin.from("fos_queue").update({ video_guid: guid }).eq("id", r.id);
      continue;
    }
    if (!r.resolutions) {
      const v = await bunny(`/videos/${r.video_guid}`);
      if (!v.ok) { out.push(`${title} read ${v.status}`); continue; }
      const j = await v.json();
      if (Number(j.status) === 4) {
        await admin.from("fos_queue").update({ length_s: Number(j.length) || null, resolutions: String(j.availableResolutions || "") || null }).eq("id", r.id);
        out.push(`${title} ready ${j.length}s ${j.availableResolutions}`);
      } else out.push(`${title} status ${j.status} ${j.encodeProgress || 0}%`);
    }
  }
  return J({ done: out });
});
