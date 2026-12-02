// Command name: *   (har woh message jo kisi aur command se match na ho)
const L = require("/lib");
await L.onText(chat.id, user.id, (msg && msg.text) || "");
