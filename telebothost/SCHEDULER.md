# LEGEND CHEATS — Scheduler Bot (TeleBotHost, SIRF EK FILE)

Yeh bot: aap se **chat ID** (banda / bot / group / channel) + **message(s)** + **Pakistan time**
+ **kitne din** leta hai, aur us **exact time** par woh message khud bhej deta hai.

File: **`scheduler_bot.js`** (readable version: `source/scheduler_bot.readable.js`).

## 1. Upar ye set karein (file ke bilkul shuru mein)

```js
const OWNERS = ["7960731102", "7267155725"];  // sirf ye chat IDs bot chala sakti hain
const TZ_OFFSET_MIN = 300;                     // Pakistan time = UTC + 5:00. Mat badlein.
```

- **Sirf** `OWNERS` wali IDs ko bot reply deta hai. Baaqi kisi ko — kisi bhi group ya bande
  ko — koi reply nahi milta (password ki zaroorat nahi). Nayi ID deni ho to yahan add karein.

## 2. Lagana

1. console.telebothost.com → **Add Bot → Use Token** → BotFather token daalein.
2. **New Command** → name **`*`** → Answer khali → Code mein `scheduler_bot.js` paste → **Save**.
3. Telegram mein bot ko `/start` bhejein (sirf owner ID se). Menu aa jayega.

## 3. Panel (sirf 3 button)

```
➕ Add Schedule
🧪 Test        🗑 Clear All
```

**➕ Add Schedule** — 4 chhote step:
1. **Chat ID** paste karein (banda/bot/group/channel; group aksar `-100...`).
2. **Message(s)** — ek ek kar ke bhejein, phir **✅ Done**.
3. **Kitne baje** — Pakistan time, jaise `2:30 PM` ya `14:30`.
4. **Kitne din** — number (jaise `1`, `7`). Har din us time par chala jayega.

- **🧪 Test** — abhi bhej kar dikhata hai. Ek se zyada schedule hon to poochega kaunsa;
  phir us schedule ke message us ki chat mein **ek dafa** bhej deta hai.
- **🗑 Clear All** — saare schedules hata deta hai.

Commands: `/new`, `/test [n]`, `/del n`, `/clear`.

## 3b. Pehle TEST karein (zaroori)

Schedule ban-ne ke baad **🧪 Test** dabayein:
- **✅ Test kamyab** → bot us chat mein add hai aur ID sahi hai. Ab bas time ka intezar
  (aur `/tick` har minute — Section 4).
- **❌ Test fail** → wajah likhi aayegi. Aksar: bot us group mein add nahi, ya chat ID galat.
  Channel ho to bot ko **admin** banayein ("Post Messages" on).

## 4. ⏰ ZAROORI: har minute `/tick` chalna chahiye

Bot "exact time" tabhi pakad sakta hai jab koi use **har 1 minute** jagaye:

1. TeleBotHost par ek aur command banayein: name **`/tick`**, usmein **wahi `scheduler_bot.js`**
   code paste karein (bilkul same). Save.
2. Us `/tick` command ke page par **API / Webhook URL** copy karein.
3. [cron-job.org](https://cron-job.org) par free account → **Create cronjob** → woh URL paste →
   schedule **every 1 minute** (`* * * * *`) → Save.

Bas. Ab har minute due message chale jayenge. (Aap ko khud `/tick` bhejne ki zaroorat nahi.)

> Note: bot khud-ba-khud loop nahi chalata (is liye "ek lagaya, kayi baar aaya" wala masla
> nahi hota). Har schedule ek din mein **sirf ek dafa** us time par bhejta hai.

## 5. Masle
- Time par message na jaye → `/tick` har minute chal raha hai? cron-job.org ka log dekhein.
- Message na jaye → bot us group/channel mein add hai? chat ID sahi hai? pehle 🧪 Test karein.
- Error → TeleBotHost **Logs** ka screenshot bhejein.

`source/scheduler_bot.readable.js` sirf padhne ke liye hai. Paste hamesha `scheduler_bot.js` karein.
