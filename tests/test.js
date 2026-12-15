// តេស្ត API/Telegram របស់ Code.gs ក្នុង Node (stub ក្នុង gas.js)៖ node tests/test.js && node tests/ocr.js
const { makeEnv } = require('./gas.js');
const assert = require('assert');
const CODE = require('path').join(__dirname, '..', 'Code.gs');
const E = makeEnv(CODE), { gs, props, tg, sheets } = E;
props.CHAT_ID = '-100123'; props.BOT_TOKEN = 'x';
gs.setup();
const ADM = sheets.Users._d[1].slice();                 // ម្ចាស់ដំបូង admin/admin ពី setup()
// owner + assistant codes
const U = sheets.Users._d; U[1] = ['OWN', 'ម្ចាស់', 'owner']; U.push(['AST', 'ជំនួយ', 'assistant']);
const own = b => gs.api_(Object.assign({ code: 'OWN' }, b)), ast = b => gs.api_(Object.assign({ code: 'AST' }, b));
const iso = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(d);
const today = iso(new Date());
const KEEP = (m => m ? +m[1] : 365)(require('fs').readFileSync(CODE, 'utf8').match(/TRASH_DAYS = (\d+)/));
const add = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const sent = () => tg.filter(x => x.method === 'sendMessage').map(x => x.payload);
const clear = () => tg.length = 0;
let ok = 0; const SRC = require('fs').readFileSync(CODE, 'utf8'); const t = (n, f, need) => { if (need && !SRC.includes(need)) { console.log('- skip', n); return; } f(); ok++; console.log('✓', n); };

t('badEnd rejected; end==date cleared', () => {
  assert.equal(own({ action: 'save', item: { title: 'A', date: add(today, 3), end: add(today, 2) } }).error, 'badEnd');
  const r = own({ action: 'save', item: { title: 'A', date: add(today, 3), end: add(today, 3), time: '09:00', place: 'X', remind30: true } });
  assert.ok(r.ok); const it = own({ action: 'list' }).items.find(i => i.id === r.id); assert.equal(it.end, ''); assert.equal(it.att, '');
});
let A = own({ action: 'list' }).items[0];
t('att owner + assistant; assistant save keeps att', () => {
  assert.ok(ast({ action: 'att', id: A.id, att: 'no' }).ok);
  assert.ok(own({ action: 'att', id: A.id, att: 'yes' }).ok);
  const it = ast({ action: 'list' }).items[0]; assert.equal(it.att, 'yes');
  clear(); assert.ok(ast({ action: 'save', item: Object.assign({}, it, { att: 'no', title: 'A2' }) }).ok);
  assert.equal(own({ action: 'list' }).items[0].att, 'yes');
  assert.equal(sent().length, 0, 'title-only change sends nothing');
});
t('change notification on time/place change', () => {
  clear(); const it = own({ action: 'list' }).items[0];
  own({ action: 'save', item: Object.assign({}, it, { time: '10:30', place: 'Y' }) });
  const m = sent(); assert.equal(m.length, 1); assert.match(m[0].text, /✏️ ប្តូរកាលវិភាគ/); assert.match(m[0].text, /០៩:០០ → ១០:៣០/); assert.match(m[0].text, /X → Y/);
  assert.equal(m[0].protect_content, true);
});
t('secret: hidden from assistant, busy list, masked change/delete msgs', () => {
  const r = own({ action: 'save', item: { title: 'SECRET', date: add(today, 3), time: '09:30', place: 'P', secret: true } });
  const L = ast({ action: 'list' }); assert.ok(!L.items.some(i => i.title === 'SECRET'));
  assert.deepEqual(L.busy, [{ date: add(today, 3), end: '', time: '09:30', endTime: '' }]);
  assert.equal(own({ action: 'list' }).busy, undefined);
  clear(); const s = own({ action: 'list' }).items.find(i => i.id === r.id);
  own({ action: 'save', item: Object.assign({}, s, { time: '11:00', place: 'Q' }) });
  assert.ok(!/SECRET|Q/.test(sent()[0].text)); assert.match(sent()[0].text, /⛔ រវល់/);
  clear(); own({ action: 'remove', id: r.id }); assert.match(sent()[0].text, /❌ លុបចោល/); assert.ok(!/SECRET/.test(sent()[0].text));
});
t('remove/restore notify, deletedAt set & cleared', () => {
  clear(); own({ action: 'remove', id: A.id }); assert.match(sent()[0].text, /^❌ លុបចោល\n📆 [^\n]+\n⏰ ម៉ោង [^\n]+\n📝 A2$/);
  const tr = own({ action: 'trash' }).items.find(i => i.id === A.id); assert.equal(tr.deletedAt, today);
  clear(); own({ action: 'restore', id: A.id }); assert.match(sent()[0].text, /^♻️ ស្តារវិញ\n📆 [^\n]+\n⏰ ម៉ោង [^\n]+\n📝 A2\n📍 ទីកន្លែង៖ /); assert.equal(sent()[0].parse_mode, 'HTML'); assert.ok(!/📌/.test(sent()[0].text));
  assert.equal(gs.rows_().find(o => o.id === A.id).deletedAt, '');
});
t('past item change/delete: no notification', () => {
  const r = own({ action: 'save', item: { title: 'OLD', date: add(today, -5), time: '08:00' } });
  clear(); const it = own({ action: 'list' }).items.find(i => i.id === r.id);
  own({ action: 'save', item: Object.assign({}, it, { time: '09:00' }) }); own({ action: 'remove', id: r.id });
  assert.equal(sent().length, 0);
});
t('upload + files + trash removed file only in our folder', () => {
  const up = ast({ action: 'upload', name: 'inv.pdf', mime: 'application/pdf', data: Buffer.from('%PDF-1').toString('base64') });
  assert.ok(up.ok, JSON.stringify(up)); assert.deepEqual(E.drive.files[up.file.id].sharing, ['ANYONE_WITH_LINK', 'VIEW']);
  assert.equal(ast({ action: 'upload', name: 'x.exe', mime: 'application/x-msdownload', data: 'AA==' }).error, 'badfile');
  assert.equal(ast({ action: 'upload', name: 'big.pdf', mime: 'application/pdf', data: Buffer.alloc(5 * 1024 * 1024 + 1).toString('base64') }).error, 'toolarge');
  const r = ast({ action: 'save', item: { title: 'F', date: add(today, 1), files: [up.file, { id: 'bad id!' }] } });
  let it = ast({ action: 'list' }).items.find(i => i.id === r.id);
  assert.equal(it.files.length, 1); assert.equal(it.files[0].url, 'https://drive.google.com/file/d/' + up.file.id + '/view');
  ast({ action: 'save', item: Object.assign({}, it, { files: [] }) });
  assert.equal(E.drive.files[up.file.id].trashed, true);
  // foreign id not in our folder: not trashed
  const foreign = E.drive.folders[Object.keys(E.drive.folders)[0]]; // reuse helper: create a file in another folder
  const other = E.ctx.DriveApp.createFolder('other').createFile({ name: 'o', bytes: [] });
  it = ast({ action: 'list' }).items.find(i => i.id === r.id);
  ast({ action: 'save', item: Object.assign({}, it, { files: [{ id: other.getId(), name: 'o' }] }) });
  it = ast({ action: 'list' }).items.find(i => i.id === r.id);
  ast({ action: 'save', item: Object.assign({}, it, { files: [] }) });
  assert.equal(other.trashed, false);
});
t('telegram ranges: week/nextweek/month', () => {
  const dow = new Date(today + 'T00:00:00Z').getUTCDay();
  const ask = txt => { clear(); gs.tg_({ message: { chat: { id: '-100123' }, text: txt } }); return sent().map(x => x.text).join('\n'); };
  // put an item on next week's monday and sunday
  const mon = add(today, (8 - dow) % 7 || 7), sun = add(mon, 6);
  own({ action: 'save', item: { title: 'NWMON', date: mon } }); own({ action: 'save', item: { title: 'NWSUN', date: sun } });
  own({ action: 'save', item: { title: 'AFTER', date: add(sun, 1) } });
  const nw = ask('សប្តាហ៍ក្រោយ'); assert.match(nw, /NWMON/); assert.match(nw, /NWSUN/); assert.ok(!/AFTER/.test(nw)); assert.match(nw, /សប្តាហ៍ក្រោយ/);
  assert.equal(ask('/nextweek@kalvipheak_bot'), nw);
  const wk = ask('/week'); assert.ok(!/NWMON/.test(wk) || mon === today);
  assert.equal(ask('សប្តាហ៍ក្រោយ ok'), '', 'not exact');
  const [y, m] = today.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  own({ action: 'save', item: { title: 'LASTDAY', date: last } }); own({ action: 'save', item: { title: 'NEXTMONTH', date: add(last, 1) } });
  const mo = ask('ខែនេះ'); assert.match(mo, /LASTDAY/); assert.ok(!/NEXTMONTH/.test(mo));
});
t('reminders: 18:00 summary once, retry on failure, 1h mark only on success', () => {
  const RealDate = Date; const fake = iso => { global.Date; };
  // run with fake clock via ctx.Date override
  const setNow = s => { const t0 = new RealDate(s).getTime(); E.ctx.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [t0])); } static now() { return t0; } }; };
  const D = add(today, 10), T = add(D, 1);
  own({ action: 'save', item: { title: 'TMR1', date: T, time: '08:00', remind30: true } });
  own({ action: 'save', item: { title: 'MULTI', date: D, end: T } });
  // Code.gs captured Date at load; re-run by evaluating with new ctx Date: functions use global Date of context
  setNow(D + 'T17:59:00+07:00'); clear(); gs.checkReminders(); assert.equal(sent().length, 0, 'before 18:00');
  setNow(D + 'T18:00:00+07:00'); E.setTgFail(true); clear(); gs.checkReminders(); assert.equal(sent().length, 1); assert.notEqual(props.SENT_TOMORROW, T);
  E.setTgFail(false); setNow(D + 'T18:05:00+07:00'); clear(); gs.checkReminders();
  const m = sent(); assert.equal(m.length, 1); assert.match(m[0].text, /🗓 កម្មវិធីថ្ងៃស្អែក/); assert.match(m[0].text, /TMR1/); assert.match(m[0].text, /MULTI/); assert.equal(props.SENT_TOMORROW, T);
  setNow(D + 'T20:00:00+07:00'); clear(); gs.checkReminders(); assert.equal(sent().length, 0, 'once');
  // empty tomorrow
  const E2 = add(today, 40); setNow(E2 + 'T18:01:00+07:00'); clear(); gs.checkReminders(); assert.equal(sent()[0].text, '🗓 ថ្ងៃស្អែកគ្មានកម្មវិធី');
  // 1 hour reminder: not yet at 06:59, failure at 07:01 then success
  setNow(T + 'T06:59:00+07:00'); clear(); gs.checkReminders(); assert.ok(!sent().some(x => /មុន ១ ម៉ោង/.test(x.text)), 'too early');
  setNow(T + 'T07:01:00+07:00'); E.setTgFail(true); clear(); gs.checkReminders();
  assert.ok(sent().some(x => /⏰ ជូនដំណឹងមុន ១ ម៉ោង/.test(x.text))); assert.notEqual(gs.rows_().find(o => o.title === 'TMR1').sent30, 'Y');
  E.setTgFail(false); setNow(T + 'T07:06:00+07:00'); clear(); gs.checkReminders(); assert.equal(gs.rows_().find(o => o.title === 'TMR1').sent30, 'Y ' + T);
  setNow(T + 'T07:41:00+07:00'); clear(); gs.checkReminders(); assert.ok(!sent().some(x => /មុន ១ ម៉ោង/.test(x.text)));
  E.ctx.Date = RealDate;
});
t('purge after 30 days; backup keeps 4', () => {
  const r = own({ action: 'save', item: { title: 'GONE', date: add(today, 1) } }); own({ action: 'remove', id: r.id });
  const row = gs.rows_().find(o => o.id === r.id); sheets.Events._d[row._row - 1][gs.COLS.indexOf('deletedAt')] = add(today, -KEEP - 1);
  { const w = Date.now(); while (Date.now() < w + 3); } const r2 = own({ action: "save", item: { title: "KEEP", date: add(today, 1) } }); own({ action: 'remove', id: r2.id });
  { const w2 = gs.rows_().find(o => o.id === r2.id); sheets.Events._d[w2._row - 1][gs.COLS.indexOf('deletedAt')] = add(today, -KEEP); }
  const n = gs.rows_().length; gs.purgeTrash_(); assert.equal(gs.rows_().length, n - 1); assert.ok(gs.rows_().some(o => o.id === r2.id));
  for (let i = 0; i < 6; i++) { gs.backupSheet(); const f = Object.values(E.drive.files).filter(x => /^backup/.test(x.name) && !x.trashed); f.forEach((x, j) => x.name = 'backup 2026-01-0' + (j + 1)); }
  assert.equal(Object.values(E.drive.files).filter(x => /^backup/.test(x.name) && !x.trashed).length, 4);
});
t('setupBot keyboard & commands; installTrigger', () => {
  clear(); gs.setupBot(); const c = tg.find(x => x.method === 'setMyCommands').payload.commands.map(x => x.command);
  assert.deepEqual(c, ['today', 'tomorrow', 'week', 'nextweek', 'month', 'all']);
  assert.equal(JSON.stringify(sent()[0].reply_markup.keyboard.map(r => r.map(b => b.text))), JSON.stringify([['ថ្ងៃនេះ', 'ថ្ងៃស្អែក'], ['សប្តាហ៍នេះ', 'សប្តាហ៍ក្រោយ'], ['ខែនេះ', 'ទាំងអស់']]));
  gs.installTrigger(); assert.deepEqual(E.ctx._triggers, ['checkReminders', 'pollTelegram', 'backupSheet']);
});
t('multi-day: telegram groups under each day, short line later, daily 1h reminders', () => {
  const RealDate = Date;
  const setNow = x => { const t0 = new RealDate(x).getTime(); E.ctx.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [t0])); } static now() { return t0; } }; };
  const D = add(today, 60), D2 = add(D, 1), D3 = add(D, 2);
  const r = own({ action: 'save', item: { title: 'CONF\nline2', date: D, end: D3, time: '08:00', place: 'HALL', remind30: true } });
  own({ action: 'save', item: { title: 'SEC3', date: D, end: D2, time: '13:00', secret: true } });
  // tomorrow summary on evening of D (for D2): CONF under D2 header, full body, day 2 of 3
  setNow(D + 'T18:01:00+07:00'); clear(); gs.checkReminders();
  let m = sent().map(x => x.text).join('\n');
  // ទម្រង់ថ្មី (ទម្រង់ចាស់ដែលម្ចាស់កែ, HTML)
  assert.ok(sent().every(x => x.parse_mode === 'HTML'));
  assert.match(m, new RegExp('📆 ' + gs.fd_(D2) + ' \\(')); assert.ok(!m.includes('📆 ' + gs.fd_(D) + ' ('), 'no start-day header');
  assert.match(m, /⏰ ម៉ោង ០៨:០០ \(កម្មវិធីទី ១ នៃ ២\)\n📝 CONF \(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ\)\nline2\n📍 ទីកន្លែង៖ HALL/);
  assert.match(m, /⏰ ម៉ោង ១៣:០០ \(កម្មវិធីទី ២ នៃ ២\)\n⛔ រវល់/); assert.ok(!/SEC3/.test(m));
  // /week style range covering D..D3: full on D, short later
  const bl = gs.blocks_(D, D3, 'H').join('\n');
  assert.equal((bl.match(/📍 ទីកន្លែង៖ HALL/g) || []).length, 1); assert.equal((bl.match(/line2/g) || []).length, 1);
  assert.match(bl, /\n🔁 បន្ត៖ CONF \(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ\)/); assert.match(bl, /\n🔁 បន្ត៖ CONF \(ថ្ងៃទី៣ នៃ ៣ ថ្ងៃ\)/);
  assert.match(bl, /🔁 ⛔ រវល់ \(ថ្ងៃទី២ នៃ ២ ថ្ងៃ\)/);
  // range starting mid-event: full body on first day in range
  const bl2 = gs.blocks_(D2, D3, 'H').join('\n'); assert.match(bl2, /📝 CONF \(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ\)\nline2/); assert.match(bl2, /📍 ទីកន្លែង៖ HALL/);
  // ទម្រង់ចាស់ (TG_FORMAT = old)៖ អត្ថបទធម្មតា ដូចមុន
  props.TG_FORMAT = 'old';
  setNow(add(D, -1) + 'T18:01:00+07:00'); props.SENT_TOMORROW = ''; clear(); gs.checkReminders(); assert.ok(sent().every(x => !x.parse_mode));
  const ob = gs.blocks_(D, D3, 'H').join('\n');
  assert.equal((ob.match(/📝 CONF/g) || []).length, 1); assert.match(ob, /🔁 បន្ត៖ CONF \(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ\)/); assert.match(ob, /🔁 បន្ត៖ CONF \(ថ្ងៃទី៣ នៃ ៣ ថ្ងៃ\)/);
  assert.ok(!/line2.*ថ្ងៃទី២/.test(ob)); assert.match(ob, /🔁 ⛔ រវល់ \(ថ្ងៃទី២ នៃ ២ ថ្ងៃ\)/);
  const ob2 = gs.blocks_(D2, D3, 'H').join('\n'); assert.match(ob2, /📝 CONF \(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ\)\nline2/); assert.match(ob2, /📍 ទីកន្លែងប្រារព្ធពិធី៖ HALL/);
  delete props.TG_FORMAT;
  // 1h reminder each day
  const cnt = () => sent().filter(x => /⏰ ជូនដំណឹងមុន ១ ម៉ោង/.test(x.text) && /CONF/.test(x.text));
  setNow(D + 'T07:05:00+07:00'); clear(); gs.checkReminders(); assert.equal(cnt().length, 1); assert.match(cnt()[0].text, /📝 CONF \(ថ្ងៃទី១ នៃ ៣ ថ្ងៃ\)/);
  setNow(D + 'T07:30:00+07:00'); clear(); gs.checkReminders(); assert.equal(cnt().length, 0, 'once per day');
  setNow(D2 + 'T07:05:00+07:00'); clear(); gs.checkReminders(); assert.equal(cnt().length, 1); assert.match(cnt()[0].text, /ថ្ងៃទី២ នៃ ៣/);
  assert.equal(gs.rows_().find(o => o.id === r.id).sent30, 'Y ' + D2);
  setNow(D3 + 'T07:10:00+07:00'); clear(); gs.checkReminders(); assert.equal(cnt().length, 1);
  setNow(add(D3, 1) + 'T07:10:00+07:00'); clear(); gs.checkReminders(); assert.equal(cnt().length, 0, 'after end');
  // legacy 'Y' = sent on start day only
  const L = gs.rows_().find(o => o.id === r.id); sheets.Events._d[L._row - 1][gs.COLS.indexOf('sent30')] = 'Y';
  setNow(D2 + 'T07:20:00+07:00'); clear(); gs.checkReminders(); assert.equal(cnt().length, 1, 'legacy Y still reminds day 2');
  E.ctx.Date = RealDate;
});
t('delegate (rep): owner + assistant, name required, telegram status + note, not busy', () => {
  const D = add(today, 70);
  const r = own({ action: 'save', item: { title: 'DEL', date: D, time: '09:00' } });
  assert.equal(own({ action: 'att', id: r.id, att: 'rep', rep: '  ' }).error, 'noRep');
  assert.ok(ast({ action: 'att', id: r.id, att: 'rep', rep: 'X' }).ok);
  clear(); assert.ok(own({ action: 'att', id: r.id, att: 'rep', rep: 'ឯកឧត្តម ក' }).ok);
  assert.equal(sent().length, 1); assert.match(sent()[0].text, /^👤 ចាត់តំណាង\n📆 [^\n]+\n⏰ ម៉ោង [^\n]+\n📝 DEL\n/); assert.match(sent()[0].text, /👤 តំណាង៖ ឯកឧត្តម ក/);
  clear(); own({ action: 'att', id: r.id, att: 'rep', rep: 'ឯកឧត្តម ក' }); assert.equal(sent().length, 0, 'same rep: no msg');
  let it = ast({ action: 'list' }).items.find(i => i.id === r.id); assert.equal(it.att, 'rep'); assert.equal(it.rep, 'ឯកឧត្តម ក');
  // assistant edit keeps rep
  ast({ action: 'save', item: Object.assign({}, it, { att: '', rep: '', title: 'DEL2' }) });
  it = own({ action: 'list' }).items.find(i => i.id === r.id); assert.equal(it.att, 'rep'); assert.equal(it.rep, 'ឯកឧត្តម ក');
  assert.ok(!/ស្ថានភាព|ចាត់តំណាង/.test(gs.blocks_(D, D, 'H').join('\n')), 'no status line in summaries');
  // owner save with att rep but empty name → error; switching away clears rep
  assert.equal(own({ action: 'save', item: Object.assign({}, it, { rep: '' }) }).error, 'noRep');
  own({ action: 'att', id: r.id, att: 'yes' }); assert.equal(gs.rows_().find(o => o.id === r.id).rep, '');
  // secret delegated: no telegram note, not in assistant busy
  const s2 = own({ action: 'save', item: { title: 'SDEL', date: D, time: '15:00', secret: true } });
  clear(); own({ action: 'att', id: s2.id, att: 'rep', rep: 'Y' }); assert.equal(sent().length, 0);
  assert.ok(!ast({ action: 'list' }).busy.some(b => b.date === D && b.time === '15:00'));
});
t('endTime: validation, display, change message', () => {
  const D = add(today, 80);
  assert.equal(own({ action: 'save', item: { title: 'ET', date: D, time: '10:00', endTime: '09:00' } }).error, 'badEndTime');
  assert.equal(own({ action: 'save', item: { title: 'ET', date: D, time: '10:00', endTime: '10:00' } }).error, 'badEndTime');
  const r0 = own({ action: 'save', item: { title: 'NOSTART', date: D, endTime: '11:00' } });
  assert.equal(own({ action: 'list' }).items.find(i => i.id === r0.id).endTime, '', 'no start → cleared');
  { const w = Date.now(); while (Date.now() < w + 3); }
  const r = own({ action: 'save', item: { title: 'ET', date: D, time: '08:00', endTime: '11:00' } });
  let it = own({ action: 'list' }).items.find(i => i.id === r.id); assert.equal(it.endTime, '11:00');
  assert.match(gs.blocks_(D, D, 'H').join('\n'), /⏰ ម៉ោង ០៨:០០ – ១១:០០ \(កម្មវិធីទី \S+ នៃ \S+\)\n📝 ET/);
  clear(); own({ action: 'save', item: Object.assign({}, it, { endTime: '12:00' }) });
  assert.match(sent()[0].text, /⏰ ០៨:០០ – ១១:០០ → ០៨:០០ – ១២:០០/);
  const sx = own({ action: 'save', item: { title: 'SX', date: D, time: '13:00', endTime: '15:00', secret: true } });
  assert.ok(ast({ action: 'list' }).busy.some(b => b.date === D && b.endTime === '15:00'));
});
t('postpone: both roles, telegram note, excluded from lists/reminders/busy, new date resumes', () => {
  const D = add(today, 1);
  { const w = Date.now(); while (Date.now() < w + 3); }
  const r = own({ action: 'save', item: { title: 'PP', date: D, time: '10:00', remind30: true } });
  { const w = Date.now(); while (Date.now() < w + 3); }
  const sx = own({ action: 'save', item: { title: 'PSX', date: D, time: '16:00', secret: true } });
  clear(); assert.ok(ast({ action: 'post', id: r.id, on: true }).ok);
  assert.match(sent()[0].text, /^⏸ លើកពេល/); assert.match(sent()[0].text, /PP/);
  assert.equal(own({ action: 'list' }).items.find(i => i.id === r.id).post, true);
  clear(); assert.ok(ast({ action: 'post', id: r.id, on: true }).ok); assert.equal(sent().length, 0, 'no repeat');
  assert.equal(ast({ action: 'post', id: sx.id, on: true }).error, 'forbidden');
  assert.ok(own({ action: 'post', id: sx.id, on: true }).ok);
  assert.ok(!ast({ action: 'list' }).busy.some(b => b.date === D && b.time === '16:00'), 'postponed secret not busy');
  const txt = gs.blocks_(D, D, 'H').join('\n'); assert.ok(!/PP/.test(txt), 'not in telegram lists');
  // title-only edit keeps post; date change clears it and sends ✏️
  const it = own({ action: 'list' }).items.find(i => i.id === r.id);
  assert.ok(own({ action: 'save', item: Object.assign({}, it, { title: 'PP2' }) }).ok);
  assert.equal(own({ action: 'list' }).items.find(i => i.id === r.id).post, true);
  clear(); assert.ok(own({ action: 'save', item: Object.assign({}, it, { title: 'PP2', date: add(today, 4) }) }).ok);
  assert.equal(own({ action: 'list' }).items.find(i => i.id === r.id).post, false);
  assert.match(sent()[0].text, /✏️ ប្តូរកាលវិភាគ/);
  { const z = gs.rows_().find(o => o.id === sx.id); sheets.Events._d[z._row - 1][gs.COLS.indexOf('date')] = add(today, -2);
    clear(); assert.equal(own({ action: 'post', id: sx.id, on: false }).error, 'pastPost'); assert.equal(sent().length, 0);
    sheets.Events._d[z._row - 1][gs.COLS.indexOf('date')] = D; }
  clear(); assert.ok(own({ action: 'post', id: sx.id, on: false }).ok); assert.match(sent()[0].text, /^▶️/); assert.match(sent()[0].text, /⛔ រវល់/);
});
t('scan: upload + OCR fields; OCR failure keeps file; bad file rejected; no item saved', () => {
  const n0 = gs.rows_().length;
  E.ctx._ocrText = 'កម្មវត្ថុ៖ អញ្ជើញចូលរួមកិច្ចប្រជុំគំរូ\nយោង៖ x\nប្រព្រឹត្តទៅនៅថ្ងៃពុធ ទី៩ ខែធ្នូ ឆ្នាំ២០២៦ វេលាម៉ោង ៨:០០ ព្រឹក នៅសាលប្រជុំគំរូ។';
  const r = ast({ action: 'scan', name: 'l.jpg', mime: 'image/jpeg', data: Buffer.from('jpg').toString('base64') });
  assert.ok(r.ok && r.file.id && r.file.url); assert.equal(r.fields.date, '2026-12-09'); assert.equal(r.fields.time, '08:00');
  assert.equal(r.fields.k, 'meet'); assert.equal(r.fields.title, 'អញ្ជើញចូលរួមកិច្ចប្រជុំគំរូ'); assert.equal(r.fields.place, 'សាលប្រជុំគំរូ');
  assert.ok(E.ctx._ocrTrashed, 'temp OCR doc trashed'); assert.ok(E.ctx._ocr.some(u => /ocrLanguage=km/.test(u)));
  E.ctx._ocrFail = true;
  const f = own({ action: 'scan', name: 'l.pdf', mime: 'application/pdf', data: Buffer.from('%PDF').toString('base64') });
  assert.ok(f.ok && f.file.id); assert.equal(f.fields, null); E.ctx._ocrFail = false;
  assert.equal(own({ action: 'scan', name: 'x.exe', mime: 'application/x-msdownload', data: 'AA==' }).error, 'badfile');
  assert.equal(gs.api_({ code: 'NOPE', action: 'scan', name: 'l.jpg', mime: 'image/jpeg', data: 'AA==' }).ok, false);
  assert.equal(gs.rows_().length, n0);
});
t('drop: trashes unused scanned file only; file used by an item is kept', () => {
  const a = ast({ action: 'scan', name: 'a.jpg', mime: 'image/jpeg', data: Buffer.from('a').toString('base64') }).file;
  const b = ast({ action: 'scan', name: 'b.jpg', mime: 'image/jpeg', data: Buffer.from('b').toString('base64') }).file;
  assert.ok(ast({ action: 'save', item: { title: 'S', date: add(today, 5), files: [b] } }).ok);
  assert.ok(ast({ action: 'drop', ids: [a.id, b.id] }).ok);
  assert.equal(E.drive.files[a.id].trashed, true); assert.equal(E.drive.files[b.id].trashed, false);
});
t('audit log: add/edit diff/att/post/remove/restore; owner only; no-op edit not logged', () => {
  const r = ast({ action: 'save', item: { title: 'LOGME', date: add(today, 6), time: '08:00', place: 'A' } });
  const it = own({ action: 'list' }).items.find(i => i.id === r.id);
  own({ action: 'save', item: Object.assign({}, it) });                       // គ្មានការប្តូរ
  own({ action: 'save', item: Object.assign({}, it, { time: '09:00', place: 'B', agenda: 'x' }) });
  own({ action: 'att', id: r.id, att: 'rep', rep: 'លោក ក' });
  ast({ action: 'post', id: r.id, on: true }); ast({ action: 'post', id: r.id, on: false });
  ast({ action: 'remove', id: r.id }); own({ action: 'restore', id: r.id });
  assert.equal(ast({ action: 'log' }).error, 'forbidden');
  const L = own({ action: 'log' }).items.filter(x => x.id === r.id && x.title === 'LOGME');
  assert.deepEqual(L.map(x => x.act), ['ស្តារវិញ', 'លុប', 'ប្រព្រឹត្តទៅវិញ', 'លើកពេល', 'ស្ថានភាព', 'កែ', 'បន្ថែម']);
  assert.equal(L[6].user, 'ជំនួយ'); assert.equal(L[5].user, 'ម្ចាស់'); assert.equal(L[6].title, 'LOGME');
  assert.match(L[5].detail, /ម៉ោង៖ ០៨:០០ → ០៩:០០/); assert.match(L[5].detail, /ទីកន្លែង៖ A → B/); assert.match(L[5].detail, /ប្តូររបៀបវារៈ/);
  assert.match(L[4].detail, /⏳ រង់ចាំការសម្រេច → 👤 ចាត់តំណាង៖ លោក ក/);
  assert.match(L[0].at, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
}, 'function log_');
t('bot health: triggers, stale runs, send failures, owner DM, reset on success', () => {
  const trig = n => E.ctx.ScriptApp.getProjectTriggers = () => n.map(f => ({ getHandlerFunction: () => f }));
  const cache = () => E.ctx.CacheService.getScriptCache().remove('TRIGGERS');
  trig(['pollTelegram', 'checkReminders', 'backupSheet']); cache();
  delete props.LAST_CHECK; delete props.LAST_POLL; props.TG_FAILS = '0';
  assert.equal(own({ action: 'list' }).health, undefined);
  assert.equal(ast({ action: 'list' }).health, undefined);
  trig(['pollTelegram']); cache();
  assert.match(own({ action: 'list' }).health.join(), /checkReminders/);
  assert.match(ast({ action: 'list' }).health.join(), /checkReminders/, 'assistant sees health too');
  trig(['pollTelegram', 'checkReminders']); cache();
  gs.checkReminders(); assert.ok(Number(props.LAST_CHECK) > 0);
  props.LAST_CHECK = String(Date.now() - 40 * 6e4); props.LAST_POLL = String(Date.now() - 20 * 6e4);
  const h = own({ action: 'list' }).health.join('\n'); assert.match(h, /checkReminders\) មិនបានរត់/); assert.match(h, /មិនបានអានសារ/);
  props.LAST_CHECK = props.LAST_POLL = String(Date.now());
  props.OWNER_CHAT_ID = '555'; E.setTgFail(true); clear();
  gs.send_('a'); gs.send_('b'); gs.send_('c'); gs.send_('d');
  assert.equal(props.TG_FAILS, '4');
  const dm = tg.filter(x => x.payload.chat_id === '555'); assert.equal(dm.length, 1, 'owner DM once at 3rd failure'); assert.match(dm[0].payload.text, /៣ ដង/);
  assert.match(own({ action: 'list' }).health.join(), /មិនបាន ៤ ដងជាប់គ្នា/);
  E.setTgFail(false); gs.send_('ok'); assert.equal(props.TG_FAILS, '0');
  assert.equal(own({ action: 'list' }).health, undefined);
  delete props.OWNER_CHAT_ID;
}, 'function health_');
t('holidays: owner save/validate, list for all, parse paste + OCR scan, telegram header & 18:00 note', () => {
  const H = add(today, 20), H2 = add(H, 2);
  assert.ok(ast({ action: 'holSave', items: [] }).ok, 'assistant may edit holidays');
  assert.equal(own({ action: 'holSave', items: [{ date: H, name: '' }] }).error, 'badHol');
  assert.equal(own({ action: 'holSave', items: [{ date: H, end: add(H, -1), name: 'X' }] }).error, 'badHol');
  const r = own({ action: 'holSave', items: [{ date: H, end: H2, name: 'ពិធីបុណ្យគំរូ' }, { date: add(today, 300), end: add(today, 300), name: 'ទិវាគំរូ' }, { date: H, end: H2, name: 'ពិធីបុណ្យគំរូ' }] });
  assert.ok(r.ok); assert.equal(r.holidays.length, 2, 'dedupe'); assert.equal(r.holidays[1].end, '', 'end==date cleared');
  assert.deepEqual(ast({ action: 'list' }).holidays, r.holidays);
  assert.ok(own({ action: 'log' }).items.some(x => x.act === 'ថ្ងៃឈប់សម្រាក'));
  // ស្រង់ពីអត្ថបទ (ប្រកាសប្រឌិត)
  const P = own({ action: 'holParse', text: 'ប្រកាសលេខ ១២៣ ស្តីពីថ្ងៃឈប់សម្រាក ឆ្នាំ២០២៧\n១. ថ្ងៃសុក្រ ទី១ ខែមករា ៖ ទិវាចូលឆ្នាំសកល\n២. ថ្ងៃទី១៤ ១៥ និង ១៦ ខែមេសា ពិធីបុណ្យចូលឆ្នាំខ្មែរ\nព្រះរាជពិធីច្រត់ព្រះនង្គ័ល\nថ្ងៃទី២៥ ខែឧសភា\n14/10/2027-16/10/2027 ពិធីបុណ្យភ្ជុំបិណ្ឌ\nពីថ្ងៃទី២ ដល់ថ្ងៃទី៤ ខែវិច្ឆិកា ពិធីបុណ្យអុំទូក\nរាជធានីភ្នំពេញ ថ្ងៃទី១០ ខែធ្នូ ឆ្នាំ២០២៦' }).items;
  assert.deepEqual(P, [
    { date: '2027-01-01', end: '', name: 'ទិវាចូលឆ្នាំសកល' },
    { date: '2027-04-14', end: '2027-04-16', name: 'ពិធីបុណ្យចូលឆ្នាំខ្មែរ' },
    { date: '2027-05-25', end: '', name: 'ព្រះរាជពិធីច្រត់ព្រះនង្គ័ល' },
    { date: '2027-10-14', end: '2027-10-16', name: 'ពិធីបុណ្យភ្ជុំបិណ្ឌ' },
    { date: '2027-11-02', end: '2027-11-04', name: 'ពិធីបុណ្យអុំទូក' }]);
  // ទម្រង់អនុក្រឹត្យ (ប្រឌិត)៖ គ្មាន «ខែ», «១៤-១៥-១៦», «សម្រាក ៣ថ្ងៃ», បន្ទាត់ «បានឃើញ…» មានថ្ងៃ/ឆ្នាំផ្សេង
  const D = own({ action: 'holParse', text: [
    'រាជរដ្ឋាភិបាល លេខ: ៩៩៩ អនក្រ.បក',
    '- បានឃើញព្រះរាជក្រឹត្យគំរូ ថ្ងៃទី២២ ខែសីហា ឆ្នាំ២០២៣ ស្តីពីការតែងតាំង',
    'អនុក្រឹត្យ ស្តីពី ប្រតិទិនឈប់សម្រាកការងារ ប្រចាំឆ្នាំ២០២៧',
    'មាត្រា១ .- ត្រូវបានអនុញ្ញាតឱ្យឈប់សម្រាកការងារឆ្នាំ២០២៧ តាមប្រតិទិន ដូចខាងក្រោម៖',
    '- ថ្ងៃទី១ មករា ទិវាគំរូទីមួយ សម្រាក ១ថ្ងៃ',
    '- ថ្ងៃទី១៤-១៥-១៦ មេសា ពិធីបុណ្យគំរូ ប្រពៃណីជាតិ សម្រាក ៣ថ្ងៃ',
    '- ថ្ងៃទី៥ ឧសភា ព្រះរាជពិធីគំរូ',
    'នៃព្រះរាជាណាចក្រកម្ពុជា សម្រាក ១ថ្ងៃ',
    '- ថ្ងៃទី២៩ ធ្នូ ទិវាគំរូចុងឆ្នាំ សម្រាក ១ថ្ងៃ។',
    'ថ្ងៃសុក្រ ១៣កើត ខែភទ្របទ ព.ស.២៥៧០',
    'ធ្វើនៅរាជធានីភ្នំពេញ ថ្ងៃទី ៩ ខែកញ្ញា ឆ្នាំ២០២៦'].join('\n') }).items;
  assert.deepEqual(D, [
    { date: '2027-01-01', end: '', name: 'ទិវាគំរូទីមួយ' },
    { date: '2027-04-14', end: '2027-04-16', name: 'ពិធីបុណ្យគំរូ ប្រពៃណីជាតិ' },
    { date: '2027-05-05', end: '', name: 'ព្រះរាជពិធីគំរូ' },
    { date: '2027-12-29', end: '', name: 'ទិវាគំរូចុងឆ្នាំ' }]);
  assert.equal(own({ action: 'holScan', name: 'p.jpg', mime: 'image/jpeg', data: 'AA==' }).error, 'forbidden');   // ស្កេនប្រកាសក្នុង app ដកចេញ
  // Telegram៖ ក្បាលថ្ងៃ និងសារគ្មានកម្មវិធី
  own({ action: 'save', item: { title: 'HOLEV', date: add(H, 1), time: '09:00' } });
  const bl = gs.blocks_(H, H2, 'h').join('\n'); assert.match(bl, /📆 [^\n]+\n🎉 ពិធីបុណ្យគំរូ \(ថ្ងៃទី២ នៃ ៣ ថ្ងៃ\)/);
  assert.match(gs.blocks_(H, H, 'h', '🗓 ថ្ងៃស្អែកគ្មានកម្មវិធី')[0], /^🗓 ថ្ងៃស្អែកគ្មានកម្មវិធី · 🎉 ពិធីបុណ្យគំរូ \(ថ្ងៃទី១ នៃ ៣ ថ្ងៃ\)$/);
  assert.match(gs.blocks_(add(today, 299), add(today, 301), 'h')[0], /🎉 .+៖ ទិវាគំរូ/);
  own({ action: 'holSave', items: [] }); assert.deepEqual(own({ action: 'list' }).holidays, []);
}, 'function parseHolidays_');
t('holidays input: sheet dates, telegram forward → draft → save, app draft', () => {
  const S = sheets.Holidays; S._d.length = 1; S._d.push(['14/04/2027', '១៦/០៤/២០២៧', 'ក']); S._d.push([new Date('2027-01-07T00:00:00+07:00'), '', 'ខ']); S._d.push(['bad', '', 'គ']);
  assert.deepEqual(own({ action: 'list' }).holidays.map(h => h.date + '|' + h.end), ['2027-01-07|', '2027-04-14|2027-04-16']);
  props.OWNER_CHAT_ID = '555'; clear();
  gs.tg_({ message: { chat: { id: 777, type: 'private' }, text: 'hi' } });
  assert.match(sent()[0].text, /777/);
  E.ctx._ocrText = '- ថ្ងៃទី៨ មីនា ទិវាគំរូ សម្រាក ១ថ្ងៃ\nប្រចាំឆ្នាំ២០២៧'; clear();
  gs.tg_({ message: { chat: { id: 555, type: 'private' }, document: { file_id: 'F', mime_type: 'application/pdf', file_name: 'p.pdf', file_size: 10 } } });
  assert.equal(E.ctx._tgFiles.length, 1); assert.match(sent()[0].text, /ទិវាគំរូ/); assert.ok(sent()[0].reply_markup.inline_keyboard);
  assert.deepEqual(own({ action: 'list' }).holDraft, [{ date: '2027-03-08', end: '', name: 'ទិវាគំរូ' }]);
  assert.equal(ast({ action: 'list' }).holDraft, undefined);
  gs.tg_({ callback_query: { id: 'q', data: 'hol_save', from: { id: 999 }, message: { chat: { id: 999 }, message_id: 1 } } });
  assert.ok(props.HOL_DRAFT, 'non-owner cannot save');
  gs.tg_({ callback_query: { id: 'q', data: 'hol_save', from: { id: 555 }, message: { chat: { id: 555 }, message_id: 1 } } });
  assert.ok(!props.HOL_DRAFT); assert.ok(own({ action: 'list' }).holidays.some(h => h.date === '2027-03-08'));
  props.HOL_DRAFT = JSON.stringify({ at: Date.now(), items: [{ date: '2027-05-05', end: '', name: 'x' }] });
  assert.ok(own({ action: 'holSave', items: [], clearDraft: true }).ok); assert.ok(!props.HOL_DRAFT);
  // ព្រាងផុតកំណត់ ៧ ថ្ងៃ → បោះបង់; holDraftDrop លែងមាន
  props.HOL_DRAFT = JSON.stringify({ at: Date.now() - 8 * 864e5, items: [{ date: '2027-05-05', end: '', name: 'x' }] });
  assert.equal(own({ action: 'list' }).holDraft, undefined); assert.ok(!props.HOL_DRAFT);
  props.HOL_DRAFT = JSON.stringify({ at: Date.now() - 6 * 864e5, items: [{ date: '2027-05-05', end: '', name: 'x' }] });
  assert.equal(own({ action: 'list' }).holDraft.length, 1); delete props.HOL_DRAFT;
  assert.equal(own({ action: 'holDraftDrop' }).error, 'forbidden');
  delete props.OWNER_CHAT_ID;
}, 'function tgPrivate_');
t('holidays to bot: text, CSV, Excel (fictional)', () => {
  props.OWNER_CHAT_ID = '555'; delete props.HOL_DRAFT; clear();
  const pm = x => gs.tg_({ message: Object.assign({ chat: { id: 555, type: 'private' } }, x) });
  pm({ text: '/start' }); assert.match(sent()[0].text, /Excel/); assert.ok(!props.HOL_DRAFT);
  clear(); pm({ text: 'សួស្តី' }); assert.match(sent()[0].text, /រកមិនឃើញ/); assert.ok(!props.HOL_DRAFT);
  clear(); pm({ text: 'ថ្ងៃឈប់សម្រាកប្រចាំឆ្នាំ២០២៧\n08/03/2027 ទិវាគំរូ\nថ្ងៃទី១៤ ១៥ និង ១៦ ខែមេសា ពិធីបុណ្យគំរូ' });
  assert.ok(sent()[0].reply_markup.inline_keyboard);
  assert.deepEqual(JSON.parse(props.HOL_DRAFT).items, [{ date: '2027-03-08', end: '', name: 'ទិវាគំរូ' }, { date: '2027-04-14', end: '2027-04-16', name: 'ពិធីបុណ្យគំរូ' }]);
  // CSV (ថ្ងៃ dd/mm, លេខខ្មែរ, ក្បាល, ជួរ «សម្រាក ៣ថ្ងៃ») → បញ្ចូលក្នុងព្រាងដដែល
  E.ctx._tgFileText = '\uFEFFថ្ងៃ,ដល់ថ្ងៃ,ឈ្មោះ\n01/05/2027,,ទិវាការងារគំរូ\n"១៣/១០/២០២៧","១៥/១០/២០២៧","ពិធីគំរូ, ថ្ងៃទី ១",សម្រាក ៣ថ្ងៃ\n'; clear();
  pm({ document: { file_id: 'C', mime_type: 'text/csv', file_name: 'h.csv', file_size: 10 } });
  const d = JSON.parse(props.HOL_DRAFT).items;
  assert.equal(d.length, 4); assert.ok(d.some(h => h.date === '2027-10-13' && h.end === '2027-10-15' && h.name === 'ពិធីគំរូ, ថ្ងៃទី ១'));
  assert.match(sent()[0].text, /សរុប ៤/);
  // Excel → Drive copy (Sheets) → CSV; ថ្ងៃ m/d/yyyy (Sheets អង់គ្លេស)
  delete props.HOL_DRAFT; E.ctx._ocr.length = 0; E.ctx._ocrTrashed = false;
  E.ctx._ocrText = 'date,end,name\n4/14/2027,4/16/2027,ពិធីបុណ្យគំរូ\n1/7/2027,,ទិវាគំរូ\n'; clear();
  pm({ document: { file_id: 'X', mime_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', file_name: 'h.xlsx', file_size: 10 } });
  assert.ok(E.ctx._ocr.some(u => /\/copy\?fields=id/.test(u)) && E.ctx._ocr.some(u => /text\/csv/.test(u)) && E.ctx._ocrTrashed);
  assert.deepEqual(JSON.parse(props.HOL_DRAFT).items, [{ date: '2027-01-07', end: '', name: 'ទិវាគំរូ' }, { date: '2027-04-14', end: '2027-04-16', name: 'ពិធីបុណ្យគំរូ' }]);
  // តារាងចម្លង «ថ្ងៃ ខែ<Tab>ឈ្មោះ» គ្មានឆ្នាំ → ឆ្នាំពីឈ្មោះឆ្នាំសត្វ (មមែ = ២០២៧); ឈ្មោះវែង ≤ ២០០
  delete props.HOL_DRAFT; clear();
  const long = 'ព្រះរាជពិធីគំរូ '.repeat(8).trim();
  pm({ text: '១ មករា\tទិវាគំរូ\n១៤-១៥-១៦ មេសា\tពិធីបុណ្យគំរូ ឆ្នាំមមែ\n- ២៩ ធ្នូ\t' + long + '\nលេខ ១២៣ មិនមែនថ្ងៃ' });
  const tb = JSON.parse(props.HOL_DRAFT).items;
  assert.deepEqual(tb.map(h => h.date + '|' + h.end), ['2027-01-01|', '2027-04-14|2027-04-16', '2027-12-29|']);
  assert.equal(tb[2].name, long);
  delete props.HOL_DRAFT; clear(); pm({ text: '៨ មីនា ២០២៨\tទិវាគំរូ\n១០-១១-១២ តុលា ២០២៨\tពិធីបុណ្យគំរូ' });
  assert.deepEqual(JSON.parse(props.HOL_DRAFT).items.map(h => h.date + '|' + h.end), ['2028-03-08|', '2028-10-10|2028-10-12']);
  // ឯកសារមិនស្គាល់ → ណែនាំ
  clear(); pm({ document: { file_id: 'Z', mime_type: 'application/zip', file_name: 'a.zip', file_size: 10 } }); assert.match(sent()[0].text, /CSV/);
  delete props.HOL_DRAFT; delete props.OWNER_CHAT_ID;
}, 'function tableHols_');
t('assistant permissions: att/trash/restore (not secret), holidays, change own password', () => {
  const D = add(today, 40);
  const p = own({ action: 'save', item: { title: 'PUBX', date: D, time: '09:00' } }), sx = own({ action: 'save', item: { title: 'SECX', date: D, time: '10:00', secret: true } });
  assert.equal(ast({ action: 'att', id: sx.id, att: 'yes' }).error, 'forbidden');
  own({ action: 'remove', id: p.id }); own({ action: 'remove', id: sx.id });
  const tr = ast({ action: 'trash' }).items.map(i => i.title);
  assert.ok(tr.includes('PUBX')); assert.ok(!tr.includes('SECX'), 'deleted secret hidden from assistant');
  assert.ok(own({ action: 'trash' }).items.some(i => i.title === 'SECX'));
  assert.equal(ast({ action: 'restore', id: sx.id }).error, 'forbidden');
  clear(); assert.ok(ast({ action: 'restore', id: p.id }).ok); assert.match(sent()[0].text, /♻️ ស្តារវិញ/);
  assert.ok(ast({ action: 'list' }).items.some(i => i.id === p.id));
  own({ action: 'restore', id: sx.id });
  // ព្រាង Telegram៖ ជំនួយការមិនឃើញ ហើយ clearDraft មិនលុប
  props.HOL_DRAFT = JSON.stringify({ at: Date.now(), items: [{ date: add(today, 9), end: '', name: 'x' }] });
  assert.equal(ast({ action: 'list' }).holDraft, undefined);
  assert.ok(ast({ action: 'holSave', items: [], clearDraft: true }).ok); assert.ok(props.HOL_DRAFT); delete props.HOL_DRAFT;
  assert.ok(ast({ action: 'holParse', text: '៨ មីនា ២០២៨ ទិវាគំរូ' }).items.length === 1);
  // រក្សាទុកពីបញ្ជីចាស់ (អ្នកផ្សេងបានកែរួច) → staleHol ហើយមិនជំនួស
  const L0 = own({ action: 'list' }).holidays, X = { date: add(today, 40), end: '', name: 'ទិវាគំរូ ក' };
  assert.ok(own({ action: 'holSave', base: L0, items: L0.concat([X]) }).ok);
  const st = ast({ action: 'holSave', base: L0, items: L0.concat([{ date: add(today, 41), end: '', name: 'ទិវាគំរូ ខ' }]) });
  assert.equal(st.error, 'staleHol'); assert.ok(st.holidays.some(h => h.name === 'ទិវាគំរូ ក'));
  assert.ok(own({ action: 'list' }).holidays.some(h => h.name === 'ទិវាគំរូ ក'), 'owner edit kept');
  const L1 = ast({ action: 'list' }).holidays;
  assert.ok(ast({ action: 'holSave', base: L1, items: L1.filter(h => h.name !== 'ទិវាគំរូ ក') }).ok, 'fresh base saves');
  // ប្តូរពាក្យសម្ងាត់ខ្លួនឯង
  assert.ok(own({ action: 'userSave', user: { username: 'pwast', name: 'ជំនួយ PW', role: 'assistant', password: 'oldpass1' } }).ok);
  const c1 = gs.api_({ action: 'login', username: 'pwast', password: 'oldpass1' }).code; assert.ok(c1);
  const me = b => gs.api_(Object.assign({ code: c1 }, b));
  assert.equal(me({ action: 'passwd', old: 'wrong', password: 'newpass1' }).error, 'badold');
  assert.equal(me({ action: 'passwd', old: 'oldpass1', password: '123' }).error, 'shortpw');
  const r = me({ action: 'passwd', old: 'oldpass1', password: 'newpass1' }); assert.ok(r.ok && r.code && r.code !== c1);
  assert.equal(me({ action: 'list' }).error, 'unauthorized', 'old code logged out');
  assert.equal(gs.api_({ action: 'login', username: 'pwast', password: 'oldpass1' }).error, 'badlogin');
  assert.equal(gs.api_({ action: 'login', username: 'pwast', password: 'newpass1' }).code, r.code);
  assert.equal(ast({ action: 'passwd', old: 'AST', password: 'newpass1' }).error, 'nousername');
  const c2 = r.code; for (let i = 0; i < 5; i++) gs.api_({ code: c2, action: 'passwd', old: 'bad', password: 'xxxxxx' });
  assert.equal(gs.api_({ code: c2, action: 'passwd', old: 'newpass1', password: 'another1' }).error, 'locked');
  assert.equal(ast({ action: 'users' }).error, 'forbidden'); assert.equal(ast({ action: 'log' }).error, 'forbidden');
}, 'function passwd_');
t('telegram សារសរុប៖ ទម្រង់ថ្មី, escape HTML, តំណផែនទី', () => {
  const D = add(today, 123);
  own({ action: 'save', item: { k: 'meet', title: 'A <b> & "C"', date: D, time: '10:00', place: 'P<1>', map: 'https://maps.app.goo.gl/x?a=1&b=2', org: 'ORG', dress: 'DR', people: 'PP', team: '012 345', note: 'N&B' } });
  own({ action: 'save', item: { title: 'EV', k: 'event', date: D, map: 'not a url' } });
  const b = gs.blocks_(D, D, 'H<x>').join('\n\n');
  assert.match(b, /^H&lt;x&gt;\n━━━━━━━━━━━━━━\n📆 [^\n]+ \(២ កម្មវិធី\)\n━━━━━━━━━━━━━━\n⏰ /, 'no blank lines after title/day header');
  assert.match(b, /⏰ ម៉ោង ១០:០០ \(កម្មវិធីទី ១ នៃ ២\)\n📝 A &lt;b&gt; &amp; &quot;C&quot;\n📍 ទីកន្លែង៖ P&lt;1&gt;\n🗺 <a href="https:\/\/maps\.app\.goo\.gl\/x\?a=1&amp;b=2">ផែនទី<\/a>\n🎙 ក្រោមអធិបតីភាព៖ ORG\n👔 សម្លៀកបំពាក់៖ DR\n☎️ ទំនាក់ទំនង៖ ០១២ ៣៤៥\n💬 N&amp;B$/m);
  assert.match(b, /\n\n┄┄┄┄┄┄┄┄┄┄┄┄┄┄\n⏰ គ្មានម៉ោង \(កម្មវិធីទី ២ នៃ ២\)\n📝 EV\n🗺 not a url/);
  assert.ok(!/📅|👥|PP|📌|📢|ទីកន្លែងប្រារព្ធពិធី/.test(b), 'removed lines');
  assert.ok(!/<(?!\/?a[ >])/.test(b.replace(/<a href="[^"]*">/g, '<a >')), 'only <a> tags');
});
t('telegram សារមួយកម្មវិធី៖ ទម្រង់ថ្មី និង TG_FORMAT=old', () => {
  const D = add(today, 140);
  const r = own({ action: 'save', item: { k: 'meet', title: 'ONE', date: D, time: '09:00', place: 'PL', map: 'https://m.x/1', people: 'PPL' } });
  clear(); own({ action: 'remove', id: r.id }); assert.match(sent()[0].text, /^❌ លុបចោល\n📆 [^\n]+\n⏰ ម៉ោង ០៩:០០\n📝 ONE$/);
  clear(); own({ action: 'restore', id: r.id });
  assert.match(sent()[0].text, /^♻️ ស្តារវិញ\n📆 [^\n]+\n⏰ ម៉ោង ០៩:០០\n📝 ONE\n📍 ទីកន្លែង៖ PL\n🗺 <a href="https:\/\/m\.x\/1">ផែនទី<\/a>$/);
  props.TG_FORMAT = 'old';
  clear(); own({ action: 'remove', id: r.id }); assert.match(sent()[0].text, /^❌ លុបចោល\n📝 ONE\n📅 /);
  clear(); own({ action: 'restore', id: r.id }); assert.ok(!sent()[0].parse_mode);
  assert.match(sent()[0].text, /^♻️ ស្តារវិញ\n\n📢 សេចក្តីជូនដំណឹងកិច្ចប្រជុំ\n📝 ONE\n📅 [^\n]+\n⏰ ម៉ោង ០៩:០០\n📍 ទីកន្លែងប្រារព្ធពិធី៖ PL\n🗺 https:\/\/m\.x\/1\n👥 អ្នកចូលរួម៖ PPL\n📌 ស្ថានភាព៖ /);
  delete props.TG_FORMAT;
});
t('first login admin/admin must change password', () => {
  assert.deepEqual(ADM.slice(1, 4).concat(ADM[6]), ['ម្ចាស់', 'owner', 'admin', 'Y']);
  U.push(ADM);
  const r = gs.api_({ action: 'login', username: 'admin', password: 'admin' }); assert.ok(r.ok && r.code && r.reset);
  const adm = b => gs.api_(Object.assign({ code: r.code }, b));
  ['list', 'save', 'users', 'trash', 'log', 'holSave'].forEach(a => assert.equal(adm({ action: a }).error, 'mustchange', a));
  assert.equal(adm({ action: 'passwd', old: 'admin', password: 'admin' }).error, 'shortpw');
  assert.equal(adm({ action: 'passwd', old: 'admin12', password: 'admin12' }).error, 'badold');
  const c = adm({ action: 'passwd', old: 'admin', password: 'newadmin1' }); assert.ok(c.ok && c.code !== r.code);
  const l = gs.api_({ code: c.code, action: 'list' }); assert.ok(l.ok && l.role === 'owner');
  assert.equal(gs.api_({ action: 'login', username: 'admin', password: 'admin' }).error, 'badlogin');
  const r2 = gs.api_({ action: 'login', username: 'admin', password: 'newadmin1' }); assert.ok(r2.ok && !r2.reset);
  assert.ok(!own({ action: 'users' }).users.some(x => x.username === 'admin' && x.reset));
}, 'mustchange');
console.log('ALL', ok, 'passed');
