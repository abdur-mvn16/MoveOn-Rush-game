// ============================================================
//  MoveOn Delivery Rush : GAME SETTINGS (edit freely)
//  Change the numbers / text below, save, then reload the game.
// ============================================================
window.GAME_CONFIG = {

  // Total time for the mission, in seconds
  timeLimit: 140,

  // ---------------- COUPONS ----------------
  // A player gets the HIGHEST tier whose minScore they reach.
  // Tiers are checked from top to bottom, so keep the biggest first.
  // code: the SAME easy code every winner of that tier gets. Create these exact
  //       codes in MoveOn's coupon system (one use per customer).
  //       Delete the code line to give random codes (prefix-XXXXX) instead.
  coupons: [
    { tier: "গোল্ড",   minScore: 5200, discount: "৳৫০০ ছাড়", minOrder: "৳৩,০০০", prefix: "MOGOLD", code: "RUSH500" },
    { tier: "সিলভার", minScore: 3800, discount: "৳২৫০ ছাড়", minOrder: "৳২,০০০", prefix: "MOSILV", code: "RUSH250" },
    { tier: "ব্রোঞ্জ",  minScore: 1000, discount: "৳১০০ ছাড়", minOrder: "৳১,০০০", prefix: "MOBRNZ", code: "RUSH100" }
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

  // ---------------- ZONES ----------------
  // The player picks a zone before the mission. Higher risk = more points.
  //   mult        : score multiplier (risk reward)
  //   risk        : 1-4, shown as bars on the card
  //   traffic     : 0-1, how much of the traffic is on the road
  //   trafficSpeed: traffic speed factor
  //   puddles     : number of waterlogged spots (max 18)
  //   thiefDelay  : seconds after pickup before the parcel thief comes
  //   thiefSpeed  : thief speed factor (1 = normal)
  //   damage      : crash damage factor
  //   customers   : 3 delivery spots (names shown on the map)
  //   theme       : the look of the area: gulshan, dhanmondi, mirpur, mohammadpur
  //   thieves     : how many parcel thieves come (1-4), thiefGap = seconds between them
  //   closures / medians / roadworks / bumps : closed streets, centre dividers,
  //                 kerb hazards (roadworks, parked rickshaws, carts), speed breakers
  zones: [
    { name: "গুলশান",      risk: 1, label: "সহজ",          theme: "gulshan",     thieves: 1, thiefGap: 12, closures: 0, medians: 0, roadworks: 3,  bumps: 2,
      mult: 1.0,  traffic: 0.40, trafficSpeed: 0.9,  puddles: 3,  thiefDelay: 14, thiefSpeed: 0.80, damage: 0.8,
      note: "কাচের টাওয়ার, চওড়া রাস্তা। চোর ১টা। শুরু করার জন্য ভালো।", customers: ["গুলশান ১", "গুলশান ২", "বনানী"] },
    { name: "ধানমন্ডি",    risk: 2, label: "মাঝারি",        theme: "dhanmondi",   thieves: 2, thiefGap: 12, closures: 0, medians: 3, roadworks: 7,  bumps: 4,
      mult: 1.25, traffic: 0.60, trafficSpeed: 1.0,  puddles: 7,  thiefDelay: 9,  thiefSpeed: 0.95, damage: 1.0,
      note: "লেকের পাড়, রিকশার ভিড়, স্পিড ব্রেকার। চোর ২টা।", customers: ["ধানমন্ডি ২৭", "জিগাতলা", "কলাবাগান"] },
    { name: "মিরপুর",      risk: 3, label: "কঠিন",          theme: "mirpur",      thieves: 3, thiefGap: 10, closures: 1, medians: 6, roadworks: 11, bumps: 7,
      mult: 1.5,  traffic: 0.85, trafficSpeed: 1.1,  puddles: 11, thiefDelay: 6,  thiefSpeed: 1.05, damage: 1.1,
      note: "স্টেডিয়াম এলাকা, বাস আর CNG, একটা রাস্তা বন্ধ। চোর ৩টা।", customers: ["মিরপুর ১০", "কাজীপাড়া", "পল্লবী"] },
    { name: "মোহাম্মদপুর", risk: 4, label: "সবচেয়ে বেশি রিস্ক", theme: "mohammadpur", thieves: 4, thiefGap: 9,  closures: 2, medians: 9, roadworks: 16, bumps: 10,
      mult: 2.0,  traffic: 1.0,  trafficSpeed: 1.2,  puddles: 16, thiefDelay: 3,  thiefSpeed: 1.15, damage: 1.25,
      note: "ঘিঞ্জি গলি, ঝুলন্ত তার, খোঁড়া রাস্তা, ২টা রাস্তা বন্ধ। চোর ৪টা!", customers: ["আসাদ গেট", "শ্যামলী", "বছিলা"] }
  ]
};
