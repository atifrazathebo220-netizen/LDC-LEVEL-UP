# LDC Multi API Caller – Telegram Bot

Bot ko API links bhejein, count dein (jitna marzi), aur bot har API ko utni baar call karega.
Progress (%) usi message mein live update hota rehta hai.

Yeh bot Telegram **app wale raaste** se judta hai (Telethon), is liye jahan `api.telegram.org`
block ho (jaise kuch mobile networks pe) wahan bhi chal sakta hai.

## Files

| File | Kaam |
|---|---|
| `bot.py` | Bot ka poora code. **Upar 3 cheezein daalni hain** |
| `requirements.txt` | Packages ki list (bot khud bhi install kar leta hai) |
| `Procfile`, `runtime.txt` | Hosting sites ke liye |
| `data.json` | Khud banti hai: APIs, settings, login save hote hain |
| `ldc_bot.session` | Khud banti hai: Telegram connection. **Kisi ko na dein** |

## 1. Teen cheezein lein

**Bot Token** – Telegram mein **@BotFather** → `/newbot` → token copy karein.

**API ID aur API Hash**
1. Browser mein **my.telegram.org** kholein, apna number daalein (code Telegram app mein aayega).
2. **API development tools** kholein, koi bhi naam bhar kar app banayein.
3. `api_id` (number) aur `api_hash` (32 akshar ka code) copy karein.

## 2. bot.py mein daalein

`bot.py` kholein. Bilkul upar yeh lines hain:
```python
BOT_TOKEN = "PASTE_YOUR_BOT_TOKEN_HERE"
API_ID = 0
API_HASH = "PASTE_YOUR_API_HASH_HERE"
```
Inhe aise bana dein (apni values ke saath):
```python
BOT_TOKEN = "1234567890:AAH-abc..."
API_ID = 1234567
API_HASH = "0123456789abcdef0123456789abcdef"
```
- `BOT_TOKEN` aur `API_HASH` quotes `" "` ke andar.
- `API_ID` **bina quotes** ke, sirf number.

Yeh teeno raaz hain. Kisi ko na bhejein, GitHub pe push na karein.

## 3. Chalayein

### Termux
```
pkg install python -y
cd /storage/emulated/0/DCIM/LDC-Telegram-Bot/telegram_bot
python bot.py
```
(`cd` wala path wahi rakhein jahan zip extract ki hai.) Pehli dafa bot khud `telethon` aur
`httpx` install karega. Phone lock hone par band na ho is liye pehle `termux-wake-lock` chalayein.

`✅ Bot chal raha hai: @aapka_bot` aa jaye to bot on hai.

### PC / VPS / Hosting site
- Install: `pip install -r requirements.txt`
- Start: `python bot.py`
- Hosting pe service type **Worker / Background** rakhein.

## 4. Use karein

1. Bot ko `/start` bhejein, password **`ldc`** bhejein (ek dafa).
2. API links bhejein (ek message mein kai, har line pe ek).
3. **🚀 Start** dabayein aur count likhein (jaise `100`), ya `/run 100` bhejein.
4. % usi message mein live badhta rahega. Rokna ho to **⏹ Stop**.

| Command | Kaam |
|---|---|
| `/start` | Menu |
| `/add <url>` | API add karein |
| `/list` | APIs dekhein |
| `/remove 2` | API number 2 hatayein |
| `/clear` | Saari APIs hatayein |
| `/run 100` | Har API 100 baar |
| `/stop` | Rokein |
| `/settings 10 50` | 10 parallel, 50ms delay |
| `/logout` | Logout |

## Masle

| Message | Matlab / hal |
|---|---|
| `bot.py ke upar yeh cheezein theek se nahi daali gayin` | Jo cheez list mein hai woh `bot.py` ke upar sahi daalein |
| `BOT_TOKEN galat hai` | BotFather se token dobara copy karein |
| `API_ID / API_HASH galat hai` | my.telegram.org se dobara copy karein |
| `30 second ho gaye, abhi bhi connect ho raha hai` | Internet check karein. Telegram app bhi na chale to VPN on karein |

Password badalna: `bot.py` ke upar `ADMIN_PASSWORD = "ldc"` badal dein.
