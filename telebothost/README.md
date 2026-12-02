# LDC Multi API Caller – TeleBotHost (SIRF EK FILE)

Poora bot ek hi file mein hai: **`ldc_bot.js`**. Bot TeleBotHost ke server pe chalta hai,
aap ke phone ya VPN ki zaroorat nahi.

## Lagana (3 kaam)

1. console.telebothost.com → **Add Bot → Use Token** → apna BotFather token daalein.
   ("Import ZIP" mat use karein.)
2. Bot ke dashboard mein **New Command** banayein:
   - **Command name:** `*`  (sirf ek star)
   - **Answer / Keyboard:** khali chhod dein
   - **Code:** `ldc_bot.js` ka poora text copy karke paste karein
3. Save karein. Bas.

Agar `/start` bhejne pe jawab na aaye, to ek aur command `/start` naam se banayein
aur us mein bhi yahi `ldc_bot.js` wala code paste kar dein.

## Use karna

1. Bot ko `/start` bhejein → password **`ldc`**.
2. Neeche buttons aa jayenge:
   `➕ Add API` · `📋 My APIs` · `🚀 Start` · `⏹ Stop` · `▶ Aage chalayein` · `🗑 Clear APIs` · `🧪 Test API` · `❓ Help`
3. API links bhejein (ek message mein kai, har line pe ek).
4. `🚀 Start` → count likhein (jaise `100`). % usi message mein badhta rahega.
5. Agar likha aaye "**▶ Aage chalayein** dabayein" to woh button dabayein — hosting ek run ko
   zyada der nahi chalne deti, bada count hisson mein chalta hai, har dafa wahin se aage.

Commands bhi chalti hain: `/run 100`, `/list`, `/remove 2`, `/clear`, `/stop`, `/logout`.

## Settings (`ldc_bot.js` ke upar)

| Setting | Matlab |
|---|---|
| `PASSWORD` | login password (default `ldc`) |
| `THREADS` | ek waqt mein kitni calls (default 10) |
| `TIME_BUDGET_MS` | ek run kitni der chale (default 20000 = 20 sec) |

Bot beech mein bina "Aage chalayein" ke ruk jaye to `TIME_BUDGET_MS` kam karein (jaise 10000).

## API kaam na kare to
`🧪 Test API` dabayein — har API ka asli jawab (status aur text) dikhega.

## Error aaye to
TeleBotHost dashboard ke **Logs** ka screenshot bhejein.
