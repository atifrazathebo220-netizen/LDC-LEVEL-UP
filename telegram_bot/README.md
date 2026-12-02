# LDC Multi API Caller – Telegram Bot

Bot ko API links bhejein, count dein (jitna marzi), aur bot har API ko utni baar call karega.
Progress (%) usi message mein live update hota rehta hai. Bot server pe chalta hai, is liye
aap Telegram band kar dein tab bhi kaam chalta rehta hai.

## Files

| File | Kaam |
|---|---|
| `bot.py` | Bot ka main code. **Upar `BOT_TOKEN = "..."` mein apna token daalein** |
| `bot.token` | Token daalne ki doosri jagah (optional, `bot.py` mein daal diya to iski zaroorat nahi) |
| `requirements.txt` | Python packages ki list |
| `Procfile` | Hosting (Railway / Heroku type) ke liye start command |
| `runtime.txt` | Python version (kuch hosting sites ke liye) |
| `proxy.txt` | Optional: proxy, agar Telegram aap ke network pe block ho |
| `data.json` | Khud ban jati hai: aap ki APIs, settings aur login save hote hain |

## 1. Bot token lein

1. Telegram mein **@BotFather** kholein.
2. `/newbot` bhejein, naam aur username dein.
3. BotFather jo token de (jaise `1234567890:AAH-abc...`) usay copy karein.
4. `bot.py` kholein. Bilkul upar yeh line milegi:
   ```
   BOT_TOKEN = "PASTE_YOUR_BOT_TOKEN_HERE"
   ```
   Quotes ke andar `PASTE_YOUR_BOT_TOKEN_HERE` hata kar apna token paste karein, jaise:
   ```
   BOT_TOKEN = "1234567890:AAH-abc..."
   ```
   Save karein. (Chahein to purane tareeqe se `bot.token` file mein bhi daal sakte hain.)

> Token kisi ko na dikhayein. Jis ke paas token ho woh aap ka bot control kar sakta hai.
> Agar hosting site pe "Environment Variables" ka option ho to `BOT_TOKEN` naam se token wahan bhi daal sakte hain
> (tab `bot.token` file ki zaroorat nahi).

## 2. Bot chalayein

### Termux (Android)
```
pkg update -y && pkg install python -y
pip install python-telegram-bot
cd /storage/emulated/0/DCIM/LDC-Telegram-Bot/telegram_bot
python bot.py
```
(`cd` wala path wahi rakhein jahan aap ne zip extract ki hai.)

Termux band hone se bachane ke liye pehle `termux-wake-lock` chalayein.

Agar `No module named 'telegram'` aaye to matlab install wala step reh gaya, `pip install python-telegram-bot` dobara chalayein.

### Agar "Telegram se connect nahi ho pa raha" / `Timed out` aaye
Iska matlab phone Telegram ke server (`api.telegram.org`) tak nahi pahunch pa raha.
1. Internet check karein (WiFi / data on, koi website khulti hai?).
2. Termux mein check karein: `curl -I https://api.telegram.org`
   - Agar yeh bhi atak jaye ya error de, to aap ke network pe Telegram block hai.
3. Phone pe **VPN on karein** (jaise 1.1.1.1 / Proton VPN), phir `python bot.py` dobara chalayein.
   VPN on ho to Termux bhi usi se chalta hai.
4. VPN na ho to `proxy.txt` mein proxy likh sakte hain.
5. Sab se pakka hal: bot ko VPS ya hosting site pe chalayein (wahan Telegram block nahi hota).

Bot khud har 15 second baad dobara try karta rehta hai. Rokne ke liye Ctrl+C dabayein.

### PC / VPS
```
pip install -r requirements.txt
python bot.py
```
VPS pe hamesha on rakhne ke liye: `nohup python bot.py > bot.log 2>&1 &`

### Hosting site (Railway, Render, Koyeb, bot-hosting panels waghera)
- Yeh poora folder upload karein (ya GitHub se connect karein).
- **Install / Build command:** `pip install -r requirements.txt`
- **Start command:** `python bot.py`
- Service type **Worker / Background** rakhein (web service nahi). Bot ko koi port nahi chahiye.
- Token `bot.token` file mein ho, ya `BOT_TOKEN` environment variable mein.

Console mein `Bot chal raha hai: @aapka_bot` aa jaye to bot on hai.

## 3. Bot use karein

1. Telegram mein apne bot ko `/start` bhejein.
2. Password bhejein: **`ldc`** (ek dafa login karna hai, phir yaad rahega).
3. API link bhejein. Ek message mein kai links bhej sakte hain, har line pe ek.
4. **🚀 Start** dabayein aur count likhein (jaise `100`), ya seedha `/run 100` bhejein.
5. Bot har API ko utni baar call karega aur message mein % dikhata rahega.
6. Beech mein rokna ho to **⏹ Stop** dabayein ya `/stop` bhejein.

### Commands
| Command | Kaam |
|---|---|
| `/start` | Menu |
| `/add <url>` | API add karein |
| `/list` | Apni APIs dekhein |
| `/remove 2` | API number 2 hatayein |
| `/clear` | Saari APIs hatayein |
| `/run 100` | Har API 100 baar, foran start |
| `/stop` | Chalta kaam rokein |
| `/settings 10 50` | 10 parallel requests, 50ms delay |
| `/logout` | Logout |

## Password badalna
`bot.py` ke upar `ADMIN_PASSWORD = "ldc"` mein `"ldc"` badal dein,
ya hosting pe `ADMIN_PASSWORD` environment variable set karein.

## Zaroori baatein
- Speed: default (5 parallel, 100ms delay) pe takreeban 50 calls/second tak. Tez karna ho to `/settings 20 0`.
- Bahut zyada calls pe aap ki API rate-limit ya block kar sakti hai; woh calls ✖ mein dikhengi.
- Bot restart ho to chalta hua kaam ruk jata hai (APIs aur login save rehte hain), dobara `/run` karein.
