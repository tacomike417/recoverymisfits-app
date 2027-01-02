/* crew-talk-load (1 Jan 2027): loads the crew's written comments and replies into fos_queue.
 * They live in the repo as JSON (fellowship/crew-jan/comments-<tag>.json): [{ref, kind, handle, due, body, ref_parent}].
 * POST {"tag":"jan","chapter":"jan27"}. A ref that is already in the queue is left alone, so it is safe to call again.
 * Nothing goes public here. fos_tick posts each row when it's due. */
import { createClient } from "jsr:@supabase/supabase-js@2";
const REL = "https://raw.githubusercontent.com/tacomike417/recoverymisfits-app/main/fellowship/crew-jan/";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const J = (d: unknown) => new Response(JSON.stringify(d), { headers: { "Content-Type": "application/json" } });
const CREW = ["wildbill", "doc", "lois", "sisteriggy", "silky", "ebster", "aa3", "godsquad", "jaywalker"];

Deno.serve(async (req) => {
  let tag = "jan", chapter = "jan27";
  try { const b = await req.json(); if (/^[a-z0-9-]{1,20}$/.test(b?.tag || "")) tag = b.tag; if (/^[a-z0-9-]{1,20}$/.test(b?.chapter || "")) chapter = b.chapter; } catch { /* defaults */ }
  const f = await fetch(`${REL}comments-${tag}.json?t=${Date.now()}`);
  if (!f.ok) return J({ error: `file ${f.status}` });
  const rows = await f.json();
  if (!Array.isArray(rows)) return J({ error: "not a list" });
  const good = rows.filter((r: any) => r && typeof r.ref === "string" && (r.kind === "comment" || r.kind === "reply") && CREW.includes(r.handle)
    && typeof r.body === "string" && r.body.length > 0 && r.body.length <= 600 && typeof r.ref_parent === "string" && !isNaN(Date.parse(r.due)));
  const have = new Set<string>();
  for (let i = 0; i < good.length; i += 200) {
    const { data } = await admin.from("fos_queue").select("ref").in("ref", good.slice(i, i + 200).map((r: any) => r.ref));
    (data || []).forEach((x: any) => have.add(x.ref));
  }
  const add = good.filter((r: any) => !have.has(r.ref)).map((r: any) => ({ chapter, ref: r.ref, kind: r.kind, handle: r.handle, due: r.due, body: r.body, ref_parent: r.ref_parent, status: "waiting" }));
  let added = 0; const errs: string[] = [];
  for (let i = 0; i < add.length; i += 200) {
    const { error } = await admin.from("fos_queue").insert(add.slice(i, i + 200));
    if (error) errs.push(error.message); else added += Math.min(200, add.length - i);
  }
  return J({ in_file: rows.length, good: good.length, already: have.size, added, errs });
});
