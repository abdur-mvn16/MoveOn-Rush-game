// Local test server: runs the REAL admin/Code.gs with small fake Google services,
// and also serves the game folder. Run:  node admin/mock_server.js   (port 8822)
// Then open http://localhost:8822/?api=local  or  /admin.html?api=local
// Password for the fake server: test123   (data is kept in memory only)
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 8822);

/* ---------- fake Sheets ---------- */
function makeSheet(name) {
  const data = [];   // array of rows
  const width = () => data.reduce((m, r) => Math.max(m, r.length), 0);
  const sh = {
    name, data,
    getLastRow: () => { let n = data.length; while (n && data[n - 1].every(v => v === '' || v == null)) n--; return n; },
    getLastColumn: () => width(),
    getDataRange: () => sh.getRange(1, 1, Math.max(1, sh.getLastRow()), Math.max(1, width())),
    getRange: (r, c, nr = 1, nc = 1) => {
      if (typeof r === 'string') return { setNumberFormat() {} };
      return {
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const row = data[r - 1 + i]; const v = row ? row[c - 1 + j] : ''; return v === undefined || v === null ? '' : v; })),
        setValues: (vals) => vals.forEach((row, i) => { while (data.length < r + i) data.push([]); row.forEach((v, j) => { data[r - 1 + i][c - 1 + j] = v; }); }),
        clearContent: () => { for (let i = 0; i < nr; i++) { const row = data[r - 1 + i]; if (row) for (let j = 0; j < nc; j++) row[c - 1 + j] = ''; } },
        setNumberFormat() {}
      };
    },
    appendRow: (row) => { data.length = sh.getLastRow(); data.push(row.slice()); },
    setFrozenRows() {}
  };
  return sh;
}
const sheets = {};
const ss = {
  getSheetByName: n => sheets[n] || null,
  insertSheet: n => (sheets[n] = makeSheet(n)),
  getSheets: () => Object.values(sheets),
  deleteSheet: s => { delete sheets[s.name]; },
  getUrl: () => 'https://docs.google.com/spreadsheets/d/LOCAL-TEST'
};
const cache = new Map();
const ctx = {
  SpreadsheetApp: { getActive: () => ss },
  CacheService: { getScriptCache: () => ({
    get: k => { const v = cache.get(k); return v && v.exp > Date.now() ? v.val : null; },
    put: (k, val, sec) => cache.set(k, { val, exp: Date.now() + (sec || 600) * 1000 }),
    remove: k => cache.delete(k)
  }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'ADMIN_PASSWORD' ? 'test123' : null) }) },
  Utilities: { getUuid: () => crypto.randomUUID() },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
  Date, JSON, Math, String, Number, Object, Array, console
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8'), ctx);
console.log(ctx.setup());
// test helper: make runs look older so a fast test can claim (GET /__age?s=120)
function ageRuns(sec) { for (const [k, v] of cache) if (k.startsWith('run_')) { const o = JSON.parse(v.val); o.t -= sec * 1000; v.val = JSON.stringify(o); } }

/* ---------- http ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const cors = { 'Access-Control-Allow-Origin': '*' };
  if (url.pathname === '/exec') {
    if (req.method === 'GET') { const p = Object.fromEntries(url.searchParams); res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(ctx.doGet({ parameter: p }).text); }
    let body = ''; req.on('data', d => body += d); req.on('end', () => {
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' });
      res.end(ctx.doPost({ postData: { contents: body } }).text);
    }); return;
  }
  if (url.pathname === '/__age') { ageRuns(Number(url.searchParams.get('s') || 120)); res.writeHead(200, cors); return res.end('ok'); }
  if (url.pathname === '/__sheets') { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify(Object.fromEntries(Object.entries(sheets).map(([k, v]) => [k, v.data])))); }
  let f = decodeURIComponent(url.pathname); if (f.endsWith('/')) f += 'index.html';
  const file = path.join(ROOT, f);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  let buf = fs.readFileSync(file);
  // ?api=local on the page: point config.js at this server
  if (f === '/config.js') buf = Buffer.from(buf.toString('utf8').replace(/api:\s*"[^"]*"/, `api: "http://localhost:${PORT}/exec"`));
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(buf);
}).listen(PORT, () => console.log('mock server on http://localhost:' + PORT));
