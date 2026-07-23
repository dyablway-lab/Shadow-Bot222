module.exports = (api, event, args, startTime, loadData, saveData) => {
  const data = loadData();
  const threadID = event.threadID;
  const sub = args[1];

  if (!sub) return api.sendMessage(
    `📌 البادئة الحالية: "${data.prefix || "!"}"\n🔓 freePrefix: ${data.freePrefix ? "✅ مفعّل" : "❌ موقف"}`,
    threadID
  );

  if (sub === "on") {
    data.freePrefix = true;
    saveData(data);
    return api.sendMessage("✅ تم تفعيل freePrefix — الأوامر تعمل بدون بادئة.", threadID);
  }

  if (sub === "off") {
    data.freePrefix = false;
    saveData(data);
    return api.sendMessage(`✅ تم إيقاف freePrefix — لازم تستخدم "${data.prefix || "!"}" قبل الأمر.`, threadID);
  }

  if (sub.length <= 3) {
    data.prefix = sub;
    saveData(data);
    return api.sendMessage(`✅ تم تغيير البادئة إلى: "${sub}"`, threadID);
  }

  api.sendMessage("❌ البادئة يجب أن تكون 1-3 أحرف.", threadID);
};
