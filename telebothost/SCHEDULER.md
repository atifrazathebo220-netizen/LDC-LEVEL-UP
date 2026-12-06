# LEGEND CHEATS — Scheduler + API Bot (TeleBotHost)

Do system ek saath:
1. **MESSAGES** — chat ID + message(s) + PK time + kitne din → bot us time par message bhejta hai.
2. **APIs** — API endpoint (URL) + PK time + kitne din → bot us time par API call karta hai,
   response se **likes (`likesGiven`) count** nikaal kar history + total save karta hai.

Files: **`scheduler_bot.js`** (command `*`) aur **`tick_command.js`** (command `tick`, cron ke liye).
Readable: `source/scheduler_bot.readable.js`.

## API section (bot ke andar)
- 🔗 **Add API** → URL + time + din (save par ek test call bhi hota hai).
- 🔗 **APIs** → saari APIs + aaj ke total likes; ismein 📊 Result, ✏️ Edit API, 🗑 Delete API, 🧹 Clear APIs.
- 📊 **Result** → kisi API ki poori history (kis din kitne likes), aaj ke + total likes.
- Likes `likesGiven` field se padhe jaate hain; agar API HTTP se call ho jaaye to har run history mein jud'ta hai.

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

## 3. Panel (buttons)

```
➕ Add Schedule
📋 All Schedules   🧪 Test
🗑 Delete One      🧹 Clear All
```

**➕ Add Schedule** — 4 chhote step:
1. **Chat ID** paste karein (banda/bot/group/channel; group aksar `-100...`).
2. **Message(s)** — ek ek kar ke bhejein, phir **✅ Done**.
3. **Kitne baje** — Pakistan time, jaise `2:30 PM` ya `14:30`.
4. **Kitne din** — number (jaise `1`, `7`). Har din us time par chala jayega.

- **📋 All Schedules** — saare schedules number ke saath dikhata hai.
- **🧪 Test** — abhi bhej kar dikhata hai. Ek se zyada schedule hon to poochega kaunsa;
  phir us schedule ke message us ki chat mein **ek dafa** bhej deta hai.
- **🗑 Delete One** — number poochega, sirf **ek** schedule hata deta hai.
- **🧹 Clear All** — **saare** schedules hata deta hai.

Commands: `/new`, `/all`, `/test [n]`, `/del n`, `/clear`.

## 3b. Pehle TEST karein (zaroori)

Schedule ban-ne ke baad **🧪 Test** dabayein:
- **✅ Test kamyab** → bot us chat mein add hai aur ID sahi hai. Ab bas time ka intezar
  (aur `/tick` har minute — Section 4).
- **❌ Test fail** → wajah likhi aayegi. Aksar: bot us group mein add nahi, ya chat ID galat.
  Channel ho to bot ko **admin** banayein ("Post Messages" on).

## 4. ⏰ AUTO chalane ke liye (ZAROORI — ek dafa ka setup)

Bot akela khud ko "jaga" nahi sakta (host par `Bot.run` timer nahi chalta). Is liye ek
chhoti alag command **`tick`** banani hai, aur use **cron-job.org** (free) se har minute
call karwana hai. Yeh har host par 100% chalta hai.

**Step 1 — `tick` command banayein:**
- TeleBotHost → **New Command** → name **`tick`** → Answer khali → Code mein
  `tick_command.js` ka poora text paste karein → **Save**.
- (`tick` wahi data padhta hai jo `*` banata hai — dono ek hi bot hain.)

**Step 2 — `tick` ka global webhook URL nikaalein:**
- `*` command mein ek chhupa `/url` command hai. Telegram mein `/url` bhejein — bot
  `Webhook.getGlobalUrl("tick")` se ek signed URL bana kar aapko bhej dega. Use copy karein.
- (Ye URL permanent + signed hai; cron-job.org isi ko call karega.)

**Step 3 — cron-job.org laga dein:**
1. [cron-job.org](https://cron-job.org) par free account banayein.
2. **Create cronjob** → upar wala URL paste karein.
3. Schedule **every 1 minute** (`* * * * *`) → **Save**.

Bas. Ab har minute `tick` chalega, aur jis schedule ka time aayega woh khud bhej dega —
aap ko kuch nahi karna. Owner ko "✅ Bheja" ka note bhi aayega.

> Note: sending **idempotent** hai — har schedule ek din mein **sirf ek dafa** us time par
> jaata hai, chahe cron ek minute mein kai baar bhi call kare. Is liye "ek lagaya, 15 baar
> aaya" wala masla nahi hota.

## 5. Masle
- Time par message na jaye → `/tick` har minute chal raha hai? cron-job.org ka log dekhein.
- Message na jaye → bot us group/channel mein add hai? chat ID sahi hai? pehle 🧪 Test karein.
- Error → TeleBotHost **Logs** ka screenshot bhejein.

`source/scheduler_bot.readable.js` sirf padhne ke liye hai. Paste hamesha `scheduler_bot.js` karein.
