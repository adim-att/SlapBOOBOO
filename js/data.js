// SlapBOOBOO: levels, people, story and secrets. Plain data: edit freely, no other file needs to change.
//
// LEVEL fields
//   name    shown on the level button and in the HUD
//   world   0..3 (Main Street, The Park, The Mall, City Hall): picks the background
//   slaps   how many slaps you get (like birds in Angry Birds)
//   goal    how many secrets you must expose to win
//   rate    seconds between people appearing (smaller = busier)
//   mix     who walks by, and how many of each (see PEOPLE below)
//   intro   people shown on "New face!" cards before the level starts
//   seed    any number: the same seed always gives the same order of people
//   boss    true on the final level (Mayor Pompadour)
// Stars: 1 = win, 2 = win with 75% accuracy, 3 = win with 90% accuracy and no grandma slapped.

window.SB_WORLDS = ["Main Street", "The Park", "The Mall", "City Hall"];

window.SB_LEVELS = [
  {name: "First Slap", world: 0, slaps: 9, goal: 5, rate: 1.9, seed: 11, mix: {walker: 8}, intro: ["walker"]},
  {name: "Morning Joggers", world: 0, slaps: 10, goal: 6, rate: 1.6, seed: 12, mix: {walker: 4, jogger: 6}, intro: ["jogger"]},
  {name: "Eyes on Phones", world: 0, slaps: 10, goal: 7, rate: 1.5, seed: 13, mix: {walker: 3, phone: 5, jogger: 2, cutout: 3}, intro: ["phone", "cutout"]},

  {name: "Nervous Ned", world: 1, slaps: 11, goal: 7, rate: 1.5, seed: 21, mix: {dodger: 6, walker: 3, granny: 2}, intro: ["dodger", "granny"]},
  {name: "Rainy Day", world: 1, slaps: 12, goal: 8, rate: 1.4, seed: 22, mix: {umbrella: 6, jogger: 3, dodger: 2, granny: 2}, intro: ["umbrella"]},
  {name: "Limbo Club", world: 1, slaps: 13, goal: 9, rate: 1.3, seed: 23, mix: {ducker: 6, umbrella: 3, phone: 3, granny: 2}, intro: ["ducker"]},

  {name: "Hard Hats", world: 2, slaps: 16, goal: 9, rate: 1.3, seed: 31, mix: {helmet: 5, skater: 2, walker: 3, cutout: 2}, intro: ["helmet"]},
  {name: "Skate Mall", world: 2, slaps: 13, goal: 9, rate: 1.15, seed: 32, mix: {skater: 6, dodger: 3, jogger: 2, cutout: 3, granny: 2}, intro: ["skater"]},
  {name: "VIP Lane", world: 2, slaps: 14, goal: 9, rate: 1.4, seed: 33, mix: {vip: 3, magician: 4, ducker: 3, walker: 2}, intro: ["vip", "magician"]},

  {name: "Abracadabra", world: 3, slaps: 15, goal: 10, rate: 1.1, seed: 41, mix: {magician: 5, umbrella: 3, helmet: 2, skater: 2, granny: 2, cutout: 2}},
  {name: "Protest Parade", world: 3, slaps: 17, goal: 12, rate: 0.95, seed: 42, mix: {walker: 2, jogger: 2, phone: 2, dodger: 2, umbrella: 2, ducker: 2, helmet: 1, skater: 2, magician: 2, vip: 1, granny: 3, cutout: 3}},
  {name: "Mayor Pompadour", world: 3, slaps: 20, goal: 6, rate: 1.6, seed: 43, boss: true, mix: {walker: 3, jogger: 2, granny: 2, cutout: 2, dodger: 1}, intro: ["mayor"]},
];

// Who walks the streets. "tip" is shown on the New face! card.
window.SB_PEOPLE = {
  walker: {name: "Regular Joe", tip: "Just walking. Click (or tap) to slap. Your arm needs a moment to reach, so aim a little ahead."},
  jogger: {name: "Jogger", tip: "Fast! Slap well ahead of where they are now."},
  phone: {name: "Phone Zombie", tip: "Stops to stare at the phone, then walks on. Wait for the stop."},
  cutout: {name: "Cardboard Decoy", tip: "Not a real person: no blinking, no walking legs. Slapping it wastes a slap."},
  dodger: {name: "Nervous Ned", tip: "Panics when your hand comes near and lunges FORWARD. Slap the spot in front of him."},
  granny: {name: "Grandma", tip: "Innocent! Slap her and she whacks you with her handbag. Costs points and the third star."},
  umbrella: {name: "Umbrella Guy", tip: "The umbrella blocks slaps. Strike while it's closed."},
  ducker: {name: "Limbo Larry", tip: "Leans back every couple of seconds and dodges everything. Time it."},
  helmet: {name: "Helmet Hank", tip: "First slap knocks the helmet off. Second slap gets the secret."},
  skater: {name: "Skater", tip: "Very fast and switches lanes. Watch where the board points."},
  vip: {name: "VIP + Bodyguards", tip: "Bodyguards hit back. Slap the gold VIP in the gap between them for big points."},
  magician: {name: "The Great Vanisho", tip: "Teleports every couple of seconds. Sparkles mean he's about to vanish."},
  mayor: {name: "Mayor Pompadour", tip: "Takes six slaps. Hides behind his NO COMMENT sign and dodges like Ned. Expose him!"},
};

window.SB_STORY = {
  intro: [
    "Meet BOOBOO. Grumpy, loud, and owner of the hardest open palm in the town of Gossipton.",
    "Last Tuesday somebody told the whole town BOOBOO's deepest secret: he still sleeps with a teddy bear named Mr. Buttons.",
    "Now BOOBOO wants answers. And in Gossipton, one good slap knocks the secrets right out of your head.",
    "Somebody leaked. Somebody will pay. Everybody gets exposed.",
  ],
  worlds: [
    "MAIN STREET. The gossip starts here. Lots of people, not many reflexes.",
    "THE PARK. Rumor says the leaker jogs here. The locals are jumpy. And the grandmas hit back.",
    "THE MALL. Helmets, skaters and VIPs with bodyguards. Somebody here knows who blabbed.",
    "CITY HALL. Every clue points to the top. Mayor Pompadour is giving a speech today.",
  ],
  ending: [
    "SLAP! The final secret floats out of the Mayor's perfect hair...",
    "\"It was me. I told everyone about Mr. Buttons... because I have a teddy bear too. Her name is Lady Fluffington.\"",
    "The crowd gasps. Then, one by one, the whole town admits it: everyone has a stuffed friend at home.",
    "BOOBOO doesn't feel angry anymore. Well. Slightly less angry. Gossipton throws him a parade.",
    "But old habits die hard. RUSH HOUR is now open: slap as long as you can and fill the Secret File.",
  ],
};

// Secrets that pop out of heads. "type" ties a secret to one kind of person; "any" can come from anyone.
window.SB_SECRETS = [
  ["any", "Still can't whistle. Has been practising since 1998."],
  ["any", "Talks to houseplants. The plants are named after ex-bosses."],
  ["any", "Puts ketchup on cereal."],
  ["any", "Cried during a cereal commercial. Twice."],
  ["any", "Sniffs new books. Also old books. Also library books."],
  ["any", "Waves back at people who were waving at someone else."],
  ["any", "Says 'you too' when the waiter says 'enjoy your meal'."],
  ["any", "Has never once read the terms and conditions."],
  ["any", "Pretends to know how to fold a fitted sheet."],
  ["any", "Owns 14 rubber ducks. Each one has a backstory."],
  ["any", "Practises award speeches in the shower."],
  ["any", "Still sleeps with the hallway light on."],
  ["any", "Once got stuck in a revolving door for three laps."],
  ["any", "Laughs at jokes, understands them an hour later."],
  ["any", "Uses the same password for everything: 'password2'."],
  ["any", "Secretly loves pineapple pizza. Publicly hates it."],
  ["any", "Was afraid of the dark until age 31."],
  ["any", "Named the house spider Gerald. Gerald pays no rent."],
  ["any", "Microwaves coffee three times and never drinks it."],
  ["any", "Pushes 'pull' doors. Every single time."],
  ["any", "Dances in the elevator when nobody is watching. Somebody is watching."],
  ["any", "Has a fake laugh for the dentist."],
  ["any", "Ate the last cookie and blamed the dog. Does not own a dog."],
  ["any", "Still uses the calculator for 7 x 8."],
  ["any", "Writes 'Happy Birthday' in cards and spells it wrong."],
  ["any", "Sang into a hairbrush this morning. Got a standing ovation from the cat."],
  ["any", "Lost a staring contest to a pigeon."],
  ["any", "Thinks the moon follows their car. Personally."],
  ["any", "Owns a framed photo of a sandwich."],
  ["any", "Says 'awesome' to the self-checkout machine."],
  ["walker", "Walks this street every day just to pet one specific cat."],
  ["walker", "Is walking nowhere. Just likes looking busy."],
  ["walker", "Forgot where the car is parked. In 2019."],
  ["jogger", "Only jogs when people are looking."],
  ["jogger", "The headband is purely decorative."],
  ["jogger", "Is jogging away from a dentist appointment."],
  ["phone", "Is not texting. Just scrolling the calculator app."],
  ["phone", "Has 4,812 unread emails and feels fine about it."],
  ["phone", "Phone has been dead for an hour. Still staring."],
  ["dodger", "Is scared of butterflies. Specifically the blue ones."],
  ["dodger", "Flinched at a sneeze and fell into a fountain."],
  ["dodger", "Still checks under the bed. Every night. Twice."],
  ["umbrella", "It has not rained in eleven days."],
  ["umbrella", "The umbrella was stolen from a fancy hotel."],
  ["umbrella", "Uses the umbrella to hide from neighbours."],
  ["ducker", "Practises limbo in the kitchen at 3 am."],
  ["ducker", "Threw out his back doing limbo at a wedding. Did it again."],
  ["ducker", "Learned the lean from a movie. Watched it 200 times."],
  ["helmet", "Wears the helmet to the shower."],
  ["helmet", "Has never ridden a bike. The helmet is a lifestyle."],
  ["helmet", "Bald spot. The helmet hides a bald spot."],
  ["skater", "Can't stop. Has never known how to stop."],
  ["skater", "The skateboard has a name: Brenda."],
  ["skater", "Is 47 years old and lives for this."],
  ["vip", "The gold suit is spray paint."],
  ["vip", "The bodyguards are his cousins. He pays them in sandwiches."],
  ["vip", "Is famous for one viral video of a sneeze."],
  ["magician", "Can't actually do card tricks. Only the vanishing part."],
  ["magician", "Vanishes to avoid paying for lunch."],
  ["magician", "The rabbit in the hat is a sock puppet."],
  ["mayor", "Hair is 40% hairspray, 60% confidence."],
  ["mayor", "Lost the town's golden key. In a sofa."],
  ["mayor", "Rehearses speeches to a mirror. The mirror is unimpressed."],
  ["mayor", "Bribed the bakery for a statue made of bread."],
  ["mayor", "Cheats at bingo night. Every bingo night."],
  ["mayor", "Leaked Mr. Buttons. Owns a teddy bear named Lady Fluffington."],
];

// Glove colours unlocked by total secrets exposed.
window.SB_GLOVES = [
  ["Bare Hand", "#f2b48a", 0],
  ["Boxing Red", "#ff4d5a", 25],
  ["Gardener Green", "#5fd068", 60],
  ["Royal Purple", "#a77bff", 120],
  ["Solid Gold", "#ffd23f", 200],
  ["Banana", "#fff27a", 350],
];
