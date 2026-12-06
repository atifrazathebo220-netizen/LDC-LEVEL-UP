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
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function getApis() { return (await db.bot.get("apis", [])) || []; }
async function setApis(a) { await db.bot.set("apis", a); }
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
async function callApi(url) {
  try {
    const res = await HTTP.get(url, { timeout: 20000 });
    if (!res || !res.ok) return { ok: false, likes: 0, err: "HTTP " + (res ? res.status : "?") };
    const j = (res.isJson && res.data) ? res.data : null;
    if (j) return { ok: j.success !== false, likes: Number(j.likesGiven) || 0, before: j.likesBefore, after: j.likesAfter, uid: j.uid, nick: j.playerNickname };
    return { ok: true, likes: 0 };
  } catch (e) { return { ok: false, likes: 0, err: String((e && e.message) || e).slice(0, 200) }; }
}
function apiResultText(prefix, r) {
  if (!r.ok && !r.likes) return prefix + " ❌ fail\nWajah: <code>" + esc(r.err || "unknown") + "</code>";
  let t = prefix + " ✅\n👍 Likes diye: <b>" + (r.likes || 0) + "</b>";
  if (r.nick) t += "\n🎮 " + esc(r.nick);
  if (r.uid) t += "\n🆔 " + esc(r.uid);
  if (r.before != null && r.after != null) t += "\n📈 " + r.before + " → " + r.after;
  return t;
}
async function tick() {
  const d = pkNow(); const hm = pkHM(d); const today = pkDate(d);

  // messages
  const scheds = await getScheds(); let ch = false;
  for (let i = 0; i < scheds.length; i++) {
    const s = scheds[i];
    if ((s.days || 0) <= 0) continue;
    if (s.time === hm && s.lastDate !== today) {
      s.lastDate = today; s.days = (s.days || 1) - 1; ch = true; await setScheds(scheds);
      const r = await sendBatch(s);
      if (s.owner) { try {
        const note = r.fail === 0 ? "✅ Msg bheja: <code>" + esc(s.target) + "</code> @ " + show12(hm) + " (" + s.days + " din baaqi)"
          : "⚠️ Msg <code>" + esc(s.target) + "</code> — ✔" + r.ok + " ✖" + r.fail + "\n" + esc(r.lastErr);
        await Api.sendMessage({ chat_id: s.owner, text: note, parse_mode: "HTML" });
      } catch (e) {} }
    }
  }
  if (ch) await setScheds(scheds);

  // APIs
  const apis = await getApis(); let ach = false;
  for (let i = 0; i < apis.length; i++) {
    const api = apis[i];
    if ((api.days || 0) <= 0) continue;
    if (api.time === hm && api.lastDate !== today) {
      api.lastDate = today; api.days = (api.days || 1) - 1; ach = true; await setApis(apis);
      const r = await callApi(api.url);
      api.history = api.history || [];
      api.history.push({ date: today, time: hm, ok: r.ok, likes: r.likes || 0, before: r.before, after: r.after, uid: r.uid, nick: r.nick, err: r.err });
      if (api.history.length > MAX_HIST) api.history = api.history.slice(-MAX_HIST);
      api.total = (api.total || 0) + (r.likes || 0);
      await setApis(apis);
      if (api.owner) { try {
        await Api.sendMessage({ chat_id: api.owner, text: apiResultText("🔗 " + esc(api.name || "API") + " @ " + show12(hm) + " (" + api.days + " din baaqi)", r), parse_mode: "HTML" });
      } catch (e) {} }
    }
  }
  if (ach) await setApis(apis);
}
await tick();
