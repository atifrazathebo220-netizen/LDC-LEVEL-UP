// LEGEND CHEATS - UID API Caller (Free Fire likes/info). TeleBotHost command ka naam: *
// APIS list mein apni API daalein. {uid} / PLAYER_UID / uid= khud fill ho jata hai.
// count = SUCCESSFUL calls; fail hui call retry hoti hai jab tak har API ke count success na ho (100%).
const APIS = [
  "https://legendcheats.ai.studio/api/raw-json?uid=PLAYER_UID&region=pk&key=PASTE_YOUR_KEY_HERE",
  // aur API yahan add karein — har ek nayi line par, quotes ke andar, aakhir mein comma:
  // "https://doosri-api.com/info?uid=PLAYER_UID&region=pk&key=XXXX",
];
const UID_KEYS = ["uid", "player_id", "playerid", "player", "id"];
const ADMINS = ["7267155725", "7960731102"];
const THREADS = 8;
const DELAY_MS = 10;
const RUN_LIMIT_MS = 25000;
const MAX_CHAINS = 2000;
const ALIVE_MS = 20000;
const JOB_VERSION = 6;
const PROGRESS_MS = 2500;
const MAX_SHOW = 15;
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function msgId(r) { if (!r) return null; if (r.message_id) return r.message_id; if (r.result && r.result.message_id) return r.result.message_id; return null; }
const B_UID = "🆔 UID", B_START = "🚀 Start", B_STOP = "⏹ Stop",
  B_TEST = "🧪 Test", B_HELP = "❓ Help", B_ADMIN = "👑 Admin",
  B_REQ = "🙋 Request Access",
  B_REQS = "📥 Requests", B_ADDA = "➕ Add Access", B_LISTA = "👥 Access List", B_BACK = "⬅️ Back";
function menuKb(admin) {
  return {
    keyboard: [[{ text: B_UID }, { text: B_START }], [{ text: B_STOP }, { text: B_TEST }],
    admin ? [{ text: B_HELP }, { text: B_ADMIN }] : [{ text: B_HELP }]],
    resize_keyboard: true
  };
}
const REQ_KB = { keyboard: [[{ text: B_REQ }]], resize_keyboard: true };
const ADMIN_KB = { keyboard: [[{ text: B_REQS }, { text: B_ADDA }], [{ text: B_LISTA }], [{ text: B_BACK }]], resize_keyboard: true };
const HELP = "<b>LEGEND CHEATS — UID API Caller</b>\n\n" +
  "1️⃣ 🆔 UID dabayein → player UID bhejein.\n" +
  "2️⃣ 🚀 Start dabayein → kitne success chahiye (count) likhein.\n" +
  "APIs code ke andar hain; UID har API mein khud lag jata hai.\n" +
  "Fail hui call retry hoti hai — 100% success tak.\n\n" +
  "Commands: /uid 123 · /run 100 · /test · /stop";
const T_UID = "🆔 Player UID bhejein (jaise 123456789):";
const T_COUNT = "🔢 Har API ke kitne SUCCESS chahiye? Number likhein (jaise 100):";
const TEMPLATES = APIS.map(function (u) { return String(u).trim(); }).filter(function (u) { return /^https?:\/\//i.test(u); });
function fillUid(tpl, uid) {
  const v = encodeURIComponent(uid);
  let u = String(tpl).replace(/PLAYER_UID/g, v).replace(/\{uid\}/gi, v);
  UID_KEYS.forEach(function (k) {
    const key = String(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    u = u.replace(new RegExp("([?&]" + key + "=)[^&#]*", "gi"), function (m, p1) { return p1 + v; });
  });
  return u;
}
function builtApis(uid) { return TEMPLATES.map(function (t) { return fillUid(t, uid); }); }
async function send(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  return msgId(await Api.sendMessage(p));
}
async function edit(chatId, mid, text) {
  if (!mid) return send(chatId, text);
  try { await Api.editMessageText({ chat_id: chatId, message_id: mid, text: text, parse_mode: "HTML", disable_web_page_preview: true }); } catch (e) { }
  return mid;
}
async function getUid(chatId) { return (await db.bot.get("uid:" + chatId, "")) || ""; }
async function setUid(chatId, n) { await db.bot.set("uid:" + chatId, n); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
function isAdmin(id) { return ADMINS.indexOf(String(id)) >= 0; }
async function getAccess() { return (await db.bot.get("access", [])) || []; }
async function setAccess(a) { await db.bot.set("access", a); }
async function getPending() { return (await db.bot.get("pending", [])) || []; }
async function setPending(a) { await db.bot.set("pending", a); }
async function hasAccess(id) { return isAdmin(id) || (await getAccess()).indexOf(String(id)) >= 0; }
async function noteUser(chatId) {
  const id = String(chatId);
  const u = (await db.bot.get("users", [])) || [];
  if (u.indexOf(id) < 0) { u.push(id); if (u.length > 1000) u.shift(); await db.bot.set("users", u); }
}
async function noAccessScreen(chatId) {
  return send(chatId, "👑 <b>LEGEND CHEATS</b>\n<i>Owner · Atif Raza</i>\n\n" +
    "🔒 Aap ke paas abhi access nahi hai.\nAap ki ID: <code>" + chatId + "</code>\n\n" +
    "Neeche 🙋 <b>Request Access</b> dabayein — admin approve karega.", REQ_KB);
}
async function requestAccess(chatId) {
  if (await hasAccess(chatId)) return menu(chatId);
  const id = String(chatId);
  const p = await getPending();
  if (p.indexOf(id) < 0) {
    p.push(id); await setPending(p);
    for (let i = 0; i < ADMINS.length; i++) {
      try { await Api.sendMessage({ chat_id: ADMINS[i], text: "🔔 Nayi access request\nID: " + id + "\n\n👑 Admin → 📥 Requests mein jaa kar approve karein." }); } catch (e) {}
    }
  }
  return send(chatId, "📨 Request bhej di gayi.\nAdmin approve karega to aap ko access mil jayega. Baad mein /start karein.", REQ_KB);
}
async function grantAccess(chatId, rawId) {
  const id = String(rawId).replace(/\D/g, "");
  if (!id) return send(chatId, "Sahi chat ID bhejein (sirf number).", ADMIN_KB);
  if (isAdmin(id)) return send(chatId, id + " pehle se admin hai.", ADMIN_KB);
  const acc = await getAccess();
  if (acc.indexOf(id) < 0) { acc.push(id); await setAccess(acc); }
  const p = await getPending();
  const np = p.filter(function (x) { return x !== id; });
  if (np.length !== p.length) await setPending(np);
  try { await Api.sendMessage({ chat_id: id, text: "✅ Aap ko access mil gaya! Ab bot ko /start bhejein." }); } catch (e) {}
  return showRequests(chatId, "✅ " + id + " ko access de diya.");
}
async function revokeAccess(chatId, rawId) {
  const id = String(rawId).replace(/\D/g, "");
  if (!id) return send(chatId, "Sahi chat ID bhejein.", ADMIN_KB);
  const acc = await getAccess();
  const na = acc.filter(function (x) { return x !== id; });
  await setAccess(na);
  try { await Api.sendMessage({ chat_id: id, text: "⛔ Aap ka access hata diya gaya hai." }); } catch (e) {}
  return showAccessList(chatId, "🗑 " + id + " ka access hata diya.");
}
async function adminPanel(chatId, uid) {
  await setState(uid, "");
  const p = await getPending();
  const acc = await getAccess();
  await send(chatId, "👑 <b>Admin Panel</b>\n\n📥 Pending requests: <b>" + p.length + "</b>\n" +
    "👥 Access wale: <b>" + acc.length + "</b>\n👑 Admins: <b>" + ADMINS.length + "</b>\n\n" +
    "Neeche button dabayein.", ADMIN_KB);
}
async function showRequests(chatId, note) {
  const p = await getPending();
  if (!p.length) return send(chatId, (note ? note + "\n\n" : "") + "📥 Koi request pending nahi.", ADMIN_KB);
  const rows = p.slice(0, 25).map(function (id) { return [{ text: "✅ " + id }]; });
  rows.push([{ text: B_BACK }]);
  await send(chatId, (note ? note + "\n\n" : "") + "📥 <b>Pending Requests (" + p.length + "):</b>\n" +
    "Access dene ke liye niche ✅ wala button dabayein.", { keyboard: rows, resize_keyboard: true });
}
async function showAccessList(chatId, note) {
  const acc = await getAccess();
  const rows = acc.slice(0, 25).map(function (id) { return [{ text: "🗑 " + id }]; });
  rows.push([{ text: B_BACK }]);
  const body = acc.length ? "👥 <b>Access wale (" + acc.length + "):</b>\nHatane ke liye 🗑 button dabayein." : "👥 Abhi kisi ko access nahi diya.";
  await send(chatId, (note ? note + "\n\n" : "") + body + "\n\n👑 Admins (hamesha): <code>" + ADMINS.join(", ") + "</code>", { keyboard: rows, resize_keyboard: true });
}
async function menu(chatId) {
  const uid = await getUid(chatId);
  await send(chatId, "👑 <b>LEGEND CHEATS</b>\n<i>Owner · Atif Raza</i>\n\n" +
    "APIs: <b>" + TEMPLATES.length + "</b> (code mein save)\n" +
    "UID: <b>" + (uid ? esc(uid) : "— abhi set nahi —") + "</b>\n\n" +
    "🆔 UID dabayein, phir 🚀 Start.", menuKb(isAdmin(chatId)));
}
function needsMore(job) { return job.per.some(function (a) { return !a.failedOut && a.ok < job.count; }); }
function progressText(job, note) {
  const pct = job.total ? Math.min(100, Math.floor(job.ok * 100 / job.total)) : 0;
  const bar = "█".repeat(Math.floor(pct / 10)) + "░".repeat(10 - Math.floor(pct / 10));
  let head;
  if (job.finished) head = job.stopped ? "⏹ <b>Ruk gaya</b>" : (job.ok >= job.total ? "✅ <b>Mukammal! 100%</b>" : "⚠️ <b>Done — kuch API retry-cap tak fail</b>");
  else head = "🚀 <b>Chal raha hai... (fail → retry)</b>";
  const lines = [head, "🆔 UID: <b>" + esc(job.uid) + "</b>", "<code>[" + bar + "] " + pct + "%</code>",
    "✔ " + job.ok + " / " + job.total + "   ✖ " + job.err + " fail", ""];
  job.per.slice(0, MAX_SHOW).forEach(function (a, i) {
    const st = a.failedOut ? "gave up" : (a.ok >= job.count ? "done ✅" : "…");
    lines.push("<b>API " + (i + 1) + ":</b> ✔" + a.ok + "/" + job.count + " ✖" + a.err + " " + st + " <i>" + esc(a.last) + "</i>");
  });
  if (job.per.length > MAX_SHOW) lines.push("... aur " + (job.per.length - MAX_SHOW) + " APIs");
  if (note) lines.push("", note);
  return lines.join("\n");
}
const BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
  "Accept": "*/*", "Accept-Language": "en-US,en;q=0.9"
};
async function readResponse(r) {
  let body = "";
  try { body = r && typeof r.text === "function" ? await r.text() : JSON.stringify(r && (r.data != null ? r.data : r.body != null ? r.body : r)); } catch (e) { body = "(jawab parh nahi saka)"; }
  return { status: r && (r.status != null ? r.status : r.statusCode), body: String(body == null ? "" : body) };
}
async function callOnce(url) {
  const t0 = Date.now();
  try {
    const r = await readResponse(await fetch(url, { method: "GET", headers: BROWSER_HEADERS }));
    let ok = r.status == null ? true : (r.status >= 200 && r.status < 400);
    if (ok && r.body) { try { const j = JSON.parse(r.body); if (j && (j.success === false || j.status === "error" || j.error)) ok = false; } catch (e) { } }
    const snippet = r.body.replace(/\s+/g, " ").slice(0, 60);
    return { ok: ok, info: "HTTP " + (r.status == null ? "?" : r.status) + " " + (Date.now() - t0) + "ms · " + snippet };
  } catch (e) { return { ok: false, info: "ERROR: " + String((e && e.message) || e).slice(0, 60) }; }
}
function sleep(ms) { return typeof setTimeout === "function" ? new Promise(function (r) { setTimeout(r, ms); }) : Promise.resolve(); }
async function testApis(chatId) {
  if (!TEMPLATES.length) return send(chatId, "❌ Code mein koi API nahi hai.", menuKb(isAdmin(chatId)));
  const uid = await getUid(chatId);
  if (!uid) { await setState(chatId, "uid"); return send(chatId, "Pehle 🆔 UID bhejein, phir test chalega.\n\n" + T_UID); }
  const apis = builtApis(uid).slice(0, 10);
  for (let i = 0; i < apis.length; i++) {
    const t0 = Date.now();
    let res;
    try {
      const r = await readResponse(await fetch(apis[i], { method: "GET", headers: BROWSER_HEADERS }));
      res = "Status: <b>" + r.status + "</b> ⏱ " + (Date.now() - t0) + "ms\n<pre>" + esc(r.body.slice(0, 700) || "(khali)") + "</pre>";
    } catch (e) { res = "❌ Error: <code>" + esc(String((e && e.message) || e).slice(0, 300)) + "</code>"; }
    await send(chatId, "🧪 <b>API " + (i + 1) + "</b>\n<code>" + esc(apis[i].slice(0, 100)) + "</code>\n\n" + res, menuKb(isAdmin(chatId)));
  }
}
async function startJob(chatId, count) {
  if (!TEMPLATES.length) return send(chatId, "❌ Code mein koi API nahi hai.", menuKb(isAdmin(chatId)));
  const uid = await getUid(chatId);
  if (!uid) { await setState(chatId, "uid_then_start:" + count); return send(chatId, "Pehle 🆔 UID bhejein:\n\n" + T_UID); }
  const apis = builtApis(uid);
  const old = await db.bot.get("job:" + chatId, null);
  if (old && !old.finished && old.busyUntil && old.busyUntil > Date.now()) {
    return send(chatId, "⏳ Ek kaam pehle se chal raha hai. ⏹ Stop dabayein ya intezar karein.");
  }
  const job = {
    uid: uid, count: count, total: apis.length * count, done: 0, ok: 0, err: 0, rr: 0,
    per: apis.map(function (u) { return { url: u, ok: 0, err: 0, attempts: 0, inflight: 0, failedOut: false, last: "" }; }),
    finished: false, stopped: false, mid: null, busyUntil: 0, v: JOB_VERSION, resumes: 0,
    threads: THREADS, delay: DELAY_MS, maxFail: Math.max(30, count * 4)
  };
  job.mid = await send(chatId, "🚀 Start: " + apis.length + " API × " + count + " = <b>" + job.total +
    "</b> SUCCESS target\n🆔 UID: <b>" + esc(uid) + "</b>\n⚡ " + job.threads + " parallel · fail → retry");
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
    if (now - lastStopCheck > 1500) { lastStopCheck = now; if (await db.bot.get("stop:" + chatId, false)) stopped = true; }
    if (now - lastEdit > PROGRESS_MS) {
      lastEdit = now; job.busyUntil = now + ALIVE_MS;
      job.done = job.ok;
      await db.bot.set("job:" + chatId, job);
      await edit(chatId, job.mid, progressText(job));
    }
  }
  function pick() {
    for (let k = 0; k < n; k++) {
      const a = job.per[job.rr++ % n];
      if (a.failedOut) continue;
      if ((a.ok + a.inflight) < job.count) return a;
    }
    return null;
  }
  async function worker() {
    while (!stopped && Date.now() - started < RUN_LIMIT_MS) {
      const a = pick();
      if (!a) { if (!needsMore(job)) break; await sleep(40); continue; }
      a.inflight++;
      const r = await callOnce(a.url);
      a.inflight--; a.attempts++; a.last = r.info;
      if (r.ok) { a.ok++; job.ok++; }
      else { a.err++; job.err++; if (a.err >= job.maxFail && a.ok < job.count) a.failedOut = true; }
      job.done = job.ok;
      await tick();
      if (job.delay > 0) await sleep(job.delay);
    }
  }
  const nw = Math.max(1, Math.min(job.threads || THREADS, job.total - job.ok));
  const workers = [];
  for (let i = 0; i < nw; i++) workers.push(worker());
  await Promise.all(workers);
  job.busyUntil = 0;
  job.done = job.ok;
  if (stopped || !needsMore(job)) {
    job.finished = true; job.stopped = stopped;
    await db.bot.set("job:" + chatId, job);
    await edit(chatId, job.mid, progressText(job));
  } else {
    await db.bot.set("job:" + chatId, job);
    const chained = await chainNext(chatId, job);
    if (!chained) await edit(chatId, job.mid, progressText(job, "⏸ Hosting ek run mein itna hi chalne deti hai. Koi bhi button dabayein, baaqi wahin se chalega."));
  }
}
async function chainNext(chatId, job) {
  if (typeof Bot === "undefined" || !Bot || typeof Bot.runCommand !== "function") return false;
  if ((job.chains || 0) >= MAX_CHAINS) return false;
  job.chains = (job.chains || 0) + 1;
  await db.bot.set("job:" + chatId, job);
  await db.bot.set("chain:" + chatId, Date.now());
  try { await Bot.runCommand("*"); return true; } catch (e) { await db.bot.set("chain:" + chatId, 0); return false; }
}
async function autoResume(chatId, quiet) {
  const job = await db.bot.get("job:" + chatId, null);
  if (!job || job.finished) return false;
  if (job.v !== JOB_VERSION || (!quiet && (job.resumes || 0) >= 50)) { job.finished = true; job.busyUntil = 0; await db.bot.set("job:" + chatId, job); return false; }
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
    await send(chatId, "⏹ Rok diya.", menuKb(isAdmin(chatId)));
  } else { await send(chatId, "⏹ Rok raha hoon..."); }
}
function cleanUid(text) {
  const t = String(text || "").trim();
  return /^[0-9][0-9 +\-]*$/.test(t) ? t.replace(/[ +\-]/g, "") : "";
}
async function onStart(chatId, uid) {
  await noteUser(chatId);
  await setState(uid, "");
  if (await hasAccess(chatId)) return menu(chatId);
  return noAccessScreen(chatId);
}
async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;
  await noteUser(chatId);
  const admin = isAdmin(chatId);
  if (!(await hasAccess(chatId))) {
    if (text === B_REQ || /^\/request(@\S+)?$/i.test(text)) return requestAccess(chatId);
    return noAccessScreen(chatId);
  }
  if (admin) {
    if (text === B_ADMIN || text === "**" || /^\/admin(@\S+)?$/i.test(text)) return adminPanel(chatId, uid);
    if (/^✅\s*\d+$/.test(text)) return grantAccess(chatId, text);
    if (/^🗑\s*\d+$/.test(text)) return revokeAccess(chatId, text);
    if (text === B_REQS) return showRequests(chatId);
    if (text === B_LISTA) return showAccessList(chatId);
    if (text === B_ADDA) { await setState(uid, "add_access"); return send(chatId, "➕ Jise access dena hai, uski chat ID bhejein:", ADMIN_KB); }
    if (text === B_BACK) { await setState(uid, ""); return menu(chatId); }
    const ast = await getState(uid);
    if (ast === "add_access" && text.charAt(0) !== "/") { await setState(uid, ""); return grantAccess(chatId, text); }
    if (/^\/grant(@\S+)?\s+\d+/i.test(text)) return grantAccess(chatId, text.replace(/\D/g, ""));
    if (/^\/revoke(@\S+)?\s+\d+/i.test(text)) return revokeAccess(chatId, text.replace(/\D/g, ""));
    if (/^\/requests(@\S+)?$/i.test(text)) return showRequests(chatId);
  }
  const action = { [B_UID]: "uid", [B_START]: "start", [B_STOP]: "stop", [B_TEST]: "test", [B_HELP]: "help" }[text];
  if (action !== "stop" && action !== "start" && text.indexOf("/stop") !== 0 && text.indexOf("/run") !== 0) {
    if (await autoResume(chatId)) return;
  }
  if (action) return onButton(chatId, uid, action);
  const est = await getState(uid);
  if ((est === "uid" || est.indexOf("uid_then_start:") === 0) && text.charAt(0) !== "/") {
    const n = cleanUid(text);
    if (!n) return send(chatId, "Yeh UID sahi nahi lag raha. Sirf number bhejein, jaise 123456789:");
    await setUid(chatId, n);
    await setState(uid, "");
    if (est.indexOf("uid_then_start:") === 0) { const c = parseInt(est.split(":")[1], 10); if (c >= 1) return startJob(chatId, c); }
    await send(chatId, "✅ UID set: <b>" + esc(n) + "</b>", menuKb(isAdmin(chatId)));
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
    if (cmd === "uid") {
      const n = cleanUid(arg);
      if (n) { await setUid(chatId, n); return send(chatId, "✅ UID set: <b>" + esc(n) + "</b>", menuKb(isAdmin(chatId))); }
      await setState(uid, "uid"); return send(chatId, T_UID);
    }
    if (cmd === "run") {
      const num = parseInt(arg.replace(/,/g, ""), 10);
      if (num >= 1) return startJob(chatId, num);
      await setState(uid, "count"); return send(chatId, T_COUNT);
    }
    if (cmd === "stop") return stopJob(chatId);
    if (cmd === "test") return testApis(chatId);
    return send(chatId, HELP, menuKb(isAdmin(chatId)));
  }
  const maybe = cleanUid(text);
  if (maybe && maybe.length >= 3) {
    await setUid(chatId, maybe);
    await send(chatId, "✅ UID set: <b>" + esc(maybe) + "</b>", menuKb(isAdmin(chatId)));
    await setState(uid, "count");
    return send(chatId, T_COUNT);
  }
  return send(chatId, HELP, menuKb(isAdmin(chatId)));
}
async function onButton(chatId, uid, data) {
  if (!(await hasAccess(chatId))) return noAccessScreen(chatId);
  if (data === "uid") { await setState(uid, "uid"); return send(chatId, T_UID); }
  if (data === "start") {
    const u = await getUid(chatId);
    if (!u) { await setState(uid, "uid"); return send(chatId, "Pehle 🆔 UID bhejein:\n\n" + T_UID); }
    await setState(uid, "count"); return send(chatId, T_COUNT);
  }
  if (data === "stop") return stopJob(chatId);
  if (data === "test") return testApis(chatId);
  return send(chatId, HELP, menuKb(isAdmin(chatId)));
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
  try { await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) }); } catch (e2) { }
}
