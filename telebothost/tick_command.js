// LEGEND CHEATS - TICK command.  TeleBotHost pe command ka naam: tick
// Isko cron-job.org se HAR 1 MINUTE call karwayein (iska global webhook URL; * me /url se milta hai).
// Ye wahi "orders" + apiUrl/apiKey padhta hai jo * command banata hai. (Sirf Profile Likes.)
const TZ_OFFSET_MIN = 300;
const HTTP_TIMEOUT = 20000;
const POLL_CALL_TIMEOUT = 4000;
const TICK_BUDGET_MS = 12000;
const FIRST_DEADLINE_MS = 12 * 60000;
const DAILY_DEADLINE_MS = 10 * 60000;
const SELF_ARM_FAST = 10;
const SELF_ARM_SLOW = 60;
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
function hmMin(hm) { const p = String(hm || "0:0").split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
async function notify(chatId, text) {
  try { const r = await Api.sendMessage({ chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  try { await Api.sendMessage({ chat_id: chatId, text: String(text).replace(/<[^>]+>/g, "") }); } catch (e) {}
}
function msgId(r) { if (!r) return null; if (r.message_id) return r.message_id; if (r.result && r.result.message_id) return r.result.message_id; return null; }
async function sendMsg(chatId, text) { try { return msgId(await Api.sendMessage({ chat_id: chatId, text: text, parse_mode: "HTML", disable_web_page_preview: true })); } catch (e) { return null; } }
async function getOrders() { return (await db.bot.get("orders", [])) || []; }
async function setOrders(a) { await db.bot.set("orders", a); }
async function getApiUrl() { return (await db.bot.get("apiUrl", "")) || ""; }
async function getApiKey() { return (await db.bot.get("apiKey", "")) || ""; }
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
function show12(hm) { const p = String(hm || "0:0").split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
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
function gotData(r) { return !!(r && ((r.given || 0) > 0 || (r.before != null && r.after != null))); }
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
async function editOrSend(chatId, mid, text) {
  if (mid) {
    try { const r = await Api.editMessageText({ chat_id: chatId, message_id: mid, text: text, parse_mode: "HTML", disable_web_page_preview: true }); if (!(r && r.ok === false)) return; } catch (e) {}
  }
  await notify(chatId, text);
}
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
async function hasActive() {
  const a = await getOrders(); for (let i = 0; i < a.length; i++) if (a[i].status !== "completed") return true;
  return false;
}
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
  // 1) Daily schedule: time aane par pending ON karo
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    if (o.oneShot) continue;
    if (!o.firstPending && !o.pending && o.lastDate !== today && hmMin(hm) >= hmMin(o.time)) {
      o.lastDate = today; o.pending = true; o.pendStartMs = nowMs; o.progChat = o.owner;
      o.progMsg = await sendMsg(o.owner, "🔄 <b>" + esc(o.uid) + "</b> ka daily call shuru ho raha hai..."); // processing message (daily)
      changed = true;
    }
  }
  // 2) Due orders chuno (deadline khatam ho to ruk jao)
  const due = [];
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    if (o.status === "completed") continue;
    if (o.inFlight && (nowMs - o.inFlight) < 40000) continue;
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
  // 3) Poll burst — shared budget, sequential (platform kill limit ke andar)
  const burstStart = Date.now();
  for (let k = 0; k < due.length; k++) {
    const o = due[k].o; const first = due[k].first;
    o.inFlight = 0;
    if (Date.now() - burstStart > TICK_BUDGET_MS) continue;
    const budget = Math.max(8000, TICK_BUDGET_MS - (Date.now() - burstStart));
    const pr = await pollBurst(o.uid, budget, async function (p) {
      if (o.progChat && o.progMsg) await editMsg(o.progChat, o.progMsg, "⏳ <b>" + esc(o.uid) + "</b> process ho raha hai... <b>" + p + "%</b>");
    });
    if (pr.got) {
      applyResult(o, pr.r, today);
      o.firstPending = false; o.pending = false;
      // sirf EK result — Completed ya Sent (dono/teeno ek saath nahi)
      let resultText;
      if (o.oneShot) { o.status = "completed"; resultText = tplSent(o, pr.r); } // Send Likes: ek result, phir khatam
      else { const done = isComplete(o); if (done) o.status = "completed"; resultText = done ? tplCompleted(o) : tplSent(o, pr.r); }
      if (o.progChat && o.progMsg) await editOrSend(o.progChat, o.progMsg, resultText);
      else if (o.owner) await notify(o.owner, resultText);
    } else if (pr.r) { if (pr.r.raw) o.lastRaw = pr.r.raw; if (pr.r.err) o.lastErr = pr.r.err; } // debug: aakhri wajah yaad rakho
  }
  const kept = orders.filter(function (o) { return !(o.oneShot && o.status === "completed"); });
  await setOrders(kept);
  await armNext();
}
await tick();
