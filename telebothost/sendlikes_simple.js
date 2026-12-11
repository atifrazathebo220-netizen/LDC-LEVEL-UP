// LEGEND CHEATS - SIMPLE Send Likes bot. TeleBotHost command: *   (sirf OWNERS)
// Sirf 1-UID search/send. Koi auto/tick/callback nahi. Plan command limit 15s -> HTTP timeout 12s.
const OWNERS = ["7960731102", "7267155725"];
const VER = "LC v30 (simple)";
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 12000;
const MAX_UIDS = 100;
function isOwner(uid) { return OWNERS.indexOf(String(uid)) !== -1; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function numOr(v, d) { return (v == null || isNaN(Number(v))) ? d : Number(v); }
function msgId(r) { if (!r) return null; if (r.message_id) return r.message_id; if (r.result && r.result.message_id) return r.result.message_id; return null; }
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function show12(hm) { const p = String(hm || "0:0").split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
async function send(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  return msgId(await Api.sendMessage(p));
}
async function notify(chatId, text) {
  try { const r = await Api.sendMessage({ chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  try { await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") }); } catch (e) {}
}
async function getApiUrl() { return (await db.bot.get("apiUrl", "")) || ""; }
async function setApiUrl(v) { await db.bot.set("apiUrl", v); }
async function getApiKey() { return (await db.bot.get("apiKey", "")) || ""; }
async function setApiKey(v) { await db.bot.set("apiKey", v); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getUids() { return (await db.bot.get("uids", [])) || []; }
async function setUids(a) { await db.bot.set("uids", a); }
async function getStats() { return (await db.bot.get("stats", { total: 0, todayDate: "", today: 0 })) || { total: 0, todayDate: "", today: 0 }; }
async function setStats(s) { await db.bot.set("stats", s); }
function setParam(url, names, val) {
  for (let i = 0; i < names.length; i++) { const re = new RegExp("([?&]" + names[i] + "=)[^&#]*", "i"); if (re.test(url)) return url.replace(re, "$1" + encodeURIComponent(val)); }
  return url + (url.indexOf("?") === -1 ? "?" : "&") + names[0] + "=" + encodeURIComponent(val);
}
async function buildUrl(uid) {
  let u = await getApiUrl(); const key = await getApiKey();
  u = u.replace(/\{uid\}/gi, encodeURIComponent(uid)).replace(/\{key\}/gi, encodeURIComponent(key));
  u = setParam(u, ["uid", "player_id", "playerid", "player", "id"], uid);
  if (key) u = setParam(u, ["key", "apikey", "api_key", "token"], key);
  u = setParam(u, ["region"], "pk");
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
function deepFind(obj, names, wantNum, depth) {
  if (obj == null || depth > 6 || typeof obj !== "object") return undefined;
  for (const k in obj) {
    try {
      if (names.indexOf(normKey(k)) !== -1) {
        const v = obj[k];
        if (wantNum) { if (v !== "" && v != null && !isNaN(Number(v))) return Number(v); }
        else { if (v !== "" && v != null && typeof v !== "object") return v; }
      }
    } catch (e) {}
  }
  for (const k in obj) { try { const r = deepFind(obj[k], names, wantNum, depth + 1); if (r !== undefined) return r; } catch (e) {} }
  return undefined;
}
const GIVEN_KEYS = ["given", "likesgiven", "givenlikes", "likesadded", "addedlikes", "likegiven", "added", "gained", "likes", "likesgivenbyapi", "totallikesgiven", "likesgivenbybot"];
const BEFORE_KEYS = ["before", "likesbefore", "beforelikes", "likesbeforecommand", "beforecommand", "likebefore"];
const AFTER_KEYS = ["after", "likesafter", "afterlikes", "likesaftercommand", "aftercommand", "likeafter"];
const NAME_KEYS = ["name", "playername", "playernickname", "nickname", "nick"];
const REGION_KEYS = ["region", "country", "countrycode", "countryname"];
async function callRes(url) {
  try {
    const res = await HTTP.get(url, { timeout: HTTP_TIMEOUT });
    const raw = respRaw(res).slice(0, 1500);
    if (res && res.ok === false) return { ok: false, given: 0, err: (res.error && res.error.code ? res.error.code : "HTTP " + (res.status || "?")), raw: raw };
    const j = respJson(res);
    if (!j) return { ok: true, given: 0, raw: raw };
    let given = deepFind(j, GIVEN_KEYS, true, 0);
    const before = deepFind(j, BEFORE_KEYS, true, 0);
    const after = deepFind(j, AFTER_KEYS, true, 0);
    if ((given == null) && before != null && after != null) given = after - before;
    return { ok: true, given: numOr(given, 0), before: (before != null ? before : undefined), after: (after != null ? after : undefined), name: deepFind(j, NAME_KEYS, false, 0), region: deepFind(j, REGION_KEYS, false, 0), raw: raw };
  } catch (e) { return { ok: false, given: 0, err: String((e && e.message) || e).slice(0, 200) }; }
}
function tplSent(uid, r) {
  return "✅𝗦𝗘𝗡𝗧 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬 🎁\n✅ ɴᴀᴍᴇ: " + esc(r.name || "—") + "\n🆔 ᴜɪᴅ: " + esc(uid) + "\n🌍 ʀᴇɢɪᴏɴ: " + esc(r.region || "—") + "\n❄️ ʙᴇғᴏʀᴇ: " + (r.before != null ? r.before : "—") + "\n🧩 ɢɪᴠᴇɴ: " + (r.given || 0) + "\n🍁 ᴀғᴛᴇʀ: " + (r.after != null ? r.after : "—") + "\n❤️‍🩹 𝐎ᴡɴᴇʀ: @LEGEND CHEATS";
}
const B_SENDLIKE = "📤 Send Likes", B_UIDS = "🆔 My UIDs", B_TESTAPI = "🧪 Test API";
const B_SETAPI = "🔧 Set API", B_SETKEY = "🔑 Set Key", B_SHOWAPI = "📄 View API/Key";
const B_CLEAR = "🧹 Clear UIDs", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_SENDLIKE }], [{ text: B_UIDS }, { text: B_TESTAPI }], [{ text: B_SETAPI }, { text: B_SETKEY }], [{ text: B_SHOWAPI }, { text: B_CLEAR }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
async function panel(chatId) {
  const url = await getApiUrl(); const key = await getApiKey(); const uids = await getUids(); const st = await getStats();
  const today = pkDate(pkNow());
  const todayN = (st.todayDate === today) ? (st.today || 0) : 0;
  const body = "👑 <b>LEGEND CHEATS</b> <i>(" + VER + ")</i>\n<i>Owner · Atif Raza</i>\n\n" +
    "🕒 Pakistan time: <b>" + show12(pkHM(pkNow())) + "</b>\n" +
    "🔧 API: " + (url ? "✅" : "❌") + "   🔑 Key: " + (key ? "✅" : "⚪") + "\n" +
    "❤️ <b>Total Likes Sent:</b> " + (st.total || 0) + "\n" +
    "📅 <b>Today Likes Sent:</b> " + todayN + "\n" +
    "🆔 <b>UIDs:</b> " + uids.length + "\n\n" +
    "📤 <b>Send Likes</b> — ek UID par like bhejo\n🆔 <b>My UIDs</b> · 🧪 <b>Test API</b>";
  await send(chatId, body, MENU);
}
async function setApiStart(chatId, uid) {
  await setState(uid, "set_api");
  await send(chatId, "🔧 <b>Set API</b>\n\nApni <b>poori API URL</b> bhejein.\n\n⚠️ URL me <code>uid=</code> aur <code>key=</code> khaali chhor dein (ya <code>{uid}</code> / <code>{key}</code>). Bot khud bharega.\n\nMisaal:\n<code>https://site.com/like?uid=&key=&region=pk</code>", WIZ_KB);
}
async function setKeyStart(chatId, uid) {
  await setState(uid, "set_key");
  await send(chatId, "🔑 <b>Set Key</b>\n\nApni <b>API key</b> bhejein. Bot har call me <code>key=</code> me laga dega.", WIZ_KB);
}
async function showApiCfg(chatId) {
  const url = await getApiUrl(); const key = await getApiKey();
  await send(chatId, "📄 <b>API / Key</b>\n\n🔧 API:\n<code>" + esc(maskUrl(url)) + "</code>\n\n🔑 Key: <code>" + esc(maskKey(key)) + "</code>", MENU);
}
async function testApiStart(chatId, uid) {
  if (!(await getApiUrl())) return send(chatId, "⚠️ Pehle 🔧 Set API karein.", MENU);
  await setState(uid, "t_uid");
  await send(chatId, "🧪 <b>Test API</b>\n\nUID bhejein (sirf number). Sirf test — raw response dikhega.", WIZ_KB);
}
async function sendLikeStart(chatId, uid) {
  if (!(await getApiUrl())) return send(chatId, "⚠️ Pehle 🔧 Set API karein (aur 🔑 Set Key).", MENU);
  await setState(uid, "s_uid");
  await send(chatId, "📤 <b>Send Likes</b>\n\n<b>Player UID</b> bhejein (sirf number).", WIZ_KB);
}
async function recordSend(uid, r) {
  const st = await getStats(); const today = pkDate(pkNow());
  st.total = (st.total || 0) + (r.given || 0);
  if (st.todayDate !== today) { st.todayDate = today; st.today = 0; }
  st.today = (st.today || 0) + (r.given || 0);
  await setStats(st);
  let uids = await getUids(); let found = null;
  for (let i = 0; i < uids.length; i++) if (uids[i].uid === uid) found = uids[i];
  if (!found) { found = { uid: uid, name: "", region: "", totalGiven: 0, count: 0, last: "" }; uids.unshift(found); }
  if (r.name) found.name = r.name;
  if (r.region) found.region = r.region;
  found.totalGiven = (found.totalGiven || 0) + (r.given || 0);
  found.count = (found.count || 0) + 1;
  found.lastGiven = r.given || 0;
  found.after = (r.after != null ? r.after : found.after);
  found.last = today;
  if (uids.length > MAX_UIDS) uids = uids.slice(0, MAX_UIDS);
  await setUids(uids);
}
async function sendLikeDo(chatId, uid, text) {
  const id = String(text).replace(/\s/g, "");
  if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
  await setState(uid, "");
  await send(chatId, "📤 <code>" + esc(id) + "</code> par like bhej raha hoon...");
  const url = await buildUrl(id);
  const r = await callRes(url);
  let t = tplSent(id, r);
  if ((r.given || 0) === 0 && r.raw) t += "\n\n<i>API response (debug):</i>\n<code>" + esc(String(r.raw).slice(0, 600)) + "</code>";
  if (r.err) t += "\n\n⚠️ <code>" + esc(r.err) + "</code>";
  if ((r.given || 0) > 0 || r.before != null || r.after != null) { try { await recordSend(id, r); } catch (e) {} }
  await send(chatId, t, MENU);
}
async function testApiDo(chatId, uid, text) {
  const id = String(text).replace(/\s/g, "");
  if (!/^\d{3,}$/.test(id)) return send(chatId, "UID sirf number hoti hai. Dobara bhejein:", WIZ_KB);
  await setState(uid, "");
  await send(chatId, "🧪 <code>" + esc(id) + "</code> par test call...");
  const url = await buildUrl(id);
  const r = await callRes(url);
  let t = tplSent(id, r);
  if (r.raw) t += "\n\n<i>Response (debug):</i>\n<code>" + esc(String(r.raw).slice(0, 700)) + "</code>";
  if (r.err) t += "\n\n⚠️ <code>" + esc(r.err) + "</code>";
  await send(chatId, t, MENU);
}
async function showUids(chatId) {
  const uids = await getUids(); const st = await getStats(); const today = pkDate(pkNow());
  const todayN = (st.todayDate === today) ? (st.today || 0) : 0;
  if (!uids.length) return send(chatId, "🆔 Abhi koi UID nahi. 📤 Send Likes se bhejo.", MENU);
  let body = "🆔 <b>My UIDs</b> (" + uids.length + ")\n❤️ Total Sent: <b>" + (st.total || 0) + "</b> · 📅 Today: <b>" + todayN + "</b>\n\n";
  const lines = [];
  for (let i = 0; i < uids.length && i < 30; i++) {
    const o = uids[i];
    lines.push((i + 1) + ") 🆔 <code>" + esc(o.uid) + "</code> · 👤 " + esc(o.name || "—") + "\n   ❤️ total given: <b>" + (o.totalGiven || 0) + "</b> · 🔁 " + (o.count || 0) + "x · last after: " + (o.after != null ? o.after : "—"));
  }
  body += lines.join("\n\n");
  await send(chatId, body, MENU);
}
async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;
  if (text === B_CANCEL) { await setState(uid, ""); return send(chatId, "✖️ Cancel.", MENU); }
  if (text === B_SENDLIKE) return sendLikeStart(chatId, uid);
  if (text === B_UIDS) { await setState(uid, ""); return showUids(chatId); }
  if (text === B_TESTAPI) return testApiStart(chatId, uid);
  if (text === B_SETAPI) return setApiStart(chatId, uid);
  if (text === B_SETKEY) return setKeyStart(chatId, uid);
  if (text === B_SHOWAPI) { await setState(uid, ""); return showApiCfg(chatId); }
  if (text === B_CLEAR) { await setUids([]); await setStats({ total: 0, todayDate: "", today: 0 }); await setState(uid, ""); return send(chatId, "🧹 Saari UIDs aur counters saaf kar diye.", MENU); }
  const st = await getState(uid);
  if (st === "set_api") { await setApiUrl(text.replace(/\s/g, "")); await setState(uid, ""); return send(chatId, "✅ API set ho gayi.\n<code>" + esc(maskUrl(text.replace(/\s/g, ""))) + "</code>\n\nAb 🔑 Set Key karein (agar ki hai).", MENU); }
  if (st === "set_key") { await setApiKey(text.trim()); await setState(uid, ""); return send(chatId, "✅ Key set ho gayi: <code>" + esc(maskKey(text.trim())) + "</code>", MENU); }
  if (st === "t_uid") return testApiDo(chatId, uid, text);
  if (st === "s_uid") return sendLikeDo(chatId, uid, text);
  if (text.charAt(0) === "/") {
    const cmd = text.split(/\s+/)[0].slice(1).split("@")[0].toLowerCase();
    if (cmd === "uids") return showUids(chatId);
    return panel(chatId);
  }
  return;
}
const _text = (msg && msg.text) || "";
const _uid = user && user.id;
try {
  if (!isOwner(_uid)) {
  } else if (/^\/start(@\S+)?(\s|$)/i.test(_text)) {
    await setState(_uid, ""); await panel(chat.id);
  } else {
    await onText(chat.id, _uid, _text);
  }
} catch (e) {
  try { if (isOwner(_uid)) await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) }); } catch (e2) {}
}
