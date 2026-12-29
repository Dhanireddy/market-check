// Live prices for My Market Check. Lives inside a blank Google Sheet of mine.
// It only ever receives stock symbols. It never sees quantities, buy prices or money.
const OWN = ['price', 'changepct', 'high52', 'low52', 'tradetime'];
const BIG = ['price', 'changepct', 'volume', 'volumeavg'];
const IDX = ['price', 'changepct'];
const NAMES = {price:'price', changepct:'chg', high52:'hi', low52:'lo', tradetime:'time', volume:'vol', volumeavg:'avgvol'};

function doGet(e) {
  const q = (e && e.parameter) || {}, out = {at: new Date().toISOString()};
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(40000);
    const jobs = [];
    if (q.s) jobs.push(['s', list(q.s, 60), OWN]);
    if (q.i) jobs.push(['i', list(q.i, 10), IDX]);
    if (q.m) jobs.push(['m', list(q.m, 170), BIG]);
    if (jobs.length) quotes(jobs, out);
    if (q.ipo) out.ipo = ipoText();
  } catch (err) {
    out.error = String(err && err.message || err);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function list(s, max) {
  return s.split(',').map(x => x.trim().toUpperCase()).filter(x => /^[A-Z0-9&:._-]{1,30}$/.test(x)).slice(0, max);
}

function quotes(jobs, out) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const ranges = jobs.map(([key, syms, cols]) => {
    const sheet = book.getSheetByName('feed_' + key) || book.insertSheet('feed_' + key);
    sheet.clearContents();
    const f = syms.map(s => cols.map(c => '=GOOGLEFINANCE("' + (s.includes(':') ? s : 'NSE:' + s) + '","' + c + '")'));
    return sheet.getRange(1, 1, syms.length, cols.length).setFormulas(f);
  });
  SpreadsheetApp.flush();
  const waiting = v => typeof v === 'string' && /loading/i.test(v);
  let vals;
  for (let n = 0; n < 12; n++) {
    vals = ranges.map(r => r.getValues());
    if (!vals.some(t => t.some(row => row.some(waiting)))) break;
    Utilities.sleep(1500);
    SpreadsheetApp.flush();
  }
  jobs.forEach(([key, syms, cols], j) => {
    out[key] = {};
    syms.forEach((s, r) => {
      const o = {};
      cols.forEach((c, k) => {
        const v = vals[j][r][k];
        if (v instanceof Date) o[NAMES[c]] = v.toISOString();
        else if (typeof v === 'number') o[NAMES[c]] = v;
      });
      out[key][s] = o;
    });
  });
}

function ipoText() {
  const r = UrlFetchApp.fetch('https://ipoindex.in/', {muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) return '';
  return r.getContentText()
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
    .replace(/&#8377;|&#x20b9;/gi, '₹').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').slice(0, 60000);
}

// Press Run on this once. It asks for permission and shows two prices in the log.
function test() {
  const r = JSON.parse(doGet({parameter: {s: 'BEL,SBIN', i: 'INDEXNSE:NIFTY_50', ipo: '1'}}).getContent());
  Logger.log(JSON.stringify({s: r.s, i: r.i, ipoLetters: (r.ipo || '').length, error: r.error}));
}
