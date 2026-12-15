/* porch_109 — PUBLIC GROUPS (v3.39, 14 Dec 2026). ALREADY APPLIED LIVE (migration "porch_109_public_groups").
   This file is the record, not a step to run.

   Mike: "make the groups public and searchable, and seo'd, and if a real member who chooses not to be public
   posts just use (anonymous) as their username".

   - Every OPEN group ("Anybody can join") can be read by anybody at recoverymisfits.org/groups/<address>
     (functions/groups/[slug].js) and is in the sitemap. "Ask to join" groups stay members only.
   - porch_group_public(slug): the group, its keepers, up to 12 member faces, the latest 30 shares with their
     last 3 comments. Anybody whose profile is not Public (or who is away) comes back as (anonymous): no name,
     no picture, no link, and their photos are left out. An @name of somebody who isn't Public becomes "a friend".
     A raw YouTube or Facebook-reel link comes out of the words (the card is the link).
   - porch_public_text(), porch_public_who(): the helpers for the above (not callable from outside).
   - porch_group_card(): "house" now means "an open group" (Google may index it).
   - porch_public_index(): the sitemap lists every open group.
*/
