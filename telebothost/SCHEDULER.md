# LEGEND CHEATS — Scheduler Bot (TeleBotHost, SIRF EK FILE)

Yeh bot: aap se **target chat ID** + **Pakistan time** + **messages** leta hai, aur us
**exact time** par (ek dafa / N din / roz-regular) woh messages khud bhej deta hai.

File: **`scheduler_bot.js`** (readable version: `source/scheduler_bot.readable.js`).

## 1. Upar ye set karein (file ke bilkul shuru mein)

```js
const PASSWORD = "LDC-313";   // bot ka login password (jise pata ho wahi chala sake)
const TZ_OFFSET_MIN = 300;    // Pakistan time = UTC + 5:00. Ise mat badlein.
```

- Bot sirf **password** se chalta hai — jise password pata hai wahi use kar sakta hai.
  Password badalna ho to `PASSWORD` yahan badal dein.

## 2. Lagana

1. console.telebothost.com → **Add Bot → Use Token** → BotFather token daalein.
2. **New Command** → name **`*`** → Answer khali → Code mein `scheduler_bot.js` paste → **Save**.
3. Telegram mein bot ko `/start` → password **`LDC-313`**.

## 3. Schedule banana (simple — 4 step)

Panel buttons: `➕ New Schedule` · `📋 My Schedules` · `🧪 Test Now` · `⏹ Stop All` · `❓ Help`

**➕ New Schedule** 4 cheezein poochega:
1. **Group ki chat ID** (aksar `-100...` se shuru).
2. **Kitne baje** — Pakistan time, jaise `2:30 PM` ya `14:30`.
3. **Messages** — ek ek kar ke bhejein (jitne chahein), phir **✅ Done**.
4. **Kitne din** — number (jaise `1`, `7`). Har din us time par chala jayega.

Commands: `/new`, `/list`, `/del 2`, `/test 1`.

## 3b. Pehle TEST karein (bahut zaroori)

Schedule ban-ne ke baad **🧪 Test Now** dabayein — bot abhi, isi waqt, woh messages group
mein bhej kar batayega kamyab hua ya nahi:
- **✅ Test kamyab** → matlab bot group mein add hai aur chat ID sahi hai. Ab bas time ka
  intezar (aur `/tick` har minute — Section 4).
- **❌ Test fail** → wajah bhi likhi aayegi. Aksar: **bot us group mein add nahi**, ya **chat ID galat**.
  Bot ko group mein member bana dein (channel ho to admin banayein, "Post Messages" on).

## 4. ⏰ ZAROORI: har minute `/tick` chalna chahiye

Bot "exact time" tabhi pakad sakta hai jab koi use **har 1 minute** jagaye. TeleBotHost
par iske do tareeqe hain — koi ek kar lein:

**Tareeqa A — cron-job.org (sab se pakka, free):**
1. TeleBotHost par ek aur command banayein: name **`/tick`**, usmein **wahi `scheduler_bot.js`**
   wala code paste karein (bilkul same). Save.
2. Us `/tick` command ke page par **API / Webhook URL** milta hai (ek link jo command ko
   chala deta hai). Use copy karein.
3. [cron-job.org](https://cron-job.org) par free account banayein → **Create cronjob** →
   woh URL paste karein → schedule **"every 1 minute"** (`* * * * *`) → Save.
   Bas. Ab har minute `/tick` chalega aur due messages chale jayenge.

**Tareeqa B — TeleBotHost ka apna schedule (agar aap ke panel mein hai):**
Kuch TeleBotHost versions mein command ko "har N minute" chalane ka option hota hai.
`/tick` command ko wahan se **har 1 minute** par set kar dein.

> Note: bot `Bot.run(... run_after ...)` se khud ko bhi dobara chalane ki koshish karta hai,
> lekin yeh har TeleBotHost par nahi chalta — is liye upar wala per-minute trigger zaroor laga dein.

## 5. Masle
- Time par message na jaye → `/tick` har minute chal raha hai? cron-job.org ka log dekhein.
- "Galat password" → sahi password `LDC-313` bhejein.
- Group mein na jaye → bot us group mein add hai aur bhej sakta hai? Group ID `-100...` sahi hai?
- Error → TeleBotHost **Logs** ka screenshot bhejein.

`source/scheduler_bot.readable.js` sirf padhne ke liye hai. Paste hamesha `scheduler_bot.js` karein.
