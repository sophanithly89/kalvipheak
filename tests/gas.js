// Minimal in-memory Google Apps Script stubs to run Code.gs in Node (for local testing only)
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');

function makeEnv(codePath) {
  const sheets = {}, props = {}, cache = {}, tg = [], drive = { folders: {}, files: {} };
  let tgFail = false, idc = 1000;
  const colNum = a1 => a1.split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
  function Sheet(name) {
    const d = []; // rows of arrays
    const sh = {
      _d: d, getName: () => name,
      getLastRow: () => d.length,
      getLastColumn: () => d.reduce((m, r) => Math.max(m, r.length), 0),
      setFrozenRows() {}, appendRow(r) { d.push(r.map(String)); },
      deleteRow(r) { d.splice(r - 1, 1); }, deleteRows(r, n) { d.splice(r - 1, n); }, clearContents() { d.length = 0; },
      getDataRange() { const nr = d.length, nc = sh.getLastColumn(); return sh.getRange(1, 1, Math.max(nr, 1), Math.max(nc, 1)); },
      getRange(r, c, nr, nc) {
        if (typeof r === 'string') return { setNumberFormat() {} };
        nr = nr || 1; nc = nc || 1;
        return {
          setNumberFormat() {},
          getDisplayValues() { return this.getValues(); },
          getValues() { const o = []; for (let i = 0; i < nr; i++) { const row = []; for (let j = 0; j < nc; j++) row.push((d[r - 1 + i] || [])[c - 1 + j] ?? ''); o.push(row); } return o; },
          setValues(v) { v.forEach((row, i) => { const R = d[r - 1 + i] = d[r - 1 + i] || []; row.forEach((x, j) => { while (R.length < c - 1 + j) R.push(''); R[c - 1 + j] = String(x); }); }); },
          setValue(x) { this.setValues([[x]]); }
        };
      }
    };
    return sh;
  }
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = Sheet(n)), getId: () => 'SSID' };
  function Folder(name) { const id = 'fold' + (idc++); const f = { id, name, trashed: false, getId: () => id, isTrashed: () => f.trashed,
      createFile(blob) { const fid = 'file' + (idc++) + 'abcdefghij'; const file = { id: fid, name: blob.name, parent: id, trashed: false, sharing: null, bytes: blob.bytes,
          getId: () => fid, getName: () => file.name, setTrashed(t) { file.trashed = t; }, setSharing(a, p) { file.sharing = [a, p]; },
          getParents() { let done = false; return { hasNext: () => !done, next: () => { done = true; return drive.folders[file.parent]; } }; } };
        drive.files[fid] = file; return file; },
      getFiles() { const l = Object.values(drive.files).filter(x => x.parent === id && !x.trashed); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } };
    drive.folders[id] = f; return f; }
  const ctx = {
    console, JSON, Date, Math, String, Number, Array, Object, RegExp, Promise,
    Logger: { log: (...a) => ctx._log.push(a.join(' ')) }, _log: [],
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, setProperties: o => { Object.keys(o).forEach(k => props[k] = String(o[k])); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }), getDocumentLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: {
      formatDate(d, tz, f) {
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
          .formatToParts(d).map(x => [x.type, x.value]));
        if (f === 'yyyy-MM-dd') return p.year + '-' + p.month + '-' + p.day;
        if (f === 'H') return String(Number(p.hour));
        if (f === 'yyyy-MM-dd HH:mm') return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute;
        throw new Error('fmt ' + f);
      },
      base64Encode: b => Buffer.from(b).toString('base64'),
      base64Decode: s => { if (!/^[A-Za-z0-9+/=]*$/.test(s)) throw new Error('bad b64'); return [...Buffer.from(s, 'base64')]; },
      computeDigest: (alg, s) => [...crypto.createHash('sha256').update(String(s)).digest()],
      newBlob: (bytes, mime, name) => ({ bytes, mime, name }),
      getUuid: () => crypto.randomUUID(),
      parseCsv: t => String(t).split(/\r?\n/).filter(l => l !== '').map(l => { const r = []; let c = '', q = false;
        for (let i = 0; i < l.length; i++) { const ch = l[i];
          if (q) { if (ch === '"' && l[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
          else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else c += ch; }
        r.push(c); return r; }),
      DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }
    },
    UrlFetchApp: { fetch(url, o) {
      if (/googleapis\.com\/drive/.test(url)) { ctx._ocr.push(url);
        if (ctx._ocrFail) return { getResponseCode: () => 403, getContentText: () => 'denied' };
        if (/\/copy\?/.test(url)) { drive.files.ocrtmp = { setTrashed(v) { ctx._ocrTrashed = v; } }; return { getResponseCode: () => 200, getContentText: () => '{"id":"ocrtmp"}' }; }
        return { getResponseCode: () => 200, getContentText: () => ctx._ocrText }; }
      if (/api\.telegram\.org\/file\//.test(url)) { ctx._tgFiles.push(url); return { getResponseCode: () => 200, getContent: () => [37, 80, 68, 70], getContentText: () => ctx._tgFileText }; }
      const m = url.split('/').pop(), payload = JSON.parse((o && o.payload) || '{}');
      tg.push({ method: m, payload });
      const body = tgFail && m === 'sendMessage' ? { ok: false, error_code: 500, description: 'fail' }
        : m === 'getUpdates' ? { ok: true, result: ctx._updates.splice(0) }
        : m === 'getFile' ? { ok: true, result: { file_path: 'documents/file_1.pdf' } } : { ok: true, result: {} };
      return { getContentText: () => JSON.stringify(body) };
    } },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' }, Permission: { VIEW: 'VIEW' },
      createFolder: n => Folder(n),
      getFolderById: id => { if (!drive.folders[id]) throw new Error('no folder'); return drive.folders[id]; },
      getFileById: id => {
        if (id === 'SSID') return { makeCopy: (n, f) => { const x = f.createFile({ name: n, bytes: [] }); return x; } };
        if (!drive.files[id]) throw new Error('no file'); return drive.files[id]; }
    },
    ScriptApp: { getOAuthToken: () => 'tok', getProjectTriggers: () => [], deleteTrigger() {}, WeekDay: { SUNDAY: 'SUNDAY' },
      newTrigger: n => { const t = { timeBased: () => t, everyMinutes: () => t, onWeekDay: () => t, atHour: () => t, create: () => (ctx._triggers.push(n), t) }; return t; } },
    _triggers: [], _ocr: [], _updates: [], _tgFiles: [], _tgFileText: '', _ocrText: '', _ocrFail: false, _ocrTrashed: false,
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ content: s, setMimeType() { return this; } }) }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(codePath, 'utf8') + '\n;this.__ = {api_, tg_, checkReminders, backupSheet, purgeTrash_, setupBot, installTrigger, setup, doPost, rows_, COLS, fd_, blocks_, parseLetter_, send_, pollTelegram};', ctx);
  return { ctx, gs: ctx.__, sheets, props, tg, drive, setTgFail: v => { tgFail = v; } };
}
module.exports = { makeEnv };
