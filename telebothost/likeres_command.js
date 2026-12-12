// LEGEND CHEATS - HTTP callback result. TeleBotHost command ka naam: likeres
// Ye * command ke fireLike() HTTP success/error callback se chalta hai.
// Globals (callback me): response, content, http_response, error, tbl_options.
const OWNER_TAG = "@Atifrazabbc";
const LINE = "━━━━━━━━━━━━━━";
const TZ_OFFSET_MIN = 300;
const DAILY_LIMIT = 2;
const MAX_UIDS = 100;
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function numOr(v, d) { return (v == null || isNaN(Number(v))) ? d : Number(v); }
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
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
const GIVEN_KEYS = ["added", "given", "likesgiven", "givenlikes", "likesadded", "addedlikes", "likegiven", "gained", "likes", "likesgivenbyapi", "totallikesgiven", "likesgivenbybot"];
const BEFORE_KEYS = ["before", "likesbefore", "beforelikes", "likesbeforecommand", "beforecommand", "likebefore"];
const AFTER_KEYS = ["after", "likesafter", "afterlikes", "likesaftercommand", "aftercommand", "likeafter"];
const NAME_KEYS = ["name", "playername", "playernickname", "nickname", "nick"];
const REGION_KEYS = ["region", "country", "countrycode", "countryname"];
async function getStats() { return (await db.bot.get("stats", { total: 0, todayDate: "", today: 0 })) || { total: 0, todayDate: "", today: 0 }; }
async function setStats(s) { await db.bot.set("stats", s); }
async function getUids() { return (await db.bot.get("uids", [])) || []; }
async function setUids(a) { await db.bot.set("uids", a); }
async function getLimits() { return (await db.bot.get("limits", {})) || {}; }
async function limitFor(userId) { const l = await getLimits(); const v = l[String(userId)]; return (v != null && !isNaN(Number(v))) ? Number(v) : DAILY_LIMIT; }
async function useCount(userId) { const d = pkDate(pkNow()); return (await db.bot.get("u:" + userId + ":" + d, 0)) || 0; }
async function useInc(userId) { const d = pkDate(pkNow()); const n = ((await db.bot.get("u:" + userId + ":" + d, 0)) || 0) + 1; try { await db.bot.set("u:" + userId + ":" + d, n, { ttl: 172800 }); } catch (e) { await db.bot.set("u:" + userId + ":" + d, n); } return n; }
async function getFjoin() { const v = await db.bot.get("fjoin", null); return (v && v.length) ? v : []; }
function joinKb(fj) { const rows = []; for (let i = 0; i < fj.length; i++) rows.push([{ text: "➕ " + (fj[i].title || "Join"), url: fj[i].link }]); return { inline_keyboard: rows }; }
async function send(chatId, text, kb) {
  const p = { chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true };
  if (kb) p.reply_markup = kb;
  try { const r = await Api.sendMessage(p); if (!(r && r.ok === false)) return; } catch (e) {}
  try { await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") }); } catch (e) {}
}
async function recordSend(uid, given, name, region, after) {
  const st = await getStats(); const today = pkDate(pkNow());
  st.total = (st.total || 0) + (given || 0);
  if (st.todayDate !== today) { st.todayDate = today; st.today = 0; }
  st.today = (st.today || 0) + (given || 0);
  await setStats(st);
  let uids = await getUids(); let found = null;
  for (let i = 0; i < uids.length; i++) if (uids[i].uid === uid) found = uids[i];
  if (!found) { found = { uid: uid, name: "", region: "", totalGiven: 0, count: 0 }; uids.unshift(found); }
  if (name) found.name = name; if (region) found.region = region;
  found.totalGiven = (found.totalGiven || 0) + (given || 0);
  found.count = (found.count || 0) + 1; if (after != null) found.after = after;
  if (uids.length > MAX_UIDS) uids = uids.slice(0, MAX_UIDS);
  await setUids(uids);
}
// ---- callback body ----
const opt = (typeof tbl_options !== "undefined" && tbl_options) ? tbl_options : {};
const to = opt.chatId || null;
const uid = opt.uid || "—";
const userId = opt.userId || "";
const isOwn = Number(opt.own) === 1;
const ctype = opt.ctype || "private";
const dbg = Number(opt.dbg) === 1;
const pid = opt.pid || 0;
try {
  if (to && pid) { try { await Api.deleteMessage({ chat_id: to, message_id: pid }); } catch (e) {} }
  // response parse
  let resp = (typeof response !== "undefined" && response) ? response : null;
  const errObj = (typeof error !== "undefined" && error) ? error : null;
  let raw = "";
  if (typeof content !== "undefined" && content) raw = String(content);
  else if (resp && resp.content) raw = String(resp.content);
  else if (resp) { try { raw = JSON.stringify(resp.data || resp); } catch (e) {} }
  let j = (resp && resp.data && typeof resp.data === "object") ? resp.data : ((resp && typeof resp === "object" && !resp.data && !resp.status) ? resp : null);
  if (!j && raw) { try { j = JSON.parse(raw); } catch (e) {} }
  let given, before, after, name, region;
  if (j) {
    given = deepFind(j, GIVEN_KEYS, true, 0);
    before = deepFind(j, BEFORE_KEYS, true, 0);
    after = deepFind(j, AFTER_KEYS, true, 0);
    if (given == null && before != null && after != null) given = after - before;
    name = deepFind(j, NAME_KEYS, false, 0);
    region = deepFind(j, REGION_KEYS, false, 0);
  }
  const got = ((given != null && given > 0) || before != null || after != null);
  const errCode = errObj ? (errObj.code || errObj.message || "ERROR") : ((resp && resp.error && resp.error.code) ? resp.error.code : "");
  if (!to) { /* nothing */ }
  else if (!got && !j) {
    // asli fail / timeout
    let et = "⏳ <b>Server Abhi Busy Hai</b>\n" + LINE + "\n\n🆔 UID: <code>" + esc(uid) + "</code>\nThodi der baad dobara bhejein 🙏";
    if (dbg) { et += "\n\n⚠️ <code>" + esc(errCode || "NO DATA") + "</code>"; if (raw) et += "\n<code>" + esc(raw.slice(0, 500)) + "</code>"; }
    await send(to, et);
  } else {
    const g = numOr(given, 0);
    let statusLine;
    if (isOwn) { statusLine = "♾️ ꜱᴛᴀᴛᴜꜱ: <b>Unlimited</b>"; }
    else {
      const lim = await limitFor(userId);
      let used = await useCount(userId);
      if (got) used = await useInc(userId);
      const rem = Math.max(0, lim - used);
      statusLine = "📊 ʀᴇᴍᴀɪɴɪɴɢ ᴛᴏᴅᴀʏ: <b>" + rem + " / " + lim + "</b>";
    }
    const head = (g > 0) ? "✅𝗦𝗘𝗡𝗧 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬 🎁" : "ℹ️ <b>ALREADY MAXED</b> (0 added) 🎁";
    let t = head + "\n✅ ɴᴀᴍᴇ: " + esc(name || "—") + "\n🆔 ᴜɪᴅ: " + esc(uid) + "\n🌍 ʀᴇɢɪᴏɴ: " + esc(region || "—") + "\n❄️ ʙᴇғᴏʀᴇ: " + (before != null ? before : "—") + "\n🧩 ɢɪᴠᴇɴ: " + g + "\n🍁 ᴀғᴛᴇʀ: " + (after != null ? after : "—") + "\n" + LINE + "\n" + statusLine + "\n🤝 ᴅᴍ: " + OWNER_TAG;
    if (dbg && (g === 0 || before == null || after == null) && raw) t += "\n\n<i>API response (debug):</i>\n<code>" + esc(raw.slice(0, 600)) + "</code>";
    if (got) { try { await recordSend(uid, g, name, region, after); } catch (e) {} }
    await send(to, t);
    if (!isOwn) { try { const fj = await getFjoin(); if (fj.length) await send(to, "📢 <b>Official Channel + Group Join Karein</b> 👇\n<i>(zyada free likes aur updates ke liye)</i>", joinKb(fj)); } catch (e) {} }
  }
} catch (e) {
  try { if (to) await Api.sendMessage({ chat_id: to, text: "⚠️ Result error: " + String((e && (e.message)) || e).slice(0, 300) }); } catch (e2) {}
}
