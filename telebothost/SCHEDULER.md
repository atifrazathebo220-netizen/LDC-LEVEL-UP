# LEGEND CHEATS — Scheduler Bot (TeleBotHost, SIRF EK FILE)

Yeh bot: aap se **target chat ID** + **Pakistan time** + **messages** leta hai, aur us
**exact time** par (ek dafa / N din / roz-regular) woh messages khud bhej deta hai.

File: **`scheduler_bot.js`** (readable version: `source/scheduler_bot.readable.js`).

## 1. Upar ye set karein (file ke bilkul shuru mein)

```js
const OWNER = "7267155725";   // SIRF is chat ID ko bot chalane ka access (aap ki chat ID)
const PASSWORD = "LDC-313";   // panel on karne ka password
const TZ_OFFSET_MIN = 300;    // Pakistan time = UTC + 5:00. Ise mat badlein.
```

- **`OWNER`** mein apni chat ID daalein. (Apni chat ID jaanne ke liye bot ko koi bhi message
  bhejein — jo ID nahi hoga use "Aap ki ID: ..." dikh jati hai.)
- Sirf OWNER hi bot chala sakta hai, aur woh bhi password ke baad.

## 2. Lagana

1. console.telebothost.com → **Add Bot → Use Token** → BotFather token daalein.
2. **New Command** → name **`*`** → Answer khali → Code mein `scheduler_bot.js` paste → **Save**.
3. Telegram mein bot ko `/start` → password **`LDC-313`**.

## 3. Schedule banana

Panel buttons: `➕ New Schedule` · `📋 My Schedules` · `▶️ Ticker ON` · `⏹ Stop All` · `❓ Help`

**➕ New Schedule** 5 cheezein poochega:
1. **Target chat ID** — group ya banda (group ki ID aksar `-100...` se shuru).
2. **Pakistan time** — jaise `2:30 PM` ya `14:30`.
3. **Messages** — ek ek kar ke bhejein (jitne chahein), phir **✅ Done**.
4. **Kitne din** — number (jaise `1`, `7`) ya `regular` (roz hamesha).
5. **Har waqt kitni dafa** — jaise `1` (ya zyada).

Ban-ne ke baad bot us time par khud bhej dega. Commands: `/new`, `/list`, `/del 2`.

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
- "⛔ private hai" → `OWNER` mein sahi chat ID daali?
- Group mein na jaye → bot us group mein add hai aur bhej sakta hai? Group ID `-100...` sahi hai?
- Error → TeleBotHost **Logs** ka screenshot bhejein.

`source/scheduler_bot.readable.js` sirf padhne ke liye hai. Paste hamesha `scheduler_bot.js` karein.
