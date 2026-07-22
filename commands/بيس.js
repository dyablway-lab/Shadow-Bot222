module.exports = (api, event, args, startTime, loadData, saveData, automicTimers) => {
  const threadID = event.threadID;
  const key = "b_" + threadID;

  if (args[1] === "ايقاف") {
    if (automicTimers[key]) {
      clearInterval(automicTimers[key]);
      delete automicTimers[key];
      api.sendMessage("⛔ تم إيقاف البيس.", threadID);
    }
    return;
  }

  if (automicTimers[key]) return api.sendMessage("⚡ البيس شغال بالفعل.", threadID);

  // !بيس [interval_seconds] [text...]
  const interval = parseInt(args[1]);
  if (!interval || interval < 1) return api.sendMessage("مثال: !بيس 30 نص الرسالة", threadID);

  const msg = args.slice(2).join(" ");
  if (!msg) return api.sendMessage("مثال: !بيس 30 نص الرسالة", threadID);

  api.sendMessage(`✅ بيس شغال كل ${interval}ث.`, threadID);

  automicTimers[key] = setInterval(() => {
    api.sendMessage(msg, threadID);
  }, interval * 1000);
};
