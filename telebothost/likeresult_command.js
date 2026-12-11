// LEGEND CHEATS - HTTP callback. TeleBotHost command ka naam: likeresult
// Ye * command ke Send Likes / Test API ke HTTP success/error callback se chalta hai.
// Globals (callback me): response, content, http_response, error, tbl_options.
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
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
const opt = (typeof tbl_options !== "undefined" && tbl_options) ? tbl_options : {};
const to = opt.chatId || null;
const uid = opt.uid || "—";
let resp = (typeof response !== "undefined" && response) ? response : ((typeof error !== "undefined" && error) ? error : null);
let raw = "";
if (typeof content !== "undefined" && content) raw = String(content);
else if (resp && resp.content) raw = String(resp.content);
else if (resp) { try { raw = JSON.stringify(resp.data || resp); } catch (e) {} }
let j = (resp && resp.data && typeof resp.data === "object") ? resp.data : null;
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
const errCode = (resp && resp.error && resp.error.code) ? resp.error.code : "";
const status = (resp && resp.status) ? resp.status : "";
let t = "✅𝗦𝗘𝗡𝗧 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟𝗟𝗬 🎁\n✅ ɴᴀᴍᴇ: " + esc(name || "—") + "\n🆔 ᴜɪᴅ: " + esc(uid) + "\n🌍 ʀᴇɢɪᴏɴ: " + esc(region || "—") + "\n❄️ ʙᴇғᴏʀᴇ: " + (before != null ? before : "—") + "\n🧩 ɢɪᴠᴇɴ: " + (given != null ? given : 0) + "\n🍁 ᴀғᴛᴇʀ: " + (after != null ? after : "—") + "\n❤️‍🩹 𝐎ᴡɴᴇʀ: @LEGEND CHEATS";
if ((given == null || given === 0 || before == null || after == null) && raw) t += "\n\n<i>API response (debug):</i>\n<code>" + esc(raw.slice(0, 800)) + "</code>";
if (errCode) t += "\n\n⚠️ <code>" + esc(errCode) + (status ? " (" + status + ")" : "") + "</code>";
if (to) {
  try { await Api.sendMessage({ chat_id: to, text: t, parse_mode: "HTML", disable_web_page_preview: true }); }
  catch (e) { try { await Api.sendMessage({ chat_id: to, text: t.replace(/<[^>]+>/g, "") }); } catch (e2) {} }
}
