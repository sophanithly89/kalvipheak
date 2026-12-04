# កាលវិភាគ (Meeting Schedule)

កម្មវិធីកត់ត្រាកិច្ចប្រជុំ និងកម្មវិធីផ្ទាល់ខ្លួន ជាភាសាខ្មែរ សម្រាប់ទូរសព្ទ។ ដាក់លើ Firebase Hosting ហើយភ្ជាប់ Google Sheets តាម Google Apps Script។ គោលដៅ៖ **ឥតគិតថ្លៃទាំងស្រុង** (Firebase Spark, Apps Script, Telegram Bot)។

## រចនាសម្ព័ន្ធឯកសារ
- `index.html` — ផ្នែកមុខ (PWA ឯកសារតែមួយ HTML/CSS/JS, ភាសាខ្មែរ) ដាក់លើ Firebase Hosting
- `Code.gs` — backend Google Apps Script (Web App) ភ្ជាប់ Google Sheets

## ស្ថានភាពបច្ចុប្បន្ន
- `index.html` ភ្ជាប់ API របស់ `Code.gs` រួចហើយ៖ ដាក់តំណ `/exec` ក្នុងអថេរ `API` (ខាងលើ `<script>`) POST ជា `text/plain`
- ចូលដោយ username + password (action `login` ឆ្លើយ `code` ទុកក្នុង localStorage `schedule.code`), តួនាទីពិតមកពី server, cache បញ្ជីក្នុង `schedule.cache`
- ផ្ទាំង Users: `code | name | role | username | hash | salt` (hash = SHA-256 + salt ៣០០ ជុំ); ប្តូរពាក្យសម្ងាត់ → `code` ថ្មី; ខុស ៥ ដង ចាក់សោ ១០ នាទី (CacheService)
- អ្នកប្រើដែលមិនទាន់មានពាក្យសម្ងាត់ ចូលបានដោយទុក username ទទេ ហើយវាយ `code` ចាស់ជា password
- ម្ចាស់គ្រប់គ្រងអ្នកប្រើក្នុង app (ប៊ូតុង «អ្នកប្រើ»: actions `users`/`userSave`/`userDelete`) មិនលុបខ្លួនឯង ហើយត្រូវមានម្ចាស់យ៉ាងតិចម្នាក់
- ធុងសំរាម (ផ្ទាំងសម្រាប់ម្ចាស់) ស្តារវិញបាន; កាតបង្ហាញ createdBy/updatedBy/deletedBy; ទម្រង់មានប្រអប់ remind1d/remind6/remind30 (លំនាំដើម៖ ធីកទាំងអស់)
- ទិន្នន័យចាស់ក្នុង `schedule.v1` (កំណែមុន)៖ ម្ចាស់ឃើញប៊ូតុង «ផ្ទុកឡើង server»; ច្បាប់ចម្លងទុកក្នុង `schedule.v1.backup`
- ប៊ូតុង «ផ្ញើទៅ Telegram» ក្នុង app បើកប្រអប់សារ (ចម្លង / share) មិនមែនផ្ញើដោយស្វ័យប្រវត្តិ
- `Code.gs` សរសេររួចហើយ៖ API (list/save/remove/restore/trash), Telegram bot, ការជូនដំណឹងតាមម៉ោង

## ការងារត្រូវធ្វើបន្ត
1. ~~ភ្ជាប់ API~~ ✅ (តំណ `/exec` ដាក់ក្នុងអថេរ `API` រួចហើយ)
2. ~~ទំព័រចូលដោយកូដចូល~~ ✅
3. ~~ដកគំរូប៊ូតុងប្តូរតួនាទី~~ ✅
4. ~~ធុងសំរាម, createdBy/updatedBy~~ ✅
5. ~~ប្រអប់ជូនដំណឹង remind1d/remind30~~ ✅
6. ~~PWA~~ ✅ (`manifest.json`, `sw.js`, `icons/`; firebase.json រួចហើយ) — **ពេលកែ index.html ត្រូវដំឡើង `VERSION` ក្នុង `sw.js`**
   ដើម PWA៖ `manifest.json`, service worker, រូបតំណាង
7. ~~ដាក់ឡើង Firebase Hosting~~ ✅ project `kalvipheak-2026` → https://kalvipheak-2026.web.app (ដាក់ឡើងវិញ៖ `firebase deploy --only hosting`; **កុំ deploy ទៅ project `nis-meeting-system-2026`** ព្រោះមាន app ផ្សេង)
8. ~~Deploy ស្វ័យប្រវត្តិ~~ ✅ GitHub Actions (`.github/workflows/firebase-hosting-merge.yml`) deploy ពេល push ចូល `main` (រំលង `*.md`, `Code.gs`); secret `FIREBASE_SERVICE_ACCOUNT_KALVIPHEAK_2026`។ `Code.gs` នៅតែត្រូវដាក់ក្នុង Apps Script ដោយដៃ — **deploy Code.gs មុន merge** បើ index.html ពឹងលើ API ថ្មី

## វាលទិន្នន័យ (លំដាប់បង្ហាញ)
ឈ្មោះ (`title`), ប្រភេទ (`k`: `meet` ប្រជុំ / `event` កម្មវិធី), ថ្ងៃ (`date`), ម៉ោង (`time`), ដល់ថ្ងៃ (`end`, សម្រាប់ច្រើនថ្ងៃ), ក្រោមអធិបតីភាព (`org`), ទីកន្លែង (`place`), តំណផែនទី (`map`), សម្លៀកបំពាក់ (`dress`), អ្នកចូលរួម (`people`), របៀបវារៈ (`agenda`), លេខទំនាក់ទំនងក្រុមការងារ (`team`), តំណ Zoom/Meet (`link`), កំណត់ចំណាំ (`note`), សម្ងាត់ (`secret`), បានចូលរួម (`done`)។
- **គ្មានវាល «លេខទូរសព្ទ» ទេ** (បានលុបតាមការស្នើ)

## ច្បាប់អាជីវកម្ម
- **តួនាទី**៖ `owner` (ម្ចាស់) និង `assistant` (ជំនួយការ ២-៣ នាក់)។ ជំនួយការ បន្ថែម/កែ/លុបបាន តែមិនគ្រប់គ្រងអ្នកប្រើ មិនឃើញ/កែកម្មវិធីសម្ងាត់
- **សម្ងាត់ (`secret`)**៖ មានតែម្ចាស់កំណត់ ហើយឃើញតែម្ចាស់។ ត្រូវតាមដានការបិទបាំងនៅ **server** (Apps Script) មិនមែនត្រឹម UI
- **លុប**៖ លុបទន់ (`deleted=Y`, `deletedBy`) ទៅធុងសំរាម ម្ចាស់ស្តារវិញបាន
- **កិច្ចប្រជុំច្រើនថ្ងៃ**៖ បង្ហាញនៅថ្ងៃចាប់ផ្តើមតែម្តង ជាមួយ «ដល់ ... (N ថ្ងៃ)» ហើយរាប់ជា «នឹងមកដល់» រហូតដល់ថ្ងៃបញ្ចប់

## Telegram
- Bot `@kalvipheak_bot` ផ្ញើទៅ group «កម្មវិធីប្រចាំថ្ងៃ» (CHAT_ID ក្នុង Script Properties)
- **ប្រើ polling មិនមែន webhook**៖ `pollTelegram` រាល់ ១ នាទី (`getUpdates`, offset ក្នុង `TG_OFFSET`)។ Webhook មិនដើរ ព្រោះ Apps Script ឆ្លើយ 302 ហើយ Telegram ផ្ញើជាន់។ `installTrigger` បង្កើត trigger ទាំងពីរ និងលុប webhook
- ពាក្យបញ្ជា៖ `/today` `/tomorrow` `/week` `/month` `/all` (និងពាក្យខ្មែរ ថ្ងៃនេះ ថ្ងៃស្អែក សប្តាហ៍នេះ ខែនេះ ទាំងអស់) — ឆ្លើយតែពេលសារជាពាក្យនោះមួយគត់ (bot ជា admin អានគ្រប់សារ)
- `setupBot()` កំណត់ម៉ឺនុយពាក្យបញ្ជា និងប៊ូតុងខ្មែរក្នុង group
- ទម្រង់៖ បង្ហាញព័ត៌មានពេញទាំងអស់ គ្មានការសង្ខេប តម្រៀបតាមថ្ងៃ រួចម៉ោង (គ្មានម៉ោងដាក់ចុងថ្ងៃ)
- ខណ្ឌថ្ងៃដោយ `━━━━━━━━━━━━━━` ក្បាលថ្ងៃ «📆 ថ្ងៃ (N កម្មវិធី)» ខណ្ឌកម្មវិធីដោយ `┄┄┄┄┄┄┄┄┄┄┄┄┄┄` និងលេខរៀង «១/៣»
- **កម្មវិធីសម្ងាត់** បង្ហាញតែ ថ្ងៃ → ម៉ោង → «⛔ រវល់» (តាមលំដាប់នេះ) គ្មានឈ្មោះ ទីកន្លែង ឬព័ត៌មានផ្សេង
- បំបែកសារកុំឱ្យលើស ៣៨០០ តួអក្សរ
- ជូនដំណឹងមុនម៉ោង៖ trigger រាល់ ៥ នាទី (`checkReminders`), «មុន ១ ថ្ងៃ» ផ្ញើ ២៤ ម៉ោងមុន (ឬ ១៨:០០ ថ្ងៃមុន បើគ្មានម៉ោង), «ម៉ោង ៦ ព្រឹក» ផ្ញើថ្ងៃប្រជុំម៉ោង ០៦:០០ (បើប្រជុំមិនទាន់ចាប់ផ្តើម; `remind6` ទទេ = បើក សម្រាប់កម្មវិធីចាស់, `N` = បិទ), «មុន ៣០ នាទី» ត្រូវការម៉ោង, មិនផ្ញើជាន់ (`sent1d`, `sent6`, `sent30`)
- ម៉ោងជូនដំណឹងគិតជាម៉ោងកម្ពុជា UTC+7 (`kht_`) និង `add_` គិតតាមប្រតិទិន មិនពឹងលើ timezone របស់ Apps Script project

## សុវត្ថិភាព
- **កុំដាក់ `BOT_TOKEN`, `CHAT_ID`, កូដចូល ក្នុងឯកសារ ឬ git** ទុកក្នុង Script Properties របស់ Apps Script ប៉ុណ្ណោះ
- តំណ `/exec` អាចដាក់ក្នុង `index.html` បាន
- កុំចែករំលែក Google Sheet ដល់ជំនួយការ (ពួកគេប្រើតាម app ដើម្បីឱ្យតួនាទីនិងសម្ងាត់មានប្រសិទ្ធភាព)
- ពេលកែ `Code.gs` ត្រូវ Deploy ជា **New version**

## ការរចនា UI
- ភាសាខ្មែរទាំងអស់ ពុម្ពអក្សរ Kantumruy Pro (fallback Noto Sans Khmer)
- ពណ៌៖ ប្រជុំ = ខៀវ, កម្មវិធី = លឿង; ស្រាល/ងងឹតតាមប្រព័ន្ធ
- ទូរសព្ទជាសំខាន់ (max-width 560px) ប៊ូតុងធំ ងាយចុច
- អត្ថបទប៊ូតុងប្រាប់ពីសកម្មភាពច្បាស់ («រក្សាទុក», «បន្ថែមថ្មី») ស្ថានភាពទទេមានការណែនាំ

## ជំនួយការ Claude
- ឆ្លើយ និងសរសេរមតិយោបល់ជាភាសាខ្មែរ
- កែតិចៗ រក្សារចនាសម្ព័ន្ធ HTML ឯកសារតែមួយ លុះត្រាតែស្នើឱ្យបំបែក
- ធ្វើតេស្ត៖ បើក `index.html` ក្នុង browser ពិនិត្យ console គ្មានកំហុស
