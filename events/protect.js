const nameCooldowns = {};
const nickCooldowns = {};

// subDevs يُمرَّر من index.js (الأدمنات = مطورون فرعيون)
module.exports = (api, event, config, loadData, saveData, automicTimers, BOT_ID, startTime, subDevs = []) => {
  const data = loadData();
  const threadID = event.threadID;
  const botID = String(BOT_ID || api.getCurrentUserID());
  const devIDs = [...config.DEV_IDS.map(String), ...subDevs.map(String)];
  const changerID = String(event.author || event.senderID || "");

  // ── قفل الإضافة — يُرجع من غادر ──────────────────────────
  if (event.logMessageType === "log:unsubscribe") {
    if (data.locked?.[threadID]) {
      const leftID = String(
        event.logMessageData?.leftParticipantFbId ||
        event.logMessageData?.participantId ||
        event.author || ""
      );
      if (leftID && leftID !== botID) {
        setTimeout(() => {
          try { api.gcmember("add", leftID, threadID); } catch {}
        }, 1000);
      }
    }
    return;
  }

  // ── حماية كنية البوت (دائماً) ──────────────────────────────
  if (event.logMessageType === "log:user-nickname") {
    const targetID = String(event.logMessageData?.participant_id || "");
    const now = Date.now();

    if (targetID === botID && changerID !== botID) {
      const key = `bot_${threadID}`;
      if (now - (nickCooldowns[key] || 0) > 8000) {
        nickCooldowns[key] = now;
        setTimeout(() => {
          try { api.setNickname(config.BOT_NICK, threadID, botID); } catch {}
        }, 1500);
      }
      return;
    }

    // حماية كنيات المطورين الرئيسيين فقط (ليس الفرعيين)
    if (config.DEV_IDS.map(String).includes(targetID) && changerID !== botID && !devIDs.includes(changerID)) {
      const key = `dev_${targetID}_${threadID}`;
      if (now - (nickCooldowns[key] || 0) > 8000) {
        nickCooldowns[key] = now;
        setTimeout(() => {
          try { api.setNickname(config.DEV_NICK, threadID, targetID); } catch {}
        }, 1500);
      }
      return;
    }
  }

  // ── الحماية الكاملة للجروب ──────────────────────────────────
  if (!data.protected?.[threadID]?.active) return;
  // المطورون (رئيسيون وفرعيون) والبوت لا تُطبَّق عليهم الحماية
  if (changerID === botID || devIDs.includes(changerID)) return;

  const protection = data.protected[threadID];
  const now = Date.now();

  // حماية اسم الجروب
  if (event.logMessageType === "log:thread-name") {
    if (now - (nameCooldowns[threadID] || 0) < 4000) return;
    const newName = event.logMessageData?.name;
    const oldName = protection.threadName;
    if (newName && newName !== oldName) {
      nameCooldowns[threadID] = now;
      try { api.gcname(oldName, threadID); } catch {}
    }
    return;
  }

  // حماية الكنيات
  if (event.logMessageType === "log:user-nickname") {
    const targetID = String(event.logMessageData?.participant_id || "");
    const key = `nick_${targetID}_${threadID}`;
    if (now - (nickCooldowns[key] || 0) < 4000) return;

    const oldNick = protection.nicknames?.[targetID] ?? "";
    const newNick = String(event.logMessageData?.nickname ?? "");
    if (newNick !== oldNick) {
      nickCooldowns[key] = now;
      setTimeout(() => {
        try { api.setNickname(oldNick, threadID, targetID); } catch {}
      }, 1500);
    }
  }
};
