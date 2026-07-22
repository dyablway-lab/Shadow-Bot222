module.exports = (api, event, args, startTime, loadData, saveData) => {
  const threadID = event.threadID;
  const data = loadData();
  if (!data.savedMessages) data.savedMessages = [];

  // !حفظ حذف [رقم] — حذف من القائمة
  if (args[1] === "حذف") {
    const num = parseInt(args[2], 10);
    if (!num || num < 1 || num > data.savedMessages.length)
      return api.sendMessage(`❌ رقم غير صحيح. القائمة تحتوي ${data.savedMessages.length} رسالة.`, threadID);
    data.savedMessages.splice(num - 1, 1);
    // إذا حُذفت المحددة، اختر الأولى
    if (!data.savedMessages.includes(data.selectedMessage))
      data.selectedMessage = data.savedMessages[0] || null;
    saveData(data);
    return api.sendMessage(`🗑️ تم حذف الرسالة رقم ${num}.`, threadID);
  }

  // !حفظ تشغيل [رقم] — تحديد رسالة للاتوميك
  if (args[1] === "تشغيل" || args[1] === "اختيار") {
    const num = parseInt(args[2], 10);
    if (!num || num < 1 || num > data.savedMessages.length)
      return api.sendMessage(`❌ رقم غير صحيح. القائمة تحتوي ${data.savedMessages.length} رسالة.`, threadID);
    data.selectedMessage = data.savedMessages[num - 1];
    saveData(data);
    return api.sendMessage(`✅ الرسالة ${num} محددة للاتوميك.`, threadID);
  }

  // !حفظ (بدون رد) — عرض القائمة
  if (!event.messageReply) {
    const msgs = data.savedMessages;
    if (msgs.length === 0) return api.sendMessage("📭 لا توجد رسائل محفوظة.", threadID);
    const selected = data.selectedMessage;
    const list = msgs
      .map((m, i) => `${i + 1}. ${m.slice(0, 60).replace(/\n/g, " ")}${m === selected ? " ◄ محددة" : ""}`)
      .join("\n");
    return api.sendMessage(`📋 الرسائل المحفوظة:\n\n${list}\n\nللتحديد: !حفظ تشغيل [رقم]\nللحذف: !حفظ حذف [رقم]`, threadID);
  }

  // !حفظ (مع رد) — حفظ رسالة
  const body = event.messageReply.body;
  if (!body?.trim()) return api.sendMessage("❌ الرسالة فارغة.", threadID);

  const exists = data.savedMessages.indexOf(body);
  if (exists !== -1) {
    data.selectedMessage = body;
    saveData(data);
    return api.sendMessage(`✅ الرسالة موجودة (رقم ${exists + 1}) — تم تحديدها للاتوميك.`, threadID);
  }

  data.savedMessages.push(body);
  data.selectedMessage = body;
  saveData(data);
  api.sendMessage(`✅ حُفظت رقم ${data.savedMessages.length} وتم تحديدها للاتوميك.`, threadID);
};
