// LEGEND CHEATS - Scheduler Bot. TeleBotHost command: *   (sirf OWNERS chat IDs; /tick har minute chalayein)
const OWNERS = ["7960731102", "7267155725"];
const VER = "LC v23";
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 20000;
const HTTP_TIMEOUT_ORDER = 170000;
const MAX_TRIES = 3;
const MAX_MSGS = 30;
const MAX_HIST = 90;
const SERVER = "LDC";
const ADMIN_WA = "https://wa.me/923710340218";

// ---------- basics ----------
function isOwner(uid) { return OWNERS.indexOf(String(uid)) !== -1; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function numOr(v, d) { return (v == null || isNaN(Number(v))) ? d : Number(v); }
function msgId(r) { if (!r) return null; if (r.message_id) return r.message_id; if (r.result && r.result.message_id) return r.result.message_id; return null; }
async function send(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  return msgId(await Api.sendMessage(p));
}
async function notify(chatId, text) {
  try { const r = await Api.sendMessage({ chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  try { await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") }); } catch (e) {}
}
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function parseTime(s) {
  s = String(s || "").trim().toLowerCase().replace(/\./g, ":").replace(/\s+/g, " ");
  const m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (!m) return null;
  let h = parseInt(m[1], 10); const min = m[2] ? parseInt(m[2], 10) : 0; const ap = m[3];
  if (min > 59) return null;
  if (ap) { if (h < 1 || h > 12) return null; if (ap === "pm" && h !== 12) h += 12; if (ap === "am" && h === 12) h = 0; }
  else if (h > 23) return null;
  return pad(h) + ":" + pad(min);
}
function show12(hm) { const p = String(hm || "0:0").split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
function hmMin(hm) { const p = String(hm || "0:0").split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
function firstFireDate(hm) { const now = pkNow(); return (hmMin(pkHM(now)) >= hmMin(hm)) ? pkDate(now) : ""; }

// ---------- buttons / menus ----------
const B_SCHEDMENU = "📅 Schedules", B_LIKEMENU = "🎮 Free Fire Likes", B_CAPIMENU = "🔗 Casual API";
const B_CADD = "➕ Add API", B_CLIST = "📋 All APIs", B_CRES = "📊 API Result", B_CTEST = "🧪 Test API", B_CDEL = "🗑 Delete API", B_CCLEAR = "🧹 Clear APIs";
const B_ADD = "➕ Add Schedule", B_MSGS = "📋 All Schedules", B_TEST = "🧪 Test", B_DEL = "🗑 Delete One", B_CLEAR = "🧹 Clear All";
const B_SENDLIKE = "📤 Send Likes", B_AUTOLIKE = "🤖 Auto Likes", B_UIDS = "🆔 My UIDs", B_SETAPI = "🔧 Set API", B_SETKEY = "🔑 Set Key", B_SHOWAPI = "📄 View API/Key", B_DELUID = "🗑 Delete", B_CLEARUID = "🧹 Clear All", B_TESTUID = "🧪 Test API";
const B_BACK = "⬅️ Back", B_DONE = "✅ Done", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_SCHEDMENU }], [{ text: B_LIKEMENU }], [{ text: B_CAPIMENU }]], resize_keyboard: true };
const CAPI_MENU = { keyboard: [[{ text: B_CADD }], [{ text: B_CLIST }, { text: B_CRES }], [{ text: B_CTEST }], [{ text: B_CDEL }, { text: B_CCLEAR }], [{ text: B_BACK }]], resize_keyboard: true };
const SCHED_MENU = { keyboard: [[{ text: B_ADD }], [{ text: B_MSGS }, { text: B_TEST }], [{ text: B_DEL }, { text: B_CLEAR }], [{ text: B_BACK }]], resize_keyboard: true };
const LIKE_MENU = { keyboard: [[{ text: B_SENDLIKE }], [{ text: B_AUTOLIKE }], [{ text: B_UIDS }], [{ text: B_TESTUID }], [{ text: B_DELUID }, { text: B_CLEARUID }], [{ text: B_SETAPI }, { text: B_SETKEY }], [{ text: B_SHOWAPI }], [{ text: B_BACK }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
const MSG_KB = { keyboard: [[{ text: B_DONE }], [{ text: B_CANCEL }]], resize_keyboard: true };

// ---------- storage ----------
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getOrders() { return (await db.bot.get("orders", [])) || []; }
async function setOrders(a) { await db.bot.set("orders", a); }
async function getCapis() { return (await db.bot.get("capis", [])) || []; }
async function setCapis(a) { await db.bot.set("capis", a); }
async function getApiUrl() { return (await db.bot.get("apiUrl", "")) || ""; }
async function setApiUrl(v) { await db.bot.set("apiUrl", v); }
async function getApiKey() { return (await db.bot.get("apiKey", "")) || ""; }
async function setApiKey(v) { await db.bot.set("apiKey", v); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getDraft() { return (await db.bot.get("draft", null)); }
async function setDraft(d) { await db.bot.set("draft", d); }
async function getADraft() { return (await db.bot.get("adraft", null)); }
async function setADraft(d) { await db.bot.set("adraft", d); }

// ---------- API url builder (uid + key code/stored me bhare jaate hain) ----------
function setParam(url, names, val) {
  for (let i = 0; i < names.length; i++) { const re = new RegExp("([?&]" + names[i] + "=)[^&#]*", "i"); if (re.test(url)) return url.replace(re, "$1" + encodeURIComponent(val)); }
  return url + (url.indexOf("?") === -1 ? "?" : "&") + names[0] + "=" + encodeURIComponent(val);
}
async function buildUrl(uid) {
  let u = await getApiUrl(); const key = await getApiKey();
  u = u.replace(/\{uid\}/gi, encodeURIComponent(uid)).replace(/\{key\}/gi, encodeURIComponent(key));
  u = setParam(u, ["uid", "player_id", "playerid", "player", "id"], uid);
  if (key) u = setParam(u, ["key", "apikey", "api_key", "token"], key);
  return u;
}
function maskUrl(u) { u = String(u || ""); return u ? (u.length > 60 ? u.slice(0, 57) + "..." : u) : "— (set nahi)"; }
function maskKey(k) { k = String(k || ""); if (!k) return "— (set nahi)"; return k.length <= 4 ? "****" : k.slice(0, 2) + "****" + k.slice(-2); }

// ---------- response parsing ----------
function respJson(res) {
  if (!res) return null;
  if (res.data && typeof res.data === "object") return res.data;
  if (res.content && typeof res.content === "object") return res.content;
  if (res.body && typeof res.body === "object") return res.body;
  const raw = (typeof res.data === "string" ? res.data : "") || (typeof res.content === "string" ? res.content : "") || (typeof res.body === "string" ? res.body : "") || (typeof res.text === "string" ? res.text : "");
  if (raw) { try { return JSON.parse(raw); } catch (e) {} }
  if (res.json && typeof res.json === "object") return res.json;
  return null;
}
function respRaw(res) {
  if (!res) return "";
  if (typeof res.content === "string") return res.content;
  if (typeof res.body === "string") return res.body;
  if (typeof res.text === "string") return res.text;
  if (typeof res.data === "string") return res.data;
  try { return JSON.stringify(res.data || res); } catch (e) { return ""; }
}
function normKey(k) { return String(k).toLowerCase().replace(/[^a-z0-9]/g, ""); }
function deepFind(obj, normNames, wantNum, depth) {
  if (obj == null || depth > 6 || typeof obj !== "object") return undefined;
  for (const k in obj) {
    try {
      if (normNames.indexOf(normKey(k)) !== -1) {
        const v = obj[k];
        if (wantNum) { if (v !== "" && v != null && !isNaN(Number(v))) return Number(v); }
        else { if (v !== "" && v != null && typeof v !== "object") return v; }
      }
    } catch (e) {}
  }
  for (const k in obj) { try { const r = deepFind(obj[k], normNames, wantNum, depth + 1); if (r !== undefined) return r; } catch (e) {} }
  return undefined;
}
const GIVEN_KEYS = ["given", "likesgiven", "givenlikes", "likesadded", "addedlikes", "likegiven", "added", "gained", "likes"];
const BEFORE_KEYS = ["before", "likesbefore", "beforelikes"];
const AFTER_KEYS = ["after", "likesafter", "afterlikes"];
const NAME_KEYS = ["name", "playername", "playernickname", "nickname", "nick"];
const REGION_KEYS = ["region", "country", "countrycode", "countryname"];
async function callRes(url, timeout) {
  try {
    const res = await HTTP.get(url, { timeout: timeout || HTTP_TIMEOUT });
    const raw = respRaw(res).slice(0, 1500);
    if (res && res.ok === false) return { ok: false, given: 0, err: "HTTP " + (res.status || "?"), raw: raw };
    const j = respJson(res);
    if (!j) return { ok: true, given: 0, raw: raw };
    let given = deepFind(j, GIVEN_KEYS, true, 0);
    const before = deepFind(j, BEFORE_KEYS, true, 0);
    const after = deepFind(j, AFTER_KEYS, true, 0);
    if ((given == null) && before != null && after != null) given = after - before;
    const okFlag = (j.success === false || j.status === false || j.status === "error") ? false : true;
    return { ok: okFlag, given: numOr(given, 0), before: (before != null ? before : undefined), after: (after != null ? after : undefined), name: deepFind(j, NAME_KEYS, false, 0), region: deepFind(j, REGION_KEYS, false, 0), raw: raw };
  } catch (e) { return { ok: false, given: 0, err: String((e && e.message) || e).slice(0, 200) }; }
}

// ---------- message templates (user ke diye format) ----------
function tplSent(o, r) {
  return "✅𝗦𝗘𝗡𝗧 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬 🎁\n✅ ɴᴀᴍᴇ: " + esc(o.name || "—") + "\n🆔 ᴜɪᴅ: " + esc(o.uid) + "\n🌍 ʀᴇɢɪᴏɴ: " + esc(o.region || "—") + "\n❄️ ʙᴇғᴏʀᴇ: " + (r.before != null ? r.before : "—") + "\n🧩 ɢɪᴠᴇɴ: " + (r.given || 0) + "\n🍁 ᴀғᴛᴇʀ: " + (r.after != null ? r.after : "—") + "\n❤️‍🩹 𝐎ᴡɴᴇʀ: @LEGEND CHEATS";
}
function targetAdd(o) { return (o.target != null && o.startLikes != null) ? (o.target - o.startLikes) : o.target; }
function tplNewOrder(o) {
  return "𝐋𝐄𝐆𝐄𝐍𝐃 𝐂𝐇𝐄𝐀𝐓𝐒 : 𝐋𝐈𝐊𝐄𝐒\n\n🆕 𝗡𝗘𝗪 𝗢𝗥𝗗𝗘𝗥 𝗖𝗥𝗘𝗔𝗧𝗘𝗗! ✅\n\n━━━━━━━━━━━━━━━━━━\n\n👤 𝗣𝗹𝗮𝘆𝗲𝗿 𝗡𝗮𝗺𝗲: \"" + esc(o.name || "—") + "\"\n\n🆔 𝗣𝗹𝗮𝘆𝗲𝗿 𝗨𝗜𝗗: \"" + esc(o.uid) + "\"\n\n🌍 𝗥𝗲𝗴𝗶𝗼𝗻: \"" + esc(o.region || "—") + "\"\n\n↩️ 𝗢𝗿𝗱𝗲𝗿 𝗦𝘁𝗮𝗿𝘁𝗲𝗱 𝗙𝗿𝗼𝗺: \"" + (o.startLikes != null ? o.startLikes : "—") + " Likes\"\n\n🎯 𝗢𝗿𝗱𝗲𝗿 𝗧𝗮𝗿𝗴𝗲𝘁: \"" + o.target + "\"\n\n🏆 𝗧𝗮𝗿𝗴𝗲𝘁 𝗟𝗶𝗸𝗲𝘀: \"" + targetAdd(o) + "\"\n\n📌 𝗦𝘁𝗮𝘁𝘂𝘀: \"New Order Created ✅\"\n\n━━━━━━━━━━━━━━━━━━\n\n⚙️ 𝗦𝗲𝗿𝘃𝗲𝗿: \"" + SERVER + "\"\n\n📞 𝗔𝗱𝗺𝗶𝗻 𝗖𝗼𝗻𝘁𝗮𝗰𝘁:\n\n👉🏻 " + ADMIN_WA;
}
function tplCompleted(o) {
  const add = o.added || 0;
  const extra = (o.current != null && o.target != null && o.current > o.target) ? (o.current - o.target) : 0;
  let t = "𝐋𝐄𝐆𝐄𝐍𝐃 𝐂𝐇𝐄𝐀𝐓𝐒 : 𝐋𝐈𝐊𝐄𝐒\n\n🎉 𝗢𝗥𝗗𝗘𝗥 𝗖𝗢𝗠𝗣𝗟𝗘𝗧𝗘𝗗 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬! ✅\n\n━━━━━━━━━━━━━━━━━━\n\n👤 𝗣𝗹𝗮𝘆𝗲𝗿 𝗡𝗮𝗺𝗲: \"" + esc(o.name || "—") + "\"\n🆔 𝗣𝗹𝗮𝘆𝗲𝗿 𝗨𝗜𝗗: \"" + esc(o.uid) + "\"\n🌍 𝗥𝗲𝗴𝗶𝗼𝗻: \"" + esc(o.region || "—") + "\"\n↩️ 𝗢𝗿𝗱𝗲𝗿 𝗦𝘁𝗮𝗿𝘁𝗲𝗱 𝗙𝗿𝗼𝗺: \"" + (o.startLikes != null ? o.startLikes : "—") + " Likes\"\n🎯 𝗢𝗿𝗱𝗲𝗿 𝗧𝗮𝗿𝗴𝗲𝘁: \"" + o.target + "\"\n🏆 𝗧𝗮𝗿𝗴𝗲𝘁 𝗟𝗶𝗸𝗲𝘀: \"" + targetAdd(o) + "\"\n↪️ 𝗙𝗶𝗻𝗮𝗹 𝗟𝗶𝗸𝗲𝘀: \"" + (o.current != null ? o.current : "—") + "\"\n❤️ 𝗧𝗼𝘁𝗮𝗹 𝗟𝗶𝗸𝗲𝘀 𝗔𝗱𝗱𝗲𝗱: \"+" + add + "\"\n🎁 𝗘𝘅𝘁𝗿𝗮 𝗟𝗶𝗸𝗲𝘀: \"" + extra + "\"\n📌 𝗦𝘁𝗮𝘁𝘂𝘀: \"Completed Successfully ✅\"\n\n━━━━━━━━━━━━━━━━━━\n\n";
  if (extra > 0) t += "🔥 𝗘𝗫𝗧𝗥𝗔 𝗕𝗢𝗡𝗨𝗦 𝗟𝗜𝗞𝗘𝗦 𝗗𝗘𝗟𝗜𝗩𝗘𝗥𝗘𝗗! 🔥\n\n";
  t += "📞 𝗔𝗱𝗺𝗶𝗻 𝗖𝗼𝗻𝘁𝗮𝗰𝘁:\n\n👉🏻 " + ADMIN_WA;
  return t;
}

// ---------- order run / complete ----------
function isComplete(o) { return (o.target != null && o.current != null && o.current >= o.target); }
async function runOrder(o, today) {
  const url = await buildUrl(o.uid);
  const r = await callRes(url, HTTP_TIMEOUT_ORDER);
  if (!gotData(r)) return r;
  o.history = o.history || [];
  o.history.push({ date: today, given: r.given || 0, before: r.before, after: r.after, ok: r.ok, err: r.err });
  if (o.history.length > MAX_HIST) o.history = o.history.slice(-MAX_HIST);
  if (r.name) o.name = r.name;
  if (r.region) o.region = r.region;
  if (o.startLikes == null) o.startLikes = (r.before != null ? r.before : (r.after != null ? (r.after - (r.given || 0)) : null));
  if (r.after != null) o.current = r.after; else o.current = numOr(o.current, numOr(o.startLikes, 0)) + (r.given || 0);
  o.added = (o.added || 0) + (r.given || 0);
  return r;
}

// ---------- panels ----------
async function panel(chatId) {
  const scheds = await getScheds(); const orders = await getOrders();
  const active = orders.filter(function (o) { return o.status !== "completed"; }).length;
  let body = "👑 <b>LEGEND CHEATS</b> <i>(" + VER + ")</i>\n<i>Owner · Atif Raza</i>\n\n" +
    "Abhi Pakistan time: <b>" + show12(pkHM(pkNow())) + "</b>\n\n" +
    "📅 Messages: <b>" + scheds.length + "</b>  ·  ❤️ Orders: <b>" + orders.length + "</b> (active " + active + ")\n\n" +
    "Kya kholna hai?";
  await send(chatId, body, MENU);
}
async function schedMenu(chatId) {
  const scheds = await getScheds();
  await send(chatId, "📅 <b>Schedules (Messages)</b>\n\nKul: <b>" + scheds.length + "</b>\n\n➕ Add Schedule · 📋 All Schedules · 🧪 Test · 🗑 Delete One · 🧹 Clear All", SCHED_MENU);
}
async function likeMenu(chatId) {
  const orders = await getOrders(); const url = await getApiUrl(); const key = await getApiKey();
  const apiOk = url ? "✅" : "❌"; const keyOk = key ? "✅" : "⚪";
  await send(chatId, "❤️ <b>Free Fire Likes</b>\n\n🔧 API: " + apiOk + "   🔑 Key: " + keyOk + "\n🆔 Orders: <b>" + orders.length + "</b>\n\n📤 <b>Send Likes</b> — ek baar UID par like\n🤖 <b>Auto Likes</b> — rozana call jab tak target poora\n🆔 My UIDs · 🧪 Test\n\n<i>(API/Key sabse neeche)</i>", LIKE_MENU);
}

// ---------- API / Key setup ----------
async function setApiStart(chatId, uid) {
  await setState(uid, "set_api");
  await send(chatId, "🔧 <b>Set API</b>\n\nApni <b>poori API URL</b> bhejein.\n\n⚠️ <b>Zaroori:</b> URL me <code>uid=</code> aur <code>key=</code> ki jagah <b>khaali</b> chhor dein (ya <code>{uid}</code> / <code>{key}</code> likhein). Bot khud bharega.\n\nMisaal:\n<code>https://site.com/like?uid=&key=&region=pk</code>", WIZ_KB);
}
async function setKeyStart(chatId, uid) {
  await setState(uid, "set_key");
  await send(chatId, "🔑 <b>Set Key</b>\n\nApni <b>API key</b> bhejein (jo unlimited key aapne banayi).\nBot ise har call me <code>key=</code> me khud laga dega.", WIZ_KB);
}
async function showApiCfg(chatId) {
  const url = await getApiUrl(); const key = await getApiKey();
  await send(chatId, "📄 <b>API / Key</b>\n\n🔧 API:\n<code>" + esc(maskUrl(url)) + "</code>\n\n🔑 Key: <code>" + esc(maskKey(key)) + "</code>\n\nBadalna ho to 🔧 Set API / 🔑 Set Key.", LIKE_MENU);
}

// ---------- order wizard (Add UID) ----------
async function orderStart(chatId, uid) {
  const url = await getApiUrl();
  if (!url) return send(chatId, "⚠️ Pehle 🔧 Set API karein (aur 🔑 Set Key). Uske baad UID add karein.", LIKE_MENU);
  await setADraft({ uid: "", target: 0, time: "" });
  await setState(uid, "o_uid");
  await send(chatId, "🤖 <b>Auto Likes (Naya Order)</b>\n\n1) <b>Player UID</b> bhejein (sirf number).", WIZ_KB);
}
async function sendLikeStart(chatId, uid) {
  const url = await getApiUrl();
  if (!url) return send(chatId, "⚠️ Pehle 🔧 Set API karein (aur 🔑 Set Key).", LIKE_MENU);
  await setState(uid, "s_uid");
  await send(chatId, "📤 <b>Send Likes (ek baar)</b>\n\n<b>Player UID</b> bhejein (sirf number). Bas ek baar like lagegi.", WIZ_KB);
}
async function sendLikeDo(chatId, uid, text) {
  const id = String(text).replace(/\s/g, "");
  if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
  await setState(uid, "");
  const orders = await getOrders();
  const today = pkDate(pkNow());
  const o = { id: Date.now(), uid: id, target: null, time: "", owner: String(chatId), createdDate: today, name: "", region: "", startLikes: null, current: null, added: 0, lastDate: today, status: "active", oneShot: true, firstPending: true, firstTries: 0, history: [] };
  orders.push(o); await setOrders(orders);
  await armTick(true);
  try { await Bot.run({ command: "/tick", run_after: 2 }); } catch (e) {}
  await send(chatId, "📤 <b>Send Likes</b>\n🆔 <code>" + esc(id) + "</code>\n\n⏳ Background me like lagayi ja rahi hai. ✅ SENT result <b>1–3 min</b> me khud aa jayega. Intezaar karein.", LIKE_MENU);
}
async function orderText(chatId, uid, st, text) {
  const d = await getADraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }
  if (st === "o_uid") {
    const id = text.replace(/\s/g, "");
    if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
    d.uid = id; await setADraft(d); await setState(uid, "o_target");
    return send(chatId, "2) <b>Target Likes</b>? (jitne total likes player ke karne hain, jaise <code>3000</code>)", WIZ_KB);
  }
  if (st === "o_target") {
    const n = parseInt(String(text).replace(/[^\d]/g, ""), 10);
    if (!(n >= 1)) return send(chatId, "Target number me likhein, jaise <code>3000</code>:", WIZ_KB);
    d.target = n; await setADraft(d); await setState(uid, "o_time");
    return send(chatId, "3) <b>Daily call time</b>? (PK) Jaise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
  }
  if (st === "o_time") {
    const hm = parseTime(text);
    if (!hm) return send(chatId, "Time galat. Aise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
    d.time = hm; await setADraft(d); return orderSave(chatId, uid);
  }
}
function gotData(r) { return !!(r && (r.name || (r.given || 0) > 0 || r.before != null || r.after != null)); }
async function orderSave(chatId, uid) {
  const d = await getADraft(); const orders = await getOrders();
  const today = pkDate(pkNow());
  const o = { id: Date.now(), uid: d.uid, target: d.target, time: d.time, owner: String(chatId), createdDate: today, name: "", region: "", startLikes: null, current: null, added: 0, lastDate: today, status: "active", firstPending: true, firstTries: 0, history: [] };
  orders.push(o); await setADraft(null); await setState(uid, "");
  await setOrders(orders);
  await armTick(true);
  try { await Bot.run({ command: "/tick", run_after: 2 }); } catch (e) {}
  await send(chatId, "✅ <b>Order ban gaya!</b>\n🆔 <code>" + esc(o.uid) + "</code> · 🎯 " + o.target + " · ⏰ " + show12(o.time) + " PK\n\n⏳ Background me player data fetch ho raha hai. 🆕 NEW ORDER + ✅ SENT (naam/region ke saath) <b>1–3 min</b> me khud aa jayega.\n\n(Jaldi dekhna ho to 🧪 Test UID dabao.)", MENU);
}

// ---------- order lists ----------
function orderLine(o, i) {
  const add = o.added || 0;
  const rem = (o.target != null && o.current != null) ? Math.max(0, o.target - o.current) : "—";
  return "<b>Order " + (i + 1) + "</b> " + (o.status === "completed" ? "✅" : "⏳") +
    "\n👤 Player Name: <b>" + esc(o.name || "—") + "</b>" +
    "\n🆔 UID: <code>" + esc(o.uid) + "</code>" +
    "\n🌍 Region: <b>PK</b>" +
    "\n↩️ Starting From: <b>" + (o.startLikes != null ? o.startLikes : "—") + "</b>" +
    "\n❤️ Total Likes: <b>" + (o.current != null ? o.current : "—") + "</b>" +
    "\n➕ Added Likes: <b>" + add + "</b>" +
    "\n📊 Remain Likes: <b>" + rem + "</b>" +
    "\n🎯 Target: <b>" + o.target + "</b>";
}
async function showOrders(chatId) {
  const orders = await getOrders();
  if (!orders.length) return send(chatId, "🆔 Abhi koi order nahi. 🤖 Auto Likes se banayein.", LIKE_MENU);
  let totalAdded = 0; for (let i = 0; i < orders.length; i++) totalAdded += (orders[i].added || 0);
  let body = "🆔 <b>My UIDs</b> (" + orders.length + ")\n🏆 Total added: <b>" + totalAdded + "</b>\n\n" + orders.map(orderLine).join("\n\n━━━━━━━━\n\n");
  await send(chatId, body, LIKE_MENU);
}
function orderHistoryText(o) {
  let t = "📊 <b>" + esc(o.name || "UID " + o.uid) + "</b>\n🆔 <code>" + esc(o.uid) + "</code> · 🌍 " + esc(o.region || "—") +
    "\n🎯 Target: <b>" + o.target + "</b> · ↩️ Start: <b>" + (o.startLikes != null ? o.startLikes : "—") + "</b> · ✅ Ab: <b>" + (o.current != null ? o.current : "—") + "</b>" +
    "\n➕ Total Added: <b>" + (o.added || 0) + "</b> · 📌 " + (o.status === "completed" ? "Completed ✅" : "Active ⏳") +
    "\n⏰ " + show12(o.time) + " PK\n\n<b>Day-wise:</b>\n";
  const h = (o.history || []).slice(-15).reverse();
  if (!h.length) { t += "(abhi koi run nahi)"; return t; }
  for (let i = 0; i < h.length; i++) {
    const e = h[i];
    if (e.ok || e.given) t += "• " + e.date + " → +" + (e.given || 0) + (e.after != null ? " (ab " + e.after + ")" : "") + "\n";
    else t += "• " + e.date + " → ❌ " + esc(e.err || "fail") + "\n";
  }
  return t;
}

// ---------- delete / clear / test ----------
async function delOrder(chatId, idx) {
  const orders = await getOrders();
  if (!(idx >= 0 && idx < orders.length)) return send(chatId, "Galat number.", LIKE_MENU);
  const rem = orders.splice(idx, 1)[0]; await setOrders(orders);
  return send(chatId, "🗑 UID hata di: <code>" + esc(rem.uid) + "</code> (" + esc(rem.name || "—") + ")", LIKE_MENU);
}
async function testOrder(chatId, idx) {
  const orders = await getOrders();
  if (!(idx >= 0 && idx < orders.length)) return send(chatId, "Galat number.", LIKE_MENU);
  const o = orders[idx];
  await send(chatId, "🧪 <code>" + esc(o.uid) + "</code> ko abhi call kar raha hoon... (sirf test, totals nahi badlenge)");
  const url = await buildUrl(o.uid);
  const r = await callRes(url);
  let t = tplSent({ uid: o.uid, name: o.name || r.name, region: o.region || r.region }, r);
  if ((r.given || 0) === 0 && r.raw) t += "\n\n<i>Response (debug):</i>\n<code>" + esc(String(r.raw).slice(0, 400)) + "</code>";
  if (r.err) t += "\n\n⚠️ <code>" + esc(r.err) + "</code>";
  await send(chatId, t, LIKE_MENU);
}

// ---------- Casual API (simple: URL + time + days, likes count) ----------
async function callSimple(url) {
  const r = await callRes(url);
  return { ok: r.ok, likes: r.given || 0, before: r.before, after: r.after, name: r.name, region: r.region, raw: r.raw, err: r.err };
}
function capiResultText(prefix, r) {
  let t;
  if (!r.ok && !(r.likes > 0)) { t = prefix + " ❌ fail"; if (r.err) t += "\nWajah: <code>" + esc(r.err) + "</code>"; }
  else {
    t = prefix + " ✅\n👍 Likes add hue: <b>" + (r.likes || 0) + "</b>";
    if (r.name) t += "\n🎮 " + esc(r.name);
    if (r.before != null && r.after != null) t += "\n📈 " + r.before + " → " + r.after;
  }
  if (r.raw) t += "\n\n<i>Poora response:</i>\n<code>" + esc(String(r.raw).slice(0, 600)) + "</code>";
  return t;
}
function capiLine(c, i, today) {
  let aaj = 0; const h = c.history || []; for (let k = 0; k < h.length; k++) if (h[k].date === today) aaj += (h[k].likes || 0);
  return "<b>" + (i + 1) + ".</b> " + esc(c.name || ("API " + (i + 1))) + "\n   ⏰ " + show12(c.time) + " PK · " + c.days + " din baaqi\n   👍 Aaj: " + aaj + " · Total: " + (c.total || 0);
}
async function capiMenu(chatId) {
  const capis = await getCapis();
  await send(chatId, "🔗 <b>Casual API</b>\n\nKul: <b>" + capis.length + "</b>\n\nKoi bhi API URL + time + din. Us time daily call ho ke likes count hote hain.\n\n➕ Add API · 📋 All APIs · 📊 API Result · 🧪 Test API · 🗑 Delete · 🧹 Clear", CAPI_MENU);
}
async function showCapis(chatId) {
  const capis = await getCapis(); const today = pkDate(pkNow());
  if (!capis.length) return send(chatId, "🔗 Koi casual API nahi. ➕ Add API se banayein.", CAPI_MENU);
  let tot = 0; for (let i = 0; i < capis.length; i++) tot += (capis[i].total || 0);
  let body = "🔗 <b>Casual APIs</b> (" + capis.length + ")\n🏆 <b>All-time total likes: " + tot + "</b>\n\n" + capis.map(function (c, i) { return capiLine(c, i, today); }).join("\n\n");
  await send(chatId, body, CAPI_MENU);
}
async function capiStart(chatId, uid) {
  await setADraft({ kind: "capi", url: "", time: "", days: 1 });
  await setState(uid, "c_url");
  await send(chatId, "➕ <b>Add Casual API</b>\n\n1) <b>API URL</b> bhejein (poori).\n⚠️ Agar is URL me koi aisi cheez hai jo preview par chal jaye, to sensitive hissa khaali chhorein.", WIZ_KB);
}
async function capiText(chatId, uid, st, text) {
  const d = await getADraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }
  if (st === "c_url") {
    const u = text.replace(/\s/g, "");
    if (!/^https?:\/\//i.test(u)) return send(chatId, "URL <code>http</code> se shuru honi chahiye. Dobara bhejein:", WIZ_KB);
    d.url = u; await setADraft(d); await setState(uid, "c_time");
    return send(chatId, "2) <b>Kitne baje</b>? (PK) Jaise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
  }
  if (st === "c_time") {
    const hm = parseTime(text);
    if (!hm) return send(chatId, "Time galat. Aise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
    d.time = hm; await setADraft(d); await setState(uid, "c_days");
    return send(chatId, "3) <b>Kitne din</b>? Number, jaise <code>1</code> ya <code>10</code>.", WIZ_KB);
  }
  if (st === "c_days") {
    const n = parseInt(String(text).replace(/[^\d]/g, ""), 10);
    if (!(n >= 1)) return send(chatId, "Kitne din? Number likhein:", WIZ_KB);
    d.days = n; await setADraft(d); return capiSave(chatId, uid);
  }
}
async function capiSave(chatId, uid) {
  const d = await getADraft(); const capis = await getCapis();
  const c = { id: Date.now(), url: d.url, time: d.time, days: d.days, lastDate: firstFireDate(d.time), owner: String(chatId), total: 0, history: [], name: "API " + (capis.length + 1) };
  capis.push(c); await setCapis(capis); await setADraft(null); await setState(uid, "");
  await armTick(true);
  await send(chatId, "✅ <b>Casual API save!</b>\n⏰ " + show12(c.time) + " PK · " + c.days + " din\n\n<b>Abhi call nahi ki.</b> Time par khud chalegi. (Abhi aazmane ke liye 🧪 Test API.)", MENU);
}
async function testCapi(chatId, idx) {
  const capis = await getCapis();
  if (!(idx >= 0 && idx < capis.length)) return send(chatId, "Galat number.", CAPI_MENU);
  const c = capis[idx];
  await send(chatId, "🧪 " + esc(c.name || "API") + " ko abhi call kar raha hoon... (test, total nahi badlega)");
  const r = await callSimple(c.url);
  await send(chatId, capiResultText("🧪 Test — " + esc(c.name || "API"), r), CAPI_MENU);
}
async function delCapi(chatId, idx) {
  const capis = await getCapis();
  if (!(idx >= 0 && idx < capis.length)) return send(chatId, "Galat number.", CAPI_MENU);
  const rem = capis.splice(idx, 1)[0]; await setCapis(capis);
  return send(chatId, "🗑 API hata di: " + esc(rem.name || "API") + " (" + show12(rem.time) + ")", CAPI_MENU);
}

// ---------- Message Schedules (purana system, waisa hi) ----------
function schedLine(s, i) {
  return "<b>" + (i + 1) + ".</b> → <code>" + esc(s.target) + "</code>\n   ⏰ " + show12(s.time) + " PK · " + s.msgs.length + " msg · " + s.days + " din baaqi";
}
async function wizStart(chatId, uid) {
  await setDraft({ target: "", time: "", msgs: [], days: 1 });
  await setState(uid, "w_target");
  await send(chatId, "➕ <b>Naya Message Schedule</b>\n\n1) <b>Chat ID</b> bhejein — banda / bot / group / channel.\n(Group aksar <code>-100...</code> se.)", WIZ_KB);
}
async function wizText(chatId, uid, st, text) {
  const d = await getDraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }
  if (st === "w_target") {
    const id = text.replace(/\s/g, "");
    if (!/^-?\d+$/.test(id)) return send(chatId, "Chat ID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
    d.target = id; await setDraft(d); await setState(uid, "w_msgs");
    return send(chatId, "2) Ab <b>message</b> bhejein (ek ek kar ke). Sab ho jaye to <b>✅ Done</b>.", MSG_KB);
  }
  if (st === "w_msgs") {
    if (d.msgs.length >= MAX_MSGS) return send(chatId, "Bas, max " + MAX_MSGS + ". ✅ Done dabayein.", MSG_KB);
    d.msgs.push(text); await setDraft(d);
    return send(chatId, "✅ Message " + d.msgs.length + " add hua. Aur bhejein ya <b>✅ Done</b>.", MSG_KB);
  }
  if (st === "w_time") {
    const hm = parseTime(text);
    if (!hm) return send(chatId, "Time galat. Aise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
    d.time = hm; await setDraft(d); await setState(uid, "w_days");
    return send(chatId, "4) <b>Kitne din</b>? Number, jaise <code>1</code> ya <code>7</code>.", WIZ_KB);
  }
  if (st === "w_days") {
    const n = parseInt(text.trim(), 10);
    if (!(n >= 1)) return send(chatId, "Kitne din? Number likhein:", WIZ_KB);
    d.days = n; await setDraft(d); return wizSave(chatId, uid);
  }
}
async function wizDone(chatId, uid) {
  const st = await getState(uid);
  if (st !== "w_msgs") return;
  const d = await getDraft();
  if (!d || !d.msgs.length) return send(chatId, "Kam se kam 1 message bhejein.", MSG_KB);
  await setState(uid, "w_time");
  return send(chatId, "3) <b>Kitne baje</b>? (PK) Jaise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
}
async function wizSave(chatId, uid) {
  const d = await getDraft(); const scheds = await getScheds();
  d.id = Date.now(); d.lastDate = firstFireDate(d.time); d.owner = String(chatId);
  scheds.push(d); await setScheds(scheds); await setDraft(null); await setState(uid, "");
  await armTick(true);
  await send(chatId, "✅ <b>Message schedule ban gaya!</b>\n\n" + schedLine(d, scheds.length - 1) + "\n\n🧪 Test se abhi aazma sakte hain.", MENU);
}
async function sendBatch(s) {
  let ok = 0, fail = 0, lastErr = "";
  for (let j = 0; j < s.msgs.length; j++) {
    try {
      const r = await Api.sendMessage({ chat_id: s.target, text: s.msgs[j] });
      if (r && r.ok === false) { fail++; lastErr = String(r.description || "fail").slice(0, 150); } else ok++;
    } catch (e) { fail++; lastErr = String((e && e.message) || e).slice(0, 150); }
  }
  return { ok: ok, fail: fail, lastErr: lastErr };
}
async function showScheds(chatId) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "📋 Koi message schedule nahi. ➕ Add Schedule se banayein.", SCHED_MENU);
  const body = "📋 <b>Messages</b> (" + scheds.length + ")\n\n" + scheds.map(schedLine).join("\n\n") + "\n\n🗑 Delete One · 🧹 Clear All";
  await send(chatId, body, SCHED_MENU);
}
async function testNow(chatId, uid, idx) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "Koi message schedule nahi.", SCHED_MENU);
  if (!(idx >= 0 && idx < scheds.length)) {
    if (scheds.length === 1) idx = 0;
    else { await setState(uid, "test_pick"); return send(chatId, "Kaunsa test? Number (1 se " + scheds.length + "):\n\n" + scheds.map(schedLine).join("\n\n"), SCHED_MENU); }
  }
  const s = scheds[idx];
  await send(chatId, "🧪 Test: <code>" + esc(s.target) + "</code> ko bhej raha hoon...");
  const r = await sendBatch(s);
  if (r.fail === 0) return send(chatId, "✅ Test kamyab! " + r.ok + " message chale gaye. 👍", SCHED_MENU);
  return send(chatId, "❌ Test fail. ✔ " + r.ok + " · ✖ " + r.fail + "\nWajah: <code>" + esc(r.lastErr) + "</code>\nAksar: bot us chat mein add nahi, ya ID galat.", SCHED_MENU);
}
async function delSched(chatId, idx) {
  const scheds = await getScheds();
  if (!(idx >= 0 && idx < scheds.length)) return send(chatId, "Galat number.", SCHED_MENU);
  const rem = scheds.splice(idx, 1)[0]; await setScheds(scheds);
  return send(chatId, "🗑 Hata diya: <code>" + esc(rem.target) + "</code> @ " + show12(rem.time), SCHED_MENU);
}

// ---------- self-tick ----------
async function hasActive() {
  const s = await getScheds(); for (let i = 0; i < s.length; i++) if ((s[i].days || 0) > 0) return true;
  const a = await getOrders(); for (let i = 0; i < a.length; i++) if (a[i].status !== "completed") return true;
  const c = await getCapis(); for (let i = 0; i < c.length; i++) if ((c[i].days || 0) > 0) return true;
  return false;
}
async function armTick(force) {
  if (!(await hasActive())) return;
  const now = Date.now(); const last = (await db.bot.get("lastTick", 0)) || 0;
  if (!force && now - last < 90000) return;
  await db.bot.set("lastTick", now);
  try { await Bot.run({ command: "/tick", run_after: 60 }); } catch (e) {}
}

// ---------- tick: messages + orders ----------
async function tick() {
  await db.bot.set("lastTick", Date.now());
  if (await hasActive()) { try { await Bot.run({ command: "/tick", run_after: 60 }); } catch (e) {} }
  const d = pkNow(); const hm = pkHM(d); const today = pkDate(d);

  // messages
  const scheds = await getScheds(); let ch = false;
  for (let i = 0; i < scheds.length; i++) {
    const s = scheds[i];
    if ((s.days || 0) <= 0) continue;
    if (s.lastDate !== today && hmMin(hm) >= hmMin(s.time)) {
      s.lastDate = today; s.days = (s.days || 1) - 1; ch = true; await setScheds(scheds);
      const r = await sendBatch(s);
      if (s.owner) {
        const note = r.fail === 0 ? "✅ Msg bheja: <code>" + esc(s.target) + "</code> @ " + show12(hm) + " (" + s.days + " din baaqi)"
          : "⚠️ Msg <code>" + esc(s.target) + "</code> — ✔" + r.ok + " ✖" + r.fail + "\n" + esc(r.lastErr);
        await notify(s.owner, note);
      }
    }
  }
  if (ch) await setScheds(scheds);

  // orders: pending calls (pehli call + daily) chhoti call + retry se poll
  const orders = await getOrders(); let och = false;
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    if (!o.firstPending && !o.pending && o.lastDate !== today && hmMin(hm) >= hmMin(o.time)) {
      o.lastDate = today; o.pending = true; o.pendingTries = 0; och = true;
    }
  }
  const nowMs = Date.now();
  const due = [];
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    if (o.inFlight && (nowMs - o.inFlight) < 200000) continue;
    if (o.firstPending && (o.firstTries || 0) < MAX_TRIES) { o.inFlight = nowMs; due.push({ o: o, first: true }); }
    else if (o.pending && (o.pendingTries || 0) < MAX_TRIES) { o.inFlight = nowMs; due.push({ o: o, first: false }); }
  }
  if (och || due.length) await setOrders(orders);
  if (due.length) {
    await Promise.all(due.map(async function (d2) {
      const o = d2.o; const r = await runOrder(o, today);
      o.inFlight = 0;
      if (d2.first) o.firstTries = (o.firstTries || 0) + 1; else o.pendingTries = (o.pendingTries || 0) + 1;
      if (gotData(r)) {
        o.firstPending = false; o.pending = false;
        if (o.oneShot) { if (o.owner) await notify(o.owner, tplSent(o, r)); o.remove = true; return; }
        if (o.owner) { if (d2.first) await notify(o.owner, tplNewOrder(o)); await notify(o.owner, tplSent(o, r)); }
        if (isComplete(o)) { o.status = "completed"; if (o.owner) await notify(o.owner, tplCompleted(o)); }
      } else {
        const tries = d2.first ? o.firstTries : o.pendingTries;
        if (tries >= MAX_TRIES) { o.firstPending = false; o.pending = false; if (o.oneShot) { o.remove = true; } if (o.owner) await notify(o.owner, "⚠️ UID <code>" + esc(o.uid) + "</code>: data nahi aaya (API / Key / UID check karein). 🧪 Test API se dekhein."); }
      }
    }));
    const left = orders.filter(function (o) { return !o.remove; });
    await setOrders(left);
  }

  // casual APIs (same time waale sab ek SAATH)
  const capis = await getCapis(); const cdue = [];
  for (let i = 0; i < capis.length; i++) {
    const c = capis[i];
    if ((c.days || 0) <= 0) continue;
    if (c.lastDate !== today && hmMin(hm) >= hmMin(c.time)) { c.lastDate = today; c.days = (c.days || 1) - 1; cdue.push(c); }
  }
  if (cdue.length) {
    await setCapis(capis);
    await Promise.all(cdue.map(async function (c) {
      const r = await callSimple(c.url);
      c.history = c.history || [];
      c.history.push({ date: today, likes: r.likes || 0, ok: r.ok, err: r.err });
      if (c.history.length > MAX_HIST) c.history = c.history.slice(-MAX_HIST);
      c.total = (c.total || 0) + (r.likes || 0);
      if (c.owner) await notify(c.owner, capiResultText("🔗 " + esc(c.name || "API") + " @ " + show12(hm) + " (" + c.days + " din baaqi)", r));
    }));
    await setCapis(capis);
  }
}

// ---------- entry handlers ----------
async function onStart(chatId, uid) { await setState(uid, ""); await armTick(); await panel(chatId); }
async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;
  if (text === B_CANCEL) { await setDraft(null); await setADraft(null); await setState(uid, ""); return send(chatId, "✖️ Cancel.", MENU); }
  if (text === B_BACK) { await setState(uid, ""); return panel(chatId); }
  if (text === B_SCHEDMENU) { await setState(uid, ""); return schedMenu(chatId); }
  if (text === B_LIKEMENU) { await setState(uid, ""); return likeMenu(chatId); }
  if (text === B_CAPIMENU) { await setState(uid, ""); return capiMenu(chatId); }
  if (text === B_DONE) return wizDone(chatId, uid);
  if (text === B_ADD) return wizStart(chatId, uid);
  if (text === B_MSGS) { await setState(uid, ""); return showScheds(chatId); }
  if (text === B_TEST) { await setState(uid, ""); return testNow(chatId, uid, -1); }
  if (text === B_DEL) {
    const scheds = await getScheds();
    if (!scheds.length) return send(chatId, "Koi message schedule nahi.", SCHED_MENU);
    if (scheds.length === 1) return delSched(chatId, 0);
    await setState(uid, "del_pick");
    return send(chatId, "🗑 Kaunsa number? (1 se " + scheds.length + ")\n\n" + scheds.map(schedLine).join("\n\n"), SCHED_MENU);
  }
  if (text === B_CLEAR) { await setScheds([]); return send(chatId, "🧹 Saare message schedules hata diye.", SCHED_MENU); }
  // Likes system
  if (text === B_AUTOLIKE) return orderStart(chatId, uid);
  if (text === B_SENDLIKE) return sendLikeStart(chatId, uid);
  if (text === B_SETAPI) return setApiStart(chatId, uid);
  if (text === B_SETKEY) return setKeyStart(chatId, uid);
  if (text === B_SHOWAPI) { await setState(uid, ""); return showApiCfg(chatId); }
  if (text === B_UIDS) { await setState(uid, ""); return showOrders(chatId); }
  if (text === B_TESTUID) {
    const orders = await getOrders();
    if (!orders.length) return send(chatId, "Koi UID nahi.", LIKE_MENU);
    if (orders.length === 1) return testOrder(chatId, 0);
    await setState(uid, "o_test_pick");
    return send(chatId, "🧪 Kaunsi UID test karun? Number (1 se " + orders.length + "):\n\n" + orders.map(orderLine).join("\n\n"), LIKE_MENU);
  }
  if (text === B_DELUID) {
    const orders = await getOrders();
    if (!orders.length) return send(chatId, "Koi UID nahi.", LIKE_MENU);
    if (orders.length === 1) return delOrder(chatId, 0);
    await setState(uid, "o_del_pick");
    return send(chatId, "🗑 Kaunsi UID hatani? Number (1 se " + orders.length + "):\n\n" + orders.map(orderLine).join("\n\n"), LIKE_MENU);
  }
  if (text === B_CLEARUID) { await setOrders([]); return send(chatId, "🧹 Saari UIDs hata di.", LIKE_MENU); }
  // Casual API
  if (text === B_CADD) return capiStart(chatId, uid);
  if (text === B_CLIST) { await setState(uid, ""); return showCapis(chatId); }
  if (text === B_CRES) {
    const capis = await getCapis(); const today = pkDate(pkNow());
    if (!capis.length) return send(chatId, "Koi casual API nahi.", CAPI_MENU);
    let tot = 0; for (let i = 0; i < capis.length; i++) tot += (capis[i].total || 0);
    let body = "📊 <b>Casual API Results</b>\n🏆 Total: <b>" + tot + "</b>\n\n" + capis.map(function (c, i) { return capiLine(c, i, today); }).join("\n\n");
    return send(chatId, body, CAPI_MENU);
  }
  if (text === B_CTEST) {
    const capis = await getCapis();
    if (!capis.length) return send(chatId, "Koi casual API nahi.", CAPI_MENU);
    if (capis.length === 1) return testCapi(chatId, 0);
    await setState(uid, "c_test_pick");
    const today = pkDate(pkNow());
    return send(chatId, "🧪 Kaunsi API test karun? Number (1 se " + capis.length + "):\n\n" + capis.map(function (c, i) { return capiLine(c, i, today); }).join("\n\n"), CAPI_MENU);
  }
  if (text === B_CDEL) {
    const capis = await getCapis();
    if (!capis.length) return send(chatId, "Koi casual API nahi.", CAPI_MENU);
    if (capis.length === 1) return delCapi(chatId, 0);
    await setState(uid, "c_del_pick");
    const today = pkDate(pkNow());
    return send(chatId, "🗑 Kaunsi API hatani? Number (1 se " + capis.length + "):\n\n" + capis.map(function (c, i) { return capiLine(c, i, today); }).join("\n\n"), CAPI_MENU);
  }
  if (text === B_CCLEAR) { await setCapis([]); return send(chatId, "🧹 Saari casual APIs hata di.", CAPI_MENU); }

  const st = await getState(uid);
  if (st === "set_api") { await setApiUrl(text.replace(/\s/g, "")); await setState(uid, ""); return send(chatId, "✅ API set ho gayi.\n<code>" + esc(maskUrl(text.replace(/\s/g, ""))) + "</code>\n\nAb 🔑 Set Key karein (agar ki hai).", LIKE_MENU); }
  if (st === "set_key") { await setApiKey(text.trim()); await setState(uid, ""); return send(chatId, "✅ Key set ho gayi: <code>" + esc(maskKey(text.trim())) + "</code>\n\nAb 🤖 Auto Likes ya 📤 Send Likes use karein.", LIKE_MENU); }
  if (st.indexOf("w_") === 0) return wizText(chatId, uid, st, text);
  if (st === "s_uid") return sendLikeDo(chatId, uid, text);
  if (st === "o_uid" || st === "o_target" || st === "o_time") return orderText(chatId, uid, st, text);
  if (st === "c_url" || st === "c_time" || st === "c_days") return capiText(chatId, uid, st, text);
  if (st === "c_test_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return testCapi(chatId, parseInt(text, 10) - 1); }
  if (st === "c_del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delCapi(chatId, parseInt(text, 10) - 1); }
  if (st === "test_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return testNow(chatId, uid, parseInt(text, 10) - 1); }
  if (st === "del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delSched(chatId, parseInt(text, 10) - 1); }
  if (st === "o_del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delOrder(chatId, parseInt(text, 10) - 1); }
  if (st === "o_test_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return testOrder(chatId, parseInt(text, 10) - 1); }
  if (text.charAt(0) === "/") {
    const parts = text.split(/\s+/);
    const cmd = parts[0].slice(1).split("@")[0].toLowerCase();
    if (cmd === "start") { await setState(uid, ""); return panel(chatId); }
    if (cmd === "url") {
      let out = "";
      try {
        if (typeof Webhook !== "undefined" && Webhook.getGlobalUrl) out = "✅ CRON URL (cron-job.org mein, har 1 min):\n\n" + Webhook.getGlobalUrl("tick");
        else out = "❌ Webhook object nahi mila (typeof = " + (typeof Webhook) + ").";
      } catch (e) { out = "⚠️ Error: " + (e && e.message); }
      return send(chatId, out);
    }
    if (cmd === "msgs" || cmd === "list") return showScheds(chatId);
    if (cmd === "uids" || cmd === "orders") return showOrders(chatId);
    return panel(chatId);
  }
  return;
}

// ---------- dispatch ----------
const _text = (msg && msg.text) || "";
const _uid = user && user.id;
try {
  if (/^\/tick(@\S+)?(\s|$)/i.test(_text)) {
    await tick();
  } else if (!isOwner(_uid)) {
  } else if (/^\/start(@\S+)?(\s|$)/i.test(_text)) {
    await onStart(chat.id, _uid);
  } else {
    await onText(chat.id, _uid, _text);
    await armTick();
  }
} catch (e) {
  try { if (isOwner(_uid)) await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) }); } catch (e2) {}
}
