/* ===========================================================================
   THE ACCOUNT — anonymous, and only as much of one as this app needs.

   8 DEC 2026: THIS CHANGED. Mike: "when i first made it i made it with the ideal of
   myself and my anonymity it turns out i was being too restrictive ... we need to be able
   to get a hold of people." New accounts sign in with Google, an emailed code or the
   phone's lock, and keep a real email (see THE NEW WAY IN near the bottom). What follows
   is how the original username + password accounts work, and they still do.

   WHAT IT IS. A name somebody made up and a password. No email, no phone
   number, no real name, nothing recoverable. The row on the server says
   "mike417" and holds a blob of their settings, and that is the entire
   extent of what this app knows about anybody.

   WHAT IT IS FOR. A sober date and a reading stack are the two things
   somebody would be upset to lose and would have to rebuild by hand. Phones
   get replaced, site data gets cleared, and on an iPhone the app you install
   cannot see what Safari stored. An account is the only thing that survives
   all three.

   WHAT IT DELIBERATELY IS NOT. There is no password reset, because there is
   no email to send one to. That is said plainly on the sign-up screen rather
   than discovered later. It is a real trade and the person makes it with
   their eyes open.

   WHY NO SUPABASE LIBRARY. Their client is sixty-odd kilobytes and nav.js is
   on every page of this app, so it would ride along on every single load to
   do four HTTP calls. Those four calls are written out below. It also means
   one less thing on a CDN that has to be up for the app to work.

   LOCAL-FIRST, ALWAYS. Every screen in this app reads localStorage and
   always will. This file syncs a copy; it never becomes the source of
   truth. Signed out, offline, server down, account forgotten -- the app
   behaves exactly as it did before any of this existed. That is the rule
   that keeps a sync feature from ever being able to take the app down.
   ======================================================================== */
(function () {
  "use strict";

  var URL_BASE = "https://rlytvfehbglsjfvprtbp.supabase.co";
  var ANON_KEY = "sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P";

  /* The address is synthetic and undeliverable on purpose. ".invalid" is
     reserved by RFC 2606 precisely so it can never resolve to a real
     mailbox anywhere, which is the property we want: the account needs a
     unique string, not a way to reach anybody. */
  var MAIL_DOMAIN = "@rm.invalid";

  var TOKEN_KEY = "rm_account_v1";
  var SOBER_KEY = "rm_sober_date";          /* the same key nav.js uses */

  /* WHOSE DATE IS THAT.

     Signing out leaves the date on the phone on purpose -- it is still your
     date and this app does not take it off your device. But the phone alone
     cannot tell "a date somebody set before they ever made an account" from
     "a date the last account left behind", and those two want opposite
     things: the first should be adopted by a new account, the second must
     never be.

     So whenever an account writes the date, it signs it. No signature means
     nobody has claimed it and a new account may take it. A signature that
     is not yours means it is not yours, and signing in swaps the phone over
     to your own. */
  var OWNER_KEY = "rm_sober_owner";

  /* ---- what we hold on to ------------------------------------------------ */
  var session = null;                        /* {access, refresh, expires, uid, name} */
  try {
    session = JSON.parse(localStorage.getItem(TOKEN_KEY) || "null");
  } catch (e) { session = null; }

  function remember(s) {
    /* v4.58: an account coming back gets its own date back (see dropOthersDate) */
    try {
      if (s && s.uid && !localStorage.getItem("rm_sober_date")) {
        var by = JSON.parse(localStorage.getItem("rm_dates_by_uid") || "{}") || {};
        if (by[s.uid]) { Object.keys(by[s.uid]).forEach(function (k) { localStorage.setItem(k, by[s.uid][k]); }); delete by[s.uid]; localStorage.setItem("rm_dates_by_uid", JSON.stringify(by)); }
      }
    } catch (e) {}
    session = s;
    try {
      if (s) localStorage.setItem(TOKEN_KEY, JSON.stringify(s));
      else localStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
    /* the switcher's copy of this account stays fresh (see THE ACCOUNT SWITCHER below) */
    if (s && s.name) { var a = accts(); a[s.name] = { s: s, keep: (a[s.name] && a[s.name].keep) || {} }; saveAccts(a); }
  }

  /* ---- THE ACCOUNT SWITCHER (2 Oct 2026, Mike) ---------------------------
     "I need an account switcher to add accounts ... Instagram's is pretty nice.
     You just hold your finger on the account thing. It comes up, lets you
     switch right there."

     Every account that has signed in on this phone stays in a list on this
     phone (rm_accounts_v1), each with its own sign-in. Switching swaps which
     one is live and reloads the page; nobody types a password again. Signing
     in while already signed in ADDS an account instead of replacing one.

     EACH ACCOUNT KEEPS ITS OWN SOBER DATE. The date on the phone is put away
     with the account it belongs to and brought back when that account comes
     back, so a house account never wears somebody's sober time. */
  var ACCTS_KEY = "rm_accounts_v1";
  var KEEP = ["rm_sober_date", "rm_sober_owner", "rm_joined_date"];
  /* WHAT EACH ACCOUNT HAS ALREADY BEEN SHOWN (2 Oct 2026, Mike: "when I switch between
     accounts, it keeps shooting my coin notification up"). The coin and Survival Pile
     pop-ups remember the last one they showed in ONE spot on the phone, so two accounts
     with different coins each looked brand new to the other. Now each account carries
     its own, and a switch never sets one off. */
  var SHOWN = ["rm_coin_seen", "rm_pile_seen"];
  function accts() { try { return JSON.parse(localStorage.getItem(ACCTS_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveAccts(a) { try { localStorage.setItem(ACCTS_KEY, JSON.stringify(a)); } catch (e) {} }
  /* put the live account away, with the date it owns */
  function park() {
    if (!session || !session.name) return;
    var keep = {}, own = "";
    try { own = localStorage.getItem("rm_sober_owner") || ""; } catch (e) {}
    if (!own || own === session.uid) KEEP.forEach(function (k) { try { var v = localStorage.getItem(k); if (v != null) keep[k] = v; } catch (e) {} });
    SHOWN.forEach(function (k) { try { var v = localStorage.getItem(k); if (v != null) keep[k] = v; } catch (e) {} });
    var a = accts(); a[session.name] = { s: session, keep: keep }; saveAccts(a);
    /* v4.58 (26 Dec 2026, Mike: a brand-new account was "showing my old Taco-Mike account" -- his
       days and coin). Put away means OFF the phone: the next account starts clean, not wearing these. */
    KEEP.concat(SHOWN).forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    try { localStorage.setItem("rm_coin_quiet", "1"); localStorage.setItem("rm_welcome_skip", "1"); } catch (e) {}
  }
  function bring(entry) {
    KEEP.concat(SHOWN).forEach(function (k) { try { if (entry.keep && entry.keep[k] != null) localStorage.setItem(k, entry.keep[k]); else localStorage.removeItem(k); } catch (e) {} });
    /* nothing remembered for this account yet: whatever coin or card it is on gets
       marked as shown, quietly, instead of popping up because of the switch
       (coins.js reads rm_coin_quiet; assets/pile-reveal.js reads rm_welcome_skip) */
    try {
      if (!entry.keep || entry.keep.rm_coin_seen == null) localStorage.setItem("rm_coin_quiet", "1");
      if (!entry.keep || entry.keep.rm_pile_seen == null) localStorage.setItem("rm_welcome_skip", "1");
    } catch (e) {}
    remember(entry.s);
  }
  function accounts() {
    var a = accts(), cur = (session && session.name) || "";
    if (cur && !a[cur]) { a[cur] = { s: session, keep: {} }; saveAccts(a); }
    return Object.keys(a).sort(function (x, y) { return x === cur ? -1 : y === cur ? 1 : x < y ? -1 : 1; })
      .map(function (n) { return { name: n, current: n === cur }; });
  }
  function switchTo(name) {
    var t = accts()[name];
    if (!t || !t.s) return false;
    if (session && session.name === name) return true;
    park(); bring(t);
    return true;
  }
  function forget(name) { var a = accts(); delete a[name]; saveAccts(a); }

  /* ---- names -------------------------------------------------------------
     Lowercased so "Mike417" and "mike417" cannot become two accounts that
     look identical when written down. Letters, numbers, dot, dash and
     underscore -- enough to make a name, not enough to smuggle anything
     into an address. */
  function cleanName(name) {
    return String(name || "").trim().toLowerCase();
  }

  /* THE TWO THINGS PEOPLE TYPE HERE OUT OF HABIT.

     Every sign-up form they have ever filled in wanted an email, so some
     of them will put one here without thinking. A phone number is the other
     reflex. Both would be the one thing this app promises not to hold, and
     the charset rule would have caught them -- but "letters and numbers
     only" does not tell somebody WHY, and being told why is the whole point
     of this screen. So they get named, before anything else is checked. */
  function nameProblem(name) {
    var raw = String(name || "").trim();
    var n = cleanName(name);

    if (raw.indexOf("@") !== -1 || /\.(com|net|org|edu|gov|co|io|me)\b/i.test(raw)) {
      return "That's an email. Pick a username instead.";
    }
    if (/\d[\d\s().-]{6,}/.test(raw)) {
      return "Please don't use your phone number. Pick a username instead.";
    }
    if (n.length < 3) return "Your username needs at least 3 characters.";
    if (n.length > 32) return "That username is too long.";
    if (!/^[a-z0-9._-]+$/.test(n)) {
      return "Letters, numbers, dots, dashes and underscores only.";
    }
    return null;
  }

  function passwordProblem(pw) {
    if (String(pw || "").length < 8) return "Use at least 8 characters.";
    return null;
  }

  /* ---- talking to the server --------------------------------------------- */
  function post(path, body, token) {
    return fetch(URL_BASE + path, {
      method: "POST",
      headers: {
        "apikey": ANON_KEY,
        "Content-Type": "application/json",
        "Authorization": "Bearer " + (token || ANON_KEY)
      },
      body: JSON.stringify(body)
    });
  }

  function stash(json, name) {
    if (!json || !json.access_token) return null;
    var s = {
      access: json.access_token,
      refresh: json.refresh_token,
      /* a minute of slack, so we refresh slightly early rather than
         discovering the token died mid-request */
      expires: Date.now() + ((json.expires_in || 3600) - 60) * 1000,
      uid: json.user && json.user.id,
      name: name || (session && session.name) || ""
    };
    if (session && session.uid && session.uid === s.uid && session.mail) s.mail = true;   /* a refresh keeps what we know */
    /* signing in as somebody else while signed in: the first account is put away, not lost */
    if (session && session.name && s.name && session.name !== s.name) park();
    remember(s);
    return s;
  }

  /* Supabase says a lot of different things when a sign-in fails. The person
     only ever needs to know one of them, and it must not say WHICH half was
     wrong -- "no account by that name" turns this into a tool for checking
     whether somebody you know uses a recovery app. */
  function readError(json, fallback) {
    var m = (json && (json.msg || json.message || json.error_description ||
                      json.error)) || "";
    /* name_taken / "Database error saving new user": the database's wall for names
       nobody can take (supabase/porch_29_names_taken.sql). Same words as a real
       taken name, on purpose: nobody gets told there is a list. */
    if (/already registered|already exists|duplicate|name_taken|database error saving new user/i.test(m)) {
      return "That name is taken. Try another.";
    }
    if (/invalid login|invalid credentials|grant/i.test(m)) {
      return "That name or password isn't right.";
    }
    if (/password/i.test(m) && /short|least|weak/i.test(m)) {
      return "Use at least 8 characters.";
    }
    return m || fallback;
  }

  /* ---- the four calls ----------------------------------------------------- */

  async function signUp(name, password) {
    var bad = nameProblem(name) || passwordProblem(password);
    if (bad) return { ok: false, error: bad };
    /* names nobody can take (recoverymisfits, admin, slurs ...). The database refuses
       them anyway; asking first is just a faster, cleaner no. */
    try {
      var nb = await post("/rest/v1/rpc/name_blocked", { p_name: cleanName(name) });
      if (nb.ok && (await nb.json()) === true) return { ok: false, error: "That name is taken. Try another." };
    } catch (e) {}
    try {
      var res = await post("/auth/v1/signup",
        { email: cleanName(name) + MAIL_DOMAIN, password: password });
      var json = await res.json().catch(function () { return null; });
      if (!res.ok) return { ok: false, error: readError(json, "Could not create that account.") };
      /* With email confirmation off, signup hands back a session directly.
         If the project is ever switched back on, there is no session here --
         say so rather than looking like it worked. */
      if (!json || !json.access_token) {
        return { ok: false, error: "The account was made but could not be signed in. Try signing in." };
      }
      stash(json, cleanName(name));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "No connection. Try again when you have signal." };
    }
  }

  async function signIn(name, password) {
    var raw = String(name || "").trim();
    if (raw.indexOf("@") !== -1) {
      return { ok: false, error: "That's an email. Sign in with your username." };
    }
    var bad = nameProblem(name);
    /* Anything else stays deliberately vague -- see readError. */
    if (bad) return { ok: false, error: "That name or password isn't right." };
    try {
      var res = await post("/auth/v1/token?grant_type=password",
        { email: cleanName(name) + MAIL_DOMAIN, password: password });
      var json = await res.json().catch(function () { return null; });
      if (!res.ok || !json || !json.access_token) {
        /* 8 Dec 2026: an account that added a real email no longer signs in as <name>@rm.invalid.
           The rm-auth function looks the name up and tries the password against the real one. */
        var alt = await authCall({ action: "login", handle: cleanName(name), password: password });
        if (!alt.ok || !alt.session) return { ok: false, error: alt.error || readError(json, "That name or password isn't right.") };
        json = alt.session;
      }
      stash(json, cleanName(name));
      /* SIGNING IN IS NOT A MILESTONE (5 Oct 2026). If this phone has no note of the coin or the
         pile card this account is on (a private window, a new phone, cleared data), mark them
         quietly instead of popping them. coins.js reads rm_coin_quiet; pile-reveal.js reads
         rm_welcome_skip. Sign-UP never comes through here, so a new account still gets its first. */
      try {
        /* also when the notes on this phone were left by a DIFFERENT account (signed out of one, into another) */
        var who = cleanName(name), other = localStorage.getItem("rm_last_in") !== who;
        if (other || localStorage.getItem("rm_coin_seen") == null) localStorage.setItem("rm_coin_quiet", String(Date.now()));
        if (other || localStorage.getItem("rm_pile_seen") == null) localStorage.setItem("rm_welcome_skip", "1");
        localStorage.setItem("rm_last_in", who);
      } catch (e2) {}
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "No connection. Try again when you have signal." };
    }
  }

  async function refresh() {
    if (!session || !session.refresh) return false;
    try {
      var res = await post("/auth/v1/token?grant_type=refresh_token",
        { refresh_token: session.refresh });
      var json = await res.json().catch(function () { return null; });
      if (!res.ok || !json || !json.access_token) {
        /* The refresh token is dead -- signed out somewhere else, or it
           simply expired. Drop it rather than retrying forever. */
        forget(session.name);
        remember(null);
        return false;
      }
      stash(json, session.name);
      return true;
    } catch (e) {
      /* Offline is not the same as signed out. Keep the session and try
         again next time. */
      return false;
    }
  }

  async function token() {
    if (!session) return null;
    if (Date.now() < session.expires) return session.access;
    var ok = await refresh();
    return ok ? session.access : null;
  }

  /* A DELETED ACCOUNT LEAVES NOTHING ON THE PHONE (3 Oct 2026, Mike: "All record of them
     wiped"). Signing out keeps the sober date here on purpose; deleting does not. This
     clears this account's sober date, its coins and pile markers and its saved face, and
     must run BEFORE signOut so the date isn't signed and kept. */
  function wipeMine() {
    KEEP.concat(SHOWN).forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    try {
      var f = JSON.parse(localStorage.getItem("rm_faces_v1") || "{}") || {};
      if (session && session.name && f[session.name]) { delete f[session.name]; localStorage.setItem("rm_faces_v1", JSON.stringify(f)); }
    } catch (e) {}
  }

  function signOut() {
    /* SIGN THE DATE ON THE WAY OUT.

       The date stays on this phone -- signing out is "stop syncing", not
       "erase my date". But it has to leave with a signature on it, or the
       next account to be made on this phone finds an unsigned date and
       quite reasonably takes it for its own. That is exactly how a new
       account ended up wearing somebody else's sober time. */
    claimLocal();
    try { localStorage.removeItem("rm_joined_date"); } catch (e) {}   /* the Misfitversary is the account's */
    var was = (session && session.name) || "";
    remember(null);
    /* the switcher: this account leaves the list, and if another one is on this
       phone it takes over (the way Instagram does it) */
    if (was) forget(was);
    var rest = accts(), names = Object.keys(rest);
    if (names.length && rest[names[0]].s) bring(rest[names[0]]);
  }

  /* ---- the blob ----------------------------------------------------------
     One jsonb column, one row per account, and row-level security means the
     server will not hand over anybody else's even if we asked. The sober
     date lives here today; whatever the reading stack turns into drops in
     beside it with no migration and no second round of this work. */

  async function pull() {
    var t = await token();
    if (!t) return null;
    try {
      var res = await fetch(URL_BASE + "/rest/v1/profiles?select=data,updated_at",
        { headers: { "apikey": ANON_KEY, "Authorization": "Bearer " + t } });
      if (!res.ok) return null;
      var rows = await res.json();
      if (!rows || !rows.length) return null;
      return { data: rows[0].data || {}, updatedAt: rows[0].updated_at };
    } catch (e) { return null; }
  }

  async function push(data) {
    var t = await token();
    if (!t || !session.uid) return false;
    try {
      var res = await fetch(
        URL_BASE + "/rest/v1/profiles?id=eq." + encodeURIComponent(session.uid),
        {
          method: "PATCH",
          headers: {
            "apikey": ANON_KEY,
            "Content-Type": "application/json",
            "Authorization": "Bearer " + t,
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({ data: data })
        });
      return res.ok;
    } catch (e) { return false; }
  }

  /* ---- update: THE ONLY SAFE WAY TO CHANGE ONE THING ---------------------
     push() replaces the WHOLE blob. So anything that pulled a copy earlier,
     changed its one key and pushed it back later was quietly putting every
     OTHER key back the way it was when it pulled. That is exactly how the
     reading stack kept vanishing: Your Corner pulled on page load, the stack
     was saved, then opening a reading pushed Your Corner's old copy over it.

     update(fn) reads the account FRESH, hands the blob to fn to change its
     own key, and writes it straight back. Every caller goes through one
     line, one at a time, so two parts of the app saving at once cannot step
     on each other either. fn changes the blob in place (or returns a new
     one). Resolves true when it saved, false when it did not. */
  var line = Promise.resolve();
  function update(fn) {
    var run = line.then(async function () {
      var remote = await pull();
      if (!remote) return false;          /* no read, no write -- never guess */
      var data = remote.data || {};
      var next = fn(data);
      return push(next && typeof next === "object" ? next : data);
    }).catch(function () { return false; });
    line = run.then(function () {}, function () {});
    return run;
  }

  /* ---- what this app actually keeps -------------------------------------- */
  function localSettings() {
    var out = {};
    try {
      var d = localStorage.getItem(SOBER_KEY);
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) out.soberDate = d;
    } catch (e) {}
    return out;
  }

  function applySettings(data) {
    if (!data) return;
    try {
      if (data.soberDate && /^\d{4}-\d{2}-\d{2}$/.test(data.soberDate)) {
        localStorage.setItem(SOBER_KEY, data.soberDate);
        claimLocal();
      }
    } catch (e) {}
  }

  function uid() { return (session && session.uid) || ""; }

  function localOwner() {
    try { return localStorage.getItem(OWNER_KEY) || ""; } catch (e) { return ""; }
  }

  /* Unclaimed, or claimed by whoever is signed in right now. */
  function localIsMine() {
    var o = localOwner();
    return !o || o === uid();
  }

  function claimLocal() {
    try {
      if (uid()) localStorage.setItem(OWNER_KEY, uid());
    } catch (e) {}
  }

  /* Somebody else's date, on this phone. Taken off rather than shown to the
     wrong person under their own name. */
  function forgetLocal() {
    try {
      localStorage.removeItem(SOBER_KEY);
      localStorage.removeItem(OWNER_KEY);
    } catch (e) {}
  }

  /* HEAL WHAT WAS ALREADY THERE.

     Every date set before this file learned about signatures is unsigned,
     including the ones that plainly belong to somebody's account. If there
     is a session and an unsigned date sitting next to it, that date is
     theirs -- they are the only account that has touched this phone. Sign
     it now, once, so the next account cannot mistake it for unclaimed.

     Runs on every page because account.js is fetched by nav.js, and it
     costs one localStorage read when there is nothing to do. */
  /* v4.58: a phone already wearing another account's date (signed in before the fix above) gets cleaned up.
     That account still has its own copy, put away with it in the switcher. */
  (function dropOthersDate() {
    try {
      var o = localStorage.getItem(OWNER_KEY);
      if (!session || !session.uid || !o || o === session.uid) return;
      /* that account may not be in the switcher any more, so its date is kept by its id and comes back when it signs in */
      var by = JSON.parse(localStorage.getItem("rm_dates_by_uid") || "{}") || {}, keep = {};
      KEEP.concat(SHOWN).forEach(function (k) { var v = localStorage.getItem(k); if (v != null) keep[k] = v; localStorage.removeItem(k); });
      by[o] = keep; localStorage.setItem("rm_dates_by_uid", JSON.stringify(by));
      localStorage.setItem("rm_coin_quiet", "1"); localStorage.setItem("rm_welcome_skip", "1");
    } catch (e) {}
  })();
  (function healUnsignedDate() {
    try {
      if (!session || !session.uid) return;
      if (localStorage.getItem(OWNER_KEY)) return;
      var d = localStorage.getItem(SOBER_KEY);
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) claimLocal();
    } catch (e) {}
  })();

  /* ---- the switcher's sheet --------------------------------------------- */
  var swEl = null;
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); };
  var SW_CSS = "#rmAccountBtn,[data-rm-switch]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;touch-action:none}" +
    ".rm-sw{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.66);font-family:Arial,sans-serif}" +
    ".rm-sw-box{position:relative;width:100%;max-width:480px;max-height:80vh;overflow:auto;padding:10px 14px calc(18px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:#f7f1e3;color:#1b1a17;border-top:1px solid #d8ceb6}" +
    ".rm-sw-g{width:44px;height:5px;margin:2px auto 10px;border-radius:3px;background:#cfc4aa}" +
    ".rm-sw-x{position:absolute;right:8px;top:8px;width:44px;height:44px;border:0;border-radius:50%;background:none;color:#1b1a17;font-size:20px;cursor:pointer}" +
    ".rm-sw h3{margin:0 44px 8px 6px;font:800 13px Arial,sans-serif;letter-spacing:.14em;color:#8a6118}" +
    ".rm-sw-row{display:flex;align-items:center;gap:13px;width:100%;padding:10px 8px;border:0;border-radius:14px;background:none;color:#1b1a17;text-align:left;cursor:pointer;font:800 17px Arial,sans-serif}" +
    ".rm-sw-row:active{background:#efe6d0}" +
    ".rm-sw-av{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:#c9a24a;color:#1a1408;font:800 18px Arial,sans-serif}" +
    ".rm-sw-av img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".rm-sw-row small{display:block;margin-top:2px;font:500 13.5px Arial,sans-serif;color:#6e675b}" +
    ".rm-sw-row .ck{margin-left:auto;flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#e0bd6a;color:#1a1408;font-size:15px}" +
    ".rm-sw-add .rm-sw-av{background:none;border:2px dashed #b8862b;color:#8a6118;font-size:26px;font-weight:400}" +
    ".rm-sw-line{display:flex;align-items:center;gap:4px}.rm-sw-line .rm-sw-row{flex:1;min-width:0}" +
    ".rm-sw-rm{flex:none;width:44px;height:44px;border:0;background:none;display:grid;place-items:center;cursor:pointer;padding:0}" +
    ".rm-sw-rm span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#c0392b;color:#fff;font:800 13px Arial,sans-serif}" +
    ".rm-sw-who{cursor:default}.rm-sw-p{margin:6px 8px 16px;font:500 16px/1.4 Arial,sans-serif;color:#3a362e}" +
    ".rm-sw-yn{display:flex;gap:10px;padding:0 4px}.rm-sw-yn button{flex:1;height:52px;border-radius:14px;font:800 17px Arial,sans-serif;cursor:pointer}" +
    ".rm-sw-no{border:1.5px solid #b9ad92;background:none;color:#1b1a17}.rm-sw-yes{border:0;background:#c0392b;color:#fff}";
  function swCSS() { if (document.getElementById("rm-sw-css")) return; var st = document.createElement("style"); st.id = "rm-sw-css"; st.textContent = SW_CSS; document.head.appendChild(st); }
  function swShut() { if (swEl) { swEl.remove(); swEl = null; } }
  function swClose() {
    if (!swEl) return;
    if (window.PorchBack && window.PorchBack.pop && window.PorchBack.pop("switcher")) return;
    if (swEl._own) { swEl._own = false; try { history.back(); return; } catch (e) {} }
    swShut();
  }
  /* REMOVE AN ACCOUNT FROM THIS PHONE (3 Oct 2026, Mike: "that little like remove account
     thing ... a little circle that's red or an X ... then confirmation saying you sure. And
     then yes or no, all like how they do on Facebook, really simple"). It only takes the
     sign-in off this phone. The account itself is untouched. */
  function swDraw() {
    var list = accounts();
    swEl.querySelector(".rm-sw-box").innerHTML = '<div class="rm-sw-g"></div><button type="button" class="rm-sw-x" data-sw-x aria-label="Close">&#10005;</button><h3>' + (list.length ? "SWITCH ACCOUNT" : "ACCOUNTS") + "</h3>" +
      list.map(function (a) {
        return '<div class="rm-sw-line"><button type="button" class="rm-sw-row" data-sw="' + esc(a.name) + '"><span class="rm-sw-av" data-sw-av="' + esc(a.name) + '">' + esc(a.name.slice(0, 2).toUpperCase()) + '</span><span><span data-sw-nm="' + esc(a.name) + '">' + esc(a.name) + "</span>" + (a.current ? "<small>Signed in now</small>" : "") + "</span></button>" +
          '<button type="button" class="rm-sw-rm" data-sw-rm="' + esc(a.name) + '" aria-label="Remove ' + esc(a.name) + ' from this phone"><span>&#10005;</span></button></div>';
      }).join("") +
      '<button type="button" class="rm-sw-row rm-sw-add" data-sw-add><span class="rm-sw-av">+</span><span>' + (list.length ? "Add account" : "Sign in or make an account") + "</span></button>";
    paintFaces();
    return list;
  }
  function swAsk(n) {
    swEl.querySelector(".rm-sw-box").innerHTML = '<div class="rm-sw-g"></div><h3>REMOVE ACCOUNT?</h3>' +
      '<div class="rm-sw-row rm-sw-who"><span class="rm-sw-av" data-sw-av="' + esc(n) + '">' + esc(n.slice(0, 2).toUpperCase()) + '</span><span><span data-sw-nm="' + esc(n) + '">' + esc(n) + "</span></span></div>" +
      '<p class="rm-sw-p">Take this account off this phone? The account is not deleted. You can sign in again anytime.</p>' +
      '<div class="rm-sw-yn"><button type="button" class="rm-sw-no" data-sw-no>No</button><button type="button" class="rm-sw-yes" data-sw-yes="' + esc(n) + '">Yes, remove</button></div>';
    paintFaces();
  }
  function switcher() {
    if (swEl) return;
    swCSS();
    swEl = document.createElement("div"); swEl.className = "rm-sw"; swEl.setAttribute("role", "dialog"); swEl.setAttribute("aria-modal", "true"); swEl.setAttribute("aria-label", "Switch account");
    swEl.innerHTML = '<div class="rm-sw-box"></div>';
    document.body.appendChild(swEl);
    var list = swDraw();
    /* the phone's back button closes it: the Porch's own back stack there, a plain history step anywhere else */
    if (window.PorchBack && window.PorchBack.push) { var z = window.PorchBack.push("switcher", swShut); }
    else { try { history.pushState({ rmsw: 1 }, ""); swEl._own = true; window.addEventListener("popstate", function once() { window.removeEventListener("popstate", once); if (swEl) { swEl._own = false; swShut(); } }); } catch (e) {} }
    swEl.addEventListener("click", function (e) {
      if (e.target === swEl || e.target.closest("[data-sw-x]")) return swClose();
      if (e.target.closest("[data-sw-add]")) { location.href = "/account.html?add=1"; return; }
      if (e.target.closest("[data-sw-no]")) { swDraw(); return; }
      var rm = e.target.closest("[data-sw-rm]"); if (rm) { swAsk(rm.getAttribute("data-sw-rm")); return; }
      var yes = e.target.closest("[data-sw-yes]");
      if (yes) {
        var who = yes.getAttribute("data-sw-yes");
        if (session && session.name === who) { signOut(); swShut(); location.replace(session ? location.pathname : "/account.html"); return; }
        forget(who); swDraw(); return;
      }
      var r = e.target.closest("[data-sw]"); if (!r) return;
      var n = r.getAttribute("data-sw");
      if (session && session.name === n) return swClose();
      if (switchTo(n)) { swShut(); location.replace(location.pathname); }
    });
    /* faces and profile names, for the ones that are on the Porch */
    loadFaces(list.map(function (a) { return a.name; })).then(paintFaces);
  }

  /* ---- FACES (2 Oct 2026, Mike: "I have my profile picture set, but it just does not show
     down there on the rail, and it doesn't show up in the box"). Two reasons it didn't:
     the switcher asked for pictures without saying who was asking, and the Porch only
     hands a Members-only profile to somebody signed in; and the Account button only ever
     wore your picture on the Porch page. Now the pictures are asked for as the signed-in
     person, kept on the phone so they show at once, and the Account button wears yours
     on every page. */
  var FACES_KEY = "rm_faces_v1";
  function faces() { try { return JSON.parse(localStorage.getItem(FACES_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function faceURL(p) { return !p ? "" : p.charAt(0) === "/" ? p : URL_BASE + "/storage/v1/object/public/porch/" + p; }
  async function loadFaces(names) {
    names = (names || []).filter(Boolean); if (!names.length) return;
    try {
      var t = (await token()) || ANON_KEY;
      var r = await fetch(URL_BASE + "/rest/v1/porch_members?handle=in.(" + names.map(function (n) { return '"' + encodeURIComponent(n) + '"'; }).join(",") + ")&select=handle,avatar_path,real_name",
        { headers: { "apikey": ANON_KEY, "Authorization": "Bearer " + t } });
      if (!r.ok) return;
      var rows = await r.json(), f = faces();
      (rows || []).forEach(function (m) { f[m.handle] = { av: m.avatar_path || "", rn: m.real_name || "" }; });
      try { localStorage.setItem(FACES_KEY, JSON.stringify(f)); } catch (e) {}
    } catch (e) {}
  }
  function paintFaces() {
    var f = faces();
    if (swEl) Object.keys(f).forEach(function (h) {
      var av = swEl.querySelector('[data-sw-av="' + h + '"]'), nm = swEl.querySelector('[data-sw-nm="' + h + '"]');
      if (av && f[h].av) av.innerHTML = '<img src="' + esc(faceURL(f[h].av)) + '" alt="">';
      if (nm && f[h].rn) nm.textContent = f[h].rn + " \u00b7 " + h;
    });
    railFace();
  }
  /* your picture on the Account button, on every page. The Porch page draws its own
     (class "pin"), so this leaves that one alone. */
  function railFace() {
    var b = document.getElementById("rmAccountBtn"); if (!b || b.classList.contains("pin") || !session) return;
    var me = faces()[session.name], img = b.querySelector("img"); if (!img || !me || !me.av) return;
    var src = faceURL(me.av); if (img.getAttribute("data-face") === src) return;
    img.setAttribute("data-face", src); img.src = src;
    img.style.cssText = "width:28px;height:28px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1.5px #1a160e,0 0 0 3px #e0bd6a";
  }
  (function keepRailFace() {
    if (!session) return;
    var tick = function () { try { railFace(); } catch (e) {} };
    setInterval(tick, 1500); setTimeout(tick, 400);
    loadFaces([session.name]).then(tick);
  })();

  /* ---- THE ROLL-OUT (v233, 7 Oct 2026) -----------------------------------
     Mike: "the account switcher ... can work like facebooks, where you hold down and it rolls out the profile
     pics and you pick one. saves space, looks good."
     Hold the You button and the accounts on this phone roll up out of it as pills: yours at the bottom, the
     others over it, "Add account" on top. Keep your finger down, slide to one and let go; or let go first and
     tap one. Tapping the dark closes it, and so does the phone's back button.
     Taking an account OFF this phone still lives in the full sheet: the small "Manage" pill opens it. */
  var roEl = null, roHot = null;
  var RO_CSS = "#rmAccountBtn,[data-rm-switch]{touch-action:none}" +
    ".rm-ro{position:fixed;inset:0;z-index:2147483600;font-family:Arial,sans-serif;-webkit-user-select:none;user-select:none;touch-action:none}" +
    ".rm-ro-dim{position:absolute;inset:0;background:rgba(0,0,0,.6);opacity:0;transition:opacity .18s}" +
    ".rm-ro.in .rm-ro-dim{opacity:1}" +
    ".rm-ro-col{position:absolute;display:flex;flex-direction:column;align-items:flex-end;gap:10px;padding:6px}" +
    ".rm-ro-p{display:flex;align-items:center;gap:10px;max-width:78vw;padding:6px 6px 6px 16px;border:0;border-radius:999px;background:#f7f1e3;color:#1b1a17;font:700 15px Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.6);cursor:pointer;" +
      "opacity:0;transform:translateY(26px) scale(.6);transform-origin:100% 100%;transition:transform .26s cubic-bezier(.2,1.5,.35,1),opacity .16s}" +
    ".rm-ro.in .rm-ro-p{opacity:1;transform:none}" +
    ".rm-ro-p b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}" +
    ".rm-ro-p .rm-sw-av{width:44px;height:44px;font-size:15px}" +
    ".rm-ro-p.me{box-shadow:0 0 0 3px #d8b45b,0 6px 20px rgba(0,0,0,.6)}" +
    ".rm-ro-p.hot{background:#fff;transform:scale(1.07)!important}" +
    ".rm-ro-p.add .rm-sw-av{background:#e9e0cc;border:0;color:#1b1a17;font-size:24px;font-weight:400}" +
    ".rm-ro-p.mng{padding:9px 16px;background:rgba(247,241,227,.16);color:#f7f1e3;font-size:13px;box-shadow:none}" +
    ".rm-ro-tip{position:fixed;z-index:2147483500;max-width:210px;padding:10px 14px;border-radius:14px;background:#f7f1e3;color:#1b1a17;font:700 13.500px/1.3 Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.55);pointer-events:none;opacity:0;transition:opacity .25s}" +
    ".rm-ro-tip.in{opacity:1}";
  function roShut() { if (roEl) { roEl.remove(); roEl = null; roHot = null; } }
  function roClose() {
    if (!roEl) return;
    if (window.PorchBack && window.PorchBack.pop && window.PorchBack.pop("rollout")) return;
    if (roEl._own) { roEl._own = false; try { history.back(); return; } catch (e) {} }
    roShut();
  }
  function roAct(pill) {
    if (!pill) return;
    var k = pill.getAttribute("data-ro");
    if (k === "+") { location.href = "/account.html?add=1"; return; }
    if (k === "*") { roClose(); setTimeout(switcher, 260); return; }
    if (session && session.name === k) return roClose();
    if (switchTo(k)) { roShut(); location.replace(location.pathname); }
  }
  function roPaint() {
    if (!roEl) return; var f = faces();
    roEl.querySelectorAll("[data-ro-av]").forEach(function (av) { var m = f[av.getAttribute("data-ro-av")]; if (m && m.av) av.innerHTML = '<img src="' + esc(faceURL(m.av)) + '" alt="">'; });
  }
  function rollout(btn) {
    if (roEl || swEl) return;
    swCSS(); if (!document.getElementById("rm-ro-css")) { var st = document.createElement("style"); st.id = "rm-ro-css"; st.textContent = RO_CSS; document.head.appendChild(st); }
    var list = accounts(), cur = session && session.name;
    if (!list.length) return switcher();
    /* top to bottom on the screen: Manage, Add account, the others, then you (nearest your thumb) */
    var others = list.filter(function (a) { return a.name !== cur; }), mine = list.filter(function (a) { return a.name === cur; });
    var pill = function (a, i, me) { return '<button type="button" class="rm-ro-p' + (me ? " me" : "") + '" data-ro="' + esc(a.name) + '" style="transition-delay:' + (i * 40) + 'ms"><b>' + esc(a.name) + '</b><span class="rm-sw-av" data-ro-av="' + esc(a.name) + '">' + esc(a.name.slice(0, 2).toUpperCase()) + "</span></button>"; };
    var n = others.length + mine.length;
    var html = '<button type="button" class="rm-ro-p mng" data-ro="*" style="transition-delay:' + ((n + 1) * 40) + 'ms">Manage</button>' +
      '<button type="button" class="rm-ro-p add" data-ro="+" style="transition-delay:' + (n * 40) + 'ms"><b>Add account</b><span class="rm-sw-av">+</span></button>' +
      others.map(function (a, i) { return pill(a, others.length - i, false); }).join("") + mine.map(function (a) { return pill(a, 0, true); }).join("");
    roEl = document.createElement("div"); roEl.className = "rm-ro"; roEl.setAttribute("role", "dialog"); roEl.setAttribute("aria-modal", "true"); roEl.setAttribute("aria-label", "Switch account");
    roEl.innerHTML = '<div class="rm-ro-dim" data-ro-x></div><div class="rm-ro-col">' + html + "</div>";
    var r = btn && btn.getBoundingClientRect ? btn.getBoundingClientRect() : { top: innerHeight - 70, right: innerWidth - 16 };
    var col = roEl.querySelector(".rm-ro-col");
    col.style.bottom = Math.max(70, innerHeight - r.top + 12) + "px"; col.style.right = Math.max(10, innerWidth - r.right - 6) + "px";
    document.body.appendChild(roEl);
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (roEl) roEl.classList.add("in"); }); });
    if (window.PorchBack && window.PorchBack.push) { window.PorchBack.push("rollout", roShut); }
    else { try { history.pushState({ rmro: 1 }, ""); roEl._own = true; window.addEventListener("popstate", function once() { window.removeEventListener("popstate", once); if (roEl) { roEl._own = false; roShut(); } }); } catch (e) {} }
    roEl.addEventListener("click", function (e) {
      if (e.target.closest("[data-ro-x]")) return roClose();
      roAct(e.target.closest("[data-ro]"));
    });
    roPaint(); loadFaces(list.map(function (a) { return a.name; })).then(roPaint);
    try { localStorage.setItem("rm_hold_tip", "1"); } catch (e) {}
  }
  /* finger still down after the hold: slide onto a pill and let go */
  function roTrack(e) {
    if (!roEl) return;
    var t = document.elementFromPoint(e.clientX, e.clientY), pl = t && t.closest ? t.closest(".rm-ro-p") : null;
    if (pl === roHot) return;
    if (roHot) roHot.classList.remove("hot");
    roHot = pl; if (pl) { pl.classList.add("hot"); try { if (navigator.vibrate) navigator.vibrate(6); } catch (x) {} }
  }
  /* ONE TIME, when there are two or more accounts on this phone and they have never held the button:
     a small note over it, so the hold is not a secret. */
  (function holdTip() {
    try {
      if (localStorage.getItem("rm_hold_tip") || accounts().length < 2) return;
      setTimeout(function () {
        var b = document.getElementById("rmAccountBtn"); if (!b || roEl || swEl) return;
        swCSS(); if (!document.getElementById("rm-ro-css")) { var st = document.createElement("style"); st.id = "rm-ro-css"; st.textContent = RO_CSS; document.head.appendChild(st); }
        var r = b.getBoundingClientRect(), tip = document.createElement("div");
        tip.className = "rm-ro-tip"; tip.textContent = "Hold this button to switch accounts.";
        tip.style.bottom = (innerHeight - r.top + 12) + "px"; tip.style.right = Math.max(10, innerWidth - r.right - 6) + "px";
        document.body.appendChild(tip);
        requestAnimationFrame(function () { tip.classList.add("in"); });
        setTimeout(function () { tip.classList.remove("in"); setTimeout(function () { tip.remove(); }, 300); }, 6000);
        try { localStorage.setItem("rm_hold_tip", "1"); } catch (e) {}
      }, 2500);
    } catch (e) {}
  })();

  /* HOLD YOUR FINGER ON THE ACCOUNT BUTTON (the one in the bottom rail, on every
     page). Half a second and the switcher comes up; a plain tap still does what
     it always did. */
  (function holdToSwitch() {
    var SEL = "#rmAccountBtn,[data-rm-switch]", tmr = 0, x0 = 0, y0 = 0, fired = 0, down = false;
    try { swCSS(); } catch (e) {}      /* so an iPhone never shows its own link bubble on the button */
    function stop() { clearTimeout(tmr); tmr = 0; }
    document.addEventListener("pointerdown", function (e) {
      var t = e.target.closest && e.target.closest(SEL); if (!t) return;
      swCSS(); x0 = e.clientX; y0 = e.clientY; stop(); down = true;
      /* v233: the hold rolls the accounts out of the button (the full sheet is still behind "Manage") */
      tmr = setTimeout(function () { tmr = 0; fired = Date.now(); try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) {} rollout(t); }, 480);
    }, true);
    document.addEventListener("pointermove", function (e) {
      if (tmr && (Math.abs(e.clientX - x0) > 12 || Math.abs(e.clientY - y0) > 12)) stop();
      if (down && roEl) roTrack(e);
    }, true);
    document.addEventListener("pointerup", function () { if (down && roEl && roHot) { var h = roHot; roHot = null; h.classList.remove("hot"); roAct(h); } down = false; }, true);
    document.addEventListener("pointercancel", function () { down = false; if (roHot) { roHot.classList.remove("hot"); roHot = null; } }, true);
    ["pointerup", "pointercancel", "scroll"].forEach(function (ev) { document.addEventListener(ev, stop, true); });
    /* the tap that ends a long press must not also open the button */
    document.addEventListener("click", function (e) {
      if (fired && Date.now() - fired < 1200 && e.target.closest && e.target.closest(SEL)) { e.preventDefault(); e.stopPropagation(); fired = 0; }
    }, true);
    document.addEventListener("contextmenu", function (e) { if (e.target.closest && e.target.closest(SEL)) e.preventDefault(); }, true);
    /* on a desktop, holding the mouse on a link starts dragging it, which cancelled the hold */
    document.addEventListener("dragstart", function (e) { if (e.target.closest && e.target.closest(SEL)) e.preventDefault(); }, true);
  })();

  /* ---- YOUR MENU, ON EVERY PAGE (v246, 17 Oct 2026) ------------------------
     Mike: "if I'm on the today page and I click You, I'm expecting my menu to pop up, not my
     menu and take me somewhere where I didn't agree on." So the same paper sheet the Porch
     shows comes up right here, on whatever page you are on. Buttons that ARE Porch screens
     (your profile, Friends, Saved, Games) go to the Porch and open that screen on arrival --
     a trip you asked for. Sign out and Help work in place. The Porch page keeps drawing its
     own fuller menu (moderator rows and counts); this one is for everywhere else. */
  var mmEl = null;
  var MM_CSS = ".rm-mm{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.66);font-family:Arial,sans-serif}" +
    ".rm-mm-box{position:relative;width:100%;max-width:480px;max-height:84vh;overflow:auto;padding:10px 16px calc(18px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:#f7f1e3;color:#1b1a17;border-top:1px solid #d8ceb6}" +
    ".rm-mm-g{width:44px;height:5px;margin:2px auto 10px;border-radius:3px;background:#cfc4aa}" +
    ".rm-mm-x{position:absolute;right:8px;top:8px;width:44px;height:44px;border:0;border-radius:50%;background:none;color:#1b1a17;font-size:20px;cursor:pointer}" +
    ".rm-mm-head{display:flex;align-items:center;gap:8px;padding:0 38px 10px 0;border-bottom:1px solid #d8ceb6}" +
    ".rm-mm-me{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:2px 0;border:0;background:none;color:#1b1a17;text-align:left;cursor:pointer;font-family:Arial,sans-serif}" +
    ".rm-mm-av{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:#c9a24a;color:#1a1408;font:800 18px Arial,sans-serif}" +
    ".rm-mm-av img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".rm-mm-me span{min-width:0}.rm-mm-me b{display:block;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".rm-mm-me small{display:block;margin-top:2px;color:#8a6118;font:700 13px Arial,sans-serif}" +
    ".rm-mm-ic{flex:none;width:42px;height:42px;padding:0;border:1px solid #d8ceb6;border-radius:50%;background:#fffdf8;color:#1b1a17;font:800 19px Arial,sans-serif;display:grid;place-items:center;cursor:pointer}" +
    ".rm-mm-ic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".rm-mm-menu{padding-top:10px}.rm-mm-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
    ".rm-mm-menu button{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;padding:8px 10px;border:1px solid #d8ceb6;border-radius:12px;background:#fffdf8;color:#1b1a17;font:700 15px Arial,sans-serif;text-align:center;cursor:pointer}" +
    ".rm-mm-menu button:active{background:#efe6d0}.rm-mm-grid .wide{grid-column:1/-1}" +
    ".rm-mm-menu .rm-mm-games svg,.rm-mm-menu .rm-mm-go svg{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".rm-mm-lab{grid-column:1/-1;margin:8px 2px 0;font:800 12.5px Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8a6410}" +
    ".rm-mm-menu .rm-mm-join{flex-direction:column;gap:2px;margin-bottom:10px;min-height:58px;background:linear-gradient(135deg,#f3dfa0,#e0bd6a 55%,#c9973a);border-color:#c9973a;color:#1a1408;font-weight:800;font-size:17px}" +
    ".rm-mm-menu .rm-mm-join small{display:block;font:600 12.5px/1.3 Arial,sans-serif;color:#4a3a14}" +
    ".rm-mm-menu .rm-mm-board{background:#1b1a17;border-color:#1b1a17;color:#e0bd6a;font-weight:800}.rm-mm-menu .rm-mm-board svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".rm-mm-menu .rm-mm-mod{min-height:40px;font-size:13.5px;color:#6e675b}" +
    ".rm-mm-menu .rm-mm-pj,.mm-pj{display:block!important;padding:0!important;min-height:0!important;border:0!important;background:none!important;border-radius:16px;overflow:hidden}.rm-mm-pj img,.mm-pj img{display:block;width:100%;height:auto}" +
    ".rm-mm-menu .rm-mm-out{margin-top:8px;min-height:42px;background:#fbe7e2;border-color:#e2a69a;color:#a8321f;font-weight:800}";
  function mmCSS() { if (document.getElementById("rm-mm-css")) return; var st = document.createElement("style"); st.id = "rm-mm-css"; st.textContent = MM_CSS; document.head.appendChild(st); }
  function mmShut() { if (mmEl) { mmEl.remove(); mmEl = null; } }
  function mmClose() {
    if (!mmEl) return;
    if (mmEl._own) { mmEl._own = false; try { history.back(); return; } catch (e) {} }
    mmShut();
  }
  /* a Porch screen: this phone is marked beta on the way (it's still a beta, the door is visible) */
  function mmGo(q) { try { localStorage.setItem("rm_beta", "1"); } catch (e) {} location.href = "/feed/porch.html?" + q; }
  /* YOUR MENU IS THE SAME EVERYWHERE (v254, 5 Nov 2026, Mike: "the you menu is back to being different when you are
     on the daily stack page and the porch ... it needs to be the same no matter where you are on the site").
     The Porch's menu had grown rows this one didn't have (Cornerstones board, the moderator rows). Now both ask the
     server once, rm_menu_extras(), and draw the same rows in the same order. Kept on the phone so it opens complete. */
  var MMX = "rm_menu_x";
  function mmExtrasHTML(x) {
    x = x || {};
    return (x.prayers ? '<button type="button" class="wide rm-mm-pj" data-mm-href="/feed/prayer-jar.html" aria-label="Cookie\'s Prayer Jar"><img src="/assets/prayer-jar/banner.webp" alt="" width="1000" height="333"></button>' : "") +
      (x.board ? '<button type="button" class="wide rm-mm-board" data-mm-href="/feed/cornerstones.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/></svg>Cornerstones board</button>' : "") +
      (x.stats ? '<button type="button" class="wide rm-mm-board" data-mm-href="/feed/stats.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>Member stats</button>' : "") +   /* v260: tacomike417 only (porch_82) */
      (x.mod ? '<button type="button" class="rm-mm-mod" data-mm="mod=1">Reports</button><button type="button" class="rm-mm-mod" data-mm-href="/feed/share-desk.html">Share desk</button><button type="button" class="rm-mm-mod wide" data-mm-href="/feed/posters.html">My posters</button>' : "");
  }
  function mmExtrasCached() { try { var c = JSON.parse(localStorage.getItem(MMX) || "null"); return c && session && c.n === session.name ? c.x : null; } catch (e) { return null; } }
  async function mmExtras() {
    var t = await token(); if (!t) return null;
    var r = await fetch(URL_BASE + "/rest/v1/rpc/rm_menu_extras", { method: "POST", headers: { apikey: ANON_KEY, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: "{}" });
    if (!r.ok) return null;
    var x = await r.json();
    try { localStorage.setItem(MMX, JSON.stringify({ n: session.name, x: x })); } catch (e) {}
    return x;
  }
  function meMenu() {
    if (!session) { location.href = "/beta.html"; return; }
    if (mmEl) return;
    mmCSS();
    var f = faces()[session.name] || {}, n = session.name;
    var av = f.av ? '<img src="' + esc(faceURL(f.av)) + '" alt="">' : esc(n.slice(0, 2).toUpperCase());
    var onPorch = false; try { onPorch = localStorage.getItem("rm_porch_ok") === "1"; } catch (e) {}
    mmEl = document.createElement("div"); mmEl.className = "rm-mm"; mmEl.setAttribute("role", "dialog"); mmEl.setAttribute("aria-modal", "true"); mmEl.setAttribute("aria-label", "Your menu");
    mmEl.innerHTML = '<div class="rm-mm-box"><div class="rm-mm-g"></div><button type="button" class="rm-mm-x" data-mm-x aria-label="Close">&#10005;</button>' +
      '<div class="rm-mm-head"><button type="button" class="rm-mm-me" data-mm="u=me"><span class="rm-mm-av">' + av + '</span><span><b>' + esc(n) + '</b><small>See my profile &rsaquo;</small></span></button>' +
      '<button type="button" class="rm-mm-ic" data-mm="edit=1" aria-label="Edit profile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/></svg></button>' +
      '<button type="button" class="rm-mm-ic" data-mm-help aria-label="Help">?</button></div>' +
      '<div class="rm-mm-menu">' +
      (onPorch ? "" : '<button type="button" class="rm-mm-join" data-mm="join=1">Join the Porch<small>Add an email and you can share, make Spins and message</small></button>') +
      '<div class="rm-mm-grid"><button type="button" class="wide" data-mm="vis=1">Who sees my stuff &rsaquo;</button><button type="button" data-mm="friends=1">Friends</button><button type="button" data-mm="saved=1">Saved shares</button>' +
      /* v3.29 (14 Dec 2026, Mike): Today is gone, so its doors live here: Your coins, Listen, Tools, Recent memes, Find us on. Same rows as the Porch menu. */
      '<div class="rm-mm-lab">Your Corner</div><button type="button" class="wide rm-mm-go" data-mm-href="/coins.html"><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/></svg>Your coins</button>' +
      '<div class="rm-mm-lab">More</div><button type="button" class="rm-mm-games" data-mm="games=1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 7h9a5 5 0 0 1 4.8 6.4l-1 3.4a2.6 2.6 0 0 1-4.4 1.1L13.6 16h-3.2l-2.3 1.9a2.6 2.6 0 0 1-4.4-1.1l-1-3.4A5 5 0 0 1 7.5 7z"/><path d="M7.5 10.2v3.4M5.8 11.9h3.4"/></svg>Games</button>' +
      '<button type="button" class="rm-mm-go" data-mm-href="/audio.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/></svg>Listen</button><button type="button" class="rm-mm-go" data-mm-href="/tools.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5a4 4 0 0 0 5 5L11 20a2.1 2.1 0 0 1-3-3z"/><path d="M5 5l3 3"/></svg>Tools</button><button type="button" class="rm-mm-go" data-mm-href="/memes.html"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>Recent memes</button>' +
      '<span id="rm-mm-x" style="display:contents">' + mmExtrasHTML(mmExtrasCached()) + '</span>' +
      '<div class="rm-mm-lab">Find us on</div><button type="button" class="rm-mm-go" data-mm-out-href="https://www.facebook.com/recoverymisfits417"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>Facebook</button><button type="button" class="rm-mm-go" data-mm-out-href="https://www.instagram.com/recoverymisfits/"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>Instagram</button></div>' +
      '<button type="button" class="rm-mm-out" data-mm-out>Sign out</button></div></div>';
    document.body.appendChild(mmEl);
    /* the phone's back button closes it, a plain history step, same as the switcher */
    try { history.pushState({ rmmm: 1 }, ""); mmEl._own = true; window.addEventListener("popstate", function once() { window.removeEventListener("popstate", once); if (mmEl) { mmEl._own = false; mmShut(); } }); } catch (e) {}
    mmEl.addEventListener("click", function (e) {
      if (e.target === mmEl || e.target.closest("[data-mm-x]")) return mmClose();
      if (e.target.closest("[data-mm-help]")) { location.href = "/help.html"; return; }
      var hr = e.target.closest("[data-mm-href]"); if (hr) { location.href = hr.getAttribute("data-mm-href"); return; }
      var ox = e.target.closest("[data-mm-out-href]"); if (ox) { window.open(ox.getAttribute("data-mm-out-href"), "_blank", "noopener"); return; }
      if (e.target.closest("[data-mm-out]")) {
        /* same as the Porch's Sign out: another account on this phone takes over, else the sign-in door */
        signOut(); mmShut();
        location.replace(session ? location.pathname : "/account.html"); return;
      }
      var b = e.target.closest("[data-mm]"); if (b) mmGo(b.getAttribute("data-mm"));
    });
    mmExtras().then(function (x) { var slot = mmEl && mmEl.querySelector("#rm-mm-x"); if (x && slot) slot.innerHTML = mmExtrasHTML(x); }).catch(function () {});
    loadFaces([n]).then(function () { var m = faces()[n]; var a = mmEl && mmEl.querySelector(".rm-mm-av"); if (a && m && m.av && !a.querySelector("img")) a.innerHTML = '<img src="' + esc(faceURL(m.av)) + '" alt="">'; });
  }

  /* ===========================================================================
     THE NEW WAY IN (8 Dec 2026, Mike: "same log in system as ops ... we need to be able to
     get a hold of people ... have a password reset").

     Three doors, same as Ohio Peer Supporter: Google, an emailed 6-number code, and the
     phone's own lock (a passkey). The old username + password still works for everybody
     who has one.

     THE NAME IS NOT THE EMAIL ANYMORE. A Google or email account has a real address, so
     its username lives in rm_names on the server (supabase/porch_85_logins.sql) and
     rm_me() tells us what it is. A brand-new account has no name for a minute: it is held
     under PEND_KEY, out of sight of the rest of the site, until the person picks one.
     Nothing else in the app ever sees a signed-in account with no name.
     ======================================================================== */
  var PEND_KEY = "rm_account_pending";
  var FN_AUTH = URL_BASE + "/functions/v1/rm-auth";
  function pending() { try { return JSON.parse(localStorage.getItem(PEND_KEY) || "null"); } catch (e) { return null; } }
  function setPending(p) { try { if (p) localStorage.setItem(PEND_KEY, JSON.stringify(p)); else localStorage.removeItem(PEND_KEY); } catch (e) {} }

  async function rpc(fn, body, tok) {
    var r = await fetch(URL_BASE + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: ANON_KEY, Authorization: "Bearer " + tok, "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
    if (!r.ok) throw new Error("rpc " + r.status);
    return r.json();
  }
  /* signing in is not a milestone: same quiet marks as signIn() above */
  function quietMarks(who) {
    try {
      var other = localStorage.getItem("rm_last_in") !== who;
      if (other || localStorage.getItem("rm_coin_seen") == null) localStorage.setItem("rm_coin_quiet", String(Date.now()));
      if (other || localStorage.getItem("rm_pile_seen") == null) localStorage.setItem("rm_welcome_skip", "1");
      localStorage.setItem("rm_last_in", who);
    } catch (e) {}
  }
  /* a fresh session came back from Google, a code or the phone lock. Whose is it? */
  async function adopt(json) {
    if (!json || !json.access_token) return { ok: false, error: "That didn't work. Try again." };
    var meRow;
    try { meRow = await rpc("rm_me", {}, json.access_token); }
    catch (e) { return { ok: false, error: "No connection. Try again when you have signal." }; }
    if (meRow && meRow.name) {
      stash(json, meRow.name);
      session.mail = !!meRow.mail; remember(session);
      setPending(null);
      quietMarks(meRow.name);
      return { ok: true, name: meRow.name };
    }
    setPending({
      access: json.access_token, refresh: json.refresh_token,
      expires: Date.now() + ((json.expires_in || 3600) - 60) * 1000,
      uid: json.user && json.user.id
    });
    return { ok: true, needName: true };
  }
  /* the brand-new account picks its username, once. Then it is a real session. */
  async function setName(name) {
    var p = pending();
    if (!p) return { ok: false, error: "Sign in again first." };
    var bad = nameProblem(name);
    if (bad) return { ok: false, error: bad };
    var n = cleanName(name), out;
    try { out = await rpc("rm_set_name", { p_name: n }, p.access); }
    catch (e) { return { ok: false, error: "No connection. Try again when you have signal." }; }
    if (out === "taken") return { ok: false, error: "That name is taken. Try another." };
    if (out === "bad") return { ok: false, error: "Letters, numbers, dots, dashes and underscores only." };
    if (out === "already") {                       /* named on another phone a second ago */
      try { var m = await rpc("rm_me", {}, p.access); if (m && m.name) n = m.name; } catch (e2) {}
    } else if (out !== "ok") return { ok: false, error: "Sign in again first." };
    if (session && session.name && session.name !== n) park();
    remember({ access: p.access, refresh: p.refresh, expires: p.expires, uid: p.uid, name: n, mail: true });
    setPending(null);
    try { localStorage.setItem("rm_last_in", n); } catch (e3) {}
    return { ok: true, name: n, isNew: out === "ok" };
  }

  /* ---- the emailed code ---- */
  async function authCall(body) {
    try {
      var r = await fetch(FN_AUTH, { method: "POST", headers: { apikey: ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      var j = await r.json().catch(function () { return null; });
      return j || { error: "That didn't work. Try again." };
    } catch (e) { return { error: "No connection. Try again when you have signal." }; }
  }
  async function codeSend(email) {
    var r = await authCall({ action: "code_send", email: email });
    return r.ok ? { ok: true } : { ok: false, error: r.error || "The code didn't send. Try again." };
  }
  async function codeVerify(email, code) {
    var r = await authCall({ action: "code_verify", email: email, code: code });
    if (!r.ok || !r.session) return { ok: false, error: r.error || "That code didn't work." };
    return adopt(r.session);
  }

  /* ---- Google ----
     Google sends them back to /account.html with the session in the address (after the #).
     oauthLand() picks it up there. Linking Google to an account that is already signed in
     works the same way, and comes back as that same account. */
  var settingsP = null;
  function authSettings() {                 /* which doors are switched on: { google, lock } */
    if (!settingsP) settingsP = fetch(URL_BASE + "/auth/v1/settings", { headers: { apikey: ANON_KEY } })
      .then(function (r) { return r.json(); })
      .then(function (j) { return { google: !!(j && j.external && j.external.google), lock: !!(j && j.passkeys_enabled) }; })
      .catch(function () { settingsP = null; return { google: false, lock: false }; });
    return settingsP;
  }
  function landURL() { return location.origin + "/account.html"; }
  /* path: where Google sends them back to. Only this site's own pages (the Skivvies page uses it). */
  function googleStart(path) {
    var to = (typeof path === "string" && path.charAt(0) === "/" && path.indexOf("//") !== 0) ? location.origin + path : landURL();
    location.href = URL_BASE + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(to);
  }
  async function googleLink() {
    var t = await token();
    if (!t) return { ok: false, error: "Sign in first." };
    try {
      var r = await fetch(URL_BASE + "/auth/v1/user/identities/authorize?provider=google&skip_http_redirect=true&redirect_to=" + encodeURIComponent(landURL()),
        { headers: { apikey: ANON_KEY, Authorization: "Bearer " + t } });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.url) return { ok: false, error: "Google didn't open. Try again." };
      try { sessionStorage.setItem("rm_linking", "1"); } catch (e) {}
      location.href = j.url;
      return { ok: true };
    } catch (e) { return { ok: false, error: "No connection. Try again when you have signal." }; }
  }
  /* call once when /account.html opens. null = nothing came back from Google. */
  async function oauthLand() {
    var h = String(location.hash || "").replace(/^#/, ""), q = String(location.search || "").replace(/^\?/, "");
    var linking = false; try { linking = sessionStorage.getItem("rm_linking") === "1"; } catch (e) {}
    var P = new URLSearchParams(h), Q = new URLSearchParams(q);
    var err = P.get("error_description") || P.get("error") || Q.get("error_description") || (Q.get("error_code") ? Q.get("error") : "");
    var at = P.get("access_token");
    if (!at && !err) return null;
    try { sessionStorage.removeItem("rm_linking"); } catch (e) {}
    try { history.replaceState(null, "", location.pathname); } catch (e) {}      /* the tokens come off the address bar */
    if (err) {
      return { ok: false, linking: linking, error: /already linked|already exists|identity_already_exists/i.test(err)
        ? "That Google account is already on a different Recovery Misfits account."
        : "Google sign-in didn't finish. Try again, or use your email." };
    }
    var json = { access_token: at, refresh_token: P.get("refresh_token"), expires_in: Number(P.get("expires_in")) || 3600, user: null };
    try { json.user = { id: JSON.parse(atob(at.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).sub }; } catch (e) {}
    var res = await adopt(json);
    if (res) res.linking = linking;
    return res;
  }
  /* ask the server who I am again (after adding an email or Google) */
  async function me() {
    var t = await token();
    if (!t) return null;
    try {
      var m = await rpc("rm_me", {}, t);
      if (session && m) { session.mail = !!m.mail; remember(session); }
      return m;
    } catch (e) { return null; }
  }

  /* ---- the phone's lock (a passkey), the same one Ohio Peer Supporter uses ---- */
  var LOCK_KEY = "rm_pk";
  function b64u(buf) { var u = new Uint8Array(buf), s = ""; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(str) { var s = String(str).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
  function hasLock() { try { return localStorage.getItem(LOCK_KEY) === "1"; } catch (e) { return false; } }
  function within(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error("timeout")); }, ms); })]); }
  async function lockCan() {                /* this phone can do it, and it is switched on */
    try {
      if (!window.PublicKeyCredential || !navigator.credentials) return false;
      if (!(await within(PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(), 3000))) return false;
      return (await authSettings()).lock;
    } catch (e) { return false; }
  }
  function credList(a) { return (a || []).map(function (c) { return Object.assign({}, c, { id: unb64u(c.id), type: c.type || "public-key" }); }); }
  async function lockMake() {
    var t = await token();
    if (!t) return { ok: false };
    try {
      var H = { apikey: ANON_KEY, Authorization: "Bearer " + t, "Content-Type": "application/json" };
      var r = await within(fetch(URL_BASE + "/auth/v1/passkeys/registration/options", { method: "POST", headers: H, body: "{}" }), 15000);
      var o = await r.json();
      if (!r.ok || !o || !o.options) return { ok: false };
      var po = o.options.publicKey || o.options;
      var pub = Object.assign({}, po, { challenge: unb64u(po.challenge), user: Object.assign({}, po.user, { id: unb64u(po.user.id) }) });
      if (po.excludeCredentials) pub.excludeCredentials = credList(po.excludeCredentials);
      var c = await within(navigator.credentials.create({ publicKey: pub }), 60000);
      if (!c) return { ok: false };
      var cred = {
        id: c.id, rawId: c.id, type: "public-key",
        response: { attestationObject: b64u(c.response.attestationObject), clientDataJSON: b64u(c.response.clientDataJSON) },
        clientExtensionResults: c.getClientExtensionResults ? c.getClientExtensionResults() : {},
        authenticatorAttachment: c.authenticatorAttachment || undefined
      };
      if (c.response.getTransports) { try { cred.response.transports = c.response.getTransports(); } catch (e0) {} }
      var v = await within(fetch(URL_BASE + "/auth/v1/passkeys/registration/verify", { method: "POST", headers: H, body: JSON.stringify({ challenge_id: o.challenge_id, credential: cred }) }), 15000);
      if (!v.ok) return { ok: false };
      try { localStorage.setItem(LOCK_KEY, "1"); } catch (e1) {}
      return { ok: true };
    } catch (e) { return { ok: false }; }
  }
  async function lockIn() {
    try {
      var H = { apikey: ANON_KEY, "Content-Type": "application/json" };
      var r = await within(fetch(URL_BASE + "/auth/v1/passkeys/authentication/options", { method: "POST", headers: H, body: "{}" }), 15000);
      var o = await r.json();
      if (!r.ok || !o || !o.options) return { ok: false };
      var po = o.options.publicKey || o.options;
      var pub = Object.assign({}, po, { challenge: unb64u(po.challenge) });
      if (po.allowCredentials && po.allowCredentials.length) pub.allowCredentials = credList(po.allowCredentials); else delete pub.allowCredentials;
      var c = await within(navigator.credentials.get({ publicKey: pub }), 60000);
      if (!c) return { ok: false };
      var cred = {
        id: c.id, rawId: c.id, type: "public-key",
        response: {
          authenticatorData: b64u(c.response.authenticatorData), clientDataJSON: b64u(c.response.clientDataJSON),
          signature: b64u(c.response.signature), userHandle: c.response.userHandle ? b64u(c.response.userHandle) : undefined
        },
        clientExtensionResults: c.getClientExtensionResults ? c.getClientExtensionResults() : {},
        authenticatorAttachment: c.authenticatorAttachment || undefined
      };
      var v = await within(fetch(URL_BASE + "/auth/v1/passkeys/authentication/verify", { method: "POST", headers: H, body: JSON.stringify({ challenge_id: o.challenge_id, credential: cred }) }), 15000);
      var j = await v.json().catch(function () { return null; });
      if (!v.ok || !j) return { ok: false };
      var s = j.access_token ? j : (j.session || null);
      if (!s || !s.access_token) return { ok: false };
      if (!s.user && j.user) s.user = j.user;
      var res = await adopt(s);
      if (res.ok) { try { localStorage.setItem(LOCK_KEY, "1"); } catch (e1) {} }
      return res;
    } catch (e) { return { ok: false }; }
  }

  /* ---- "NEVER GET LOCKED OUT": asked once (8 Dec 2026, Mike: "Ask once, gently") ----
     Somebody with only a username and a password has no way back in if they lose it. The
     next time they open the site they get one small sheet: hook up Google, add an email, or
     Not now. It never comes back after that; Account still has both buttons. Not shown on
     the account page itself, in the middle of signing up, or to the house accounts. */
  var HOUSE = ["recoverymisfits", "spiritualmisfit", "shitmysponsorsays", "anotherdaysober", "welcomematt", "soberriot", "starkrecovery", "misfit_tester"];
  var NL_CSS = ".rm-nl{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.62);font-family:Poppins,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
    ".rm-nl-box{width:100%;max-width:460px;box-sizing:border-box;background:#17140e;border:1px solid rgba(215,178,83,.35);border-bottom:0;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));color:#eee6d5;text-align:center}" +
    ".rm-nl-box h2{margin:0 0 8px;font-size:21px;font-weight:800;color:#fff}.rm-nl-box p{margin:0 0 16px;font-size:14.5px;line-height:1.5;color:#cfc6b4}" +
    ".rm-nl-box button{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin:0 0 10px;padding:13px 16px;border-radius:16px;font:800 16px inherit;font-family:inherit;cursor:pointer}" +
    ".rm-nl-g{background:#fff;border:1px solid #747775;color:#1f1f1f;font-family:Roboto,Arial,sans-serif!important;font-weight:500!important}.rm-nl-g svg{width:20px;height:20px;flex:none}" +
    ".rm-nl-m{background:#d7b253;border:1px solid #d7b253;color:#12100b}.rm-nl-x{background:transparent;border:0;color:#b9b0a0;text-decoration:underline;font-size:14px!important;margin:4px 0 0!important}";
  var G_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  function covered() {
    try {
      var el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
      for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
        var cs = getComputedStyle(el);
        if (cs.position === "fixed") { var r = el.getBoundingClientRect(); if (r.width >= window.innerWidth * 0.8 && r.height >= window.innerHeight * 0.4) return true; }
      }
    } catch (e) {}
    return false;
  }
  async function nudge() {
    try {
      if (!session || !session.name || session.mail) return;
      if (/^\/account(\.html)?$/.test(location.pathname)) return;
      if (HOUSE.indexOf(session.name) >= 0) return;
      var key = "rm_mail_asked_" + session.uid;
      if (localStorage.getItem(key)) return;
      /* not in the middle of the sign-up walk (same 30-minute rule as assets/welcome.js: an old,
         abandoned hold doesn't block this forever) */
      var hold = Number(localStorage.getItem("rm_walk_hold")) || 0;
      if (hold && Date.now() - hold < 30 * 60 * 1000) return;
      var m = await me();
      if (!m || m.mail || !m.name) return;               /* has one already, or couldn't ask: try next time */
      var set = await authSettings();
      /* ONE POP-UP AT A TIME. If a coin, a pile card, the Porch tour or any other sheet is already
         covering the screen, this waits for the next page instead of landing on top of it. */
      if (covered()) return;
      localStorage.setItem(key, "1");
      var st = document.createElement("style"); st.textContent = NL_CSS; document.head.appendChild(st);
      var el = document.createElement("div"); el.className = "rm-nl"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Never get locked out");
      el.innerHTML = '<div class="rm-nl-box"><h2>Never get locked out</h2>' +
        "<p>Add your email or hook up Google, so you can always get back into your account, even on a new phone.</p>" +
        (set.google ? '<button type="button" class="rm-nl-g" data-nl="google">' + G_SVG + "Hook up Google</button>" : "") +
        '<button type="button" class="rm-nl-m" data-nl="email">Add my email</button>' +
        '<button type="button" class="rm-nl-x" data-nl="x">Not now</button></div>';
      document.body.appendChild(el);
      var own = false;
      var shut = function () { if (el) { el.remove(); el = null; } };
      try { history.pushState({ rmnl: 1 }, ""); own = true; window.addEventListener("popstate", function once() { window.removeEventListener("popstate", once); own = false; shut(); }); } catch (e) {}
      el.addEventListener("click", function (e) {
        var b = e.target.closest("[data-nl]"), w = b && b.getAttribute("data-nl");
        if (!b && e.target !== el) return;
        if (w === "google" || w === "email") { shut(); location.href = "/account.html?secure=" + w; return; }
        if (own) { try { history.back(); } catch (e2) { shut(); } } else shut();
      });
    } catch (e) {}
  }
  if (document.readyState === "complete") setTimeout(nudge, 4000); else window.addEventListener("load", function () { setTimeout(nudge, 4000); });

  window.RMAccount = {
    accounts: accounts,      /* every account signed in on this phone */
    switchTo: switchTo,      /* then reload the page */
    switcher: switcher,      /* the sheet */
    rollout: rollout,        /* the pills that roll out of the You button (v233) */
    meMenu: meMenu,          /* your menu, on every page but the Porch (v246) */
    signedIn: function () { return !!session; },
    name: function () { return (session && session.name) || ""; },
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    wipeMine: wipeMine,
    token: token,          /* a fresh access token, for the Porch (30 Sep 2026) */
    pull: pull,
    push: push,
    update: update,
    local: localSettings,
    apply: applySettings,
    uid: uid,
    anonKey: ANON_KEY,     /* the public key, for reading the Porch from account.html */
    localOwner: localOwner,
    localIsMine: localIsMine,
    claimLocal: claimLocal,
    forgetLocal: forgetLocal,
    nameProblem: nameProblem,
    passwordProblem: passwordProblem,
    /* the new way in (8 Dec 2026): Google, an emailed code, the phone's lock */
    authSettings: authSettings,
    googleStart: googleStart,
    googleLink: googleLink,
    oauthLand: oauthLand,
    codeSend: codeSend,
    codeVerify: codeVerify,
    hasPending: function () { return !!pending(); },
    dropPending: async function () {          /* backing out before picking a name: the empty account goes */
      var p = pending(); setPending(null);
      if (p) { try { await rpc("rm_drop_me", {}, p.access); } catch (e) {} }
    },
    setName: setName,
    me: me,
    hasMail: function () { return !!(session && session.mail); },
    lockCan: lockCan,
    lockMake: lockMake,
    lockIn: lockIn,
    hasLock: hasLock,
    googleSVG: G_SVG
  };
})();
