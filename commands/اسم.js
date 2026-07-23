module.exports = async (api, event, args, startTime, loadData, saveData) => {
  const threadID = event.threadID;
  if (!args[1]) return api.sendMessage("❌ اكتب الاسم الجديد.\nمثال: !اسم اسم الجروب", threadID);

  const newName = args.slice(1).join(" ");
  try {
    await api.gcname(newName, threadID);
    api.sendMessage(`✅ تم تغيير اسم الجروب إلى:\n"${newName}"`, threadID);
  } catch (e) {
    api.sendMessage("❌ فشل تغيير الاسم. تأكد أن البوت أدمن.", threadID);
  }
};
