# LDC Multi API Caller – TeleBotHost version

Yeh bot **TeleBotHost** pe chalta hai: wahan bot unke server pe chalta hai, aap ke phone ka network
koi farq nahi dalta. Wahan Python nahi, JavaScript (TBL) chalti hai, is liye yeh alag files hain.

Password: **`ldc`** (`commands/lib.js` ke upar `PASSWORD` badal kar change kar sakte hain)

## Bot add karna

1. console.telebothost.com pe **Add Bot → Use Token** chunein aur apna BotFather wala token daalein.
   (Import ZIP mat use karein — woh sirf TeleBotHost ki apni banayi zip leta hai.)

## 4 commands banani hain

Bot ke dashboard mein har command ke liye **New Command** banayein. Command ka **naam** neeche
wali table se, aur **code** wali jagah us file ka poora text copy-paste karein.
"Answer" aur "Keyboard" khali chhod dein.

| Command ka naam | Code kis file se copy karein |
|---|---|
| `/lib` | `commands/lib.js` |
| `/start` | `commands/start.js` |
| `*` | `commands/all_messages.js` |
| `/handle_callback_query` | `commands/callback.js` |

`/lib` sab se pehle banayein (baaqi teen us ko use karti hain).
Naam bilkul aise hi likhein — `*` sirf ek star, aur `/handle_callback_query` mein spelling same.

## Use karna

1. Bot ko `/start` bhejein → password `ldc`.
2. API links bhejein (har line pe ek).
3. **🚀 Start** → count likhein (jaise `100`), ya `/run 100`.
4. % usi message mein badhta rahega.
5. Agar **▶ Aage chalayein** button aaye to dabayein — hosting ek run ko zyada der chalne nahi deti,
   is liye bade count kuch hisson mein chalte hain. Har dafa wahin se aage chalta hai.

Commands: `/run 100`, `/list`, `/remove 2`, `/clear`, `/stop`, `/logout`.

## Settings (`commands/lib.js` ke upar)

| Setting | Matlab |
|---|---|
| `PASSWORD` | login password |
| `THREADS` | ek waqt mein kitni calls (default 10) |
| `TIME_BUDGET_MS` | ek run kitni der chale, phir "Aage chalayein" (default 20000 = 20 sec) |

Agar bot beech mein bina "Aage chalayein" ke ruk jaye, to `TIME_BUDGET_MS` kam karein (jaise 10000).

## tbh-cli se (optional, PC ke liye)
Is folder mein `manifest.json` hai, to `tbh deploy` se bhi sab commands ek saath upload ho sakti hain.

## Masle
Koi error aaye to TeleBotHost dashboard ke **Logs** mein error dekhein aur uska screenshot bhejein.
