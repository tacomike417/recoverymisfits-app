/* crew-swap (1 Jan 2027): swaps a re-cut video onto crew Spins that are already loaded (first use: rock music on Wild Bill's January Spins).
 * Each new video sits on a temporary repo branch "crew-spins-<tag>" as "<ref>.mp4".
 * POST {"tag":"rock","like":"bill-jan-%"}:
 *   - asks Bunny to fetch "<ref>.mp4" under the title "<ref>-<tag>" (finds it by title first, so no duplicates)
 *   - once Bunny has it encoded, points the queue row AND any Spin already posted from it at the new video
 * The old video keeps playing until the new one is ready. Safe to call again and again.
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
  let tag = "", like = "";
  try { const b = await req.json(); if (/^[a-z0-9-]{1,20}$/.test(b?.tag || "")) tag = b.tag; if (/^[a-z0-9%-]{3,30}$/.test(b?.like || "")) like = b.like; } catch { /* none */ }
  if (!tag || !like) return J({ error: "tag and like needed" });
  const { data: rows } = await admin.from("fos_queue").select("id, ref, video_guid").eq("kind", "spin").like("ref", like).order("due");
  const out: string[] = []; let swapped = 0, waiting = 0;
  for (const r of rows || []) {
    const title = `${r.ref}-${tag}`;
    let guid = "";
    const s = await bunny(`/videos?search=${encodeURIComponent(title)}&itemsPerPage=5`);
    if (s.ok) { const l = await s.json(); guid = (l.items || []).find((v: any) => v.title === title)?.guid || ""; }
    if (!guid) {
      const f = await bunny(`/videos/fetch`, { method: "POST", body: JSON.stringify({ url: `${REL}crew-spins-${tag}/${r.ref}.mp4`, title }) });
      const fj = await f.json().catch(() => ({}));
      out.push(`${r.ref} fetch ${f.status} ${fj.id || fj.guid || JSON.stringify(fj).slice(0, 100)}`);
      waiting++; continue;
    }
    if (guid === r.video_guid) { swapped++; continue; }
    const v = await bunny(`/videos/${guid}`);
    if (!v.ok) { out.push(`${r.ref} read ${v.status}`); waiting++; continue; }
    const j = await v.json();
    if (Number(j.status) !== 4) { out.push(`${r.ref} status ${j.status} ${j.encodeProgress || 0}%`); waiting++; continue; }
    const set = { video_guid: guid, length_s: Number(j.length) || null, resolutions: String(j.availableResolutions || "") || null };
    if (r.video_guid) await admin.from("porch_spins").update(set).eq("video_guid", r.video_guid);
    await admin.from("fos_queue").update(set).eq("id", r.id);
    out.push(`${r.ref} swapped ${j.length}s ${j.availableResolutions}`); swapped++;
  }
  return J({ rows: (rows || []).length, swapped, waiting, done: out });
});
