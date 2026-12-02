// Command name: /handle_callback_query   (inline buttons)
const L = require("/lib");
const cq = update.callback_query;
try { await Api.answerCallbackQuery({ callback_query_id: cq.id }); } catch (e) { /* ignore */ }
await L.onButton(cq.message.chat.id, cq.from.id, cq.data);
