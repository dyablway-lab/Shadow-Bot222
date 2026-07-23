module.exports = async (api, event, args, startTime, loadData, saveData) => {
  const data = loadData();
  const threadID = event.threadID;

  if (!data.protected) data.protected = {};

  const isOn = data.protected[threadID]?.active;

  // إيقاف الحماية
  if (isOn) {
    data.protected[threadID].active = false;
    saveData(data);
    return api.sendMessage("🔓 تم إيقاف الحماية.", threadID);
  }

  // تفعيل الحماية — جلب معلومات الجروب
  let info;
  try {
    info = await api.getThreadInfo(threadID);
  } catch {
    return api.sendMessage("❌ فشل جلب معلومات الجروب.", threadID);
  }

  // جمع الكنيات الحالية
  const nicknames = {};
  const ids = info.participantIDs || [];
  const rawNicks = info.nicknames || info.customNicknames || {};

  for (const uid of ids) {
    const key = String(uid);
    // ws3-fca يخزن الكنيات بمفتاح نصي
    nicknames[key] = rawNicks[key] || rawNicks[uid] || "";
  }

  const threadName = info.threadName || info.name || "";

  data.protected[threadID] = {
    active: true,
    threadName,
    nicknames
  };

  saveData(data);
  api.sendMessage(
    `🛡️ تم تفعيل الحماية.\n📌 الاسم: ${threadName || "بدون اسم"}\n👥 الأعضاء: ${ids.length}\n\nأي تغيير في الاسم أو الكنيات سيُرجع تلقائياً.`,
    threadID
  );
};
