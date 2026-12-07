// =====================================================================
//  LEGEND CHEATS — Scheduler + API Bot  (TeleBotHost, command: *)
//  Do system ek saath:
//   1) MESSAGES  → chat ID + message + time + din  (bot bhejta hai)
//   2) APIs      → API endpoint + time + din        (bot call karta hai, likes count save)
//  Auto chalane ke liye alag "tick" command + cron-job.org (har 1 min).
// =====================================================================

const OWNERS = ["7960731102", "7267155725"];   // sirf ye chat IDs bot chala sakti hain
const VER = "LC v13";
// ============================================================================
//  APNI API URLs YAHAN DAALEIN (TeleBotHost code editor me — Telegram me KABHI nahi).
//  Jis number ke saamne URL daaloge, Telegram me "🔗 Add API" me WAHI number chunna.
//  Misaal: pehli API ke liye niche pehli "" ki jagah ye likhein:
//    "https://api.site.com/like?uid=123&key=abc"
//  Khaali "" waale slots list me nahi aayenge.
// ============================================================================
const API_URLS = [
  "", "", "", "", "", "", "", "", "", "",   //  1 - 10
  "", "", "", "", "", "", "", "", "", "",   // 11 - 20
  "", "", "", "", "", "", "", "", "", "",   // 21 - 30
  "", "", "", "", "", "", "", "", "", "",   // 31 - 40
  "", "", "", "", "", "", "", "", "", ""    // 41 - 50
];
function slotUrl(i) { return String((API_URLS[i] == null ? "" : API_URLS[i])).trim(); }
function filledSlots() { const a = []; for (let i = 0; i < API_URLS.length; i++) if (slotUrl(i)) a.push(i); return a; }
const TZ_OFFSET_MIN = 300;                      // Pakistan time = UTC + 5:00
const MAX_MSGS = 30;
const MAX_HIST = 60;                            // ek API ki itni history rakho

function isOwner(uid) { return OWNERS.indexOf(String(uid)) !== -1; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function msgId(r) { if (!r) return null; if (r.message_id) return r.message_id; if (r.result && r.result.message_id) return r.result.message_id; return null; }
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
  let h = parseInt(m[1], 10); const min = m[2] ? parseInt(m[2], 10) : 0; const ap = m[3];
  if (min > 59) return null;
  if (ap) { if (h < 1 || h > 12) return null; if (ap === "pm" && h !== 12) h += 12; if (ap === "am" && h === 12) h = 0; }
  else if (h > 23) return null;
  return pad(h) + ":" + pad(min);
}
function show12(hm) { const p = hm.split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
function hmMin(hm) { const p = String(hm || "0:0").split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
// Agar diya hua time aaj already aa chuka/guzar chuka hai to "today" lauta (aaj skip, kal chale);
// warna "" (aaj hi future time par chale). Isse save/edit par turant call nahi hoti.
function firstFireDate(hm) { const now = pkNow(); return (hmMin(pkHM(now)) >= hmMin(hm)) ? pkDate(now) : ""; }

// ---------- buttons ----------
// Main menu (chhota): 2 section
const B_SCHEDMENU = "📅 Schedules", B_APIMENU = "🔗 API System";
// Schedules (message) section
const B_ADD = "➕ Add Schedule", B_MSGS = "📋 All Schedules", B_TEST = "🧪 Test", B_DEL = "🗑 Delete One", B_CLEAR = "🧹 Clear All";
// API section
const B_USEAPI = "🔗 Use API", B_APIS = "📋 All APIs", B_RESULT = "📊 Result", B_TESTAPI = "🧪 Test API", B_EDITAPI = "✏️ Edit API", B_DELAPI = "🗑 Delete API", B_CLEARAPI = "🧹 Clear APIs";
const B_BACK = "⬅️ Back", B_DONE = "✅ Done", B_CANCEL = "✖️ Cancel";
const MENU = { keyboard: [[{ text: B_SCHEDMENU }], [{ text: B_APIMENU }]], resize_keyboard: true };
const SCHED_MENU = { keyboard: [[{ text: B_ADD }], [{ text: B_MSGS }, { text: B_TEST }], [{ text: B_DEL }, { text: B_CLEAR }], [{ text: B_BACK }]], resize_keyboard: true };
const API_MENU = { keyboard: [[{ text: B_USEAPI }], [{ text: B_APIS }, { text: B_RESULT }], [{ text: B_TESTAPI }, { text: B_EDITAPI }], [{ text: B_DELAPI }, { text: B_CLEARAPI }], [{ text: B_BACK }]], resize_keyboard: true };
const WIZ_KB = { keyboard: [[{ text: B_CANCEL }]], resize_keyboard: true };
const MSG_KB = { keyboard: [[{ text: B_DONE }], [{ text: B_CANCEL }]], resize_keyboard: true };

// ---------- storage ----------
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getApis() { return (await db.bot.get("apis", [])) || []; }
async function setApis(a) { await db.bot.set("apis", a); }
async function getState(uid) { return (await db.bot.get("state:" + uid, "")) || ""; }
async function setState(uid, s) { await db.bot.set("state:" + uid, s); }
async function getDraft() { return (await db.bot.get("draft", null)); }
async function setDraft(d) { await db.bot.set("draft", d); }
async function getADraft() { return (await db.bot.get("adraft", null)); }
async function setADraft(d) { await db.bot.set("adraft", d); }

function schedLine(s, i) {
  return "<b>" + (i + 1) + ".</b> → <code>" + esc(s.target) + "</code>\n   ⏰ " + show12(s.time) + " PK · " + s.msgs.length + " msg · " + s.days + " din baaqi";
}
function shortUrl(u) { u = String(u || ""); return u.length > 48 ? u.slice(0, 45) + "..." : u; }
function todayLikes(api, today) { let t = 0; const h = api.history || []; for (let i = 0; i < h.length; i++) if (h[i].date === today) t += (h[i].likes || 0); return t; }
function lastUid(api) { const h = api.history || []; for (let i = h.length - 1; i >= 0; i--) if (h[i] && h[i].uid) return String(h[i].uid); return api.uid ? String(api.uid) : ""; }
function apiLine(api, i, today) {
  const uid = lastUid(api);
  return "<b>" + (i + 1) + ".</b> " + esc(api.name || ("API " + (i + 1))) + "\n   ⏰ " + show12(api.time) + " PK · " + api.days + " din baaqi\n   👍 Aaj: " + todayLikes(api, today) + " · Total: " + (api.total || 0) + "\n   🆔 UID: <code>" + (uid ? esc(uid) : "— (abhi run nahi hua)") + "</code>";
}

// ---------- panels ----------
async function panel(chatId) {
  const scheds = await getScheds(); const apis = await getApis();
  let body = "👑 <b>LEGEND CHEATS</b> <i>(" + VER + ")</i>\n<i>Owner · Atif Raza</i>\n\n" +
    "Abhi Pakistan time: <b>" + show12(pkHM(pkNow())) + "</b>\n\n" +
    "📅 Messages: <b>" + scheds.length + "</b>  ·  🔗 APIs: <b>" + apis.length + "</b>\n\n" +
    "Kya kholna hai?";
  await send(chatId, body, MENU);
}
async function schedMenu(chatId) {
  const scheds = await getScheds();
  await send(chatId, "📅 <b>Schedules (Messages)</b>\n\nKul: <b>" + scheds.length + "</b>\n\n➕ Add Schedule · 📋 All Schedules · 🧪 Test · 🗑 Delete One · 🧹 Clear All", SCHED_MENU);
}
async function apiMenu(chatId) {
  const apis = await getApis();
  await send(chatId, "🔗 <b>API System</b>\n\nKul APIs: <b>" + apis.length + "</b>\n\n🔗 Use API · 📋 All APIs · 📊 Result · 🧪 Test API · ✏️ Edit · 🗑 Delete · 🧹 Clear", API_MENU);
}
async function showScheds(chatId) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "📋 Koi message schedule nahi. ➕ Add Schedule se banayein.", SCHED_MENU);
  const body = "📋 <b>Messages</b> (" + scheds.length + ")\n\n" + scheds.map(schedLine).join("\n\n") + "\n\n🗑 Delete One · 🧹 Clear All";
  await send(chatId, body, SCHED_MENU);
}
async function showApis(chatId) {
  const apis = await getApis(); const today = pkDate(pkNow());
  let allToday = 0, allTotal = 0; for (let i = 0; i < apis.length; i++) { allToday += todayLikes(apis[i], today); allTotal += (apis[i].total || 0); }
  if (!apis.length) return send(chatId, "🔗 Koi API nahi. 🔗 Add API se banayein.", API_MENU);
  const body = "🔗 <b>APIs</b> (" + apis.length + ")\n👍 <b>Aaj total likes (sab APIs): " + allToday + "</b>\n🏆 <b>All-time total likes: " + allTotal + "</b>\n\n" +
    apis.map(function (a, i) { return apiLine(a, i, today); }).join("\n\n") +
    "\n\n📊 Result · ✏️ Edit API · 🗑 Delete API · 🧹 Clear APIs";
  await send(chatId, body, API_MENU);
}

// ---------- MESSAGE wizard ----------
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

// ---------- API wizard ----------
// URL ko "safe" form se asli URL banata hai taake Telegram link-preview na kare (warna API khud call ho jati hai).
// Samajhta hai: normal URL, bina https:// wali, [.]/(dot)/ dot dots, hxxp, aur beech ki spaces.
function normalizeUrl(s) {
  let u = String(s || "").trim();
  u = u.replace(/​|‌|‍/g, "");          // zero-width hatao
  u = u.replace(/\s*\[\s*dot\s*\]\s*/gi, ".");         // [dot] -> .
  u = u.replace(/\s*\(\s*dot\s*\)\s*/gi, ".");         // (dot) -> .
  u = u.replace(/\s+dot\s+/gi, ".");                   //  dot  -> .
  u = u.replace(/\[\s*\.\s*\]/g, ".").replace(/\(\s*\.\s*\)/g, "."); // [.] (.) -> .
  u = u.replace(/^\s*h(?:xx|tt)ps?\s*:\s*\/\s*\//i, function (m) { return /s/i.test(m) ? "https://" : "http://"; });
  u = u.replace(/\s+/g, "");                            // baaqi spaces hatao
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;     // scheme na ho to laga do
  return u;
}
async function apiStart(chatId, uid, editId) {
  const fs = filledSlots();
  if (!fs.length) return send(chatId, "⚠️ Abhi code me koi API URL nahi daali.\n\nTeleBotHost → <code>*</code> command → <b>API_URLS</b> list me kisi slot ki \"\" ki jagah apni URL daalein → Save. Phir yahan 🔗 Use API karein.", API_MENU);
  await setADraft({ slot: -1, url: "", time: "", days: 1, editId: editId || null });
  await setState(uid, "a_slot");
  await send(chatId, (editId ? "✏️ <b>API Edit</b>" : "🔗 <b>Use API</b>") + "\n\n1) <b>Kaunsi API?</b> Sirf <b>number</b> bhejein — jo aapne code ki API_URLS list me daala (jaise <code>1</code>, <code>2</code>, <code>3</code>...).\n\n(URL yahan nahi aati — wo code me hai, Telegram ko pata nahi chalta.)", WIZ_KB);
}
async function apiText(chatId, uid, st, text) {
  const d = await getADraft();
  if (!d) { await setState(uid, ""); return panel(chatId); }
  if (st === "a_slot") {
    const n = parseInt(String(text).trim(), 10);
    const idx = n - 1;
    if (!(idx >= 0 && idx < API_URLS.length) || !slotUrl(idx)) return send(chatId, "Us number (" + (n || "?") + ") par code me koi API URL nahi mili. Jo number aapne API_URLS me bhara wahi bhejein (1-" + API_URLS.length + "):", WIZ_KB);
    d.slot = idx; d.url = slotUrl(idx); await setADraft(d); await setState(uid, "a_time");
    return send(chatId, "✅ Slot <b>" + n + "</b> (API " + n + ") chun liya.\n\n2) <b>Kitne baje</b> chalani hai? (PK) Jaise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
  }
  if (st === "a_time") {
    const hm = parseTime(text);
    if (!hm) return send(chatId, "Time galat. Aise: <code>2:30 PM</code> ya <code>14:30</code>", WIZ_KB);
    d.time = hm; await setADraft(d); await setState(uid, "a_days");
    return send(chatId, "3) <b>Kitne din</b> tak? Number, jaise <code>1</code> ya <code>10</code>.", WIZ_KB);
  }
  if (st === "a_days") {
    const n = parseInt(text.trim(), 10);
    if (!(n >= 1)) return send(chatId, "Kitne din? Number likhein:", WIZ_KB);
    d.days = n; await setADraft(d); return apiSave(chatId, uid);
  }
}
async function apiSave(chatId, uid) {
  const d = await getADraft(); const apis = await getApis();
  let api;
  if (d.editId) {
    api = null; for (let i = 0; i < apis.length; i++) if (apis[i].id === d.editId) api = apis[i];
    if (!api) { await setADraft(null); await setState(uid, ""); return send(chatId, "API nahi mili.", MENU); }
    api.url = d.url; api.slot = d.slot; api.time = d.time; api.days = d.days; api.lastDate = firstFireDate(d.time); api.name = "API " + (d.slot + 1); api.uid = urlUid(d.url);
  } else {
    api = { id: Date.now(), slot: d.slot, url: d.url, uid: urlUid(d.url), time: d.time, days: d.days, lastDate: firstFireDate(d.time), owner: String(chatId), history: [], total: 0, name: "API " + (d.slot + 1) };
    apis.push(api);
  }
  await setApis(apis); await setADraft(null); await setState(uid, "");
  await armTick(true);
  await send(chatId, "✅ <b>API " + (d.editId ? "update" : "save") + " ho gayi!</b> <i>(" + VER + ")</i>\n⏰ " + show12(api.time) + " PK · " + api.days + " din\n\n<b>Abhi call nahi ki — sirf save ki hai.</b> Time par khud chalegi.\n(Abhi aazmana ho to 🔗 APIs se API chun kar 🧪 Test karein.)", MENU);
}

// ---------- API call + result text ----------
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
// Object/array me kahin bhi (nested) key dhoondho (normalize kar ke); wantNum=true to number laao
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
const LIKE_KEYS = ["likesgiven", "likesadded", "givenlikes", "likegiven", "addedlikes", "likesgained", "added", "gained", "likes"];
const BEFORE_KEYS = ["likesbefore", "beforelikes", "before"];
const AFTER_KEYS = ["likesafter", "afterlikes", "after"];
const UID_KEYS = ["uid", "playerid", "playeruid", "id"];
const NICK_KEYS = ["playernickname", "nickname", "nick", "playername", "name"];
// URL se uid nikaalo (uid= / player_id= / id=)
function urlUid(url) { const m = String(url || "").match(/[?&](?:uid|player_id|playerid|playeruid|id)=([^&#]+)/i); return m ? decodeURIComponent(m[1]) : ""; }
async function callApi(url) {
  try {
    const res = await HTTP.get(url, { timeout: 20000 });
    const raw = respRaw(res).slice(0, 1200);
    if (res && res.ok === false) return { ok: false, likes: 0, err: "HTTP " + (res.status || "?"), raw: raw };
    const j = respJson(res);
    if (j) {
      let likes = deepFind(j, LIKE_KEYS, true, 0);
      const before = deepFind(j, BEFORE_KEYS, true, 0);
      const after = deepFind(j, AFTER_KEYS, true, 0);
      if (likes == null && before != null && after != null) likes = after - before;
      const okFlag = (j.success === false || j.status === false || j.status === "error") ? false : true;
      return {
        ok: okFlag,
        likes: (likes != null ? likes : 0),
        before: (before != null ? before : undefined),
        after: (after != null ? after : undefined),
        uid: deepFind(j, UID_KEYS, false, 0) || urlUid(url),
        nick: deepFind(j, NICK_KEYS, false, 0),
        raw: raw
      };
    }
    return { ok: true, likes: 0, raw: raw };
  } catch (e) { return { ok: false, likes: 0, err: String((e && e.message) || e).slice(0, 200) }; }
}
function apiResultText(prefix, r) {
  let t;
  if (!r.ok && !r.likes) { t = prefix + " ❌ fail"; if (r.err) t += "\nWajah: <code>" + esc(r.err) + "</code>"; }
  else {
    t = prefix + " ✅\n👍 Likes add hue: <b>" + (r.likes || 0) + "</b>";
    if (r.nick) t += "\n🎮 " + esc(r.nick);
    if (r.uid) t += "\n🆔 " + esc(r.uid);
    if (r.before != null && r.after != null) t += "\n📈 " + r.before + " → " + r.after;
  }
  if (r.raw) t += "\n\n<i>Poora response:</i>\n<code>" + esc(String(r.raw).slice(0, 600)) + "</code>";
  return t;
}
function apiHistoryText(api) {
  const today = pkDate(pkNow());
  const uid = lastUid(api);
  let t = "📊 <b>" + esc(api.name || "API") + "</b>\n⏰ " + show12(api.time) + " PK · " + api.days + " din baaqi\n" +
    "👍 Aaj: <b>" + todayLikes(api, today) + "</b> · Total: <b>" + (api.total || 0) + "</b>\n🆔 UID: <code>" + (uid ? esc(uid) : "— (abhi run nahi hua)") + "</code>\n\n<b>History:</b>\n";
  const h = (api.history || []).slice(-12).reverse();
  if (!h.length) { t += "(abhi koi run nahi — time aane par bharega)"; return t; }
  for (let i = 0; i < h.length; i++) {
    const e = h[i];
    if (e.ok || e.likes) t += "• " + e.date + " " + show12(e.time) + " → +" + (e.likes || 0) + (e.nick ? " (" + esc(e.nick) + ")" : "") + "\n";
    else t += "• " + e.date + " " + show12(e.time) + " → ❌ " + esc(e.err || "fail") + "\n";
  }
  return t;
}

// ---------- safe notify (HTML fail ho to plain text se zaroor bheje) ----------
async function notify(chatId, text) {
  try { const r = await Api.sendMessage({ chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  try { await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") }); } catch (e) {}
}
// ---------- Message Test ----------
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
async function testNow(chatId, uid, idx) {
  const scheds = await getScheds();
  if (!scheds.length) return send(chatId, "Koi message schedule nahi.", MENU);
  if (!(idx >= 0 && idx < scheds.length)) {
    if (scheds.length === 1) idx = 0;
    else { await setState(uid, "test_pick"); return send(chatId, "Kaunsa test? Number (1 se " + scheds.length + "):\n\n" + scheds.map(schedLine).join("\n\n"), MENU); }
  }
  const s = scheds[idx];
  await send(chatId, "🧪 Test: <code>" + esc(s.target) + "</code> ko bhej raha hoon...");
  const r = await sendBatch(s);
  if (r.fail === 0) return send(chatId, "✅ Test kamyab! " + r.ok + " message chale gaye. 👍", MENU);
  return send(chatId, "❌ Test fail. ✔ " + r.ok + " · ✖ " + r.fail + "\nWajah: <code>" + esc(r.lastErr) + "</code>\nAksar: bot us chat mein add nahi, ya ID galat.", MENU);
}

// ---------- delete / clear ----------
async function delSched(chatId, idx) {
  const scheds = await getScheds();
  if (!(idx >= 0 && idx < scheds.length)) return send(chatId, "Galat number.", SCHED_MENU);
  const rem = scheds.splice(idx, 1)[0]; await setScheds(scheds);
  return send(chatId, "🗑 Hata diya: <code>" + esc(rem.target) + "</code> @ " + show12(rem.time), SCHED_MENU);
}
async function delApi(chatId, idx) {
  const apis = await getApis();
  if (!(idx >= 0 && idx < apis.length)) return send(chatId, "Galat number.", API_MENU);
  const rem = apis.splice(idx, 1)[0]; await setApis(apis);
  return send(chatId, "🗑 API hata di: " + esc(rem.name || "API") + " (" + show12(rem.time) + ")", API_MENU);
}
async function testApi(chatId, idx) {
  const apis = await getApis();
  if (!(idx >= 0 && idx < apis.length)) return send(chatId, "Galat number.", API_MENU);
  const api = apis[idx];
  await send(chatId, "🧪 " + esc(api.name || "API") + " ko abhi call kar raha hoon...");
  const r = await callApi(api.url);
  await send(chatId, apiResultText("🧪 Test — " + esc(api.name || "API"), r) + "\n\n<i>(Ye sirf test hai — history/total/din isse nahi badalte.)</i>", API_MENU);
}

// ---------- self-tick (host par Bot.run chale to) ----------
async function hasActive() {
  const s = await getScheds(); for (let i = 0; i < s.length; i++) if ((s[i].days || 0) > 0) return true;
  const a = await getApis(); for (let i = 0; i < a.length; i++) if ((a[i].days || 0) > 0) return true;
  return false;
}
async function armTick(force) {
  if (!(await hasActive())) return;
  const now = Date.now(); const last = (await db.bot.get("lastTick", 0)) || 0;
  if (!force && now - last < 90000) return;
  await db.bot.set("lastTick", now);
  try { await Bot.run({ command: "/tick", run_after: 60 }); } catch (e) {}
}

// ---------- tick: messages + APIs ----------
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

  // APIs: ek hi time par jitni bhi due hain, sab ek SAATH (parallel) call hongi
  const apis = await getApis(); const dueApis = [];
  for (let i = 0; i < apis.length; i++) {
    const api = apis[i];
    if ((api.days || 0) <= 0) continue;
    if (api.lastDate !== today && hmMin(hm) >= hmMin(api.time)) {
      api.lastDate = today; api.days = (api.days || 1) - 1; dueApis.push(api);
    }
  }
  if (dueApis.length) {
    await setApis(apis); // pehle reserve (dobara fire na ho), phir sab parallel
    await Promise.all(dueApis.map(async function (api) {
      const r = await callApi(api.url);
      api.history = api.history || [];
      api.history.push({ date: today, time: hm, ok: r.ok, likes: r.likes || 0, before: r.before, after: r.after, uid: r.uid, nick: r.nick, err: r.err });
      if (api.history.length > MAX_HIST) api.history = api.history.slice(-MAX_HIST);
      api.total = (api.total || 0) + (r.likes || 0);
      if (api.owner) await notify(api.owner, apiResultText("🔗 " + esc(api.name || "API") + " @ " + show12(hm) + " (" + api.days + " din baaqi)", r));
    }));
    await setApis(apis); // results save
  }
}

// ---------- entry handlers ----------
async function onStart(chatId, uid) { await setState(uid, ""); await armTick(); await panel(chatId); }

async function onText(chatId, uid, text) {
  text = String(text || "").trim();
  if (!text) return;

  // global buttons
  if (text === B_CANCEL) { await setDraft(null); await setADraft(null); await setState(uid, ""); return send(chatId, "✖️ Cancel.", MENU); }
  if (text === B_BACK) { await setState(uid, ""); return panel(chatId); }
  if (text === B_SCHEDMENU) { await setState(uid, ""); return schedMenu(chatId); }
  if (text === B_APIMENU) { await setState(uid, ""); return apiMenu(chatId); }
  if (text === B_DONE) return wizDone(chatId, uid);
  if (text === B_ADD) return wizStart(chatId, uid);
  if (text === B_USEAPI) return apiStart(chatId, uid, null);
  if (text === B_MSGS) { await setState(uid, ""); return showScheds(chatId); }
  if (text === B_APIS) { await setState(uid, ""); return showApis(chatId); }
  if (text === B_TEST) { await setState(uid, ""); return testNow(chatId, uid, -1); }
  if (text === B_DEL) {
    const scheds = await getScheds();
    if (!scheds.length) return send(chatId, "Koi message schedule nahi.", SCHED_MENU);
    if (scheds.length === 1) return delSched(chatId, 0);
    await setState(uid, "del_pick");
    return send(chatId, "🗑 Kaunsa number? (1 se " + scheds.length + ")\n\n" + scheds.map(schedLine).join("\n\n"), SCHED_MENU);
  }
  if (text === B_CLEAR) { await setScheds([]); return send(chatId, "🧹 Saare message schedules hata diye.", SCHED_MENU); }
  if (text === B_RESULT) {
    const apis = await getApis();
    if (!apis.length) return send(chatId, "Koi API nahi.", API_MENU);
    if (apis.length === 1) return send(chatId, apiHistoryText(apis[0]), API_MENU);
    await setState(uid, "api_res_pick");
    const today = pkDate(pkNow());
    return send(chatId, "📊 Kaunsi API ka result? Number (1 se " + apis.length + "):\n\n" + apis.map(function (a, i) { return apiLine(a, i, today); }).join("\n\n"), API_MENU);
  }
  if (text === B_TESTAPI) {
    const apis = await getApis();
    if (!apis.length) return send(chatId, "Koi API nahi.", API_MENU);
    if (apis.length === 1) return testApi(chatId, 0);
    await setState(uid, "api_test_pick");
    const today = pkDate(pkNow());
    return send(chatId, "🧪 Kaunsi API ko abhi call karun? Number (1 se " + apis.length + "):\n\n" + apis.map(function (a, i) { return apiLine(a, i, today); }).join("\n\n"), API_MENU);
  }
  if (text === B_EDITAPI) {
    const apis = await getApis();
    if (!apis.length) return send(chatId, "Koi API nahi.", API_MENU);
    if (apis.length === 1) return apiStart(chatId, uid, apis[0].id);
    await setState(uid, "api_edit_pick");
    const today = pkDate(pkNow());
    return send(chatId, "✏️ Kaunsi API edit karni? Number (1 se " + apis.length + "):\n\n" + apis.map(function (a, i) { return apiLine(a, i, today); }).join("\n\n"), API_MENU);
  }
  if (text === B_DELAPI) {
    const apis = await getApis();
    if (!apis.length) return send(chatId, "Koi API nahi.", API_MENU);
    if (apis.length === 1) return delApi(chatId, 0);
    await setState(uid, "api_del_pick");
    const today = pkDate(pkNow());
    return send(chatId, "🗑 Kaunsi API hatani? Number (1 se " + apis.length + "):\n\n" + apis.map(function (a, i) { return apiLine(a, i, today); }).join("\n\n"), API_MENU);
  }
  if (text === B_CLEARAPI) { await setApis([]); return send(chatId, "🧹 Saari APIs hata di.", API_MENU); }

  // wizard / pick states
  const st = await getState(uid);
  if (st.indexOf("w_") === 0) return wizText(chatId, uid, st, text);
  if (st.indexOf("a_") === 0) return apiText(chatId, uid, st, text);
  if (st === "test_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return testNow(chatId, uid, parseInt(text, 10) - 1); }
  if (st === "del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delSched(chatId, parseInt(text, 10) - 1); }
  if (st === "api_del_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return delApi(chatId, parseInt(text, 10) - 1); }
  if (st === "api_res_pick" && /^\d+$/.test(text)) { await setState(uid, ""); const apis = await getApis(); const i = parseInt(text, 10) - 1; if (!(i >= 0 && i < apis.length)) return send(chatId, "Galat number.", API_MENU); return send(chatId, apiHistoryText(apis[i]), API_MENU); }
  if (st === "api_edit_pick" && /^\d+$/.test(text)) { const apis = await getApis(); const i = parseInt(text, 10) - 1; if (!(i >= 0 && i < apis.length)) { await setState(uid, ""); return send(chatId, "Galat number.", API_MENU); } return apiStart(chatId, uid, apis[i].id); }
  if (st === "api_test_pick" && /^\d+$/.test(text)) { await setState(uid, ""); return testApi(chatId, parseInt(text, 10) - 1); }

  // commands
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
    if (cmd === "apis") return showApis(chatId);
    return panel(chatId);
  }
  return;   // random text → kuch nahi (panel sirf /start par)
}

// ---------- yahan se bot chalta hai ----------
const _text = (msg && msg.text) || "";
const _uid = user && user.id;
try {
  if (/^\/tick(@\S+)?(\s|$)/i.test(_text)) {
    await tick();                      // cron-job.org / tick command har minute yeh chalaye
  } else if (!isOwner(_uid)) {
    // owner ke siwa kisi ko reply nahi
  } else if (/^\/start(@\S+)?(\s|$)/i.test(_text)) {
    await onStart(chat.id, _uid);
  } else {
    await onText(chat.id, _uid, _text);
    await armTick();
  }
} catch (e) {
  try { if (isOwner(_uid)) await Api.sendMessage({ chat_id: chat.id, text: "⚠️ Bot error: " + String((e && (e.stack || e.message)) || e).slice(0, 900) }); } catch (e2) {}
}
