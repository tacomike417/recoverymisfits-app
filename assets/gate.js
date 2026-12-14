/* MEMBERS ONLY (v3.02, 8 Dec 2026, Mike: "they can still browse the daily readings and that's enough,
   but anything else requires an account now and an email, even viewing the porch").

   Open to everybody, no account: the daily readings, the meme of the day, the sober counter and
   coins, the journal tools, and a member's Public profile or Spin link.
   Members only: the Porch, the games and the audiobook. Those pages load this file first thing.
   Nobody signed in on this phone -> the join screen (/join.html): the sign-up card over the blurred
   Porch. v3.25 (14 Dec 2026): the front door (/) sends them here too, so Today is no longer the way in.

   Anybody who already has an account (the old username + password ones included: they are
   grandfathered) goes straight through. This reads one localStorage key and nothing else, so it
   costs nothing and works with no signal. */
(function () {
  try { var s = JSON.parse(localStorage.getItem("rm_account_v1") || "null"); if (s && s.name) return; } catch (e) {}
  var f = "porch";
  try { f = (document.currentScript && document.currentScript.getAttribute("data-for")) || "porch"; } catch (e) {}
  try { sessionStorage.setItem("rm_gate_back", location.pathname + location.search + location.hash); } catch (e) {}
  location.replace("/join.html?for=" + encodeURIComponent(f));
})();
