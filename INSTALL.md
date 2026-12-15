# សៀវភៅជំនួយស្មារតី៖ ការដំឡើង «កាលវិភាគ»

ឯកសារនេះពន្យល់ការដំឡើងប្រព័ន្ធទាំងមូលពីដំបូង ម្តងមួយជំហាន ក្នុងករណីត្រូវដំឡើងម្តងទៀត ផ្ទេរទៅគណនីថ្មី ឬភ្លេចជំហានណាមួយ។ សម្រាប់ការពន្យល់មុខងាររបស់ app សូមមើល [README.md](README.md)។ បើមិនធ្លាប់ប្រើ Apps Script, Terminal ឬ Firebase សោះ សូមចាប់ផ្តើមពី **[ការដំឡើងសម្រាប់អ្នកចាប់ផ្តើមដំបូង](SETUP_GUIDE.md)** ([PDF](docs/SETUP_GUIDE.pdf))។

> **មុនចាប់ផ្តើម៖** កុំដាក់ `BOT_TOKEN`, `CHAT_ID` ឬកូដចូល ក្នុងឯកសារណាមួយក្នុង repo នេះ ព្រោះ repo ជា **public**។ ទុកតែក្នុង Script Properties របស់ Apps Script ប៉ុណ្ណោះ។

## មាតិកា

- [អ្វីដែលត្រូវមានជាមុន](#អ្វីដែលត្រូវមានជាមុន)
- [ផ្នែក ១៖ Google Sheet និង Apps Script](#ផ្នែក-១-google-sheet-និង-apps-script)
- [ផ្នែក ២៖ Telegram bot និង group](#ផ្នែក-២-telegram-bot-និង-group)
- [ផ្នែក ៣៖ Firebase Hosting (គេហទំព័រ app)](#ផ្នែក-៣-firebase-hosting-គេហទំព័រ-app)
- [ផ្នែក ៤៖ ចូល app លើកដំបូង និងបន្ថែមអ្នកប្រើ](#ផ្នែក-៤-ចូល-app-លើកដំបូង-និងបន្ថែមអ្នកប្រើ)
- [ផ្នែក ៥៖ ដំឡើង app លើទូរសព្ទ](#ផ្នែក-៥-ដំឡើង-app-លើទូរសព្ទ)
- [ផ្នែក ៦៖ ពេលកែកូដ ឬធ្វើបច្ចុប្បន្នភាព](#ផ្នែក-៦-ពេលកែកូដ-ឬធ្វើបច្ចុប្បន្នភាព)
- [ផ្នែក ៧៖ Script Properties លម្អិត](#ផ្នែក-៧-script-properties-លម្អិត)
- [បញ្ជីពិនិត្យចុងក្រោយ](#បញ្ជីពិនិត្យចុងក្រោយ)
- [ដោះស្រាយបញ្ហា](#ដោះស្រាយបញ្ហា)

---

## អ្វីដែលត្រូវមានជាមុន

| ត្រូវការ | សម្រាប់ | តម្លៃ |
|---|---|---|
| គណនី Google (Gmail) | Google Sheet, Apps Script, Google Drive, Firebase | ឥតគិតថ្លៃ |
| គណនី Telegram | បង្កើត bot និង group | ឥតគិតថ្លៃ |
| កុំព្យូទ័រ (Mac ឬ Windows) | ដាក់ app ឡើង Firebase | — |
| [Node.js](https://nodejs.org) (LTS) | ដំឡើង Firebase CLI | ឥតគិតថ្លៃ |
| ឯកសារក្នុង repo នេះ | `index.html`, `Code.gs`, `sw.js`, `manifest.json`, `icons/`, `firebase.json` | — |

ទាញ repo មកកុំព្យូទ័រ (បើមិនទាន់មាន)៖

```bash
git clone https://github.com/sophanithly89/kalvipheak.git
```

---

## ផ្នែក ១៖ Google Sheet និង Apps Script

Google Sheet ជាកន្លែងរក្សាទិន្នន័យ ហើយ Apps Script ជា server (API) របស់ app។

### ១.១ បង្កើត Google Sheet

1. ចូល [sheets.google.com](https://sheets.google.com) ហើយចុច **Blank** ដើម្បីបង្កើតឯកសារថ្មី
2. ដាក់ឈ្មោះ ឧ. **Meeting Schedule** (ចុចលើ «Untitled spreadsheet» ខាងលើឆ្វេង)

### ១.២ ដាក់កូដ `Code.gs`

1. ក្នុង Sheet ចុច **Extensions → Apps Script**។ ផ្ទាំងថ្មីបើកឡើង មានឯកសារ `Code.gs` ទទេ
2. លុបកូដគំរូ (`function myFunction() {}`) ចេញទាំងអស់
3. បើកឯកសារ `Code.gs` ក្នុង repo ចម្លងទាំងអស់ ហើយបិទភ្ជាប់ចូល
4. ចុច 💾 **Save** (ឬ ⌘S / Ctrl+S)
5. ដាក់ឈ្មោះ project ខាងលើ ឧ. **កាលវិភាគ**

### ១.៣ រត់ `setup` (ម្តងគត់)

1. ក្នុងបញ្ជីមុខងារខាងលើ (ក្បែរប៊ូតុង ▶ Run) ជ្រើស **`setup`**
2. ចុច **▶ Run**
3. លើកដំបូង Google សុំសិទ្ធិ៖
   - ចុច **Review permissions** → ជ្រើសគណនីរបស់អ្នក
   - បើឃើញ «Google hasn't verified this app» ចុច **Advanced → Go to កាលវិភាគ (unsafe)** (នេះជាកូដរបស់អ្នកផ្ទាល់)
   - ចុច **Allow**
4. ត្រឡប់ទៅ Sheet វិញ នឹងឃើញផ្ទាំងថ្មីពីរ៖
   - **`Events`** — ទិន្នន័យកម្មវិធី
   - **`Users`** — អ្នកប្រើ មានជួរម្ចាស់ដំបូងមួយ៖ username `admin` ពាក្យសម្ងាត់ `admin` (`reset` = `Y` → ត្រូវប្តូរពាក្យសម្ងាត់ពេលចូលលើកដំបូង)
   - (ក្រោយមក app បង្កើតផ្ទាំង `Log` (កត់ត្រាការកែប្រែ) និង `Holidays` (ថ្ងៃឈប់សម្រាកបុណ្យជាតិ `date | end | name`) ដោយស្វ័យប្រវត្តិ ពេលប្រើលើកដំបូង — មិនបាច់បង្កើតដោយដៃ)
5. ចូល app ដោយ `admin` / `admin` ភ្លាមៗក្រោយដំឡើងរួច (ផ្នែក ៤) ព្រោះពាក្យនេះមនុស្សគ្រប់គ្នាដឹង

### ១.៤ Deploy ជា Web App

1. ក្នុង Apps Script ចុច **Deploy → New deployment**
2. ចុច ⚙️ ក្បែរ «Select type» → ជ្រើស **Web app**
3. កំណត់៖
   - Description៖ ឧ. `v1`
   - Execute as៖ **Me**
   - Who has access៖ **Anyone** (មិនមែន «Anyone with Google account»; បើគណនីស្ថាប័ន Google Workspace មិនមានជម្រើស «Anyone» ត្រូវប្រើគណនី Gmail ផ្ទាល់ខ្លួន)
4. ចុច **Deploy** (បើសុំសិទ្ធិម្តងទៀត ចុច Allow)
5. ចម្លង **Web app URL** ដែលបញ្ចប់ដោយ `/exec`

### ១.៥ ដាក់តំណ `/exec` ក្នុង `index.html`

1. បើក `index.html` ក្នុងកម្មវិធីកែអត្ថបទ
2. រកបន្ទាត់ `var API="..."` (ខាងក្រោម `<script>`)
3. ជំនួសតំណក្នុងសញ្ញា `"..."` ដោយតំណ `/exec` ដែលទើបចម្លង
4. រក្សាទុក ហើយ commit/push ចូល GitHub (ឬ deploy ដោយដៃតាមផ្នែក ៣)

> តំណ `/exec` ដាក់ជាសាធារណៈបាន ព្រោះគ្រប់សំណើត្រូវការកូដចូលត្រឹមត្រូវ។

---

## ផ្នែក ២៖ Telegram bot និង group

### ២.១ បង្កើត bot

1. ក្នុង Telegram ស្វែងរក **@BotFather** ហើយចុច **Start**
2. ផ្ញើ `/newbot`
3. វាយឈ្មោះបង្ហាញ ឧ. `កាលវិភាគ`
4. វាយ username ដែលបញ្ចប់ដោយ `bot` ឧ. `kalvipheak_bot`
5. BotFather ផ្ញើ **token** មក (រាង `123456789:ABC...`)។ **រក្សាវាជាសម្ងាត់** កុំផ្ញើទៅអ្នកណា កុំដាក់ក្នុង git

### ២.២ បង្កើត group និងបន្ថែម bot

1. បង្កើត group ថ្មី ឧ. **កម្មវិធីប្រចាំថ្ងៃ** ហើយបន្ថែមសមាជិក
2. បន្ថែម bot ចូល group (ស្វែងរកតាម username)
3. ធ្វើឱ្យ bot ជា **admin**៖ ចុចឈ្មោះ group → **Edit → Administrators → Add Admin** → ជ្រើស bot
   - ចាំបាច់ ដើម្បីឱ្យ bot អានពាក្យបញ្ជាដូចជា «ថ្ងៃនេះ» ដែលគ្មាន `/`

### ២.៣ ដាក់ `BOT_TOKEN` ក្នុង Script Properties

> ការពន្យល់ពេញលេញពី property នីមួយៗ មាននៅ [ផ្នែក ៧](#ផ្នែក-៧-script-properties-លម្អិត)។

1. ក្នុង Apps Script ចុច ⚙️ **Project Settings** (រូបតំណាងខាងឆ្វេង)
2. រំកិលចុះក្រោមដល់ **Script Properties** → **Add script property**
3. Property៖ `BOT_TOKEN` · Value៖ token ពី BotFather
4. ចុច **Save script properties**

### ២.៤ រត់ `installTrigger` (ម្តងគត់)

1. ត្រឡប់ទៅ **Editor** (រូបតំណាង `< >`) ជ្រើស **`installTrigger`** → **▶ Run**
2. បើសុំសិទ្ធិ (Google Drive, ភ្ជាប់សេវាខាងក្រៅ) ចុច **Allow**
3. វាបង្កើត trigger បី និងលុប webhook ចាស់៖

   | Trigger | ពេលរត់ | ការងារ |
   |---|---|---|
   | `pollTelegram` | រាល់ ១ នាទី | អានពាក្យបញ្ជាក្នុង group ហើយឆ្លើយ |
   | `checkReminders` | រាល់ ៥ នាទី | សារសរុបថ្ងៃស្អែក ១៨:០០, សារសរុប ៦ ព្រឹក, ជូនដំណឹងមុន ១ ម៉ោង, សម្អាតកម្មវិធីបានលុប |
   | `backupSheet` | ថ្ងៃអាទិត្យ ម៉ោង ២ យប់ | ចម្លង Sheet ទុកក្នុង Google Drive (ទុក ៤ ច្បាប់) |

4. ពិនិត្យ៖ ចុច ⏰ **Triggers** (ខាងឆ្វេង) ត្រូវឃើញ trigger ទាំងបី

### ២.៥ រក `CHAT_ID` របស់ group

1. ក្នុង group ផ្ញើសារអ្វីមួយ ឧ. `សួស្តី`
2. រង់ចាំ ១–២ នាទី (ឱ្យ `pollTelegram` រត់)
3. ក្នុង Apps Script ចុច ☰ **Executions** (ខាងឆ្វេង) → ចុចលើ `pollTelegram` ចុងក្រោយ
4. នឹងឃើញ log `សារ: chat -100xxxxxxxxxx «សួស្តី»`។ លេខ `-100…` គឺ **CHAT_ID** (រួមទាំងសញ្ញា `-`)
5. ទៅ **Project Settings → Script Properties** បន្ថែម Property៖ `CHAT_ID` · Value៖ លេខនោះ → **Save**

### ២.៦ រត់ `setupBot` (ម្តងគត់)

1. ជ្រើស **`setupBot`** → **▶ Run**
2. វាកំណត់ម៉ឺនុយពាក្យបញ្ជា (`/today` `/tomorrow` `/week` `/nextweek` `/month` `/all`) និងប៊ូតុងខ្មែរខាងក្រោមប្រអប់វាយសារក្នុង group

### ២.៧ សាកល្បង

1. ជ្រើស **`testTelegram`** → **▶ Run**
2. មើល **Execution log** ខាងក្រោម ត្រូវឃើញ៖
   - `BOT_TOKEN: ត្រឹមត្រូវ @kalvipheak_bot`
   - `webhook: គ្មាន ✓`
   - `triggers: checkReminders, pollTelegram, backupSheet`
   - `ផ្ញើសារសាកល្បង: បាន ✓`
3. ក្នុង group ត្រូវឃើញសារ «✅ សាកល្បងការភ្ជាប់ Telegram ពីកាលវិភាគ»
4. វាយ `ថ្ងៃនេះ` ក្នុង group ហើយរង់ចាំ (រហូតដល់ ១ នាទី) bot ត្រូវឆ្លើយ

### ២.៨ រូប profile (ជម្រើស)

- **Group**៖ ចុចឈ្មោះ group → ✏️ **Edit** → **Set group photo** → ជ្រើស `telegram/group.png`
- **Bot**៖ ក្នុង @BotFather ផ្ញើ `/setuserpic` → ជ្រើស bot → ផ្ញើ `telegram/bot.png` ជារូបថត

---

## ផ្នែក ៣៖ Firebase Hosting (គេហទំព័រ app)

### ៣.១ បង្កើត Firebase project

1. ចូល [console.firebase.google.com](https://console.firebase.google.com) ដោយគណនី Google
2. ចុច **Create a project** → ដាក់ឈ្មោះ ឧ. `kalvipheak-2026` → បិទ Google Analytics (មិនចាំបាច់) → **Create project**
3. ប្រើគម្រោង **Spark (ឥតគិតថ្លៃ)** មិនចាំបាច់ភ្ជាប់កាតធនាគារ

> **កុំ deploy ទៅ project `nis-meeting-system-2026`** ព្រោះជា app ផ្សេង។

### ៣.២ ដំឡើង Firebase CLI (ម្តងក្នុងកុំព្យូទ័រនីមួយៗ)

1. ដំឡើង [Node.js](https://nodejs.org) (LTS)
2. បើក Terminal ហើយរត់៖

   ```bash
   npm install -g firebase-tools
   ```

   បើលើ Mac ចេញ `EACCES: permission denied` សូមរត់ `sudo npm install -g firebase-tools` ហើយវាយពាក្យសម្ងាត់ Mac

3. ចូលគណនី Google (browser បើកឡើង ចុច Allow)៖

   ```bash
   firebase login
   ```

### ៣.៣ ដាក់ app ឡើង

1. ក្នុង Terminal ចូល folder របស់ repo៖

   ```bash
   cd kalvipheak
   ```

   (folder ដែល `git clone` បានបង្កើត។ បើមិនដឹងថានៅឯណា សូមវាយ `cd ` រួចអូស folder នោះពី Finder ចូល Terminal ហើយចុច Enter)

2. ពិនិត្យថា `.firebaserc` ចង្អុលទៅ project ត្រឹមត្រូវ (`"default": "kalvipheak-2026"`)។ បើប្រើ project ឈ្មោះផ្សេង កែឈ្មោះក្នុងឯកសារនោះ
3. Deploy៖

   ```bash
   firebase deploy --only hosting --project kalvipheak-2026
   ```

4. ពេលឃើញ `✔ Deploy complete!` បើក **https://kalvipheak-2026.web.app** ត្រូវឃើញទំព័រចូល (logo ប្រតិទិន)

### ៣.៤ Deploy ស្វ័យប្រវត្តិពី GitHub (ជម្រើស)

ឯកសារ `.github/workflows/firebase-hosting-merge.yml` deploy ដោយខ្លួនឯងពេល push ចូល `main` តែត្រូវការ secret `FIREBASE_SERVICE_ACCOUNT_KALVIPHEAK_2026`។ ដើម្បីបង្កើត secret នោះ រត់ម្តង៖

```bash
firebase init hosting:github
```

ឆ្លើយសំណួរ៖

| សំណួរ | ចម្លើយ |
|---|---|
| GitHub repository | `sophanithly89/kalvipheak` (វាយឱ្យត្រូវ គ្មាន space) |
| Run a build script before every deploy? | **No** |
| PR previews workflow … Overwrite? | **Yes** |
| Automatic deployment … when a PR is merged? | **Yes** |
| Branch | `main` |
| `firebase-hosting-merge.yml` already exists. Overwrite? | **No** (រក្សាឯកសារដែលមានស្រាប់) |
| Install agent skills? | ជម្រើស (ឯកសារវា ត្រូវបាន ignore រួចហើយ) |

ពេលឃើញ `Uploaded service account JSON to GitHub as secret FIREBASE_SERVICE_ACCOUNT_KALVIPHEAK_2026` មានន័យថារួចរាល់។ បើ `firebase.json` ត្រូវបានរៀបទម្រង់ថ្មី ខ្លឹមសារនៅដដែល អាចដាក់វិញដោយ `git checkout firebase.json`។ (secret នេះកំណត់រួចហើយនៅ ៥ ធ្នូ ២០២៦ ត្រូវធ្វើម្តងទៀតតែពេលផ្ទេរ project ប៉ុណ្ណោះ)

ពិនិត្យថាដើរ៖
1. ក្នុង GitHub repo → **Settings → Secrets and variables → Actions** ត្រូវឃើញ `FIREBASE_SERVICE_ACCOUNT_KALVIPHEAK_2026`
2. ផ្ទាំង **Actions** → **Deploy ទៅ Firebase Hosting** → **Run workflow** → រង់ចាំសញ្ញា ✅ ពណ៌បៃតង
3. បើឃើញ ❌ ហើយ log មាន `Input required and not supplied: firebaseServiceAccount` មានន័យថា secret មិនទាន់មាន ឬឈ្មោះខុស

> Workflow រំលងការកែតែ `*.md` និង `Code.gs`។ ការ deploy បរាជ័យ **មិនបង្ហាញលើ app ទេ** — app នៅតែជាកំណែចាស់ ដូច្នេះត្រូវពិនិត្យផ្ទាំង Actions ក្រោយ merge។

---

## ផ្នែក ៤៖ ចូល app លើកដំបូង និងបន្ថែមអ្នកប្រើ

### ៤.១ ម្ចាស់ចូលលើកដំបូង

1. បើក app (https://kalvipheak-2026.web.app)
2. **ឈ្មោះអ្នកប្រើ**៖ `admin`
3. **ពាក្យសម្ងាត់**៖ `admin`
4. ចុច **ចូល**។ App បង្ហាញ «សូមប្តូរពាក្យសម្ងាត់» (បិទមិនបាន; server បដិសេធគ្រប់សំណើ `mustchange` រហូតប្តូររួច)
5. វាយពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួ ខុសពី `admin`) ពីរដង → **ប្តូរពាក្យសម្ងាត់**។ ចាប់ពីពេលនេះ `admin` / `admin` លែងចូលបាន

### ៤.២ ដាក់ឈ្មោះ និង username ផ្ទាល់ខ្លួនឱ្យម្ចាស់

1. ចុច **ការកំណត់** (ម៉ឺនុយខាងក្រោម) → **គណនី**
2. ចុច **កែ** លើជួរ «ម្ចាស់ (អ្នក)»
3. បំពេញ ឈ្មោះបង្ហាញ (ឈ្មោះពេញ), ឈ្មោះអ្នកប្រើ ជំនួស `admin` (`a-z 0-9 . _ -`, ៣–៣០ តួ); ពាក្យសម្ងាត់ទុកទទេ = មិនប្តូរ
4. ចុច **រក្សាទុក**
5. ចាកចេញ ហើយចូលវិញដោយ username/password ថ្មី ដើម្បីប្រាកដថាដើរ

### ៤.៣ បន្ថែមជំនួយការ

1. **ការកំណត់ → គណនី → ＋ បន្ថែមអ្នកប្រើថ្មី**
2. បំពេញ ឈ្មោះបង្ហាញ, ឈ្មោះអ្នកប្រើ, ពាក្យសម្ងាត់
3. ទុកប្រអប់ **👑 ម្ចាស់** មិនធីក (ជំនួយការ)
4. ចុច **បន្ថែមអ្នកប្រើ**
5. ផ្ញើ username/password ទៅជំនួយការដោយផ្ទាល់ (កុំផ្ញើក្នុង group)

> **កុំចែករំលែក Google Sheet ទៅជំនួយការ**។ ពួកគេត្រូវប្រើតាម app ប៉ុណ្ណោះ ទើបកម្មវិធីសម្ងាត់ត្រូវបានបិទបាំង។

### ៤.៤ ការកំណត់ផ្ទាល់ខ្លួន (អ្នកប្រើម្នាក់ៗ)

ក្នុង **ការកំណត់**៖
- **រូបរាង**៖ តាមប្រព័ន្ធ / ស្រាល / ងងឹត
- **ភាសា**៖ ខ្មែរ / English

---

## ផ្នែក ៥៖ ដំឡើង app លើទូរសព្ទ

App ជា PWA ដំឡើងលើអេក្រង់ដើមបាន ដោយមិនចាំបាច់ App Store ឬ Play Store។

### iPhone / iPad

1. បើក **Safari** (ត្រូវតែ Safari) → ចូល https://kalvipheak-2026.web.app
2. ចុចប៊ូតុង **Share** (ការ៉េមានព្រួញឡើងលើ)
3. រំកិលចុះ → ចុច **Add to Home Screen**
4. ចុច **Add**។ រូបតំណាង «កាលវិភាគ» នឹងនៅលើអេក្រង់ដើម

### Android

1. បើក **Chrome** → ចូល https://kalvipheak-2026.web.app
2. ចុច **⋮** (ខាងលើស្តាំ)
3. ចុច **Install app** ឬ **Add to Home screen**
4. ចុច **Install**

### ក្រោយដំឡើង

- បើក app ពីរូបតំណាង ហើយចូលដោយ username/password
- App ចងចាំការចូល មិនចាំបាច់ចូលរាល់ពេលទេ
- បើគ្មានអ៊ីនធឺណិត app នៅតែបើកបាន ហើយបង្ហាញទិន្នន័យចុងក្រោយ

---

## ផ្នែក ៦៖ ពេលកែកូដ ឬធ្វើបច្ចុប្បន្នភាព

### កែ `index.html` (ផ្នែកមុខ)

1. កែ `index.html`
2. បើក `sw.js` ដំឡើង `VERSION` មួយលេខ (ឧ. `'v11'` → `'v12'`)។ **បើភ្លេច ទូរសព្ទនឹងបង្ហាញកំណែចាស់**
3. Deploy៖

   ```bash
   firebase deploy --only hosting --project kalvipheak-2026
   ```

4. លើទូរសព្ទ បិទ app ហើយបើកម្តងទៀត (ម្តង ឬពីរដង) ដើម្បីផ្ទុកកំណែថ្មី

### កែ `Code.gs` (server)

**ស្វ័យប្រវត្តិ (clasp):** ពេល merge ចូល `main` ហើយ `Code.gs` ប្តូរ GitHub Actions (`.github/workflows/apps-script-deploy.yml`) នឹង push ហើយ deploy ជា New version លើ deployment ដដែលដោយខ្លួនឯង។ ចង់ deploy ពីកុំព្យូទ័រ៖ `./scripts/deploy-gs.sh` (រៀបចំម្តង៖ ផ្នែក ៦.១ ខាងក្រោម)។ ជំហាន ៤–៥ នៅតែអនុវត្ត។

**ដោយដៃ (បើមិនប្រើ clasp):**

1. បើក Apps Script → លុបកូដចាស់ក្នុង `Code.gs` → បិទភ្ជាប់កូដថ្មី → **Save**
2. **Deploy → Manage deployments** → ចុច ✏️ (កែ) លើ deployment ដែលមានស្រាប់
3. **Version** → ជ្រើស **New version** → **Deploy**
   - **កុំ** ចុច «New deployment» ព្រោះវាបង្កើតតំណ `/exec` ថ្មី ហើយ app នឹងភ្ជាប់មិនបាន
4. បើកំណែថ្មីមាន trigger ឬម៉ឺនុយ bot ថ្មី រត់ `installTrigger` និង `setupBot` ម្តងទៀត
5. បើ `index.html` ពឹងលើ API ថ្មីក្នុង `Code.gs` ត្រូវ deploy `Code.gs` **មុន** deploy `index.html`

### ៦.១ រៀបចំ clasp (deploy `Code.gs` ស្វ័យប្រវត្តិ, ម្តងគត់)

1. ដំឡើង clasp (ត្រូវការ Node.js)៖ `npm install -g @google/clasp`
2. បើក https://script.google.com/home/usersettings → **Google Apps Script API** = **On**
3. `clasp login` → browser បើក → ជ្រើស account ម្ចាស់ Apps Script → **Allow** (បង្កើត `~/.clasprc.json`)
4. ពិនិត្យ `scriptId` ក្នុង `.clasp.json` (Apps Script → ⚙️ Project Settings → IDs → Script ID) បើប្រើ project ផ្សេង ត្រូវប្តូរ
5. សាក៖ `clasp status` ត្រូវឃើញតែ `Code.gs` និង `appsscript.json` (`.claspignore` រារាំងឯកសារផ្សេង) រួច `./scripts/deploy-gs.sh`
   - script យក Deployment ID ពីតំណ `/exec` ក្នុង `index.html` ហើយ `clasp deploy -i` ⇒ តំណ `/exec` មិនប្តូរ
   - ⚠️ `clasp push` **ជំនួសឯកសារទាំងអស់** ក្នុង project (ឯកសារ .gs ផ្សេងក្នុង Apps Script នឹងត្រូវលុប)
   - Script Properties និង trigger មិនប៉ះពាល់
6. GitHub Actions៖ ដាក់ login ជា secret (ម្ចាស់ repo ធ្វើខ្លួនឯង)៖
   ```bash
   gh secret set CLASPRC_JSON < ~/.clasprc.json
   ```
   - `~/.clasprc.json` មាន token ចូល Google account (Apps Script, Drive) — **កុំ commit កុំចែករំលែក**; ដក៖ `gh secret delete CLASPRC_JSON` និង https://myaccount.google.com/permissions
   - សាក៖ GitHub → Actions → «Deploy Code.gs ទៅ Apps Script» → **Run workflow**

---

## ផ្នែក ៧៖ Script Properties លម្អិត

**Script Properties** ជាកន្លែងរក្សាទុកតម្លៃសម្ងាត់ និងស្ថានភាពរបស់ server ក្នុង Apps Script។ វាមិននៅក្នុងកូដ `Code.gs` ទេ ដូច្នេះ repo អាចជា public បានដោយសុវត្ថិភាព ហើយពេល paste `Code.gs` ថ្មី តម្លៃទាំងនេះនៅដដែល។

### ៧.១ បើកមើល និងកែ

1. បើក Apps Script (ពី Sheet៖ **Extensions → Apps Script**)
2. ចុច ⚙️ **Project Settings** នៅរបារខាងឆ្វេង
3. រំកិលចុះដល់ **Script Properties**
4. ចុច **Edit script properties** ហើយ៖
   - **បន្ថែម**៖ **Add script property** → វាយ Property និង Value
   - **កែ**៖ ចុចលើប្រអប់ Value ហើយវាយតម្លៃថ្មី
   - **លុប**៖ ចុច 🗑 នៅខាងស្តាំជួរ
5. ចុច **Save script properties** (បើមិនចុច ការកែនឹងបាត់)

> ឈ្មោះ Property ត្រូវវាយ **អក្សរធំ** ឱ្យត្រូវគ្រប់តួ (ឧ. `BOT_TOKEN` មិនមែន `bot_token`) ហើយគ្មាន space ខាងមុខ ឬខាងក្រោយ Value។

### ៧.២ Property ដែលអ្នកត្រូវដាក់ដោយដៃ

| Property | តម្លៃ | ដាក់ពេលណា | បើខុស ឬគ្មាន |
|---|---|---|---|
| `BOT_TOKEN` | token ពី @BotFather រាង `123456789:AAH…` | ជំហាន ២.៣ | bot មិនផ្ញើ មិនឆ្លើយ; `testTelegram` បង្ហាញ `BOT_TOKEN: ខុស` |
| `CHAT_ID` | id របស់ group រាង `-100xxxxxxxxxx` (មានសញ្ញា `-`) | ជំហាន ២.៥ | សារមិនចូល group; bot មិនឆ្លើយពាក្យបញ្ជា ហើយ log `pollTelegram` សរសេរ `មិនឆ្លើយ: សារមកពី chat …` |
| `OWNER_CHAT_ID` (មិនបង្ខំ) | id chat ផ្ទាល់ខ្លួនរបស់ម្ចាស់ (លេខវិជ្ជមាន) | ពេលណាក៏បាន | គ្មានសារឯកជនព្រមាន ពេលផ្ញើទៅ group បរាជ័យ (ផ្ទាំងព្រមានក្នុង app នៅតែបង្ហាញ) ហើយផ្ញើបញ្ជីថ្ងៃឈប់សម្រាក (អត្ថបទ, Excel/CSV, អនុក្រឹត្យ) ទៅ bot មិនបាន |
| `TG_FORMAT` (មិនបង្ខំ) | `old` | ពេលចង់ត្រឡប់ទៅទម្រង់សារសរុបចាស់ (មុន ១៥ ធ្នូ ២០២៦) | គ្មាន ឬតម្លៃផ្សេង = ទម្រង់បច្ចុប្បន្ន («⏰ ម៉ោង … (កម្មវិធីទី … នៃ …)»)។ មានប្រសិទ្ធភាពភ្លាម មិនចាំបាច់ deploy |

**`BOT_TOKEN`**
- ជាសោចូលបញ្ជា bot ទាំងស្រុង។ អ្នកមាន token អាចផ្ញើសារក្នុងឈ្មោះ bot បាន
- **កុំ** ផ្ញើក្នុង chat, កុំដាក់ក្នុង git, កុំថតអេក្រង់ចែករំលែក
- បើ token លេចធ្លាយ៖ ក្នុង @BotFather ផ្ញើ `/revoke` → ជ្រើស bot → ទទួល token ថ្មី → ដាក់ក្នុង `BOT_TOKEN` វិញ → រត់ `testTelegram`

**`CHAT_ID`**
- Bot ផ្ញើសារទៅ group នេះតែមួយគត់ ហើយឆ្លើយតែសារពី group នេះ (សារពីកន្លែងផ្សេងមិនឆ្លើយទេ)
- Telegram អាចប្តូរ group ធម្មតាទៅជា supergroup (ឧ. ពេលបើក history ឬធ្វើជា public) ហើយ **CHAT_ID ប្រែ**។ រកលេខថ្មីតាមជំហាន ២.៥ ហើយដាក់ជំនួស
- ចង់ប្តូរទៅ group ថ្មី៖ បន្ថែម bot ជា admin ក្នុង group ថ្មី → ដាក់ `CHAT_ID` ថ្មី → រត់ `setupBot` ម្តងទៀត (ដើម្បីដាក់ប៊ូតុងខ្មែរក្នុង group ថ្មី)

**`OWNER_CHAT_ID`** (ជម្រើស)
- ពេលផ្ញើសារទៅ group បរាជ័យ ៣ ដងជាប់គ្នា (ឧ. bot ត្រូវបានដកចេញពី group) bot ផ្ញើសារឯកជន «⚠️ កាលវិភាគ៖ ផ្ញើសារទៅ group មិនបាន…» ទៅម្ចាស់
- រកលេខ៖ ក្នុង Telegram បើក chat ផ្ទាល់ជាមួយ @kalvipheak_bot ចុច **Start** ហើយផ្ញើសារណាមួយ → bot ឆ្លើយ «id chat របស់អ្នក៖ 123456789» (ក្នុងរយៈពេលរហូត ១ នាទី) → លេខនោះគឺ `OWNER_CHAT_ID` (ឬមើល Apps Script → **Executions** → `pollTelegram` log `សារ: chat 123456789 «…»`)
- ប្រើសម្រាប់៖ សារឯកជនព្រមានពេល bot ផ្ញើទៅ group មិនបាន និងផ្ញើបញ្ជីថ្ងៃឈប់សម្រាកទៅ bot ឱ្យអាន (អត្ថបទ, Excel/CSV, ឬអនុក្រឹត្យ PDF/រូបថត)
- ត្រូវចុច Start ជាមួយ bot ជាមុន បើមិនដូច្នេះទេ Telegram មិនឱ្យ bot ផ្ញើសារមកអ្នកទេ

**ផ្ទាំងព្រមានក្នុង app** (ម្ចាស់ និងជំនួយការ មិនបាច់កំណត់អ្វី)៖ ពេលបើក app បើ trigger `checkReminders`/`pollTelegram` បាត់, ការរំលឹកមិនបានរត់លើស ៣០ នាទី, bot មិនបានអានសារលើស ១៥ នាទី ឬផ្ញើសារទៅ group បរាជ័យ ៣ ដងជាប់គ្នា ផ្ទាំងក្រហម «⚠️ Telegram bot មានបញ្ហា» បង្ហាញលើផ្ទាំងកាលវិភាគ ជាមួយមូលហេតុ និងវិធីដោះស្រាយ។ Google ក៏ផ្ញើអ៊ីមែល «Summary of failures» ទៅម្ចាស់ script ពេល trigger រត់បរាជ័យដែរ។

### ៧.៣ Property ដែល server បង្កើតដោយខ្លួនឯង

ពួកវាលេចឡើងដោយស្វ័យប្រវត្តិ។ **ជាធម្មតាកុំកែ ឬលុប** លុះត្រាតែដោះស្រាយបញ្ហាដូចក្នុងជួរចុងក្រោយ។

| Property | បង្កើតដោយ | តួនាទី | បើលុប |
|---|---|---|---|
| `TG_OFFSET` | `pollTelegram` | លេខសារ Telegram ចុងក្រោយដែលបានអាន ដើម្បីកុំឆ្លើយសារដដែលពីរដង | ជាធម្មតាគ្មានបញ្ហា ព្រោះ Telegram លុបសារដែលបានអានរួចហើយ; server បង្កើតវាឡើងវិញពេលមានសារថ្មី |
| `SENT_TOMORROW` | `checkReminders` | ថ្ងៃ (`yyyy-mm-dd`) ដែលសារសរុប «🗓 កម្មវិធីថ្ងៃស្អែក» បានផ្ញើរួច | បើលុបក្រោយ ១៨:០០ សារសរុបនឹងផ្ញើម្តងទៀតក្នុង ៥ នាទី (ប្រើបានពេលចង់ផ្ញើឡើងវិញ) |
| `SENT_MORNING` | `checkReminders` | ថ្ងៃ (`yyyy-mm-dd`) ដែលសារសរុប «☀️ កម្មវិធីថ្ងៃនេះ» (៦ ព្រឹក) បានផ្ញើ ឬគ្មានកម្មវិធីធីក | បើលុបមុនម៉ោង ១២:០០ សារ ៦ ព្រឹកនឹងផ្ញើម្តងទៀតក្នុង ៥ នាទី |
| `PURGED` | `checkReminders` | ថ្ងៃដែលបានសម្អាតកម្មវិធីបានលុបរួច (លុបកម្មវិធីដែលនៅក្នុង «បានលុប»លើស ៣០ ថ្ងៃ) | សម្អាតម្តងទៀតក្នុង ៥ នាទី (គ្មានគ្រោះថ្នាក់) |
| `FILES_FOLDER` | ផ្ទុកលិខិតអញ្ជើញលើកដំបូង | id របស់ folder Drive «Kalvipheak files» ដែលរក្សាលិខិតអញ្ជើញ | លិខិតថ្មីទៅ folder ថ្មី; លិខិតចាស់នៅដដែល តែមិនត្រូវបានសម្អាតស្វ័យប្រវត្តិក្រោយ ៣០ ថ្ងៃទៀតទេ |
| `BACKUP_FOLDER` | `backupSheet` លើកដំបូង | id របស់ folder Drive «Kalvipheak backup» ដែលរក្សាច្បាប់ចម្លង Sheet ប្រចាំសប្តាហ៍ | ច្បាប់ចម្លងថ្មីទៅ folder ថ្មី; folder ចាស់នៅដដែល (ត្រូវលុបដោយដៃ) |
| `LAST_CHECK` / `LAST_POLL` | `checkReminders` / `pollTelegram` | ពេលរត់ចុងក្រោយ (ms) សម្រាប់ផ្ទាំងព្រមានក្នុង app | បង្កើតឡើងវិញពេលរត់លើកក្រោយ |
| `TG_FAILS` / `TG_ERR` | `send_` | ចំនួនផ្ញើបរាជ័យជាប់គ្នា និងកំហុសចុងក្រោយ (ផ្ញើបាន → ០) | គ្មានបញ្ហា |
| `TG_SECRET` | `setup` | សោសម្រាប់ webhook Telegram (កំណែចាស់)។ ឥឡូវប្រើ polling ជំនួសហើយ | គ្មានផលប៉ះពាល់ |

> **រក folder ក្នុង Drive៖** ចម្លង id ពី `FILES_FOLDER` ឬ `BACKUP_FOLDER` ហើយបើក `https://drive.google.com/drive/folders/` + id។ ឬស្វែងរក «Kalvipheak» ក្នុង Google Drive។

### ៧.៤ សុវត្ថិភាព

- អ្នកណាដែលមានសិទ្ធិ **កែ** Google Sheet អាចបើក Apps Script ហើយមើល Script Properties (រួមទាំង `BOT_TOKEN`) បាន។ នេះជាហេតុផលមួយទៀតដែល **មិនត្រូវចែករំលែក Sheet ទៅជំនួយការ**
- កូដចូល និងពាក្យសម្ងាត់អ្នកប្រើ **មិន** នៅក្នុង Script Properties ទេ។ វានៅក្នុងផ្ទាំង `Users` (ពាក្យសម្ងាត់រក្សាជា hash)
- ពេលផ្ទេរ project ទៅគណនី Google ថ្មី (ចម្លង Sheet)៖ Script Properties **មិនចម្លងតាមទេ**។ ត្រូវដាក់ `BOT_TOKEN` និង `CHAT_ID` ម្តងទៀត ហើយរត់ `setup`, `installTrigger`, `setupBot`

### ៧.៥ ពិនិត្យរហ័ស

រត់ **`testTelegram`** ក្នុង Apps Script ហើយមើល Execution log៖

```text
BOT_TOKEN: ត្រឹមត្រូវ @kalvipheak_bot
CHAT_ID: "-100xxxxxxxxxx"
webhook: គ្មាន ✓, pending 0
triggers: checkReminders, pollTelegram, backupSheet
TG_OFFSET: 123456789
ផ្ញើសារសាកល្បង: បាន ✓
```

- `BOT_TOKEN: ខុស …` → ពិនិត្យ token (ចម្លងម្តងទៀតពី @BotFather)
- `CHAT_ID: null` → មិនទាន់ដាក់ `CHAT_ID`
- `ផ្ញើសារសាកល្បង: បរាជ័យ … chat not found` → `CHAT_ID` ខុស ឬ bot មិននៅក្នុង group

---

## បញ្ជីពិនិត្យចុងក្រោយ

- [ ] Sheet មានផ្ទាំង `Events` និង `Users`
- [ ] Web App deploy ជា Execute as **Me**, access **Anyone**
- [ ] តំណ `/exec` នៅក្នុង `var API` របស់ `index.html`
- [ ] Script Properties មាន `BOT_TOKEN` និង `CHAT_ID`
- [ ] Triggers មាន `pollTelegram`, `checkReminders`, `backupSheet`
- [ ] Bot ជា admin ក្នុង group ហើយ `testTelegram` ផ្ញើសារបាន
- [ ] វាយ `ថ្ងៃនេះ` ក្នុង group bot ឆ្លើយ
- [ ] App បើកបានលើ https://kalvipheak-2026.web.app
- [ ] ម្ចាស់មាន username/password (កូដចូលចាស់លែងប្រើ)
- [ ] ជំនួយការចូលបាន ហើយមិនឃើញកម្មវិធីសម្ងាត់
- [ ] បន្ថែមកម្មវិធីសាកល្បងមួយ ថ្ងៃស្អែក **មុនម៉ោង ១៨:០០** ហើយម៉ោង ១៨:០០–១៨:០៥ group ទទួលសារ «🗓 កម្មវិធីថ្ងៃស្អែក» (សារនេះផ្ញើម្តងក្នុងមួយថ្ងៃ; បើហួស ១៨:០០ ហើយ សូមវាយ `ថ្ងៃស្អែក` ក្នុង group ជំនួស)
- [ ] (បើប្រើ deploy ស្វ័យប្រវត្តិ) ផ្ទាំង **Actions** ក្នុង GitHub បង្ហាញ ✅ ក្រោយ merge ចុងក្រោយ
- [ ] App ដំឡើងលើទូរសព្ទរបស់អ្នកប្រើទាំងអស់

---

## ដោះស្រាយបញ្ហា

| បញ្ហា | មូលហេតុ / ដំណោះស្រាយ |
|---|---|
| App បង្ហាញ «មិនអាចភ្ជាប់ server បាន» | ពិនិត្យអ៊ីនធឺណិត; ពិនិត្យថាតំណ `/exec` ក្នុង `index.html` ត្រឹមត្រូវ និង Web App access = **Anyone** |
| App បង្ហាញ «សូមចូលម្តងទៀត» | ពាក្យសម្ងាត់ត្រូវបានប្តូរ ឬអ្នកប្រើត្រូវបានលុប។ ចូលម្តងទៀត |
| «ព្យាយាមខុសច្រើនដងពេក» | វាយខុស ៥ ដង ត្រូវរង់ចាំ ១០ នាទី |
| ភ្លេចពាក្យសម្ងាត់ (ជំនួយការ) | ម្ចាស់ចូល **ការកំណត់ → គណនី → កែ** ហើយដាក់ពាក្យសម្ងាត់ថ្មី |
| ភ្លេចពាក្យសម្ងាត់ (ម្ចាស់តែម្នាក់) | ក្នុងផ្ទាំង `Users` លុបតម្លៃក្នុងជួរ `hash` និង `salt` នៃម្ចាស់ ហើយកត់តម្លៃក្នុងជួរ `code`។ ចូល app ដោយទុក username ទទេ ហើយវាយតម្លៃ `code` នោះ (ទាំងមូល) ជាពាក្យសម្ងាត់ រួចកំណត់ពាក្យសម្ងាត់ថ្មីក្នុង **ការកំណត់ → គណនី → កែ** |
| Bot មិនឆ្លើយក្នុង group | រង់ចាំ ១ នាទី; ពិនិត្យថា bot ជា admin; រត់ `testTelegram`; ពិនិត្យ trigger `pollTelegram` |
| Bot ឈប់ឆ្លើយ ក្រោយប្តូរការកំណត់ group | Telegram អាចប្តូរ group ទៅជា supergroup ហើយ **CHAT_ID ប្រែ** (ឧ. ពេលបើក history ឬធ្វើជា public)។ ផ្ញើសារក្នុង group ហើយមើល log `pollTelegram` ក្នុង Executions៖ `មិនឆ្លើយ: សារមកពី chat …` បង្ហាញលេខថ្មី → ដាក់ក្នុង Script Properties `CHAT_ID` |
| App មិនប្តូរ ក្រោយ merge ក្នុង GitHub | Deploy ស្វ័យប្រវត្តិបរាជ័យ (មើលផ្ទាំង **Actions**) ឬមិនទាន់មាន secret (ជំហាន ៣.៤)។ Deploy ដោយដៃតាមជំហាន ៣.៣ |
| `firebase: command not found` | មិនទាន់ដំឡើង Firebase CLI (ជំហាន ៣.២) ឬត្រូវបិទ Terminal ហើយបើកថ្មី |
| មិនទទួលសារ ១៨:០០ | ពិនិត្យ trigger `checkReminders` និង `CHAT_ID`; មើល **Executions** រក error |
| ទូរសព្ទនៅបង្ហាញកំណែចាស់ | ភ្លេចដំឡើង `VERSION` ក្នុង `sw.js`; ឬបិទ app ហើយបើកម្តងទៀត |
| ភ្ជាប់លិខិតអញ្ជើញមិនបាន | ឯកសារធំជាង ៥ MB ឬមិនមែនរូបថត/PDF; ឬមិនទាន់អនុញ្ញាត Google Drive (រត់ `installTrigger` ម្តងទៀត ហើយ Allow) |
| ទិន្នន័យបាត់ | ស្តារពីផ្ទាំង «បានលុប» ក្នុង app (ម្ចាស់ ឬជំនួយការ) ឬពីច្បាប់ចម្លងប្រចាំសប្តាហ៍ក្នុង Google Drive |
