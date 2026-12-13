/**
 * MoveOn Delivery Rush : online settings, coupons and leaderboard (Google Apps Script)
 *
 * Lives inside a Google Sheet (Extensions > Apps Script). The sheet IS the database:
 *   Settings  : game on/off, demo label, time limit, parcels, closed divisions ...
 *   Coupons   : one row per tier (name, min score, discount, min order, fixed code)
 *   CodePool  : unique one-time codes from MoveOn's coupon system (optional)
 *   Winners   : who got which coupon (name, phone, score, time)
 *   Scores    : online leaderboard
 *
 * The game and admin.html talk to this script through one URL (Deploy > Web app).
 * Admin password: Project Settings > Script properties > ADMIN_PASSWORD
 * First time: run setup() once from the editor.
 */

var SHEETS = {
  Settings: ['key', 'value', 'note'],
  Coupons:  ['tier', 'minScore', 'discount', 'minOrder', 'code'],
  CodePool: ['tier', 'code', 'phone', 'name', 'time'],
  Winners:  ['time', 'name', 'phone', 'tier', 'code', 'score', 'mode', 'division'],
  Scores:   ['id', 'time', 'mode', 'name', 'score', 'division', 'vehicle', 'level', 'done']
};

var DEFAULT_SETTINGS = [
  ['gameOn', true, 'false = game closed (campaign over)'],
  ['offMessage', 'ক্যাম্পেইন শেষ হয়েছে। নতুন ক্যাম্পেইনের জন্য MoveOn-এর পেজে চোখ রাখুন!', 'shown when the game is closed'],
  ['demoMode', true, 'true = shows "প্রোটোটাইপ: আসল কুপন নয়"'],
  ['storyOn', true, 'false = Story Mode hidden'],
  ['timeLimit', 300, 'seconds per mission'],
  ['deliveries', 5, 'parcels per mission (1-8)'],
  ['zonesOff', '', 'Free Mode divisions that are closed, comma separated'],
  ['validDays', 7, 'days a coupon stays valid'],
  ['couponNote', 'MoveOn থেকে কেনাকাটায় চেকআউটে কোডটি ব্যবহার করুন।', 'text under the coupon'],
  ['onePerPhone', true, 'true = one coupon per phone number'],
  ['minPlaySeconds', 45, 'a coupon or score needs at least this many seconds of play'],
  ['maxScore', 30000, 'scores above this are refused (cheat guard)'],
  ['leaderboardSize', 20, 'names shown on the leaderboard']
];

var DEFAULT_COUPONS = [
  ['গোল্ড',   7000, '৳৫০০ ছাড়', '৳৩,০০০', 'RUSH500'],
  ['সিলভার', 5200, '৳২৫০ ছাড়', '৳২,০০০', 'RUSH250'],
  ['ব্রোঞ্জ',  1500, '৳১০০ ছাড়', '৳১,০০০', 'RUSH100']
];

/* ---------- run once from the editor ---------- */
function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
      sh.setFrozenRows(1);
    }
  });
  var st = ss.getSheetByName('Settings');
  if (st.getLastRow() < 2) st.getRange(2, 1, DEFAULT_SETTINGS.length, 3).setValues(DEFAULT_SETTINGS);
  var cp = ss.getSheetByName('Coupons');
  if (cp.getLastRow() < 2) cp.getRange(2, 1, DEFAULT_COUPONS.length, 5).setValues(DEFAULT_COUPONS);
  // keep codes and phone numbers as plain text (no lost leading zero)
  ss.getSheetByName('CodePool').getRange('B:C').setNumberFormat('@');
  ss.getSheetByName('Winners').getRange('C:C').setNumberFormat('@');
  ss.getSheetByName('Winners').getRange('E:E').setNumberFormat('@');
  var first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  return 'Setup done. Now add ADMIN_PASSWORD in Project Settings > Script properties.';
}

/* ---------- web entry points ---------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  return out(handle(p.action || 'config', p));
}
function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out({ ok: false, error: 'bad request' }); }
  return out(handle(body.action, body));
}
function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function handle(action, b) {
  try {
    switch (action) {
      case 'config': return publicConfig();
      case 'start':  return startRun(b);
      case 'score':  return locked(function () { return saveScore(b); });
      case 'top':    return { ok: true, rows: topScores(b.mode === 'story' ? 'story' : 'free') };
      case 'claim':  return locked(function () { return claimCoupon(b); });
    }
    if (String(action || '').indexOf('admin.') === 0) {
      var auth = checkPassword(b.pw);
      if (auth) return auth;
      switch (action) {
        case 'admin.login':     return { ok: true };
        case 'admin.get':       return adminGet();
        case 'admin.save':      return locked(function () { return adminSave(b); });
        case 'admin.poolAdd':   return locked(function () { return poolAdd(b); });
        case 'admin.poolClear': return locked(function () { return poolClear(b); });
        case 'admin.lbReset':   return locked(function () { return lbReset(b); });
        case 'admin.lbDelete':  return locked(function () { return lbDelete(b); });
      }
    }
    return { ok: false, error: 'unknown action' };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}

function locked(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy, try again' };
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ---------- sheet helpers ---------- */
function sheet(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function rows(name) {   // data rows as objects (header row = keys), with _row = sheet row number
  var sh = sheet(name); if (!sh) return [];
  var v = sh.getDataRange().getValues(), head = v[0] || [], list = [];
  for (var i = 1; i < v.length; i++) {
    if (v[i].join('') === '') continue;
    var o = { _row: i + 1 };
    for (var j = 0; j < head.length; j++) o[head[j]] = v[i][j];
    list.push(o);
  }
  return list;
}
function rewrite(name, list) {   // replace all data rows
  var sh = sheet(name), head = SHEETS[name];
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, Math.max(head.length, sh.getLastColumn())).clearContent();
  if (list.length) sh.getRange(2, 1, list.length, head.length).setValues(list.map(function (o) {
    return head.map(function (k) { return o[k] === undefined || o[k] === null ? '' : o[k]; });
  }));
}
function toBool(v) { return v === true || String(v).toLowerCase() === 'true' || v === 1 || v === '1'; }
function settings() {
  var s = {};
  DEFAULT_SETTINGS.forEach(function (d) { s[d[0]] = d[1]; });
  rows('Settings').forEach(function (r) { if (r.key) s[r.key] = r.value; });
  ['gameOn', 'demoMode', 'storyOn', 'onePerPhone'].forEach(function (k) { s[k] = toBool(s[k]); });
  ['timeLimit', 'deliveries', 'validDays', 'minPlaySeconds', 'maxScore', 'leaderboardSize'].forEach(function (k) { s[k] = Number(s[k]) || 0; });
  s.zonesOff = String(s.zonesOff || '').split(',').map(function (x) { return x.trim(); }).filter(String);
  return s;
}
function tiers() {
  return rows('Coupons').filter(function (r) { return r.tier; }).map(function (r) {
    return { tier: String(r.tier), minScore: Number(r.minScore) || 0, discount: String(r.discount), minOrder: String(r.minOrder), code: String(r.code || '').trim() };
  }).sort(function (a, b) { return b.minScore - a.minScore; });
}
function clean(t, n) { return String(t == null ? '' : t).replace(/[\u0000-\u001f<>]/g, '').replace(/^[=+\-@]+/, '').trim().slice(0, n || 40); }
function phoneOk(p) {   // Bangladeshi mobile: 01XXXXXXXXX (also accepts +880 / 880 and Bangla digits)
  p = String(p || '').replace(/[০-৯]/g, function (d) { return '০১২৩৪৫৬৭৮৯'.indexOf(d); }).replace(/[\s\-]/g, '').replace(/^\+?880/, '0');
  return /^01[3-9]\d{8}$/.test(p) ? p : null;
}

/* ---------- public ---------- */
function publicConfig() {
  var s = settings();
  return {
    ok: true,
    gameOn: s.gameOn, offMessage: s.offMessage, demoMode: s.demoMode, storyOn: s.storyOn,
    timeLimit: s.timeLimit, deliveries: s.deliveries, zonesOff: s.zonesOff,
    validDays: s.validDays, couponNote: s.couponNote, leaderboardSize: s.leaderboardSize,
    // codes are NOT sent here: a code is given only to a real winner through 'claim'
    coupons: tiers().map(function (t) { return { tier: t.tier, minScore: t.minScore, discount: t.discount, minOrder: t.minOrder }; })
  };
}

function startRun(b) {
  var s = settings();
  if (!s.gameOn) return { ok: false, error: 'closed' };
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put('run_' + token, JSON.stringify({ t: Date.now(), mode: b.mode === 'story' ? 'story' : 'free' }), 21600);
  return { ok: true, token: token };
}
function runAge(token) {   // seconds since the run started, or -1 when the token is unknown
  if (!token) return -1;
  var v = CacheService.getScriptCache().get('run_' + token);
  if (!v) return -1;
  return (Date.now() - JSON.parse(v).t) / 1000;
}

function saveScore(b) {
  var s = settings(), mode = b.mode === 'story' ? 'story' : 'free';
  var score = Math.round(Number(b.score) || 0), name = clean(b.name, 16);
  if (!name || score <= 0) return { ok: false, error: 'bad score' };
  if (score > s.maxScore * (mode === 'story' ? 8 : 1)) return { ok: false, error: 'bad score' };
  if (runAge(b.token) < Math.min(s.minPlaySeconds, 20)) return { ok: false, error: 'bad run' };
  var id = clean(b.id, 30) || Utilities.getUuid();
  var row = { id: id, time: new Date(), mode: mode, name: name, score: score, division: clean(b.div, 20), vehicle: clean(b.veh, 20), level: Number(b.lv) || '', done: b.done ? 'yes' : '' };
  var sh = sheet('Scores'), found = null;
  if (mode === 'story') rows('Scores').forEach(function (r) { if (String(r.id) === id) found = r; });
  if (found) {
    if (score < Number(found.score)) return { ok: true, rank: rankOf(mode, id) };
    sh.getRange(found._row, 1, 1, SHEETS.Scores.length).setValues([SHEETS.Scores.map(function (k) { return row[k]; })]);
  } else {
    sh.appendRow(SHEETS.Scores.map(function (k) { return row[k]; }));
  }
  return { ok: true, rank: rankOf(mode, id) };
}
function sortedScores(mode) {
  return rows('Scores').filter(function (r) { return r.mode === mode; }).sort(function (a, b) {
    return Number(b.score) - Number(a.score) || new Date(a.time) - new Date(b.time);
  });
}
function rankOf(mode, id) {
  var list = sortedScores(mode);
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return i + 1;
  return 0;
}
function topScores(mode, n) {
  n = n || settings().leaderboardSize || 20;
  return sortedScores(mode).slice(0, n).map(function (r) {
    return { id: String(r.id), name: String(r.name), score: Number(r.score), div: String(r.division || ''), veh: String(r.vehicle || ''), lv: Number(r.level) || 0, done: r.done === 'yes', t: new Date(r.time).getTime() };
  });
}

function claimCoupon(b) {
  var s = settings();
  if (!s.gameOn) return { ok: false, error: 'closed', msg: s.offMessage };
  var phone = phoneOk(b.phone);
  if (!phone) return { ok: false, error: 'phone', msg: 'সঠিক মোবাইল নম্বর দিন (০১ দিয়ে শুরু, ১১ সংখ্যা)।' };
  var name = clean(b.name, 16) || 'Player';
  var score = Math.round(Number(b.score) || 0);
  if (score > s.maxScore) return { ok: false, error: 'score', msg: 'স্কোর যাচাই করা যায়নি।' };
  var age = runAge(b.token);
  if (age < s.minPlaySeconds) return { ok: false, error: 'run', msg: 'খেলাটি যাচাই করা যায়নি। আবার খেলে চেষ্টা করুন।' };
  var tier = null;
  tiers().some(function (t) { if (score >= t.minScore) { tier = t; return true; } return false; });
  if (!tier) return { ok: false, error: 'score', msg: 'এই স্কোরে কুপন নেই।' };
  if (s.onePerPhone) {
    var before = rows('Winners').filter(function (r) { return String(r.phone) === phone; })[0];
    if (before) return { ok: false, error: 'used', msg: 'এই নম্বরে আগেই একটি কুপন দেওয়া হয়েছে (' + before.tier + ')। প্রতি নম্বরে একটিই কুপন।' };
  }
  // a code from the pool if there is one left for this tier, otherwise the tier's fixed code
  var code = '', pool = rows('CodePool').filter(function (r) { return String(r.tier) === tier.tier && r.code && !r.phone; })[0];
  var now = new Date();
  if (pool) {
    code = String(pool.code);
    sheet('CodePool').getRange(pool._row, 3, 1, 3).setValues([[phone, name, now]]);
  } else code = tier.code;
  if (!code) return { ok: false, error: 'empty', msg: 'এই মুহূর্তে কুপন শেষ। একটু পরে আবার চেষ্টা করুন।' };
  sheet('Winners').appendRow([now, name, phone, tier.tier, code, score, b.mode === 'story' ? 'story' : 'free', clean(b.div, 20)]);
  CacheService.getScriptCache().remove('run_' + b.token);   // one coupon per run
  var exp = new Date(now.getTime() + (s.validDays || 7) * 864e5);
  return { ok: true, tier: tier.tier, discount: tier.discount, minOrder: tier.minOrder, code: code, expires: exp.getTime(), note: s.couponNote, demoMode: s.demoMode };
}

/* ---------- admin ---------- */
function checkPassword(pw) {
  var cache = CacheService.getScriptCache(), fails = Number(cache.get('pw_fails') || 0);
  if (fails >= 8) return { ok: false, error: 'locked', msg: 'অনেকবার ভুল পাসওয়ার্ড। ১০ মিনিট পরে চেষ্টা করুন।' };
  var real = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!real) return { ok: false, error: 'nopw', msg: 'ADMIN_PASSWORD সেট করা হয়নি (Apps Script > Project Settings > Script properties)।' };
  if (String(pw || '') !== real) {
    cache.put('pw_fails', String(fails + 1), 600);
    return { ok: false, error: 'pw', msg: 'পাসওয়ার্ড ভুল।' };
  }
  return null;
}

function adminGet() {
  var s = settings(), pool = rows('CodePool');
  var stats = {};
  pool.forEach(function (r) {
    var t = String(r.tier); stats[t] = stats[t] || { total: 0, used: 0 };
    stats[t].total++; if (r.phone) stats[t].used++;
  });
  var winners = rows('Winners').map(function (r) {
    return { time: new Date(r.time).getTime(), name: String(r.name), phone: String(r.phone), tier: String(r.tier), code: String(r.code), score: Number(r.score), mode: String(r.mode), div: String(r.division || '') };
  }).reverse();
  return {
    ok: true, settings: s, coupons: tiers(), pool: stats, winners: winners,
    free: topScores('free', 100), story: topScores('story', 100),
    counts: { free: sortedScores('free').length, story: sortedScores('story').length },
    sheetUrl: SpreadsheetApp.getActive().getUrl()
  };
}

function adminSave(b) {
  var keep = {};
  rows('Settings').forEach(function (r) { keep[r.key] = r.note; });
  var inS = b.settings || {}, list = [], cur = settings();
  DEFAULT_SETTINGS.forEach(function (d) {
    var k = d[0], v = inS.hasOwnProperty(k) ? inS[k] : cur[k];
    if (k === 'zonesOff' && Array.isArray(v)) v = v.join(', ');
    list.push({ key: k, value: typeof v === 'string' ? clean(v, 300) : v, note: keep[k] || d[2] });
  });
  rewrite('Settings', list);
  if (Array.isArray(b.coupons)) {
    var cs = b.coupons.filter(function (c) { return c && clean(c.tier); }).slice(0, 10).map(function (c) {
      return { tier: clean(c.tier, 20), minScore: Math.max(0, Math.round(Number(c.minScore) || 0)), discount: clean(c.discount, 40), minOrder: clean(c.minOrder, 40), code: clean(c.code, 40).toUpperCase() };
    });
    rewrite('Coupons', cs);
  }
  return adminGet();
}

function poolAdd(b) {
  var tier = clean(b.tier, 20);
  if (!tier) return { ok: false, msg: 'টিয়ার বাছাই করুন।' };
  var have = {};
  rows('CodePool').forEach(function (r) { have[String(r.code).toUpperCase()] = 1; });
  var codes = String(b.codes || '').split(/[\s,;]+/).map(function (c) { return clean(c, 40).toUpperCase(); })
    .filter(function (c) { if (!c || have[c]) return false; have[c] = 1; return true; });
  if (codes.length) sheet('CodePool').getRange(sheet('CodePool').getLastRow() + 1, 1, codes.length, 5)
    .setValues(codes.map(function (c) { return [tier, c, '', '', '']; }));
  var res = adminGet(); res.added = codes.length; return res;
}
function poolClear(b) {   // removes UNUSED codes of a tier; given codes stay as a record
  var tier = clean(b.tier, 20);
  var list = rows('CodePool').filter(function (r) { return !(String(r.tier) === tier && !r.phone); });
  rewrite('CodePool', list);
  return adminGet();
}
function lbReset(b) {
  var mode = b.mode === 'story' ? 'story' : b.mode === 'free' ? 'free' : 'all';
  rewrite('Scores', mode === 'all' ? [] : rows('Scores').filter(function (r) { return r.mode !== mode; }));
  return adminGet();
}
function lbDelete(b) {
  rewrite('Scores', rows('Scores').filter(function (r) { return String(r.id) !== String(b.id); }));
  return adminGet();
}
