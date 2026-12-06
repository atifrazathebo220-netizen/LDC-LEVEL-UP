// =====================================================================
//  LEGEND CHEATS — Scheduler Bot  (TeleBotHost, SIRF EK FILE)
//  TeleBotHost pe command ka naam:  *     (sirf ek star)
//  Chat ID + message + Pakistan time + kitne din → bot us time par bhej dega.
//  Exact time par chalne ke liye /tick ko har 1 minute chalayein (cron-job.org).
// =====================================================================

// Sirf ye chat IDs bot ko chala sakti hain. Baaqi kisi ko (kisi group/bande ko)
// koi reply nahi milta — password ki zaroorat nahi.
const OWNERS = ["7960731102", "7267155725"];
const TZ_OFFSET_MIN = 300;    // Pakistan time = UTC + 5:00. Mat badlein.

function isOwner(uid) { return OWNERS.indexOf(String(uid)) !== -1; }
const MAX_MSGS = 30;          // ek schedule mein zyada se zyada itne messages

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function msgId(r) {
  if (!r) return null;
  if (r.message_id) return r.message_id;
  if (r.result && r.result.message_id) return r.result.message_id;
  return null;
}
function pad(n) { return (n < 10 ? "0" : "") + n; }

async function send(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  return msgId(await Api.sendMessage(p));
}

// ---------- Pakistan time ----------
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function parseTime(s) {
  s = String(s || "").trim().toLowerCase().replace(/\./g, ":").replace(/\s+/g, " ");
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  const ap = m[3];
  if (min > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === "pm" && h !== 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
  } else if (h > 23) return null;
  return pad(h) + ":" + pad(min);
}
function show12(hm) {
  const p = hm.split(":"); let h = parseInt(p[0], 10); const min = p[1];
  const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12;
  return hh + ":" + min + " " + ap;
}

// ---------- buttons (sirf 3) ----------
const B_ADD = "➕ Add Schedule", B_ALL = "📋 All Schedules", B_TEST = "🧪 Test",
      B_DEL = "🗑 Delete One", B_CLEAR = "🧹 Clear All",
      B_DONE = "✅ Done", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_ADD }], [{ text: B_ALL }, { text: B_TEST }], [{ text: B_DEL }, { text: B_CLEAR }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
const MSG_KB = { keyboard: [[{ text: B_DONE }], [{ text: B_CANCEL }]], resize_keyboard: true };

// ---------- storage ----------
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getDraft() { return (await db.bot.get("draft", null)); }
async function setDraft(d) { await db.bot.set("draft", d); }

function schedLine(s, i) {
  return "<b>" + (i + 1) + ".</b> → <code>" + esc(s.target) + "</code>\n" +
    "   ⏰ " + show12(s.time) + " PK · " + s.msgs.length + " msg · " + (s.days + " din baaqi");
}

async function panel(chatId) {
  const scheds = await getScheds();
  let body = "👑 <b>LEGEND CHEATS</b>\n<i>Owner · Atif Raza</i>\n\n" +
    "Abhi Pakistan time: <b>" + show12(pkHM(pkNow())) + "</b>\n" +
    "Aap ke schedules: <b>" + scheds.length + "</b>";
  if (scheds.length) body += "\n\n" + scheds.map(schedLine).join("\n");
  body += "\n\n➕ Add Schedule se naya banayein.";
  await send(chatId, body, MENU);
}

// ---------- messages bhejna ----------
async function sendBatch(s) {
  let ok = 0, fail = 0, lastErr = "";
  for (let j = 0; j < s.msgs.length; j++) {
    try {
      const r = await Api.sendMessage({ chat_id: s.target, text: s.msgs[j] });
      if (r && r.ok === false) { fail++; lastErr = String(r.description || "fail").slice(0, 150); }
      else ok++;
    } catch (e) { fail++; lastErr = String((e && e.message) || e).slice(0, 150); }
  }
  return { ok: ok, fail: fail, lastErr: lastErr };
}

// ---------- Add Schedule (chat ID → message → time → din) ----------
async function wizStart(chatId, uid) {
  await setDraft({ target: "", time: "", msgs: [], days: 1 });
  await setState(uid, "w_target");
  await send(chatId, "➕ <b>Naya Schedule</b>\n\n1) <b>Chat ID</b> bhejein — kisi banda, bot, group ya channel ki.\n" +
    "(Group/channel ki ID aksar <code>-100...</code> se shuru hoti hai.)", WIZ_KB);
}

async function wizText(chatId, uid, st, text) {
  const d = await getDraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }

  if (st === "w_target") {
    const id = text.replace(/\s/g, "");
    if (!/^-?\d+$/.test(id)) return send(chatId, "Chat ID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
    d.target = id; await setDraft(d);
    await setState(uid, "w_msgs");
    return send(chatId, "2) Ab <b>message</b> bhejein. Ek se zyada chahiye to ek ek kar ke bhejein.\n" +
      "Sab ho jaye to <b>✅ Done</b> dabayein.", MSG_KB);
  }

  if (st === "w_msgs") {
    if (d.msgs.length >= MAX_MSGS) return send(chatId, "Bas, max " + MAX_MSGS + " messages. ✅ Done dabayein.", MSG_KB);
    d.msgs.push(text); await setDraft(d);
    return send(chatId, "✅ Message " + d.msgs.length + " add hua. Aur bhejein, ya <b>✅ Done</b> dabayein.", MSG_KB);
  }

  if (st === "w_time") {
    const hm = parseTime(text);
    if (!hm) return send(chatId, "Time samajh nahi aaya. Aise bhejein: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
    d.time = hm; await setDraft(d);
    await setState(uid, "w_days");
    return send(chatId, "4) <b>Kitne din</b> bhejna hai? Number likhein, jaise <code>1</code> ya <code>7</code>.", WIZ_KB);
  }

  if (st === "w_days") {
    const n = parseInt(text.trim(), 10);
    if (!(n >= 1)) return send(chatId, "Kitne din? Number likhein, jaise <code>1</code> ya <code>7</code>:", WIZ_KB);
    d.days = n; await setDraft(d);
    return wizSave(chatId, uid);
  }
}

async function wizDone(chatId, uid) {
  const st = await getState(uid);
  if (st !== "w_msgs") return;
  const d = await getDraft();
  if (!d || !d.msgs.length) return send(chatId, "Kam se kam 1 message to bhejein.", MSG_KB);
  await setState(uid, "w_time");
  return send(chatId, "3) <b>Kitne baje</b> bhejna hai? (Pakistan time)\nJaise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
}

async function wizSave(chatId, uid) {
  const d = await getDraft();
  const scheds = await getScheds();
  d.id = Date.now();
  d.lastDate = "";
  d.owner = String(chatId);
  scheds.push(d);
  await setScheds(scheds);
  await setDraft(null);
  await setState(uid, "");
  await armTick(true);   // self-check abhi shuru karo
  await send(chatId, "✅ <b>Schedule ban gaya!</b>\n\n" + schedLine(d, scheds.length - 1) +
    "\n\nBot ab khud har ~1 min check karega. 🧪 Test se abhi bhi aazma sakte hain.", MENU);
}

// ---------- All Schedules (sab dikhao) ----------
async function showAll(chatId) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "📋 Abhi koi schedule nahi. ➕ Add Schedule se banayein.", MENU);
  const body = "📋 <b>Saare Schedules</b> (" + scheds.length + ")\n\n" + scheds.map(schedLine).join("\n\n") +
    "\n\nKisi ek ko hatana ho to 🗑 Delete One dabayein.";
  return send(chatId, body, MENU);
}

// ---------- ek schedule delete ----------
async function delOne(chatId, idx) {
  const scheds = await getScheds();
  if (!(idx >= 0 && idx < scheds.length)) return send(chatId, "Galat number. 📋 All Schedules se number dekhein.", MENU);
  const rem = scheds.splice(idx, 1)[0];
  await setScheds(scheds);
  return send(chatId, "🗑 Hata diya: <code>" + esc(rem.target) + "</code> @ " + show12(rem.time) + "\nBaaqi schedules: " + scheds.length, MENU);
}

// ---------- Test (abhi bhej kar dikhao) ----------
async function testNow(chatId, uid, idx) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "Koi schedule nahi. Pehle ➕ Add Schedule banayein.", MENU);
  if (!(idx >= 0 && idx < scheds.length)) {
    if (scheds.length === 1) idx = 0;
    else { await setState(uid, "test_pick"); return send(chatId, "Kaunsa test karun? Number likhein (1 se " + scheds.length + "):\n\n" + scheds.map(schedLine).join("\n\n"), MENU); }
  }
  const s = scheds[idx];
  await send(chatId, "🧪 Test: <code>" + esc(s.target) + "</code> ko abhi bhej raha hoon...");
  const r = await sendBatch(s);
  if (r.fail === 0) return send(chatId, "✅ Test kamyab! " + r.ok + " message chale gaye.\nMatlab bot sahi laga hai aur chat ID sahi hai. 👍", MENU);
  return send(chatId, "❌ Test fail. ✔ " + r.ok + " · ✖ " + r.fail + "\nWajah: <code>" + esc(r.lastErr) + "</code>\n\n" +
    "Aksar wajah: bot us group/channel mein add nahi (channel mein admin banayein), ya chat ID galat hai.", MENU);
}

// ---------- self-tick: bot khud ko ~60s baad dobara chalata hai ----------
async function hasActive() {
  const s = await getScheds();
  for (let i = 0; i < s.length; i++) if ((s[i].days || 0) > 0) return true;
  return false;
}
// ek hi chain zinda rakho: agar pichhle 90s mein tick chala hai to naya mat shuru karo.
async function armTick(force) {
  if (!(await hasActive())) return;
  const now = Date.now();
  const last = (await db.bot.get("lastTick", 0)) || 0;
  if (!force && now - last < 90000) return;   // chain pehle se zinda hai
  await db.bot.set("lastTick", now);
  try { await Bot.run({ command: "/tick", run_after: 60 }); } catch (e) {}
}

// ---------- worker: due messages bhejo (self-tick ya cron har minute /tick) ----------
async function tick() {
  await db.bot.set("lastTick", Date.now());
  const scheds = await getScheds();
  // chain jaari rakho jab tak koi active schedule hai
  if (await hasActive()) { try { await Bot.run({ command: "/tick", run_after: 60 }); } catch (e) {} }
  if (!scheds.length) return;
  const d = pkNow(); const hm = pkHM(d); const today = pkDate(d);
  let changed = false;
  for (let i = 0; i < scheds.length; i++) {
    const s = scheds[i];
    if ((s.days || 0) <= 0) continue;
    if (s.time === hm && s.lastDate !== today) {
      s.lastDate = today;              // pehle mark karo (dobaara na bheje)
      s.days = (s.days || 1) - 1;
      changed = true;
      await setScheds(scheds);          // foran save, taake 2 tick ikatthe na bhejein
      const r = await sendBatch(s);
      if (s.owner) {
        try {
          const note = r.fail === 0
            ? "✅ Bheja: <code>" + esc(s.target) + "</code> @ " + show12(hm) + " (" + s.days + " din baaqi)"
            : "⚠️ <code>" + esc(s.target) + "</code> @ " + show12(hm) + " — ✔" + r.ok + " ✖" + r.fail + "\nWajah: <code>" + esc(r.lastErr) + "</code>";
          await Api.sendMessage({ chat_id: s.owner, text: note, parse_mode: "HTML" });
        } catch (e) {}
      }
    }
  }
  if (changed) await setScheds(scheds);
}

// ---------- entry points ----------
async function onStart(chatId, uid) {
  await setState(uid, "");
  await armTick();       // agar chain band ho to dobara chalu kar do
  await panel(chatId);
}

async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;

  // buttons
  if (text === B_CANCEL) { await setDraft(null); await setState(uid, ""); return send(chatId, "✖️ Cancel.", MENU); }
  if (text === B_DONE) return wizDone(chatId, uid);
  if (text === B_ADD) return wizStart(chatId, uid);
  if (text === B_ALL) { await setState(uid, ""); return showAll(chatId); }
  if (text === B_TEST) { await setState(uid, ""); return testNow(chatId, uid, -1); }
  if (text === B_DEL) {
    const scheds = await getScheds();
    if (!scheds.length) return send(chatId, "Koi schedule nahi hai.", MENU);
    if (scheds.length === 1) return delOne(chatId, 0);
    await setState(uid, "del_pick");
    return send(chatId, "🗑 Kaunsa number hatana hai? (1 se " + scheds.length + ")\n\n" + scheds.map(schedLine).join("\n\n"), MENU);
  }
  if (text === B_CLEAR) { await setScheds([]); await setDraft(null); return send(chatId, "🧹 Saare schedules hata diye.", MENU); }

  // wizard / pick steps — wizard ke andar jo bhi likhein (/ ya . bhi) woh message/data hai, command nahi.
  // (/start phir bhi entry par pakda jaata hai, is liye phasne ka dar nahi.)
  const st = await getState(uid);
  if (st.indexOf("w_") === 0) return wizText(chatId, uid, st, text);
  if (st === "test_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return testNow(chatId, uid, parseInt(text, 10) - 1); }
  if (st === "del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delOne(chatId, parseInt(text, 10) - 1); }

  // commands
  if (text.charAt(0) === "/") {
    const parts = text.split(/\s+/);
    const cmd = parts[0].slice(1).split("@")[0].toLowerCase();
    const arg = parts[1] || "";
    if (cmd === "start") { await setState(uid, ""); return panel(chatId); }
    if (cmd === "url") {   // tick command ka global webhook URL nikaalo (cron-job.org ke liye)
      let out = "";
      try {
        if (typeof Webhook !== "undefined" && Webhook.getGlobalUrl) out = "✅ CRON URL (ise cron-job.org mein paste karein, har 1 min):\n\n" + Webhook.getGlobalUrl("tick");
        else out = "❌ Webhook object nahi mila (typeof = " + (typeof Webhook) + ").";
      } catch (e) { out = "⚠️ Error: " + (e && e.message); }
      return send(chatId, out);
    }
    if (cmd === "new" || cmd === "add") return wizStart(chatId, uid);
    if (cmd === "all" || cmd === "list") return showAll(chatId);
    if (cmd === "test") return testNow(chatId, uid, (parseInt(arg, 10) || 0) - 1);
    if (cmd === "clear") { await setScheds([]); await setDraft(null); return send(chatId, "🧹 Saare schedules hata diye.", MENU); }
    if (cmd === "del") {
      const scheds = await getScheds();
      const i = parseInt(arg, 10) - 1;
      if (!(i >= 0 && i < scheds.length)) return send(chatId, "Aise likhein: /del 2", MENU);
      const rem = scheds.splice(i, 1)[0];
      await setScheds(scheds);
      return send(chatId, "🗑 Hata diya: <code>" + esc(rem.target) + "</code> @ " + show12(rem.time), MENU);
    }
    return;   // koi aur /command → kuch nahi (panel sirf /start par)
  }

  return;     // random text → kuch nahi (panel sirf /start par)
}

// ---------- yahan se bot chalta hai ----------
const _text = (msg && msg.text) || "";
const _uid = user && user.id;
try {
  if (/^\/tick(@\S+)?(\s|$)/i.test(_text)) {
    await tick();                      // cron-job.org har minute yeh chalaye (owner ki zaroorat nahi)
  } else if (!isOwner(_uid)) {
    // Owner ke siwa kisi ko bhi koi reply nahi — chup rehna.
  } else if (/^\/start(@\S+)?(\s|$)/i.test(_text)) {
    await onStart(chat.id, _uid);
  } else {
    await onText(chat.id, _uid, _text);
    await armTick();   // owner ke har message par chain zinda rakho
  }
} catch (e) {
  try {
    if (isOwner(_uid)) await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) });
  } catch (e2) { /* ignore */ }
}
