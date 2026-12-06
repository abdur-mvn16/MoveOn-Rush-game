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
  coupons: [
    { tier: "গোল্ড",   minScore: 5200, discount: "৳৫০০ ছাড়", minOrder: "৳৩,০০০", prefix: "MOGOLD" },
    { tier: "সিলভার", minScore: 3800, discount: "৳২৫০ ছাড়", minOrder: "৳২,০০০", prefix: "MOSILV" },
    { tier: "ব্রোঞ্জ",  minScore: 1000, discount: "৳১০০ ছাড়", minOrder: "৳১,০০০", prefix: "MOBRNZ" }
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

  // ---------------- CUSTOMERS (area names) ----------------
  customers: ["গুলশান", "উত্তরা", "ধানমন্ডি"]
};
