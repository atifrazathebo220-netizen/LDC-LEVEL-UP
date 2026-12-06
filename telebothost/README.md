# LEGEND CHEATS — API Caller (TeleBotHost, SIRF EK FILE)

Poora bot ek hi file mein hai: **`ldc_bot.js`**. Bot TeleBotHost ke server pe chalta hai,
aap ke phone ya VPN ki zaroorat nahi. HTML wale page jaisa hi: **APIs code ke andar permanent**
hoti hain, user sirf **ek number** aur **count** deta hai, number har API mein khud lag jata hai.

## 1. APIs daalna (file ke andar)

`ldc_bot.js` kholein. Bilkul **upar** (line **2 se 5**) yeh likha hai:

```js
const APIS = [
  "https://example.com/api1?number=123",
  "https://example.com/api2?number=123",
  "https://example.com/api3?number=123",
];
```

- `example.com` wali links ki jagah **apni API links** likhein.
- Har link `" "` quotes ke andar, aur aakhir mein comma `,`.
- Jitni chahein daalein — 2, 3, 4, 5, 10 — bas nayi line bana dein.
- Jahan link mein **`number=`** likha hai, wahan ki value hat kar **user ka number** lag jata hai.
  (Ya link mein `{number}` likh dein, wahan bhi lag jayega.)

**Agar aap ki API mein `number=` ki jagah `uid=` hai:** line **7** par yeh hai:
```js
const NUMBER_KEYS = ["number"];
```
Use aise bana dein:
```js
const NUMBER_KEYS = ["number", "uid"];
```

Baqi settings bhi upar hi hain:
| Line | Setting | Matlab |
|---|---|---|
| 8 | `PASSWORD` | bot ka login password (abhi `LDC-313`) |
| 9 | `THREADS` | ek saath kitni calls (abhi 10) |
| 10 | `DELAY_MS` | har call ke baad kitne ms rukna (abhi 10) |

## 2. Lagana (3 kaam)

1. console.telebothost.com → **Add Bot → Use Token** → apna BotFather token daalein.
   ("Import ZIP" mat use karein.)
2. Bot ke dashboard mein **New Command** banayein:
   - **Command name:** `*`  (sirf ek star)
   - **Answer / Keyboard:** khali chhod dein
   - **Code:** `ldc_bot.js` ka poora text copy karke paste karein (sirf ek dafa)
3. Save karein. Bas.

Agar `/start` pe jawab na aaye, to ek aur command `/start` naam se banayein
aur us mein bhi yahi `ldc_bot.js` wala code paste kar dein.

## 3. Use karna

1. Bot ko `/start` bhejein → password **`LDC-313`**.
2. Neeche buttons aa jayenge: `🔢 Number` · `🚀 Start` · `⏹ Stop` · `🧪 Test` · `❓ Help`
3. **🔢 Number** dabayein → apna number bhejein (jaise `1234567890`).
4. **🚀 Start** dabayein → count likhein (jaise `100`). % usi message mein live badhta rahega.
5. Number har API ke `number=` ki jagah khud lag jata hai.

Commands bhi chalti hain: `/num 123`, `/run 100`, `/test`, `/stop`, `/logout`.

Hosting ek run ko takreeban 25 second hi chalne deti hai. Bot khud ko dobara chala kar kaam
aage chalata rehta hai (`Bot.runCommand`). Agar phir bhi ruke to koi bhi button dabayein,
bot wahin se aage chala dega.

## 4. API kaam na kare to
`🧪 Test` dabayein — har API ka asli jawab (status aur text) dikhega, aur poori link bhi
jis mein number laga hua hai.

## 5. Error aaye to
TeleBotHost dashboard ke **Logs** ka screenshot bhejein.

`source/ldc_bot.readable.js` sirf padhne ke liye hai (comments ke saath).
TeleBotHost pe hamesha `ldc_bot.js` hi paste karein.
