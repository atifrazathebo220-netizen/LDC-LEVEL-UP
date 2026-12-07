// LEGEND CHEATS - TICK command.  TeleBotHost pe command ka naam: tick
// Isko cron-job.org se HAR 1 MINUTE call karwayein (iska global webhook URL; /url se milta hai).
// Ye wahi "scheds" + "apis" padhta hai jo * command banata hai (ek hi bot, ek hi db).
const TZ_OFFSET_MIN = 300;
const MAX_HIST = 60;
function pad(n) { return (n < 10 ? "0" : "") + n; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function show12(hm) { const p = hm.split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
function hmMin(hm) { const p = String(hm || "0:0").split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getApis() { return (await db.bot.get("apis", [])) || []; }
async function setApis(a) { await db.bot.set("apis", a); }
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
const LIKE_KEYS = ["likesgiven", "likesadded", "givenlikes", "likegiven", "addedlikes", "likesgained", "added", "gained", "likes"];
const BEFORE_KEYS = ["likesbefore", "beforelikes", "before"];
const AFTER_KEYS = ["likesafter", "afterlikes", "after"];
const UID_KEYS = ["uid", "playerid", "playeruid", "id"];
const NICK_KEYS = ["playernickname", "nickname", "nick", "playername", "name"];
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
await tick();
