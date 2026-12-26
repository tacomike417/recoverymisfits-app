/* THE STUDY PAGE'S FACEBOOK PREVIEW: /study?day=YYYY-MM-DD (v4.46, 25 Dec 2026).
 * The page itself is study.html. This only swaps the preview Facebook reads (title, words, picture)
 * for that day's card: its headline and, once the content builder makes it, the picture of the whole card
 * (porch_study.card_img). No day, a future day, or a bad day: the plain study.html preview.
 */
const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

export async function onRequestGet(ctx) {
  const url = new URL(ctx.request.url);
  const page = await ctx.env.ASSETS.fetch(new URL('/study', url));
  const day = url.searchParams.get('day') || '';
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today || !page.ok) return page;
  let s = null;
  try {
    const r = await fetch(DB + '/rest/v1/porch_study?day=eq.' + day + '&select=day,day_no,step,headline,takeaway,card_img', { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
    if (r.ok) s = (await r.json())[0] || null;
  } catch (_) {}
  if (!s) return page;
  const title = "Jaywalker's Daily Big Book Study" + (s.day_no ? ' · Day ' + s.day_no : '');
  const desc = (s.headline || s.takeaway || '') + (s.step ? ' (Step ' + s.step + ' study) ' : ' ') + 'Talk about it in the comments.';
  let html = await page.text();
  html = html
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(title) + '">')
    .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(desc) + '">')
    .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://recoverymisfits.org/study?day=' + esc(day) + '">');
  if (s.card_img) html = html.replace(/<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="' + esc(s.card_img) + '">');
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' } });
}
