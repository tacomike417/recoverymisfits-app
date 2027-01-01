/* RECOVERY MISFITS — SERVICE WORKER

   THIS WORKER'S JOB IS TO GET OUT OF THE WAY, AND TO CLEAN UP AFTER ANY
   WORKER THAT CAME BEFORE IT.

   The app does no offline caching on purpose -- it reads today's reading from
   the network and a stale copy is worse than none. But a worker installed on
   somebody's phone months ago does not disappear when the site changes: it
   keeps running, keeps serving whatever it cached, and can hand an old page
   to a browser that is asking for a new one. Inside the Play Store app that
   looks like a splash screen that never goes away, because the shell is
   waiting on a page the old worker is still deciding about.

   So this one claims control immediately and deletes every cache it can find,
   including caches it did not create. After one load, any older worker's
   leftovers are gone.

   IT NOW DOES ONE MORE THING: it makes sure a page request gets the page
   that is actually on the server.

   21 Sep 2026. A fix went live, the server had it, and the phone kept
   showing the old page through refresh after refresh. GitHub Pages tells
   browsers an .html file is good for ten minutes, so a refresh inside that
   window is answered out of the phone's own cache without ever asking. The
   scripts around it had already updated, which is the worst version of this
   -- the page looks current and is not, and there is no way to tell from
   the outside.

   So page requests now go to the network, every time. Asset requests are
   left alone. If the network is slow or gone, it falls straight back to
   normal browser behavior after four seconds, so this can never be the
   reason somebody is staring at a blank screen. */

const VERSION = "skv492-2027-01-01";   // v4.89: our own Spins play ahead of the old Facebook reel shares //   // v4.88: Spins strip back on phones (after 6 shares), hand-picked order (rail_pos) //   // v4.87: 2+ pictures default to swipe through //   // v4.85: study card says ANSWER IN THE COMMENTS + COMMENT BELOW; Jaywalker comments first on each study post // v4.84: crew comments on about 1 in 3 members' own Porch posts (fos-reply v2) // v4.83: crew January posts loaded (Bill reels, Doc, Lois, Silky, AA #3, Sister Iggy, Ebster + crew likes/comments) // v4.82: Joe & Charlie January Spins loaded (31 parts, 8 AM Jan 1-31) + jc-load function   // v4.81: the crew's own profile pages (Wild Bill, Doc, Lois, Silky, Ebster, Sister Iggy, AA #3, GodSquad) + High five Sister Iggy   // v4.80: Joe & Charlie's Big Book study on @wwjcd (in-order Spins, pick up where you left off)   // v4.79: Jaywalker's Big Book Study / Fellowship of the Misfit
// v3.49: new people pictures (singles with filters and a baked word, polaroid collages) for Mel, Rory, Tasha and Darlene   // v3.48: first new people pictures for Mel, Rory and Tasha   // v3.47: Today is back on the bottom bar (Pile comes off), the old Today page at /today.html   // v3.46: new mixed-up profile pictures for the AA crew   // v3.45: a Photos tab on profiles   // v3.44: the Daily Stack is on for everybody, no more turning it off   // v3.43: anybody can start a group (no wait, no Co-keeper, no approval), the keeper's ad box on a group   // v3.42: the AA crew (12 house accounts, their pictures) and The Meeting After the Meeting group   // v3.41: Tape Traders speakers box, /tapes speaker pages   // v3.40: shares in an open group get Reshare, Facebook and Send   // v3.39: on a computer a group spreads out (cover across the top, shares in the middle, About and members on the right); open groups can be read by anybody and Google, non-Public people show as (anonymous)   // v3.38: a YouTube post hides its raw link (the player card is the link)   // v3.37: Tape Traders group, 37 house accounts trading speaker talks (their pictures)   // v3.36: 45 new house accounts (5 regulars + 40 quiet ones), their pictures   // v3.35: the public front page, house accounts open to Google, every page tuned for search   // v3.34: Ohio Peer Supporters group; the house queue can post inside a group (server side)   // v3.33: on a computer Facebook reels play: no cover over the player, one click on its own play button, with sound   // v3.32: on a computer the side columns stay put, a tall Facebook reel keeps its shape, the Spins player is one centered column, and a post reel stops when Spins opens   // v3.31: on a computer a Daily Stack reading opens in the middle column, the stack as the strip over it, no talk sheet first   // v3.30: on a computer the three columns sit together in the middle at one width, blank space on the outside   // v3.29: no more Today page. Front door is the Porch everywhere, the Today tab is the Survival Pile, its doors are in the You menu, new Recent memes page   // v3.28: on a computer recoverymisfits.org always opens the Porch for a member (it used to show Today after the first page of a visit)   // v3.27: on a computer, Survival Pile / Listen / Fun / Tools in the left menu, Your Corner and Find Us On on the right   // v3.26: on a computer, no account = the sign-up card over the blurred Porch (phones unchanged); Today off the computer menu   // v3.24: the Porch on a computer (three columns at 1024 wide and up)   // v3.23: comment bubbles under posts readable again (dark, light words)   // v3.22: Doug (dougagain) pictures   // v3.21: Melissa K. (melk82) pictures   // v3.20: house buzz reads pictures and reels as not hard   // v3.19: house likes and comments (server side, porch-house-buzz)   // v3.18: Spins never expire, no pins, shuffled with the last 7 days up front   // v3.17: a Facebook reel in a post plays with its sound on (the Spins player), tap to pause   // v3.16: a Facebook reel Spin shared to Facebook shows its picture (Public profiles), not the plain logo   // v3.15: the public share page (/p/) tells Facebook the picture size so the preview shows the picture (Mike: bump the number on every push)   // v3.14: sharing to Facebook shows the real share (Public profiles only); the Facebook pill is grayed out for Members-only profiles   // v3.13: Send to opens on top of the Spins player; friends show their names and pictures; a Spin shows its picture on the card   // v3.12: every share has three pills (Reshare or Respin, Facebook, Send; yours grayed out); Facebook reel posts show the picture of the reel instead of a black box   // v3.11: the share row under a post: Reshare, Facebook, Send pills   // v3.10: Facebook reel Spins get their picture on the tiles (the blank ones fix themselves)   // v3.09: Facebook reel Spins are full size; swipe anywhere, tap to pause, double tap to Love   // v3.08: the Sound pill runs a Facebook reel Spin's sound; the reel loops   // v3.07: the Facebook reel share sheet gets the two big side-by-side buttons (As a post / As a Spin)   // v3.06: share a Facebook reel in as a Spin or a post (caption box, then pick); Facebook reels play in Sober Spins   // v3.05: the F pill is off Facebook reel posts (the bar under the player is the one link)   // v3.04: Facebook reel posts: the raw link is hidden, a round F pill by the name opens it on Facebook   // v3.03: a Facebook reel link plays in the post (Facebook's own player)   // v3.02: members only (the Porch, games and audiobook need an account; readings, memes, sober counter and journal tools stay open); Skivvies page gets the new sign-in   // v3.01 (8 Dec 2026, Mike: "lets start using 3.01 as the version": shown as v3.01, v3.02 ...; internal notes keep v301, v302): "Already a Misfit?" box on Pick your name; beta wording gone   // v299: the new way in (Continue with Google, an emailed code, the phone's lock); old usernames still work   // v298: a quiet Ohio Peer Supporter link under the Cornerstones line   // v289: AA and Hazelden quotes turned into Mike's own lines   // v288: Apr 30 broken into paragraphs   // v287: Another Day Sober song lyrics put in Mike's own words ("— after the artist") or the song title   // v286: the five dateless reading titles get their dates   // v285: Another Day Sober typeset for print (curly quotes, …, title dashes, missing spaces) + 10 more doubled readings cleaned   // v284: 11 Another Day Sober readings that were pasted in 2-7 times now have one clean copy   // v283: Jan 31 rewritten, "Not Their Fault" (compassion for the unfortunates, not judgment)   // v282: every reading goes "quote" — who said it, then the writing; the repeated title line on top is gone   // v281: two opening quotes get a blank line between them   // v280: Another Day Sober, a blank line after the opening quote in 29 readings (Mike: "thats the way i want it")   // v279: plain quotes and "January 24 –" lines count, long quotes too; line breaks inside a reading show on Today   // v278: only a real "quote — who said it" opener gets set apart (two readings were caught by mistake)   // v277: Another Day Sober, the opening quote stands apart with a rule under it   // v276: the Absolute, Francis and the prayers open on a dark sheet too   // v275: daily stack talk sheets are dark like every other comment sheet   // v274: How It Works switched to the wording read in meetings   // v273: Porch loads the new stack list (How It Works shows in Edit)   // v272: How It Works (original manuscript) page, addable to the daily stack   // v271: First Things, Francis: the day's line is big and bold with room over it, like the Absolute   // v270: daily readings open a white talk sheet; Open link; Another Day Sober in a lightbox   // v269: tap a daily reading, its talk is waiting when you come back; READ|REFLECT|SHARE off   // v268: a back arrow, top left, on every page but the Porch and Today (no dead ends)   // v267: the new Porch look (gold theme) + daily stack READ | REFLECT | SHARE   // v266: edit your daily stack right on the Porch (no more jumping to Today)   // v265: the daily stack scrolls sideways on a computer (drag, wheel, arrows)   // v264: your daily stack on the Porch (only you see it), stack contents shared with Today   // v263: on the Porch, any tap by a non-member brings up the join sheet   // v262: recoverymisfits.org opens on the Porch, Porch first in the bar, the join nudge   // v261: the Porch is open to everybody (lock off, sign-up asks for the email, soon page sends people in)   // v260: Member stats page   // v259: Cornerstones Recovery line at the bottom of every page   // v258: Prayer Jar v4, Corinna's guided meditation video plays in the jar (private)   // v257: Prayer Jar, hold in the empty box for a Paste bubble   // v256: tap the words of a long post to open it   // v255: Skivvies share cards land on the composer, Skivvies group tagged.   // v254: one You menu everywhere + Cookie's Prayer Jar

/* SHARING INTO THE APP (1 Oct 2026, Mike: "would you like to share this to your
   spins or would you like to make a post?"). On Android, the app shows up in the
   phone's Share menu (manifest.json share_target). The phone POSTs the photos,
   video or link to /share-in; this holds them on the phone (nothing is uploaded)
   and opens the Porch, which asks: Spin or post? */
const SHARE_CACHE = "rm-share-in";
async function takeShare(req) {
  try {
    const fd = await req.formData();
    const files = fd.getAll("media").filter((f) => f && typeof f !== "string" && f.size);
    const c = await caches.open(SHARE_CACHE);
    for (const k of await c.keys()) await c.delete(k);
    const names = [], types = [];
    for (let i = 0; i < Math.min(files.length, 10); i++) {
      names.push(files[i].name || ""); types.push(files[i].type || "");
      await c.put("/share-in/f" + i, new Response(files[i], { headers: { "Content-Type": files[i].type || "application/octet-stream" } }));
    }
    const meta = { n: names.length, names, types, title: fd.get("title") || "", text: fd.get("text") || "", url: fd.get("url") || "", at: Date.now() };
    await c.put("/share-in/meta", new Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }));
    return Response.redirect(new URL("/feed/porch.html?shared=1", req.url).href, 303);
  } catch (e) {
    return Response.redirect(new URL("/feed/porch.html?shared=0", req.url).href, 303);
  }
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    /* Everything, not just ours: the point is to undo whatever an earlier
       version of this site left behind on people's phones. */
    try {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    } catch (e) { /* a browser that will not list caches has none to clear */ }

    await self.clients.claim();

    /* A page that is already open is still running against the old worker's
       rules. Telling it to reload is the difference between "fixed next time"
       and "fixed now" -- which matters when somebody is staring at a splash
       screen. Guarded so it can only ever happen once per page. */
    try {
      const clients = await self.clients.matchAll({ type: "window" });
      clients.forEach((c) => c.postMessage({ type: "rm-sw-reset", version: VERSION }));
    } catch (e) {}
  })());
});

/* PAGES COME FROM THE NETWORK. Only navigations -- images, scripts and CSS
   are fingerprinted or rarely changed and are better off cached. */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method === "POST" && new URL(req.url).pathname === "/share-in") { event.respondWith(takeShare(req)); return; }
  if (req.mode !== "navigate") return;      /* not a page: browser handles it */

  event.respondWith((async () => {
    try {
      /* cache: "reload" is the part that matters -- it tells the browser to
         skip its own copy and go ask the server. */
      return await Promise.race([
        fetch(req, { cache: "reload" }),
        new Promise((_, no) => setTimeout(function () { no(new Error("slow")); }, 4000))
      ]);
    } catch (e) {
      /* Offline, or a bad signal. Hand it back to the browser and let it do
         whatever it would have done -- including serving its own copy, which
         is the right answer when there is no network to check against. */
      try { return await fetch(req); } catch (e2) { return Response.error(); }
    }
  })());
});

/* PHONE NOTIFICATIONS FOR THE PORCH (30 Sep 2026). The porch-push function sends
   { title, body, url, tag, badge }. This shows it, puts the number on the app
   icon, and a tap opens the Porch right where it happened (or brings the app
   forward if it's already open). */
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data && event.data.text() }; }
  event.waitUntil((async () => {
    try { if (d.badge && self.navigator.setAppBadge) await self.navigator.setAppBadge(d.badge); } catch (e) {}
    /* A CALL (1 Oct 2026, Mike: "make it sound like it's ringing"): the alert stays on the
       screen until it's tapped, and the phone buzzes in a long ring pattern where the phone
       allows it (Android). The sound itself is the phone's own notification sound. */
    const isCall = d.tag === "porch-call";
    await self.registration.showNotification(d.title || "The Porch", Object.assign({
      body: d.body || "Something happened on the Porch.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: d.tag || "porch",
      /* quiet = this one piles onto the card that is already there, without a sound
         (3 Oct 2026, Mike: one buzz, not a bunch) */
      renotify: !d.quiet,
      silent: !!d.quiet,
      data: { url: d.url || "/feed/porch.html" }
    }, isCall ? { requireInteraction: true, vibrate: [900, 500, 900, 500, 900, 500, 900, 500, 900, 500, 900] } : {}));
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/feed/porch.html", self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.indexOf("/feed/porch") >= 0 && "focus" in w) { await w.focus(); try { await w.navigate(url); } catch (e) {} return; }
    }
    await self.clients.openWindow(url);
  })());
});
