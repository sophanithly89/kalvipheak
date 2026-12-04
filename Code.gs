/**
 * កាលវិភាគ — Backend (Google Apps Script, ភ្ជាប់ជាមួយ Google Sheets)
 * មុខងារ: ទិន្នន័យចែករំលែក, តួនាទី (owner/assistant), សម្ងាត់, ធុងសំរាម,
 *         Telegram bot (/today /tomorrow /week /month /all) តាម polling, ជូនដំណឹងតាមម៉ោង
 */
const TZ = 'Asia/Phnom_Penh';
const P = PropertiesService.getScriptProperties();
const COLS = ['id','k','title','date','end','time','place','map','org','dress','people','agenda','team','link','note',
  'secret','done','deleted','deletedBy','createdBy','updatedBy','remind1d','remind30','sent1d','sent30','remind6','sent6'];
const TEXT_FIELDS = ['k','title','date','end','time','place','map','org','dress','people','agenda','team','link','note'];
const DAYS = ['ថ្ងៃអាទិត្យ','ថ្ងៃច័ន្ទ','ថ្ងៃអង្គារ','ថ្ងៃពុធ','ថ្ងៃព្រហស្បតិ៍','ថ្ងៃសុក្រ','ថ្ងៃសៅរ៍'];
const MONTHS = ['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];

/* ───────── ដំឡើងលើកដំបូង (រត់ម្តង) ───────── */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ev = ss.getSheetByName('Events') || ss.insertSheet('Events');
  ev.getRange('A:AA').setNumberFormat('@');            // រក្សាថ្ងៃ/ម៉ោងជាអក្សរ
  ev.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  ev.setFrozenRows(1);
  const us = ss.getSheetByName('Users') || ss.insertSheet('Users');
  us.getRange('A:F').setNumberFormat('@');
  if (us.getLastRow() < 1) us.getRange(1, 1, 1, UCOLS.length).setValues([UCOLS]);
  if (us.getLastRow() < 2) us.appendRow([Utilities.getUuid().slice(0, 8), 'ម្ចាស់', 'owner']);
  if (!P.getProperty('TG_SECRET')) P.setProperty('TG_SECRET', Utilities.getUuid().replace(/-/g, ''));
}
/* Telegram ប្រើ polling (pollTelegram រាល់ ១ នាទី) មិនប្រើ webhook ទេ
 * ព្រោះ Apps Script ឆ្លើយ webhook ដោយ 302 ហើយ Telegram ផ្ញើសារដដែលម្តងហើយម្តងទៀត */
function installTrigger() {   // រត់ម្តង (ឬរត់ម្តងទៀតពេលចង់កំណត់ឡើងវិញ)
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkReminders').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('pollTelegram').timeBased().everyMinutes(1).create();
  Logger.log(JSON.stringify(tgApi_('deleteWebhook', { drop_pending_updates: true })));
}

/* ───────── ជំនួយ ───────── */
const kh_ = s => String(s).replace(/\d/g, d => '០១២៣៤៥៦៧៨៩'[d]);
const iso_ = d => Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
function add_(ds, n) { const [y, m, d] = ds.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
function fd_(s) {
  const [y, m, d] = s.split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()] + ' ' + kh_(d) + ' ' + MONTHS[m - 1] + ' ' + kh_(y);
}
function sheet_(n) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(n); }
function rows_() {
  const s = sheet_('Events');
  if (s.getLastColumn() < COLS.length) {                // ផ្ទាំងចាស់ គ្មានជួរ remind6/sent6
    s.getRange('A:AA').setNumberFormat('@');
    s.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  }
  const v = s.getDataRange().getValues().slice(1);
  return v.map((r, i) => { const o = { _row: i + 2 }; COLS.forEach((c, j) => o[c] = String(r[j] ?? '')); return o; })
          .filter(o => o.id);
}
function user_(code) {
  if (!code) return null;
  const r = sheet_('Users').getDataRange().getValues().slice(1).find(x => String(x[0]) === String(code));
  return r ? { name: String(r[1]), role: String(r[2]), username: String(r[3] ?? '') } : null;
}

/* ───────── អ្នកប្រើ (ឈ្មោះអ្នកប្រើ + ពាក្យសម្ងាត់) ─────────
 * ផ្ទាំង Users: code (សញ្ញាសម្គាល់ការចូល មិនបង្ហាញ), name, role, username, hash, salt
 * ពាក្យសម្ងាត់រក្សាជា hash (SHA-256 + salt) មិនរក្សាអក្សរដើមទេ */
const UCOLS = ['code', 'name', 'role', 'username', 'hash', 'salt'];
function users_() {
  const s = sheet_('Users');
  if (s.getLastColumn() < UCOLS.length) {               // ផ្ទាំងចាស់មានតែ code/name/role
    s.getRange('A:F').setNumberFormat('@');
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
  return { ok: true, code: u.code };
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
    if (pw) { o.salt = Utilities.getUuid(); o.hash = hash_(pw, o.salt); o.code = Utilities.getUuid(); }  // ប្តូរពាក្យសម្ងាត់ → ឧបករណ៍ចាស់ត្រូវចូលម្តងទៀត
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
function lock_(fn) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }
function pub_(o) {
  const x = {}; COLS.forEach(c => x[c] = o[c]);
  ['secret', 'done', 'remind1d', 'remind30'].forEach(c => x[c] = o[c] === 'Y');
  x.remind6 = o.remind6 !== 'N';                      // ទទេ (កម្មវិធីចាស់) = បើក, 'N' = បិទ
  return x;
}

/* ───────── API សម្រាប់ app ───────── */
function api_(b) {
  if (b.action === 'login') return login_(b);
  const u = user_(b.code);
  if (!u) return { ok: false, error: 'unauthorized' };
  const owner = u.role === 'owner';
  if (/^user/.test(b.action || '')) return owner ? (users_api_(b, u) || { ok: false, error: 'forbidden' }) : { ok: false, error: 'forbidden' };
  const all = rows_();
  const find = id => all.find(o => o.id === String(id));

  if (b.action === 'list')
    return { ok: true, role: u.role, name: u.name, username: u.username,
             items: all.filter(o => o.deleted !== 'Y' && (owner || o.secret !== 'Y')).map(pub_) };

  if (b.action === 'trash' && owner)
    return { ok: true, items: all.filter(o => o.deleted === 'Y').map(pub_) };

  if (b.action === 'save') return lock_(() => {
    const e = b.item || {};
    if (!String(e.title || '').trim() || !String(e.date || '').trim()) return { ok: false, error: 'missing' };
    const cur = e.id ? find(e.id) : null;
    if (cur && cur.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const o = cur || { id: String(Date.now()), createdBy: u.name };
    TEXT_FIELDS.forEach(f => o[f] = String(e[f] || '').trim());
    o.done = e.done ? 'Y' : '';
    o.remind1d = e.remind1d ? 'Y' : '';
    o.remind30 = e.remind30 ? 'Y' : '';
    o.remind6 = e.remind6 ? 'Y' : 'N';
    o.secret = owner ? (e.secret ? 'Y' : '') : (cur ? cur.secret : '');
    o.updatedBy = u.name;
    if (cur && (cur.date !== o.date || cur.time !== o.time)) { o.sent1d = ''; o.sent30 = ''; o.sent6 = ''; }
    const s = sheet_('Events');
    const row = cur ? cur._row : s.getLastRow() + 1;
    s.getRange(row, 1, 1, COLS.length).setValues([COLS.map(c => o[c] || '')]);
    return { ok: true, id: o.id };
  });

  if (b.action === 'remove') return lock_(() => {
    const o = find(b.id);
    if (!o) return { ok: false, error: 'notfound' };
    if (o.secret === 'Y' && !owner) return { ok: false, error: 'forbidden' };
    const s = sheet_('Events');
    s.getRange(o._row, COLS.indexOf('deleted') + 1).setValue('Y');
    s.getRange(o._row, COLS.indexOf('deletedBy') + 1).setValue(u.name);
    return { ok: true };
  });

  if (b.action === 'restore' && owner) return lock_(() => {
    const o = find(b.id);
    if (!o) return { ok: false, error: 'notfound' };
    sheet_('Events').getRange(o._row, COLS.indexOf('deleted') + 1, 1, 2).setValues([['', '']]);
    return { ok: true };
  });

  return { ok: false, error: 'forbidden' };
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
function body_(o) {
  const L = [];
  const date = '📅 ' + fd_(o.date) + (o.end && o.end > o.date ? ' ដល់ ' + fd_(o.end) : '');
  if (o.secret === 'Y') {                               // សម្ងាត់: បង្ហាញតែថ្ងៃ ម៉ោង រវល់
    L.push(date);
    if (o.time) L.push('⏰ ម៉ោង ' + kh_(o.time));
    L.push('⛔ រវល់');
    return L.join('\n');
  }
  L.push(o.k === 'meet' ? '📢 សេចក្តីជូនដំណឹងកិច្ចប្រជុំ' : '📢 សេចក្តីជូនដំណឹងកម្មវិធី');
  L.push('📝 ' + o.title, date);
  if (o.time) L.push('⏰ ម៉ោង ' + kh_(o.time));
  if (o.org) L.push('🎙 ក្រោមអធិបតីភាព៖ ' + o.org);
  if (o.place) L.push('📍 ' + o.place);
  if (o.map) L.push('🗺 ' + o.map);
  if (o.dress) L.push('👔 សម្លៀកបំពាក់៖ ' + o.dress);
  if (o.people) L.push('👥 អ្នកចូលរួម៖ ' + o.people);
  if (o.agenda) L.push('📋 របៀបវារៈ៖\n' + o.agenda);
  if (o.team) L.push('☎️ ទំនាក់ទំនង៖ ' + kh_(o.team));
  if (o.link) L.push('🔗 ' + o.link);
  if (o.note) L.push('💬 ' + o.note);
  return L.join('\n');
}
function blocks_(from, to, head) {
  const ev = rows_()
    .filter(o => o.deleted !== 'Y' && (o.end || o.date) >= from && o.date <= to)
    .sort((a, b) => (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99')));
  if (!ev.length) return [head + '\n\n📭 មិនមានកម្មវិធី'];
  const byDay = {};
  ev.forEach(o => (byDay[o.date] = byDay[o.date] || []).push(o));
  const out = [head];
  Object.keys(byDay).sort().forEach(d => {
    const a = byDay[d], n = a.length;
    out.push('━━━━━━━━━━━━━━\n📆 ' + fd_(d) + ' (' + kh_(n) + ' កម្មវិធី)\n━━━━━━━━━━━━━━');
    a.forEach((o, i) => out.push((i ? '┄┄┄┄┄┄┄┄┄┄┄┄┄┄\n' : '') + kh_(i + 1) + '/' + kh_(n) + ' ' + body_(o)));
  });
  return out;
}
function send_(text) {
  const r = tgApi_('sendMessage', { chat_id: String(P.getProperty('CHAT_ID')).trim(), text: text, disable_web_page_preview: true });
  if (!r.ok) Logger.log('sendMessage បរាជ័យ: ' + JSON.stringify(r));
  return r;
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
                                     allowed_updates: ['message', 'edited_message'] });
    if (!r.ok) { Logger.log('getUpdates បរាជ័យ: ' + JSON.stringify(r)); if (r.error_code === 409) tgApi_('deleteWebhook', {}); return; }   // 409 = webhook នៅសល់
    r.result.forEach(u => {
      const m = u.message || u.edited_message;
      Logger.log('សារ: chat ' + (m && m.chat.id) + ' «' + (m && m.text) + '»');
      P.setProperty('TG_OFFSET', String(u.update_id + 1));                         // កត់មុន ដើម្បីកុំឆ្លើយជាន់
      try { tg_(u); } catch (x) { Logger.log(x); }
    });
  } finally { l.releaseLock(); }
}
function sendBlocks_(bl) {                               // បំបែកសារកុំឱ្យលើស ៤០៩៦ តួអក្សរ
  let cur = '';
  bl.forEach(b => {
    if (cur && (cur + '\n\n' + b).length > 3800) { send_(cur); cur = b; }
    else cur = cur ? cur + '\n\n' + b : b;
  });
  if (cur) send_(cur);
}
function tg_(u) {
  const m = u.message || u.edited_message;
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
  else if (is('week', 'សប្តាហ៍នេះ')) { r = [today, add_(today, (7 - new Date().getDay()) % 7)]; title = 'សប្តាហ៍នេះ'; }
  else if (is('month', 'ខែនេះ')) { const n = new Date(); r = [today, iso_(new Date(n.getFullYear(), n.getMonth() + 1, 0))]; title = 'ខែនេះ'; }
  else if (is('all', 'ទាំងអស់')) { r = [today, '9999-12-31']; title = 'ទាំងអស់'; }
  if (r) sendBlocks_(blocks_(r[0], r[1], '📅 កម្មវិធី' + title));
}
/* រត់ម្តង៖ កំណត់ម៉ឺនុយពាក្យបញ្ជា (ប៊ូតុង «/») និងប៊ូតុងខ្មែរនៅក្រោមប្រអប់វាយសារក្នុង group */
function setupBot() {
  Logger.log('ម៉ឺនុយ: ' + JSON.stringify(tgApi_('setMyCommands', { commands: [
    { command: 'today', description: 'កម្មវិធីថ្ងៃនេះ' },
    { command: 'tomorrow', description: 'កម្មវិធីថ្ងៃស្អែក' },
    { command: 'week', description: 'កម្មវិធីសប្តាហ៍នេះ' },
    { command: 'month', description: 'កម្មវិធីខែនេះ' },
    { command: 'all', description: 'កម្មវិធីទាំងអស់ដែលនឹងមកដល់' }
  ] })));
  Logger.log('ប៊ូតុង: ' + JSON.stringify(tgApi_('sendMessage', {
    chat_id: String(P.getProperty('CHAT_ID')).trim(),
    text: '⌨️ ចុចប៊ូតុងខាងក្រោម ដើម្បីមើលកាលវិភាគ',
    reply_markup: { keyboard: [[{ text: 'ថ្ងៃនេះ' }, { text: 'ថ្ងៃស្អែក' }],
                               [{ text: 'សប្តាហ៍នេះ' }, { text: 'ខែនេះ' }, { text: 'ទាំងអស់' }]],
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
  const now = new Date(), s = sheet_('Events');
  const mark = (o, c) => s.getRange(o._row, COLS.indexOf(c) + 1).setValue('Y');
  rows_().forEach(o => {
    if (o.deleted === 'Y' || o.done === 'Y' || !o.date) return;
    const hasT = /^\d{1,2}:\d{2}$/.test(o.time);
    const start = kht_(o.date, hasT ? o.time : '00:00');
    // ម៉ោង ៦ ព្រឹក ថ្ងៃប្រជុំ (បើប្រជុំមិនទាន់ចាប់ផ្តើម ឬគ្មានម៉ោង)
    // ទទេ = បើក (កម្មវិធីដែលបង្កើតមុនមានជួរ remind6); ម៉ោងគិតតាម TZ ភ្នំពេញ មិនមែន timezone របស់ project
    if (o.remind6 !== 'N' && o.sent6 !== 'Y' && o.date === iso_(now) &&
        Number(Utilities.formatDate(now, TZ, 'H')) >= 6 && (!hasT || start > now)) {
      send_('⏰ ជូនដំណឹងថ្ងៃនេះ (ម៉ោង ៦ ព្រឹក)\n\n' + body_(o)); mark(o, 'sent6');
    }
    if (start < now) return;
    if (o.remind1d === 'Y' && o.sent1d !== 'Y') {
      const at = hasT ? new Date(start.getTime() - 864e5) : kht_(add_(o.date, -1), '18:00');
      if (now >= at) { send_('⏰ ជូនដំណឹងមុន ១ ថ្ងៃ\n\n' + body_(o)); mark(o, 'sent1d'); }
    }
    if (o.remind30 === 'Y' && hasT && o.sent30 !== 'Y' && now >= new Date(start.getTime() - 18e5)) {
      send_('⏰ ជូនដំណឹងមុន ៣០ នាទី\n\n' + body_(o)); mark(o, 'sent30');
    }
  });
}
