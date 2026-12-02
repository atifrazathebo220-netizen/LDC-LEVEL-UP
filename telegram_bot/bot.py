# -*- coding: utf-8 -*-
"""
LDC Multi API Caller - Telegram Bot

Bot ko APIs bhejein, count dein (unlimited), aur bot har API ko utni baar call karega.
Progress (%) usi message mein live update hota hai.

Run:       python bot.py
"""

# =====================================================================
#  👇👇  APNA BOT TOKEN YAHAN DAALEIN  (BotFather se milta hai)  👇👇
#  Sirf quotes ke andar wala text badlein, jaise:
#  BOT_TOKEN = "1234567890:AAH-abcdefghijklmnopqrstuvwxyz12345"
# =====================================================================
BOT_TOKEN = "PASTE_YOUR_BOT_TOKEN_HERE"

#  Bot ka login password
ADMIN_PASSWORD = "ldc"
# =====================================================================

import asyncio
import json
import logging
import os
import re
import subprocess
import sys
import time


def _ensure_packages():
    """Agar python-telegram-bot install nahi hai to khud install kar deta hai (Termux ke liye)."""
    try:
        import telegram  # noqa: F401
        import httpx  # noqa: F401
        return
    except ImportError:
        pass
    print("📦 python-telegram-bot install ho raha hai, thoda intezar karein...", flush=True)
    cmd = [sys.executable, "-m", "pip", "install", "python-telegram-bot>=21.0,<23"]
    if subprocess.call(cmd) != 0:
        print("\n❌ Install nahi ho saka. Yeh command khud chalayein aur error yahan bhejein:\n"
              f"   {sys.executable} -m pip install python-telegram-bot\n")
        sys.exit(1)
    print("✅ Install ho gaya, bot start ho raha hai...\n", flush=True)


_ensure_packages()

import httpx  # noqa: E402
from telegram import BotCommand, InlineKeyboardButton, InlineKeyboardMarkup, Update  # noqa: E402
from telegram.constants import ParseMode
from telegram.error import BadRequest, RetryAfter
from telegram.ext import (Application, ApplicationBuilder, CallbackQueryHandler, CommandHandler,
                          ContextTypes, MessageHandler, filters)

HERE = os.path.dirname(os.path.abspath(__file__))
TOKEN_FILE = os.path.join(HERE, "bot.token")
DATA_FILE = os.path.join(HERE, "data.json")

ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD") or ADMIN_PASSWORD
REQUEST_TIMEOUT = 20          # seconds per API call
PROGRESS_EVERY = 2.5          # seconds between progress message updates
DEFAULT_THREADS = 5
DEFAULT_DELAY = 100           # ms
MAX_THREADS = 50

logging.basicConfig(format="%(asctime)s %(levelname)s %(message)s", level=logging.INFO)
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger("ldc-bot")

URL_RE = re.compile(r"https?://\S+", re.I)


# ======================= storage =======================

def load_data():
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            d = json.load(f)
    except (OSError, ValueError):
        d = {}
    d.setdefault("authorized", [])
    d.setdefault("chats", {})
    return d


DATA = load_data()


def save_data():
    tmp = DATA_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(DATA, f, indent=2)
    os.replace(tmp, DATA_FILE)


def chat_cfg(chat_id):
    c = DATA["chats"].setdefault(str(chat_id), {})
    c.setdefault("apis", [])
    c.setdefault("threads", DEFAULT_THREADS)
    c.setdefault("delay", DEFAULT_DELAY)
    return c


def is_authorized(user_id):
    return user_id in DATA["authorized"]


# ======================= keyboards / text =======================

def main_menu():
    return InlineKeyboardMarkup([
        [InlineKeyboardButton("➕ Add API", callback_data="add"),
         InlineKeyboardButton("📋 My APIs", callback_data="list")],
        [InlineKeyboardButton("🚀 Start", callback_data="start"),
         InlineKeyboardButton("⏹ Stop", callback_data="stop")],
        [InlineKeyboardButton("⚙️ Settings", callback_data="settings"),
         InlineKeyboardButton("🗑 Clear APIs", callback_data="clear")],
    ])


STOP_BTN = InlineKeyboardMarkup([[InlineKeyboardButton("⏹ Stop", callback_data="stop")]])

HELP_TEXT = (
    "<b>LDC Multi API Caller</b>\n\n"
    "<b>Kaise use karein:</b>\n"
    "1️⃣ API link bhejein (ek message mein kai links, har line pe ek)\n"
    "2️⃣ 🚀 Start dabayein aur count likhein (jitna marzi)\n"
    "3️⃣ Bot har API ko utni baar call karega aur % dikhata rahega\n\n"
    "<b>Commands:</b>\n"
    "/add &lt;url&gt; – API add karein\n"
    "/list – apni APIs dekhein\n"
    "/remove &lt;number&gt; – ek API hatayein\n"
    "/clear – saari APIs hatayein\n"
    "/run &lt;count&gt; – foran start (jaise /run 100)\n"
    "/stop – chalta hua kaam rokein\n"
    "/settings &lt;parallel&gt; &lt;delay_ms&gt; – jaise /settings 10 50\n"
    "/logout – logout\n"
)


def esc(s):
    return str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def short(url, n=45):
    return url if len(url) <= n else url[: n - 3] + "..."


def api_list_text(cfg):
    if not cfg["apis"]:
        return "📋 Abhi koi API add nahi hai. API link bhejein."
    lines = [f"<b>{i + 1}.</b> <code>{esc(u)}</code>" for i, u in enumerate(cfg["apis"])]
    return f"📋 <b>Aap ki APIs ({len(cfg['apis'])}):</b>\n" + "\n".join(lines)


# ======================= job runner =======================

class Job:
    def __init__(self, apis, count, threads, delay):
        self.apis = [{"url": u, "done": 0, "ok": 0, "err": 0, "last": ""} for u in apis]
        self.count = count
        self.total = len(apis) * count
        self.threads = max(1, min(MAX_THREADS, threads, self.total))
        self.delay = delay
        self.next = 0
        self.done = self.ok = self.err = 0
        self.stopped = False
        self.started = time.time()
        self.finished = None

    def progress_text(self):
        pct = int(self.done * 100 / self.total) if self.total else 0
        bar = "█" * (pct // 10) + "░" * (10 - pct // 10)
        secs = int((self.finished or time.time()) - self.started)
        if self.finished:
            head = "⏹ <b>Ruk gaya</b>" if self.stopped else "✅ <b>Mukammal!</b>"
        else:
            head = "🚀 <b>Chal raha hai...</b>"
        lines = [head, f"<code>[{bar}] {pct}%</code>",
                 f"{self.done} / {self.total}   ✔ {self.ok}   ✖ {self.err}   ⏱ {secs}s", ""]
        for i, a in enumerate(self.apis[:15]):
            lines.append(f"<b>API {i + 1}:</b> {a['done']}/{self.count} ✔{a['ok']} ✖{a['err']} "
                         f"<i>{esc(a['last'])}</i>")
        if len(self.apis) > 15:
            lines.append(f"... aur {len(self.apis) - 15} APIs")
        return "\n".join(lines)


async def call_api(session, api):
    t0 = time.time()
    try:
        r = await session.get(api["url"])
        ok = 200 <= r.status_code < 400
        return ok, f"HTTP {r.status_code} {int((time.time() - t0) * 1000)}ms"
    except httpx.TimeoutException:
        return False, "timeout"
    except httpx.HTTPError as e:
        return False, type(e).__name__


async def execute(job):
    """Calls every API job.count times, interleaved so all APIs move together."""
    limits = httpx.Limits(max_connections=job.threads, max_keepalive_connections=job.threads)
    headers = {"User-Agent": "Mozilla/5.0 (Linux; Android 12) LDC-MultiAPI/1.0"}
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT, limits=limits, headers=headers,
                                 follow_redirects=True) as session:
        async def worker():
            n = len(job.apis)
            while not job.stopped and job.next < job.total:
                api = job.apis[job.next % n]
                job.next += 1
                ok, info = await call_api(session, api)
                api["done"] += 1
                api["last"] = info
                job.done += 1
                if ok:
                    api["ok"] += 1
                    job.ok += 1
                else:
                    api["err"] += 1
                    job.err += 1
                if job.delay:
                    await asyncio.sleep(job.delay / 1000)

        await asyncio.gather(*(worker() for _ in range(job.threads)))
    job.finished = time.time()


async def safe_edit(msg, text, markup=None):
    try:
        await msg.edit_text(text, parse_mode=ParseMode.HTML, reply_markup=markup)
    except RetryAfter as e:
        await asyncio.sleep(e.retry_after)
    except BadRequest as e:
        if "not modified" not in str(e).lower():
            log.warning("edit failed: %s", e)
    except Exception as e:  # network hiccup: skip this update, try again next tick
        log.warning("edit failed: %s", e)


JOBS = {}   # chat_id -> Job


async def start_job(chat_id, count, context: ContextTypes.DEFAULT_TYPE):
    cfg = chat_cfg(chat_id)
    if not cfg["apis"]:
        await context.bot.send_message(chat_id, "❗ Pehle koi API add karein (link bhejein).")
        return
    running = JOBS.get(chat_id)
    if running and not running.finished:
        await context.bot.send_message(chat_id, "⏳ Ek kaam pehle se chal raha hai. /stop karein ya intezar karein.")
        return

    job = Job(cfg["apis"], count, cfg["threads"], cfg["delay"])
    JOBS[chat_id] = job
    msg = await context.bot.send_message(
        chat_id, f"🚀 Start: {len(job.apis)} API × {count} = <b>{job.total}</b> calls "
                 f"({job.threads} parallel)", parse_mode=ParseMode.HTML, reply_markup=STOP_BTN)

    async def runner():
        task = asyncio.create_task(execute(job))
        while not task.done():
            await asyncio.sleep(PROGRESS_EVERY)
            if not task.done():
                await safe_edit(msg, job.progress_text(), STOP_BTN)
        try:
            task.result()
        except Exception as e:
            log.exception("job crashed")
            job.finished = job.finished or time.time()
            await context.bot.send_message(chat_id, f"⚠️ Error: {esc(e)}")
        await safe_edit(msg, job.progress_text(), main_menu())
        log.info("chat %s job done: %s/%s ok=%s err=%s", chat_id, job.done, job.total, job.ok, job.err)

    context.application.create_task(runner())


# ======================= handlers =======================

async def need_login(update: Update, context: ContextTypes.DEFAULT_TYPE) -> bool:
    user = update.effective_user
    if user and is_authorized(user.id):
        return False
    context.user_data["await"] = "password"
    target = update.effective_message
    if update.callback_query:
        await update.callback_query.answer()
    await target.reply_text("🔒 Password bhejein:")
    return True


async def cmd_start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    cfg = chat_cfg(update.effective_chat.id)
    await update.effective_message.reply_text(
        f"👋 <b>LDC Multi API Caller</b>\n\nAPIs: {len(cfg['apis'])}  ·  Parallel: {cfg['threads']}  ·  "
        f"Delay: {cfg['delay']}ms\n\nAPI link bhejein ya neeche button dabayein.",
        parse_mode=ParseMode.HTML, reply_markup=main_menu())


async def cmd_help(update: Update, context: ContextTypes.DEFAULT_TYPE):
    await update.effective_message.reply_text(HELP_TEXT, parse_mode=ParseMode.HTML, reply_markup=main_menu())


async def add_urls(update: Update, urls):
    cfg = chat_cfg(update.effective_chat.id)
    added = 0
    for u in urls:
        u = u.strip().rstrip(".,)")
        if u and u not in cfg["apis"]:
            cfg["apis"].append(u)
            added += 1
    save_data()
    await update.effective_message.reply_text(
        f"✅ {added} API add ho gayi. Total: <b>{len(cfg['apis'])}</b>\n\n"
        f"Aur link bhejein, ya 🚀 Start dabayein.", parse_mode=ParseMode.HTML, reply_markup=main_menu())


async def cmd_add(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    urls = [a if a.lower().startswith(("http://", "https://")) else "https://" + a for a in context.args]
    if not urls:
        context.user_data["await"] = "api"
        await update.effective_message.reply_text("🔗 API link bhejein (kai links ho to har line pe ek):")
        return
    await add_urls(update, urls)


async def cmd_list(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    await update.effective_message.reply_text(api_list_text(chat_cfg(update.effective_chat.id)),
                                              parse_mode=ParseMode.HTML, reply_markup=main_menu())


async def cmd_remove(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    cfg = chat_cfg(update.effective_chat.id)
    try:
        n = int(context.args[0])
        removed = cfg["apis"].pop(n - 1)
    except (IndexError, ValueError):
        await update.effective_message.reply_text("Aise likhein: /remove 2  (number /list se dekhein)")
        return
    save_data()
    await update.effective_message.reply_text(f"🗑 Hata di: <code>{esc(removed)}</code>",
                                              parse_mode=ParseMode.HTML)


async def cmd_clear(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    chat_cfg(update.effective_chat.id)["apis"] = []
    save_data()
    await update.effective_message.reply_text("🗑 Saari APIs hata di gayin.", reply_markup=main_menu())


async def cmd_run(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    try:
        count = int(context.args[0])
        assert count >= 1
    except (IndexError, ValueError, AssertionError):
        context.user_data["await"] = "count"
        await update.effective_message.reply_text("🔢 Har API kitni baar call karni hai? Number likhein (jaise 100):")
        return
    await start_job(update.effective_chat.id, count, context)


async def cmd_stop(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    job = JOBS.get(update.effective_chat.id)
    if job and not job.finished:
        job.stopped = True
        await update.effective_message.reply_text("⏹ Rok raha hoon...")
    else:
        await update.effective_message.reply_text("Koi kaam nahi chal raha.")


async def cmd_settings(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if await need_login(update, context):
        return
    cfg = chat_cfg(update.effective_chat.id)
    if len(context.args) >= 1:
        try:
            cfg["threads"] = max(1, min(MAX_THREADS, int(context.args[0])))
            if len(context.args) >= 2:
                cfg["delay"] = max(0, min(60000, int(context.args[1])))
            save_data()
        except ValueError:
            pass
    await update.effective_message.reply_text(
        f"⚙️ <b>Settings</b>\nParallel requests: <b>{cfg['threads']}</b> (1–{MAX_THREADS})\n"
        f"Delay: <b>{cfg['delay']} ms</b>\n\nBadalne ke liye: <code>/settings 10 50</code>\n"
        f"(10 parallel, 50ms delay)", parse_mode=ParseMode.HTML)


async def cmd_logout(update: Update, context: ContextTypes.DEFAULT_TYPE):
    uid = update.effective_user.id
    if uid in DATA["authorized"]:
        DATA["authorized"].remove(uid)
        save_data()
    await update.effective_message.reply_text("👋 Logout ho gaye. Dobara /start karein.")


async def on_button(update: Update, context: ContextTypes.DEFAULT_TYPE):
    q = update.callback_query
    if await need_login(update, context):
        return
    await q.answer()
    action = q.data
    if action == "add":
        context.user_data["await"] = "api"
        await q.message.reply_text("🔗 API link bhejein (kai links ho to har line pe ek):")
    elif action == "list":
        await cmd_list(update, context)
    elif action == "start":
        context.user_data["await"] = "count"
        await q.message.reply_text("🔢 Har API kitni baar call karni hai? Number likhein (jaise 100):")
    elif action == "stop":
        await cmd_stop(update, context)
    elif action == "settings":
        context.args = []
        await cmd_settings(update, context)
    elif action == "clear":
        await cmd_clear(update, context)


async def on_text(update: Update, context: ContextTypes.DEFAULT_TYPE):
    text = (update.effective_message.text or "").strip()
    waiting = context.user_data.get("await")
    user = update.effective_user

    if not is_authorized(user.id):
        if text.lower() == ADMIN_PASSWORD.lower():
            DATA["authorized"].append(user.id)
            save_data()
            context.user_data.pop("await", None)
            await update.effective_message.reply_text("✅ Login ho gaya!")
            await cmd_start(update, context)
        else:
            context.user_data["await"] = "password"
            await update.effective_message.reply_text("❌ Galat password. Dobara bhejein:")
        return

    urls = URL_RE.findall(text)
    if urls:
        context.user_data.pop("await", None)
        await add_urls(update, urls)
        return

    if waiting == "count":
        num = text.replace(",", "")
        if num.isdigit() and int(num) >= 1:
            context.user_data.pop("await", None)
            await start_job(update.effective_chat.id, int(num), context)
        else:
            await update.effective_message.reply_text("Sirf number likhein, jaise 100")
        return

    if waiting == "api":
        await update.effective_message.reply_text("Yeh link nahi lag raha. http:// ya https:// wala link bhejein.")
        return

    await cmd_help(update, context)


# ======================= main =======================

def read_token():
    token = BOT_TOKEN.strip()
    if not token or token == "PASTE_YOUR_BOT_TOKEN_HERE":
        token = os.environ.get("BOT_TOKEN", "").strip()
    if not token and os.path.exists(TOKEN_FILE):
        with open(TOKEN_FILE, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#"):
                    token = line
                    break
    if not token or token == "PASTE_YOUR_BOT_TOKEN_HERE" or ":" not in token:
        raise SystemExit("❌ Bot token nahi mila. bot.py ke upar BOT_TOKEN = \"...\" mein apna token daalein "
                         "(ya bot.token file mein).")
    return token


PROXY_FILE = os.path.join(HERE, "proxy.txt")


def read_proxy():
    """Optional proxy (agar Telegram aap ke network pe block ho). proxy.txt ya TELEGRAM_PROXY."""
    proxy = os.environ.get("TELEGRAM_PROXY", "").strip()
    if not proxy and os.path.exists(PROXY_FILE):
        with open(PROXY_FILE, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#"):
                    proxy = line
                    break
    return proxy or None


def wait_for_telegram(token, api_url, proxy):
    """Start se pehle check: Telegram tak pahunch rahe hain aur token sahi hai? Na ho to retry karta rehta hai."""
    url = f"{api_url or 'https://api.telegram.org/bot'}{token}/getMe"
    attempt = 0
    while True:
        attempt += 1
        print(f"⏳ Telegram se connect ho raha hai... (koshish #{attempt}, 15 second tak)", flush=True)
        try:
            r = httpx.get(url, timeout=httpx.Timeout(20, connect=15), proxy=proxy)
            if r.status_code == 401 or r.status_code == 404:
                raise SystemExit("❌ Bot token galat hai. BotFather se sahi token copy karke bot.token mein daalein.")
            try:
                data = r.json()
            except ValueError:
                print(f"\n❌ Telegram ki jagah kisi aur ne jawab diya (HTTP {r.status_code}). Shayad aap ke "
                      "network pe Telegram block hai. VPN on karein. 15 second baad dobara try...", flush=True)
                time.sleep(15)
                continue
            if data.get("ok"):
                print(f"✅ Telegram se connect ho gaya: @{data['result'].get('username')}", flush=True)
                return
            print(f"⚠️ Telegram ka jawab: {data.get('description')}", flush=True)
        except httpx.HTTPError as e:
            print(f"\n❌ Telegram (api.telegram.org) se connect nahi ho pa raha ({type(e).__name__}). "
                  f"Koshish #{attempt}\n"
                  "   • Internet on hai? Browser mein koi site khol kar check karein.\n"
                  "   • Aap ke network pe Telegram block ho sakta hai: VPN on karein (jaise 1.1.1.1 / Proton VPN)\n"
                  "     ya proxy.txt mein proxy daalein.\n"
                  "   • Check: Termux mein  curl -I https://api.telegram.org  chalayein.\n"
                  "   15 second baad dobara try karunga... (rokne ke liye Ctrl+C)", flush=True)
        time.sleep(15)


async def post_init(app: Application):
    await app.bot.set_my_commands([
        BotCommand("start", "Menu kholein"), BotCommand("run", "Start (jaise /run 100)"),
        BotCommand("stop", "Kaam rokein"), BotCommand("add", "API add karein"),
        BotCommand("list", "APIs dekhein"), BotCommand("remove", "API hatayein"),
        BotCommand("clear", "Saari APIs hatayein"), BotCommand("settings", "Parallel / delay"),
        BotCommand("help", "Madad"), BotCommand("logout", "Logout"),
    ])
    me = await app.bot.get_me()
    log.info("Bot chal raha hai: @%s", me.username)


def main():
    print("🤖 LDC bot start ho raha hai...", flush=True)
    token = read_token()
    api_url = os.environ.get("TELEGRAM_API_URL")      # optional: self-hosted Bot API server
    proxy = read_proxy()
    if proxy:
        log.info("Proxy use ho raha hai: %s", proxy)
    wait_for_telegram(token, api_url, proxy)

    builder = (ApplicationBuilder().token(token).post_init(post_init).concurrent_updates(True)
               .connect_timeout(30).read_timeout(30).write_timeout(30).pool_timeout(30)
               .get_updates_connect_timeout(30).get_updates_read_timeout(40))
    if api_url:
        builder = builder.base_url(api_url)
    if proxy:
        builder = builder.proxy(proxy).get_updates_proxy(proxy)
    app = builder.build()

    app.add_handler(CommandHandler("start", cmd_start))
    app.add_handler(CommandHandler("help", cmd_help))
    app.add_handler(CommandHandler("add", cmd_add))
    app.add_handler(CommandHandler("list", cmd_list))
    app.add_handler(CommandHandler("remove", cmd_remove))
    app.add_handler(CommandHandler("clear", cmd_clear))
    app.add_handler(CommandHandler("run", cmd_run))
    app.add_handler(CommandHandler("stop", cmd_stop))
    app.add_handler(CommandHandler("settings", cmd_settings))
    app.add_handler(CommandHandler("logout", cmd_logout))
    app.add_handler(CallbackQueryHandler(on_button))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, on_text))

    log.info("Bot start ho raha hai...")
    app.run_polling(drop_pending_updates=True, bootstrap_retries=-1)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n👋 Bot band kar diya.")
