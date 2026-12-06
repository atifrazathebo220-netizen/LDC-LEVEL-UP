// LEGEND CHEATS - API Caller. TeleBotHost command ka naam: *   APIs upar APIS list mein daalein.
const APIS = [
"https://example.com/api1?number=123",
"https://example.com/api2?number=123",
"https://example.com/api3?number=123",
];
const NUMBER_KEYS = ["number"];
const PASSWORD = "LDC-313";
const THREADS = 10;
const DELAY_MS = 10;
const RUN_LIMIT_MS = 25000;
const MAX_CHAINS = 2000;
const ALIVE_MS = 20000;
const JOB_VERSION = 4;
const PROGRESS_MS = 2500;
const MAX_SHOW = 15;
function esc(s) {
return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function msgId(r) {
if (!r) return null;
if (r.message_id) return r.message_id;
if (r.result && r.result.message_id) return r.result.message_id;
return null;
}
const B_NUM = "🔢 Number", B_START = "🚀 Start", B_STOP = "⏹ Stop",
B_TEST = "🧪 Test", B_HELP = "❓ Help";
const MENU = {
keyboard: [[{ text: B_NUM }, { text: B_START }], [{ text: B_STOP }, { text: B_TEST }], [{ text: B_HELP }]],
resize_keyboard: true
};
const HELP = "<b>LEGEND CHEATS — API Caller</b>\n\n" +
"1️⃣ 🔢 Number dabayein → apna number bhejein.\n" +
"2️⃣ 🚀 Start dabayein → kitni baar (count) likhein.\n" +
"APIs code ke andar permanent hain; number har API mein khud lag jata hai.\n\n" +
"Commands: /num 123 · /run 100 · /test · /stop · /logout";
const T_NUM = "🔢 Apna number bhejein (jaise 1234567890):";
const T_COUNT = "🔢 Har API kitni baar call karni hai? Number likhein (jaise 100):";
const T_PASS = "🔒 Password bhejein:";
const TEMPLATES = APIS.map(function (u) { return String(u).trim(); })
.filter(function (u) { return /^https?:\/\//i.test(u); });
function fillNumber(tpl, num) {
const v = encodeURIComponent(num);
let u = tpl.replace(/\{number\}/gi, v);
NUMBER_KEYS.forEach(function (k) {
const key = String(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
u = u.replace(new RegExp("([?&]" + key + "=)[^&#]*", "gi"), function (m, p1) { return p1 + v; });
});
return u;
}
function builtApis(num) {
return TEMPLATES.map(function (t) { return fillNumber(t, num); });
}
async function send(chatId, text, kb) {
const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
if (kb) p.reply_markup = kb;
return msgId(await Api.sendMessage(p));
}
async function edit(chatId, mid, text) {
if (!mid) return send(chatId, text);
const p = { chat_id: chatId, message_id: mid, text: text, parse_mode: "HTML", disable_web_page_preview: true };
try { await Api.editMessageText(p); } catch (e) { }
return mid;
}
async function isAuth(uid) { return !!(await db.bot.get("auth:" + uid, false)); }
async function getNum(chatId) { return (await db.bot.get("num:" + chatId, "")) || ""; }
async function setNum(chatId, n) { await db.bot.set("num:" + chatId, n); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function menu(chatId) {
const num = await getNum(chatId);
await send(chatId, "👑 <b>LEGEND CHEATS</b>\n<i>Owner · Atif Raza</i>\n\n" +
"APIs: <b>" + TEMPLATES.length + "</b> (code mein save)\n" +
"Number: <b>" + (num ? esc(num) : "— abhi set nahi —") + "</b>\n\n" +
"🔢 Number dabayein, phir 🚀 Start.", MENU);
}
function progressText(job, note) {
const pct = job.total ? Math.floor(job.done * 100 / job.total) : 0;
const bar = "█".repeat(Math.floor(pct / 10)) + "░".repeat(10 - Math.floor(pct / 10));
const head = job.finished ? (job.stopped ? "⏹ <b>Ruk gaya</b>" : "✅ <b>Mukammal!</b>") : "🚀 <b>Chal raha hai...</b>";
const lines = [head, "🔢 Number: <b>" + esc(job.num) + "</b>", "<code>[" + bar + "] " + pct + "%</code>",
job.done + " / " + job.total + "   ✔ " + job.ok + "   ✖ " + job.err, ""];
job.per.slice(0, MAX_SHOW).forEach(function (a, i) {
lines.push("<b>API " + (i + 1) + ":</b> " + a.done + "/" + job.count + " ✔" + a.ok + " ✖" + a.err +
" <i>" + esc(a.last) + "</i>");
});
if (job.per.length > MAX_SHOW) lines.push("... aur " + (job.per.length - MAX_SHOW) + " APIs");
if (note) lines.push("", note);
return lines.join("\n");
}
const BROWSER_HEADERS = {
"User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
"Accept": "*/*",
"Accept-Language": "en-US,en;q=0.9"
};
async function readResponse(r) {
let body = "";
try {
body = r && typeof r.text === "function" ? await r.text() : JSON.stringify(r && (r.data != null ? r.data : r.body != null ? r.body : r));
} catch (e) { body = "(jawab parh nahi saka)"; }
return { status: r && (r.status != null ? r.status : r.statusCode), body: String(body == null ? "" : body) };
}
async function callOnce(url) {
const t0 = Date.now();
try {
const r = await readResponse(await fetch(url, { method: "GET", headers: BROWSER_HEADERS }));
const ok = r.status == null ? true : (r.status >= 200 && r.status < 400);
const snippet = r.body.replace(/\s+/g, " ").slice(0, 60);
return { ok: ok, info: "HTTP " + (r.status == null ? "?" : r.status) + " " + (Date.now() - t0) + "ms · " + snippet };
} catch (e) {
return { ok: false, info: "ERROR: " + String((e && e.message) || e).slice(0, 60) };
}
}
function sleep(ms) {
return typeof setTimeout === "function" ? new Promise(function (r) { setTimeout(r, ms); }) : Promise.resolve();
}
async function testApis(chatId) {
if (!TEMPLATES.length) return send(chatId, "❌ Code mein koi API nahi hai.", MENU);
const num = await getNum(chatId);
if (!num) { await setState(chatId, "num"); return send(chatId, "Pehle 🔢 number bhejein, phir test chalega.\n\n" + T_NUM); }
const apis = builtApis(num).slice(0, 10);
for (let i = 0; i < apis.length; i++) {
const t0 = Date.now();
let res;
try {
const r = await readResponse(await fetch(apis[i], { method: "GET", headers: BROWSER_HEADERS }));
res = "Status: <b>" + r.status + "</b> ⏱ " + (Date.now() - t0) + "ms\n<pre>" + esc(r.body.slice(0, 700) || "(khali)") + "</pre>";
} catch (e) { res = "❌ Error: <code>" + esc(String((e && e.message) || e).slice(0, 300)) + "</code>"; }
await send(chatId, "🧪 <b>API " + (i + 1) + "</b>\n<code>" + esc(apis[i].slice(0, 100)) + "</code>\n\n" + res, MENU);
}
}
async function startJob(chatId, count) {
if (!TEMPLATES.length) return send(chatId, "❌ Code mein koi API nahi hai.", MENU);
const num = await getNum(chatId);
if (!num) { await setState(chatId, "num_then_start:" + count); return send(chatId, "Pehle 🔢 number bhejein:\n\n" + T_NUM); }
const apis = builtApis(num);
const old = await db.bot.get("job:" + chatId, null);
if (old && !old.finished && old.busyUntil && old.busyUntil > Date.now()) {
return send(chatId, "⏳ Ek kaam pehle se chal raha hai. ⏹ Stop dabayein ya intezar karein.");
}
const job = {
num: num, count: count, total: apis.length * count, next: 0, done: 0, ok: 0, err: 0,
per: apis.map(function (u) { return { url: u, done: 0, ok: 0, err: 0, last: "" }; }),
finished: false, stopped: false, mid: null, busyUntil: 0, v: JOB_VERSION, resumes: 0,
threads: THREADS, delay: DELAY_MS
};
job.mid = await send(chatId, "🚀 Start: " + apis.length + " API × " + count + " = <b>" + job.total +
"</b> calls\n🔢 Number: <b>" + esc(num) + "</b>\n⚡ " + job.threads + " parallel · ⏱ " + job.delay + " ms");
await db.bot.set("stop:" + chatId, false);
await runJob(chatId, job);
}
async function runJob(chatId, job) {
const started = Date.now();
job.busyUntil = started + ALIVE_MS;
await db.bot.set("job:" + chatId, job);
let lastEdit = Date.now();
let lastStopCheck = Date.now();
let stopped = false;
const n = job.per.length;
async function tick() {
const now = Date.now();
if (now - lastStopCheck > 1500) {
lastStopCheck = now;
if (await db.bot.get("stop:" + chatId, false)) stopped = true;
}
if (now - lastEdit > PROGRESS_MS) {
lastEdit = now;
job.busyUntil = now + ALIVE_MS;
await db.bot.set("job:" + chatId, job);
await edit(chatId, job.mid, progressText(job));
}
}
async function worker() {
while (!stopped && job.next < job.total && Date.now() - started < RUN_LIMIT_MS) {
const a = job.per[job.next % n];
job.next++;
const r = await callOnce(a.url);
job.done++; a.done++; a.last = r.info;
if (r.ok) { job.ok++; a.ok++; } else { job.err++; a.err++; }
await tick();
if (job.delay > 0) await sleep(job.delay);
}
}
const workers = [];
for (let i = 0; i < Math.min(job.threads || THREADS, job.total - job.next); i++) workers.push(worker());
await Promise.all(workers);
job.busyUntil = 0;
if (stopped || job.done >= job.total) {
job.finished = true;
job.stopped = stopped;
await db.bot.set("job:" + chatId, job);
await edit(chatId, job.mid, progressText(job));
} else {
await db.bot.set("job:" + chatId, job);
const chained = await chainNext(chatId, job);
if (!chained) await edit(chatId, job.mid, progressText(job,
"⏸ Hosting ek run mein itna hi chalne deti hai. Koi bhi button dabayein, baaqi wahin se chalega."));
}
}
async function chainNext(chatId, job) {
if (typeof Bot === "undefined" || !Bot || typeof Bot.runCommand !== "function") return false;
if ((job.chains || 0) >= MAX_CHAINS) return false;
job.chains = (job.chains || 0) + 1;
await db.bot.set("job:" + chatId, job);
await db.bot.set("chain:" + chatId, Date.now());
try {
await Bot.runCommand("*");
return true;
} catch (e) {
await db.bot.set("chain:" + chatId, 0);
return false;
}
}
async function autoResume(chatId, quiet) {
const job = await db.bot.get("job:" + chatId, null);
if (!job || job.finished) return false;
if (job.v !== JOB_VERSION || (!quiet && (job.resumes || 0) >= 50)) {
job.finished = true; job.busyUntil = 0;
await db.bot.set("job:" + chatId, job);
return false;
}
if (job.busyUntil && job.busyUntil > Date.now()) return false;
if (await db.bot.get("stop:" + chatId, false)) return false;
if (quiet) { await runJob(chatId, job); return true; }
job.resumes = (job.resumes || 0) + 1;
await send(chatId, "🔄 Pichla kaam beech mein ruk gaya tha, wahin se aage chala raha hoon...");
job.mid = await send(chatId, progressText(job));
await runJob(chatId, job);
return true;
}
async function stopJob(chatId) {
const job = await db.bot.get("job:" + chatId, null);
if (!job || job.finished) return send(chatId, "Koi kaam nahi chal raha.");
await db.bot.set("stop:" + chatId, true);
if (!job.busyUntil || job.busyUntil < Date.now()) {
job.finished = true; job.stopped = true; job.busyUntil = 0;
await db.bot.set("job:" + chatId, job);
await edit(chatId, job.mid, progressText(job));
await send(chatId, "⏹ Rok diya.", MENU);
} else {
await send(chatId, "⏹ Rok raha hoon...");
}
}
function cleanNum(text) {
const t = String(text || "").trim();
return /^[0-9][0-9 +\-]*$/.test(t) ? t.replace(/[ +\-]/g, "") : "";
}
async function onStart(chatId, uid) {
if (!(await isAuth(uid))) {
await setState(uid, "password");
return send(chatId, T_PASS);
}
await setState(uid, "");
await menu(chatId);
}
async function onText(chatId, uid, text) {
text = String(text || "").trim();
if (!text) return;
if (!(await isAuth(uid))) {
if (text === PASSWORD) {
await db.bot.set("auth:" + uid, true);
await setState(uid, "");
await send(chatId, "✅ Login ho gaya!");
return menu(chatId);
}
const st = await getState(uid);
await setState(uid, "password");
return send(chatId, st === "password" ? "❌ Galat password. Dobara bhejein:" : T_PASS);
}
const action = { [B_NUM]: "num", [B_START]: "start", [B_STOP]: "stop",
[B_TEST]: "test", [B_HELP]: "help" }[text];
if (action !== "stop" && action !== "start" && text.indexOf("/stop") !== 0 && text.indexOf("/run") !== 0) {
if (await autoResume(chatId)) return;
}
if (action) return onButton(chatId, uid, action);
const est = await getState(uid);
if ((est === "num" || est.indexOf("num_then_start:") === 0) && text.charAt(0) !== "/") {
const n = cleanNum(text);
if (!n) return send(chatId, "Yeh number sahi nahi lag raha. Sirf number bhejein, jaise 1234567890:");
await setNum(chatId, n);
await setState(uid, "");
if (est.indexOf("num_then_start:") === 0) {
const c = parseInt(est.split(":")[1], 10);
if (c >= 1) return startJob(chatId, c);
}
await send(chatId, "✅ Number set: <b>" + esc(n) + "</b>", MENU);
await setState(uid, "count");
return send(chatId, T_COUNT);
}
if (est === "count" && text.charAt(0) !== "/") {
const num = parseInt(text.replace(/,/g, ""), 10);
if (num >= 1 && /^\d[\d,]*$/.test(text)) { await setState(uid, ""); return startJob(chatId, num); }
return send(chatId, "Sirf number likhein, jaise 100");
}
if (text.charAt(0) === "/") {
const parts = text.split(/\s+/);
const cmd = parts[0].slice(1).split("@")[0].toLowerCase();
const arg = parts[1] || "";
await setState(uid, "");
if (cmd === "start") return menu(chatId);
if (cmd === "num") {
const n = cleanNum(arg);
if (n) { await setNum(chatId, n); return send(chatId, "✅ Number set: <b>" + esc(n) + "</b>", MENU); }
await setState(uid, "num");
return send(chatId, T_NUM);
}
if (cmd === "run") {
const num = parseInt(arg.replace(/,/g, ""), 10);
if (num >= 1) return startJob(chatId, num);
await setState(uid, "count");
return send(chatId, T_COUNT);
}
if (cmd === "stop") return stopJob(chatId);
if (cmd === "test") return testApis(chatId);
if (cmd === "logout") { await db.bot.set("auth:" + uid, false); return send(chatId, "👋 Logout ho gaye. /start karein."); }
return send(chatId, HELP, MENU);
}
const maybe = cleanNum(text);
if (maybe && maybe.length >= 3) {
await setNum(chatId, maybe);
await send(chatId, "✅ Number set: <b>" + esc(maybe) + "</b>", MENU);
await setState(uid, "count");
return send(chatId, T_COUNT);
}
return send(chatId, HELP, MENU);
}
async function onButton(chatId, uid, data) {
if (!(await isAuth(uid))) { await setState(uid, "password"); return send(chatId, T_PASS); }
if (data === "num") { await setState(uid, "num"); return send(chatId, T_NUM); }
if (data === "start") {
const num = await getNum(chatId);
if (!num) { await setState(uid, "num"); return send(chatId, "Pehle 🔢 number bhejein:\n\n" + T_NUM); }
await setState(uid, "count"); return send(chatId, T_COUNT);
}
if (data === "stop") return stopJob(chatId);
if (data === "test") return testApis(chatId);
return send(chatId, HELP, MENU);
}
const _text = (msg && msg.text) || "";
try {
const _chain = await db.bot.get("chain:" + chat.id, 0);
if (_chain && Date.now() - _chain < 15000) {
await db.bot.set("chain:" + chat.id, 0);
await autoResume(chat.id, true);
} else if (/^\/start(@\S+)?(\s|$)/i.test(_text)) await onStart(chat.id, user.id);
else await onText(chat.id, user.id, _text);
} catch (e) {
try {
await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) });
} catch (e2) { }
}
