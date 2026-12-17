# -*- coding: utf-8 -*-
"""
LDC Multi API Caller - Telegram Bot (Telethon version)

Bot ko APIs bhejein, count dein (unlimited), aur bot har API ko utni baar call karega.
Progress (%) usi message mein live update hota hai.

Yeh version Telegram app wale raaste (MTProto) se judta hai, is liye jahan
api.telegram.org block ho wahan bhi chal sakta hai.

Run:  python bot.py
"""

# =====================================================================
#  👇👇  APNI 3 CHEEZEIN YAHAN DAALEIN  👇👇
#
#  BOT_TOKEN : @BotFather se          jaise "1234567890:AAH-abc..."
#  API_ID    : my.telegram.org se     jaise 1234567   (sirf number, quotes NAHI)
#  API_HASH  : my.telegram.org se     jaise "0123456789abcdef0123456789abcdef"
# =====================================================================
BOT_TOKEN = "PASTE_YOUR_BOT_TOKEN_HERE"
API_ID = 0
API_HASH = "PASTE_YOUR_API_HASH_HERE"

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
    """Agar telethon / httpx install nahi hain to khud install kar deta hai (Termux ke liye)."""
    try:
        import telethon  # noqa: F401
        import httpx  # noqa: F401
        return
    except ImportError:
        pass
    print("📦 Zaroori packages install ho rahe hain (telethon, httpx), thoda intezar karein...", flush=True)
    cmd = [sys.executable, "-m", "pip", "install", "telethon>=1.36,<2", "httpx"]
    if subprocess.call(cmd) != 0:
        print("\n❌ Install nahi ho saka. Yeh command khud chalayein aur error yahan bhejein:\n"
              f"   {sys.executable} -m pip install telethon httpx\n")
        sys.exit(1)
    print("✅ Install ho gaya, bot start ho raha hai...\n", flush=True)


_ensure_packages()

import httpx  # noqa: E402
from telethon import Button, TelegramClient, events  # noqa: E402
from telethon.errors import (AccessTokenInvalidError, ApiIdInvalidError, FloodWaitError,  # noqa: E402
                             MessageNotModifiedError)

HERE = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(HERE, "data.json")
SESSION_FILE = os.path.join(HERE, "ldc_bot")          # ldc_bot.session ban jati hai

ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD") or ADMIN_PASSWORD
REQUEST_TIMEOUT = 20          # seconds per API call
PROGRESS_EVERY = 2.5          # seconds between progress message updates
DEFAULT_THREADS = 5
DEFAULT_DELAY = 100           # ms
MAX_THREADS = 50

logging.basicConfig(format="%(asctime)s %(levelname)s %(message)s", level=logging.INFO)
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("telethon").setLevel(logging.WARNING)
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


STATE = {}   # user_id -> "password" | "api" | "count"


# ======================= buttons / text =======================

def main_menu():
    return [
        [Button.inline("➕ Add API", b"add"), Button.inline("📋 My APIs", b"list")],
        [Button.inline("🚀 Start", b"start"), Button.inline("⏹ Stop", b"stop")],
        [Button.inline("⚙️ Settings", b"settings"), Button.inline("🗑 Clear APIs", b"clear")],
    ]


STOP_BTN = [[Button.inline("⏹ Stop", b"stop")]]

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


def api_list_text(cfg):
    if not cfg["apis"]:
        return "📋 Abhi koi API add nahi hai. API link bhejein."
    lines = [f"<b>{i + 1}.</b> <code>{esc(u)}</code>" for i, u in enumerate(cfg["apis"])]
    return f"📋 <b>Aap ki APIs ({len(cfg['apis'])}):</b>\n" + "\n".join(lines)


# ======================= job runner =======================

class Job:
    def __init__(self, apis, count, threads, delay):
        self.apis = [{"url": u, "ok": 0, "err": 0, "attempts": 0, "inflight": 0,
                      "failed_out": False, "last": ""} for u in apis]
        self.count = count
        self.total = len(apis) * count            # SUCCESS target (100%)
        self.threads = max(1, min(MAX_THREADS, threads, max(1, self.total)))
        self.delay = delay
        self.max_fail = max(30, count * 4)         # retry cap per API (infinite loop se bachne ke liye)
        self.rr = 0
        self.ok = self.err = 0
        self.stopped = False
        self.started = time.time()
        self.finished = None

    @property
    def done(self):
        return self.ok

    def progress_text(self):
        pct = min(100, int(self.ok * 100 / self.total)) if self.total else 0
        bar = "█" * (pct // 10) + "░" * (10 - pct // 10)
        secs = int((self.finished or time.time()) - self.started)
        if self.finished:
            if self.stopped:
                head = "⏹ <b>Ruk gaya</b>"
            elif self.ok >= self.total:
                head = "✅ <b>Mukammal! 100%</b>"
            else:
                head = "⚠️ <b>Done — kuch API retry-cap tak fail</b>"
        else:
            head = "🚀 <b>Chal raha hai... (fail → retry)</b>"
        lines = [head, f"<code>[{bar}] {pct}%</code>",
                 f"✔ {self.ok} / {self.total}   ✖ {self.err} fail   ⏱ {secs}s", ""]
        for i, a in enumerate(self.apis[:15]):
            st = "gave up" if a["failed_out"] else ("done ✅" if a["ok"] >= self.count else "…")
            lines.append(f"<b>API {i + 1}:</b> ✔{a['ok']}/{self.count} ✖{a['err']} {st} "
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
        n = len(job.apis)

        def pick():
            # round-robin: woh API jise abhi aur SUCCESS chahiye (ok + inflight < count) aur jo fail-out nahi hui
            for _ in range(n):
                a = job.apis[job.rr % n]
                job.rr += 1
                if a["failed_out"]:
                    continue
                if (a["ok"] + a["inflight"]) < job.count:
                    return a
            return None

        async def worker():
            while not job.stopped:
                api = pick()
                if api is None:
                    if not any((not a["failed_out"]) and (a["ok"] + a["inflight"]) < job.count
                               for a in job.apis):
                        break
                    await asyncio.sleep(0.05)
                    continue
                api["inflight"] += 1
                ok, info = await call_api(session, api)
                api["inflight"] -= 1
                api["attempts"] += 1
                api["last"] = info
                if ok:
                    api["ok"] += 1
                    job.ok += 1
                else:
                    api["err"] += 1
                    job.err += 1
                    if api["err"] >= job.max_fail and api["ok"] < job.count:
                        api["failed_out"] = True   # bahut fail — chhod do, baaki chalte rahein
                if job.delay and not job.stopped:
                    await asyncio.sleep(job.delay / 1000)

        await asyncio.gather(*(worker() for _ in range(job.threads)))
    job.finished = time.time()


async def safe_edit(msg, text, buttons=None):
    try:
        await msg.edit(text, parse_mode="html", buttons=buttons)
    except MessageNotModifiedError:
        pass
    except FloodWaitError as e:
        await asyncio.sleep(e.seconds)
    except Exception as e:  # network hiccup: skip this update, try again next tick
        log.warning("edit failed: %s", e)


JOBS = {}   # chat_id -> Job


async def start_job(event, count):
    chat_id = event.chat_id
    cfg = chat_cfg(chat_id)
    if not cfg["apis"]:
        await event.respond("❗ Pehle koi API add karein (link bhejein).")
        return
    running = JOBS.get(chat_id)
    if running and not running.finished:
        await event.respond("⏳ Ek kaam pehle se chal raha hai. /stop karein ya intezar karein.")
        return

    job = Job(cfg["apis"], count, cfg["threads"], cfg["delay"])
    JOBS[chat_id] = job
    msg = await event.respond(
        f"🚀 Start: {len(job.apis)} API × {count} = <b>{job.total}</b> SUCCESS target "
        f"({job.threads} parallel · fail → retry)",
        parse_mode="html", buttons=STOP_BTN)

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
            await event.respond(f"⚠️ Error: {esc(e)}")
        await safe_edit(msg, job.progress_text(), main_menu())
        log.info("chat %s job done: %s/%s ok=%s err=%s", chat_id, job.done, job.total, job.ok, job.err)

    asyncio.get_running_loop().create_task(runner())


# ======================= actions =======================

async def show_menu(event):
    cfg = chat_cfg(event.chat_id)
    await event.respond(
        f"👋 <b>LDC Multi API Caller</b>\n\nAPIs: {len(cfg['apis'])}  ·  Parallel: {cfg['threads']}  ·  "
        f"Delay: {cfg['delay']}ms\n\nAPI link bhejein ya neeche button dabayein.",
        parse_mode="html", buttons=main_menu())


async def add_urls(event, urls):
    cfg = chat_cfg(event.chat_id)
    added = 0
    for u in urls:
        u = u.strip().rstrip(".,)")
        if u and u not in cfg["apis"]:
            cfg["apis"].append(u)
            added += 1
    save_data()
    await event.respond(f"✅ {added} API add ho gayi. Total: <b>{len(cfg['apis'])}</b>\n\n"
                        f"Aur link bhejein, ya 🚀 Start dabayein.", parse_mode="html", buttons=main_menu())


async def do_stop(event):
    job = JOBS.get(event.chat_id)
    if job and not job.finished:
        job.stopped = True
        await event.respond("⏹ Rok raha hoon...")
    else:
        await event.respond("Koi kaam nahi chal raha.")


async def do_settings(event, args):
    cfg = chat_cfg(event.chat_id)
    if args:
        try:
            cfg["threads"] = max(1, min(MAX_THREADS, int(args[0])))
            if len(args) >= 2:
                cfg["delay"] = max(0, min(60000, int(args[1])))
            save_data()
        except ValueError:
            pass
    await event.respond(
        f"⚙️ <b>Settings</b>\nParallel requests: <b>{cfg['threads']}</b> (1–{MAX_THREADS})\n"
        f"Delay: <b>{cfg['delay']} ms</b>\n\nBadalne ke liye: <code>/settings 10 50</code>\n"
        f"(10 parallel, 50ms delay)", parse_mode="html")


async def do_clear(event):
    chat_cfg(event.chat_id)["apis"] = []
    save_data()
    await event.respond("🗑 Saari APIs hata di gayin.", buttons=main_menu())


async def ask_count(event):
    STATE[event.sender_id] = "count"
    await event.respond("🔢 Har API kitni baar call karni hai? Number likhein (jaise 100):")


async def ask_api(event):
    STATE[event.sender_id] = "api"
    await event.respond("🔗 API link bhejein (kai links ho to har line pe ek):")


# ======================= handlers =======================

async def on_message(event):
    if not event.is_private:
        return
    text = (event.raw_text or "").strip()
    uid = event.sender_id

    # ---- login ----
    if not is_authorized(uid):
        if STATE.get(uid) == "password" and text.lower() == ADMIN_PASSWORD.lower():
            DATA["authorized"].append(uid)
            save_data()
            STATE.pop(uid, None)
            await event.respond("✅ Login ho gaya!")
            await show_menu(event)
        elif STATE.get(uid) == "password" and not text.startswith("/"):
            await event.respond("❌ Galat password. Dobara bhejein:")
        else:
            STATE[uid] = "password"
            await event.respond("🔒 Password bhejein:")
        return

    # ---- commands ----
    if text.startswith("/"):
        parts = text.split()
        cmd = parts[0][1:].split("@")[0].lower()
        args = parts[1:]
        STATE.pop(uid, None)
        cfg = chat_cfg(event.chat_id)
        if cmd == "start":
            await show_menu(event)
        elif cmd == "help":
            await event.respond(HELP_TEXT, parse_mode="html", buttons=main_menu())
        elif cmd == "add":
            urls = [a if a.lower().startswith(("http://", "https://")) else "https://" + a for a in args]
            await (add_urls(event, urls) if urls else ask_api(event))
        elif cmd == "list":
            await event.respond(api_list_text(cfg), parse_mode="html", buttons=main_menu())
        elif cmd == "remove":
            try:
                removed = cfg["apis"].pop(int(args[0]) - 1)
                save_data()
                await event.respond(f"🗑 Hata di: <code>{esc(removed)}</code>", parse_mode="html")
            except (IndexError, ValueError):
                await event.respond("Aise likhein: /remove 2  (number /list se dekhein)")
        elif cmd == "clear":
            await do_clear(event)
        elif cmd == "run":
            if args and args[0].replace(",", "").isdigit() and int(args[0].replace(",", "")) >= 1:
                await start_job(event, int(args[0].replace(",", "")))
            else:
                await ask_count(event)
        elif cmd == "stop":
            await do_stop(event)
        elif cmd == "settings":
            await do_settings(event, args)
        elif cmd == "logout":
            if uid in DATA["authorized"]:
                DATA["authorized"].remove(uid)
                save_data()
            await event.respond("👋 Logout ho gaye. Dobara /start karein.")
        else:
            await event.respond(HELP_TEXT, parse_mode="html", buttons=main_menu())
        return

    # ---- links ----
    urls = URL_RE.findall(text)
    if urls:
        STATE.pop(uid, None)
        await add_urls(event, urls)
        return

    # ---- waiting for count ----
    waiting = STATE.get(uid)
    if waiting == "count":
        num = text.replace(",", "")
        if num.isdigit() and int(num) >= 1:
            STATE.pop(uid, None)
            await start_job(event, int(num))
        else:
            await event.respond("Sirf number likhein, jaise 100")
        return
    if waiting == "api":
        await event.respond("Yeh link nahi lag raha. http:// ya https:// wala link bhejein.")
        return

    await event.respond(HELP_TEXT, parse_mode="html", buttons=main_menu())


async def on_button(event):
    uid = event.sender_id
    if not is_authorized(uid):
        STATE[uid] = "password"
        await event.answer()
        await event.respond("🔒 Password bhejein:")
        return
    await event.answer()
    action = event.data.decode()
    if action == "add":
        await ask_api(event)
    elif action == "list":
        await event.respond(api_list_text(chat_cfg(event.chat_id)), parse_mode="html", buttons=main_menu())
    elif action == "start":
        await ask_count(event)
    elif action == "stop":
        await do_stop(event)
    elif action == "settings":
        await do_settings(event, [])
    elif action == "clear":
        await do_clear(event)


# ======================= main =======================

def read_config():
    token = BOT_TOKEN.strip()
    if not token or token.startswith("PASTE_"):
        token = os.environ.get("BOT_TOKEN", "").strip()
    if not token and os.path.exists(os.path.join(HERE, "bot.token")):
        with open(os.path.join(HERE, "bot.token"), "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and not line.startswith("PASTE_"):
                    token = line
                    break
    api_id = API_ID or os.environ.get("API_ID", "0")
    api_hash = API_HASH.strip()
    if not api_hash or api_hash.startswith("PASTE_"):
        api_hash = os.environ.get("API_HASH", "").strip()

    problems = []
    if not token or ":" not in token:
        problems.append('BOT_TOKEN = "..."   (BotFather se)')
    try:
        api_id = int(str(api_id).strip())
        if api_id <= 0:
            raise ValueError
    except ValueError:
        problems.append("API_ID = 1234567   (my.telegram.org se, sirf number)")
        api_id = 0
    if len(api_hash) != 32:
        problems.append('API_HASH = "..."   (my.telegram.org se, 32 akshar ka code)')
    if problems:
        raise SystemExit("❌ bot.py ke upar yeh cheezein theek se nahi daali gayin:\n   • "
                         + "\n   • ".join(problems))
    return token, api_id, api_hash


async def run():
    token, api_id, api_hash = read_config()
    client = TelegramClient(SESSION_FILE, api_id, api_hash, connection_retries=None, retry_delay=5)
    client.add_event_handler(on_message, events.NewMessage(incoming=True))
    client.add_event_handler(on_button, events.CallbackQuery())

    print("⏳ Telegram se connect ho raha hai...", flush=True)

    async def still_waiting():
        waited = 0
        while True:
            await asyncio.sleep(30)
            waited += 30
            print(f"⏳ {waited} second ho gaye, abhi bhi Telegram se connect ho raha hai...\n"
                  "   Agar Telegram app bhi nahi chal rahi to internet check karein ya VPN on karein.\n"
                  "   Bot khud try karta rahega. (rokne ke liye Ctrl+C)", flush=True)

    waiter = asyncio.create_task(still_waiting())
    try:
        await client.start(bot_token=token)
    except AccessTokenInvalidError:
        raise SystemExit("❌ BOT_TOKEN galat hai. BotFather se sahi token copy karke bot.py mein daalein.")
    except ApiIdInvalidError:
        raise SystemExit("❌ API_ID / API_HASH galat hai. my.telegram.org se dobara copy karein.")
    finally:
        waiter.cancel()
    me = await client.get_me()
    print(f"✅ Bot chal raha hai: @{me.username}   (rokne ke liye Ctrl+C)", flush=True)
    await client.run_until_disconnected()


def main():
    print("🤖 LDC bot start ho raha hai...", flush=True)
    try:
        asyncio.run(run())
    except KeyboardInterrupt:
        print("\n👋 Bot band kar diya.")


if __name__ == "__main__":
    main()
