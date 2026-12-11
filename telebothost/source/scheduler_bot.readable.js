// LEGEND CHEATS - Profile Likes Bot. TeleBotHost command: *   (sirf OWNERS; /tick har minute chalayein)
const OWNERS = ["7960731102", "7267155725"];
const VER = "LC v26";
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 20000;
const POLL_CALL_TIMEOUT = 4000;        // har short call ka timeout
const LIVE_BUDGET_MS = 11000;          // UID dete hi live poll (kill limit se kaafi neeche — safe)
const TICK_BUDGET_MS = 12000;          // ek tick me poll burst (kill limit ke andar)
const FIRST_DEADLINE_MS = 12 * 60000;  // pehli fetch itni der tak try (phir ruk jao)
const DAILY_DEADLINE_MS = 10 * 60000;  // rozana call itni der tak try
const SELF_ARM_FAST = 10;              // active fetch hote waqt (sec) — jaldi reply
const SELF_ARM_SLOW = 60;              // sirf daily wait
const MAX_TRIES = 3;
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

// ---------- buttons / menu (sirf Profile Likes) ----------
const B_SENDLIKE = "📤 Send Likes", B_AUTOLIKE = "🤖 Auto Likes", B_UIDS = "🆔 My UIDs", B_TESTAPI = "🧪 Test API";
const B_SETAPI = "🔧 Set API", B_SETKEY = "🔑 Set Key", B_SHOWAPI = "📄 View API/Key";
const B_DELUID = "🗑 Delete UID", B_CLEARUID = "🧹 Clear All", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_SENDLIKE }], [{ text: B_AUTOLIKE }], [{ text: B_UIDS }], [{ text: B_TESTAPI }], [{ text: B_DELUID }, { text: B_CLEARUID }], [{ text: B_SETAPI }, { text: B_SETKEY }], [{ text: B_SHOWAPI }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };

// ---------- storage ----------
async function getOrders() { return (await db.bot.get("orders", [])) || []; }
async function setOrders(a) { await db.bot.set("orders", a); }
async function getApiUrl() { return (await db.bot.get("apiUrl", "")) || ""; }
async function setApiUrl(v) { await db.bot.set("apiUrl", v); }
async function getApiKey() { return (await db.bot.get("apiKey", "")) || ""; }
async function setApiKey(v) { await db.bot.set("apiKey", v); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getADraft() { return (await db.bot.get("adraft", null)); }
async function setADraft(d) { await db.bot.set("adraft", d); }

// ---------- url + response parse ----------
function setParam(url, names, val) {
  for (let i = 0; i < names.length; i++) { const re = new RegExp("([?&]" + names[i] + "=)[^&#]*", "i"); if (re.test(url)) return url.replace(re, "$1" + encodeURIComponent(val)); }
  return url + (url.indexOf("?") === -1 ? "?" : "&") + names[0] + "=" + encodeURIComponent(val);
}
async function buildUrl(uid) {
  let u = await getApiUrl(); const key = await getApiKey();
  u = u.replace(/\{uid\}/gi, encodeURIComponent(uid)).replace(/\{key\}/gi, encodeURIComponent(key));
  u = setParam(u, ["uid", "player_id", "playerid", "player", "id"], uid);
  if (key) u = setParam(u, ["key", "apikey", "api_key", "token"], key);
  u = setParam(u, ["region"], "pk"); // region hamesha PK
  return u;
}
function maskUrl(u) { u = String(u || ""); return u ? (u.length > 60 ? u.slice(0, 57) + "..." : u) : "— (set nahi)"; }
function maskKey(k) { k = String(k || ""); if (!k) return "— (set nahi)"; return k.length <= 4 ? "****" : k.slice(0, 2) + "****" + k.slice(-2); }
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
const GIVEN_KEYS = ["given", "likesgiven", "givenlikes", "likesadded", "addedlikes", "likegiven", "added", "gained", "likes", "likesgivenbyapi", "likesgiven", "totallikesgiven", "likesgivenbybot"];
const BEFORE_KEYS = ["before", "likesbefore", "beforelikes", "likesbeforecommand", "beforecommand", "likebefore"];
const AFTER_KEYS = ["after", "likesafter", "afterlikes", "likesaftercommand", "aftercommand", "likeafter"];
const NAME_KEYS = ["name", "playername", "playernickname", "nickname", "nick"];
const REGION_KEYS = ["region", "country", "countrycode", "countryname"];
function timeoutAfter(ms) { return new Promise(function (res) { setTimeout(function () { res({ __timeout: true }); }, ms); }); }
async function callRes(url, timeout) {
  const tmo = timeout || HTTP_TIMEOUT;
  try {
    // HARD timer: agar HTTP.get hang bhi ho jaye to race (tmo+1s) par bot aage badh jata hai — command kabhi kill-limit tak nahi rukta.
    const res = await Promise.race([HTTP.get(url, { timeout: tmo }), timeoutAfter(tmo + 1000)]);
    if (res && res.__timeout) return { ok: false, given: 0, err: "timeout (" + tmo + "ms) — API ne time par jawab nahi diya" };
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
function targetAdd(o) { return (o.startLikes != null) ? (o.startLikes + o.target) : o.target; } // Target Likes = before + ordered(add)
function tplNewOrder(o) {
  return "𝐋𝐄𝐆𝐄𝐍𝐃 𝐂𝐇𝐄𝐀𝐓𝐒 : 𝐋𝐈𝐊𝐄𝐒\n\n🆕 𝗡𝗘𝗪 𝗢𝗥𝗗𝗘𝗥 𝗖𝗥𝗘𝗔𝗧𝗘𝗗! ✅\n\n━━━━━━━━━━━━━━━━━━\n\n👤 𝗣𝗹𝗮𝘆𝗲𝗿 𝗡𝗮𝗺𝗲: \"" + esc(o.name || "—") + "\"\n\n🆔 𝗣𝗹𝗮𝘆𝗲𝗿 𝗨𝗜𝗗: \"" + esc(o.uid) + "\"\n\n🌍 𝗥𝗲𝗴𝗶𝗼𝗻: \"" + esc(o.region || "—") + "\"\n\n↩️ 𝗢𝗿𝗱𝗲𝗿 𝗦𝘁𝗮𝗿𝘁𝗲𝗱 𝗙𝗿𝗼𝗺: \"" + (o.startLikes != null ? o.startLikes : "—") + " Likes\"\n\n🎯 𝗢𝗿𝗱𝗲𝗿 𝗧𝗮𝗿𝗴𝗲𝘁: \"" + o.target + "\"\n\n🏆 𝗧𝗮𝗿𝗴𝗲𝘁 𝗟𝗶𝗸𝗲𝘀: \"" + targetAdd(o) + "\"\n\n📌 𝗦𝘁𝗮𝘁𝘂𝘀: \"New Order Created ✅\"\n\n━━━━━━━━━━━━━━━━━━\n\n⚙️ 𝗦𝗲𝗿𝘃𝗲𝗿: \"" + SERVER + "\"\n\n📞 𝗔𝗱𝗺𝗶𝗻 𝗖𝗼𝗻𝘁𝗮𝗰𝘁:\n\n👉🏻 " + ADMIN_WA;
}
function tplCompleted(o) {
  const add = o.added || 0;
  const extra = (o.target != null && (o.added || 0) > o.target) ? ((o.added || 0) - o.target) : 0;
  let t = "𝐋𝐄𝐆𝐄𝐍𝐃 𝐂𝐇𝐄𝐀𝐓𝐒 : 𝐋𝐈𝐊𝐄𝐒\n\n🎉 𝗢𝗥𝗗𝗘𝗥 𝗖𝗢𝗠𝗣𝗟𝗘𝗧𝗘𝗗 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬! ✅\n\n━━━━━━━━━━━━━━━━━━\n\n👤 𝗣𝗹𝗮𝘆𝗲𝗿 𝗡𝗮𝗺𝗲: \"" + esc(o.name || "—") + "\"\n🆔 𝗣𝗹𝗮𝘆𝗲𝗿 𝗨𝗜𝗗: \"" + esc(o.uid) + "\"\n🌍 𝗥𝗲𝗴𝗶𝗼𝗻: \"" + esc(o.region || "—") + "\"\n↩️ 𝗢𝗿𝗱𝗲𝗿 𝗦𝘁𝗮𝗿𝘁𝗲𝗱 𝗙𝗿𝗼𝗺: \"" + (o.startLikes != null ? o.startLikes : "—") + " Likes\"\n🎯 𝗢𝗿𝗱𝗲𝗿 𝗧𝗮𝗿𝗴𝗲𝘁: \"" + o.target + "\"\n🏆 𝗧𝗮𝗿𝗴𝗲𝘁 𝗟𝗶𝗸𝗲𝘀: \"" + targetAdd(o) + "\"\n↪️ 𝗙𝗶𝗻𝗮𝗹 𝗟𝗶𝗸𝗲𝘀: \"" + (o.current != null ? o.current : "—") + "\"\n❤️ 𝗧𝗼𝘁𝗮𝗹 𝗟𝗶𝗸𝗲𝘀 𝗔𝗱𝗱𝗲𝗱: \"+" + add + "\"\n🎁 𝗘𝘅𝘁𝗿𝗮 𝗟𝗶𝗸𝗲𝘀: \"" + extra + "\"\n📌 𝗦𝘁𝗮𝘁𝘂𝘀: \"Completed Successfully ✅\"\n\n━━━━━━━━━━━━━━━━━━\n\n";
  if (extra > 0) t += "🔥 𝗘𝗫𝗧𝗥𝗔 𝗕𝗢𝗡𝗨𝗦 𝗟𝗜𝗞𝗘𝗦 𝗗𝗘𝗟𝗜𝗩𝗘𝗥𝗘𝗗! 🔥\n\n";
  t += "📞 𝗔𝗱𝗺𝗶𝗻 𝗖𝗼𝗻𝘁𝗮𝗰𝘁:\n\n👉🏻 " + ADMIN_WA;
  return t;
}
function isComplete(o) { return (o.target != null && (o.added || 0) >= o.target); }
function gotData(r) { return !!(r && ((r.given || 0) > 0 || (r.before != null && r.after != null))); } // name akela kaafi nahi — likes ke numbers chahiye

// ---------- order run ----------
function applyResult(o, r, today) {
  o.history = o.history || [];
  o.history.push({ date: today, given: r.given || 0, before: r.before, after: r.after, ok: r.ok, err: r.err });
  if (o.history.length > MAX_HIST) o.history = o.history.slice(-MAX_HIST);
  if (r.name) o.name = r.name;
  if (r.region) o.region = r.region;
  if (o.startLikes == null) o.startLikes = (r.before != null ? r.before : (r.after != null ? (r.after - (r.given || 0)) : null));
  if (r.after != null) o.current = r.after; else o.current = numOr(o.current, numOr(o.startLikes, 0)) + (r.given || 0);
  o.added = (o.added || 0) + (r.given || 0);
}
// progress % (jaise API "40%" bheje) nikaalo
function progressPct(r) {
  if (!r) return null;
  const s = String(r.raw || "");
  const m = s.match(/(\d{1,3})\s*%/);
  if (m) { const n = parseInt(m[1], 10); if (n >= 0 && n <= 100) return n; }
  return null;
}
async function editMsg(chatId, mid, text) {
  if (!mid) return;
  try { await Api.editMessageText({ chat_id: chatId, message_id: mid, text: text, parse_mode: "HTML", disable_web_page_preview: true }); } catch (e) {}
}
// FINAL delivery — pehle edit try karo; na ho paye (mid galat/null) to naya message bhej do. Reply HAMESHA.
async function editOrSend(chatId, mid, text) {
  if (mid) {
    try { const r = await Api.editMessageText({ chat_id: chatId, message_id: mid, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  }
  await notify(chatId, text);
}
// ek "budget" ke andar short calls karke poll; data aate hi return. onPct = progress callback.
async function pollBurst(uid, budget, onPct) {
  const url = await buildUrl(uid);
  const start = Date.now(); let last = null; let pct = null;
  while (Date.now() - start < budget) {
    const r = await callRes(url, POLL_CALL_TIMEOUT);
    last = r;
    if (gotData(r)) return { got: true, r: r, pct: pct };
    const p = progressPct(r);
    if (p != null) { pct = p; if (onPct) { try { await onPct(p); } catch (e) {} } }
  }
  return { got: false, r: last, pct: pct };
}
// LIVE: UID dete hi wahin ruk ke poll karo, progress dikhao, data aate hi return
async function liveFetch(chatId, uid) {
  const mid = await send(chatId, "🔄 <b>" + esc(uid) + "</b> ka data fetch ho raha hai...");
  const pr = await pollBurst(uid, LIVE_BUDGET_MS, async function (p) { await editMsg(chatId, mid, "🔄 <b>" + esc(uid) + "</b> fetch ho raha hai... <b>" + p + "%</b>"); });
  if (pr.got) { await editMsg(chatId, mid, "✅ <b>" + esc(uid) + "</b> ka data mil gaya!"); return { ok: true, r: pr.r, mid: mid, pct: pr.pct }; }
  return { ok: false, r: pr.r, mid: mid, pct: pr.pct };
}

// ---------- panel ----------
async function panel(chatId) {
  const orders = await getOrders(); const url = await getApiUrl(); const key = await getApiKey();
  const active = orders.filter(function (o) { return o.status !== "completed"; }).length;
  const apiOk = url ? "✅" : "❌"; const keyOk = key ? "✅" : "⚪";
  let body = "👑 <b>LEGEND CHEATS</b> <i>(" + VER + ")</i>\n<i>Owner · Atif Raza</i>\n\n" +
    "Abhi Pakistan time: <b>" + show12(pkHM(pkNow())) + "</b>\n" +
    "🔧 API: " + apiOk + "   🔑 Key: " + keyOk + "   🆔 Orders: <b>" + orders.length + "</b> (active " + active + ")\n\n" +
    "📤 <b>Send Likes</b> — ek baar UID par like\n🤖 <b>Auto Likes</b> — rozana call jab tak target poora\n🆔 <b>My UIDs</b> · 🧪 <b>Test API</b>\n\n<i>(🔧 API / 🔑 Key sabse neeche)</i>";
  await send(chatId, body, MENU);
}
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
  await send(chatId, "📄 <b>API / Key</b>\n\n🔧 API:\n<code>" + esc(maskUrl(url)) + "</code>\n\n🔑 Key: <code>" + esc(maskKey(key)) + "</code>\n\nBadalna ho to 🔧 Set API / 🔑 Set Key.", MENU);
}

// ---------- Test API (UID maang ke ek call) ----------
async function testApiStart(chatId, uid) {
  const url = await getApiUrl();
  if (!url) return send(chatId, "⚠️ Pehle 🔧 Set API karein (aur 🔑 Set Key).", MENU);
  await setState(uid, "t_uid");
  await send(chatId, "🧪 <b>Test API</b>\n\nJis <b>UID</b> par API test karni hai wo bhejein (sirf number). Sirf test — koi order save nahi hoga.", WIZ_KB);
}
async function testApiDo(chatId, uid, text) {
  const id = String(text).replace(/\s/g, "");
  if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
  await setState(uid, "");
  await send(chatId, "🧪 <code>" + esc(id) + "</code> par API call kar raha hoon... (test)");
  const url = await buildUrl(id);
  const r = await callRes(url);
  let t = tplSent({ uid: id, name: r.name, region: r.region }, r);
  if ((r.given || 0) === 0 && r.raw) t += "\n\n<i>Response (debug):</i>\n<code>" + esc(String(r.raw).slice(0, 400)) + "</code>";
  if (r.err) t += "\n\n⚠️ <code>" + esc(r.err) + "</code>";
  await send(chatId, t, MENU);
}

// ---------- Send Likes (ek baar, background) ----------
async function sendLikeStart(chatId, uid) {
  const url = await getApiUrl();
  if (!url) return send(chatId, "⚠️ Pehle 🔧 Set API karein (aur 🔑 Set Key).", MENU);
  await setState(uid, "s_uid");
  await send(chatId, "📤 <b>Send Likes (ek baar)</b>\n\n<b>Player UID</b> bhejein (sirf number). Bas ek baar like lagegi.", WIZ_KB);
}
async function sendLikeDo(chatId, uid, text) {
  const id = String(text).replace(/\s/g, "");
  if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
  await setState(uid, "");
  // Command chhota rakho: "fetch" msg + ek short burst (≤ budget). Har call hard-timer se guard.
  // Data aa gaya -> turant result. Warna -> background oneShot (tick/cron poora karega). Command FAST khatam -> kabhi kill nahi.
  const mid = await send(chatId, "🔄 <b>" + esc(id) + "</b> ka data fetch ho raha hai...");
  const pr = await pollBurst(id, LIVE_BUDGET_MS, async function (p) { await editMsg(chatId, mid, "🔄 <b>" + esc(id) + "</b> fetch ho raha hai... <b>" + p + "%</b>"); });
  const r = pr.r || {};
  if (pr.got) { await editOrSend(chatId, mid, tplSent({ uid: id, name: r.name, region: r.region }, r)); return; }
  // Abhi tak numbers nahi — background job bana do, tick/cron result aate hi isi message me daal dega.
  const nowMs = Date.now();
  const o = { id: nowMs, uid: id, target: null, time: null, owner: String(chatId), oneShot: true, name: (r.name || ""), region: (r.region || ""), startLikes: null, current: null, added: 0, lastDate: "oneshot", status: "active", firstPending: true, firstStartMs: nowMs, progChat: String(chatId), progMsg: mid, orderMsgSent: true, inFlight: 0, pending: false, pendStartMs: 0, lastRaw: (r.raw || ""), lastErr: (r.err || ""), history: [] };
  const orders = await getOrders(); orders.push(o); await setOrders(orders);
  await armTick(true);
  const pctTxt = (pr.pct != null ? " <b>" + pr.pct + "%</b>" : "");
  await editOrSend(chatId, mid, "⏳ <b>" + esc(id) + "</b> process ho raha hai..." + pctTxt + "\n<i>Background me try kar raha hoon — result aate hi yahin aa jayega.</i>");
}

// ---------- Auto Likes (daily order) ----------
async function orderStart(chatId, uid) {
  const url = await getApiUrl();
  if (!url) return send(chatId, "⚠️ Pehle 🔧 Set API karein (aur 🔑 Set Key). Uske baad UID add karein.", MENU);
  await setADraft({ uid: "", target: 0, time: "" });
  await setState(uid, "o_uid");
  await send(chatId, "🤖 <b>Auto Likes (Naya Order)</b>\n\n1) <b>Player UID</b> bhejein (sirf number).", WIZ_KB);
}
async function orderText(chatId, uid, st, text) {
  const d = await getADraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }
  if (st === "o_uid") {
    const id = text.replace(/\s/g, "");
    if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
    d.uid = id; await setADraft(d); await setState(uid, "o_target");
    return send(chatId, "2) <b>Kitne Likes ADD karne hain?</b> (jaise <code>3000</code> — ye uske current likes me add honge)", WIZ_KB);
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
async function orderSave(chatId, uid) {
  const d = await getADraft(); await setADraft(null); await setState(uid, "");
  const today = pkDate(pkNow());
  const nowMs = Date.now();
  // agar scheduled time abhi aana baaki hai to AAJ hi us time par daily call ho (lastDate past); warna kal se
  const lastDateInit = (hmMin(pkHM(pkNow())) >= hmMin(d.time)) ? today : "2000-01-01";
  // firstPending: true — data na aaye to tick har minute poll karta rahega (deadline tak), result aate hi edit/bhej dega.
  const o = { id: nowMs, uid: d.uid, target: d.target, time: d.time, owner: String(chatId), createdDate: today, name: "", region: "", startLikes: null, current: null, added: 0, lastDate: lastDateInit, status: "active", firstPending: true, firstStartMs: nowMs, progChat: String(chatId), progMsg: null, orderMsgSent: true, inFlight: 0, pending: false, pendStartMs: 0, history: [] };
  const orders = await getOrders(); orders.push(o); await setOrders(orders);
  await armTick(true);
  await send(chatId, "✅ <b>Order ban gaya!</b>\n🆔 <code>" + esc(o.uid) + "</code> · 🎯 " + o.target + " ADD · ⏰ " + show12(o.time) + " PK\n<i>Ab rozana " + show12(o.time) + " PK par apne aap call hogi.</i>", MENU);
  // Chhota command: "fetch" msg + ek short burst (har call hard-timer se guard). Fast khatam -> kabhi kill nahi.
  const mid = await send(chatId, "🔄 <b>" + esc(o.uid) + "</b> ka data fetch ho raha hai...");
  const pr = await pollBurst(o.uid, LIVE_BUDGET_MS, async function (p) { await editMsg(chatId, mid, "🔄 <b>" + esc(o.uid) + "</b> fetch ho raha hai... <b>" + p + "%</b>"); });
  const os = await getOrders(); let found = null;
  for (let i = 0; i < os.length; i++) if (os[i].id === o.id) found = os[i];
  if (!found) return;
  found.progChat = String(chatId); found.progMsg = mid;
  if (pr.got) {
    applyResult(found, pr.r, today); found.firstPending = false;
    const done = isComplete(found);
    if (done) found.status = "completed";
    await setOrders(os);
    await editOrSend(found.progChat, found.progMsg, done ? tplCompleted(found) : tplSent(found, pr.r));
    return;
  }
  // abhi data nahi aaya — tick/cron poll karta rahega; result aate hi isi message par aa jayega
  if (pr.r) { if (pr.r.raw) found.lastRaw = pr.r.raw; if (pr.r.err) found.lastErr = pr.r.err; }
  await setOrders(os);
  const pctTxt = (pr.pct != null ? " <b>" + pr.pct + "%</b>" : "");
  await editOrSend(found.progChat, found.progMsg, "⏳ <b>" + esc(o.uid) + "</b> ka order process ho raha hai..." + pctTxt + "\n<i>Bot try karta rahega — result aate hi yahin aa jayega.</i>");
}
function orderLine(o, i) {
  const add = o.added || 0;
  const rem = (o.target != null) ? Math.max(0, o.target - (o.added || 0)) : "—";
  return "<b>Order " + (i + 1) + "</b> " + (o.status === "completed" ? "✅" : "⏳") +
    "\n👤 Player Name: <b>" + esc(o.name || "—") + "</b>" +
    "\n🆔 UID: <code>" + esc(o.uid) + "</code>" +
    "\n🌍 Region: <b>PK</b>" +
    "\n↩️ Starting From: <b>" + (o.startLikes != null ? o.startLikes : "—") + "</b>" +
    "\n❤️ Total Likes: <b>" + (o.current != null ? o.current : "—") + "</b>" +
    "\n➕ Added Likes: <b>" + add + "</b>" +
    "\n📊 Remain Likes: <b>" + rem + "</b>" +
    "\n🎯 Order Target: <b>" + (o.target != null ? o.target : "—") + "</b>" +
    "\n🏆 Target Likes: <b>" + targetAdd(o) + "</b>" +
    "\n⏰ Daily Time: <b>" + show12(o.time) + " PK</b>";
}
async function showOrders(chatId) {
  const orders = (await getOrders()).filter(function (o) { return !o.oneShot; }); // Send-Likes jobs list me nahi
  if (!orders.length) return send(chatId, "🆔 Abhi koi order nahi. 🤖 Auto Likes se banayein.", MENU);
  let totalAdded = 0; for (let i = 0; i < orders.length; i++) totalAdded += (orders[i].added || 0);
  let body = "🆔 <b>My UIDs</b> (" + orders.length + ")\n🏆 Total added: <b>" + totalAdded + "</b>\n\n" + orders.map(orderLine).join("\n\n━━━━━━━━\n\n");
  await send(chatId, body, MENU);
}
async function delOrder(chatId, idx) {
  const orders = await getOrders();
  if (!(idx >= 0 && idx < orders.length)) return send(chatId, "Galat number.", MENU);
  const rem = orders.splice(idx, 1)[0]; await setOrders(orders);
  return send(chatId, "🗑 UID hata di: <code>" + esc(rem.uid) + "</code> (" + esc(rem.name || "—") + ")", MENU);
}

// ---------- tick (cron har 1 min) ----------
async function hasActive() {
  const a = await getOrders(); for (let i = 0; i < a.length; i++) if (a[i].status !== "completed") return true;
  return false;
}
async function armTick(force) {
  if (!(await hasActive())) return;
  const now = Date.now(); const last = (await db.bot.get("lastTick", 0)) || 0;
  if (!force && now - last < 90000) return;
  await db.bot.set("lastTick", now);
  try { await Bot.run({ command: "/tick", run_after: SELF_ARM_FAST }); } catch (e) {}
}
// agla tick kab: active fetch ho to jaldi (~10s), warna 60s; kuch active na ho to band
async function armNext() {
  const orders = await getOrders(); const nm = Date.now();
  let active = false, fast = false;
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    active = true;
    if (o.firstPending && (nm - (o.firstStartMs || nm)) <= FIRST_DEADLINE_MS) fast = true;
    if (o.pending && (nm - (o.pendStartMs || nm)) <= DAILY_DEADLINE_MS) fast = true;
  }
  if (!active) return;
  try { await Bot.run({ command: "/tick", run_after: fast ? SELF_ARM_FAST : SELF_ARM_SLOW }); } catch (e) {}
}
async function tick() {
  await db.bot.set("lastTick", Date.now());
  const d = pkNow(); const hm = pkHM(d); const today = pkDate(d);
  const orders = await getOrders(); let changed = false;
  const nowMs = Date.now();
  // 1) Daily schedule: time aane par pending ON karo (oneShot Send-Likes jobs skip)
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    if (o.oneShot) continue;
    if (!o.firstPending && !o.pending && o.lastDate !== today && hmMin(hm) >= hmMin(o.time)) {
      o.lastDate = today; o.pending = true; o.pendStartMs = nowMs; o.progChat = o.owner;
      o.progMsg = await send(o.owner, "🔄 <b>" + esc(o.uid) + "</b> ka daily call shuru ho raha hai..."); // processing message (daily)
      changed = true;
    }
  }
  // 2) Due orders chuno (deadline khatam ho to ruk jao), aur inFlight mark karo
  const due = [];
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    if (o.inFlight && (nowMs - o.inFlight) < 40000) continue; // doosra tick isi par chal raha hai
    if (o.firstPending) {
      if (nowMs - (o.firstStartMs || nowMs) > FIRST_DEADLINE_MS) {
        o.firstPending = false; changed = true;
        const dbg = o.lastErr ? ("\n\n❌ <b>API Error:</b>\n<code>" + esc(String(o.lastErr).slice(0, 500)) + "</code>") : (o.lastRaw ? ("\n\n<i>API response:</i>\n<code>" + esc(String(o.lastRaw).slice(0, 500)) + "</code>") : "\n\n⌛ <b>API ne jawab nahi diya (timeout).</b>");
        if (o.oneShot) { o.status = "completed"; await editOrSend(o.progChat, o.progMsg, "⚠️ <b>" + esc(o.uid) + "</b> — data nahi aaya (API/Key/UID check karke dobara 📤 Send Likes karein)." + dbg); }
        else await editOrSend(o.progChat, o.progMsg, "⚠️ <b>" + esc(o.uid) + "</b> — abhi data nahi aaya. Agli koshish rozana <b>" + show12(o.time) + " PK</b> par hogi." + dbg);
      } else { o.inFlight = nowMs; due.push({ o: o, first: true }); }
    } else if (o.pending) {
      if (nowMs - (o.pendStartMs || nowMs) > DAILY_DEADLINE_MS) {
        o.pending = false; changed = true;
        const dbg = o.lastErr ? ("\n\n❌ <b>API Error:</b>\n<code>" + esc(String(o.lastErr).slice(0, 500)) + "</code>") : (o.lastRaw ? ("\n\n<i>API response:</i>\n<code>" + esc(String(o.lastRaw).slice(0, 500)) + "</code>") : "\n\n⌛ <b>API ne jawab nahi diya (timeout).</b>");
        if (o.owner) await notify(o.owner, "⚠️ UID <code>" + esc(o.uid) + "</code>: rozana call me result nahi aaya." + dbg);
      } else { o.inFlight = nowMs; due.push({ o: o, first: false }); }
    }
  }
  if (changed || due.length) await setOrders(orders);
  if (!due.length) { await armNext(); return; }
  // 3) Poll burst — ek tick me shared budget, sequential (platform kill limit ke andar)
  const burstStart = Date.now();
  for (let k = 0; k < due.length; k++) {
    const o = due[k].o; const first = due[k].first;
    o.inFlight = 0;
    if (Date.now() - burstStart > TICK_BUDGET_MS) continue; // budget khatam — agla tick continue karega
    const budget = Math.max(8000, TICK_BUDGET_MS - (Date.now() - burstStart));
    const pr = await pollBurst(o.uid, budget, async function (p) {
      if (o.progChat && o.progMsg) await editMsg(o.progChat, o.progMsg, "⏳ <b>" + esc(o.uid) + "</b> process ho raha hai... <b>" + p + "%</b>");
    });
    if (pr.got) {
      applyResult(o, pr.r, today);
      o.firstPending = false; o.pending = false;
      // Order Creation message pehle hi ja chuka hai; ab sirf EK result — Completed ya Sent (dono ek saath nahi)
      let resultText;
      if (o.oneShot) { o.status = "completed"; resultText = tplSent(o, pr.r); } // Send Likes: bas ek result, phir khatam
      else { const done = isComplete(o); if (done) o.status = "completed"; resultText = done ? tplCompleted(o) : tplSent(o, pr.r); }
      if (o.progChat && o.progMsg) await editOrSend(o.progChat, o.progMsg, resultText);
      else if (o.owner) await notify(o.owner, resultText);
    } else if (pr.r) { if (pr.r.raw) o.lastRaw = pr.r.raw; if (pr.r.err) o.lastErr = pr.r.err; changed = true; } // debug: aakhri wajah yaad rakho
    // data nahi aaya: firstPending/pending waise hi rahega — agla tick deadline tak phir poll karega
  }
  // oneShot (Send Likes) jobs jo khatam ho gaye, unhe list se hata do (My UIDs saaf rahe)
  const kept = orders.filter(function (o) { return !(o.oneShot && o.status === "completed"); });
  await setOrders(kept);
  await armNext();
}

// ---------- router ----------
async function onStart(chatId, uid) { await setState(uid, ""); await armTick(); await panel(chatId); }
async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;
  if (text === B_CANCEL) { await setADraft(null); await setState(uid, ""); return send(chatId, "✖️ Cancel.", MENU); }
  if (text === B_SENDLIKE) return sendLikeStart(chatId, uid);
  if (text === B_AUTOLIKE) return orderStart(chatId, uid);
  if (text === B_UIDS) { await setState(uid, ""); return showOrders(chatId); }
  if (text === B_TESTAPI) return testApiStart(chatId, uid);
  if (text === B_SETAPI) return setApiStart(chatId, uid);
  if (text === B_SETKEY) return setKeyStart(chatId, uid);
  if (text === B_SHOWAPI) { await setState(uid, ""); return showApiCfg(chatId); }
  if (text === B_DELUID) {
    const orders = await getOrders();
    if (!orders.length) return send(chatId, "Koi UID nahi.", MENU);
    if (orders.length === 1) return delOrder(chatId, 0);
    await setState(uid, "o_del_pick");
    return send(chatId, "🗑 Kaunsi UID hatani? Number (1 se " + orders.length + "):\n\n" + orders.map(orderLine).join("\n\n"), MENU);
  }
  if (text === B_CLEARUID) { await setOrders([]); await setState(uid, ""); return send(chatId, "🧹 Saari UIDs/orders hata di.", MENU); }
  const st = await getState(uid);
  if (st === "set_api") { await setApiUrl(text.replace(/\s/g, "")); await setState(uid, ""); return send(chatId, "✅ API set ho gayi.\n<code>" + esc(maskUrl(text.replace(/\s/g, ""))) + "</code>\n\nAb 🔑 Set Key karein (agar ki hai).", MENU); }
  if (st === "set_key") { await setApiKey(text.trim()); await setState(uid, ""); return send(chatId, "✅ Key set ho gayi: <code>" + esc(maskKey(text.trim())) + "</code>\n\nAb 🤖 Auto Likes ya 📤 Send Likes use karein.", MENU); }
  if (st === "t_uid") return testApiDo(chatId, uid, text);
  if (st === "s_uid") return sendLikeDo(chatId, uid, text);
  if (st === "o_uid" || st === "o_target" || st === "o_time") return orderText(chatId, uid, st, text);
  if (st === "o_del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delOrder(chatId, parseInt(text, 10) - 1); }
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
    if (cmd === "uids" || cmd === "orders") return showOrders(chatId);
    return panel(chatId);
  }
  return;
}

// ---------- entry ----------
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
