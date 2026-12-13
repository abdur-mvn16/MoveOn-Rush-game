// ============================================================
//  MoveOn Delivery Rush : GAME SETTINGS (edit freely)
//  Change the numbers / text below, save, then reload the game.
// ============================================================
window.GAME_CONFIG = {

  // ---------------- ADMIN PANEL (online settings) ----------------
  // The Google Apps Script "Web app" URL (ends in /exec). When this is set, the admin
  // panel (admin.html) controls coupons, game on/off, time, divisions and the online
  // leaderboard, and winners get their coupon code by phone number.
  // The coupon / game values in THIS file are then only a fallback for when the
  // server can't be reached. Leave it "" to keep everything on the device (old way).
  api: "https://script.google.com/macros/s/AKfycbxmINZFCZaCb2VZw-bTiUy8pWzoWfvj0LyEa73muflrrwgHkkhyCa6fL1An_ifxjVyStg/exec",

  // Total time for the mission, in seconds (5 minutes; a normal player needs about 4)
  timeLimit: 300,

  // Parcels per mission (one customer each)
  deliveries: 5,

  // Route length of each delivery leg, [shortest, longest] (one city block is about 54)
  legDistance: [430, 680],

  // ---------------- WEATHER + DAY / NIGHT ----------------
  // Picked at random every game. weather = chance weights.
  weather: { clear: 50, rain: 30, storm: 20 },
  // the game starts at one of these hours (24 h clock), then the day moves on
  startHours: [7.5, 11, 14.5, 17, 19.5, 22],
  hoursPerMinute: 1.2,     // in-game hours that pass per real minute

  // People walking on the footpaths (hitting one = game over, no coupon)
  pedestrians: 90,

  // Blue police pick-ups on the road (the police jeep rams the thief for 10 s)
  policePickups: 3,

  // ---------------- COUPONS ----------------
  // A player gets the HIGHEST tier whose minScore they reach.
  // Tiers are checked from top to bottom, so keep the biggest first.
  // code: the SAME easy code every winner of that tier gets. Create these exact
  //       codes in MoveOn's coupon system (one use per customer).
  //       Delete the code line to give random codes (prefix-XXXXX) instead.
  coupons: [
    { tier: "গোল্ড",   minScore: 7000, discount: "৳৫০০ ছাড়", minOrder: "৳৩,০০০", prefix: "MOGOLD", code: "RUSH500" },
    { tier: "সিলভার", minScore: 5200, discount: "৳২৫০ ছাড়", minOrder: "৳২,০০০", prefix: "MOSILV", code: "RUSH250" },
    { tier: "ব্রোঞ্জ",  minScore: 1500, discount: "৳১০০ ছাড়", minOrder: "৳১,০০০", prefix: "MOBRNZ", code: "RUSH100" }
  ],

  // Days the coupon stays valid after winning
  validDays: 7,

  // Text shown under the coupon
  couponNote: "MoveOn থেকে কেনাকাটায় চেকআউটে কোডটি ব্যবহার করুন।",

  // true = shows "প্রোটোটাইপ: আসল কুপন নয়" (keep true until coupons
  // are connected to MoveOn's real coupon system / server)
  demoMode: true,

  // ---------------- SCORING ----------------
  score: {
    perDelivery: 1000,   // each parcel delivered
    perSecondLeft: 15,   // time bonus at the end
    perHealth: 10,       // parcel condition bonus (0-100)
    perBox: 150          // each MoveOn box collected
  },

  // MOVO speaks the lines (Bangla voice clips in audio/movo/). false = text only
  movoVoice: true,

  // ---------------- STORY MODE ----------------
  // Story Mode plays the divisions below one after another (level 1 = first in the list).
  // The coupon in Story Mode is given only after the LAST level, by the average score per level.
  story: { couponByAverage: true },

  // ---------------- LEADERBOARD ----------------
  // How many names each leaderboard shows (Free Mode and Story Mode have their own boards)
  leaderboardSize: 20,

  // ---------------- DIVISIONS (বিভাগ) ----------------
  // Free Mode: the player picks any division. Story Mode: they are played in THIS order.
  //   en          : English name (shown small on the card)
  //   tagline     : one line under the name
  //   mult        : score multiplier (risk reward)
  //   risk        : 1-4, shown as bars on the card
  //   traffic     : 0-1, how much of the traffic is on the road
  //   trafficSpeed: traffic speed factor
  //   puddles     : number of waterlogged spots (rain adds 6, storm adds 10; max 26)
  //   thiefDelay  : seconds after pickup before the parcel thief comes
  //   thiefSpeed  : thief speed factor (1 = normal)
  //   damage      : crash damage factor
  //   customers   : names of the 5 delivery customers (shown on the map)
  //   theme       : the look AND road layout (dhaka, chattogram, sylhet, khulna, barishal, rajshahi, rangpur, mymensingh)
  //   thieves     : how many parcel thieves come (1-4), thiefGap = seconds between them
  //   legDistance : (optional) delivery leg length for this division, overrides the one above
  //   closures / medians / roadworks / bumps : closed streets, centre dividers,
  //                 kerb hazards (roadworks, parked rickshaws, carts), speed breakers
  zones: [
    { name: "ঢাকা", en: "Dhaka", tagline: "মেগাসিটি ও ব্যস্ত হাইওয়ে", risk: 1, label: "লেভেল ১", theme: "dhaka",
      thieves: 1, thiefGap: 12, closures: 0, medians: 4, roadworks: 4, bumps: 2,
      mult: 1.0, traffic: 0.75, trafficSpeed: 0.9, puddles: 4, thiefDelay: 14, thiefSpeed: 0.80, damage: 0.8,
      note: "মেট্রোরেল, ফ্লাইওভার, গার্মেন্টস, টং দোকান আর বাস-রিকশার জ্যাম।",
      customers: ["গুলশান", "মিরপুর ১০", "ধানমন্ডি", "উত্তরা", "মতিঝিল"] },
    { name: "চট্টগ্রাম", en: "Chattogram", tagline: "পাহাড়ি আঁকাবাঁকা পথ ও সমুদ্রসৈকত", risk: 1, label: "লেভেল ২", theme: "chattogram",
      thieves: 1, thiefGap: 12, closures: 0, medians: 2, roadworks: 5, bumps: 3,
      mult: 1.1, traffic: 0.6, trafficSpeed: 0.95, puddles: 5, thiefDelay: 12, thiefSpeed: 0.85, damage: 0.9,
      note: "একপাশে সবুজ পাহাড়, অন্যপাশে সমুদ্র। বন্দরে কনটেইনার ট্রাক।",
      customers: ["আগ্রাবাদ", "পতেঙ্গা", "কক্সবাজার", "টেকনাফ", "রাঙামাটি"] },
    { name: "সিলেট", en: "Sylhet", tagline: "চা বাগান ও পাথুরে নদীর পথ", risk: 2, label: "লেভেল ৩", theme: "sylhet",
      thieves: 2, thiefGap: 12, closures: 0, medians: 2, roadworks: 8, bumps: 4,
      mult: 1.2, traffic: 0.55, trafficSpeed: 1.0, puddles: 7, thiefDelay: 10, thiefSpeed: 0.9, damage: 0.95,
      note: "টিলার মাঝে চা বাগান, পাথরবাহী ট্রাক, ভাঙা রাস্তা আর কুয়াশা।",
      customers: ["জিন্দাবাজার", "জাফলং", "ভোলাগঞ্জ", "শ্রীমঙ্গল", "মৌলভীবাজার"] },
    { name: "খুলনা", en: "Khulna", tagline: "সুন্দরবন ও চিংড়ি ঘেরের বাঁধ", risk: 2, label: "লেভেল ৪", theme: "khulna",
      thieves: 2, thiefGap: 11, closures: 1, medians: 2, roadworks: 8, bumps: 5,
      mult: 1.3, traffic: 0.6, trafficSpeed: 1.0, puddles: 9, thiefDelay: 9, thiefSpeed: 0.95, damage: 1.0,
      note: "ইট বিছানো রাস্তা, চিংড়ি ঘের, ম্যানগ্রোভ জঙ্গল আর নদীতে ট্রলার।",
      customers: ["খালিশপুর", "মোংলা", "বাগেরহাট", "সাতক্ষীরা", "যশোর"] },
    { name: "বরিশাল", en: "Barishal", tagline: "নদীমাতৃক ও খাল-বিলের রাস্তা", risk: 3, label: "লেভেল ৫", theme: "barishal",
      thieves: 2, thiefGap: 10, closures: 1, medians: 3, roadworks: 9, bumps: 8,
      mult: 1.45, traffic: 0.65, trafficSpeed: 1.05, puddles: 12, thiefDelay: 8, thiefSpeed: 1.0, damage: 1.05,
      note: "নদী-খাল, কালভার্ট, নারকেল-সুপারি বাগান আর ভাসমান পেয়ারা বাজার।",
      customers: ["সদর রোড", "ঝালকাঠি", "পিরোজপুর", "ভোলা", "পটুয়াখালী"] },
    { name: "রাজশাহী", en: "Rajshahi", tagline: "আমবাগান ও বরেন্দ্র ভূমি", risk: 3, label: "লেভেল ৬", theme: "rajshahi",
      thieves: 3, thiefGap: 10, closures: 1, medians: 5, roadworks: 9, bumps: 6,
      mult: 1.6, traffic: 0.75, trafficSpeed: 1.1, puddles: 8, thiefDelay: 6, thiefSpeed: 1.05, damage: 1.1,
      note: "সোজা চওড়া রাস্তা, আমবাগান, লাল মাটি আর পদ্মার চর। চোর ৩টা।",
      customers: ["সাহেব বাজার", "চাঁপাইনবাবগঞ্জ", "নওগাঁ", "বগুড়া", "পাবনা"] },
    { name: "রংপুর", en: "Rangpur", tagline: "সমতল ভূমি ও তিস্তার চর", risk: 4, label: "লেভেল ৭", theme: "rangpur",
      thieves: 3, thiefGap: 9, closures: 2, medians: 6, roadworks: 12, bumps: 8,
      mult: 1.8, traffic: 0.85, trafficSpeed: 1.15, puddles: 12, thiefDelay: 4, thiefSpeed: 1.1, damage: 1.2,
      note: "ধানক্ষেত, বাঁশঝাড়, ইউক্যালিপটাসের সারি আর ঘন কুয়াশা। চোর ৩টা।",
      customers: ["জাহাজ কোম্পানি মোড়", "দিনাজপুর", "কুড়িগ্রাম", "লালমনিরহাট", "নীলফামারী"] },
    { name: "ময়মনসিংহ", en: "Mymensingh", tagline: "হাওর, শালবন ও গারো পাহাড়", risk: 4, label: "লেভেল ৮", theme: "mymensingh",
      thieves: 4, thiefGap: 9, closures: 2, medians: 8, roadworks: 14, bumps: 9,
      mult: 2.0, traffic: 1.0, trafficSpeed: 1.2, puddles: 16, thiefDelay: 3, thiefSpeed: 1.15, damage: 1.25,
      note: "শালবনের লাল মাটির রাস্তা, হাওরের পানি, গারো পাহাড়। চোর ৪টা!",
      customers: ["চরপাড়া", "মধুপুর", "নেত্রকোনা", "শেরপুর", "জামালপুর"] }
  ]
};
