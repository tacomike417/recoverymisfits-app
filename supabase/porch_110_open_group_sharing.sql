/* porch_110 — SHARING FROM OPEN GROUPS (v3.40, 15 Dec 2026). ALREADY APPLIED LIVE (migration "porch_110_open_group_sharing").
   This file is the record, not a step to run.

   Mike on Tape Traders: "share to porch, facebook, send". A share in an OPEN group ("Anybody can join") now gets
   Reshare, Facebook and Send, like any Porch share. "Ask to join" groups keep Send only.
   - porch_group_readable(g, u): in the group, OR signed in and the group is open. Used by porch_post_ok() and the
     two read policies on porch_posts, so a reshared open-group share shows for anybody on the Porch.
   - porch_post_card(): an open-group share by a Public poster gets its own page (/p/<id>) for Facebook's preview.
     Facebook stays grayed out in the app when the poster isn't Public.
   - porch_public_text() trims leading/trailing newlines too.
*/
