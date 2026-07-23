module.exports = async (api, event, args, startTime, loadData, saveData, automicTimers, config, hostingInfo, botSentMessages, BOT_ID) => {
  const threadID = event.threadID;
  if (!args[1]) return api.sendMessage("❌ اكتب الكنية.\nمثال: !كنيات اسم", threadID);

  const nickname = args.slice(1).join(" ");
  const skip = new Set([String(config.DEV_ID), String(BOT_ID || "")]);

  let info;
  try { info = await api.getThreadInfo(threadID); } catch {
    return api.sendMessage("❌ فشل جلب معلومات الجروب.", threadID);
  }

  const members = (info.participantIDs || []).filter(uid => !skip.has(String(uid)));
  if (members.length === 0) return api.sendMessage("❌ لا يوجد أعضاء لتغيير كنياتهم.", threadID);

  api.sendMessage(`⏳ جاري تغيير كنيات ${members.length} عضو...`, threadID);

  let success = 0;
  for (const uid of members) {
    try {
      await api.setNickname(nickname, threadID, uid);
      success++;
    } catch {}
    await new Promise(r => setTimeout(r, 800));
  }

  api.sendMessage(`✅ تم تغيير كنيات ${success}/${members.length} عضو إلى:\n"${nickname}"`, threadID);
};
