# CREW JANUARY 2027 — every post, comment and like. Times are Eastern.
# Bill and Silky quotes were checked word for word against the Big Book (anonpress.org page-by-page copy, 30 Dec 2026).

BILL = [  # (page, quote)  one reel a day, 7:00 AM, book order
 (8, "I had met my match. I had been overwhelmed. Alcohol was my master."),
 (8, "No words can tell of the loneliness and despair I found in that bitter morass of self-pity."),
 (12, "He was on a different footing. His roots grasped a new soil."),
 (12, "Why don't you choose your own conception of God?"),
 (12, "It was only a matter of being willing to believe in a Power greater than myself."),
 (12, "Nothing more was required of me to make my beginning."),
 (13, "There I humbly offered myself to God, as I then understood Him, to do with me as He would."),
 (14, "There was a sense of victory, followed by such a peace and serenity as I had never known."),
 (14, "Simple, but not easy; a price had to be paid."),
 (15, "It is a design for living that works in rough going."),
 (17, "We are people who normally would not mix."),
 (17, "The tremendous fact for every one of us is that we have discovered a common solution."),
 (23, "Therefore, the main problem of the alcoholic centers in his mind, rather than in his body."),
 (24, "The fact is that most alcoholics, for reasons yet obscure, have lost the power of choice in drink."),
 (24, "Our so-called will power becomes practically nonexistent."),
 (25, "If you are as seriously alcoholic as we were, we believe there is no middle-of-the-road solution."),
 (30, "Most of us have been unwilling to admit we were real alcoholics."),
 (30, "The idea that somehow, someday he will control and enjoy his drinking is the great obsession of every abnormal drinker."),
 (30, "The persistence of this illusion is astonishing."),
 (30, "We learned that we had to fully concede to our innermost selves that we were alcoholics. This is the first step in recovery."),
 (30, "The delusion that we are like other people, or presently may be, has to be smashed."),
 (30, "We alcoholics are men and women who have lost the ability to control our drinking."),
 (30, "Over any considerable period we get worse, never better."),
 (30, "We are like men who have lost their legs; they never grow new ones."),
 (31, "We do not like to pronounce any individual as alcoholic, but you can quickly diagnose yourself."),
 (31, "If anyone who is showing inability to control his drinking can do the right-about-face and drink like a gentleman, our hats are off to him."),
 (33, "Once an alcoholic, always an alcoholic."),
 (37, "Whatever the precise definition of the word may be, we call this plain insanity."),
 (42, "I saw that will power and self-knowledge would not help in those strange mental blank spots."),
 (43, "The alcoholic at certain times has no effective mental defense against the first drink."),
 (43, "His defense must come from a Higher Power."),
]

SILKY = [  # (day, his own handwritten line, real Doctor's Opinion line) 11:00 AM
 (2, "In my opinion... you aren't a bad person getting good. You're a sick person getting well.",
     "Men and women drink essentially because they like the effect produced by alcohol."),
 (6, "In my opinion... one drink is never one drink for this patient.",
     "the phenomenon of craving is limited to this class and never occurs in the average temperate drinker."),
 (10, "In my opinion... 'just a few' is the most expensive phrase in medicine.",
     "They are restless, irritable and discontented, unless they can again experience the sense of ease and comfort which comes at once by taking a few drinks"),
 (14, "In my opinion... if it felt normal, that's exactly the problem.",
     "To them, their alcoholic life seems the only normal one."),
 (18, "In my opinion... I can treat the body. The mind needs your people.",
     "This is repeated over and over, and unless this person can experience an entire psychic change there is very little hope of his recovery."),
 (22, "In my opinion... you can't think your way out of what you drank your way into.",
     "The sensation is so elusive that, while they admit it is injurious, they cannot after a time differentiate the true from the false."),
 (26, "In my opinion... the prescription is simple. Filling it is the hard part.",
     "The only relief we have to suggest is entire abstinence."),
 (30, "In my opinion... I've seen it happen. Don't quit before yours.",
     "once a psychic change has occurred, the very same person who seemed doomed, who had so many problems he despaired of ever solving them, suddenly finds himself easily able to control his desire for alcohol"),
]
SILKY_CAP = ["Take as directed. Refills: unlimited. 🩺", "Doctor's orders. Ask the alcoholics in the comments, they know more than I do.",
  "Second opinion? Go to a meeting and get about forty of them.", "Chart updated. Patient advised to call another alcoholic. 📋",
  "I only treat the body. Your people treat the rest. Stick together.", "Office hours: always. But honestly, your sponsor's are better.",
  "Prescription filled at any meeting, no copay. 🩺", "I've watched it work for years. Keep coming back."]

DOC_CAPS = [""]  # no caption, ever. same card every day.

LOIS_CARDS = [  # (day, saying, small line, caption)
 (3, "Let it begin with me.", "💜 Al-Anon", "Sweeping my own side of the street today. 💜"),
 (8, "One day at a time.", "💜 Al-Anon", "Just today. I can do just today. 💜"),
 (13, "Detach with love.", "💜 Al-Anon", "Love him. Not his disease. Big difference, ladies. 💜"),
 (18, "How important is it?", "💜 Al-Anon", "Asked myself this three times before lunch. 😅💜"),
 (23, "Live and let live.", "💜 Al-Anon", "His program is his. Mine is mine. 💜"),
 (28, "Keep coming back.", "💜 Al-Anon", "It works. I'm proof. 💜"),
]
LOIS_SELFIE_DAYS = [d for d in range(1, 32) if d not in [c[0] for c in LOIS_CARDS]]  # 25 days, selfies 1..25 in order
LOIS_SELFIE_CAPS = {1: "New year, same proud wife. 💜", 4: "", 6: "", 9: "My man's paying rent on his sobriety today, so I'm going shopping. 😘",
  12: "", 15: "#proudwife", 17: "", 20: "", 22: "", 25: "Al-Anon tonight, then cocoa. 💜", 27: "", 29: "", 31: "That's a wrap on January, babes. 💜"}

AA3 = [  # (day, kind, text) 5:30 PM. selfie = caption is the service line; card = slogan on black typewriter card
 (2, "selfie", "Chairs are out. Coffee's on. Somebody's gotta. ☕"),
 (4, "card", "Easy Does It"),
 (6, "selfie", "Chaired the 7 o'clock. Who's making coffee Thursday?"),
 (8, "card", "First Things First"),
 (10, "selfie", "New guy showed up shaking. Gave him my number. That's the job."),
 (12, "card", "Live and Let Live"),
 (14, "selfie", "Twelfth step call tonight. Bringing a buddy. Never go alone."),
 (16, "card", "One Day at a Time"),
 (18, "selfie", "Somebody stacked the chairs before I got there. Love this program."),
 (20, "card", "Keep It Simple"),
 (22, "selfie", "Took the newcomer to breakfast after the meeting. Pancakes are service too. 🥞"),
 (24, "card", "Think Think Think"),
 (26, "selfie", "Ashtrays emptied, floor swept, coffee pot clean. Same as every week."),
 (28, "card", "Keep Coming Back"),
 (30, "selfie", "Need two people to cover the Saturday meeting. Hands up. ✋"),
]

IGGY = [  # (day, order#, caption) Sundays 6:00 AM
 (3, 1, "This week's orders. 🫡 Done it? High five me."),
 (10, 2, "Orders, week two. Pick one this week. Not next week, chump. 🫡"),
 (17, 3, "You got one? Good. Now USE the phone. 🫡"),
 (24, 4, "Pick a meeting. Make it yours. Show up every week. 🫡"),
 (31, 5, "Coffee doesn't make itself. Neither does a sober life. 🫡"),
]
IGGY_ORDERS = {1: "...TO GO TO A MEETING", 2: "...TO GET A SPONSOR", 3: "...TO CALL YOUR SPONSOR", 4: "...TO GET A HOME GROUP", 5: "...TO MAKE THE COFFEE"}

EBSTER = [  # (day, polaroid title, story caption) 2:40 PM, late in the month
 (19, "Missed my bus. Next one dropped me at a meeting.",
  "Missed my bus this morning and was mad about it. The next one let me off right in front of a meeting I didn't know was there. God shot. 🙌 Got one? Drop it below."),
 (22, "Wrong number. Right guy.",
  "Dialed my sponsor and got the wrong number. Guy on the other end said he was 3 days sober and nobody had called him. We talked an hour. God shot. 🙌"),
 (25, "Car wouldn't start. Neighbor needed a ride to his first meeting.",
  "Car wouldn't start, so I walked. Ran into my neighbor on the porch, said he'd been thinking about going to a meeting. Walked him there. God shot. Where'd you see God this week?"),
 (28, "Found my old chip in a coat pocket on my worst day.",
  "Rough morning. Grabbed a coat I hadn't worn in years and there's my old 30-day chip in the pocket. Coincidence? I don't think so. God shot. 🙏"),
 (31, "Sunrise on the way to the 6 AM.",
  "Didn't want to get up for the 6 AM. Did anyway. Got this sunrise for free. God doesn't send a bill. What's your God shot from January?"),
]

# crew comments (fair game for everyone, Bill and Doc included as COMMENTS, never as quotes)
LOIS_ON_BILL = ["Good one, babe 💜", "I love you, keep going 💜", "That's my man. 😘", "Preach, honey. 💜", "Read that one twice. 💜", "Proud of you, Bill. 💜", "🥰💜", "Mmhm. 💜"]
DOC_ON_BILL = ["Faith without works is dead, Bill.", "Good. Now go help somebody.", "Trust God, clean house, help others.", "Less posting, more twelfth-stepping. 😉", "👍"]
AA3_ON = ["Coffee's on if anybody wants to talk about this one. ☕", "Bring this to the meeting tonight.", "👊", "Needed that.", "Saving this for my sponsee."]
IGGY_ON = ["Read it. Now go to a meeting, chump.", "Good. Now put the phone down and call someone.", "🫡", "Show's over. Go do it."]
SILKY_ON = ["Ask the alcoholics in here. They'll tell you better than I can.", "Clinically speaking: true.", "Stick together, folks. That's the treatment."]
EBSTER_ON = ["Here's my question: what's one thing you'd be willing to believe today?", "That one hit me.", "🙌", "Where did you see that in your own story?"]
BILL_ON = ["Beautiful. Keep going, friend.", "Thank you for this.", "That's the heart of it right there.", "🙏"]
GODSQUAD = ["Pray about it. 🙏", "Listen. He's talking.", "Grace showed up. ✨", "Somebody's praying for you right now. 🙏", "Be still a minute. ✨",
  "He's not done with you yet. 🙏", "Ask Him in the morning. Thank Him at night.", "That's not luck. ✨", "Sit quiet. Ask for the next right thing. 🙏",
  "God's here. Even in this. ✨", "Turn it over. 🙏", "You weren't brought this far to be dropped. ✨"]
