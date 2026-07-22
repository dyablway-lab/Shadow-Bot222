module.exports = (api, event, args, startTime, loadData, saveData, automicTimers, config) => {
  const threadID = event.threadID;
  const data = loadData();
  if (!data.admins) data.admins = [];

  const sub = args[1];

  // عرض القائمة
  if (!sub) {
    if (data.admins.length === 0) return api.sendMessage("👥 لا يوجد مشرفون.", threadID);
    return api.sendMessage(`👥 المشرفون:\n${data.admins.map((a, i) => `${i + 1}. ${a}`).join("\n")}`, threadID);
  }

  // !ادمن ازل [ID]
  if (sub === "ازل") {
    const id = args[2];
    if (!id) return api.sendMessage("❌ اكتب الـ ID.", threadID);
    if (!data.admins.includes(id)) return api.sendMessage("❌ هذا المعرف ليس مشرفاً.", threadID);
    data.admins = data.admins.filter(a => a !== id);
    saveData(data);
    return api.sendMessage(`✅ تم إزالة ${id} من المشرفين.`, threadID);
  }

  // !ادمن [ID] — إضافة
  const userID = sub;
  // لا يمكن إضافة DEV_IDS
  if (config.DEV_IDS.includes(userID)) return api.sendMessage("ℹ️ هذا المعرف مطور أصلاً.", threadID);
  if (data.admins.includes(userID)) return api.sendMessage("ℹ️ هذا المعرف مشرف بالفعل.", threadID);
  data.admins.push(userID);
  saveData(data);
  api.sendMessage(`✅ تم إضافة ${userID} كمشرف.\nيمكنه الآن استخدام جميع الأوامر.`, threadID);
};
