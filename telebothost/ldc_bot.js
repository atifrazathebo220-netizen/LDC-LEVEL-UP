// =====================================================================
//  LDC Multi API Caller — TeleBotHost, SIRF EK FILE
//  TeleBotHost pe command ka naam:  *     (sirf ek star)
//  Yahi poora code us command mein paste karein. Aur kuch nahi chahiye.
// =====================================================================

const PASSWORD = "ldc";        // bot ka login password
const THREADS = 10;            // ek waqt mein kitni API calls (parallel)
const ALIVE_MS = 20000;        // itni der progress na aaye to kaam ko "ruka hua" maana jata hai
const PROGRESS_MS = 2500;      // kitni der baad % update ho
const MAX_SHOW = 15;           // progress mein kitni APIs dikhani hain

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function msgId(r) {
  if (!r) return null;
  if (r.message_id) return r.message_id;
  if (r.result && r.result.message_id) return r.result.message_id;
  return null;
}

const B_ADD = "➕ Add API", B_LIST = "📋 My APIs", B_START = "🚀 Start", B_STOP = "⏹ Stop",
      B_EDIT = "✏️ Edit API", B_CLEAR = "🗑 Clear APIs", B_HELP = "❓ Help",
      B_TEST = "🧪 Test API";

// neeche wale (reply) buttons
const MENU = {
  keyboard: [[{ text: B_ADD }, { text: B_LIST }], [{ text: B_START }, { text: B_STOP }],
             [{ text: B_EDIT }, { text: B_CLEAR }], [{ text: B_TEST }, { text: B_HELP }]],
  resize_keyboard: true
};

const HELP =
  "<b>LDC Multi API Caller</b>\n\n" +
  "1️⃣ API link bhejein (ek message mein kai links, har line pe ek)\n" +
  "2️⃣ 🚀 Start dabayein aur count likhein (jaise 100)\n" +
  "3️⃣ Bot har API ko utni baar call karega aur % dikhayega\n" +
  "4️⃣ <b>✏️ Edit API</b> se add ki hui API badal sakte hain\n\n" +
  "<b>Commands:</b>\n/run 100 – foran start\n/list – APIs dekhein\n/edit 2 &lt;nayi link&gt; – API number 2 badlein\n/remove 2 – API number 2 hatayein\n" +
  "/clear – saari APIs hatayein\n/test – har API ka asli jawab dekhein\n/stop – rokein\n/logout – logout";

async function send(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  return msgId(await Api.sendMessage(p));
}

async function edit(chatId, mid, text) {
  if (!mid) return send(chatId, text);
  const p = { chat_id: chatId, message_id: mid, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  try { await Api.editMessageText(p); } catch (e) { /* "message is not modified" waghera */ }
  return mid;
}

// ---------- storage ----------
async function isAuth(uid) { return !!(await db.bot.get("auth:" + uid, false)); }
async function getApis(chatId) { return (await db.bot.get("apis:" + chatId, [])) || []; }
async function setApis(chatId, a) { await db.bot.set("apis:" + chatId, a); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }

// ---------- screens ----------
async function menu(chatId) {
  const apis = await getApis(chatId);
  await send(chatId, "👋 <b>LDC Multi API Caller</b>\n\nAPIs: <b>" + apis.length +
    "</b>\n\nAPI link bhejein ya neeche button dabayein.", MENU);
}

async function list(chatId) {
  const apis = await getApis(chatId);
  if (!apis.length) return send(chatId, "📋 Abhi koi API add nahi hai. API link bhejein.", MENU);
  const lines = apis.slice(0, 40).map(function (u, i) { return "<b>" + (i + 1) + ".</b> <code>" + esc(u) + "</code>"; });
  if (apis.length > 40) lines.push("... aur " + (apis.length - 40));
  await send(chatId, "📋 <b>Aap ki APIs (" + apis.length + "):</b>\n" + lines.join("\n"), MENU);
}

async function addUrls(chatId, urls) {
  const apis = await getApis(chatId);
  let added = 0;
  urls.forEach(function (u) {
    u = u.trim().replace(/[.,)]+$/, "");
    if (u && apis.indexOf(u) < 0) { apis.push(u); added++; }
  });
  await setApis(chatId, apis);
  await send(chatId, "✅ " + added + " API add ho gayi. Total: <b>" + apis.length +
    "</b>\n\nAur link bhejein, ya 🚀 Start dabayein.", MENU);
}

// ---------- job ----------
function progressText(job, note) {
  const pct = job.total ? Math.floor(job.done * 100 / job.total) : 0;
  const bar = "█".repeat(Math.floor(pct / 10)) + "░".repeat(10 - Math.floor(pct / 10));
  const head = job.finished ? (job.stopped ? "⏹ <b>Ruk gaya</b>" : "✅ <b>Mukammal!</b>") : "🚀 <b>Chal raha hai...</b>";
  const lines = [head, "<code>[" + bar + "] " + pct + "%</code>",
    job.done + " / " + job.total + "   ✔ " + job.ok + "   ✖ " + job.err, ""];
  job.per.slice(0, MAX_SHOW).forEach(function (a, i) {
    lines.push("<b>API " + (i + 1) + ":</b> " + a.done + "/" + job.count + " ✔" + a.ok + " ✖" + a.err +
      " <i>" + esc(a.last) + "</i>");
  });
  if (job.per.length > MAX_SHOW) lines.push("... aur " + (job.per.length - MAX_SHOW) + " APIs");
  if (note) lines.push("", note);
  return lines.join("\n");
}

// browser jaisi request (kuch APIs sirf browser wali request maanti hain)
const BROWSER_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
  "Accept": "text/html,application/json,application/xhtml+xml,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9"
};

// fetch ka jawab kisi bhi shakal mein ho, us se status aur text nikaalo
async function readResponse(r) {
  let status = r && (r.status != null ? r.status : r.statusCode);
  let body = "";
  try {
    if (r && typeof r.text === "function") body = await r.text();
    else if (r && r.body != null) body = typeof r.body === "string" ? r.body : JSON.stringify(r.body);
    else if (r && r.data != null) body = typeof r.data === "string" ? r.data : JSON.stringify(r.data);
    else body = JSON.stringify(r);
  } catch (e) { body = "(jawab parh nahi saka: " + ((e && e.message) || e) + ")"; }
  return { status: status, body: String(body == null ? "" : body) };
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

// har API ko ek dafa call karke us ka asli jawab dikhata hai
async function testApis(chatId) {
  const apis = await getApis(chatId);
  if (!apis.length) return send(chatId, "❗ Pehle koi API add karein (link bhejein).", MENU);
  if (typeof fetch !== "function") return send(chatId, "⚠️ Is hosting pe <code>fetch</code> nahi mila.", MENU);
  await send(chatId, "🧪 " + Math.min(apis.length, 10) + " API test ho rahi hain...");
  for (let i = 0; i < Math.min(apis.length, 10); i++) {
    const t0 = Date.now();
    let text;
    try {
      const r = await readResponse(await fetch(apis[i], { method: "GET", headers: BROWSER_HEADERS }));
      text = "🧪 <b>API " + (i + 1) + "</b>\n<code>" + esc(apis[i].slice(0, 100)) + "</code>\n\n" +
        "Status: <b>" + (r.status == null ? "?" : r.status) + "</b>   ⏱ " + (Date.now() - t0) + "ms\n" +
        "Jawab:\n<pre>" + esc(r.body.slice(0, 700) || "(khali jawab)") + "</pre>";
    } catch (e) {
      text = "🧪 <b>API " + (i + 1) + "</b>\n<code>" + esc(apis[i].slice(0, 100)) + "</code>\n\n" +
        "❌ Error: <code>" + esc(String((e && e.message) || e).slice(0, 300)) + "</code>";
    }
    await send(chatId, text, MENU);
  }
}

async function startJob(chatId, count) {
  const apis = await getApis(chatId);
  if (!apis.length) return send(chatId, "❗ Pehle koi API add karein (link bhejein).");
  const old = await db.bot.get("job:" + chatId, null);
  if (old && !old.finished && old.busyUntil && old.busyUntil > Date.now()) {
    return send(chatId, "⏳ Ek kaam pehle se chal raha hai. ⏹ Stop dabayein ya intezar karein.");
  }
  if (typeof fetch !== "function") {
    return send(chatId, "⚠️ Is hosting pe <code>fetch</code> nahi mila, API call nahi ho sakti.");
  }
  const job = {
    count: count, total: apis.length * count, next: 0, done: 0, ok: 0, err: 0,
    per: apis.map(function (u) { return { url: u, done: 0, ok: 0, err: 0, last: "" }; }),
    finished: false, stopped: false, mid: null, busyUntil: 0
  };
  job.mid = await send(chatId, "🚀 Start: " + apis.length + " API × " + count + " = <b>" + job.total + "</b> calls");
  await db.bot.set("stop:" + chatId, false);
  await runJob(chatId, job);
}

async function runJob(chatId, job) {
  job.busyUntil = Date.now() + ALIVE_MS;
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
    while (!stopped && job.next < job.total) {
      const a = job.per[job.next % n];
      job.next++;
      const r = await callOnce(a.url);
      job.done++; a.done++; a.last = r.info;
      if (r.ok) { job.ok++; a.ok++; } else { job.err++; a.err++; }
      await tick();
    }
  }

  const workers = [];
  for (let i = 0; i < Math.min(THREADS, job.total - job.next); i++) workers.push(worker());
  await Promise.all(workers);

  job.busyUntil = 0;
  job.finished = true;
  job.stopped = stopped;
  await db.bot.set("job:" + chatId, job);
  await edit(chatId, job.mid, progressText(job));
}

// Agar hosting ne beech mein run band kar diya ho, to agle message pe khud wahin se aage chala do
async function autoResume(chatId) {
  const job = await db.bot.get("job:" + chatId, null);
  if (!job || job.finished) return false;
  if (job.busyUntil && job.busyUntil > Date.now()) return false;   // abhi chal raha hai
  if (await db.bot.get("stop:" + chatId, false)) return false;
  await send(chatId, "🔄 Pichla kaam beech mein ruk gaya tha, wahin se aage chala raha hoon...");
  job.mid = await send(chatId, progressText(job));
  await runJob(chatId, job);
  return true;
}

// ---------- edit API ----------
async function askEdit(chatId, uid) {
  const apis = await getApis(chatId);
  if (!apis.length) return send(chatId, "📋 Abhi koi API add nahi hai. Pehle API link bhejein.", MENU);
  await setState(uid, "edit_pick");
  const lines = apis.slice(0, 40).map(function (u, i) { return "<b>" + (i + 1) + ".</b> <code>" + esc(u) + "</code>"; });
  await send(chatId, "✏️ <b>Kaunsi API edit karni hai?</b> Number likhein (jaise 1):\n\n" + lines.join("\n"));
}

async function replaceApi(chatId, uid, index, url) {
  const apis = await getApis(chatId);
  if (!(index >= 0 && index < apis.length)) return send(chatId, "❌ Yeh number list mein nahi hai.", MENU);
  const old = apis[index];
  apis[index] = url.trim().replace(/[.,)]+$/, "");
  await setApis(chatId, apis);
  await setState(uid, "");
  await send(chatId, "✅ <b>API " + (index + 1) + " badal di gayi.</b>\n\nPurani: <code>" + esc(old) +
    "</code>\nNayi: <code>" + esc(apis[index]) + "</code>", MENU);
}

async function stopJob(chatId) {
  const job = await db.bot.get("job:" + chatId, null);
  if (!job || job.finished) return send(chatId, "Koi kaam nahi chal raha.");
  await db.bot.set("stop:" + chatId, true);
  if (!job.busyUntil || job.busyUntil < Date.now()) {
    // run pehle hi ruka hua tha — seedha band kar do
    job.finished = true; job.stopped = true; job.busyUntil = 0;
    await db.bot.set("job:" + chatId, job);
    await edit(chatId, job.mid, progressText(job));
    await send(chatId, "⏹ Rok diya.", MENU);
  } else {
    await send(chatId, "⏹ Rok raha hoon...");
  }
}

// ---------- entry points ----------
async function onStart(chatId, uid) {
  if (!(await isAuth(uid))) {
    await setState(uid, "password");
    return send(chatId, "🔒 Password bhejein:");
  }
  await setState(uid, "");
  await menu(chatId);
}

async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;

  if (!(await isAuth(uid))) {
    if (text.toLowerCase() === PASSWORD.toLowerCase()) {
      await db.bot.set("auth:" + uid, true);
      await setState(uid, "");
      await send(chatId, "✅ Login ho gaya!");
      return menu(chatId);
    }
    const st = await getState(uid);
    await setState(uid, "password");
    return send(chatId, st === "password" ? "❌ Galat password. Dobara bhejein:" : "🔒 Password bhejein:");
  }

  const action = { [B_ADD]: "add", [B_LIST]: "list", [B_START]: "start", [B_STOP]: "stop",
                   [B_EDIT]: "edit", [B_CLEAR]: "clear", [B_HELP]: "help", [B_TEST]: "test" }[text];
  // hosting ne pichla kaam beech mein roka ho to (Stop / Start ke ilawa) pehle usay poora karo
  if (action !== "stop" && action !== "start" && text.indexOf("/stop") !== 0 && text.indexOf("/run") !== 0) {
    if (await autoResume(chatId)) return;
  }
  if (action) return onButton(chatId, uid, action);

  // edit API wale qadam
  const est = await getState(uid);
  if (est === "edit_pick" && /^\d+$/.test(text)) {
    const i = parseInt(text, 10) - 1;
    const apis = await getApis(chatId);
    if (!(i >= 0 && i < apis.length)) return send(chatId, "❌ Yeh number list mein nahi hai. Sahi number likhein:");
    await setState(uid, "edit_url:" + i);
    return send(chatId, "✏️ <b>API " + (i + 1) + "</b> abhi:\n<code>" + esc(apis[i]) + "</code>\n\nAb <b>nayi link</b> bhejein:");
  }
  if (est.indexOf("edit_url:") === 0 && text.charAt(0) !== "/") {
    const m = text.match(/https?:\/\/\S+/i);
    if (!m) return send(chatId, "Yeh link nahi lag raha. http:// ya https:// wali nayi link bhejein:");
    return replaceApi(chatId, uid, parseInt(est.split(":")[1], 10), m[0]);
  }

  if (text.charAt(0) === "/") {
    const parts = text.split(/\s+/);
    const cmd = parts[0].slice(1).split("@")[0].toLowerCase();
    const arg = parts[1] || "";
    await setState(uid, "");
    if (cmd === "start") return menu(chatId);
    if (cmd === "run") {
      const num = parseInt(arg.replace(/,/g, ""), 10);
      if (num >= 1) return startJob(chatId, num);
      await setState(uid, "count");
      return send(chatId, "🔢 Har API kitni baar call karni hai? Number likhein (jaise 100):");
    }
    if (cmd === "stop") return stopJob(chatId);
    if (cmd === "test") return testApis(chatId);
    if (cmd === "list") return list(chatId);
    if (cmd === "clear") { await setApis(chatId, []); return send(chatId, "🗑 Saari APIs hata di gayin.", MENU); }
    if (cmd === "remove") {
      const apis = await getApis(chatId);
      const i = parseInt(arg, 10) - 1;
      if (!(i >= 0 && i < apis.length)) return send(chatId, "Aise likhein: /remove 2  (number /list se dekhein)");
      const rem = apis.splice(i, 1)[0];
      await setApis(chatId, apis);
      return send(chatId, "🗑 Hata di: <code>" + esc(rem) + "</code>");
    }
    if (cmd === "edit") {
      const i = parseInt(arg, 10) - 1;
      if (parts[2] && /^https?:\/\//i.test(parts[2])) return replaceApi(chatId, uid, i, parts[2]);
      if (i >= 0) { await setState(uid, "edit_pick"); return onText(chatId, uid, String(i + 1)); }
      return askEdit(chatId, uid);
    }
    if (cmd === "logout") { await db.bot.set("auth:" + uid, false); return send(chatId, "👋 Logout ho gaye. /start karein."); }
    if (cmd === "add") { await setState(uid, "api"); return send(chatId, "🔗 API link bhejein (har line pe ek):"); }
    return send(chatId, HELP, MENU);
  }

  const urls = text.match(/https?:\/\/\S+/gi);
  if (urls) { await setState(uid, ""); return addUrls(chatId, urls); }

  const st = await getState(uid);
  if (st === "count") {
    const num = parseInt(text.replace(/,/g, ""), 10);
    if (num >= 1 && /^\d[\d,]*$/.test(text)) { await setState(uid, ""); return startJob(chatId, num); }
    return send(chatId, "Sirf number likhein, jaise 100");
  }
  if (st === "api") return send(chatId, "Yeh link nahi lag raha. http:// ya https:// wala link bhejein.");
  return send(chatId, HELP, MENU);
}

async function onButton(chatId, uid, data) {
  if (!(await isAuth(uid))) { await setState(uid, "password"); return send(chatId, "🔒 Password bhejein:"); }
  if (data === "add") { await setState(uid, "api"); return send(chatId, "🔗 API link bhejein (har line pe ek):"); }
  if (data === "list") return list(chatId);
  if (data === "start") { await setState(uid, "count"); return send(chatId, "🔢 Har API kitni baar call karni hai? Number likhein (jaise 100):"); }
  if (data === "stop") return stopJob(chatId);
  if (data === "edit") return askEdit(chatId, uid);
  if (data === "test") return testApis(chatId);
  if (data === "clear") { await setApis(chatId, []); return send(chatId, "🗑 Saari APIs hata di gayin.", MENU); }
  return send(chatId, HELP, MENU);
}

// ---------- yahan se bot chalta hai ----------
const _text = (msg && msg.text) || "";
if (/^\/start(@\S+)?(\s|$)/i.test(_text)) {
  await onStart(chat.id, user.id);
} else {
  await onText(chat.id, user.id, _text);
}
