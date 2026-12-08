# ការដំឡើង «កាលវិភាគ» សម្រាប់អ្នកចាប់ផ្តើមដំបូង

> សៀវភៅនេះនាំអ្នកដំឡើង app «កាលវិភាគ» ពីសូន្យ ម្តងមួយជំហាន សម្រាប់អ្នកមិនចេះកូដ។ ច្បាប់ដើមជា [Claude Docs](https://claude.ai/artifact/BJEEa23mtjnbYKAhkmiqR6)។ ការណែនាំលម្អិតបច្ចេកទេស៖ [INSTALL.md](INSTALL.md)។
> រូបក្នុងសៀវភៅនេះជា **រូបគំនូរសាមញ្ញ** (មិនមែនរូបអេក្រង់ពិត) ដើម្បីបង្ហាញកន្លែងត្រូវចុច ហើយទិន្នន័យទាំងអស់ (token, លេខ group, តំណ) ជាគំរូ។ ទីតាំងប៊ូតុងពិតអាចខុសបន្តិច ពេល Google ឬ Telegram ប្តូររូបរាង។

## មុននឹងចាប់ផ្តើម

ឯកសារនេះនាំអ្នកដំឡើង app «កាលវិភាគ» ពីសូន្យ រហូតដល់ប្រើបានលើទូរសព្ទ ដោយមិនចាំបាច់ចេះសរសេរកូដ។ ធ្វើតាមលំដាប់ជំហាន ១ ដល់ ៦ កុំរំលង ហើយគូសធីកនៅ «បញ្ជីពិនិត្យចុងក្រោយ» ពេលរួច។ ចំណាយពេលប្រហែល ២ ទៅ ៣ ម៉ោង ហើយ **ឥតគិតថ្លៃទាំងស្រុង**។

**ក្រោយដំឡើងរួច អ្នកនឹងមាន៖**

- គេហទំព័រ app ផ្ទាល់ខ្លួន (ឧ. `https://ឈ្មោះ-project.web.app`) ដែលដំឡើងលើទូរសព្ទដូច app ធម្មតាបាន
- តារាង Google Sheet ដែលរក្សាទុកកម្មវិធី និងអ្នកប្រើទាំងអស់
- Telegram bot ដែលផ្ញើកាលវិភាគចូល group និងរំលឹកមុនកម្មវិធី
- គណនីម្ចាស់ និងគណនីជំនួយការ ២-៣ នាក់

**អ្វីដែលត្រូវមានជាមុន៖**

| ត្រូវការ | សម្រាប់ | ចំណាំ |
| --- | --- | --- |
| គណនី Gmail ផ្ទាល់ខ្លួន | Google Sheet, Apps Script, Firebase | គណនីស្ថាប័ន (Google Workspace) ខ្លះមិនអនុញ្ញាត «Anyone» — ប្រើ Gmail ផ្ទាល់ខ្លួនល្អជាង |
| គណនី Telegram | បង្កើត bot និង group | ប្រើលើទូរសព្ទ ឬកុំព្យូទ័រក៏បាន |
| កុំព្យូទ័រ Mac ឬ Windows | ដាក់ app ឡើងអ៊ីនធឺណិត | ត្រូវភ្ជាប់អ៊ីនធឺណិត |
| ទូរសព្ទ iPhone ឬ Android | សាកប្រើ app | — |
| ក្រដាស និងប៊ិច (ឬឯកសារកត់ចំណាំ) | កត់ព័ត៌មានសំខាន់ៗ ៤ យ៉ាង | មើលតារាងខាងក្រោម |

**ព័ត៌មានដែលអ្នកត្រូវកត់ទុកពេលដំឡើង** (រក្សាទុកកន្លែងសុវត្ថិភាព កុំផ្ញើក្នុង group ឬបង្ហោះលើអ៊ីនធឺណិត)៖

| ព័ត៌មាន | បានពីជំហាន | រាងវា |
| --- | --- | --- |
| តំណ Web App | ២.៤ | ចាប់ផ្តើម `https://script.google.com/macros/s/` បញ្ចប់ `/exec` |
| Bot token | ៣.១ | `123456789:AAH…` (សម្ងាត់បំផុត) |
| លេខ group (CHAT_ID) | ៣.៥ | `-100…` មានសញ្ញាដក |
| ឈ្មោះ Firebase project | ៤.១ | ឧ. `kalvipheak-2027` |

app មានបួនផ្នែកដែលធ្វើការរួមគ្នា ដូចរូបខាងក្រោម។ ជំហាននីមួយៗក្នុងឯកសារនេះ រៀបចំផ្នែកមួយ។

![ផ្នែកទាំងបួនរបស់ app និងជំហានដែលដំឡើង](docs/setup/f00-overview.png)

app លើទូរសព្ទនិយាយជាមួយ server តាមតំណ `/exec` ហើយ server តែមួយគត់អានសរសេរ Sheet និងផ្ញើសារ Telegram។

## ពាក្យដែលត្រូវស្គាល់

ពាក្យទាំងនេះលេចឡើងញឹកញាប់ក្នុងជំហាន។ មិនចាំបាច់ចាំទាំងអស់ទេ ត្រឡប់មកមើលវិញពេលជួប។

| ពាក្យ | មានន័យថា |
| --- | --- |
| Google Sheet | តារាងលើអ៊ីនធឺណិតរបស់ Google (ដូច Excel)។ ទិន្នន័យទាំងអស់របស់ app នៅទីនេះ |
| Apps Script | កន្លែងសរសេរកូដដែលភ្ជាប់ជាមួយ Sheet។ វាជា «server» ដែល app សួរទិន្នន័យ |
| `Code.gs` | ឯកសារកូដ server ដែលអ្នកចម្លងទៅដាក់ក្នុង Apps Script |
| `index.html` | ឯកសារ app ខ្លួនឯង (ផ្ទាំងដែលអ្នកប្រើឃើញលើទូរសព្ទ) |
| Deploy | «បោះពុម្ពផ្សាយ» កូដឱ្យដំណើរការលើអ៊ីនធឺណិត |
| Web App URL (តំណ `/exec`) | អាសយដ្ឋានរបស់ server ដែល app ប្រើដើម្បីភ្ជាប់ |
| Run (▶) | ប៊ូតុងក្នុង Apps Script ដើម្បីរត់មុខងារមួយ (ឧ. `setup`) ម្តង |
| Trigger | ការកំណត់ឱ្យ Apps Script រត់មុខងារដោយខ្លួនឯងតាមពេល (ឧ. រាល់ ១ នាទី) |
| Script Properties | ថតសម្ងាត់ក្នុង Apps Script សម្រាប់ទុក token និងលេខ group |
| Bot | គណនី Telegram ស្វ័យប្រវត្តិ ដែលផ្ញើសារជំនួសអ្នក |
| Token | ពាក្យសម្ងាត់របស់ bot។ អ្នកណាមាន token អាចបញ្ជា bot បាន |
| CHAT_ID | លេខសម្គាល់ group Telegram |
| Firebase Hosting | សេវាឥតគិតថ្លៃរបស់ Google ដែលដាក់ app ឱ្យបើកបានពីអ៊ីនធឺណិត |
| Terminal | កម្មវិធីក្នុងកុំព្យូទ័រសម្រាប់វាយពាក្យបញ្ជា (Mac៖ Terminal · Windows៖ PowerShell) |
| Node.js | កម្មវិធីដែលត្រូវការ ដើម្បីដំឡើងឧបករណ៍ Firebase |
| PWA | app ដែលដំឡើងពីគេហទំព័រ ដោយមិនចាំបាច់ App Store ឬ Play Store |

**វាយពាក្យបញ្ជាក្នុង Terminal៖** ចម្លងពាក្យបញ្ជាពីឯកសារនេះ បិទភ្ជាប់ក្នុង Terminal (Mac៖ ⌘V · Windows៖ ចុចកណ្តុរស្តាំ) រួចចុច **Enter**។ រង់ចាំរហូតឃើញបន្ទាត់ថ្មីសម្រាប់វាយ មុនវាយពាក្យបញ្ជាបន្ទាប់។

## ជំហាន ១៖ ទាញឯកសារ app មកកុំព្យូទ័រ

ជំហាននេះយកឯកសារ app ទាំងអស់មកដាក់ក្នុង folder មួយលើកុំព្យូទ័រ ហើយដំឡើងកម្មវិធីកែអត្ថបទមួយ។

### ១.១ ទាញឯកសារ

1. បើក browser (Chrome ឬ Safari) ចូល [github.com/sophanithly89/kalvipheak](https://github.com/sophanithly89/kalvipheak)
2. ចុចប៊ូតុងពណ៌បៃតង **Code** (ខាងលើស្តាំនៃបញ្ជីឯកសារ)
3. ចុច **Download ZIP**។ ឯកសារ `kalvipheak-main.zip` ទៅ folder **Downloads**
4. ចុចពីរដងលើ `kalvipheak-main.zip` ដើម្បីពន្លា (Windows៖ ចុចស្តាំ → **Extract All** → **Extract**)
5. អូស folder `kalvipheak-main` ទៅដាក់លើ **Desktop** ដើម្បីងាយរក

ក្នុង folder នោះ ត្រូវឃើញឯកសារ `index.html`, `Code.gs`, `sw.js`, `manifest.json`, `firebase.json`, `.firebaserc` និង folder `icons`។

> **ឯកសារដែលផ្តើមដោយចំណុច (`.firebaserc`) ត្រូវបានលាក់។** Mac៖ ក្នុង Finder ចុច ⌘ Shift . (ចំណុច) ដើម្បីបង្ហាញ។ Windows៖ ក្នុង File Explorer ចុច **View → Show → Hidden items**។

![ទាញឯកសារពី GitHub](docs/setup/f01-zip.png)

### ១.២ ដំឡើងកម្មវិធីកែអត្ថបទ

អ្នកនឹងត្រូវកែឯកសារ ២ (`index.html` និង `.firebaserc`) ដោយប្តូរតែអត្ថបទមួយបន្ទាត់។

1. ទាញ និងដំឡើង **Visual Studio Code** (ឥតគិតថ្លៃ) ពី [code.visualstudio.com](https://code.visualstudio.com)
2. បើក VS Code → **File → Open Folder** → ជ្រើស folder `kalvipheak-main` លើ Desktop
3. បើវាសួរ «Do you trust the authors…» ចុច **Yes, I trust the authors**

> **កុំកែដោយ Word ឬ TextEdit** ព្រោះវាអាចប្តូរសញ្ញា `"` ជា `“ ”` ហើយ app នឹងខូច។ Windows អាចប្រើ Notepad ជំនួស VS Code ក៏បាន។

## ជំហាន ២៖ Google Sheet និង Apps Script (server)

ជំហាននេះបង្កើតកន្លែងរក្សាទិន្នន័យ និង server ហើយទទួលបាន **តំណ Web App**។ ធ្វើលើកុំព្យូទ័រ ក្នុង Chrome ដែលចូលគណនី Gmail រួចហើយ។

### ២.១ បង្កើត Google Sheet

1. ចូល [sheets.google.com](https://sheets.google.com)
2. ចុច **Blank spreadsheet** (ប្រអប់ ＋ ទទេ)
3. ចុចលើពាក្យ «Untitled spreadsheet» ខាងលើឆ្វេង វាយឈ្មោះ **កាលវិភាគ** រួចចុច Enter

### ២.២ ដាក់កូដ server

1. ក្នុង Sheet ចុចម៉ឺនុយ **Extensions → Apps Script**។ ផ្ទាំងថ្មីបើកឡើង មានកូដគំរូ `function myFunction() { }`
2. ចុចក្នុងកូដ ចុច ⌘A (Windows៖ Ctrl+A) រួចចុច Delete ដើម្បីលុបកូដគំរូទាំងអស់
3. ក្នុង VS Code បើក `Code.gs` ចុច ⌘A បន្ទាប់មក ⌘C (Windows៖ Ctrl+A, Ctrl+C) ដើម្បីចម្លងទាំងអស់
4. ត្រឡប់ទៅ Apps Script ចុចក្នុងប្រអប់កូដ ហើយចុច ⌘V (Windows៖ Ctrl+V)
5. ចុចរូបថាស **Save** (ឬ ⌘S / Ctrl+S)
6. ចុចលើ «Untitled project» ខាងលើ វាយឈ្មោះ **កាលវិភាគ** → **Rename**
7. ចុច ⚙️ **Project Settings** (របារខាងឆ្វេង) → **Time zone** ជ្រើស **(GMT+07:00) Bangkok** (ម៉ោងដូចកម្ពុជា)

![បើក Apps Script ពី Sheet](docs/setup/f02-sheets.png)
![Apps Script៖ Save, ជ្រើសមុខងារ, Run](docs/setup/f03-editor.png)

### ២.៣ រត់ `setup` ដើម្បីបង្កើតតារាង

1. ចុចរូប `< >` **Editor** (របារខាងឆ្វេង) ដើម្បីត្រឡប់ទៅកូដ
2. នៅរបារខាងលើកូដ មានប្រអប់បញ្ជីមុខងារ (ក្បែរ ▶ Run និង Debug)។ ចុចវា ហើយជ្រើស **setup**
3. ចុច **▶ Run**
4. ផ្ទាំង «Authorization required» លេចឡើង។ ធ្វើតាមលំដាប់៖
   1. ចុច **Review permissions**
   2. ជ្រើសគណនី Gmail របស់អ្នក
   3. ឃើញ «Google hasn't verified this app» → ចុច **Advanced** (អក្សរតូចខាងក្រោមឆ្វេង) → **Go to កាលវិភាគ (unsafe)**។ នេះមិនមែនជាគ្រោះថ្នាក់ទេ ព្រោះវាជាកូដក្នុងគណនីរបស់អ្នកផ្ទាល់
   4. ចុច **Select all** (បើមាន) រួចចុច **Allow**
5. រង់ចាំរហូត Execution log ខាងក្រោមបង្ហាញ «Execution completed»
6. ត្រឡប់ទៅផ្ទាំង Sheet។ ខាងក្រោមមានផ្ទាំងថ្មី **Events**, **Users** និង **Holidays**
7. ចុចផ្ទាំង **Users**។ ជួរទី ២ ជាម្ចាស់ដំបូង មានឈ្មោះអ្នកប្រើ `admin` (ពាក្យសម្ងាត់ដំបូងក៏ជា `admin` ដែរ — app នឹងឱ្យប្តូរពេលចូលលើកដំបូងក្នុងជំហាន ៥)។ កុំកែជួរនេះ

> កុំកែ ឬលុបជួរក្បាល (ជួរទី ១) នៃផ្ទាំងណាមួយ។ app ពឹងលើលំដាប់ជួរទាំងនោះ។

![អនុញ្ញាតលើកដំបូង](docs/setup/f04-auth.png)

### ២.៤ Deploy ជា Web App ដើម្បីបានតំណ `/exec`

1. ក្នុង Apps Script ចុចប៊ូតុងខៀវ **Deploy** (ខាងលើស្តាំ) → **New deployment**
2. ចុចរូប ⚙️ ក្បែរ «Select type» → ជ្រើស **Web app**
3. បំពេញ៖
   - **Description**៖ `v1`
   - **Execute as**៖ **Me (អ៊ីមែលរបស់អ្នក)**
   - **Who has access**៖ **Anyone** (មិនមែន «Anyone with Google account»)
4. ចុច **Deploy**។ បើសុំសិទ្ធិម្តងទៀត ធ្វើដូចជំហាន ២.៣ ចំណុច ៤
5. ផ្ទាំងបង្ហាញ **Web app URL** ដែលបញ្ចប់ដោយ `/exec`។ ចុច **Copy** ហើយបិទភ្ជាប់ទុកក្នុងឯកសារកត់ចំណាំ
6. ចុច **Done**

> បើមិនឃើញជម្រើស **Anyone** មានន័យថាអ្នកប្រើគណនីស្ថាប័ន។ សូមធ្វើជំហាន ២ ទាំងមូលឡើងវិញដោយគណនី Gmail ផ្ទាល់ខ្លួន។

![Deploy ជា Web App](docs/setup/f05-deploy.png)

### ២.៥ ដាក់តំណ `/exec` ក្នុង app

1. ក្នុង VS Code បើក `index.html`
2. ចុច ⌘F (Windows៖ Ctrl+F) វាយ `var API=` ដើម្បីរកបន្ទាត់ដែលមានរាង `var API="https://script.google.com/macros/s/…/exec";`
3. ជ្រើសតែតំណ **ក្នុងសញ្ញា `" "`** (កុំជ្រើសសញ្ញា `"` ទាំងពីរ) ហើយបិទភ្ជាប់តំណ `/exec` របស់អ្នកជំនួស
4. រក្សាទុក (⌘S / Ctrl+S)

លទ្ធផលត្រូវមានរាង `var API="https://script.google.com/macros/s/AKfy…/exec";` — មានសញ្ញា `"` ទាំងសងខាង និង `;` នៅចុង។

> តំណ `/exec` មិនមែនជាសម្ងាត់ទេ ព្រោះគ្រប់សំណើត្រូវការកូដចូលត្រឹមត្រូវ។

![ដាក់តំណ /exec ក្នុង index.html](docs/setup/f06-api.png)

## ជំហាន ៣៖ Telegram bot និង group

ជំហាននេះបង្កើត bot ដែលផ្ញើកាលវិភាគចូល group ហើយភ្ជាប់វាទៅ Apps Script។ ជំហាន ៣.១–៣.២ ធ្វើក្នុង Telegram (ទូរសព្ទក៏បាន) ហើយ ៣.៣–៣.៧ ធ្វើក្នុង Apps Script លើកុំព្យូទ័រ។

### ៣.១ បង្កើត bot

1. ក្នុង Telegram ចុចប្រអប់ស្វែងរក វាយ **@BotFather** ហើយជ្រើសគណនីដែលមានសញ្ញាធីកពណ៌ខៀវ
2. ចុច **Start**
3. ផ្ញើ `/newbot`
4. BotFather សួរឈ្មោះ៖ វាយឈ្មោះបង្ហាញ ឧ. `កាលវិភាគ`
5. BotFather សួរ username៖ វាយឈ្មោះជាអក្សរឡាតាំង ដែលបញ្ចប់ដោយ `bot` ឧ. `kalvipheak2027_bot`។ បើគេប្រើរួចហើយ សាកឈ្មោះផ្សេង
6. BotFather ផ្ញើសារ «Done!» មានបន្ទាត់ token រាង `123456789:AAH…`។ ចុចលើ token ដើម្បីចម្លង ហើយ **រក្សាវាជាសម្ងាត់**

> token ជាសោបញ្ជា bot។ កុំផ្ញើក្នុង group កុំថតអេក្រង់ចែករំលែក។ បើលេចធ្លាយ ផ្ញើ `/revoke` ទៅ BotFather ដើម្បីបាន token ថ្មី។

![បង្កើត bot ជាមួយ BotFather](docs/setup/f07-botfather.png)

### ៣.២ បង្កើត group ហើយដាក់ bot ជា admin

1. ក្នុង Telegram បង្កើត **New Group** ឈ្មោះ ឧ. **កម្មវិធីប្រចាំថ្ងៃ** ហើយបន្ថែមសមាជិក
2. បើក group → ចុចឈ្មោះ group ខាងលើ → **Add members** → ស្វែងរក username bot (ឧ. `@kalvipheak2027_bot`) → **Add**
3. ចុចឈ្មោះ group → **Edit** (រូបខ្មៅដៃ) → **Administrators** → **Add Admin** → ជ្រើស bot → **Save** (ឬ Done)

> bot ត្រូវតែជា admin ទើបអានពាក្យបញ្ជាខ្មែរដូចជា «ថ្ងៃនេះ» បាន។

![ធ្វើឱ្យ bot ជា admin](docs/setup/f08-admin.png)

### ៣.៣ ដាក់ token ក្នុង Script Properties

1. ក្នុង Apps Script ចុច ⚙️ **Project Settings**
2. រំកិលចុះក្រោមបំផុត រក **Script Properties** → ចុច **Add script property**
3. ប្រអប់ **Property**៖ វាយ `BOT_TOKEN` (អក្សរធំទាំងអស់ គ្មាន space)
4. ប្រអប់ **Value**៖ បិទភ្ជាប់ token ពី BotFather
5. ចុច **Save script properties**

![Script Properties](docs/setup/f09-props.png)

### ៣.៤ រត់ `installTrigger` ដើម្បីឱ្យ bot ដំណើរការស្វ័យប្រវត្តិ

1. ចុច `< >` **Editor** → ក្នុងបញ្ជីមុខងារ ជ្រើស **installTrigger** → **▶ Run**
2. បើ Google សុំសិទ្ធិថ្មី (Google Drive, ភ្ជាប់សេវាខាងក្រៅ) ធ្វើដូចជំហាន ២.៣ ចំណុច ៤ ហើយចុច **Allow**
3. ពិនិត្យ៖ ចុចរូបនាឡិកា ⏰ **Triggers** (របារខាងឆ្វេង) ត្រូវឃើញ ៣ ជួរ៖ `pollTelegram`, `checkReminders`, `backupSheet`

### ៣.៥ រកលេខ group (CHAT_ID)

1. ក្នុង group ផ្ញើសារ `សួស្តី`
2. រង់ចាំ ២ នាទី
3. ក្នុង Apps Script ចុច ☰ **Executions** (របារខាងឆ្វេង) → ចុចជួរ `pollTelegram` ខាងលើបំផុត (ថ្មីបំផុត) ដែលមានរយៈពេលវែងជាងគេ
4. ក្នុង log រកបន្ទាត់ `សារ: chat -100xxxxxxxxxx «សួស្តី»`។ លេខ `-100…` (រួមទាំងសញ្ញា `-`) គឺ **CHAT_ID**
5. ទៅ ⚙️ **Project Settings → Script Properties** → **Edit script properties** → **Add script property** → Property `CHAT_ID`, Value លេខនោះ → **Save script properties**

> មិនឃើញបន្ទាត់ «សារ: chat» ទេ? ផ្ញើសារម្តងទៀតក្នុង group ហើយមើលជួរ `pollTelegram` ថ្មីៗ ពីរបីជួរ។ ពិនិត្យថា `BOT_TOKEN` ត្រឹមត្រូវ និង bot ជា admin។

![Triggers និងរក CHAT_ID ក្នុង Executions](docs/setup/f10-logs.png)

### ៣.៦ រត់ `setupBot` ដើម្បីដាក់ម៉ឺនុយ

1. ក្នុង Editor ជ្រើស **setupBot** → **▶ Run**
2. ក្នុង group នឹងឃើញប៊ូតុងខ្មែរ (ថ្ងៃនេះ, ថ្ងៃស្អែក, សប្តាហ៍នេះ…) ខាងក្រោមប្រអប់វាយសារ

### ៣.៧ សាកល្បង bot

1. ក្នុង Editor ជ្រើស **testTelegram** → **▶ Run**
2. Execution log ខាងក្រោមត្រូវបង្ហាញ `BOT_TOKEN: ត្រឹមត្រូវ`, `webhook: គ្មាន ✓`, `triggers: …` ទាំងបី និង `ផ្ញើសារសាកល្បង: បាន ✓`
3. ក្នុង group ត្រូវឃើញសារ «✅ សាកល្បងការភ្ជាប់ Telegram ពីកាលវិភាគ»
4. វាយ `ថ្ងៃនេះ` ក្នុង group។ ក្នុងរយៈពេល ១ នាទី bot ត្រូវឆ្លើយសារ «📅 កម្មវិធីថ្ងៃនេះ»

![លទ្ធផល testTelegram និងសារក្នុង group](docs/setup/f11-test.png)

### ៣.៨ លេខ chat ផ្ទាល់ខ្លួនរបស់ម្ចាស់ (ណែនាំ)

លេខនេះឱ្យ bot ផ្ញើសារព្រមានឯកជនមកម្ចាស់ពេលមានបញ្ហា និងឱ្យម្ចាស់ផ្ញើបញ្ជីថ្ងៃឈប់សម្រាកទៅ bot បាន។

1. ក្នុង Telegram ស្វែងរក bot របស់អ្នក → **Start** → ផ្ញើសារអ្វីមួយ
2. ក្នុង ១ នាទី bot ឆ្លើយ «id chat របស់អ្នក៖ 123456789»
3. ដាក់ក្នុង Script Properties៖ Property `OWNER_CHAT_ID`, Value លេខនោះ → **Save script properties**

## ជំហាន ៤៖ ដាក់ app ឡើងអ៊ីនធឺណិតដោយ Firebase

ជំហាននេះដាក់ `index.html` ឡើងអ៊ីនធឺណិត ហើយទទួលបានតំណ app `https://<ឈ្មោះ>.web.app`។ ធ្វើម្តងគត់លើកុំព្យូទ័រនេះ។

### ៤.១ បង្កើត Firebase project

1. ចូល [console.firebase.google.com](https://console.firebase.google.com) ដោយគណនី Gmail ដដែល
2. ចុច **Create a project** (ឬ Get started)
3. វាយឈ្មោះ ឧ. `kalvipheak-2027`។ ពិនិត្យអក្សរតូចខាងក្រោមឈ្មោះ ជា **Project ID** (អាចមានលេខបន្ថែម)។ **កត់ Project ID ទុក** — តំណ app នឹងជា `https://<Project ID>.web.app`
4. ធីកយល់ព្រមលក្ខខណ្ឌ → **Continue**
5. បិទ **Google Analytics** (មិនចាំបាច់) → **Create project** → រង់ចាំ → **Continue**

> ប្រើគម្រោង **Spark** (ឥតគិតថ្លៃ) ដែលជាគម្រោងដើម។ មិនចាំបាច់ដាក់កាតធនាគារទេ ហើយកុំចុច «Upgrade»។

![បង្កើត Firebase project ហើយកត់ Project ID](docs/setup/f12-firebase.png)

### ៤.២ ដំឡើង Node.js

1. ចូល [nodejs.org](https://nodejs.org) → ចុចប៊ូតុង **LTS** ដើម្បីទាញ
2. បើកឯកសារដែលទាញ (Mac៖ `.pkg` · Windows៖ `.msi`) ហើយចុច **Continue / Next** រហូត **Install** និង **Finish**

### ៤.៣ បើក Terminal

- **Mac**៖ ចុច ⌘ Space វាយ `Terminal` រួចចុច Enter
- **Windows**៖ ចុច **Start** វាយ `PowerShell` រួចចុច Enter

ពិនិត្យថា Node.js ដំឡើងរួច៖ វាយ `node -v` រួច Enter។ ត្រូវឃើញលេខកំណែ ឧ. `v22.12.0`។ បើឃើញ «command not found» បិទ Terminal ហើយបើកថ្មី។

### ៤.៤ ដំឡើង Firebase CLI ហើយចូលគណនី

1. វាយ៖

   ```bash
   npm install -g firebase-tools
   ```
   - **Mac** ឃើញ `EACCES: permission denied`៖ វាយ `sudo npm install -g firebase-tools` រួចវាយពាក្យសម្ងាត់ Mac (អក្សរមិនបង្ហាញពេលវាយ នោះធម្មតា) ហើយ Enter
   - **Windows** ឃើញ `running scripts is disabled`៖ វាយ `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` រួចវាយ `Y` ហើយសាកម្តងទៀត
2. វាយ៖

   ```bash
   firebase login
   ```

   វាសួរ «Allow Firebase to collect…» វាយ `n` រួច Enter។ browser បើកឡើង → ជ្រើសគណនី Gmail ដដែល → **Allow**។ Terminal បង្ហាញ `Success! Logged in as …`

### ៤.៥ ប្តូរឈ្មោះ project ក្នុង `.firebaserc`

1. ក្នុង VS Code បើក `.firebaserc`
2. ប្តូរ `kalvipheak-2026` ជា Project ID របស់អ្នក (ទុកសញ្ញា `"` នៅដដែល)។ លទ្ធផល៖ `"default": "kalvipheak-2027"`
3. រក្សាទុក

![.firebaserc](docs/setup/f14-firebaserc.png)

### ៤.៦ ដាក់ app ឡើង (deploy)

1. ក្នុង Terminal វាយ `cd` និង space មួយ (កុំទាន់ចុច Enter)
2. អូស folder `kalvipheak-main` ពី Desktop ទម្លាក់ចូលផ្ទាំង Terminal — ផ្លូវ folder នឹងលេចឡើង — រួចចុច Enter
3. វាយ (ប្តូរ `kalvipheak-2027` ជា Project ID របស់អ្នក)៖

   ```bash
   firebase deploy --only hosting --project kalvipheak-2027
   ```
4. រង់ចាំរហូតឃើញ `✔ Deploy complete!` និង `Hosting URL: https://kalvipheak-2027.web.app`
5. បើកតំណនោះក្នុង browser។ ត្រូវឃើញទំព័រចូលមានរូបប្រតិទិន និងពាក្យ «កាលវិភាគ»

> បើឃើញ `Error: Failed to get Firebase project` ពិនិត្យថា Project ID សរសេរត្រឹមត្រូវ ហើយ `firebase login` ប្រើគណនីដដែលនឹងជំហាន ៤.១។

![ពាក្យបញ្ជាក្នុង Terminal តាមលំដាប់](docs/setup/f13-terminal.png)

### ៤.៧ ប្រាប់ server ពីតំណ app ថ្មី

តំណនេះប្រើក្នុងប៊ូតុង «✏️ កែក្នុង app» ដែល bot ផ្ញើមកម្ចាស់។

1. ក្នុង Apps Script ចុច ⌘F (Ctrl+F) រក `APP_URL`
2. ប្តូរ `https://kalvipheak-2026.web.app` ជាតំណ app របស់អ្នក → **Save**
3. **Deploy → Manage deployments** → ចុចរូបខ្មៅដៃ ✏️ → **Version** ជ្រើស **New version** → **Deploy**

> **កុំចុច «New deployment»** ពេលកែកូដ server។ វាបង្កើតតំណ `/exec` ថ្មី ហើយ app នឹងភ្ជាប់មិនបាន។

## ជំហាន ៥៖ ចូល app លើកដំបូង និងបន្ថែមអ្នកប្រើ

ម្ចាស់ចូលលើកដំបូងដោយ `admin` / `admin` ហើយ app ឱ្យប្តូរពាក្យសម្ងាត់ភ្លាម។ បន្ទាប់មកកំណត់ឈ្មោះ និង username ផ្ទាល់ខ្លួន ហើយបង្កើតគណនីជំនួយការ។

### ៥.១ ម្ចាស់ចូលលើកដំបូង

1. បើកតំណ app (ឧ. `https://kalvipheak-2027.web.app`)
2. ប្រអប់ **ឈ្មោះអ្នកប្រើ**៖ `admin`
3. ប្រអប់ **ពាក្យសម្ងាត់**៖ `admin`
4. ចុច **ចូល**។ App បង្ហាញសន្លឹក **«សូមប្តូរពាក្យសម្ងាត់»** ភ្លាម។ សន្លឹកនេះបិទមិនបាន ហើយប្រើ app មិនបានរហូតប្តូររួច
5. វាយ **ពាក្យសម្ងាត់ថ្មី** (យ៉ាងតិច ៦ តួ ហើយខុសពី `admin`) ពីរដង រួចចុច **ប្តូរពាក្យសម្ងាត់**។ ត្រូវឃើញផ្ទាំង «កាលវិភាគ» ទទេ។ **កត់ពាក្យសម្ងាត់ថ្មីនេះទុកកន្លែងសុវត្ថិភាព**

> មនុស្សគ្រប់គ្នាដឹង `admin` / `admin` (សៀវភៅនេះជាសាធារណៈ) ដូច្នេះត្រូវចូល និងប្តូរពាក្យសម្ងាត់ **ភ្លាមៗក្រោយដំឡើង**។ ប្តូររួច `admin` / `admin` លែងចូលបានទៀត។ បើបិទ app មុនប្តូរ ពេលបើកវិញ app សួរពាក្យសម្ងាត់បច្ចុប្បន្ន (`admin`) និងពាក្យសម្ងាត់ថ្មីម្តងទៀត។

![ទំព័រចូល](docs/img/01-login.png)
![សូមប្តូរពាក្យសម្ងាត់ (ចូលលើកដំបូង)](docs/img/25-first-login.png)

### ៥.២ ដាក់ឈ្មោះ និង username ផ្ទាល់ខ្លួនឱ្យម្ចាស់

1. ចុច **ការកំណត់** (ម៉ឺនុយខាងក្រោម ស្តាំបំផុត) → **គណនី**
2. ចុច **កែ** លើជួរដែលមានពាក្យ «(អ្នក)» និង «ម្ចាស់»
3. បំពេញ៖
   - **ឈ្មោះបង្ហាញ**៖ ឈ្មោះពេញ (បង្ហាញខាងលើ app)
   - **ឈ្មោះអ្នកប្រើ**៖ ជំនួស `admin` ដោយឈ្មោះផ្ទាល់ខ្លួន — អក្សរឡាតាំងតូច លេខ ឬ `. _ -` ចន្លោះ ៣–៣០ តួ (ឧ. `sokha`)
   - **ពាក្យសម្ងាត់**៖ ទុកទទេ (= រក្សាពាក្យសម្ងាត់ដែលទើបប្តូរក្នុង ៥.១)
4. ចុច **រក្សាទុក**
5. ចុច **បិទ** → **ចាកចេញ** → **ចាកចេញ** ហើយចូលវិញដោយ username/password ថ្មី ដើម្បីប្រាកដថាដើរ

### ៥.៣ បង្កើតគណនីជំនួយការ

1. **ការកំណត់ → គណនី → ＋ បន្ថែមអ្នកប្រើថ្មី**
2. បំពេញ ឈ្មោះបង្ហាញ ឈ្មោះអ្នកប្រើ និងពាក្យសម្ងាត់របស់ជំនួយការ
3. ទុកប្រអប់ «👑 ម្ចាស់» **មិនធីក** (ជំនួយការ)
4. ចុច **បន្ថែមអ្នកប្រើ**
5. ប្រាប់ username/password ដល់ជំនួយការផ្ទាល់ (កុំផ្ញើក្នុង group)។ ជំនួយការអាចប្តូរពាក្យសម្ងាត់ខ្លួនឯងពេលក្រោយ (ការកំណត់ → ប្តូរពាក្យសម្ងាត់)
6. ធ្វើដដែលសម្រាប់ជំនួយការម្នាក់ៗ

> **កុំចែករំលែក Google Sheet ទៅជំនួយការ។** អ្នកណាកែ Sheet បាន ឃើញកម្មវិធីសម្ងាត់ និង bot token។ ជំនួយការត្រូវប្រើតែ app ប៉ុណ្ណោះ។

![បញ្ជីគណនី](docs/img/10-users.png)
![បន្ថែមអ្នកប្រើថ្មី](docs/img/11-user-add.png)

### ៥.៤ ការកំណត់ផ្សេងទៀត (មិនបង្ខំ)

- **ការកំណត់ → រូបរាង**៖ តាមប្រព័ន្ធ / ស្រាល / ងងឹត
- **ការកំណត់ → ភាសា**៖ ខ្មែរ / English
- **ការកំណត់ → ថ្ងៃឈប់សម្រាកបុណ្យជាតិ**៖ បញ្ចូលថ្ងៃឈប់សម្រាកឆ្នាំនេះតាមប្រកាសរាជរដ្ឋាភិបាល (មើលសៀវភៅណែនាំប្រើប្រាស់)

សាកបន្ថែមកម្មវិធីមួយដោយចុច **＋** កណ្តាលម៉ឺនុយខាងក្រោម បំពេញ កម្មវត្ថុ ថ្ងៃ ម៉ោង រួចចុច **រក្សាទុក**។ ក្រោយមកវាយ `ទាំងអស់` ក្នុង group ត្រូវឃើញកម្មវិធីនោះ។

![ការកំណត់](docs/img/09-account.png)

## ជំហាន ៦៖ ដំឡើង app លើទូរសព្ទ

app ដំឡើងពីគេហទំព័រផ្ទាល់ មិនចាំបាច់ App Store ឬ Play Store។ អ្នកប្រើម្នាក់ៗធ្វើម្តងលើទូរសព្ទខ្លួន។

### iPhone / iPad

1. បើក **Safari** (ត្រូវតែ Safari មិនមែន Chrome) → ចូលតំណ app
2. ចុចប៊ូតុង **Share** (ការ៉េមានព្រួញឡើងលើ) ខាងក្រោម
3. រំកិលចុះ → ចុច **Add to Home Screen**
4. ចុច **Add**។ រូបតំណាង «កាលវិភាគ» នៅលើអេក្រង់ដើម

### Android

1. បើក **Chrome** → ចូលតំណ app
2. ចុច **⋮** (ខាងលើស្តាំ)
3. ចុច **Install app** ឬ **Add to Home screen**
4. ចុច **Install**

![ដំឡើងលើទូរសព្ទ](docs/setup/f15-phones.png)

### ក្រោយដំឡើង

- បើក app ពីរូបតំណាង ហើយចូលដោយ username/password។ app ចងចាំការចូល មិនចាំបាច់ចូលរាល់ពេលទេ
- គ្មានអ៊ីនធឺណិត app នៅតែបើកបាន ហើយបង្ហាញទិន្នន័យចុងក្រោយ
- ចូល group Telegram ដើម្បីទទួលសាររំលឹក

## បញ្ជីពិនិត្យចុងក្រោយ

ធីកម្តងមួយៗ។ បើធីកបានទាំងអស់ ការដំឡើងរួចរាល់។

- [ ] Sheet មានផ្ទាំង Events, Users និង Holidays (ជំហាន ២.៣)
- [ ] Web App: Execute as **Me**, Who has access **Anyone** (ជំហាន ២.៤)
- [ ] តំណ `/exec` របស់អ្នកនៅក្នុង `var API` នៃ `index.html` (ជំហាន ២.៥)
- [ ] Script Properties មាន `BOT_TOKEN` និង `CHAT_ID` (ជំហាន ៣.៣, ៣.៥)
- [ ] Triggers មាន ៣៖ `pollTelegram`, `checkReminders`, `backupSheet` (ជំហាន ៣.៤)
- [ ] `testTelegram` ផ្ញើសារសាកល្បងចូល group បាន (ជំហាន ៣.៧)
- [ ] វាយ `ថ្ងៃនេះ` ក្នុង group ហើយ bot ឆ្លើយ (ជំហាន ៣.៧)
- [ ] តំណ app `https://….web.app` បើកបាន ឃើញទំព័រចូល (ជំហាន ៤.៦)
- [ ] ម្ចាស់ចូលដោយ username/password បាន (ជំហាន ៥.២)
- [ ] ជំនួយការចូលបាន ហើយមិនឃើញកម្មវិធីសម្ងាត់ (ជំហាន ៥.៣)
- [ ] បន្ថែមកម្មវិធីសាកល្បងថ្ងៃស្អែក មុនម៉ោង ១៨:០០ ហើយចន្លោះ ១៨:០០–១៨:០៥ group ទទួលសារ «កម្មវិធីថ្ងៃស្អែក»
- [ ] app ដំឡើងលើទូរសព្ទអ្នកប្រើទាំងអស់ (ជំហាន ៦)
- [ ] ក្រដាសកត់ចំណាំ (token, កូដចូល) ត្រូវបានទុកកន្លែងសុវត្ថិភាព ឬបំផ្លាញចោល

## ដោះស្រាយបញ្ហាទូទៅ

បញ្ហាភាគច្រើនមកពីរំលងជំហានមួយ ឬចម្លងអត្ថបទមិនគ្រប់។ រកសារដែលអ្នកឃើញ ហើយធ្វើតាមជួរស្តាំ។

| អ្វីដែលឃើញ | ធ្វើដូចម្តេច |
| --- | --- |
| Apps Script មិនឱ្យ Save មាន «Syntax error» | កូដចម្លងមិនគ្រប់។ លុបទាំងអស់ ហើយចម្លង `Code.gs` ម្តងទៀតដោយ ⌘A / Ctrl+A (ជំហាន ២.២) |
| «This app is blocked» ពេលអនុញ្ញាត | គណនីស្ថាប័នបិទមុខងារនេះ។ ធ្វើជំហាន ២ ឡើងវិញដោយគណនី Gmail ផ្ទាល់ខ្លួន |
| app បង្ហាញ «មិនអាចភ្ជាប់ server បាន សូមពិនិត្យអ៊ីនធឺណិត» | ពិនិត្យអ៊ីនធឺណិត; ពិនិត្យតំណ `/exec` ក្នុង `index.html` (ជំហាន ២.៥) និង Who has access = **Anyone** (ជំហាន ២.៤); កែរួច deploy ម្តងទៀត (ជំហាន ៤.៦) |
| «ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ» លើកដំបូង | វាយ `admin` ទាំងពីរប្រអប់ (អក្សរតូច)។ បើបានប្តូរពាក្យសម្ងាត់រួច ប្រើពាក្យសម្ងាត់ថ្មី |
| «ព្យាយាមខុសច្រើនដងពេក» | វាយខុស ៥ ដង។ រង់ចាំ ១០ នាទី រួចសាកម្តងទៀត |
| ម្ចាស់ភ្លេចពាក្យសម្ងាត់ | ក្នុងផ្ទាំង Users លុបតម្លៃជួរ `hash` និង `salt` របស់ម្ចាស់។ ចូល app ដោយទុក username ទទេ ហើយចម្លងតម្លៃជួរ `code` (ទាំងមូល) ជាពាក្យសម្ងាត់ រួចកំណត់ពាក្យសម្ងាត់ថ្មីក្នុង **ការកំណត់ → គណនី → កែ** |
| ជំនួយការភ្លេចពាក្យសម្ងាត់ | ម្ចាស់ចូល **ការកំណត់ → គណនី → កែ** ហើយដាក់ពាក្យសម្ងាត់ថ្មី |
| bot មិនឆ្លើយក្នុង group | រង់ចាំ ១ នាទី; ពិនិត្យថា bot ជា admin; រត់ `testTelegram` ហើយអាន log; ពិនិត្យ Triggers មាន `pollTelegram` |
| bot ឈប់ឆ្លើយ ក្រោយប្តូរការកំណត់ group | Telegram អាចប្តូរលេខ group។ ធ្វើជំហាន ៣.៥ ម្តងទៀត៖ log នឹងសរសេរ `មិនឆ្លើយ: សារមកពី chat …` ជាមួយលេខថ្មី → ដាក់ជំនួស `CHAT_ID` |
| `testTelegram` បង្ហាញ `BOT_TOKEN: ខុស` | ចម្លង token ពី BotFather ម្តងទៀត គ្មាន space ខាងមុខ ឬខាងក្រោយ |
| `ផ្ញើសារសាកល្បង: បរាជ័យ … chat not found` | `CHAT_ID` ខុស ឬខ្វះសញ្ញា `-`; ឬ bot មិននៅក្នុង group |
| Terminal៖ `firebase: command not found` | បិទ Terminal ហើយបើកថ្មី; បើនៅតែ ធ្វើជំហាន ៤.៤ ម្តងទៀត |
| ទូរសព្ទនៅបង្ហាញកំណែចាស់ | បិទ app ហើយបើកម្តងទៀត (ម្តង ឬពីរដង) |
| ភ្ជាប់លិខិតអញ្ជើញមិនបាន | ឯកសារធំជាង ៥ MB ឬមិនមែនរូបថត/PDF; ឬមិនទាន់អនុញ្ញាត Google Drive → រត់ `installTrigger` ម្តងទៀត ហើយចុច Allow |
| app មានផ្ទាំងក្រហម «Telegram bot មានបញ្ហា» | អានមូលហេតុក្នុងផ្ទាំងនោះ។ ភាគច្រើនដោះស្រាយដោយរត់ `installTrigger` ម្តងទៀត ឬពិនិត្យថា bot នៅក្នុង group |

## ក្រោយដំឡើង៖ ការថែទាំ និងពេលធ្វើបច្ចុប្បន្នភាព

ប្រព័ន្ធដំណើរការដោយខ្លួនឯង មិនចាំបាច់ថែទាំរាល់ថ្ងៃទេ។ ខាងក្រោមជាការងារដែលម្ចាស់ធ្វើម្តងម្កាល។

**រៀងរាល់ឆ្នាំ**

- បញ្ចូលថ្ងៃឈប់សម្រាកឆ្នាំថ្មីតាមអនុក្រឹត្យ (ការកំណត់ → ថ្ងៃឈប់សម្រាកបុណ្យជាតិ)។ ថ្ងៃបុណ្យចន្ទគតិប្តូររាល់ឆ្នាំ ត្រូវយកតាមប្រកាសផ្លូវការ

**ពេលមានកំណែថ្មីនៃ app** (ទាញពី GitHub ដូចជំហាន ១.១)

1. **server**៖ ចម្លង `Code.gs` ថ្មីជំនួសកូដចាស់ក្នុង Apps Script → ប្តូរ `APP_URL` ដូចជំហាន ៤.៧ → **Save** → **Deploy → Manage deployments → ✏️ → New version → Deploy**។ បន្ទាប់មករត់ `installTrigger` និង `setupBot` ម្តងទៀត
2. **app**៖ ក្នុង `index.html` ថ្មី ដាក់តំណ `/exec` របស់អ្នកម្តងទៀត (ជំហាន ២.៥) និងក្នុង `.firebaserc` ដាក់ Project ID (ជំហាន ៤.៥) រួច deploy (ជំហាន ៤.៦)
3. ធ្វើ server មុន app ជានិច្ច

**ទិន្នន័យ និងសុវត្ថិភាព**

- រៀងរាល់ថ្ងៃអាទិត្យ ម៉ោង ២ យប់ app ចម្លង Sheet ទុកក្នុង Google Drive folder «Kalvipheak backup» (ទុក ៤ ច្បាប់)
- កម្មវិធីដែលលុប ទៅផ្ទាំង «បានលុប» ហើយស្តារវិញបានរហូត ៣០ ថ្ងៃ
- បើ bot token លេចធ្លាយ៖ ផ្ញើ `/revoke` ទៅ BotFather រួចដាក់ token ថ្មីក្នុង `BOT_TOKEN` (ជំហាន ៣.៣) ហើយរត់ `testTelegram`
- កុំចែករំលែក Google Sheet ឬគណនី Gmail ដែលមាន Apps Script ទៅអ្នកណាម្នាក់

ការណែនាំលម្អិតសម្រាប់អ្នកចេះបច្ចេកទេស (deploy ស្វ័យប្រវត្តិពី GitHub, clasp, Script Properties ទាំងអស់) មាននៅក្នុង [INSTALL.md](https://github.com/sophanithly89/kalvipheak/blob/main/INSTALL.md)។ របៀបប្រើ app មានក្នុង [សៀវភៅណែនាំប្រើប្រាស់](https://claude.ai/artifact/HjnYkeh4fGP9jmqePUuPnN)។
