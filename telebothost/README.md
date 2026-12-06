# LEGEND CHEATS — API Caller (TeleBotHost, SIRF EK FILE)

Poora bot ek hi file mein hai: **`ldc_bot.js`**. Bot TeleBotHost ke server pe chalta hai,
aap ke phone ya VPN ki zaroorat nahi. **APIs code ke andar permanent** hoti hain, user sirf
**ek number** aur **count** deta hai, number har API mein khud lag jata hai. Saath mein
**access system** hai: 2 admin, baaqi log request bhej kar admin se access lete hain.

## 1. APIs daalna (file ke andar)

`ldc_bot.js` kholein. Bilkul **upar** (line **2 se 5**) yeh likha hai:

```js
const APIS = [
  "https://example.com/api1?number=123",   // line 3
  "https://example.com/api2?number=123",   // line 4
  "https://example.com/api3?number=123",   // line 5
];
```

- `example.com` wali links ki jagah **apni API links** likhein.
- Har link `" "` quotes ke andar, aur aakhir mein comma `,`.
- Jitni chahein daalein — 2, 3, 4, 5, 10 — bas nayi line bana dein.
- Jahan link mein **`number=`** likha hai, wahan ki value hat kar **user ka number** lag jata hai.
  (Ya link mein `{number}` likh dein, wahan bhi lag jayega.)

| Line | Setting | Matlab |
|---|---|---|
| 7 | `NUMBER_KEYS` | kin naamon ki value number se badlegi (`uid=` ho to `["number","uid"]`) |
| 8 | `ADMINS` | admins ki chat ID (hamesha access, 👑) |
| 9 | `THREADS` | ek saath kitni calls (abhi 10) |
| 10 | `DELAY_MS` | har call ke baad kitne ms rukna (abhi 10) |

## 2. Lagana (3 kaam)

1. console.telebothost.com → **Add Bot → Use Token** → apna BotFather token daalein.
   ("Import ZIP" mat use karein.)
2. Bot ke dashboard mein **New Command** banayein:
   - **Command name:** `*`  (sirf ek star)
   - **Answer / Keyboard:** khali chhod dein
   - **Code:** `ldc_bot.js` ka poora text copy karke paste karein (sirf ek dafa)
3. Save karein. Bas. (Admin panel bhi isi `*` command ke andar hai — alag command ki zaroorat nahi.)

## 3. Access system (admin + request)

- **Admins** (line 8 wali 2 chat IDs) ko hamesha access hai, aur unhe neeche **👑 Admin** button
  milta hai.
- Koi **naya user** `/start` kare to use access nahi hota; use **🙋 Request Access** button
  milta hai. Dabane par us ki chat ID admins ko chali jaati hai.
- Admin **👑 Admin** → **📥 Requests** kholein → pending IDs button ki shakal mein aate hain,
  **✅ <id>** dabayein → us user ko access mil jaata hai (aur use message aa jaata hai).
- **➕ Add Access** → seedhe koi bhi chat ID likh kar access de sakte hain.
- **👥 Access List** → jin ke paas access hai unhe **🗑 <id>** se hata sakte hain.
- Apni chat ID jaanne ke liye: user `/start` kare, no-access screen par us ki ID likhi aati hai.

Admin commands bhi hain: `/admin`, `/requests`, `/grant <id>`, `/revoke <id>`.

## 4. Use karna (access wale user)

1. Bot ko `/start` bhejein. Buttons aa jayenge:
   `🔢 Number` · `🚀 Start` · `⏹ Stop` · `🧪 Test` · `❓ Help` (admin ko `👑 Admin` bhi).
2. **🔢 Number** → apna number bhejein (jaise `1234567890`).
3. **🚀 Start** → count likhein (jaise `100`). % usi message mein live badhta rahega.
4. Number har API ke `number=` ki jagah khud lag jata hai.

Commands: `/num 123`, `/run 100`, `/test`, `/stop`.

Hosting ek run ko takreeban 25 second hi chalne deti hai. Bot khud ko dobara chala kar kaam
aage chalata rehta hai (`Bot.runCommand`). Agar phir bhi ruke to koi bhi button dabayein.

## 5. API kaam na kare to
`🧪 Test` dabayein — har API ka asli jawab (status aur text) aur number wali poori link dikhegi.

## 6. Error aaye to
TeleBotHost dashboard ke **Logs** ka screenshot bhejein.

`source/ldc_bot.readable.js` sirf padhne ke liye hai (comments ke saath).
TeleBotHost pe hamesha `ldc_bot.js` hi paste karein.
