// =====================================================================
//  LEGEND CHEATS — Scheduler Bot  (TeleBotHost, SIRF EK FILE)
//  TeleBotHost pe command ka naam:  *     (sirf ek star)
//  Yeh bot: kisi group/banda ki chat ID + Pakistan time + messages lega,
//  aur us exact time par (roz / N din / ek dafa) messages bhej dega.
// =====================================================================

// =====================================================================
//  ⬇⬇⬇  YAHAN APNI CHEEZEIN SET KAREIN  ⬇⬇⬇
// =====================================================================
const OWNER = "7267155725";   // SIRF is chat ID ko bot chalane ka access (aap ki chat ID)
const PASSWORD = "LDC-313";   // panel on karne ka password
const TZ_OFFSET_MIN = 300;    // Pakistan time = UTC + 5:00 (300 min). Ise mat badlein.
// =====================================================================
//  ⬆⬆⬆  bas itna hi. Neeche kuch chhedne ki zaroorat nahi  ⬆⬆⬆
// =====================================================================

const MAX_MSGS = 20;          // ek schedule mein zyada se zyada itne messages
const MAX_COUNT = 50;         // ek waqt par zyada se zyada itni dafa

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

// ---------- Pakistan time (bina kisi library ke) ----------
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
// "2:30 PM" / "14:30" / "9am" ko "HH:MM" (24 ghante) bana do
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
// "HH:MM" ko dikhane ke liye "2:30 PM"
function show12(hm) {
  const p = hm.split(":"); let h = parseInt(p[0], 10); const min = p[1];
  const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12;
  return hh + ":" + min + " " + ap;
}

// ---------- buttons ----------
const B_NEW = "➕ New Schedule", B_LIST = "📋 My Schedules", B_ARM = "▶️ Ticker ON",
      B_OFF = "⏹ Stop All", B_HELP = "❓ Help", B_DONE = "✅ Done", B_CANCEL = "✖️ Cancel";
const MENU = {
  keyboard: [[{ text: B_NEW }, { text: B_LIST }], [{ text: B_ARM }, { text: B_OFF }], [{ text: B_HELP }]],
  resize_keyboard: true
};
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
const MSG_KB = { keyboard: [[{ text: B_DONE }], [{ text: B_CANCEL }]], resize_keyboard: true };

const HELP = "<b>LEGEND CHEATS — Scheduler</b>\n\n" +
  "➕ New Schedule → yeh poochega:\n" +
  "1) Target chat ID (group/banda)\n2) Pakistan time (jaise 2:30 PM)\n" +
  "3) Messages (ek ek kar ke, phir ✅ Done)\n4) Kitne din (ya 'regular')\n5) Har waqt kitni dafa\n\n" +
  "Phir woh us time par khud bhej dega.\n\n" +
  "Commands: /new · /list · /del 2 · /tick · /help";

// ---------- storage ----------
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getDraft() { return (await db.bot.get("draft", null)); }
async function setDraft(d) { await db.bot.set("draft", d); }
function isOwner(id) { return String(id) === String(OWNER); }

// ---------- panel ----------
async function panel(chatId) {
  const scheds = await getScheds();
  const active = scheds.filter(function (s) { return s.active; }).length;
  await send(chatId, "👑 <b>LEGEND CHEATS — Scheduler</b>\n<i>Owner · Atif Raza</i>\n\n" +
    "Active schedules: <b>" + active + "</b> / " + scheds.length + "\n\n" +
    "➕ New Schedule se naya schedule banayein.", MENU);
}

function schedLine(s, i) {
  return "<b>" + (i + 1) + ".</b> " + (s.active ? "🟢" : "⚪") + " → <code>" + esc(s.target) + "</code>\n" +
    "   ⏰ " + show12(s.time) + " PK · " + s.msgs.length + " msg × " + (s.count || 1) +
    " · " + (s.regular ? "roz (regular)" : (s.days + " din baaqi"));
}

async function listScheds(chatId) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "📋 Abhi koi schedule nahi. ➕ New Schedule dabayein.", MENU);
  const lines = scheds.map(schedLine);
  await send(chatId, "📋 <b>Schedules:</b>\n\n" + lines.join("\n\n") + "\n\nHatane ke liye: /del 2", MENU);
}

// ---------- new schedule wizard ----------
async function wizStart(chatId, uid) {
  await setDraft({ target: "", time: "", msgs: [], count: 1, days: 1, regular: false });
  await setState(uid, "w_target");
  await send(chatId, "➕ <b>Naya Schedule</b>\n\nStep 1/5: jis group ya banda ko bhejna hai us ki <b>chat ID</b> bhejein.\n" +
    "(Group ki ID aksar <code>-100...</code> se shuru hoti hai.)", WIZ_KB);
}

async function wizText(chatId, uid, st, text) {
  const d = await getDraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }

  if (st === "w_target") {
    const id = text.replace(/\s/g, "");
    if (!/^-?\d+$/.test(id)) return send(chatId, "Chat ID sirf number hoti hai (group ki <code>-100...</code>). Dobara bhejein:", WIZ_KB);
    d.target = id; await setDraft(d);
    await setState(uid, "w_time");
    return send(chatId, "Step 2/5: <b>Pakistan time</b> bhejein.\nJaise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
  }

  if (st === "w_time") {
    const hm = parseTime(text);
    if (!hm) return send(chatId, "Time samajh nahi aaya. Aise bhejein: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
    d.time = hm; await setDraft(d);
    await setState(uid, "w_msgs");
    return send(chatId, "Step 3/5: ab <b>messages</b> bhejein — ek ek kar ke, jitne chahein (max " + MAX_MSGS + ").\n" +
      "Sab bhejne ke baad <b>✅ Done</b> dabayein.", MSG_KB);
  }

  if (st === "w_msgs") {
    if (d.msgs.length >= MAX_MSGS) return send(chatId, "Bas, max " + MAX_MSGS + " messages. ✅ Done dabayein.", MSG_KB);
    d.msgs.push(text); await setDraft(d);
    return send(chatId, "✅ Message " + d.msgs.length + " add ho gaya.\nAur bhejein, ya <b>✅ Done</b> dabayein.", MSG_KB);
  }

  if (st === "w_days") {
    const t = text.trim().toLowerCase();
    if (t === "regular" || t === "roz") { d.regular = true; d.days = 0; }
    else {
      const n = parseInt(t, 10);
      if (!(n >= 1)) return send(chatId, "Number likhein (jaise 1 ya 7), ya <code>regular</code>:", WIZ_KB);
      d.regular = false; d.days = n;
    }
    await setDraft(d);
    await setState(uid, "w_count");
    return send(chatId, "Step 5/5: har waqt <b>kitni dafa</b> bhejun? (jaise 1, max " + MAX_COUNT + ")", WIZ_KB);
  }

  if (st === "w_count") {
    const n = parseInt(text.trim(), 10);
    if (!(n >= 1 && n <= MAX_COUNT)) return send(chatId, "1 se " + MAX_COUNT + " ke beech number likhein:", WIZ_KB);
    d.count = n; await setDraft(d);
    return wizSave(chatId, uid);
  }
}

async function wizDone(chatId, uid) {
  const st = await getState(uid);
  if (st !== "w_msgs") return;
  const d = await getDraft();
  if (!d || !d.msgs.length) return send(chatId, "Kam se kam 1 message to bhejein.", MSG_KB);
  await setState(uid, "w_days");
  return send(chatId, "Step 4/5: <b>kitne din</b> bhejna hai? Number likhein (jaise 1 ya 7),\nya <code>regular</code> (roz hamesha).", WIZ_KB);
}

async function wizSave(chatId, uid) {
  const d = await getDraft();
  const scheds = await getScheds();
  d.id = Date.now();
  d.active = true;
  d.lastDate = "";
  scheds.push(d);
  await setScheds(scheds);
  await setDraft(null);
  await setState(uid, "");
  await db.bot.set("armed", true);
  await send(chatId, "✅ <b>Schedule set!</b>\n\n" + schedLine(d, scheds.length - 1) +
    "\n\nBot is time par khud bhej dega. (Ticker ON hona zaroori hai.)", MENU);
  await selfTick();
}

// ---------- worker: due messages bhejo ----------
async function tick() {
  const scheds = await getScheds();
  if (!scheds.length) return;
  const d = pkNow(); const hm = pkHM(d); const today = pkDate(d);
  let changed = false;
  for (let i = 0; i < scheds.length; i++) {
    const s = scheds[i];
    if (!s.active) continue;
    if (s.time === hm && s.lastDate !== today) {
      s.lastDate = today;
      changed = true;
      for (let c = 0; c < (s.count || 1); c++) {
        for (let j = 0; j < s.msgs.length; j++) {
          try { await Api.sendMessage({ chat_id: s.target, text: s.msgs[j] }); } catch (e) {}
        }
      }
      if (!s.regular) { s.days = (s.days || 1) - 1; if (s.days <= 0) s.active = false; }
      try {
        await Api.sendMessage({ chat_id: OWNER, text: "✅ Bheja: <code>" + esc(s.target) + "</code> @ " + show12(hm) +
          " (" + (s.regular ? "regular" : s.days + " din baaqi") + ")", parse_mode: "HTML" });
      } catch (e) {}
    }
  }
  if (changed) await setScheds(scheds);
}

// Bot khud ko har 60 second baad dobara chalane ki koshish karta hai (agar platform de)
async function selfTick() {
  if (!(await db.bot.get("armed", false))) return false;
  if (typeof Bot !== "undefined" && Bot && typeof Bot.run === "function") {
    try { await Bot.run({ command: "/tick", run_after: 60 }); return true; } catch (e) {}
  }
  if (typeof Bot !== "undefined" && Bot && typeof Bot.runAfter === "function") {
    try { await Bot.runAfter(60, "/tick"); return true; } catch (e) {}
  }
  return false;
}

// ---------- entry points ----------
async function onStart(chatId, uid) {
  if (!isOwner(chatId)) return send(chatId, "⛔ Yeh bot private hai. Aap ki ID: <code>" + chatId + "</code>");
  if (!(await db.bot.get("auth:" + uid, false))) {
    await setState(uid, "password");
    return send(chatId, "🔒 Password bhejein:");
  }
  await setState(uid, "");
  await panel(chatId);
}

async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;
  if (!isOwner(chatId)) return send(chatId, "⛔ Yeh bot private hai. Aap ki ID: <code>" + chatId + "</code>");

  // login
  if (!(await db.bot.get("auth:" + uid, false))) {
    if (text === PASSWORD) {
      await db.bot.set("auth:" + uid, true);
      await setState(uid, "");
      await send(chatId, "✅ Login ho gaya!");
      return panel(chatId);
    }
    await setState(uid, "password");
    return send(chatId, "❌ Galat password. Dobara bhejein:");
  }

  // cancel / done (wizard)
  if (text === B_CANCEL) { await setDraft(null); await setState(uid, ""); return send(chatId, "✖️ Cancel.", MENU); }
  if (text === B_DONE) return wizDone(chatId, uid);

  // menu buttons
  if (text === B_NEW) return wizStart(chatId, uid);
  if (text === B_LIST) return listScheds(chatId);
  if (text === B_HELP) return send(chatId, HELP, MENU);
  if (text === B_ARM) { await db.bot.set("armed", true); await selfTick(); return send(chatId, "▶️ Ticker ON. Bot time par bhejega.", MENU); }
  if (text === B_OFF) {
    const scheds = await getScheds();
    scheds.forEach(function (s) { s.active = false; });
    await setScheds(scheds); await db.bot.set("armed", false);
    return send(chatId, "⏹ Sab schedules band kar diye.", MENU);
  }

  // wizard steps
  const st = await getState(uid);
  if (st.indexOf("w_") === 0 && text.charAt(0) !== "/") return wizText(chatId, uid, st, text);

  // commands
  if (text.charAt(0) === "/") {
    const parts = text.split(/\s+/);
    const cmd = parts[0].slice(1).split("@")[0].toLowerCase();
    const arg = parts[1] || "";
    if (cmd === "start") { await setState(uid, ""); return panel(chatId); }
    if (cmd === "new") return wizStart(chatId, uid);
    if (cmd === "list") return listScheds(chatId);
    if (cmd === "help") return send(chatId, HELP, MENU);
    if (cmd === "tick") { await tick(); return send(chatId, "⏱ Tick chal gaya.", MENU); }
    if (cmd === "del") {
      const scheds = await getScheds();
      const i = parseInt(arg, 10) - 1;
      if (!(i >= 0 && i < scheds.length)) return send(chatId, "Aise likhein: /del 2  (number /list se dekhein)", MENU);
      const rem = scheds.splice(i, 1)[0];
      await setScheds(scheds);
      return send(chatId, "🗑 Hata diya: <code>" + esc(rem.target) + "</code> @ " + show12(rem.time), MENU);
    }
    if (cmd === "logout") { await db.bot.set("auth:" + uid, false); return send(chatId, "👋 Logout. /start karein."); }
    return send(chatId, HELP, MENU);
  }

  return send(chatId, HELP, MENU);
}

// ---------- yahan se bot chalta hai ----------
const _text = (msg && msg.text) || "";
try {
  // har minute wala trigger (bahar se cron ya khud-ba-khud): sirf due messages bhejo
  if (/^\/tick(@\S+)?(\s|$)/i.test(_text)) {
    await tick();
    await selfTick();
  } else if (/^\/start(@\S+)?(\s|$)/i.test(_text)) {
    await onStart(chat.id, user.id);
  } else {
    await onText(chat.id, user.id, _text);
  }
} catch (e) {
  try {
    await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) });
  } catch (e2) { /* ignore */ }
}
