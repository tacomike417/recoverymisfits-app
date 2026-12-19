-- porch_127_reaction_notes.sql  (RECORD ONLY - applied live 19 Dec 2026)
-- Mike: Funny / Hug / Been there "don't work". Each tap failed: the reaction's notification trigger wrote kind
-- 'laugh' or 'hug' into porch_notes, whose check didn't allow them, so the whole tap was rolled back.
alter table porch_notes drop constraint porch_notes_kind_check;
alter table porch_notes add constraint porch_notes_kind_check check (kind = any (array['comment','reply','proud','metoo','laugh','hug','mention','follow','report','friend_request','friend_accept','respin','comment_love','group_cokeeper','group_review','group_open','group_declined','group_ask','group_in','group_quiet','group_closed','reshare','wall']));
