// LEGEND CHEATS - Public Likes bot. TeleBotHost command: *   (MAIN command)
// ZAROORI: ek aur command banao -> naam: likeres   (result callback)
// Like async HTTP callback se jaata hai (plan-limit block nahi karti).
// Group: sirf /start /help /like. DM: /start /help /like + /admin 313 (owner panel).
const OWNERS = ["7960731102", "7267155725"];
const ADMIN_CODE = "313";
const OWNER_TAG = "@Atifrazabbc";
const VER = "LC v55";
const BRAND = "𝐋𝐄𝐆𝐄𝐍𝐃 𝐂𝐇𝐄𝐀𝐓𝐒";
const LINE = "━━━━━━━━━━━━━━";
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 55000;
const DAILY_LIMIT = 2;
const MAX_GROUPS = 200;
const DEFAULT_FJOIN = [
  { title: "Official Channel", link: "https://t.me/atifbbcofc", chatId: "-1005913110207" },
  { title: "Official Likes Group", link: "https://t.me/+Pbl2MZzu56E1OTU0", chatId: "-5341776054" }
];
function isOwner(uid) { return OWNERS.indexOf(String(uid)) !== -1; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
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
async function getGroups() { return (await db.bot.get("groups", {})) || {}; }
async function setGroups(o) { await db.bot.set("groups", o); }
async function getUids() { return (await db.bot.get("uids", [])) || []; }
async function setUids(a) { await db.bot.set("uids", a); }
async function getStats() { return (await db.bot.get("stats", { total: 0, todayDate: "", today: 0 })) || { total: 0, todayDate: "", today: 0 }; }
async function setStats(s) { await db.bot.set("stats", s); }
async function getLimits() { return (await db.bot.get("limits", {})) || {}; }
async function setLimits(o) { await db.bot.set("limits", o); }
async function limitFor(userId) { const l = await getLimits(); const v = l[String(userId)]; return (v != null && !isNaN(Number(v))) ? Number(v) : DAILY_LIMIT; }
async function useCount(userId) { const d = pkDate(pkNow()); return (await db.bot.get("u:" + userId + ":" + d, 0)) || 0; }
function setParam(url, names, val) {
  for (let i = 0; i < names.length; i++) { const re = new RegExp("([?&]" + names[i] + "=)[^&#]*", "i"); if (re.test(url)) return url.replace(re, "$1" + encodeURIComponent(val)); }
  return url + (url.indexOf("?") === -1 ? "?" : "&") + names[0] + "=" + encodeURIComponent(val);
}
function buildFrom(u, key, uid, region) {
  u = String(u || "");
  u = u.replace(/\{uid\}/gi, encodeURIComponent(uid)).replace(/\{key\}/gi, encodeURIComponent(key || ""));
  u = setParam(u, ["uid", "player_id", "playerid", "player", "id"], uid);
  if (key) u = setParam(u, ["key", "apikey", "api_key", "token"], key);
  if (region) u = setParam(u, ["region"], region);
  else if (!/[?&]region=/i.test(u)) u = setParam(u, ["region"], "pk");
  return u;
}
async function buildUrl(uid, region) { return buildFrom(await getApiUrl(), await getApiKey(), uid, region); }
function parseRU(text) {
  const toks = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (toks.length >= 2 && !/^\d+$/.test(toks[0])) return { region: toks[0].toLowerCase(), id: (toks[1] || "").replace(/\D/g, "") };
  return { region: "", id: (toks[0] || "").replace(/\D/g, "") };
}
function maskUrl(u) { u = String(u || ""); return u ? (u.length > 60 ? u.slice(0, 57) + "..." : u) : "— (set nahi)"; }
function maskKey(k) { k = String(k || ""); if (!k) return "— (set nahi)"; return k.length <= 4 ? "****" : k.slice(0, 2) + "****" + k.slice(-2); }
function joinKb(fj) {
  const rows = [];
  for (let i = 0; i < fj.length; i++) rows.push([{ text: "➕ " + (fj[i].title || "Join"), url: fj[i].link }]);
  return { inline_keyboard: rows };
}
async function joinFooter(chatId) {
  const fj = await getFjoin();
  if (!fj || !fj.length) return;
  await sendKb(chatId, "📢 <b>Official Channel + Group Join Karein</b> 👇\n<i>(zyada free likes aur updates ke liye)</i>", joinKb(fj));
}
// ===== async like fire -> result "likeres" command deta hai =====
async function fireLike(chatId, uidDisp, userId, isOwn, ctype, showDebug, url) {
  const pid = await sendKb(chatId, "🔄 <code>" + esc(uidDisp) + "</code> par <b>likes</b> bhej raha hoon... ⏳");
  try {
    HTTP.get({
      url: url,
      success: "/likeres",
      error: "/likeres",
      tbl_options: { chatId: String(chatId), pid: (pid || 0), uid: String(uidDisp), userId: String(userId), own: (isOwn ? 1 : 0), ctype: String(ctype), dbg: (showDebug ? 1 : 0) },
      timeout: HTTP_TIMEOUT
    });
  } catch (e) {
    try { await Api.deleteMessage({ chat_id: chatId, message_id: pid }); } catch (e2) {}
    try { await sendKb(chatId, "⏳ Server busy, thodi der baad dobara bhejein 🙏", (isOwn && ctype === "private") ? MENU : (ctype === "private" ? RM_KB : undefined)); } catch (e3) {}
  }
}
// ===== menus (owner panel) =====
const B_SENDLIKE = "📤 Send Likes", B_UIDS = "🆔 My UIDs", B_TESTAPI = "🧪 Test API";
const B_SETAPI = "🔧 Set API", B_SETKEY = "🔑 Set Key", B_SHOWAPI = "📄 View API/Key";
const B_CLEARAPI = "♻️ Clear API", B_VIEWG = "📢 View Groups", B_SETLIMIT = "🎚 Set Limit";
const B_CLEAR = "🧹 Clear Stats", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_SENDLIKE }], [{ text: B_UIDS }, { text: B_TESTAPI }], [{ text: B_VIEWG }, { text: B_SETLIMIT }], [{ text: B_SETAPI }, { text: B_SETKEY }], [{ text: B_CLEARAPI }, { text: B_SHOWAPI }], [{ text: B_CLEAR }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
const RM_KB = { remove_keyboard: true };
async function ownerPanel(chatId) {
  const url = await getApiUrl(); const key = await getApiKey(); const st = await getStats(); const gr = await getGroups();
  const today = pkDate(pkNow()); const todayN = (st.todayDate === today) ? (st.today || 0) : 0;
  const body = "👑 <b>LEGEND CHEATS</b> <i>(" + VER + ")</i> — <b>ADMIN</b>\n\n" +
    "🕒 PK time: <b>" + show12(pkHM(pkNow())) + "</b>\n" +
    "🔧 API: " + (url ? "✅" : "❌") + "   🔑 Key: " + (key ? "✅" : "⚪") + "\n" +
    "❤️ Total Sent: <b>" + (st.total || 0) + "</b> · 📅 Today: <b>" + todayN + "</b>\n" +
    "📢 Active groups: <b>" + Object.keys(gr).length + "</b>\n\n" +
    "📤 Send Likes · 🧪 Test API · 🆔 My UIDs\n📢 View Groups · 🎚 Set Limit";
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
async function viewGroups(chatId) {
  const gr = await getGroups(); const ids = Object.keys(gr);
  if (!ids.length) return sendKb(chatId, "📢 <b>Active Groups</b>\n\nAbhi tak koi group record nahi hua.\n(Bot jis group me message dekhta hai wo yahan aayega.)", MENU);
  let body = "📢 <b>Active Groups</b> (" + ids.length + ")\n" + LINE + "\n";
  for (let i = 0; i < ids.length && i < 40; i++) {
    const g = gr[ids[i]];
    const link = g.username ? ("https://t.me/" + g.username) : "—";
    body += "\n" + (i + 1) + ") <b>" + esc(g.title || "—") + "</b>\n   🆔 <code>" + esc(ids[i]) + "</code>\n   🔗 " + esc(link);
  }
  await sendKb(chatId, body, MENU);
}
async function recordGroup(chat) {
  if (!chat || (chat.type !== "group" && chat.type !== "supergroup")) return;
  const gr = await getGroups();
  gr[String(chat.id)] = { title: chat.title || "", username: chat.username || "", ts: Date.now() };
  const ids = Object.keys(gr);
  if (ids.length > MAX_GROUPS) { ids.sort(function (a, b) { return (gr[a].ts || 0) - (gr[b].ts || 0); }); delete gr[ids[0]]; }
  await setGroups(gr);
}
// ===== DM interfaces =====
async function dmStart(chatId, own) {
  const txt = "🎁 <b>" + BRAND + "</b>\n" + LINE + "\n\n👑 Ye <b>Atif Raza BBC</b> ka official <b>Free Fire Likes</b> bot hai.\n\n✅ Aap daily <b>FREE LIKES</b> le sakte hain!\n\n📝 Aise bhejein:\n<code>/like pk 123456789</code>\n<i>(region + UID)</i>\n\n📊 Daily limit: <b>" + DAILY_LIMIT + "</b>\nℹ️ Madad: /help\n🤝 ᴅᴍ: " + OWNER_TAG;
  await sendKb(chatId, txt, own ? MENU : RM_KB);
  if (!own) await joinFooter(chatId);
}
async function showHelp(chatId) {
  await sendKb(chatId, "ℹ️ <b>HELP — Kaise Likes Lein</b>\n" + LINE + "\n\n📝 Command aise bhejein:\n\n<code>/like 123456789</code>\n<i>(sirf UID — region default PK)</i>\n\n<code>/like pk 123456789</code>\n<i>(region + UID)</i>\n\n📊 Har user ki daily limit: <b>" + DAILY_LIMIT + "</b>\n📈 Limit barhane ke liye: " + OWNER_TAG);
  await joinFooter(chatId);
}
async function groupStart(chatId) {
  await sendKb(chatId, "🎁 <b>" + BRAND + "</b>\n" + LINE + "\n\n👑 Ye <b>Atif Raza BBC</b> ka official <b>Free Fire Likes</b> bot hai.\n\n✅ Yahan se daily <b>FREE LIKES</b> milti hain!\n\n📝 <code>/like pk 123456789</code>\nℹ️ Madad: /help\n🤝 ᴅᴍ: " + OWNER_TAG);
  await joinFooter(chatId);
}
async function likeFlow(chatId, userId, ctype, idText) {
  const own = isOwner(userId);
  if (!own) {
    const lim = await limitFor(userId);
    const used = await useCount(userId);
    if (used >= lim) return sendKb(chatId, "⚠️ <b>Daily Limit Reached</b>\n" + LINE + "\n\nAaj aap apni <b>" + lim + "</b> likes limit use kar chuke hain.\n\n📈 Limit barhane ke liye admin se raabta karein:\n👉 " + OWNER_TAG);
  }
  const p = parseRU(idText); const id = p.id; const region = p.region;
  if (!/^\d{3,}$/.test(id)) return sendKb(chatId, "🆔 <b>UID theek nahi.</b>\nAise bhejein:\n<code>/like pk 123456789</code>\n(region + UID)");
  const url = await buildUrl(id, region);
  await fireLike(chatId, id, userId, own, ctype, own, url);
}
// ===== router =====
const _text = ((msg && msg.text) || "").trim();
const _uid = user && user.id;
const _ctype = (chat && chat.type) || "private";
const _chatId = chat && chat.id;
try {
  if (!_text || !_chatId) {
    // service message (member add/left, photo, etc) -> bilkul chup raho
  } else {
    const own = isOwner(_uid);
    const isCmd = _text.charAt(0) === "/";
    const cmd = isCmd ? _text.split(/\s+/)[0].slice(1).split("@")[0].toLowerCase() : "";
    const arg = isCmd ? _text.replace(/^\/\S+\s*/, "").trim() : "";
    if (_ctype !== "private") {
      try { await recordGroup(chat); } catch (e) {}
      if (cmd === "like") await likeFlow(_chatId, _uid, _ctype, arg);
      else if (cmd === "help") await showHelp(_chatId);
      else if (cmd === "start") await groupStart(_chatId);
    } else {
      if (cmd === "admin") {
        if (arg === ADMIN_CODE && own) { await setState(_uid, ""); await ownerPanel(_chatId); }
      }
      else if (cmd === "like") { await likeFlow(_chatId, _uid, _ctype, arg); }
      else if (cmd === "help") { await showHelp(_chatId); }
      else if (cmd === "start") { await setState(_uid, ""); await dmStart(_chatId, own); }
      else if (own) {
        if (_text === B_CANCEL) { await setState(_uid, ""); await ownerPanel(_chatId); }
        else if (_text === B_SENDLIKE) { await setState(_uid, "s_uid"); await sendKb(_chatId, "📤 <b>Send Likes</b>\nRegion + UID bhejein:\n<code>pk 123456789</code>\n(ya sirf UID)", WIZ_KB); }
        else if (_text === B_TESTAPI) { await setState(_uid, "t_api"); await sendKb(_chatId, "🧪 <b>Test API</b> (step 1/3)\n\nJo API test karni hai uski <b>poori URL</b> bhejein.\n<i>({uid}/{key} ya uid=&key= dono ok)</i>\nMisaal: <code>https://site.com/like?uid=&key=&region=pk</code>", WIZ_KB); }
        else if (_text === B_UIDS) { await setState(_uid, ""); await showUids(_chatId); }
        else if (_text === B_VIEWG) { await setState(_uid, ""); await viewGroups(_chatId); }
        else if (_text === B_SETAPI) { await setState(_uid, "set_api"); await sendKb(_chatId, "🔧 <b>Set API</b>\nPoori API URL bhejein. <code>uid=</code>/<code>key=</code> khaali chhor dein (ya {uid}/{key}).\nMisaal: <code>https://site.com/like?uid=&key=&region=pk</code>", WIZ_KB); }
        else if (_text === B_SETKEY) { await setState(_uid, "set_key"); await sendKb(_chatId, "🔑 <b>Set Key</b>\nAPI key bhejein:", WIZ_KB); }
        else if (_text === B_CLEARAPI) { await setApiUrl(""); await setApiKey(""); await setState(_uid, ""); await sendKb(_chatId, "♻️ <b>API CLEARED</b>\n\nPurani API + Key poori tarah hata di.\nAb 🔧 <b>Set API</b> se nayi API daalein.", MENU); }
        else if (_text === B_SHOWAPI) { await setState(_uid, ""); await showApiCfg(_chatId); }
        else if (_text === B_SETLIMIT) { await setState(_uid, "setlimit"); await sendKb(_chatId, "🎚 <b>Set / Change Limit</b>\n" + LINE + "\n\nUser ki <b>Chat ID</b> + value bhejein:\n\n<code>123456789 10</code> → limit = 10\n<code>123456789 +5</code> → 5 barhao\n<code>123456789 -3</code> → 3 ghatao\n<code>123456789 0</code> → remove (default " + DAILY_LIMIT + ")", WIZ_KB); }
        else if (_text === B_CLEAR) { await setUids([]); await setStats({ total: 0, todayDate: "", today: 0 }); await setState(_uid, ""); await sendKb(_chatId, "🧹 Stats/UIDs saaf.", MENU); }
        else {
          const st = await getState(_uid);
          if (st === "set_api") { if (!/^https?:\/\//i.test(_text)) { await sendKb(_chatId, "❌ Galat URL. http/https wali poori URL bhejein.", WIZ_KB); } else { await setApiUrl(_text.replace(/\s/g, "")); await setState(_uid, ""); await sendKb(_chatId, "✅ API set.\n<code>" + esc(maskUrl(_text.replace(/\s/g, ""))) + "</code>\nAb 🔑 Set Key karein (agar ki hai).", MENU); } }
          else if (st === "set_key") { await setApiKey(_text.trim()); await setState(_uid, ""); await sendKb(_chatId, "✅ Key set: <code>" + esc(maskKey(_text.trim())) + "</code>", MENU); }
          else if (st === "t_api") { if (!/^https?:\/\//i.test(_text)) { await sendKb(_chatId, "❌ Galat URL. http/https wali URL bhejein.", WIZ_KB); } else { await db.bot.set("tturl:" + _uid, _text.replace(/\s/g, "")); await setState(_uid, "t_key"); await sendKb(_chatId, "🧪 <b>Test API</b> (step 2/3)\n\nIs API ki <b>Key</b> bhejein.\n(agar key nahi hai to <code>-</code> bhejein)", WIZ_KB); } }
          else if (st === "t_key") { const k = _text.trim() === "-" ? "" : _text.trim(); await db.bot.set("ttkey:" + _uid, k); await setState(_uid, "t_uid"); await sendKb(_chatId, "🧪 <b>Test API</b> (step 3/3)\n\nTest <b>UID</b> bhejein:\n<code>pk 123456789</code> ya sirf <code>123456789</code>", WIZ_KB); }
          else if (st === "t_uid") { const p = parseRU(_text); if (!/^\d{3,}$/.test(p.id)) { await sendKb(_chatId, "UID aise bhejein: <code>pk 123456789</code> ya sirf <code>123456789</code>", WIZ_KB); } else { const tu = (await db.bot.get("tturl:" + _uid, "")) || await getApiUrl(); const tk = (await db.bot.get("ttkey:" + _uid, "")); await setState(_uid, ""); const url = buildFrom(tu, tk, p.id, p.region); await fireLike(_chatId, p.id, _uid, true, "private", true, url); } }
          else if (st === "s_uid") { const p = parseRU(_text); if (!/^\d{3,}$/.test(p.id)) { await sendKb(_chatId, "UID aise bhejein: <code>pk 123456789</code> ya sirf <code>123456789</code>", WIZ_KB); } else { await setState(_uid, ""); const url = await buildUrl(p.id, p.region); await fireLike(_chatId, p.id, _uid, true, "private", true, url); } }
          else if (st === "setlimit") {
            const mm = _text.trim().match(/^(-?\d+)\s+([+-]?\d+)$/);
            if (!mm) { await sendKb(_chatId, "Format galat:\n<code>123456789 10</code> / <code>+5</code> / <code>-3</code> / <code>0</code>", WIZ_KB); }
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
                await sendKb(_chatId, "✅ <code>" + esc(tid) + "</code> ki limit <b>default (" + DAILY_LIMIT + ")</b> par reset.", MENU);
                try { await Api.sendMessage({ chat_id: tid, text: "ℹ️ Aapki daily likes limit ab default <b>" + DAILY_LIMIT + "</b> per day hai. — " + OWNER_TAG, parse_mode: "HTML" }); } catch (e) {}
              } else {
                limits[tid] = nl; await setLimits(limits);
                await sendKb(_chatId, "✅ <code>" + esc(tid) + "</code> ki daily limit ab <b>" + nl + "</b> (pehle " + cur + ").", MENU);
                try { await Api.sendMessage({ chat_id: tid, text: "🎉 <b>Congratulations!</b>\n" + LINE + "\n\nAapki daily likes limit ab <b>" + nl + "</b> per day hai.\n\nEnjoy! 🎁 — " + OWNER_TAG, parse_mode: "HTML" }); } catch (e) {}
              }
            }
          }
          else { await dmStart(_chatId, true); }
        }
      }
      else {
        await dmStart(_chatId, false);
      }
    }
  }
} catch (e) {
  try { if (isOwner(_uid) && _ctype === "private" && _chatId) await Api.sendMessage({ chat_id: _chatId, text: "⚠️ Bot error (" + VER + "): " + String((e && (e.stack || e.message)) || e).slice(0, 900) }); } catch (e2) {}
}
