// MISFITS-POST, ON THE SERVER (7 Dec 2026): the Recovery Misfits MEME OF THE DAY.
//
// This used to run from Mike's computer (~/.local/bin/misfits-post --clock at 10 AM).
// Mike, 7 Dec 2026: automatic jobs live on the server, not his computer.
//
// WHAT IT DOES, once a day in the 10 AM New York hour:
//   reads today's meme from the site (recoverymisfits.org/data/meme-days.json, the same
//   meme the site shows today) and has Buffer post it as:
//     Instagram post (~6 min), Facebook post with the meme's own page link (~36 min),
//     Instagram Story (~66 min).
//   Then it writes a line in porch_post_log (the Share desk log), which is also how it
//   knows it already went today.
//
// VIDEOS ARE NOT HERE YET. The 6:30 AM / 6:30 PM video posts read a folder on Mike's
// computer, which is empty while the new ElevenLabs reels are being made. They move
// here when those reels are ready.
//
// SAFE TO CALL ANY TIME: posts only in the 10 AM hour, only once a day. ?check=1 posts nothing.
// Secrets: BUFFER_API_KEY. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY come from Supabase.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE = "https://recoverymisfits.org";
const BUFFER = "https://api.buffer.com";
const SLOT = 10; // New York hour

const MEME_WORDS: Record<string, string> = {
"001": "One day at a time. Tomorrow can wait its turn.",
"002": "Keep it simple. Your head will build a maze where a doorway would do.",
"003": "Easy does it. You do not have to repair your entire life before lunch.",
"004": "First things first. Don’t drink. Then deal with the rest.",
"005": "Keep coming back. Especially when your head starts explaining why you don’t need to.",
"007": "Let go and let God. Put down the steering wheel you never actually had.",
"008": "Progress, not perfection.",
"009": "This too shall pass. Don’t make a permanent decision inside a temporary storm.",
"010": "Suit up and show up. Feelings may ride along. They don’t get to drive.",
"011": "Halt. Hungry. Angry. Lonely. Tired. Check the basics before believing the apocalypse report in your head.",
"012": "Think. Think. Think. Then call somebody before your best bad idea gets a vote.",
"014": "Meeting makers make it. Isolation has never been a reliable sponsor.",
"015": "Pass it on. Somebody needs the hope somebody once handed you.",
"016": "Principles before personalities. You do not have to like everybody to practice love and tolerance.",
"017": "Don’t quit before the miracle happens. Some miracles arrive quietly—like waking up without reconstructing last night.",
"018": "Turn it over. You have carried it long enough to prove that carrying it harder is not the answer.",
"019": "Stay in the middle of the bed. It's easy to fall off the edge'.",
"020": "Recovery is a journey, not a destination. Keep walking. The scenery changes.",
"021": "To keep it, you have to give it away. Hope grows when it is shared.",
"023": "Expectations are premeditated resentments. Let people be human before your imagination puts them on trial.",
"024": "Pause when agitated. Not every thought needs same-day shipping.",
"026": "Your best thinking got you here. Maybe let somebody else hold the map for a while.",
"027": "Don’t leave five minutes before the miracle. You have already survived every terrible minute that brought you here.",
"028": "Bring the body. The mind will follow. Get in the chair before your excuses finish getting dressed.",
"029": "You can’t think your way into right action. Sometimes you act your way into clearer thinking.",
"030": "Move a muscle, change a thought. Stand up. Take a shower. Make the call. Break the spell.",
"031": "The elevator is broken. Take the steps. Recovery has never promised a shortcut.",
"032": "Your secrets keep you sick. Tell one safe person the thing your disease wants hidden.",
"033": "Play the tape all the way through. Don’t stop the movie at the first drink and call it a happy ending.",
"034": "If you hang around the barbershop, eventually you’ll get a haircut. Stop visiting places where your old life still has a reserved seat.",
"035": "An alcoholic alone is in bad company. Isolation gives every bad idea a unanimous vote.",
"036": "The first drink gets you drunk. Everything after it is just the disease collecting interest.",
"037": "If nothing changes, nothing changes. New results usually require at least one new move.",
"038": "Take the cotton out of your ears and put it in your mouth. Listening has saved more newcomers than performing ever did.",
"039": "You don’t have to see the whole staircase. Just stop arguing with the next step.",
"040": "Don’t drink even if your ass falls off. Take your ass to a meeting.",
"041": "Poor me. Poor me. Pour me another. Self-pity knows exactly where the bottle used to be.",
"042": "Resentment is like drinking poison and waiting for somebody else to die. Put down the cup.",
"043": "The good news is you get your feelings back. The BAD news is you get your feelings back.",
"044": "The same person will drink again. Recovery asks us to become willing to change.",
"045": "You never have to feel this way again. But you do have to do something different.",
"046": "Stay teachable. The minute I know everything, life schedules another lesson.",
"047": "Humility isn’t thinking less of yourself. It is remembering that every room is not about you.",
"048": "I don’t need to win every argument. I need to keep my peace and my sobriety.",
"049": "Being wrong won’t kill me. Refusing to admit it used to come pretty close.",
"050": "My opinion is not a service position. Nobody elected me manager of the universe.",
"051": "Sharexiety (noun): The panic that arrives when the room goes quiet and you realize you might have to share.",
"052": "Sponsorvision (noun): Your sponsor’s irritating ability to spot the part of the story you carefully left out.",
"053": "Chairvana (noun): The peace that shows up after you drag yourself to the meeting you did not want to attend.",
"054": "Stepcrastination (noun): Doing every chore you have avoided for years instead of writing your inventory.",
"055": "Serenitylag (noun): The time between saying the Serenity Prayer and actually accepting anything.",
"056": "Oldtimese (noun): The language of someone who can turn twelve ordinary words into a life lesson.",
"057": "Meetingface (noun): The calm look you wear while your brain argues with someone who stopped talking ten minutes ago.",
"058": "Humblebragony (noun): The discomfort of sharing good news without accidentally giving yourself an award.",
"059": "Coinfidence (noun): Coming to celebrate someone else’s anniversary and hearing exactly what you needed.",
"060": "Parkinglotstep (noun): The honest conversation after the meeting that finally gets to the point.",
"061": "Chipwhisperer (noun): The person who remembers everybody’s sober date but cannot find their own car keys.",
"062": "Sharehangover (noun): The urge to replay every word you said at a meeting after you get home.",
"063": "Sponsorpause (noun): The silence after you explain your brilliant plan and wait for your sponsor to dismantle it.",
"064": "Coffeeventory (noun): A thorough account of who made the coffee, who drank it, and who left the pot empty.",
"065": "Fellowshiploop (noun): Saying you are leaving the meeting, then having three more conversations on the way out.",
"066": "Steplexia (noun): Temporarily forgetting which Step you are on the moment somebody asks.",
"067": "Serenityaudit (noun): Checking whether your calm is real before replying to the group text.",
"068": "Suggestionallergy (noun): A sudden rash of objections when somebody recommends the exact thing you need to do.",
"069": "Meetingmath (noun): The mysterious calculation that makes five minutes of sharing feel like thirty.",
"070": "Higherpowerpoint (noun): A share that begins as a simple thought and somehow becomes a full presentation.",
"071": "Egoback (noun): The speed at which your ego returns after one person says you gave a good share.",
"072": "Amendsaftershock (noun): The nervous energy after making an honest amends and realizing you cannot control the response.",
"073": "Pinkcloudburst (noun): The first ordinary inconvenience that interrupts your early-recovery glow.",
"074": "Justfortodayish (adverb): How you answer when someone asks about a five-year plan and you just learned to make breakfast.",
"085": "Badass Brad. Every share has a car chase.",
"086": "Notebook Nikki. She wrote that down.",
"087": "Just-One-More Jim. I'll keep it short.",
"088": "Page-Number Pam. She knows the page.",
"089": "Coffee-Pot Carl. The coffee pot knows him.",
"090": "Cross-Talk Connie. But she's not cross-talking.",
"091": "Sponsor-Says Sam. His sponsor said so.",
"092": "Early-Bird Earl. He unlocked the meeting.",
"093": "Meeting-Hopper Molly. She knows every meeting.",
"094": "Phone-Down Phil. That's his ringtone.",
"095": "Recovery-Resume Rita. She brought her resume.",
"096": "Deep-Dive Dave. It was one paragraph.",
"097": "Coin-Count Kyle. He knows when your chip is.",
"098": "Last-Minute Larry. \"Just one quick share.\"",
"099": "Parking-Lot Patty. The meeting moved outside.",
"076": "Time takes time. You cannot microwave a life you spent years setting on fire.",
"077": "Stick with the winners. Find the people who have what you want—and watch what they actually do.",
"078": "Sobriety has to lose its priority only once. Everything else can wait in line.",
"079": "Don’t compare your insides to somebody else’s outsides. You are judging your raw footage against their highlight reel.",
"080": "Willingness is the key. You do not have to love the suggestion. You just have to stop locking the door.",
"081": "Ninety meetings in ninety days. We have to work on recovery as hard as we worked on our drinking.",
"082": "Call before you fall. The phone weighs less before the first drink.",
"083": "Take what you need and leave the rest. Not everything has to make sense the first time you hear it.",
"084": "H.a.l.t. Hungry, angry, lonely, or tired. Sometimes the spiritual emergency needs a sandwich and a nap.",
"100": "Meetings are medicine. They work better when you take them before the crisis.",
"101": "Don’t test the water. You already know it is deep, cold, and full of consequences.",
"102": "If you don’t pick up the first one, you can’t get drunk. Complicated disease. Simple first move.",
"103": "Work the steps or die the steps. Untreated fear, resentment, dishonesty, and isolation still collect rent.",
"104": "Don’t get well so fast that you get sick again. Slow recovery still counts.",
"105": "Train Your Feet. Your mind can complain all the way to the meeting as long as your feet lead the way.",
"106": "Recovery is not a spectator sport. The chair helps. The work changes you.",
"107": "Keep your recovery where you can see it. Hidden tools are hard to find in a fire.",
"108": "Don’t count the days. Make the days count. The number matters. What you build inside it matters more.",
"109": "Go where the growth is. Comfort keeps you comfortable. It does not keep you sober.",
"110": "Connection is the opposite of addiction. The disease loves to make you feel alone.",
"111": "Don’t let the life recovery gave you take you away from recovery. The full calendar came after the empty bottle.",
"112": "Keep the plug in the jug. You can solve a lot of problems sober. Drinking only applies gasoline.",
"113": "Your disease does push-ups while you sleep. Stay spiritually fit enough to answer the door.",
"114": "A head full of recovery and a belly full of beer don’t mix. Knowledge is not immunity.",
"115": "You can’t save your face and your ass at the same time. Tell the truth. Let embarrassment do its little dance.",
"116": "If you’re too busy for a meeting, you’re too busy. The fire does not care what was on your calendar.",
"117": "The road gets narrow before the drink. Canceled plans. Unanswered calls. Closed curtains. Notice the exits disappearing.",
"118": "The relapse starts before the drink. The bottle is often the last stop, not the first.",
"119": "If everybody is the problem, check the common denominator. Bad news: it might be you. Good news: you can work on you.",
"120": "Don’t confuse feeling better with being better. Relief is not the same thing as recovery.",
"121": "You can’t stay sober on yesterday’s work. Recovery does not accept screenshots of old effort.",
"122": "The truth will set you free—after it pisses you off. Stay long enough to get to the freedom part.",
"123": "If you want what we have, do what we do. Not what we post. Not what we promise. What we do.",
"124": "The meeting you don’t want may be the one you need. Resistance sometimes points straight at the medicine.",
"125": "You don’t have to like the truth for it to work. Medicine rarely asks for a five-star review.",
"126": "Sobriety gave you a life. The steps teach you how to live in it. Not drinking opened the door. Recovery walks through it.",
"127": "Watch the feet, not the mouth. Promises are loud. Patterns tell the truth quietly.",
"128": "Pain is mandatory. Suffering is optional. Ask for help before pain hires a full-time narrator.",
"129": "If you’re not working on recovery, the disease is working on you. There is no neutral corner in an untreated mind.",
"130": "You can be right or you can be free. Choose carefully when your ego offers closing arguments.",
"131": "Sobriety is more than changing what’s in the glass. The same old life with an empty cup will still make you thirsty.",
"132": "Don’t let a bad five minutes rent the whole day. You can restart your day anytime.",
"133": "The answer is probably not more thinking. You have already held seventeen committee meetings in your head.",
"134": "The door swings both ways. You are free to leave—and always welcome to come back.",
"135": "No matter how far down the road you go, the ditch is still there. Long-term sobriety does not turn alcohol into a new idea.",
"136": "You can’t heal what you keep editing. Tell the story without making yourself the hero or the victim.",
"137": "If your plan requires nobody knowing, call somebody. Secrets love private transportation.",
"138": "An explanation is not always an amends. Sometimes the repair begins when I stop defending the damage.",
"139": "I don’t have to correct every wrong person. The world can survive without my emergency lecture.",
"140": "I can listen for the part that is true. Even clumsy feedback may be carrying useful mail.",
"141": "Humility doesn’t need an audience. The right thing still counts when nobody claps.",
"142": "I Can Say “I Don’T Know.”. Three words that make room for an actual answer.",
"143": "My feelings are real. They are not always in charge. I can honor them without handing them the keys.",
"144": "I am not owed comfort for telling the truth late. Honesty clears my side. It does not control their reaction.",
"145": "An amends is not a hostage negotiation. I clean up my side of the street for me without demanding forgiveness in return.",
"146": "I can change my mind without losing my identity. Growth is allowed to revise yesterday’s certainty.",
"147": "Not everything needs my response. Silence can be spiritual restraint, not defeat.",
"148": "I can be kind without being a doormat. Love and boundaries can sit in the same chair.",
"149": "I don’t have to announce my humility. It tends to leave the room when introduced.",
"150": "The inventory is mine. Other people’s defects do not belong on my worksheet.",
"151": "I can make repair without rewriting history. What happened happened. What I do next is still mine.",
"152": "Being Teachable Means Surviving The Sentence “Have You Considered…?”. Take a breath. Nobody confiscated your personality.",
"153": "I can help without running the show. Service has hands. Ego brings a megaphone.",
"154": "My character defects know how to sound reasonable. That is why I run the brilliant plan past another human.",
"155": "You woke up sober. The day already has something worth protecting.",
"156": "Ordinary is a miracle you get used to. Keys in the same place. Phone charged. Nobody furious. Look again.",
"157": "Some days recovery looks like rest. You are allowed to heal without producing evidence.",
"158": "Today doesn’t have to be beautiful. It just has to be lived without picking up.",
"159": "The quiet life is not the empty life. Peace stopped needing sirens to prove it was real.",
"160": "Chairling. \"Quiet for now\"",
"161": "Chairvana. \"Told you so\"",
"162": "Parking Lot Oracle. \"Still talking\"",
"163": "Driplet. \"Do not approach\"",
"164": "Pot Guardian. \"Third cup\"",
"165": "Caffeine Elder. \"Rarely brief\"",
"166": "Ringling. \"Any minute now\"",
"167": "Pocket Buzzard. \"Still drafting\"",
"168": "Dialer Supreme. \"Shocking advice\"",
"169": "Pencil Stub. \"Page one: blank\"",
"170": "Stepcrastinator. \"Very busy\"",
"171": "Truth Scribbler. \"Any day now\"",
"172": "Coiner. \"Has the box\"",
"173": "Chip Clanker. \"Second slice\"",
"174": "Anniversary Beast. \"Human after all\""
};

function tail(svc: string) {
  return svc === "facebook" ? "Free at https://recoverymisfits.org" : "Free at recoverymisfits.org. Link in bio.";
}

function ny(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", hourCycle: "h23" })
    .formatToParts(d).reduce((a: Record<string, string>, x) => (a[x.type] = x.value, a), {});
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

async function gql(key: string, query: string, variables: Record<string, unknown> = {}) {
  const r = await fetch(BUFFER, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
    body: JSON.stringify({ query, variables }),
  });
  if (r.status === 401 || r.status === 403) throw new Error("Buffer did not accept the key.");
  const j = await r.json().catch(() => null);
  if (!j) throw new Error("Buffer answered " + r.status);
  if (j.errors?.length) throw new Error("Buffer: " + j.errors.map((e: { message?: string }) => e.message).join("; "));
  return j.data;
}

type Ch = { id: string; name: string; service: string };
async function channels(key: string) {
  const found: Record<string, Ch> = {};
  const d = await gql(key, "query { account { organizations { id name } } }");
  for (const org of d.account.organizations) {
    const c = await gql(key, `query { channels(input:{organizationId:"${org.id}"}){ id name service } }`);
    for (const ch of c.channels as Ch[]) {
      const name = (ch.name || "").toLowerCase().replace(/ /g, "");
      const svc = (ch.service || "").toLowerCase();
      if (name.includes("misfit") && (svc === "instagram" || svc === "facebook")) found[svc] = ch;
    }
  }
  return found;
}

const CREATE = `mutation($input: CreatePostInput!){ createPost(input:$input){
  ... on PostActionSuccess { post { id dueAt } }
  ... on MutationError { message } } }`;

async function bufferPost(key: string, ch: Ch, text: string, url: string, when: Date, metas: (Record<string, unknown> | null)[]) {
  const base: Record<string, unknown> = {
    text, channelId: ch.id, schedulingType: "automatic", mode: "customScheduled",
    dueAt: when.toISOString().replace(/\.\d{3}Z$/, ".000Z"), assets: [{ image: { url } }],
  };
  let last = "?";
  for (const m of metas) {
    try {
      const d = await gql(key, CREATE, { input: m ? { ...base, metadata: m } : base });
      if (d.createPost?.post) return { ok: true, info: d.createPost.post.id };
      last = d.createPost?.message || "?";
    } catch (e) {
      last = String((e as Error).message);
    }
  }
  return { ok: false, info: last };
}

Deno.serve(async (req) => {
  const check = new URL(req.url).searchParams.has("check");
  const say = (body: Record<string, unknown>, status = 200) => {
    console.log(JSON.stringify(body));
    return Response.json(body, { status });
  };
  try {
    const bkey = Deno.env.get("BUFFER_API_KEY") || "";
    if (!bkey) return say({ ok: false, error: "BUFFER_API_KEY is not set" }, 500);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { day, hour } = ny();

    // Today's meme, the same one the site shows.
    const r = await fetch(SITE + "/data/meme-days.json", { headers: { "Cache-Control": "no-cache", "User-Agent": "misfits-post" } });
    const days = r.ok ? ((await r.json()).days || {}) : {};
    const f = String(days[day] || "");
    const ch = await channels(bkey);
    const { data: done } = await sb.from("porch_post_log").select("id")
      .eq("state", "posted").eq("kind", "meme").gte("at", new Date(Date.now() - 20 * 3600000).toISOString()).limit(1);
    const already = !!done?.length;

    if (check) {
      return say({ ok: true, mode: "check", buffer: "works", instagram: ch.instagram?.name || "NOT FOUND",
        facebook: ch.facebook?.name || "NOT FOUND", todays_meme: f || "NOT FOUND", already_posted_today: already });
    }
    if (hour !== SLOT) return say({ ok: true, skipped: "not the meme hour (" + hour + ")" });
    if (already) return say({ ok: true, skipped: "meme of the day already went out" });
    if (!/^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(f)) return say({ ok: false, error: "No meme of the day for " + day + " on the site" }, 502);
    if (!ch.instagram && !ch.facebook) return say({ ok: false, error: "Buffer has no Recovery Misfits channel connected." }, 500);

    const num = f.replace(/\.[^.]+$/, "");
    const url = SITE + "/assets/memes/" + f;
    const head = await fetch(url, { method: "HEAD", headers: { "User-Agent": "misfits-post" } });
    if (!head.ok) return say({ ok: false, error: "Today's meme picture would not open (" + head.status + ")" }, 502);
    const cap = ("Meme of the Day. " + (MEME_WORDS[num] || "")).trim();
    const page = SITE + "/meme/" + num + "/";
    const now = Date.now();
    const plan: [string, string, number, (Record<string, unknown> | null)[], string][] = [
      ["instagram", "Instagram post", 6, [{ instagram: { type: "post", shouldShareToFeed: true } }], tail("instagram")],
      ["facebook", "Facebook", 36, [{ facebook: { type: "post" } }, null], tail("facebook").replace("https://recoverymisfits.org", page)],
      ["instagram", "Instagram Story", 66, [{ instagram: { type: "story", shouldShareToFeed: false } }], tail("instagram")],
    ];
    const good: string[] = [], bad: string[] = [];
    for (const [svc, label, mins, metas, end] of plan) {
      if (!ch[svc]) continue;
      const res = await bufferPost(bkey, ch[svc], cap + "\n\n" + end, url, new Date(now + mins * 60000), metas);
      if (res.ok) good.push(label); else bad.push(label + ": " + res.info);
    }
    if (good.length) {
      await sb.from("porch_post_log").insert({ state: "posted", kind: "meme", title: "Meme of the day " + f, caption: cap, places: good.join(", ") });
    }
    return say({ ok: good.length > 0, meme: f, caption: cap, posted: good, refused: bad }, good.length ? 200 : 502);
  } catch (e) {
    return say({ ok: false, error: String((e as Error).message || e) }, 500);
  }
});
