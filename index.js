const ws3 = require("ws3-fca");
const fs = require("fs");
const os = require("os");
const http = require("http");

process.on("uncaughtException", (err) => console.log("خطأ:", err.message));
process.on("unhandledRejection", (reason) => console.log("خطأ:", reason));

const config = {
  BOT_NAME: "ديابلوس",
  BOT_NICK: "𝙳𝚒𝚊𝚋𝚘𝚕𝚘𝚜",
  DEV_ID:   "61591731953893",
  DEV_IDS:  ["61591731953893", "61591865308509"],
  DEV_NICK: "𝙻𝚘𝚛𝚍 𝚂𝚑𝚊𝚍𝚘𝚠⦓ ⚛️ ⦔",
  DEV_NAME: "Shadow"
};

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => res.end("ok")).listen(PORT);

function loadData() {
  try {
    return JSON.parse(fs.readFileSync("data.json", "utf8"));
  } catch {
    return { prefix: "!", freePrefix: false, protected: {}, savedMessages: [], admins: [], locked: {} };
  }
}

function saveData(data) {
  fs.writeFileSync("data.json", JSON.stringify(data, null, 2));
}

const commands = {};
fs.readdirSync("./commands").forEach(file => {
  if (file.endsWith(".js")) {
    commands[file.replace(".js", "")] = require(`./commands/${file}`);
  }
});

const events = {};
fs.readdirSync("./events").forEach(file => {
  if (file.endsWith(".js")) {
    events[file.replace(".js", "")] = require(`./events/${file}`);
  }
});

const automicTimers = {};
const botSentMessages = {};
const startTime = Date.now();

function trackMsg(threadID, msgID) {
  if (!threadID || !msgID) return;
  if (!botSentMessages[threadID]) botSentMessages[threadID] = [];
  botSentMessages[threadID].push(msgID);
  if (botSentMessages[threadID].length > 60) botSentMessages[threadID].shift();
}

// ── تحميل وحفظ appState ────────────────────────────────────────
function loadAppState() {
  if (process.env.APPSTATE) {
    try { return JSON.parse(process.env.APPSTATE); } catch {}
  }
  try {
    return JSON.parse(fs.readFileSync("appState.json", "utf8"));
  } catch {
    return null;
  }
}

function saveAppState(api) {
  try {
    if (!api?.getAppState) return;
    const state = api.getAppState();
    if (!state) return;
    fs.writeFileSync("appState.json", JSON.stringify(state, null, 2));
  } catch {}
}

// ── منع الجلستين المزدوجة ──────────────────────────────────────
let botActive = false;
let retryDelay = 5000;
let loginFailCount = 0;
const MAX_LOGIN_FAILS = 5; // بعد 5 محاولات فاشلة يتوقف

function startBot() {
  if (botActive) return;
  botActive = true;

  const appState = loadAppState();
  if (!appState) {
    botActive = false;
    console.log("❌ لا يوجد appState. على Railway: أضف متغير APPSTATE.");
    return;
  }

  ws3.login({ appState }, (err, api) => {
    if (err) {
      botActive = false;
      loginFailCount++;
      const msg = err.message || String(err);
      console.log(`❌ فشل تسجيل الدخول (${loginFailCount}/${MAX_LOGIN_FAILS}):`, msg);

      // إذا الجلسة منتهية نهائياً — لا فائدة من إعادة المحاولة
      const sessionDead = msg.includes("retrieving userID") || msg.includes("login");
      if (sessionDead && loginFailCount >= MAX_LOGIN_FAILS) {
        console.log("⛔ الجلسة منتهية. ارفع appState جديد.");
        return; // توقف كلياً
      }

      console.log(`⏳ إعادة المحاولة بعد ${retryDelay / 1000}ث...`);
      setTimeout(() => {
        retryDelay = Math.min(retryDelay * 2, 60000);
        startBot();
      }, retryDelay);
      return;
    }

    // نجح الاتصال
    loginFailCount = 0;
    retryDelay = 5000;
    const BOT_ID = api.getCurrentUserID();
    console.log("✅ يعمل | ID:", BOT_ID);

    // حفظ أول مرة
    saveAppState(api);

    // ── تجديد appState تلقائياً كل 20 دقيقة ──────────────────
    const saveTimer = setInterval(() => {
      saveAppState(api);
      console.log("💾 تم تجديد appState.");
    }, 20 * 60 * 1000);

    // ── تغليف sendMessage لتتبع الرسائل ───────────────────────
    const _origSend = api.sendMessage.bind(api);
    api.sendMessage = (msg, threadID, cb) => {
      if (typeof cb === "function") {
        return _origSend(msg, threadID, (e2, info) => {
          if (!e2 && info?.messageID) trackMsg(threadID, info.messageID);
          cb(e2, info);
        });
      }
      const p = _origSend(msg, threadID);
      if (p?.then) return p.then(info => { if (info?.messageID) trackMsg(threadID, info.messageID); return info; });
      return p;
    };

    const hostingInfo = { platform: os.platform(), arch: os.arch(), node: process.version };

    api.listenMqtt((err, event) => {
      if (err) {
        if (botActive) {
          console.log("⚠️ انقطع الاتصال، جاري إعادة الاتصال...");
          botActive = false;
          clearInterval(saveTimer);
          for (const key in automicTimers) {
            clearInterval(automicTimers[key]);
            delete automicTimers[key];
          }
          setTimeout(startBot, 5000);
        }
        return;
      }

      if (!event) return;

      // تمرير المطورين الفرعيين (الأدمنات) للأحداث
      const data = loadData();
      const subDevs = data.admins || [];

      for (const e in events) {
        try {
          events[e](api, event, config, loadData, saveData, automicTimers, BOT_ID, startTime, subDevs);
        } catch {}
      }

      if (!event.body) return;

      // تحويل senderID لنص للمقارنة الصحيحة
      const senderID = String(event.senderID);
      const isAllowed = config.DEV_IDS.includes(senderID) || subDevs.includes(senderID);
      if (!isAllowed) return;

      const PREFIX = data.prefix || "!";
      const body = event.body.trim();
      let cmd = null, args = [];

      if (body.startsWith(PREFIX)) {
        args = body.slice(PREFIX.length).trim().split(" ");
        cmd = args[0].toLowerCase();
      } else if (data.freePrefix) {
        args = body.trim().split(" ");
        cmd = args[0].toLowerCase();
      }

      if (!cmd || !commands[cmd]) return;

      try {
        const result = commands[cmd](
          api, event, args, startTime,
          loadData, saveData, automicTimers,
          config, hostingInfo, botSentMessages, BOT_ID
        );
        if (result?.catch) result.catch(e => console.log("خطأ:", e.message));
      } catch (e) {
        console.log("خطأ:", e.message);
      }
    });
  });
}

startBot();
