// LEGEND CHEATS - TICK command.  TeleBotHost pe command ka naam: tick
// Isko cron-job.org se HAR 1 MINUTE call karwayein (is command ka API/Webhook URL).
// Yeh wahi "scheds" padhta hai jo * command banata hai (ek hi bot, ek hi db).
const TZ_OFFSET_MIN = 300;   // Pakistan time = UTC + 5:00
function pad(n) { return (n < 10 ? "0" : "") + n; }
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function pkNow() { return new Date(Date.now() + TZ_OFFSET_MIN * 60000); }
function pkHM(d) { return pad(d.getUTCHours()) + ":" + pad(d.getUTCMinutes()); }
function pkDate(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function show12(hm) { const p = hm.split(":"); let h = parseInt(p[0], 10); const min = p[1]; const ap = h >= 12 ? "PM" : "AM"; let hh = h % 12; if (hh === 0) hh = 12; return hh + ":" + min + " " + ap; }
async function getScheds() { return (await db.bot.get("scheds", [])) || []; }
async function setScheds(a) { await db.bot.set("scheds", a); }
async function sendBatch(s) {
  let ok = 0, fail = 0, lastErr = "";
  for (let j = 0; j < s.msgs.length; j++) {
    try {
      const r = await Api.sendMessage({ chat_id: s.target, text: s.msgs[j] });
      if (r && r.ok === false) { fail++; lastErr = String(r.description || "fail").slice(0, 150); }
      else ok++;
    } catch (e) { fail++; lastErr = String((e && e.message) || e).slice(0, 150); }
  }
  return { ok: ok, fail: fail, lastErr: lastErr };
}
async function tick() {
  const scheds = await getScheds();
  if (!scheds.length) return;
  const d = pkNow(); const hm = pkHM(d); const today = pkDate(d);
  let changed = false;
  for (let i = 0; i < scheds.length; i++) {
    const s = scheds[i];
    if ((s.days || 0) <= 0) continue;
    if (s.time === hm && s.lastDate !== today) {
      s.lastDate = today;
      s.days = (s.days || 1) - 1;
      changed = true;
      await setScheds(scheds);
      const r = await sendBatch(s);
      if (s.owner) {
        try {
          const note = r.fail === 0
            ? "✅ Bheja: <code>" + esc(s.target) + "</code> @ " + show12(hm) + " (" + s.days + " din baaqi)"
            : "⚠️ <code>" + esc(s.target) + "</code> @ " + show12(hm) + " — ✔" + r.ok + " ✖" + r.fail + "\nWajah: <code>" + esc(r.lastErr) + "</code>";
          await Api.sendMessage({ chat_id: s.owner, text: note, parse_mode: "HTML" });
        } catch (e) {}
      }
    }
  }
  if (changed) await setScheds(scheds);
}
await tick();
