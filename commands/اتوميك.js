// !اتوميك [ثواني] — يرسل الرسالة المحددة مرتين كل N ثانية (افتراضي 15)
// !اتوميك ايقاف   — إيقاف

module.exports = (api, event, args, startTime, loadData, saveData, automicTimers) => {
  const threadID = event.threadID;
  const data = loadData();

  if (args[1] === "ايقاف") {
    if (automicTimers[threadID]) {
      clearInterval(automicTimers[threadID]);
      delete automicTimers[threadID];
      api.sendMessage("⛔ تم إيقاف الاتوميك.", threadID);
    }
    return;
  }

  if (automicTimers[threadID]) return api.sendMessage("⚡ الاتوميك شغال بالفعل. أوقفه أول: !اتوميك ايقاف", threadID);

  const msg = data.selectedMessage;
  if (!msg) return api.sendMessage("❌ ما في رسالة محددة. استخدم: !حفظ تشغيل [رقم]", threadID);

  // الثواني اختياري — افتراضي 15
  const seconds = parseInt(args[1]) || 15;
  if (seconds < 1) return api.sendMessage("❌ الثواني يجب أن تكون 1 أو أكثر.", threadID);

  api.sendMessage(`⚡ جاري القصف الذري — كل ${seconds}ث (رسالتين)`, threadID);

  automicTimers[threadID] = setInterval(() => {
    const current = loadData().selectedMessage;
    if (!current) {
      clearInterval(automicTimers[threadID]);
      delete automicTimers[threadID];
      return;
    }
    // رسالتين بفارق 3 ثواني
    api.sendMessage(current, threadID);
    setTimeout(() => api.sendMessage(current, threadID), 3000);
  }, seconds * 1000);
};
