// LEGEND CHEATS - TICK command.  TeleBotHost pe command ka naam: tick
// Isko cron-job.org se HAR 1 MINUTE call karwayein (iska global webhook URL; /url se milta hai).
// Ye wahi "scheds" + "orders" + apiUrl/apiKey padhta hai jo * command banata hai.
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 20000;
const HTTP_TIMEOUT_ORDER = 170000;
const MAX_TRIES = 3;
const MAX_HIST = 90;
const SERVER = "LDC";
const ADMIN_WA = "https://wa.me/923710340218";
function pad(n) { return (n < 10 ? "0" : "") + n; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function numOr(v, d) { return (v == null || isNaN(Number(v))) ? d : Number(v); }
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function show12(hm) { const p = String(hm || "0:0").split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
function hmMin(hm) { const p = String(hm || "0:0").split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getOrders() { return (await db.bot.get("orders", [])) || []; }
async function setOrders(a) { await db.bot.set("orders", a); }
async function getCapis() { return (await db.bot.get("capis", [])) || []; }
async function setCapis(a) { await db.bot.set("capis", a); }
async function getApiUrl() { return (await db.bot.get("apiUrl", "")) || ""; }
async function getApiKey() { return (await db.bot.get("apiKey", "")) || ""; }
async function notify(chatId, text) {
  try { const r = await Api.sendMessage({ chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  try { await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") }); } catch (e) {}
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
function gotData(r) { return !!(r && (r.name || (r.given || 0) > 0 || r.before != null || r.after != null)); }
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
async function tick() {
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

  // orders: pending calls (pehli call + daily) chhoti call + retry se poll (parallel)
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
    await setOrders(left); // save
  }

  // casual APIs: same time waale sab ek SAATH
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
await tick();
