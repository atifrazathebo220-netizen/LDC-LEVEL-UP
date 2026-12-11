// LEGEND CHEATS - Public Likes bot. TeleBotHost command: *   (ek hi command)
// Members: /like <uid> (daily limit 2). Owners: full admin. Force-join + group approval.
const OWNERS = ["7960731102", "7267155725"];
const OWNER_TAG = "@Atifrazabbc";
const VER = "LC v33";
const BRAND = "𝐋𝐄𝐆𝐄𝐍𝐃 𝐂𝐇𝐄𝐀𝐓𝐒";
const LINE = "━━━━━━━━━━━━━━";
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 12000;
const DAILY_LIMIT = 2;
const MAX_UIDS = 100;
const DEFAULT_FJOIN = [
  { title: "Official Channel", link: "https://t.me/atifbbcofc", chatId: "-1005913110207" },
  { title: "Official Likes Group", link: "https://t.me/+Pbl2MZzu56E1OTU0", chatId: "-5341776054" }
];
function isOwner(uid) { return OWNERS.indexOf(String(uid)) !== -1; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function numOr(v, d) { return (v == null || isNaN(Number(v))) ? d : Number(v); }
function msgId(r) { if (!r) return null; if (r.message_id) return r.message_id; if (r.result && r.result.message_id) return r.result.message_id; return null; }
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function show12(hm) { const p = String(hm || "0:0").split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
async function sendKb(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  try { const r = await Api.sendMessage(p); if (!(r && r.ok === false)) return msgId(r); } catch (e) {}
  try { return msgId(await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") })); } catch (e) { return null; }
}
async function getApiUrl() { return (await db.bot.get("apiUrl", "")) || ""; }
async function setApiUrl(v) { await db.bot.set("apiUrl", v); }
async function getApiKey() { return (await db.bot.get("apiKey", "")) || ""; }
async function setApiKey(v) { await db.bot.set("apiKey", v); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getFjoin() { const v = await db.bot.get("fjoin", null); return (v && v.length) ? v : DEFAULT_FJOIN.slice(); }
async function setFjoin(a) { await db.bot.set("fjoin", a); }
async function getApproved() { return (await db.bot.get("approved", [])) || []; }
async function setApproved(a) { await db.bot.set("approved", a); }
async function getReqs() { return (await db.bot.get("reqs", [])) || []; }
async function setReqs(a) { await db.bot.set("reqs", a); }
async function getUids() { return (await db.bot.get("uids", [])) || []; }
async function setUids(a) { await db.bot.set("uids", a); }
async function getStats() { return (await db.bot.get("stats", { total: 0, todayDate: "", today: 0 })) || { total: 0, todayDate: "", today: 0 }; }
async function setStats(s) { await db.bot.set("stats", s); }
async function getLimits() { return (await db.bot.get("limits", {})) || {}; }
async function setLimits(o) { await db.bot.set("limits", o); }
async function limitFor(userId) { const l = await getLimits(); const v = l[String(userId)]; return (v != null && !isNaN(Number(v))) ? Number(v) : DAILY_LIMIT; }
async function useCount(userId) { const d = pkDate(pkNow()); return (await db.bot.get("u:" + userId + ":" + d, 0)) || 0; }
async function useInc(userId) { const d = pkDate(pkNow()); const n = ((await db.bot.get("u:" + userId + ":" + d, 0)) || 0) + 1; try { await db.bot.set("u:" + userId + ":" + d, n, { ttl: 172800 }); } catch (e) { await db.bot.set("u:" + userId + ":" + d, n); } return n; }
function setParam(url, names, val) {
  for (let i = 0; i < names.length; i++) { const re = new RegExp("([?&]" + names[i] + "=)[^&#]*", "i"); if (re.test(url)) return url.replace(re, "$1" + encodeURIComponent(val)); }
  return url + (url.indexOf("?") === -1 ? "?" : "&") + names[0] + "=" + encodeURIComponent(val);
}
async function buildUrl(uid, region) {
  let u = await getApiUrl(); const key = await getApiKey();
  u = u.replace(/\{uid\}/gi, encodeURIComponent(uid)).replace(/\{key\}/gi, encodeURIComponent(key));
  u = setParam(u, ["uid", "player_id", "playerid", "player", "id"], uid);
  if (key) u = setParam(u, ["key", "apikey", "api_key", "token"], key);
  if (region) u = setParam(u, ["region"], region);
  else if (!/[?&]region=/i.test(u)) u = setParam(u, ["region"], "pk");
  return u;
}
function parseRU(text) {
  const toks = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (toks.length >= 2 && !/^\d+$/.test(toks[0])) return { region: toks[0].toLowerCase(), id: (toks[1] || "").replace(/\D/g, "") };
  return { region: "", id: (toks[0] || "").replace(/\D/g, "") };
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
  return "✅𝗦𝗘𝗡𝗧 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬 🎁\n✅ ɴᴀᴍᴇ: " + esc(r.name || "—") + "\n🆔 ᴜɪᴅ: " + esc(uid) + "\n🌍 ʀᴇɢɪᴏɴ: " + esc(r.region || "—") + "\n❄️ ʙᴇғᴏʀᴇ: " + (r.before != null ? r.before : "—") + "\n🧩 ɢɪᴠᴇɴ: " + (r.given || 0) + "\n🍁 ᴀғᴛᴇʀ: " + (r.after != null ? r.after : "—") + "\n🤝 ᴅᴍ: " + OWNER_TAG;
}
// ===== force-join =====
function joinKb(fj) {
  const rows = [];
  for (let i = 0; i < fj.length; i++) rows.push([{ text: "➕ " + (fj[i].title || "Join"), url: fj[i].link }]);
  return { inline_keyboard: rows };
}
async function isJoined(chatId, userId) {
  try {
    const m = await Api.getChatMember({ chat_id: chatId, user_id: userId });
    const st = (m && m.result && m.result.status) || (m && m.status) || "";
    if (st === "creator" || st === "administrator" || st === "member") return true;
    if (st === "restricted") { const im = (m && m.result && m.result.is_member); const im2 = (m && m.is_member); return (im !== false && im2 !== false); }
    return false;
  } catch (e) { return false; }
}
async function missingJoins(userId) {
  const fj = await getFjoin(); const miss = [];
  for (let i = 0; i < fj.length; i++) {
    if (!fj[i].chatId) continue; // jiska chatId nahi usko verify nahi karte
    const ok = await isJoined(fj[i].chatId, userId);
    if (!ok) miss.push(fj[i]);
  }
  return miss;
}
// ===== menus =====
const B_SENDLIKE = "📤 Send Likes", B_UIDS = "🆔 My UIDs", B_TESTAPI = "🧪 Test API";
const B_SETAPI = "🔧 Set API", B_SETKEY = "🔑 Set Key", B_SHOWAPI = "📄 View API/Key", B_RMAPI = "❌ Remove API";
const B_FGROUPS = "📢 Official Groups", B_APPROV = "✅ Approvals", B_SETLIMIT = "🎚 Set Limit", B_CLEAR = "🧹 Clear Stats", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_SENDLIKE }], [{ text: B_UIDS }, { text: B_TESTAPI }], [{ text: B_FGROUPS }, { text: B_APPROV }], [{ text: B_SETLIMIT }, { text: B_CLEAR }], [{ text: B_SETAPI }, { text: B_SETKEY }], [{ text: B_SHOWAPI }, { text: B_RMAPI }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
const RM_KB = { remove_keyboard: true };
const B_ADMIN = "👤 Admin", B_HELP = "🎁 How To Get Likes";
const SIMPLE_OWNER = { keyboard: [[{ text: B_HELP }], [{ text: B_ADMIN }]], resize_keyboard: true };
const SIMPLE_USER = { keyboard: [[{ text: B_HELP }]], resize_keyboard: true };
async function simplePanel(chatId, own) {
  const txt = "🎁 <b>" + BRAND + "</b> — FREE FIRE LIKES\n" + LINE + "\n\nKisi bhi <b>approved group</b> me likes bhejein:\n<code>/like pk 123456789</code>\n<i>(region + UID)</i>\n\n📊 Daily limit: <b>" + DAILY_LIMIT + "</b>\n🤝 ᴅᴍ: " + OWNER_TAG + (own ? "\n\n👑 Admin ke liye neeche <b>👤 Admin</b> dabayein." : "");
  await sendKb(chatId, txt, own ? SIMPLE_OWNER : SIMPLE_USER);
}
async function showHelp(chatId) {
  const fj = await getFjoin();
  await sendKb(chatId, "🎁 <b>How To Get Free Likes</b>\n" + LINE + "\n\n① Neeche official channel + group <b>join</b> karein 👇\n② Apne <b>approved group</b> me bhejein:\n<code>/like pk 123456789</code>\n<i>(region + UID)</i>\n\n📊 Daily limit: default <b>" + DAILY_LIMIT + "</b>\n🤝 ᴅᴍ: " + OWNER_TAG, joinKb(fj));
}
async function ownerPanel(chatId) {
  const url = await getApiUrl(); const key = await getApiKey(); const st = await getStats(); const ap = await getApproved(); const rq = await getReqs();
  const today = pkDate(pkNow()); const todayN = (st.todayDate === today) ? (st.today || 0) : 0;
  const body = "👑 <b>LEGEND CHEATS</b> <i>(" + VER + ")</i> — <b>ADMIN</b>\n\n" +
    "🕒 PK time: <b>" + show12(pkHM(pkNow())) + "</b>\n" +
    "🔧 API: " + (url ? "✅" : "❌") + "   🔑 Key: " + (key ? "✅" : "⚪") + "\n" +
    "❤️ Total Sent: <b>" + (st.total || 0) + "</b> · 📅 Today: <b>" + todayN + "</b>\n" +
    "✅ Approved groups: <b>" + ap.length + "</b> · 🕓 Requests: <b>" + rq.length + "</b>\n\n" +
    "📤 Send Likes · 🆔 My UIDs · 🧪 Test API\n📢 Official Groups · ✅ Approvals";
  await sendKb(chatId, body, MENU);
}
async function showApiCfg(chatId) {
  const url = await getApiUrl(); const key = await getApiKey();
  await sendKb(chatId, "📄 <b>API / Key</b>\n\n🔧 API:\n<code>" + esc(maskUrl(url)) + "</code>\n\n🔑 Key: <code>" + esc(maskKey(key)) + "</code>", MENU);
}
async function showUids(chatId) {
  const uids = await getUids(); const st = await getStats(); const today = pkDate(pkNow());
  const todayN = (st.todayDate === today) ? (st.today || 0) : 0;
  if (!uids.length) return sendKb(chatId, "🆔 Abhi koi UID nahi.", MENU);
  let body = "🆔 <b>My UIDs</b> (" + uids.length + ")\n❤️ Total: <b>" + (st.total || 0) + "</b> · 📅 Today: <b>" + todayN + "</b>\n\n";
  const lines = [];
  for (let i = 0; i < uids.length && i < 30; i++) { const o = uids[i]; lines.push((i + 1) + ") 🆔 <code>" + esc(o.uid) + "</code> · 👤 " + esc(o.name || "—") + " · ❤️ " + (o.totalGiven || 0) + " · 🔁 " + (o.count || 0) + "x"); }
  body += lines.join("\n");
  await sendKb(chatId, body, MENU);
}
async function recordSend(uid, r) {
  const st = await getStats(); const today = pkDate(pkNow());
  st.total = (st.total || 0) + (r.given || 0);
  if (st.todayDate !== today) { st.todayDate = today; st.today = 0; }
  st.today = (st.today || 0) + (r.given || 0);
  await setStats(st);
  let uids = await getUids(); let found = null;
  for (let i = 0; i < uids.length; i++) if (uids[i].uid === uid) found = uids[i];
  if (!found) { found = { uid: uid, name: "", region: "", totalGiven: 0, count: 0 }; uids.unshift(found); }
  if (r.name) found.name = r.name; if (r.region) found.region = r.region;
  found.totalGiven = (found.totalGiven || 0) + (r.given || 0);
  found.count = (found.count || 0) + 1; found.after = (r.after != null ? r.after : found.after);
  if (uids.length > MAX_UIDS) uids = uids.slice(0, MAX_UIDS);
  await setUids(uids);
}
// ===== official groups manage (owner) =====
async function fgroupsPanel(chatId, uid) {
  await setState(uid, "fg");
  const fj = await getFjoin();
  let body = "📢 <b>Official Groups / Channels</b>\n\n";
  for (let i = 0; i < fj.length; i++) body += (i + 1) + ") <b>" + esc(fj[i].title || "—") + "</b>\n   🔗 " + esc(fj[i].link || "—") + "\n   🆔 <code>" + esc(fj[i].chatId || "(verify off)") + "</code>\n";
  body += "\n<b>Commands bhejein:</b>\n<code>add Title | https://t.me/link | -100chatid</code>\n<code>del 2</code>\n<code>clearall</code>\n\n(chatId optional — na do to verify off)\n✖️ Cancel se wapas.";
  await sendKb(chatId, body, WIZ_KB);
}
async function fgroupsCmd(chatId, uid, text) {
  const t = String(text).trim();
  if (/^clearall$/i.test(t)) { await setFjoin([]); await setState(uid, ""); return ownerPanel(chatId); }
  if (/^del\s+\d+/i.test(t)) { const n = parseInt(t.replace(/[^\d]/g, ""), 10) - 1; const fj = await getFjoin(); if (n >= 0 && n < fj.length) { fj.splice(n, 1); await setFjoin(fj); } await fgroupsPanel(chatId, uid); return; }
  if (/^add\s+/i.test(t)) {
    const parts = t.replace(/^add\s+/i, "").split("|").map(function (x) { return x.trim(); });
    if (parts.length < 2) return sendKb(chatId, "Format: <code>add Title | link | chatId(optional)</code>", WIZ_KB);
    const fj = await getFjoin(); fj.push({ title: parts[0], link: parts[1], chatId: parts[2] || "" }); await setFjoin(fj); await fgroupsPanel(chatId, uid); return;
  }
  return sendKb(chatId, "Samajh nahi aaya. <code>add ... | ... | ...</code> ya <code>del N</code> ya <code>clearall</code>.", WIZ_KB);
}
// ===== approvals manage (owner) =====
async function approvalsPanel(chatId, uid) {
  await setState(uid, "ap");
  const ap = await getApproved(); const rq = await getReqs();
  let body = "✅ <b>Approvals</b>\n\n<b>Requests (" + rq.length + "):</b>\n";
  if (!rq.length) body += "—\n"; else for (let i = 0; i < rq.length; i++) body += (i + 1) + ") <code>" + esc(rq[i].chatId) + "</code> " + esc(rq[i].title || "") + "\n";
  body += "\n<b>Approved (" + ap.length + "):</b>\n";
  if (!ap.length) body += "—\n"; else for (let i = 0; i < ap.length; i++) body += "• <code>" + esc(ap[i]) + "</code>\n";
  body += "\n<b>Commands:</b>\n<code>ok 1</code> (request #1 approve)\n<code>ok -100123...</code> (chat id approve)\n<code>rm -100123...</code> (approved hatao)\n✖️ Cancel se wapas.";
  await sendKb(chatId, body, WIZ_KB);
}
async function approvalsCmd(chatId, uid, text) {
  const t = String(text).trim();
  if (/^ok\s+/i.test(t)) {
    const arg = t.replace(/^ok\s+/i, "").trim();
    const rq = await getReqs(); const ap = await getApproved(); let target = null;
    if (/^\d+$/.test(arg) && parseInt(arg, 10) <= rq.length) { target = rq[parseInt(arg, 10) - 1].chatId; }
    else target = arg;
    if (target && ap.indexOf(String(target)) === -1) ap.push(String(target));
    await setApproved(ap);
    const rq2 = rq.filter(function (x) { return String(x.chatId) !== String(target); }); await setReqs(rq2);
    try { await Api.sendMessage({ chat_id: target, text: "✅ Ye group admin se <b>approve</b> ho gaya! Ab yahan <code>/like &lt;region&gt; &lt;uid&gt;</code> use karein.", parse_mode: "HTML" }); } catch (e) {}
    await approvalsPanel(chatId, uid); return;
  }
  if (/^rm\s+/i.test(t)) { const arg = t.replace(/^rm\s+/i, "").trim(); let ap = await getApproved(); ap = ap.filter(function (x) { return String(x) !== String(arg); }); await setApproved(ap); await approvalsPanel(chatId, uid); return; }
  return sendKb(chatId, "Use: <code>ok N</code> / <code>ok chatId</code> / <code>rm chatId</code>.", WIZ_KB);
}
// ===== like (sab ke liye) =====
async function doLike(chatId, uid, id, isOwn, region) {
  await sendKb(chatId, "🔄 <code>" + esc(id) + "</code> par <b>likes</b> bhej raha hoon... ⏳");
  const url = await buildUrl(id, region);
  const r = await callRes(url);
  let t = tplSent(id, r);
  if (isOwn && (r.given || 0) === 0 && r.raw) t += "\n\n<i>API response (debug):</i>\n<code>" + esc(String(r.raw).slice(0, 600)) + "</code>";
  if (isOwn && r.err) t += "\n\n⚠️ <code>" + esc(r.err) + "</code>";
  const got = ((r.given || 0) > 0 || r.before != null || r.after != null);
  if (got) { try { await recordSend(id, r); } catch (e) {} if (!isOwn) await useInc(uid); }
  await sendKb(chatId, t, isOwn ? MENU : RM_KB);
  return got;
}
async function likeFlow(chatId, userId, chatType, idText) {
  const own = isOwner(userId);
  // approval: owner har jagah; member sirf approved group me
  if (!own) {
    if (chatType === "private") {
      const fj = await getFjoin();
      return sendKb(chatId, "👋 <b>" + BRAND + "</b>\n" + LINE + "\n\nYe bot sirf <b>approved groups</b> me kaam karta hai.\n\n① Neeche official channel + group <b>join</b> karein 👇\n② Apne approved group me <code>/like &lt;region&gt; &lt;uid&gt;</code> bhejein", joinKb(fj));
    }
    const ap = await getApproved();
    if (ap.indexOf(String(chatId)) === -1) {
      const rq = await getReqs();
      if (!rq.some(function (x) { return String(x.chatId) === String(chatId); })) { rq.push({ chatId: String(chatId), title: "", ts: Date.now() }); await setReqs(rq); for (let i = 0; i < OWNERS.length; i++) { try { await Api.sendMessage({ chat_id: OWNERS[i], text: "🕓 <b>Naya group approval request</b>\n" + LINE + "\n🆔 <code>" + esc(String(chatId)) + "</code>\n\n✅ Approvals → <code>ok " + esc(String(chatId)) + "</code>", parse_mode: "HTML" }); } catch (e) {} } }
      return sendKb(chatId, "🚫 <b>Group Not Approved</b>\n" + LINE + "\n\nYe group abhi admin se <b>approve</b> nahi hua.\n\n📩 Approval ke liye raabta karein:\n👉 " + OWNER_TAG + "\n\n<i>Request admin ko bhej di gayi hai ✅</i>");
    }
    // force-join
    const miss = await missingJoins(userId);
    if (miss.length) return sendKb(chatId, "🔒 <b>Pehle Join Karein</b>\n" + LINE + "\n\nFree likes ke liye hamare official channel + group join karna zaroori hai 👇\n\nJoin karke dobara <code>/like &lt;region&gt; &lt;uid&gt;</code> bhejein.", joinKb(miss));
    // limit
    const lim = await limitFor(userId);
    const used = await useCount(userId);
    if (used >= lim) return sendKb(chatId, "⚠️ <b>Daily Limit Reached</b>\n" + LINE + "\n\nAaj aap apni <b>" + lim + "</b> likes limit use kar chuke hain.\n\n📈 Limit barhane ke liye admin se raabta karein:\n👉 " + OWNER_TAG);
  }
  const p = parseRU(idText); const id = p.id; const region = p.region;
  if (!/^\d{3,}$/.test(id)) return sendKb(chatId, "🆔 <b>UID theek nahi.</b>\nAise bhejein:\n<code>/like pk 123456789</code>\n(region + UID)", own ? MENU : RM_KB);
  await doLike(chatId, userId, id, own, region);
}
// ===== router =====
const _text = ((msg && msg.text) || "").trim();
const _uid = user && user.id;
const _ctype = (chat && chat.type) || "private";
try {
  if (!_text) { /* service message / bot added -> chup raho */ }
  else {
    const own = isOwner(_uid);
    const lower = _text.toLowerCase();
    const isCmd = _text.charAt(0) === "/";
    const cmd = isCmd ? _text.split(/\s+/)[0].slice(1).split("@")[0].toLowerCase() : "";
    const arg = isCmd ? _text.replace(/^\/\S+\s*/, "") : "";
    // /like sab ke liye
    if (cmd === "like") {
      await likeFlow(chat.id, _uid, _ctype, arg);
    } else if (_text === B_HELP) {
      await showHelp(chat.id);
    } else if (_text === B_ADMIN) {
      if (own) { await setState(_uid, ""); await ownerPanel(chat.id); }
      else await sendKb(chat.id, "⛔ Ye option sirf <b>admin</b> ke liye hai.", SIMPLE_USER);
    } else if (cmd === "start") {
      await setState(_uid, "");
      if (_ctype === "private") await simplePanel(chat.id, own);
      else await likeFlow(chat.id, _uid, _ctype, "");
    } else if (own) {
      // ---- OWNER ----
      if (_text === B_CANCEL) { await setState(_uid, ""); await ownerPanel(chat.id); }
      else if (_text === B_SENDLIKE) { await setState(_uid, "s_uid"); await sendKb(chat.id, "📤 <b>Send Likes</b>\nRegion + UID bhejein:\n<code>pk 123456789</code>\n(ya sirf UID)", WIZ_KB); }
      else if (_text === B_UIDS) { await setState(_uid, ""); await showUids(chat.id); }
      else if (_text === B_TESTAPI) { if (!(await getApiUrl())) { await sendKb(chat.id, "⚠️ Pehle 🔧 Set API.", MENU); } else { await setState(_uid, "t_uid"); await sendKb(chat.id, "🧪 Test UID bhejein (number):", WIZ_KB); } }
      else if (_text === B_SETAPI) { await setState(_uid, "set_api"); await sendKb(chat.id, "🔧 <b>Set API</b>\nPoori API URL bhejein. <code>uid=</code>/<code>key=</code> khaali chhor dein (ya {uid}/{key}).\nMisaal: <code>https://site.com/like?uid=&key=&region=pk</code>", WIZ_KB); }
      else if (_text === B_SETKEY) { await setState(_uid, "set_key"); await sendKb(chat.id, "🔑 <b>Set Key</b>\nAPI key bhejein:", WIZ_KB); }
      else if (_text === B_SHOWAPI) { await setState(_uid, ""); await showApiCfg(chat.id); }
      else if (_text === B_RMAPI) { await setApiUrl(""); await setApiKey(""); await setState(_uid, ""); await sendKb(chat.id, "❌ API aur Key dono hata diye.", MENU); }
      else if (_text === B_FGROUPS) { await fgroupsPanel(chat.id, _uid); }
      else if (_text === B_APPROV) { await approvalsPanel(chat.id, _uid); }
      else if (_text === B_SETLIMIT) { await setState(_uid, "setlimit"); await sendKb(chat.id, "🎚 <b>Set / Change Limit</b>\n" + LINE + "\n\nUser ki <b>Chat ID</b> + value bhejein:\n\n<code>123456789 10</code> → limit = 10\n<code>123456789 +5</code> → 5 barhao\n<code>123456789 -3</code> → 3 ghatao\n<code>123456789 0</code> → remove (default " + DAILY_LIMIT + ")", WIZ_KB); }
      else if (_text === B_CLEAR) { await setUids([]); await setStats({ total: 0, todayDate: "", today: 0 }); await setState(_uid, ""); await sendKb(chat.id, "🧹 Stats/UIDs saaf.", MENU); }
      else {
        const st = await getState(_uid);
        if (st === "set_api") { await setApiUrl(_text.replace(/\s/g, "")); await setState(_uid, ""); await sendKb(chat.id, "✅ API set.\n<code>" + esc(maskUrl(_text.replace(/\s/g, ""))) + "</code>\nAb 🔑 Set Key karein (agar ki hai).", MENU); }
        else if (st === "set_key") { await setApiKey(_text.trim()); await setState(_uid, ""); await sendKb(chat.id, "✅ Key set: <code>" + esc(maskKey(_text.trim())) + "</code>", MENU); }
        else if (st === "s_uid") { const p = parseRU(_text); if (!/^\d{3,}$/.test(p.id)) { await sendKb(chat.id, "UID aise bhejein: <code>pk 123456789</code> ya sirf <code>123456789</code>", WIZ_KB); } else { await setState(_uid, ""); await doLike(chat.id, _uid, p.id, true, p.region); } }
        else if (st === "t_uid") { const p = parseRU(_text); if (!/^\d{3,}$/.test(p.id)) { await sendKb(chat.id, "UID aise bhejein: <code>pk 123456789</code> ya sirf <code>123456789</code>", WIZ_KB); } else { await setState(_uid, ""); await doLike(chat.id, _uid, p.id, true, p.region); } }
        else if (st === "fg") { await fgroupsCmd(chat.id, _uid, _text); }
        else if (st === "ap") { await approvalsCmd(chat.id, _uid, _text); }
        else if (st === "setlimit") {
          const mm = _text.trim().match(/^(-?\d+)\s+([+-]?\d+)$/);
          if (!mm) { await sendKb(chat.id, "Format galat:\n<code>123456789 10</code> / <code>+5</code> / <code>-3</code> / <code>0</code>", WIZ_KB); }
          else {
            const tid = mm[1]; const raw = mm[2]; const limits = await getLimits();
            const cur = (limits[tid] != null && !isNaN(Number(limits[tid]))) ? Number(limits[tid]) : DAILY_LIMIT;
            const c0 = raw.charAt(0); let nl;
            if (c0 === "+") nl = cur + parseInt(raw.slice(1), 10);
            else if (c0 === "-") nl = cur - parseInt(raw.slice(1), 10);
            else nl = parseInt(raw, 10);
            await setState(_uid, "");
            if (nl <= 0) {
              delete limits[tid]; await setLimits(limits);
              await sendKb(chat.id, "✅ <code>" + esc(tid) + "</code> ki limit <b>default (" + DAILY_LIMIT + ")</b> par reset.", MENU);
              try { await Api.sendMessage({ chat_id: tid, text: "ℹ️ Aapki daily likes limit ab default <b>" + DAILY_LIMIT + "</b> per day hai. — " + OWNER_TAG, parse_mode: "HTML" }); } catch (e) {}
            } else {
              limits[tid] = nl; await setLimits(limits);
              await sendKb(chat.id, "✅ <code>" + esc(tid) + "</code> ki daily limit ab <b>" + nl + "</b> (pehle " + cur + ").", MENU);
              try { await Api.sendMessage({ chat_id: tid, text: "🎉 <b>Congratulations!</b>\n" + LINE + "\n\nAapki daily likes limit ab <b>" + nl + "</b> per day hai.\n\nEnjoy! 🎁 — " + OWNER_TAG, parse_mode: "HTML" }); } catch (e) {}
            }
          }
        }
        else if (isCmd) { await ownerPanel(chat.id); }
      }
    }
    // member ke baaki messages ignore (spam na ho)
  }
} catch (e) {
  try { if (isOwner(_uid)) await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) }); } catch (e2) {}
}
