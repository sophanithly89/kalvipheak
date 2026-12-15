/**
 * កាលវិភាគ — Backend (Google Apps Script, ភ្ជាប់ជាមួយ Google Sheets)
 * មុខងារ: ទិន្នន័យចែករំលែក, តួនាទី (owner/assistant), សម្ងាត់, កម្មវិធីបានលុប (ស្តារវិញបាន),
 *         Telegram bot (/today /tomorrow /week /nextweek /month /all) តាម polling,
 *         សារសរុបថ្ងៃស្អែក ១៨:០០, ជូនដំណឹងមុន ១ ម៉ោង, ស្ថានភាពចូលរួម, លិខិតអញ្ជើញ (Drive), ចម្លងទុកប្រចាំសប្តាហ៍
 */
const TZ = 'Asia/Phnom_Penh';
const P = PropertiesService.getScriptProperties();
const COLS = ['id','k','title','date','end','time','place','map','org','dress','people','agenda','team','link','note',
  'secret','done','deleted','deletedBy','createdBy','updatedBy','remind1d','remind30','sent1d','sent30','remind6','sent6','att','deletedAt','files','rep','endTime','post'];
// remind1d/sent1d/sent6/done លែងប្រើហើយ (ជំនួសដោយសារសរុប ១៨:០០ និង att) តែទុកជួរ កុំឱ្យខូចលំដាប់
// remind6៖ «Y» = ដាក់ក្នុងសារសរុប ៦ ព្រឹក (តម្លៃ Y ពីមុខងារ ៦ ព្រឹកមុន ក៏រាប់ដែរ)
const FMT = 'A:AG';                                     // ជួរទាំងអស់ជាអក្សរ (ថ្ងៃ/ម៉ោង កុំឱ្យ Sheets បំប្លែង)
const ATT = { yes: '✅ ចូលរួម', rep: '👤 ចាត់តំណាង', no: '❌ មិនចូលរួម', '': '⏳ រង់ចាំការសម្រេច' };
const att_ = v => (v === 'yes' || v === 'rep' || v === 'no') ? v : '';
const status_ = o => att_(o.att) === 'rep' ? ATT.rep + (o.rep ? '៖ ' + o.rep : '') : ATT[att_(o.att)];   // «ចាត់តំណាង៖ ឈ្មោះ»
const free_ = o => att_(o.att) === 'rep' || att_(o.att) === 'no' || o.post === 'Y';   // ម្ចាស់មិនទៅផ្ទាល់ ឬលើកពេល → មិនរាប់ម៉ោងជាន់
const MAX_FILE = 5 * 1024 * 1024;
const TEXT_FIELDS = ['k','title','date','end','time','place','map','org','dress','people','agenda','team','link','note'];
const DAYS = ['ថ្ងៃអាទិត្យ','ថ្ងៃច័ន្ទ','ថ្ងៃអង្គារ','ថ្ងៃពុធ','ថ្ងៃព្រហស្បតិ៍','ថ្ងៃសុក្រ','ថ្ងៃសៅរ៍'];
const MONTHS = ['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];

/* ───────── ដំឡើងលើកដំបូង (រត់ម្តង) ───────── */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ev = ss.getSheetByName('Events') || ss.insertSheet('Events');
  ev.getRange(FMT).setNumberFormat('@');               // រក្សាថ្ងៃ/ម៉ោងជាអក្សរ
  ev.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  ev.setFrozenRows(1);
  const us = ss.getSheetByName('Users') || ss.insertSheet('Users');
  us.getRange('A:G').setNumberFormat('@');
  if (us.getLastRow() < 1) us.getRange(1, 1, 1, UCOLS.length).setValues([UCOLS]);
  if (us.getLastRow() < 2) {                            // ម្ចាស់ដំបូង admin/admin — ត្រូវប្តូរពាក្យសម្ងាត់ពេលចូលលើកដំបូង (reset = Y)
    const salt = Utilities.getUuid();
    us.appendRow([Utilities.getUuid(), 'ម្ចាស់', 'owner', 'admin', hash_('admin', salt), salt, 'Y']);
  }
  holSheet_();
  if (!P.getProperty('TG_SECRET')) P.setProperty('TG_SECRET', Utilities.getUuid().replace(/-/g, ''));
}
/* Telegram ប្រើ polling (pollTelegram រាល់ ១ នាទី) មិនប្រើ webhook ទេ
 * ព្រោះ Apps Script ឆ្លើយ webhook ដោយ 302 ហើយ Telegram ផ្ញើសារដដែលម្តងហើយម្តងទៀត */
function installTrigger() {   // រត់ម្តង (ឬរត់ម្តងទៀតពេលចង់កំណត់ឡើងវិញ)
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkReminders').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('pollTelegram').timeBased().everyMinutes(1).create();
  ScriptApp.newTrigger('backupSheet').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).create();
  Logger.log(JSON.stringify(tgApi_('deleteWebhook', { drop_pending_updates: true })));
}

/* ───────── ជំនួយ ───────── */
const kh_ = s => String(s).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const iso_ = d => Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
const today_ = () => iso_(new Date());
function add_(ds, n) { const [y, m, d] = ds.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
const dow_ = ds => new Date(ds + 'T00:00:00Z').getUTCDay();          // ថ្ងៃក្នុងសប្តាហ៍ពី yyyy-MM-dd (មិនពឹងលើ timezone)
function monthEnd_(ds) { const [y, m] = ds.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
const HM = /^\d{1,2}:\d{2}$/;
const hm_ = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const tm_ = o => kh_(o.time) + (o.endTime ? ' – ' + kh_(o.endTime) : '');   // «០៨:០០ – ១១:០០»
const last_ = o => (o.end && o.end > o.date) ? o.end : o.date;     // ថ្ងៃចុងក្រោយនៃកម្មវិធី
const nth_ = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5) + 1;   // ថ្ងៃទី N ពី a ដល់ b
/* sent30៖ «Y» (ចាស់ = បានផ្ញើថ្ងៃចាប់ផ្តើម) ឬ «Y yyyy-MM-dd» = ថ្ងៃដែលបានផ្ញើចុងក្រោយ (មិនមែនទម្រង់ថ្ងៃសុទ្ធ កុំឱ្យ Sheets បំប្លែង) */
const sentDay_ = o => { const m = /(\d{4}-\d{2}-\d{2})/.exec(o.sent30 || ''); return m ? m[1] : (o.sent30 === 'Y' ? o.date : ''); };
function files_(o) { try { const a = JSON.parse((o && o.files) || '[]'); return Array.isArray(a) ? a : []; } catch (x) { return []; } }
function fd_(s) {
  const [y, m, d] = s.split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()] + ' ' + kh_(d) + ' ' + MONTHS[m - 1] + ' ' + kh_(y);
}
function sheet_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function rows_() {
  const s = sheet_('Events');
  if (s.getLastColumn() < COLS.length) {                // ផ្ទាំងចាស់ គ្មានជួរថ្មីៗ (remind6, att, deletedAt, files)
    s.getRange(FMT).setNumberFormat('@');
    s.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  }
  const v = s.getDataRange().getValues().slice(1);
  return v.map((r, i) => { const o = { _row: i + 2 }; COLS.forEach((c, j) => o[c] = String(r[j] ?? '')); return o; })
          .filter(o => o.id);
}
function user_(code) {
  if (!code) return null;
  const r = sheet_('Users').getDataRange().getValues().slice(1).find(x => String(x[0]) === String(code));
  return r ? { name: String(r[1]), role: String(r[2]), username: String(r[3] ?? ''), reset: String(r[6] ?? '') === 'Y' } : null;
}

/* ───────── អ្នកប្រើ (ឈ្មោះអ្នកប្រើ + ពាក្យសម្ងាត់) ─────────
 * ផ្ទាំង Users: code (សញ្ញាសម្គាល់ការចូល មិនបង្ហាញ), name, role, username, hash, salt, reset
 * ពាក្យសម្ងាត់រក្សាជា hash (SHA-256 + salt) មិនរក្សាអក្សរដើមទេ
 * reset = Y៖ ពាក្យសម្ងាត់ដំបូង (admin/admin) — server បដិសេធគ្រប់ action (mustchange) លើកលែង passwd */
const UCOLS = ['code', 'name', 'role', 'username', 'hash', 'salt', 'reset'];
function users_() {
  const s = sheet_('Users');
  if (s.getLastColumn() < UCOLS.length) {               // ផ្ទាំងចាស់មានតែ code/name/role (ឬគ្មាន reset)
    s.getRange('A:G').setNumberFormat('@');
    s.getRange(1, 1, 1, UCOLS.length).setValues([UCOLS]);
  }
  return s.getDataRange().getValues().slice(1)
    .map((r, i) => { const o = { _row: i + 2 }; UCOLS.forEach((c, j) => o[c] = String(r[j] ?? '')); return o; })
    .filter(o => o.code || o.username);
}
function hash_(pw, salt) {
  let h = salt + '|' + pw;
  for (let i = 0; i < 300; i++)
    h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h, Utilities.Charset.UTF_8));
  return h;
}
/* ចូលដោយ username + password → ឆ្លើយ code (សម្រាប់ហៅ API បន្ត)
 * ទុក username ទទេ ហើយវាយកូដចូលចាស់ជា password ក៏ចូលបាន (សម្រាប់ចូលលើកដំបូង) */
function login_(b) {
  const un = String(b.username || '').trim().toLowerCase(), pw = String(b.password || '');
  if (!pw) return { ok: false, error: 'badlogin' };
  const cache = CacheService.getScriptCache(), key = 'fail:' + (un || '#code'), n = Number(cache.get(key) || 0);
  if (n >= 5) return { ok: false, error: 'locked' };   // ខុស ៥ ដង → ចាក់សោ ១០ នាទី
  let u;
  if (un) {
    u = users_().find(o => o.username.toLowerCase() === un);
    if (u && (!u.hash || hash_(pw, u.salt) !== u.hash)) u = null;
  } else {
    u = users_().find(o => o.code && o.code === pw.trim() && !o.hash);   // កូដចូលចាស់ (មិនទាន់កំណត់ពាក្យសម្ងាត់)
  }
  if (!u || !u.code) { cache.put(key, String(n + 1), 600); return { ok: false, error: 'badlogin' }; }
  cache.remove(key);
  return u.reset === 'Y' ? { ok: true, code: u.code, reset: true } : { ok: true, code: u.code };
}
/* គ្រប់គ្រងអ្នកប្រើ (សម្រាប់តែម្ចាស់) */
function users_api_(b, u) {
  if (b.action === 'users')
    return { ok: true, users: users_().map(o => ({ row: o._row, username: o.username, name: o.name, role: o.role,
                                                   hasPw: !!o.hash, me: o.code === String(b.code) })) };

  if (b.action === 'userSave') return lock_(() => {
    const x = b.user || {}, list = users_();
    const un = String(x.username || '').trim(), nm = String(x.name || '').trim(), pw = String(x.password || '');
    const role = x.role === 'owner' ? 'owner' : 'assistant';
    if (!nm) return { ok: false, error: 'noname' };
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(un)) return { ok: false, error: 'badusername' };
    const cur = x.row ? list.find(o => o._row === Number(x.row) && o.username === String(x.orig || '')) : null;
    if (x.row && !cur) return { ok: false, error: 'notfound' };
    if (list.some(o => o !== cur && o.username.toLowerCase() === un.toLowerCase())) return { ok: false, error: 'taken' };
    if (!pw && !(cur && cur.hash)) return { ok: false, error: 'nopw' };
    if (pw && pw.length < 6) return { ok: false, error: 'shortpw' };
    if (cur && cur.role === 'owner' && role !== 'owner' && list.filter(o => o.role === 'owner').length < 2)
      return { ok: false, error: 'lastowner' };
    const self = !!cur && cur.code === String(b.code);
    const o = cur || {};
    o.username = un; o.name = nm; o.role = role;
    if (pw) { o.salt = Utilities.getUuid(); o.hash = hash_(pw, o.salt); o.code = Utilities.getUuid(); o.reset = ''; }  // ប្តូរពាក្យសម្ងាត់ → ឧបករណ៍ចាស់ត្រូវចូលម្តងទៀត
    const s = sheet_('Users'), row = cur ? cur._row : s.getLastRow() + 1;
    s.getRange(row, 1, 1, UCOLS.length).setValues([UCOLS.map(c => o[c] || '')]);
    return { ok: true, code: self && pw ? o.code : undefined };
  });

  if (b.action === 'userDelete') return lock_(() => {
    const cur = users_().find(o => o._row === Number(b.row) && o.username === String(b.orig || ''));
    if (!cur) return { ok: false, error: 'notfound' };
    if (cur.code === String(b.code)) return { ok: false, error: 'self' };
    sheet_('Users').deleteRow(cur._row);
    return { ok: true };
  });
  return null;
}
/* ប្តូរពាក្យសម្ងាត់ខ្លួនឯង (គ្រប់តួនាទី)៖ ពាក្យចាស់ត្រូវ → hash ថ្មី + code ថ្មី (ឧបករណ៍ផ្សេងត្រូវចូលម្តងទៀត)
 * ខុស ៥ ដង → ចាក់សោ ១០ នាទី ដូច login */
function passwd_(b, code) {
  const old = String(b.old || ''), pw = String(b.password || '');
  const cache = CacheService.getScriptCache();
  return lock_(() => {
    const cur = users_().find(o => o.code && o.code === String(code));
    if (!cur) return { ok: false, error: 'unauthorized' };
    if (!cur.username) return { ok: false, error: 'nousername' };
    const key = 'fail:pw:' + cur.username.toLowerCase(), n = Number(cache.get(key) || 0);
    if (n >= 5) return { ok: false, error: 'locked' };
    if (!(cur.hash ? hash_(old, cur.salt) === cur.hash : old.trim() === cur.code)) { cache.put(key, String(n + 1), 600); return { ok: false, error: 'badold' }; }
    cache.remove(key);
    if (pw.length < 6) return { ok: false, error: 'shortpw' };
    if (pw === old) return { ok: false, error: 'samepw' };
    cur.salt = Utilities.getUuid(); cur.hash = hash_(pw, cur.salt); cur.code = Utilities.getUuid(); cur.reset = '';
    sheet_('Users').getRange(cur._row, 1, 1, UCOLS.length).setValues([UCOLS.map(c => cur[c] || '')]);
    return { ok: true, code: cur.code };
  });
}
function lock_(fn) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }
function pub_(o) {
  const x = {}; COLS.forEach(c => x[c] = o[c]);
  ['secret', 'done', 'remind1d', 'remind30', 'remind6', 'post'].forEach(c => x[c] = o[c] === 'Y');
  x.att = att_(o.att);
  x.files = files_(o);
  return x;
}

/* ───────── កត់ត្រាការកែប្រែ (ផ្ទាំង Log; ម្ចាស់មើលក្នុង app) ───────── */
const LOG_MAX = 3000;                                   // ទុកជួរចុងក្រោយ ៣០០០
const LBL = { title: 'កម្មវត្ថុ', k: 'ប្រភេទ', date: 'ថ្ងៃ', end: 'ដល់ថ្ងៃ', time: 'ម៉ោង', endTime: 'ដល់ម៉ោង', place: 'ទីកន្លែង',
  map: 'តំណផែនទី', org: 'អធិបតី', dress: 'សម្លៀកបំពាក់', people: 'អ្នកចូលរួម', agenda: 'របៀបវារៈ', team: 'លេខទំនាក់ទំនង',
  link: 'តំណ Zoom/Meet', note: 'កំណត់ចំណាំ', secret: 'សម្ងាត់', att: 'ស្ថានភាព', rep: 'តំណាង', remind30: '🔔 មុន ១ ម៉ោង',
  remind6: '🔔 ៦ ព្រឹក', files: 'លិខិត' };
const LONG = ['title', 'agenda', 'note', 'people', 'team', 'map', 'link'];   // វាលវែង៖ កត់តែថាបានប្តូរ
function val_(f, v) {
  if (f === 'k') return v === 'event' ? 'កម្មវិធី' : 'ប្រជុំ';
  if (f === 'att') return ATT[att_(v)];
  if (f === 'secret' || f === 'remind30' || f === 'remind6') return v === 'Y' ? 'បើក' : 'បិទ';
  if (f === 'files') return kh_(files_({ files: v }).length) + ' ឯកសារ';
  return v ? (/date|end/.test(f) && /^\d{4}-/.test(v) ? fd_(v) : f === 'time' || f === 'endTime' ? kh_(v) : v) : '—';
}
function diff_(a, b) {
  return Object.keys(LBL).filter(f => String(a[f] || '') !== String(b[f] || ''))
    .map(f => LONG.indexOf(f) >= 0 ? 'ប្តូរ' + LBL[f] : LBL[f] + '៖ ' + val_(f, a[f] || '') + ' → ' + val_(f, b[f] || '')).join('\n');
}
function log_(u, act, o, detail) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let s = ss.getSheetByName('Log');
    if (!s) {
      s = ss.insertSheet('Log'); s.getRange('A:F').setNumberFormat('@');
      s.appendRow(['ពេល', 'អ្នកប្រើ', 'សកម្មភាព', 'id', 'កម្មវត្ថុ', 'ព័ត៌មាន']); s.setFrozenRows(1);
    }
    s.appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), u.name, act, String(o.id),
                 String(o.title || '').split('\n')[0].slice(0, 150), String(detail || '').slice(0, 1500)]);
    const n = s.getLastRow();
    if (n > LOG_MAX + 200) s.deleteRows(2, n - 1 - LOG_MAX);
  } catch (x) { Logger.log('log: ' + x); }
}

/* ───────── API សម្រាប់ app ───────── */
function api_(b) {
  if (b.action === 'login') return login_(b);
  const u = user_(b.code);
  if (!u) return { ok: false, error: 'unauthorized' };
  if (u.reset && b.action !== 'passwd') return { ok: false, error: 'mustchange', name: u.name, username: u.username };
  const owner = u.role === 'owner';
  if (/^user/.test(b.action || '')) return owner ? (users_api_(b, u) || { ok: false, error: 'forbidden' }) : { ok: false, error: 'forbidden' };
  const all = rows_();
  const find = id => all.find(o => o.id === String(id));

  if (b.action === 'list') {
    const r = { ok: true, role: u.role, name: u.name, username: u.username,
                items: all.filter(o => o.deleted !== 'Y' && (owner || o.secret !== 'Y')).map(pub_) };
    // ជំនួយការ៖ ឃើញតែ ថ្ងៃ/ម៉ោង របស់កម្មវិធីសម្ងាត់ (សម្រាប់ព្រមានម៉ោងជាន់គ្នា) គ្មានឈ្មោះ ឬព័ត៌មានផ្សេង
    r.holidays = hols_();                               // ថ្ងៃឈប់សម្រាកបុណ្យជាតិ (សាធារណៈ គ្រប់តួនាទី)
    const h = health_(); if (h.length) r.health = h;   // ផ្ទាំង «⚠️ Telegram bot មានបញ្ហា» គ្រប់តួនាទី (ម្ចាស់សម្រេច ៧ ធ្នូ ២០២៦)
    if (owner) { const d = holDraft_(); if (d && d.items.length) r.holDraft = d.items; }
    if (!owner) r.busy = all.filter(o => o.deleted !== 'Y' && o.secret === 'Y' && !free_(o)).map(o => ({ date: o.date, end: o.end, time: o.time, endTime: o.endTime }));
    return r;
  }

  if (b.action === 'trash')                             // «បានលុប»៖ គ្រប់តួនាទី (សម្ងាត់ = តែម្ចាស់)
    return { ok: true, items: all.filter(o => o.deleted === 'Y' && (owner || o.secret !== 'Y')).map(pub_) };
  if (b.action === 'passwd') return passwd_(b, b.code);
  if (b.action === 'log' && owner) {                    // កត់ត្រាការកែប្រែ ៣០០ ចុងក្រោយ ថ្មី→ចាស់
    const s = sheet_('Log');
    if (!s || s.getLastRow() < 2) return { ok: true, items: [] };
    const n = Math.min(300, s.getLastRow() - 1), st = s.getLastRow() - n + 1;
    return { ok: true, items: s.getRange(st, 1, n, 6).getDisplayValues().reverse()
      .map(r => ({ at: r[0], user: r[1], act: r[2], id: r[3], title: r[4], detail: r[5] })) };
  }

  if (/^hol/.test(b.action || '')) return holApi_(b, u, owner);   // ថ្ងៃឈប់សម្រាក៖ គ្រប់តួនាទី
  if (b.action === 'upload') return upload_(b);
  if (b.action === 'scan') return scan_(b);
  if (b.action === 'drop') {                            // លិខិតស្កេនដែលមិនភ្ជាប់៖ លុបពី Drive តែបើគ្មានកម្មវិធីណាប្រើ
    const used = {}; rows_().forEach(o => files_(o).forEach(f => used[f.id] = 1));
    (Array.isArray(b.ids) ? b.ids : []).slice(0, 10).map(String).forEach(id => { if (!used[id]) trashFile_(id); });
    return { ok: true };
  }

  let note = '', noteHtml = false;                      // សារទៅ group ផ្ញើក្រោយដោះ lock (noteHtml = parse_mode HTML)
  const out = (() => {
  if (b.action === 'save') return lock_(() => {
    const e = b.item || {};
    if (!String(e.title || '').trim() || !String(e.date || '').trim()) return { ok: false, error: 'missing' };
    const date = String(e.date).trim();
    let end = String(e.end || '').trim();
    if (end && end < date) return { ok: false, error: 'badEnd' };
    if (end === date) end = '';
    const cur = e.id ? find(e.id) : null;
    if (cur && cur.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const old = cur ? Object.assign({}, cur) : null;
    let nid = Date.now(); while (find(nid)) nid++;          // id មិនជាន់ (រក្សាទុកពីរក្នុង ms ដដែល)
    const o = cur || { id: String(nid), createdBy: u.name };
    TEXT_FIELDS.forEach(f => o[f] = String(e[f] || '').trim());
    o.end = end;
    // ដល់ម៉ោង (មិនបង្ខំ)៖ ត្រូវមានម៉ោងចាប់ផ្តើម ហើយក្រោយម៉ោងចាប់ផ្តើម
    let et = String(e.endTime || '').trim();
    if (!HM.test(o.time) || !HM.test(et)) et = '';
    if (et && hm_(et) <= hm_(o.time)) return { ok: false, error: 'badEndTime' };
    o.endTime = et;
    o.remind30 = e.remind30 ? 'Y' : '';
    o.remind6 = e.remind6 ? 'Y' : '';
    o.secret = owner ? (e.secret ? 'Y' : '') : (cur ? cur.secret : '');
    o.att = owner ? att_(e.att) : (cur ? att_(cur.att) : '');
    o.rep = o.att !== 'rep' ? '' : owner ? String(e.rep || '').trim().slice(0, 200) : (cur ? cur.rep : '');
    if (o.att === 'rep' && !o.rep) return { ok: false, error: 'noRep' };
    o.updatedBy = u.name;
    // លិខិតអញ្ជើញ៖ ទទួលតែ id ឯកសារ ហើយបង្កើតតំណខ្លួនឯង; ឯកសារដែលដកចេញ → ដាក់ធុងសំរាម Drive
    const nf = Array.isArray(e.files) ? e.files.filter(f => f && /^[\w-]{10,}$/.test(String(f.id || '')))
      .slice(0, 10).map(f => ({ id: String(f.id), name: String(f.name || 'ឯកសារ').slice(0, 100),
                                url: 'https://drive.google.com/file/d/' + f.id + '/view' })) : files_(cur);
    const keep = nf.map(f => f.id);
    files_(cur).filter(f => keep.indexOf(f.id) < 0).forEach(f => trashFile_(f.id));
    o.files = nf.length ? JSON.stringify(nf) : '';
    if (old && (old.date !== o.date || old.time !== o.time)) { o.sent30 = ''; }   // old = ច្បាប់ចម្លងមុនកែ (cur គឺ o ដដែល)
    // លើកពេល៖ ដាក់ថ្ងៃ/ម៉ោងថ្មី → ប្រព្រឹត្តទៅវិញ (សារ «✏️ ប្តូរកាលវិភាគ» ធម្មតា)
    o.post = old && old.post === 'Y' && old.date === o.date && old.end === o.end && old.time === o.time ? 'Y' : '';
    const s = sheet_('Events');
    const row = cur ? cur._row : s.getLastRow() + 1;
    s.getRange(row, 1, 1, COLS.length).setValues([COLS.map(c => o[c] || '')]);
    if (!old) log_(u, 'បន្ថែម', o, fd_(o.date) + (o.time ? ' ម៉ោង ' + tm_(o) : ''));
    else { const d = diff_(old, o); if (d) log_(u, 'កែ', o, d); }
    if (old && old.deleted !== 'Y' && ((old.end || old.date) >= today_() || (o.end || o.date) >= today_())) note = changeMsg_(old, o);
    return { ok: true, id: o.id };
  });

  if (b.action === 'att') return lock_(() => {          // ស្ថានភាពចូលរួម៖ ម្ចាស់ និងជំនួយការ (សម្ងាត់ = តែម្ចាស់)
    const o = find(b.id);
    if (!o || o.deleted === 'Y') return { ok: false, error: 'notfound' };
    if (o.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const v = att_(b.att), rep = v === 'rep' ? String(b.rep || '').trim().slice(0, 200) : '';
    if (v === 'rep' && !rep) return { ok: false, error: 'noRep' };
    const s = sheet_('Events');
    s.getRange(o._row, COLS.indexOf('att') + 1).setValue(v);
    s.getRange(o._row, COLS.indexOf('rep') + 1).setValue(rep);
    if (att_(o.att) !== v || (o.rep || '') !== rep) log_(u, 'ស្ថានភាព', o, status_(o) + ' → ' + status_({ att: v, rep: rep }));
    // ចាត់តំណាងថ្មី/ប្តូរអ្នកតំណាង → ជូនដំណឹង group (មិនមែនសម្ងាត់ និងមិនទាន់កន្លងផុត)
    if (v === 'rep' && (att_(o.att) !== 'rep' || o.rep !== rep) && o.secret !== 'Y' && last_(o) >= today_())
      note = '👤 ចាត់តំណាង\n' + head_(o) + '\n👤 តំណាង៖ ' + rep;
    return { ok: true };
  });

  if (b.action === 'post') return lock_(() => {         // លើកពេល (មិនទាន់កំណត់ថ្ងៃថ្មី)៖ ម្ចាស់ និងជំនួយការ
    const o = find(b.id);
    if (!o || o.deleted === 'Y') return { ok: false, error: 'notfound' };
    if (o.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const v = b.on ? 'Y' : '';
    if ((o.post || '') === v) return { ok: true };
    if (last_(o) < today_()) return { ok: false, error: 'pastPost' };   // ថ្ងៃដើមកន្លងផុត → ត្រូវ «កែ» ដាក់ថ្ងៃថ្មី
    const s = sheet_('Events');
    s.getRange(o._row, COLS.indexOf('post') + 1).setValue(v);
    s.getRange(o._row, COLS.indexOf('updatedBy') + 1).setValue(u.name);
    log_(u, v ? 'លើកពេល' : 'ប្រព្រឹត្តទៅវិញ', o, '');
    note = v ? '⏸ លើកពេល (មិនទាន់កំណត់ថ្ងៃថ្មី)\n' + head_(o) : '▶️ ប្រព្រឹត្តទៅតាមកាលវិភាគដើមវិញ\n' + head_(o);
    return { ok: true };
  });

  if (b.action === 'remove') return lock_(() => {
    const o = find(b.id);
    if (!o) return { ok: false, error: 'notfound' };
    if (o.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const s = sheet_('Events');
    s.getRange(o._row, COLS.indexOf('deleted') + 1, 1, 2).setValues([['Y', u.name]]);
    s.getRange(o._row, COLS.indexOf('deletedAt') + 1).setValue(today_());
    if (o.deleted !== 'Y') log_(u, 'លុប', o, '');
    if (o.deleted !== 'Y' && (o.end || o.date) >= today_()) note = '❌ លុបចោល\n' + head_(o);
    return { ok: true };
  });

  if (b.action === 'restore') return lock_(() => {      // ស្តារវិញ៖ ម្ចាស់ និងជំនួយការ (សម្ងាត់ = តែម្ចាស់)
    const o = find(b.id);
    if (!o) return { ok: false, error: 'notfound' };
    if (o.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const s = sheet_('Events');
    s.getRange(o._row, COLS.indexOf('deleted') + 1, 1, 2).setValues([['', '']]);
    s.getRange(o._row, COLS.indexOf('deletedAt') + 1).setValue('');
    if (o.deleted === 'Y') log_(u, 'ស្តារវិញ', o, '');
    if (o.deleted === 'Y' && (o.end || o.date) >= today_()) { noteHtml = !oldFmt_(); note = noteHtml ? '♻️ ស្តារវិញ\n' + oneB_(o) : '♻️ ស្តារវិញ\n\n' + body_(o); }
    return { ok: true };
  });

  return { ok: false, error: 'forbidden' };
  })();
  if (note) { try { send_(note, noteHtml); } catch (x) { Logger.log(x); } }
  return out;
}

/* ───────── លិខិតអញ្ជើញ (Google Drive) ───────── */
function folder_(key, name) {                           // រក folder តាម id ក្នុង Script Properties ឬបង្កើតថ្មី
  const id = P.getProperty(key);
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  const f = DriveApp.createFolder(name);
  P.setProperty(key, f.getId());
  return f;
}
function upload_(b) {
  const mime = String(b.mime || ''), name = String(b.name || 'ឯកសារ').slice(0, 100);
  if (!/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(mime)) return { ok: false, error: 'badfile' };
  let bytes;
  try { bytes = Utilities.base64Decode(String(b.data || '')); } catch (x) { return { ok: false, error: 'badfile' }; }
  if (!bytes.length) return { ok: false, error: 'badfile' };
  if (bytes.length > MAX_FILE) return { ok: false, error: 'toolarge' };
  const file = folder_('FILES_FOLDER', 'Kalvipheak files').createFile(Utilities.newBlob(bytes, mime, name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);   // អ្នកមានតំណមើលបាន
  return { ok: true, file: { id: file.getId(), name: name, url: 'https://drive.google.com/file/d/' + file.getId() + '/view' } };
}
/* ស្កេនលិខិត៖ ផ្ទុកឡើងដូច upload_ រួចអាន OCR ហើយស្រង់វាល (មិនរក្សាទុកកម្មវិធី — app បំពេញទម្រង់ឱ្យអ្នកប្រើពិនិត្យ);
   OCR បរាជ័យ → នៅតែភ្ជាប់ឯកសារ ហើយ fields = null */
function scan_(b) {
  const r = upload_(b);
  if (!r.ok) return r;
  try { r.fields = parseLetter_(ocrText_(r.file.id)); } catch (x) { Logger.log('scan: ' + x); r.fields = null; }
  return r;
}
function trashFile_(id) {                               // ដាក់ធុងសំរាម តែឯកសារក្នុង folder របស់ app ប៉ុណ្ណោះ
  try {
    const fid = P.getProperty('FILES_FOLDER'), f = DriveApp.getFileById(id), ps = f.getParents();
    while (ps.hasNext()) if (ps.next().getId() === fid) { f.setTrashed(true); return; }
  } catch (x) { Logger.log('trashFile_: ' + x); }
}

/* ───────── ស្កេនលិខិតអញ្ជើញ (OCR ដោយ Google Drive) — សាកល្បង ─────────
   រត់ ocrTest() ពី Apps Script editor (Run) ដើម្បីអានលិខិតចុងក្រោយ ៣ ក្នុង folder «Kalvipheak files»
   រួចមើល Execution log៖ អត្ថបទដែល OCR អានបាន និងវាលដែលស្រង់បាន។ មិនត្រូវការសិទ្ធិថ្មី (Drive + UrlFetch មានស្រាប់)។
   លិខិតមិនចេញពី Drive របស់ម្ចាស់ទេ; Google Doc បណ្តោះអាសន្នត្រូវដាក់ធុងសំរាម Drive ភ្លាម */
function ocrText_(fileId) {                            // ចម្លងជា Google Doc ដោយ OCR ខ្មែរ រួចទាញជាអក្សរ (Drive REST; សិទ្ធិ Drive/UrlFetch មានស្រាប់)
  const api = 'https://www.googleapis.com/drive/v3/files/', h = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  const r = UrlFetchApp.fetch(api + fileId + '/copy?ocrLanguage=km&fields=id', { method: 'post', contentType: 'application/json', headers: h,
    payload: JSON.stringify({ name: 'kalvipheak-ocr-tmp', mimeType: 'application/vnd.google-apps.document' }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('OCR ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  const id = JSON.parse(r.getContentText()).id;
  try { return UrlFetchApp.fetch(api + id + '/export?mimeType=text/plain', { headers: h }).getContentText('UTF-8'); }
  finally { DriveApp.getFileById(id).setTrashed(true); }
}
function ocrTest(n) {
  const dir = folder_('FILES_FOLDER', 'Kalvipheak files'), it = dir.getFiles(), list = [];
  while (it.hasNext()) { const f = it.next(); if (/^(image\/|application\/pdf)/.test(f.getMimeType())) list.push(f); }
  Logger.log('📁 ' + dir.getName() + ' (' + dir.getUrl() + ')៖ រូប/PDF ' + list.length + ' ឯកសារ');
  if (!list.length) { Logger.log('⚠️ មិនទាន់មានលិខិតទេ។ ភ្ជាប់លិខិតអញ្ជើញ (📎) ក្នុង app ឬដាក់រូប/PDF ក្នុង folder ខាងលើ រួចរត់ម្តងទៀត។'); return; }
  list.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(0, n || 8).forEach(f => {
    let text = '';
    try { text = ocrText_(f.getId()); } catch (x) { Logger.log('❌ ' + f.getName() + ': ' + x); return; }
    Logger.log('══════ ' + f.getName() + ' ══════\n' + text.slice(0, 3000));
    Logger.log('➡️ ស្រង់បាន៖ ' + JSON.stringify(parseLetter_(text), null, 1));
  });
}
/* ស្រង់វាលពីអត្ថបទលិខិតអញ្ជើញខ្មែរ (ទម្រង់រដ្ឋការស្តង់ដារ); វាលណាមិនច្បាស់ ទុកទទេ — អ្នកប្រើពិនិត្យមុនរក្សាទុកជានិច្ច */
const KH_MONTHS = ['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
function parseLetter_(raw) {
  const t = String(raw || '').replace(/[​‌‍﻿]/g, '')
    .replace(/[០-៩]/g, d => '០១២៣៤៥៦៧៨៩'.indexOf(d)).replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n')
    .replace(/([^\s\d])-\s+(?=[ក-៹])/g, '$1')                        // «ព្រះរាជា- ណាចក្រ» → ភ្ជាប់ពាក្យដែលកាត់បន្ទាត់
    .replace(/ម៉ោង\s*(\d{1,2})(\d{2})\s*នាទី/g, 'ម៉ោង $1:$2 នាទី');      // «ម៉ោង ៧៣០នាទី» (OCR បាត់ «:»)
  const flat = t.replace(/\n/g, ' ');
  const one = s => s.replace(/\s+/g, ' ').trim().replace(/[។,;៖:ៈ]+$/, '').trim();
  const join = ls => ls.map(l => l.trim()).filter(Boolean)   // បន្ទាត់ខ្មែរ→ខ្មែរ ភ្ជាប់គ្មានដកឃ្លា (ខ្មែរមិនដកឃ្លារវាងពាក្យ)
    .reduce((a, l) => a + (/[ក-៹]$/.test(a) && /^[ក-៹]/.test(l) && !/^(ខេត្ត|ស្រុក|ឃុំ|ភូមិ|ខណ្ឌ|សង្កាត់|រាជធានី|ក្រុង)/.test(l) ? '' : ' ') + l, '').trim();
  const pad = n => ('0' + n).slice(-2);
  const out = { k: '', title: '', date: '', end: '', time: '', endTime: '', place: '', org: '', dress: '' };
  // កម្មវត្ថុ (OCR អាចជា «រម្មវតថុ»; «៖» មិនបង្ខំ) រហូតដល់ «។» ឬបន្ទាត់ «យោង/សេចក្តី/…»
  let m = t.match(/[ករ]ម្មវត្?ថុ(?=[\s៖:ៈ])[\s៖:ៈ]*([\s\S]{3,400}?)(?=។|\n\s*(?:យោង|តប|អាស្រ័យ|សេចក្[តដ]ី|ដូចមាន|តាមការ|ជម្រាប|រញបៀប|របៀបវារៈ)|\n\s*\n|$)/);
  if (m) { const ls = m[1].split('\n'), keep = [ls[0]];   // បន្ទាត់បន្ត តែពេលមិនមែនប្រយោគថ្ងៃ/ម៉ោង ឬស្លាក «…៖»
    for (const l of ls.slice(1)) { if (/ប្រព្រឹត្តទៅ|ថ្ងៃទី|ម៉ោង|ទីកន្លែង/.test(l) || /^[^\s៖:]{1,20}\s*[៖:]/.test(l)) break; keep.push(l); }
    out.title = one(join(keep)); }
  else if ((m = flat.match(/ជាកិត្តិយស(?:ក្នុង|ចូលរួម(?:ក្នុង)?)?\s*(.{3,300}?)(?=\s*(?:ក្រោមអធិបតីភាព|កាលបរិច្ឆេទ|។|$))/))) out.title = one(m[1]);
  out.k = /ពិធី|ព្រឹត្តិការណ៍|វគ្គ|សិក្ខាសាលា|សន្និសីទ|វេទិកា/.test(out.title) ? 'event'
    : /ប្រជុំ/.test(out.title || t.slice(0, 600)) ? 'meet' : 'event';
  // ថ្ងៃ (សុរិយគតិ)៖ «ទី១២ ខែធ្នូ ឆ្នាំ២០២៦»; «ពីថ្ងៃទី១២ ដល់ថ្ងៃទី១៤ ខែធ្នូ ឆ្នាំ២០២៦» → ដល់ថ្ងៃ; អត់ធ្មត់ OCR «ផែវិច្ឆិកា ឆ្នុំ»
  const MON = '(' + KH_MONTHS.join('|') + ')', YR = '(?:ឆ្នាំ|ឆ្ន\\S{0,3}?)\\s*(\\d{4})', cands = [];
  const reR = new RegExp('ទី\\s*(\\d{1,2})\\s*(?:ខែ\\s*' + MON + '\\s*(?:ឆ្នាំ\\s*(\\d{4})\\s*)?)?(?:ដល់|-|–)\\s*(?:ថ្ងៃ\\S*\\s*)?ទី\\s*(\\d{1,2})\\s*(?:ខែ\\s*|\\S{1,3}?)?' + MON + '\\s*' + YR, 'g');
  const reD = new RegExp('ទី\\s*(\\d{1,2})\\s*(?:ខែ\\s*|\\S{1,3}?)?' + MON + '\\s*' + YR, 'g');
  const iso = (y, mo, d) => y + '-' + pad(KH_MONTHS.indexOf(mo) + 1) + '-' + pad(d);
  const score = (i, len) => {
    const before = t.slice(Math.max(0, i - 40), i), after = t.slice(i + len, i + len + 80);
    return (/ថ្ងៃ(ចន្ទ|អង្គារ|ពុធ|ព្រហស្បតិ៍|សុក្រ|សៅរ៍|អាទិត្យ)/.test(before) ? 2 : 0) + (/ម៉ោង/.test(after) ? 2 : 0)
      + (/ត្រូវនឹង|កាលបរិច្ឆេទ/.test(t.slice(Math.max(0, i - 120), i)) ? 2 : 0)
      - (/(ភ្នំពេញ|ខេត្ត|ធ្វើនៅ|រាជធានី|ចុះ)/.test(before) ? 3 : 0);
  };
  for (const x of t.matchAll(reR)) cands.push({ i: x.index, len: x[0].length, s: score(x.index, x[0].length) + 1,
    date: iso(x[6], x[2] || x[5], x[1]), end: iso(x[6], x[5], x[4]) });
  for (const x of t.matchAll(reD)) if (!cands.some(c => x.index >= c.i && x.index < c.i + c.len))
    cands.push({ i: x.index, len: x[0].length, s: score(x.index, x[0].length), date: iso(x[3], x[2], x[1]), end: '' });
  cands.sort((a, b) => b.s - a.s || a.i - b.i);
  const best = cands[0];
  if (best) { out.date = best.date; out.end = best.end > best.date ? best.end : ''; }
  // ម៉ោង៖ «ម៉ោង ៨:០០ ព្រឹក», «វេលាម៉ោង ២ និង ៣០ នាទី រសៀល», «ដល់ម៉ោង ១១:០០»; ម៉ោង ១–៥ គ្មានពេល = រសៀល
  const from = best ? best.i : 0;
  const reT = /ម៉ោង\s*(\d{1,2})(?:\s*(?:[:.ៈ]|និង|ហើយ)\s*(\d{1,2})(?:\s*នាទី)?)?\s*(ព្រឹក|ថ្ងៃត្រង់|រសៀល|ល្ងាច|យប់)?/g;
  const hm = x => { let h = +x[1]; const mi = +(x[2] || 0), p = x[3] || '';
    if ((/រសៀល|ស្ៀល|ល្ងាច|យប់/.test(p) || (!p && h >= 1 && h <= 5)) && h < 12) h += 12;
    return h < 24 && mi < 60 ? pad(h) + ':' + pad(mi) : ''; };
  let times = [...t.matchAll(reT)].filter(x => x.index >= from - 200);
  if (!times.length && best) {                          // OCR បាត់ពាក្យ «ម៉ោង»៖ យក H:MM ក្រោយថ្ងៃ
    const x = t.slice(best.i + best.len, best.i + best.len + 60).match(/(\d{1,2})\s*:\s*(\d{2})(\S*)/);
    if (x) { x.index = best.i + best.len; times = [x]; }
  }
  if (times.length) {
    out.time = hm(times[0]);
    const nx = times[1], gap = nx ? t.slice(times[0].index + times[0][0].length, nx.index) : '';
    if (nx && gap.length < 30 && /ដល់|-|–/.test(gap)) { const e = hm(nx); if (e > out.time) out.endTime = e; }
  }
  // បន្ទាត់បន្ទាប់ពីស្លាក៖ រំលង «:»/«....»; បន្តបន្ទាត់ទី ២ តែពេល ok(បន្ទាត់)
  const after = (i, ok) => { const ls = t.slice(i, i + 400).split('\n'), got = [];
    for (const l of ls) { if (!got.length) { if (/^[\s.…:៖ៈ-]*$/.test(l)) continue; got.push(l.replace(/^[\s.…:៖ៈ]+/, '')); if (/។/.test(l)) break; continue; }
      if (got.length >= 3 || !ok(l, got[got.length - 1])) break; got.push(l); if (/។/.test(l)) break; }
    return got; };
  // ទីកន្លែង៖ «ទីកន្លែង៖ …» (OCR «ទីកន្លង», «ទីរដនែង») ឬ «នៅ…» ក្រោយថ្ងៃ/ម៉ោង
  m = /(?:ទីកន្ល[ែ]?ង|ទី[រក]ដ?ន[ែ]?ង)(?:ប្រារព្ធពិធី)?\s*[៖:ៈ]?/.exec(t);
  let place = '';
  if (m) place = join(after(m.index + m[0].length, l => l.trim().length < 60 && !/[៖:ៈ]|^\s*(-|សូម|សម្លៀក)/.test(l)));
  else { const st = times.length ? times[0].index : from, tail = t.slice(st, st + 300);
    m = tail.match(/(?:^|\s|\b)នៅ\s*(?:ទីស្តីការ|សាល|សណ្ឋាគារ|មជ្ឈមណ្ឌល|ក្រសួង|វិមាន|បន្ទប់|ទីតាំង|អគារ)?([^\n។]*?)(?=ក្រោមអធិបតីភាព|ដោយមាន|សូម|។|\n|$)/);
    if (m) place = m[0]; }
  out.place = one(place.split('។')[0].replace(/^\s*នៅ\s*/, '').replace(/\s+ដែល.*$/, '')).slice(0, 150);
  // អធិបតី (ឈ្មោះ និងងារ; កាត់ «នៃ…» «និងលោកជំទាវ…»)
  m = flat.match(/ក្រោមអធិបតីភាព\s*(?:ដ៏ខ្ពង់ខ្ពស់)?\s*(?:របស់)?\s*(.+?)(?=\s*(?:ដែលនឹង|នឹងប្រព្រឹត្ត|ដូច្នេះ|សូម|។|$))/);
  if (m) out.org = one(m[1].replace(/\s+(?:នៃ|និងលោកជំទាវ)[\s\S]*$/, '').replace(/មហាបវរ\s+ធិបតី/, 'មហាបវរធិបតី')).slice(0, 150);
  // សម្លៀកបំពាក់៖ «-បុរសៈ សាហ្វារី -ស្ត្រី ប្រពៃណីជាតិ» → «បុរស៖ សាហ្វារី · ស្ត្រី៖ ប្រពៃណីជាតិ»
  m = /(?:សម្លៀកបំពាក់|ស្លៀកពាក់)(?:ក្នុង[^\s៖:ៈ]*)?\s*[៖:ៈ]?/.exec(t);
  if (m) { let d = join(after(m.index + m[0].length, l => /^\s*-/.test(l))).split('។')[0];
    d = /(?:^|\s)-\s*(?:បុរស|ស(?:្ត)?្រ|នារី)/.test(d)
      ? d.split(/(?:^|\s)-\s*/).map(s => s.trim()).filter(Boolean)
        .map(s => s.replace(/^(បុរស|ស(?:្ត)?្រ[^\sៈ:៖]*|នារី)\s*[ៈ:៖]?\s*/, (_, w) => (/^ស/.test(w) ? 'ស្ត្រី' : w) + '៖ ')).join(' · ')
      : d.replace(/ៈ/g, '៖');
    out.dress = one(d).slice(0, 100); }
  ['title', 'place', 'org', 'dress'].forEach(f => out[f] = kh_(out[f]));   // លេខខ្មែរវិញ (ដូចអ្នកប្រើវាយ)
  return out;
}

/* ───────── ថ្ងៃឈប់សម្រាកបុណ្យជាតិ (៥៥) ─────────
   ផ្ទាំង Holidays (date | end | name); ម្ចាស់បញ្ចូលតាមប្រកាសរាជរដ្ឋាភិបាលរៀងរាល់ឆ្នាំ — app មិនគណនាថ្ងៃបុណ្យចន្ទគតិទេ */
const HCOLS = ['date', 'end', 'name'], ISO = /^\d{4}-\d{2}-\d{2}$/, HOL_MAX = 200;
/* ថ្ងៃពី Sheet៖ ម្ចាស់អាចវាយផ្ទាល់ក្នុងផ្ទាំង Holidays ជា yyyy-mm-dd ឬ dd/mm/yyyy (លេខខ្មែរក៏បាន) ឬជាកាលបរិច្ឆេទ Sheets */
function holDate_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v) ? '' : iso_(v);
  const t = String(v || '').trim().replace(/[០-៩]/g, d => '០១២៣៤៥៦៧៨៩'.indexOf(d));
  if (ISO.test(t)) return t;
  const m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(t);
  if (!m) return '';
  const s = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s ? s : '';
}
function holSheet_() {                                  // ផ្ទាំង Holidays (បង្កើតបើមិនទាន់មាន)
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName('Holidays');
  if (!s) {
    s = ss.insertSheet('Holidays'); s.getRange('A:C').setNumberFormat('@'); s.getRange(1, 1, 1, 3).setValues([HCOLS]); s.setFrozenRows(1);
    try { s.getRange(1, 1).setNote('date / end៖ yyyy-mm-dd ឬ dd/mm/yyyy (end ទុកទទេ បើមួយថ្ងៃ) · name៖ ឈ្មោះបុណ្យ'); } catch (x) {}
  }
  return s;
}
function hols_() {
  const s = sheet_('Holidays');
  if (!s || s.getLastRow() < 2) return [];
  return s.getRange(2, 1, s.getLastRow() - 1, 3).getValues()
    .map(r => ({ date: holDate_(r[0]), end: holDate_(r[1]), name: String(r[2]).replace(/\s+/g, ' ').trim() }))
    .filter(h => ISO.test(h.date) && h.name).map(h => ({ date: h.date, end: ISO.test(h.end) && h.end > h.date ? h.end : '', name: h.name }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
const holLast_ = h => h.end || h.date;
function holWrite_(a, u) {                              // សរសេរបញ្ជី (បានផ្ទៀងផ្ទាត់ដោយ holClean_) ជំនួសផ្ទាំង Holidays
  const s = holSheet_();
  s.clearContents(); s.getRange(1, 1, 1, 3).setValues([HCOLS]);
  if (a.length) s.getRange(2, 1, a.length, 3).setValues(a.map(h => [h.date, h.end, h.name]));
  log_(u, 'ថ្ងៃឈប់សម្រាក', { id: '', title: '' }, kh_(a.length) + ' ថ្ងៃបុណ្យ');
}
/* បញ្ជីព្រាងពី Telegram (ម្ចាស់ forward អនុក្រឹត្យទៅ bot)៖ HOL_DRAFT = {at, items}; ច្រើនទំព័រក្នុង ៣០ នាទី បញ្ចូលគ្នា */
const DRAFT_MS = 30 * 6e4, DRAFT_TTL = 7 * 864e5;   // បញ្ចូលគ្នាក្នុង ៣០ នាទី; បញ្ជីមិនរក្សាទុក ផុតកំណត់ក្រោយ ៧ ថ្ងៃ
function holDraft_() {
  let d = null;
  try { d = JSON.parse(P.getProperty('HOL_DRAFT') || 'null'); } catch (x) {}
  if (!d || !Array.isArray(d.items)) return null;
  if (!(Date.now() - Number(d.at) < DRAFT_TTL)) { P.deleteProperty('HOL_DRAFT'); return null; }   // ផុតកំណត់ ៧ ថ្ងៃ → បោះបង់ដោយខ្លួនឯង
  return d;
}
function holOn_(d, hs) {                                // ថ្ងៃឈប់សម្រាកនៅថ្ងៃ d → «ឈ្មោះ (ថ្ងៃទី១ នៃ ៣ ថ្ងៃ)» ឬ ''
  return hs.filter(h => h.date <= d && d <= holLast_(h))
    .map(h => h.name + dayN_({ n: nth_(h.date, d), N: nth_(h.date, holLast_(h)) })).join(' · ');
}
function holClean_(a) {                                 // ផ្ទៀងផ្ទាត់បញ្ជីពី app; ទុកតែជួរត្រឹមត្រូវ
  if (!Array.isArray(a)) return null;
  const seen = {}, out = [];
  for (const x of a.slice(0, HOL_MAX)) {
    const date = String((x && x.date) || '').trim(), name = String((x && x.name) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    let end = String((x && x.end) || '').trim();
    if (!ISO.test(date) || !name) return null;
    if (end && (!ISO.test(end) || end < date)) return null;
    if (end === date) end = '';
    const k = date + '|' + name; if (seen[k]) continue; seen[k] = 1;
    out.push({ date: date, end: end, name: name });
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}
function holApi_(b, u, owner) {
  if (b.action === 'holSave') return lock_(() => {     // ជំនួសបញ្ជីទាំងមូល
    const a = holClean_(b.items);
    if (!a) return { ok: false, error: 'badHol' };
    // base = បញ្ជីដែល app បើកមើល; បើអ្នកផ្សេងបានរក្សាទុកក្នុងពេលនោះ → បដិសេធ កុំឱ្យលុបការកែរបស់គេ (ម្ចាស់សម្រេច ៧ ធ្នូ ២០២៦)
    if (Array.isArray(b.base)) {
      const cur = hols_(), sig = l => JSON.stringify(l.map(h => [String(h.date || ''), String(h.end || ''), String(h.name || '')]));
      if (sig(cur) !== sig(b.base)) return { ok: false, error: 'staleHol', holidays: cur };
    }
    holWrite_(a, u);
    if (b.clearDraft && owner) P.deleteProperty('HOL_DRAFT');   // បញ្ជីពី Telegram ត្រូវបានពិនិត្យក្នុង app រួច
    return { ok: true, holidays: a };
  });
  if (b.action === 'holParse') return { ok: true, items: parseHolidays_(b.text) };
  return { ok: false, error: 'forbidden' };
}
/* ស្រង់ថ្ងៃឈប់សម្រាកពីអត្ថបទ (បិទភ្ជាប់ ឬ OCR ប្រកាស); មួយបន្ទាត់អាចមាន៖
   «14/04/2027-16/04/2027 ពិធីបុណ្យចូលឆ្នាំខ្មែរ», «ថ្ងៃទី១៤ ១៥ និង ១៦ ខែមេសា ឆ្នាំ២០២៧ ពិធីបុណ្យចូលឆ្នាំខ្មែរ»,
   «ពីថ្ងៃទី២៩ ដល់ថ្ងៃទី៣១ ខែតុលា …», អនុក្រឹត្យ «- ថ្ងៃទី១៤-១៥-១៦ មេសា ពិធីបុណ្យ… សម្រាក ៣ថ្ងៃ» (គ្មាន «ខែ»); គ្មានឆ្នាំ → ឆ្នាំដែលរកឃើញក្នុងអត្ថបទ ឬឆ្នាំក្រោយ (ខែធ្នូ) / ឆ្នាំនេះ
   ឈ្មោះទទេ → យកបន្ទាត់មុន (គ្មានថ្ងៃ); ម្ចាស់ពិនិត្យ និងកែក្នុង app មុនរក្សាទុកជានិច្ច */
function parseHolidays_(raw) {
  const t = String(raw || '').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/[០-៩]/g, d => '០១២៣៤៥៦៧៨៩'.indexOf(d))
    .replace(/[ \t\u00a0]+/g, ' ');
  const td = today_(), y0 = String(Number(td.slice(0, 4)) + (td.slice(5, 7) === '12' ? 1 : 0));
  // ឆ្នាំ៖ «ប្រចាំឆ្នាំ២០២៦» / «ឈប់សម្រាក…ឆ្នាំ២០២៦» មុន (អនុក្រឹត្យមានឆ្នាំផ្សេងក្នុង «បានឃើញ…»)
  // គ្មានឆ្នាំជាលេខ → ឈ្មោះឆ្នាំសត្វក្នុងបន្ទាត់ចូលឆ្នាំ «ឆ្នាំមមី» (មមី = ២០២៦, វដ្ត ១២ ឆ្នាំ, ជិតឆ្នាំបច្ចុប្បន្នបំផុត)
  const ZOD = ['ជូត', 'ឆ្លូវ', 'ខាល', 'ថោះ', 'រោង', 'ម្សាញ់', 'មមី', 'មមែ', 'វក', 'រកា', 'ច', 'កុរ'];
  const zm = t.match(new RegExp('ឆ្នាំ\\s*(' + ZOD.join('|') + ')(?=[\\s,។]|$)'));
  const zy = zm ? (c => { const y = 2020 + ZOD.indexOf(zm[1]); return String(y + 12 * Math.round((c - y) / 12)); })(Number(td.slice(0, 4))) : '';
  const ym = t.match(/(?:ប្រចាំ|ការងារ|សម្រាក)\s*ឆ្នាំ\s*(20\d\d)/) || t.match(/ឆ្នាំ\s*(20\d\d)/), yDef = ym ? ym[1] : zy || y0;
  const pad = n => ('0' + n).slice(-2), ok = (y, m, d) => { const s = y + '-' + pad(m) + '-' + pad(d);
    return m >= 1 && m <= 12 && d >= 1 && d <= 31 && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s ? s : ''; };
  const MON = '(' + KH_MONTHS.join('|') + ')';
  const reN = /(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})(?:\s*(?:-|–|ដល់)\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}))?/;
  const NUMS = '(\\d{1,2}(?:\\s*(?:,|៖|និង|-|–|ដល់(?:\\s*ថ្ងៃ)?)?\\s*(?:ទី\\s*)?\\d{1,2})*)';
  const reK = new RegExp('(?:ថ្ងៃ(?:ច័ន្ទ|អង្គារ|ពុធ|ព្រហស្បតិ៍|សុក្រ|សៅរ៍|អាទិត្យ)\\s*)?(?:ពី\\s*)?(?:ថ្ងៃ\\s*)?(?:ទី\\s*)?' + NUMS + '\\s*ខែ\\s*' + MON + '(?:\\s*ឆ្នាំ\\s*(\\d{4}))?');
  // អនុក្រឹត្យ៖ «ថ្ងៃទី១៤-១៥-១៦ មេសា …» (គ្មាន «ខែ»; ត្រូវមាន «ថ្ងៃទី» នៅមុខ កុំឱ្យយកលេខផ្សេងខុស)
  const reK2 = new RegExp('(?:ពី\\s*)?ថ្ងៃ\\s*ទី\\s*' + NUMS + '\\s*' + MON + '(?:\\s*ឆ្នាំ\\s*(\\d{4}))?');
  // តារាងចម្លង៖ «១៤-១៥-១៦ មេសា<Tab>ឈ្មោះ» (ដើមបន្ទាត់ គ្មាន «ថ្ងៃទី»/«ខែ»)
  const reK3 = new RegExp('^[-–•·*]?\\s*' + NUMS + '\\s*' + MON + '(?:\\s*(\\d{4}))?(?=[\\s,៖:]|$)');
  const clean = s => s.replace(/សម្រាក\s*\d+\s*ថ្ងៃ\s*។?/g, ' ').replace(/(?:^|\s)(?:ថ្ងៃ)?(?:ច័ន្ទ|អង្គារ|ពុធ|ព្រហស្បតិ៍|សុក្រ|សៅរ៍|អាទិត្យ)(?=\s|$)/g, ' ')
    .replace(/^[\s\-–•·*.)(\d]+[.)]?\s*/, '').replace(/^[\s៖:ៈ,\-–]+|[\s៖:ៈ,។\-–]+$/g, '').replace(/\s+/g, ' ').trim();
  const lines = t.split('\n').map(l => l.trim()), out = [];
  let prev = '';
  lines.forEach((l, i) => {
    if (!l) return;
    if (/រាជធានី|ខេត្ត|ធ្វើនៅ|ព\.\s*ស|ពុទ្ធសករាជ|ចុះថ្ងៃ|ប្រកាសលេខ|លេខ\s*[៖:]|បានឃើញ|យោងតាម/.test(l)) { prev = ''; return; }   // ថ្ងៃចុះហត្ថលេខា/ចន្ទគតិ/យោង
    let runs = [], name = '', m;
    if ((m = l.match(reN))) {
      const a = ok(m[3], +m[2], +m[1]), e = m[4] ? ok(m[6], +m[5], +m[4]) : '';
      if (a) runs.push([a, e > a ? e : '']);
      name = l.replace(m[0], ' ');
    } else if ((m = l.match(reK) || l.match(reK2) || l.match(reK3))) {
      const y = m[3] || yDef, mo = KH_MONTHS.indexOf(m[2]) + 1, nums = (m[1].match(/\d{1,2}/g) || []).map(Number);
      const range = /ដល់|-|–/.test(m[1]) && nums.length === 2;
      if (range) { const a = ok(y, mo, nums[0]), e = ok(y, mo, nums[1]); if (a) runs.push([a, e > a ? e : '']); }
      else nums.forEach(d => { const s = ok(y, mo, d); if (!s) return;
        const r = runs[runs.length - 1];
        if (r && add_(r[1] || r[0], 1) === s) r[1] = s; else runs.push([s, '']); });
      name = l.replace(m[0], ' ').replace(/ឆ្នាំ\s*\d{4}/g, ' ');
    } else { prev = clean(l); return; }
    name = clean(name);
    if (!name) { const nx = lines[i + 1] && !reN.test(lines[i + 1]) && !reK.test(lines[i + 1]) && !reK2.test(lines[i + 1]) && !reK3.test(lines[i + 1]) ? clean(lines[i + 1]) : '';
      name = prev || nx; }
    prev = '';
    if (!name) name = 'ថ្ងៃឈប់សម្រាក';
    runs.forEach(r => out.push({ date: r[0], end: r[1], name: kh_(name).slice(0, 200) }));
  });
  return holClean_(out) || [];
}

/* ───────── ចម្លងទុក Sheet (trigger ប្រចាំសប្តាហ៍ ថ្ងៃអាទិត្យ ម៉ោង ២ យប់) ───────── */
function backupSheet() {
  const f = folder_('BACKUP_FOLDER', 'Kalvipheak backup');
  DriveApp.getFileById(SpreadsheetApp.getActiveSpreadsheet().getId()).makeCopy('backup ' + today_(), f);
  const list = [], it = f.getFiles();
  while (it.hasNext()) { const x = it.next(); if (/^backup \d{4}-\d{2}-\d{2}$/.test(x.getName())) list.push(x); }
  list.sort((a, b) => b.getName().localeCompare(a.getName())).slice(4).forEach(x => x.setTrashed(true));   // ទុក ៤ ច្បាប់
}

/* ───────── សម្អាតកម្មវិធីបានលុប (លុបជាស្ថាពរ ក្រោយ ៣០ ថ្ងៃ) ───────── */
const TRASH_DAYS = 30;                                  // រក្សាទុកក្នុង «បានលុប» ៣០ ថ្ងៃ
function purgeTrash_() {
  const limit = add_(today_(), -TRASH_DAYS), s = sheet_('Events');
  rows_().filter(o => o.deleted === 'Y' && o.deletedAt && o.deletedAt < limit)
    .sort((a, b) => b._row - a._row)                    // លុបពីក្រោមឡើងលើ កុំឱ្យលេខជួររំកិល
    .forEach(o => { files_(o).forEach(f => trashFile_(f.id)); s.deleteRow(o._row); });
}

function doGet() { return ContentService.createTextOutput('OK'); }
function doPost(e) {
  let b = {}, out;
  try { b = JSON.parse(e.postData.contents); } catch (x) {}
  if (b.update_id !== undefined) {                      // មកពី Telegram
    if (e.parameter.tg === P.getProperty('TG_SECRET')) { try { tg_(b); } catch (x) { Logger.log(x); } }
    out = { ok: true };
  } else {
    try { out = api_(b); } catch (err) { out = { ok: false, error: String(err) }; }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ───────── សារ Telegram ───────── */
const dayN_ = dn => dn && dn.N > 1 ? ' (ថ្ងៃទី' + kh_(dn.n) + ' នៃ ' + kh_(dn.N) + ' ថ្ងៃ)' : '';   // ដាក់ចុងបន្ទាត់កម្មវត្ថុ
function body_(o, seq, dn) {                            // seq = លេខរៀង «ទី១/២» (ដាក់ចុងបន្ទាត់ទីមួយ); dn = {n, N} ថ្ងៃទី n នៃកម្មវិធី N ថ្ងៃ
  const tail = seq ? ' ' + seq : '';
  const L = [];
  const date = '📅 ' + fd_(o.date) + (o.end && o.end > o.date ? ' ដល់ ' + fd_(o.end) : '');
  if (o.secret === 'Y') {                               // សម្ងាត់: បង្ហាញតែថ្ងៃ ម៉ោង រវល់
    L.push(date + tail);
    if (o.time) L.push('⏰ ម៉ោង ' + tm_(o));
    L.push('⛔ រវល់' + dayN_(dn));                       // គ្មានកម្មវត្ថុ → ដាក់ចុងបន្ទាត់ «រវល់»
    return L.join('\n');
  }
  L.push((o.k === 'meet' ? '📢 សេចក្តីជូនដំណឹងកិច្ចប្រជុំ' : '📢 សេចក្តីជូនដំណឹងកម្មវិធី') + tail);
  const t = String(o.title).split('\n');               // «(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ)» នៅចុងបន្ទាត់ទីមួយនៃកម្មវត្ថុ
  t[0] += dayN_(dn);
  L.push('📝 ' + t.join('\n'), date);
  if (o.time) L.push('⏰ ម៉ោង ' + tm_(o));
  if (o.org) L.push('🎙 ក្រោមអធិបតីភាព៖ ' + o.org);
  if (o.place) L.push('📍 ទីកន្លែងប្រារព្ធពិធី៖ ' + o.place);
  if (o.map) L.push('🗺 ' + o.map);
  if (o.dress) L.push('👔 សម្លៀកបំពាក់៖ ' + o.dress);
  if (o.people) L.push('👥 អ្នកចូលរួម៖ ' + o.people);
  if (o.team) L.push('☎️ ទំនាក់ទំនង៖ ' + kh_(o.team));
  if (o.link) L.push('🔗 ' + o.link);
  if (o.note) L.push('💬 ' + o.note);
  files_(o).forEach(f => L.push('📎 ' + f.name + '៖ ' + f.url));
  L.push('📌 ស្ថានភាព៖ ' + status_(o));            // ស្ថានភាពចូលរួម នៅបន្ទាត់ចុងក្រោយ
  return L.join('\n');
}
/* ឈ្មោះ ថ្ងៃ ម៉ោង (សម្ងាត់ = រវល់) សម្រាប់សារលុប */
function head_(o) {
  if (!oldFmt_()) {                                      // ទម្រង់ថ្មី៖ 📆 ថ្ងៃ → ⏰ ម៉ោង → 📝 កម្មវត្ថុ (ឬ ⛔ រវល់)
    const L = ['📆 ' + fd_(o.date) + (o.end && o.end > o.date ? ' ដល់ ' + fd_(o.end) : '')];
    if (o.time) L.push('⏰ ម៉ោង ' + tm_(o));
    L.push(o.secret === 'Y' ? '⛔ រវល់' : '📝 ' + o.title);
    return L.join('\n');
  }
  const L = [];
  if (o.secret !== 'Y') L.push('📝 ' + o.title);
  L.push('📅 ' + fd_(o.date) + (o.end && o.end > o.date ? ' ដល់ ' + fd_(o.end) : ''));
  if (o.time) L.push('⏰ ម៉ោង ' + tm_(o));
  if (o.secret === 'Y') L.push('⛔ រវល់');
  return L.join('\n');
}
/* សារពេលប្តូរ ថ្ងៃ/ម៉ោង/ទីកន្លែង (a = ចាស់, b = ថ្មី); ទទេ បើគ្មានអ្វីប្តូរ */
function changeMsg_(a, b) {
  const dt = o => fd_(o.date) + (o.end && o.end > o.date ? ' ដល់ ' + fd_(o.end) : '');
  const tm = o => o.time ? tm_(o) : 'គ្មានម៉ោង';
  const L = [];
  if (dt(a) !== dt(b)) L.push('📅 ' + dt(a) + ' → ' + dt(b));
  if (tm(a) !== tm(b)) L.push('⏰ ' + tm(a) + ' → ' + tm(b));
  if (b.secret !== 'Y' && a.secret !== 'Y' && a.place !== b.place) L.push('📍 ' + (oldFmt_() ? 'ទីកន្លែងប្រារព្ធពិធី' : 'ទីកន្លែង') + '៖ ' + (a.place || 'គ្មាន') + ' → ' + (b.place || 'គ្មាន'));
  if (!L.length) return '';
  if (b.secret === 'Y') return '✏️ ប្តូរកាលវិភាគ (⛔ រវល់)\n' + L.join('\n');
  return '✏️ ប្តូរកាលវិភាគ\n📝 ' + b.title + (b.time && tm(a) === tm(b) ? '\n⏰ ម៉ោង ' + tm_(b) : '') + '\n' + L.join('\n');
}
/* ───────── ទម្រង់សារសរុប (ទម្រង់ចាស់ដែលម្ចាស់កែ ១៥ ធ្នូ ២០២៦, HTML) ប្រើក្នុង blocks_ (៦ ព្រឹក, ១៨:០០, ពាក្យបញ្ជា)៖
   ជួរទីមួយ «⏰ ម៉ោង … (កម្មវិធីទី ១ នៃ ៣)», 📝 កម្មវត្ថុ, 📍 ទីកន្លែង, 🗺 ផែនទី (តំណខ្លី), 🎙 អធិបតី, 👔, ☎️, 🔗, 💬, 📎
   គ្មាន 📅 ថ្ងៃ (មានក្នុងក្បាលថ្ងៃ), 👥 អ្នកចូលរួម, 📌 ស្ថានភាព; គ្មានជួរទទេក្រោយក្បាលសារ និងក្រោមក្បាលថ្ងៃ
   កម្មវិធីច្រើនថ្ងៃ៖ ដាក់ក្រោមក្បាលគ្រប់ថ្ងៃក្នុងរយៈពេល; ព័ត៌មានពេញនៅថ្ងៃទីមួយ (ឬគ្រប់ថ្ងៃ បើសួរតែមួយថ្ងៃ) ថ្ងៃបន្ទាប់ៗ shortB_ ───────── */
const h_ = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url_ = u => /^https?:\/\/\S+$/i.test(String(u || '').trim()) ? String(u).trim() : '';
const a_ = (u, t) => url_(u) ? '<a href="' + h_(url_(u)) + '">' + h_(t) + '</a>' : h_(u);
const seqB_ = (i, n) => ' (កម្មវិធីទី ' + kh_(i) + ' នៃ ' + kh_(n) + ')';
const timeB_ = (o, i, n) => '⏰ ' + (o.time ? 'ម៉ោង ' + tm_(o) : 'គ្មានម៉ោង') + (n ? seqB_(i, n) : '');
function cardB_(o, i, n, dn) {
  if (o.secret === 'Y') return timeB_(o, i, n) + '\n⛔ រវល់' + dayN_(dn);
  const t = String(o.title).split('\n'); t[0] += dayN_(dn);
  const L = (n || o.time ? [timeB_(o, i, n)] : []).concat('📝 ' + h_(t.join('\n')));
  if (o.place) L.push('📍 ទីកន្លែង៖ ' + h_(o.place));
  if (o.map) L.push('🗺 ' + a_(o.map, 'ផែនទី'));
  if (o.org) L.push('🎙 ក្រោមអធិបតីភាព៖ ' + h_(o.org));
  if (o.dress) L.push('👔 សម្លៀកបំពាក់៖ ' + h_(o.dress));
  if (o.team) L.push('☎️ ទំនាក់ទំនង៖ ' + h_(kh_(o.team)));
  if (o.link) L.push('🔗 ' + a_(o.link, 'តំណ Zoom/Meet'));
  if (o.note) L.push('💬 ' + h_(o.note));
  files_(o).forEach(f => L.push('📎 ' + a_(f.url, f.name || 'លិខិត')));
  return L.join('\n');
}
/* សារមួយកម្មវិធី (⏰ មុន ១ ម៉ោង, ♻️ ស្តារ)៖ «📆 ថ្ងៃ» រួចទម្រង់ដូចសារសរុប (គ្មាន «កម្មវិធីទី…», គ្មានម៉ោង = មិនបង្ហាញជួរ ⏰) */
function oneB_(o, dn) {
  return '📆 ' + fd_(o.date) + (o.end && o.end > o.date ? ' ដល់ ' + fd_(o.end) : '') + '\n' + cardB_(o, 0, 0, dn);
}
function shortB_(o, i, n, dn) {                          // ថ្ងៃបន្តនៃកម្មវិធីច្រើនថ្ងៃ (ក្នុងរយៈពេលវែង)
  return timeB_(o, i, n) + '\n🔁 ' + (o.secret === 'Y' ? '⛔ រវល់' : 'បន្ត៖ ' + h_(String(o.title).split('\n')[0])) + dayN_(dn);
}
/* ទម្រង់ចាស់ (រក្សាទុកសម្រាប់ត្រឡប់ទៅវិញ)៖ Script Properties `TG_FORMAT` = `old` → blocks_ ប្រើ body_/short_ អត្ថបទធម្មតា
   ជាមួយលេខរៀង «ទី១/៣» ដូចមុន ១៥ ធ្នូ ២០២៦ (មិនទាន់កែ); លុប property ឬដាក់តម្លៃផ្សេង → ទម្រង់ដែលបានកែ (cardB_) */
const oldFmt_ = () => String(P.getProperty('TG_FORMAT') || '').trim().toLowerCase() === 'old';
function short_(o, seq, dn) {
  const tm = o.time ? '\n⏰ ម៉ោង ' + tm_(o) : '';
  const d = dayN_(dn);
  if (o.secret === 'Y') return '🔁 ⛔ រវល់' + d + ' ' + seq + tm;
  return '🔁 បន្ត៖ ' + String(o.title).split('\n')[0] + d + ' ' + seq + tm + '\n📌 ស្ថានភាព៖ ' + status_(o);
}
function blocks_(from, to, head, empty, pick) {          // pick៖ ច្រោះបន្ថែម (មិនបង្ខំ)
  const old = oldFmt_(), H = old ? (x => String(x)) : h_;   // ទម្រង់ចាស់ = អត្ថបទធម្មតា (មិន escape)
  const ev = rows_().filter(o => o.deleted !== 'Y' && o.post !== 'Y' && o.date && last_(o) >= from && o.date <= to && (!pick || pick(o)));
  const hs = hols_().filter(h => h.date <= to && holLast_(h) >= from);
  if (!ev.length) return [H((empty || head + '\n\n📭 មិនមានកម្មវិធី') + (from === to ? (holOn_(from, hs) ? ' · 🎉 ' + holOn_(from, hs) : '')
    : hs.map(h => '\n🎉 ' + fd_(h.date) + (h.end ? ' ដល់ ' + fd_(h.end) : '') + '៖ ' + h.name).join('')))];
  const byDay = {};
  ev.forEach(o => {
    const N = nth_(o.date, last_(o)), end = last_(o) < to ? last_(o) : to;
    for (let d = o.date < from ? from : o.date, first = true; d <= end; d = add_(d, 1), first = false)
      (byDay[d] = byDay[d] || []).push({ o: o, dn: { n: nth_(o.date, d), N: N }, full: first || from === to });
  });
  const out = [old ? head : h_(head)];
  Object.keys(byDay).sort().forEach(d => {
    const a = byDay[d].sort((x, y) => (x.o.time || '99:99').localeCompare(y.o.time || '99:99')), n = a.length;
    const hol = holOn_(d, hs);
    if (old) {
      out.push('━━━━━━━━━━━━━━\n📆 ' + fd_(d) + ' (' + kh_(n) + ' កម្មវិធី)' + (hol ? '\n🎉 ' + hol : '') + '\n━━━━━━━━━━━━━━');
      a.forEach((x, i) => { const seq = 'ទី' + kh_(i + 1) + '/' + kh_(n);
        out.push((i ? '┄┄┄┄┄┄┄┄┄┄┄┄┄┄\n' : '') + (x.full ? body_(x.o, seq, x.dn) : short_(x.o, seq, x.dn))); });
      return;
    }
    // គ្មានជួរទទេក្រោមក្បាលថ្ងៃ៖ ក្បាលថ្ងៃ + កម្មវិធីទីមួយជាប្លុកតែមួយ (sendBlocks_ ដាក់ជួរទទេរវាងប្លុក)
    a.forEach((x, i) => { const c = x.full ? cardB_(x.o, i + 1, n, x.dn) : shortB_(x.o, i + 1, n, x.dn);
      out.push(i ? '┄┄┄┄┄┄┄┄┄┄┄┄┄┄\n' + c
        : '━━━━━━━━━━━━━━\n📆 ' + fd_(d) + ' (' + kh_(n) + ' កម្មវិធី)' + (hol ? '\n🎉 ' + h_(hol) : '') + '\n━━━━━━━━━━━━━━\n' + c); });
  });
  if (!old && out.length > 1) out.splice(0, 2, out[0] + '\n' + out[1]);   // គ្មានជួរទទេក្រោមក្បាលសារ
  return out;
}
function send_(text, html) {                             // html = true → parse_mode HTML (អត្ថបទអ្នកប្រើត្រូវ h_() រួច)
  const q = { chat_id: String(P.getProperty('CHAT_ID')).trim(), text: text, disable_web_page_preview: true, protect_content: true };   // បិទ forward/ចម្លង
  if (html) q.parse_mode = 'HTML';
  const r = tgApi_('sendMessage', q);
  if (!r.ok) {
    Logger.log('sendMessage បរាជ័យ: ' + JSON.stringify(r));
    const n = Number(P.getProperty('TG_FAILS') || 0) + 1;
    P.setProperties({ TG_FAILS: String(n), TG_ERR: String(r.description || r.error_code || 'error').slice(0, 200) });
    const owner = String(P.getProperty('OWNER_CHAT_ID') || '').trim();   // មិនបង្ខំ៖ សារឯកជនទៅម្ចាស់ ពេលបរាជ័យ ៣ ដងជាប់គ្នា
    if (n === 3 && owner) tgApi_('sendMessage', { chat_id: owner, text: '⚠️ កាលវិភាគ៖ ផ្ញើសារទៅ group មិនបាន ៣ ដងជាប់គ្នា\n' + P.getProperty('TG_ERR') +
      '\nពិនិត្យថា bot នៅក្នុង group ហើយរត់ testTelegram ក្នុង Apps Script' });
  } else if (P.getProperty('TG_FAILS') && P.getProperty('TG_FAILS') !== '0') P.setProperty('TG_FAILS', '0');
  return r;
}
/* សុខភាព bot (បង្ហាញជាផ្ទាំងព្រមានដល់ម្ចាស់ក្នុង app)៖ trigger បាត់, ការរំលឹក/ការអានសារឈប់រត់, ផ្ញើសារបរាជ័យជាប់គ្នា */
function health_() {
  const w = [], now = Date.now(), at = k => Number(P.getProperty(k) || 0),
        hm = ms => kh_(Utilities.formatDate(new Date(ms), TZ, 'yyyy-MM-dd HH:mm').slice(5).replace('-', '/'));
  try {
    const c = CacheService.getScriptCache();                 // ពិនិត្យ trigger ម្តងក្នុង ១០ នាទី (កុំឱ្យ list យឺត)
    let h = c.get('TRIGGERS');
    if (h === null) { h = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction()).join(','); c.put('TRIGGERS', h, 600); }
    ['checkReminders', 'pollTelegram'].forEach(f => { if (h.split(',').indexOf(f) < 0) w.push('trigger «' + f + '» បាត់ — បើក Apps Script ហើយរត់ installTrigger ម្តងទៀត'); });
  } catch (x) { Logger.log('health: ' + x); }
  if (at('LAST_CHECK') && now - at('LAST_CHECK') > 30 * 6e4) w.push('ការរំលឹក (checkReminders) មិនបានរត់តាំងពី ' + hm(at('LAST_CHECK')));
  if (at('LAST_POLL') && now - at('LAST_POLL') > 15 * 6e4) w.push('bot មិនបានអានសារ Telegram តាំងពី ' + hm(at('LAST_POLL')) + ' (ពិនិត្យ BOT_TOKEN)');
  if (at('TG_FAILS') >= 3) w.push('ផ្ញើសារទៅ group មិនបាន ' + kh_(at('TG_FAILS')) + ' ដងជាប់គ្នា (' + (P.getProperty('TG_ERR') || '') + ') — ពិនិត្យថា bot នៅក្នុង group ហើយរត់ testTelegram');
  return w;
}
/* រត់ដោយដៃ ដើម្បីពិនិត្យការភ្ជាប់ Telegram (មើលលទ្ធផលក្នុង Execution log) */
function testTelegram() {
  const me = tgApi_('getMe');
  Logger.log('BOT_TOKEN: ' + (me.ok ? 'ត្រឹមត្រូវ @' + me.result.username : 'ខុស ' + JSON.stringify(me)));
  Logger.log('CHAT_ID: ' + JSON.stringify(P.getProperty('CHAT_ID')));
  const wh = tgApi_('getWebhookInfo');
  Logger.log('webhook: ' + (wh.ok && wh.result.url ? 'នៅមាន (ត្រូវលុប)' : 'គ្មាន ✓') + ', pending ' + (wh.ok ? wh.result.pending_update_count : '?'));
  Logger.log('triggers: ' + ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction()).join(', '));
  Logger.log('TG_OFFSET: ' + P.getProperty('TG_OFFSET'));
  const r = send_('✅ សាកល្បងការភ្ជាប់ Telegram ពីកាលវិភាគ');
  Logger.log('ផ្ញើសារសាកល្បង: ' + (r.ok ? 'បាន ✓' : 'បរាជ័យ ' + JSON.stringify(r)));
}
function tgApi_(method, payload) {
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + P.getProperty('BOT_TOKEN') + '/' + method, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(payload || {})
  });
  try { return JSON.parse(r.getContentText()); } catch (x) { return { ok: false }; }
}
/* ទាញសារថ្មីពី Telegram (trigger រាល់ ១ នាទី) */
function pollTelegram() {
  const l = LockService.getDocumentLock();               // lock ដាច់ពី API ដើម្បីកុំឱ្យ app រង់ចាំ
  if (!l.tryLock(1000)) return;                          // រត់មុននៅមិនទាន់ចប់
  try {
    const r = tgApi_('getUpdates', { offset: Number(P.getProperty('TG_OFFSET') || 0), timeout: 0,
                                     allowed_updates: ['message', 'edited_message', 'callback_query'] });
    if (!r.ok) { Logger.log('getUpdates បរាជ័យ: ' + JSON.stringify(r)); if (r.error_code === 409) tgApi_('deleteWebhook', {}); return; }   // 409 = webhook នៅសល់
    P.setProperty('LAST_POLL', String(Date.now()));
    r.result.forEach(u => {
      const m = u.message || u.edited_message;
      Logger.log('សារ: chat ' + (m ? m.chat.id : u.callback_query && u.callback_query.from.id) + ' «' + (m ? m.text || (m.document ? '📎' : m.photo ? '📷' : '') : 'ប៊ូតុង') + '»');
      P.setProperty('TG_OFFSET', String(u.update_id + 1));                         // កត់មុន ដើម្បីកុំឆ្លើយជាន់
      try { tg_(u); } catch (x) { Logger.log(x); }
    });
  } finally { l.releaseLock(); }
}
function sendBlocks_(bl) {                               // បំបែកសារកុំឱ្យលើស ៤០៩៦ តួអក្សរ; true = ផ្ញើបានទាំងអស់
  let cur = '', ok = true;
  const html = !oldFmt_();                               // គំរូ ក = HTML; ទម្រង់ចាស់ = អត្ថបទធម្មតា
  bl.forEach(b => {
    if (cur && (cur + '\n\n' + b).length > 3800) { ok = send_(cur, html).ok && ok; cur = b; }
    else cur = cur ? cur + '\n\n' + b : b;
  });
  if (cur) ok = send_(cur, html).ok && ok;
  return ok;
}
function tg_(u) {
  if (u.callback_query) return holCb_(u.callback_query);
  const m = u.message || u.edited_message;
  if (m && m.chat && m.chat.type === 'private') return u.message ? tgPrivate_(m) : null;   // សារកែ (edited) មិនអានម្តងទៀត
  if (!m || !m.text) return;
  if (String(m.chat.id) !== String(P.getProperty('CHAT_ID')).trim()) {
    Logger.log('មិនឆ្លើយ: សារមកពី chat ' + m.chat.id + ' មិនត្រូវនឹង CHAT_ID ' + P.getProperty('CHAT_ID'));
    return;
  }
  const t = m.text.toLowerCase().trim(), today = iso_(new Date());
  // ឆ្លើយតែពេលសារជា /ពាក្យបញ្ជា ឬជាពាក្យខ្មែរមួយគត់ (មិនឆ្លើយសារធម្មតាដែលមានពាក្យនោះនៅកណ្តាល)
  const is = (cmd, kh) => new RegExp('^/' + cmd + '(@\\w+)?(\\s|$)').test(t) || t === kh;
  let r = null, title = '';
  if (is('tomorrow', 'ថ្ងៃស្អែក')) { const d = add_(today, 1); r = [d, d]; title = 'ថ្ងៃស្អែក'; }
  else if (is('today', 'ថ្ងៃនេះ')) { r = [today, today]; title = 'ថ្ងៃនេះ'; }
  else if (is('week', 'សប្តាហ៍នេះ')) { r = [today, add_(today, (7 - dow_(today)) % 7)]; title = 'សប្តាហ៍នេះ'; }   // ថ្ងៃនេះ → អាទិត្យ
  else if (is('nextweek', 'សប្តាហ៍ក្រោយ')) { const d = add_(today, (8 - dow_(today)) % 7 || 7); r = [d, add_(d, 6)]; title = 'សប្តាហ៍ក្រោយ'; }   // ច័ន្ទ → អាទិត្យ
  else if (is('month', 'ខែនេះ')) { r = [today, monthEnd_(today)]; title = 'ខែនេះ'; }
  else if (is('all', 'ទាំងអស់')) { r = [today, '9999-12-31']; title = 'ទាំងអស់'; }
  if (r) sendBlocks_(blocks_(r[0], r[1], '📅 កម្មវិធី' + title));
}
/* ───────── ថ្ងៃឈប់សម្រាកតាម Telegram ─────────
   ម្ចាស់ផ្ញើទៅ bot ក្នុងសារឯកជន៖ អត្ថបទ (parseHolidays_), Excel/CSV (tableHols_), ឬអនុក្រឹត្យ PDF/រូបថត (OCR, លុបក្រោយអាន) → បញ្ជីព្រាង HOL_DRAFT
   → bot ឆ្លើយបញ្ជី + ប៊ូតុង «✅ រក្សាទុក» (បញ្ចូលក្នុងផ្ទាំង Holidays) / «✏️ កែក្នុង app» (app បើកបញ្ជីព្រាងពណ៌លឿង)
   តែ OWNER_CHAT_ID ប៉ុណ្ណោះ; អ្នកផ្សេងដែលផ្ញើសារឯកជនទៅ bot ទទួលបានតែ id chat របស់ខ្លួន (សម្រាប់កំណត់ OWNER_CHAT_ID) */
const APP_URL = 'https://kalvipheak-2026.web.app';
const isOwnerChat_ = id => { const o = String(P.getProperty('OWNER_CHAT_ID') || '').trim(); return !!o && String(id) === o; };
function dm_(chat, text, markup) {
  return tgApi_('sendMessage', Object.assign({ chat_id: String(chat), text: text, disable_web_page_preview: true }, markup ? { reply_markup: markup } : {}));
}
const HOL_HELP = '🎉 ថ្ងៃឈប់សម្រាកបុណ្យជាតិ — ផ្ញើមកទីនេះមួយក្នុងចំណោម៖\n' +
  '• អត្ថបទបញ្ជី មួយបន្ទាត់មួយបុណ្យ ឧ.\n   ១ មករា ២០២៦ ទិវាចូលឆ្នាំសកល\n   ១៤-១៥-១៦ មេសា ២០២៦ ពិធីបុណ្យចូលឆ្នាំថ្មី\n' +
  '• ឯកសារ Excel ឬ CSV (ជួរ៖ ថ្ងៃ · ដល់ថ្ងៃ · ឈ្មោះ)\n• អនុក្រឹត្យ PDF ឬរូបថត\n' +
  'bot អានថ្ងៃខែ រួចផ្ញើបញ្ជីឱ្យពិនិត្យ។ ផ្ញើបន្ថែមក្នុង ៣០ នាទី បញ្ចូលជាបញ្ជីតែមួយ។';
const XLS_MIME = /^application\/(vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|vnd\.ms-excel|vnd\.oasis\.opendocument\.spreadsheet)$/;
function holDocKind_(d) {                               // ប្រភេទឯកសារដែល bot អានបាន
  const mt = d.mime_type || '', fn = d.file_name || '';
  if (/^(application\/pdf|image\/(jpeg|png|webp))$/.test(mt)) return 'ocr';
  if (XLS_MIME.test(mt) || /\.(xlsx?|ods)$/i.test(fn)) return 'xls';
  if (/^text\/(csv|comma-separated-values)$/.test(mt) || /\.csv$/i.test(fn)) return 'csv';
  if (mt === 'text/plain' || /\.txt$/i.test(fn)) return 'txt';
  return '';
}
function sheetCsv_(fileId) {                            // Excel → Google Sheets (Drive REST copy) → CSV ផ្ទាំងទីមួយ; គ្មានសិទ្ធិថ្មី (ដូច ocrText_)
  const api = 'https://www.googleapis.com/drive/v3/files/', h = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() };
  const r = UrlFetchApp.fetch(api + fileId + '/copy?fields=id', { method: 'post', contentType: 'application/json', headers: h,
    payload: JSON.stringify({ name: 'kalvipheak-xls-tmp', mimeType: 'application/vnd.google-apps.spreadsheet' }), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('XLS ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
  const id = JSON.parse(r.getContentText()).id;
  try { return UrlFetchApp.fetch(api + id + '/export?mimeType=text/csv', { headers: h }).getContentText('UTF-8'); }
  finally { DriveApp.getFileById(id).setTrashed(true); }
}
/* តារាង (CSV) → ថ្ងៃឈប់សម្រាក៖ ជួរនីមួយៗ ក្រឡាថ្ងៃទីមួយ = ថ្ងៃ, ទីពីរ = ដល់ថ្ងៃ, ក្រឡាអក្សរទីមួយ = ឈ្មោះ;
   ថ្ងៃ d/m/yyyy ឬ m/d/yyyy (Sheets ភាសាអង់គ្លេស) — សម្រេចតាមឯកសារទាំងមូល (លេខ > ១២); គ្មានជួរណាអានបាន → parseHolidays_ */
function tableHols_(csv) {
  const t = String(csv || '').replace(/^﻿/, '');
  let rows;
  try { rows = Utilities.parseCsv(t); } catch (x) { rows = t.split(/\r?\n/).map(l => l.split(/\t|,/)); }
  rows = rows.map(r => r.length === 1 && /\t/.test(r[0]) ? r[0].split('\t') : r);
  const kd = c => String(c == null ? '' : c).trim().replace(/[០-៩]/g, d => '០១២៣៤៥៦៧៨៩'.indexOf(d));
  const dmy = /^(\d{1,2})([\/.\-])(\d{1,2})\2(\d{4})$/, cells = [].concat.apply([], rows).map(kd);
  const md = cells.some(c => { const m = dmy.exec(c); return m && +m[3] > 12; }) && !cells.some(c => { const m = dmy.exec(c); return m && +m[1] > 12; });
  const dt = c => { const v = kd(c); return holDate_(md ? v.replace(dmy, '$3$2$1$2$4') : v); };
  const out = [];
  rows.forEach(r => {
    const ds = r.map(dt), i = ds.findIndex(Boolean);
    if (i < 0) return;
    const j = ds.findIndex((x, k) => k > i && x);
    const name = r.map(c => String(c == null ? '' : c).replace(/\s+/g, ' ').trim())   // ឈ្មោះដើម (លេខខ្មែរនៅដដែល)
      .filter((c, k) => !ds[k] && /[A-Za-zក-៿]/.test(c) && !/^(សម្រាក\s*)?\d+\s*ថ្ងៃ\s*។?$/.test(kd(c)))[0];
    if (!name) return;
    const end = j >= 0 && ds[j] > ds[i] ? ds[j] : '';
    out.push({ date: ds[i], end: end, name: name });
  });
  return out.length ? (holClean_(out) || []) : parseHolidays_(rows.map(r => r.join(' ')).join('\n'));
}
function tgPrivate_(m) {
  if (!isOwnerChat_(m.chat.id)) {
    dm_(m.chat.id, 'ℹ️ bot នេះផ្ញើកាលវិភាគទៅ group ប៉ុណ្ណោះ។\nid chat របស់អ្នក៖ ' + m.chat.id + '\n(ម្ចាស់ app ដាក់លេខនេះជា OWNER_CHAT_ID ក្នុង Script Properties ដើម្បីផ្ញើបញ្ជីថ្ងៃឈប់សម្រាកមក bot)');
    return;
  }
  if (m.text) {                                         // អត្ថបទបញ្ជី (ចម្លងពីគេហទំព័រ/Telegram)
    const t = m.text.trim();
    if (t[0] === '/') { dm_(m.chat.id, HOL_HELP); return; }
    const items = parseHolidays_(t);
    if (!items.length) { dm_(m.chat.id, '⚠️ រកមិនឃើញថ្ងៃខែក្នុងសារនេះ\n\n' + HOL_HELP); return; }
    holDraftAdd_(m.chat.id, items);
    return;
  }
  const doc = m.document && holDocKind_(m.document) ? m.document : null;
  const ph = m.photo && m.photo.length ? m.photo[m.photo.length - 1] : null;   // រូបធំបំផុត
  if (!doc && !ph) { dm_(m.chat.id, HOL_HELP); return; }
  const kind = doc ? holDocKind_(doc) : 'ocr', f = doc || ph;
  const name = doc ? (doc.file_name || 'prakas') : 'prakas.jpg', mime = doc ? (doc.mime_type || 'application/octet-stream') : 'image/jpeg';
  if (Number(f.file_size || 0) > MAX_FILE) { dm_(m.chat.id, '⚠️ ឯកសារធំពេក (មិនលើស ៥ MB) សូមផ្ញើជារូបថតទំព័រនីមួយៗ ឬជាអត្ថបទ'); return; }
  let items, fileId = '';
  try {
    const g = tgApi_('getFile', { file_id: f.file_id });
    if (!g.ok || !g.result || !g.result.file_path) throw new Error('getFile ' + JSON.stringify(g).slice(0, 200));
    const r = UrlFetchApp.fetch('https://api.telegram.org/file/bot' + P.getProperty('BOT_TOKEN') + '/' + g.result.file_path, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('download ' + r.getResponseCode());
    if (kind === 'csv' || kind === 'txt') {
      const txt = r.getContentText('UTF-8').replace(/^﻿/, '');
      items = kind === 'csv' ? tableHols_(txt) : parseHolidays_(txt);
    } else {
      fileId = folder_('FILES_FOLDER', 'Kalvipheak files').createFile(Utilities.newBlob(r.getContent(), mime, name)).getId();
      items = kind === 'xls' ? tableHols_(sheetCsv_(fileId)) : parseHolidays_(ocrText_(fileId));
    }
  } catch (x) {
    Logger.log('holTg: ' + x);
    dm_(m.chat.id, '⚠️ អានឯកសារមិនបាន សូមសាកម្តងទៀត ឬផ្ញើបញ្ជីជាអត្ថបទ');
    return;
  } finally { if (fileId) trashFile_(fileId); }
  if (!items.length) {
    dm_(m.chat.id, kind === 'ocr' ? '⚠️ រកមិនឃើញថ្ងៃខែក្នុងឯកសារនេះ — ថតរូបឱ្យច្បាស់ និងត្រង់ ឬផ្ញើបញ្ជីជាអត្ថបទ\n\n' + HOL_HELP
      : '⚠️ រកមិនឃើញថ្ងៃខែក្នុងឯកសារនេះ\n\n' + HOL_HELP);
    return;
  }
  holDraftAdd_(m.chat.id, items);
}
function holDraftAdd_(chat, items) {                    // បញ្ចូលក្នុងបញ្ជីព្រាង (៣០ នាទី) រួចផ្ញើបញ្ជី + ប៊ូតុង
  const old = holDraft_(), base = old && Date.now() - old.at < DRAFT_MS ? old.items : [];
  const all = holClean_(base.concat(items)) || items;
  P.setProperty('HOL_DRAFT', JSON.stringify({ at: Date.now(), items: all }));
  dm_(chat, holList_(all, base.length ? '🎉 បញ្ជីថ្ងៃឈប់សម្រាក (បញ្ចូលបន្ថែម · សរុប ' + kh_(all.length) + ')' : '🎉 ថ្ងៃឈប់សម្រាកដែលអានបាន (' + kh_(all.length) + ')') +
      '\n\nសូមពិនិត្យជាមួយអនុក្រឹត្យ។ មានបន្ថែម៖ ផ្ញើមកទៀត (ក្នុង ៣០ នាទី)។ បញ្ជីនេះរង់ចាំ ៧ ថ្ងៃ — មិនរក្សាទុក នឹងបោះបង់ដោយខ្លួនឯង។',
    { inline_keyboard: [[{ text: '✅ រក្សាទុក', callback_data: 'hol_save' }], [{ text: '✏️ កែក្នុង app', url: APP_URL + '/#hol' }]] });
}
function holList_(a, title) {
  const d = s => kh_(Number(s.slice(8))) + ' ' + MONTHS[Number(s.slice(5, 7)) - 1] + ' ' + kh_(s.slice(0, 4));
  return title + '\n' + a.map(h => '• ' + d(h.date) + (h.end ? ' – ' + d(h.end) : '') + ' — ' + h.name).join('\n');
}
function holCb_(q) {
  const ans = t => tgApi_('answerCallbackQuery', { callback_query_id: q.id, text: t });
  if (q.data !== 'hol_save' || !q.message || !isOwnerChat_(q.message.chat.id) || !isOwnerChat_(q.from.id)) { ans('⛔'); return; }
  const d = holDraft_();
  if (!d || !d.items.length) { ans('មិនមានបញ្ជីរង់ចាំទេ (បានរក្សាទុក ឬបោះបង់រួច)'); return; }
  const n = lock_(() => {
    const cur = hols_(), have = {};
    cur.forEach(h => have[h.date + '|' + h.name] = 1);
    const add = d.items.filter(h => !have[h.date + '|' + h.name]);
    const a = holClean_(cur.concat(add));
    if (!a) return -1;
    holWrite_(a, { name: 'Telegram (ម្ចាស់)' });
    P.deleteProperty('HOL_DRAFT');
    return add.length;
  });
  if (n < 0) { ans('⚠️ បញ្ជីមិនត្រឹមត្រូវ សូមកែក្នុង app'); return; }
  ans('✅ បានរក្សាទុក');
  tgApi_('editMessageReplyMarkup', { chat_id: q.message.chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } });
  dm_(q.message.chat.id, '✅ បានរក្សាទុកថ្ងៃឈប់សម្រាក ' + kh_(n) + ' ថ្មី។ មើល ឬកែក្នុង app៖ ការកំណត់ → ថ្ងៃឈប់សម្រាកបុណ្យជាតិ');
}
/* រត់ម្តង៖ កំណត់ម៉ឺនុយពាក្យបញ្ជា (ប៊ូតុង «/») និងប៊ូតុងខ្មែរនៅក្រោមប្រអប់វាយសារក្នុង group */
function setupBot() {
  Logger.log('ម៉ឺនុយ: ' + JSON.stringify(tgApi_('setMyCommands', { commands: [
    { command: 'today', description: 'កម្មវិធីថ្ងៃនេះ' },
    { command: 'tomorrow', description: 'កម្មវិធីថ្ងៃស្អែក' },
    { command: 'week', description: 'កម្មវិធីសប្តាហ៍នេះ' },
    { command: 'nextweek', description: 'កម្មវិធីសប្តាហ៍ក្រោយ' },
    { command: 'month', description: 'កម្មវិធីខែនេះ' },
    { command: 'all', description: 'កម្មវិធីទាំងអស់ដែលនឹងមកដល់' }
  ] })));
  Logger.log('ប៊ូតុង: ' + JSON.stringify(tgApi_('sendMessage', {
    chat_id: String(P.getProperty('CHAT_ID')).trim(),
    text: '⌨️ ចុចប៊ូតុងខាងក្រោម ដើម្បីមើលកាលវិភាគ',
    reply_markup: { keyboard: [[{ text: 'ថ្ងៃនេះ' }, { text: 'ថ្ងៃស្អែក' }],
                               [{ text: 'សប្តាហ៍នេះ' }, { text: 'សប្តាហ៍ក្រោយ' }],
                               [{ text: 'ខែនេះ' }, { text: 'ទាំងអស់' }]],
                    resize_keyboard: true, is_persistent: true }
  }).ok));
}

/* ───────── ជូនដំណឹងតាមម៉ោង (trigger រាល់ ៥ នាទី) ───────── */
/* ថ្ងៃ + ម៉ោង តាមម៉ោងកម្ពុជា (UTC+7 គ្មាន DST) មិនពឹងលើ timezone របស់ project */
function kht_(date, time) {
  const [h, m] = String(time).split(':');
  return new Date(date + 'T' + ('0' + h).slice(-2) + ':' + m + ':00+07:00');
}
function checkReminders() {
  P.setProperty('LAST_CHECK', String(Date.now()));
  const now = new Date(), today = iso_(now), hour = Number(Utilities.formatDate(now, TZ, 'H'));
  // សារសរុបកម្មវិធីថ្ងៃស្អែក (០០:០០-២៤:០០) ម្តងក្នុងមួយថ្ងៃ ចាប់ពីម៉ោង ១៨:០០; កត់តែពេលផ្ញើបាន
  const tmr = add_(today, 1);
  if (hour >= 18 && P.getProperty('SENT_TOMORROW') !== tmr) {
    if (sendBlocks_(blocks_(tmr, tmr, '🗓 កម្មវិធីថ្ងៃស្អែក', '🗓 ថ្ងៃស្អែកគ្មានកម្មវិធី'))) P.setProperty('SENT_TOMORROW', tmr);
  }
  // សារសរុប ៦ ព្រឹក៖ កម្មវិធីថ្ងៃនេះដែលធីក «ម៉ោង ៦ ព្រឹក» (រួមទាំងគ្មានម៉ោង ចាប់ផ្តើមមុន ៦ ព្រឹក និងថ្ងៃនីមួយៗនៃកម្មវិធីច្រើនថ្ងៃ)
  // ម្តងក្នុងមួយថ្ងៃ ចន្លោះ ០៦:០០-១១:៥៩ (កុំផ្ញើរសៀល បើ trigger ខកខាន); គ្មានកម្មវិធីធីក → មិនផ្ញើ; កត់ SENT_MORNING តែពេលផ្ញើបាន
  if (hour >= 6 && hour < 12 && P.getProperty('SENT_MORNING') !== today) {
    const pick = o => o.remind6 === 'Y';
    const bl = blocks_(today, today, '☀️ កម្មវិធីថ្ងៃនេះ', '', pick);
    if (bl.length < 2 || sendBlocks_(bl)) P.setProperty('SENT_MORNING', today);   // bl = [ក្បាល] តែមួយ = គ្មានកម្មវិធី
  }
  // មុន ១ ម៉ោង (ត្រូវមានម៉ោង) រៀងរាល់ថ្ងៃនៃកម្មវិធីច្រើនថ្ងៃ (ម៉ោងដដែល); កត់ «Y ថ្ងៃ» ក្នុង sent30 តែពេលផ្ញើបាន
  // បើបរាជ័យ សាកម្តងទៀតក្នុង ៥ នាទីបន្ទាប់; ពិនិត្យថ្ងៃនេះ និងថ្ងៃស្អែក (កម្មវិធីម៉ោង ០០:៣០ ជូនដំណឹងពីយប់មុន)
  const s = sheet_('Events');
  rows_().forEach(o => {
    if (o.deleted === 'Y' || o.post === 'Y' || !o.date || o.remind30 !== 'Y') return;
    if (!HM.test(o.time)) return;
    const done = sentDay_(o), N = nth_(o.date, last_(o));
    [today, tmr].forEach(d => {
      if (d < o.date || d > last_(o) || (done && done >= d)) return;
      const start = kht_(d, o.time);
      if (start < now || now < new Date(start.getTime() - 36e5)) return;
      if ((oldFmt_() ? send_('⏰ ជូនដំណឹងមុន ១ ម៉ោង\n\n' + body_(o, '', { n: nth_(o.date, d), N: N }))
                      : send_('⏰ ជូនដំណឹងមុន ១ ម៉ោង\n' + oneB_(o, { n: nth_(o.date, d), N: N }), true)).ok)
        s.getRange(o._row, COLS.indexOf('sent30') + 1).setValue('Y ' + d);
    });
  });
  // សម្អាតកម្មវិធីបានលុប ម្តងក្នុងមួយថ្ងៃ
  if (P.getProperty('PURGED') !== today) { purgeTrash_(); P.setProperty('PURGED', today); }
}
