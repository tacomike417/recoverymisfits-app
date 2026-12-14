/* THE HOUSE QUEUE (12 Dec 2026, Mike: "open accounts ... and schedule these posts").
 * Any house account can have posts waiting in porch_house_queue (supabase/porch_87_house_queue.sql),
 * each with its own day and time. A timer knocks every hour at :02 and this puts up whatever is due.
 * A post more than 2 days late is marked 'missed' and left alone, so a stopped timer never dumps a
 * pile of old posts at once. Members never see the list, only the posts.
 * It takes nothing in, so it is safe that anybody can knock.
 *
 * INTO A GROUP (v3.34, 14 Dec 2026, Mike: an Ohio Peer Supporters group on Recovery Misfits, filled with
 * our news, CEUs and webinars). A queue row with group_id goes up inside that group
 * (supabase/porch_103_queue_groups.sql), and the group's last_share_at moves so it never looks quiet.
 *
 * Deploy:
 *   npx supabase functions deploy porch-queue --no-verify-jwt --project-ref rlytvfehbglsjfvprtbp
 */
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } });
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });

async function houseQueue() {
  const now = Date.now();
  const { data: due, error } = await admin.from("porch_house_queue").select("*")
    .eq("status", "waiting").lte("post_at", new Date(now).toISOString()).order("post_at", { ascending: true }).limit(20);
  if (error) return { posted: 0, error: error.message };
  const { count } = await admin.from("porch_house_queue").select("id", { count: "exact", head: true }).eq("status", "waiting");
  const out: any = { posted: 0, handles: [] as string[], waiting: count };
  const ids = new Map<string, string>();
  for (const row of due || []) {
    if (now - Date.parse(row.post_at) > 48 * 3600 * 1000) {
      await admin.from("porch_house_queue").update({ status: "missed" }).eq("id", row.id);
      out.missed = (out.missed || 0) + 1; continue;
    }
    let uid = ids.get(row.handle);
    if (!uid) {
      const { data: m } = await admin.from("porch_members").select("user_id").eq("handle", row.handle).maybeSingle();
      if (!m) { out.why = row.handle + " is not on the Porch yet"; continue; }
      uid = String(m.user_id); ids.set(row.handle, uid);
    }
    /* claim it first, so two knocks at once can't both post it */
    const { data: got } = await admin.from("porch_house_queue").update({ status: "posted", posted_at: new Date().toISOString() })
      .eq("id", row.id).eq("status", "waiting").select("id");
    if (!got || !got.length) continue;
    const photos: string[] = row.photo_paths || [];
    const body = String(row.body || "");
    const { data: post, error: e2 } = await admin.from("porch_posts").insert({
      user_id: uid, need: "talk", body: body || null, photo_paths: photos,
      card_style: Number.isInteger(row.card_style) && !photos.length && body.length <= 200 ? row.card_style : null,
      ...(row.group_id ? { group_id: row.group_id } : {}),
    }).select("id").single();
    if (e2 || !post) { await admin.from("porch_house_queue").update({ status: "waiting", posted_at: null }).eq("id", row.id); out.error = e2 ? e2.message : "no share"; break; }
    await admin.from("porch_house_queue").update({ post_id: post.id }).eq("id", row.id);
    if (row.group_id) await admin.from("porch_groups").update({ last_share_at: new Date().toISOString(), warned_at: null }).eq("id", row.group_id);
    out.posted++; out.handles.push(row.handle);
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  try { return json({ ok: true, ...(await houseQueue()) }); }
  catch (e) { return json({ ok: false, error: String((e as Error).message || e) }, 500); }
});
