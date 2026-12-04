# កាលវិភាគ (Kalvipheak)

App កត់ត្រាកិច្ចប្រជុំ និងកម្មវិធីផ្ទាល់ខ្លួន ជាភាសាខ្មែរ សម្រាប់ទូរសព្ទ។ ទិន្នន័យរក្សាទុកក្នុង Google Sheets ហើយមាន Telegram bot សម្រាប់មើលកាលវិភាគ និងទទួលការជូនដំណឹងមុនម៉ោង។

**ឥតគិតថ្លៃទាំងស្រុង**៖ Firebase Hosting (Spark), Google Apps Script, Telegram Bot API។

🌐 **App៖** https://kalvipheak-2026.web.app

## មុខងារ

- **កត់ត្រាកម្មវិធី** ពីរប្រភេទ៖ ប្រជុំ (ពណ៌ខៀវ) និងកម្មវិធី (ពណ៌លឿង) មានព័ត៌មានពេញលេញ៖ ថ្ងៃ ម៉ោង ទីកន្លែង តំណផែនទី អធិបតី សម្លៀកបំពាក់ អ្នកចូលរួម របៀបវារៈ លេខទំនាក់ទំនង តំណ Zoom/Meet កំណត់ចំណាំ
- **កិច្ចប្រជុំច្រើនថ្ងៃ**៖ បង្ហាញ «ដល់ ... (N ថ្ងៃ)» ហើយរាប់ជា «នឹងមកដល់» រហូតដល់ថ្ងៃបញ្ចប់
- **ចូលដោយកូដចូល**៖ គ្មានពាក្យសម្ងាត់ គ្មានគណនី Google សម្រាប់អ្នកប្រើ
- **តួនាទីពីរ**៖
  - **ម្ចាស់ (`owner`)**៖ ធ្វើបានគ្រប់យ៉ាង កំណត់កម្មវិធីជា «សម្ងាត់» និងស្តារកម្មវិធីពីធុងសំរាមវិញ
  - **ជំនួយការ (`assistant`)**៖ បន្ថែម កែ និងលុបកម្មវិធីបាន តែមើលមិនឃើញកម្មវិធីសម្ងាត់
- **កម្មវិធីសម្ងាត់** ត្រូវបានបិទបាំងនៅលើ **server** មិនមែនត្រឹមតែក្នុង UI ទេ។ ក្នុង Telegram វាបង្ហាញតែ ថ្ងៃ → ម៉ោង → «⛔ រវល់»
- **ធុងសំរាម**៖ ការលុបគឺលុបទន់ ហើយម្ចាស់ស្តារវិញបាន។ App បង្ហាញថាអ្នកណាបង្កើត កែ ឬលុប
- **PWA**៖ ដំឡើងលើអេក្រង់ទូរសព្ទបាន ហើយបើកបានទោះគ្មានអ៊ីនធឺណិត
- **ស្រាល/ងងឹត** តាមការកំណត់ប្រព័ន្ធ

### Telegram bot

| ពាក្យបញ្ជា | ប៊ូតុងខ្មែរ | បង្ហាញ |
|---|---|---|
| `/today` | ថ្ងៃនេះ | កម្មវិធីថ្ងៃនេះ |
| `/tomorrow` | ថ្ងៃស្អែក | កម្មវិធីថ្ងៃស្អែក |
| `/week` | សប្តាហ៍នេះ | ពីថ្ងៃនេះដល់ថ្ងៃអាទិត្យ |
| `/month` | ខែនេះ | ពីថ្ងៃនេះដល់ចុងខែ |
| `/all` | ទាំងអស់ | កម្មវិធីទាំងអស់ដែលនឹងមកដល់ |

- Bot ឆ្លើយតែពេលសារជាពាក្យនោះមួយគត់ ដូច្នេះវាមិនរំខានការជជែកធម្មតាក្នុង group ទេ
- **ជូនដំណឹងមុនម៉ោង**៖ «មុន ១ ថ្ងៃ» (ឬម៉ោង ១៨:០០ ថ្ងៃមុន បើកម្មវិធីគ្មានម៉ោង) និង «មុន ៣០ នាទី» ហើយមិនផ្ញើជាន់គ្នាទេ
- សារវែងត្រូវបានបំបែកជាច្រើនសារ ដែលនីមួយៗមិនលើស ៣៨០០ តួអក្សរ

## រចនាសម្ព័ន្ធ

```text
ទូរសព្ទ (PWA)  ──POST text/plain──▶  Apps Script /exec  ◀──▶  Google Sheet
Firebase Hosting                        │                     (Events, Users)
                                        ├─ pollTelegram (រាល់ ១ នាទី) ◀──▶ Telegram
                                        └─ checkReminders (រាល់ ៥ នាទី) ──▶ Telegram
```

| ឯកសារ | តួនាទី |
|---|---|
| `index.html` | App ទាំងមូល (HTML/CSS/JS ក្នុងឯកសារតែមួយ) |
| `Code.gs` | Backend៖ API, Telegram bot និងការជូនដំណឹង |
| `sw.js` | Service worker (បើកបានពេលគ្មានអ៊ីនធឺណិត) |
| `manifest.json`, `icons/` | ព័ត៌មាន PWA និងរូបតំណាង |
| `firebase.json`, `.firebaserc` | ការកំណត់ Firebase Hosting |
| `CLAUDE.md` | កំណត់ត្រាលម្អិតសម្រាប់អ្នកអភិវឌ្ឍ |

Telegram ប្រើ **polling** មិនមែន webhook ទេ។ មូលហេតុគឺ Apps Script ឆ្លើយ webhook ដោយ `302` ហើយ Telegram ចាត់ទុកវាជាកំហុស រួចផ្ញើសារដដែលម្តងហើយម្តងទៀត។ ដូច្នេះ bot ឆ្លើយក្នុងរយៈពេលរហូតដល់ ១ នាទី។

## ការដំឡើង

### ១. Google Sheet និង Apps Script

1. បង្កើត Google Sheet ថ្មី រួចចុច **Extensions → Apps Script** ហើយបិទភ្ជាប់កូដពី `Code.gs`
2. រត់ **`setup`** ម្តង។ វាបង្កើតផ្ទាំង `Events` និង `Users` ហើយបង្កើតកូដចូលសម្រាប់ម្ចាស់
3. បន្ថែមអ្នកប្រើក្នុងផ្ទាំង **Users**៖ `code | name | role` (`owner` ឬ `assistant`)
4. ចុច **Deploy → New deployment → Web app**៖ Execute as = **Me**, Who has access = **Anyone**
5. ដាក់តំណ `/exec` ក្នុងអថេរ `API` ខាងលើ `<script>` ក្នុង `index.html`

### ២. Telegram bot

1. បង្កើត bot ជាមួយ [@BotFather](https://t.me/BotFather) (`/newbot`) ហើយបន្ថែមវាចូល group
2. ក្នុង Apps Script ចុច **Project Settings → Script Properties** ហើយបន្ថែម៖

   | Property | តម្លៃ |
   |---|---|
   | `BOT_TOKEN` | token ពី BotFather |
   | `CHAT_ID` | id របស់ group (supergroup ចាប់ផ្តើមដោយ `-100…`) |

3. រត់ **`installTrigger`** ម្តង។ វាបង្កើត trigger `pollTelegram` និង `checkReminders` ហើយលុប webhook
4. រត់ **`setupBot`** ម្តង។ វាកំណត់ម៉ឺនុយពាក្យបញ្ជា និងប៊ូតុងខ្មែរក្នុង group
5. បើមានបញ្ហា រត់ **`testTelegram`** រួចមើល Execution log

### ៣. Firebase Hosting

```bash
firebase deploy --only hosting
```

## ពេលកែកូដ

- **`index.html`**៖ ប្តូរ `VERSION` ក្នុង `sw.js` (ឧ. `v1` → `v2`) រួច `firebase deploy --only hosting`
- **`Code.gs`**៖ បិទភ្ជាប់ក្នុង Apps Script រួចចុច **Deploy → Manage deployments → ✏️ → New version** ដើម្បីឱ្យតំណ `/exec` នៅដដែល

## សុវត្ថិភាព

- **កុំ commit `BOT_TOKEN`, `CHAT_ID` ឬកូដចូលណាមួយ** ចូល repo នេះ (repo នេះជា public)។ ទុកវាក្នុង Script Properties ប៉ុណ្ណោះ
- តំណ `/exec` អាចដាក់ជាសាធារណៈបាន ព្រោះគ្រប់សំណើត្រូវការកូដចូលដែលត្រឹមត្រូវ
- **កុំចែករំលែក Google Sheet ទៅជំនួយការ**។ ពួកគេត្រូវប្រើតាម app ទើបតួនាទី និងការបិទបាំងកម្មវិធីសម្ងាត់មានប្រសិទ្ធភាព
