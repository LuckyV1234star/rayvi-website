import { budgetLabel, spentAmount, type ShowcaseState } from "@/lib/showcase";
import { tourGlyph } from "@/lib/tour-glyphs";

type Phrase = (zh: string, en: string) => string;

function button(key: string, html: string, className = "", label = "", pressed: boolean | null = null): string {
  const named = label ? ` aria-label="${label}" title="${label}"` : "";
  const state = pressed === null ? "" : ` aria-pressed="${pressed}"`;
  return `<button type="button" data-tour="${key}" class="${className}"${named}${state}>${html}</button>`;
}

export function renderShowcaseScreen(current: ShowcaseState, mobile: boolean, tr: Phrase): string {
  const title = tr(
    "對話,日曆,任務,開支,記憶,提醒,設定,更多",
    "Chat,Calendar,Tasks,Expenses,Memory,Reminders,Settings,More",
  ).split(",");
  const icons = ["MessageCircle", "CalendarDays", "ListTodo", "Wallet", "BookHeart", "Bell", "Settings", "LayoutGrid"];
  const moodNames = tr("興奮,專注中,空閒,害羞,休息中,困惑", "Excited,Focused,Idle,Shy,Resting,Confused").split(",");
  const moodKeys = ["excited", "focused", "idle", "shy", "resting", "confused"];
  const emoteKeys = ["excited", "hmmmm", "happy", "shy", "sleep", "confuse"];
  const moodNotes = [
    tr("好消息！想先跟你分享。", "I have news to share!"),
    tr("我在整理下午的行程。", "Planning your afternoon."),
    tr("我在這裏，隨時可以聊聊。", "Here whenever you need me."),
    tr("你這麼說，我會害羞的。", "You make me blush."),
    tr("我先休息一下，待會見。", "Taking a little break."),
    tr("我想再確認一個細節。", "Let me check one detail."),
  ];
  const line =
    current.decision === 2 && current.mood === 0
      ? tr("四點見！我會提早提醒你。", "See you at four! I’ll remind you.")
      : current.decision === 1 && current.mood === 2
        ? tr("三點見，我在這裏陪你。", "I’ll be here at three.")
        : moodNotes[current.mood];
  const mood = moodKeys[current.mood];
  const emote = emoteKeys[current.mood];
  const portrait = `<img class="ava" src="/ui/show/${current.look}-moods-${mood}.webp" alt="">`;
  const at = current.decision === 2 ? "16:00" : "15:00";
  const times = current.later ? "17:45" : "17:30";
  const meeting = tr("設計會議", "Design review");
  const parcel = tr("取包裹", "Pick up parcel");
  const today = tr("今天", "Today");
  const spent = spentAmount(current);
  const money = (value: number) => "HK$" + value.toLocaleString("en-US");
  const budget = budgetLabel(current);
  const prepare = tr("整理設計稿", "Prepare mockups");
  const printer = tr("回覆印刷報價", "Reply to printer");
  const status = [tr("待確認", "Pending"), tr("已保留", "Kept"), tr("已改期", "Moved")][current.decision];
  const tag = `<span class="badge ${current.decision ? "saved" : ""}">${status}</span>`;
  const link = (index: number) =>
    button(
      "tab" + index,
      tourGlyph(icons[index]) +
        title[index] +
        (index === 2 && !mobile ? `<span class="num">${2 - Number(current.task) - Number(current.proof)}</span>` : ""),
      "navitem",
      "",
      current.tab === index || (mobile && index === 7 && current.tab >= 4),
    );
  const styleLink = `<a class="navitem" href="#character">${tourGlyph("Palette")}${tr("編輯 Rayvi", "Edit Rayvi")}</a>`;
  const left = `<div class="rail"><div class="logotype">Rayvi<sup>✦</sup></div><a href="#character" class="identity">${portrait}<b>Rayvi</b><span>${moodNames[current.mood]}</span>${current.folded ? `<div>${line}</div>` : ""}</a><div class="railnav">${[0, 1, 2, 3, 4].map(link).join("")}${link(5)}<div class="split"></div>${styleLink}${link(6)}</div><div class="account"><b>A</b><div>Akina<div class="dim">${tr("Pro 方案", "Pro plan")}</div></div>${tourGlyph("ChevronsUpDown")}</div></div>`;
  const dates =
    '<div class="dates">' +
    (tr("一二三四五六日", "MTWTFSS").split("") as string[])
      .map((day, index) => `<span>${day}<b>${14 + index}</b></span>`)
      .join("") +
    "</div>";
  const taskRow = (key: string, name: string, done: boolean) =>
    button(key, `<i class="tick">${done ? tourGlyph("Check") : ""}</i>${name}`, `taskrow ${done ? "struck" : ""}`, "", done);
  const event = (time: string, text: string, sub: string, style: string, tab: number, flag = "") =>
    button("tab" + tab, `<time>${time}</time><div>${text}<span>${sub}</span></div>${flag}`, "event " + style);
  const now = '<div class="now">13:20</div>';
  const events =
    event("09:30", tr("團隊早會", "Team stand-up"), tr("已結束", "Finished"), "past", 1) +
    now +
    event(
      at,
      meeting,
      "Google Meet",
      "review",
      0,
      current.decision ? "" : `<span class="badge">${tr("待改期", "Pending")}</span>`,
    ) +
    (current.added ? event(times, parcel, tr("提醒", "Reminder"), "pickup", 5) : "") +
    event("18:30", tr("晚餐", "Dinner"), tr("銅鑼灣", "Causeway Bay"), "dinner", 1);
  const liveImage = button(
    "portrait",
    `<img class="liveArt" src="/ui/show/${current.look}-moods-${mood}.webp" alt=""><span class="enlarge">${tourGlyph("Maximize2")}</span><span class="current"><span class="status"><i></i>${moodNames[current.mood]}</span><span class="thought">${line}</span></span>`,
    "moodHero",
    `${tr("放大 Rayvi 的心情圖", "View Rayvi’s mood")} · ${moodNames[current.mood]} · ${line}`,
  );
  const galleryImage = (index: number) =>
    `<img src="/ui/show/${current.galleryLook}-moods-${moodKeys[index]}.webp" alt="${moodNames[index]}">`;
  const gallery =
    current.overlay === "portrait"
      ? `<div class="pop gallery" role="dialog" aria-modal="true" aria-label="${tr("心情預覽", "Mood preview")}"><div class="fullArt">${galleryImage(current.galleryMood)}</div><div class="galleryText"><div class="group">Rayvi ${button("close", tourGlyph("X"), "push", tr("關閉", "Close"))}</div><div class="overline">${current.galleryMood === current.mood && current.galleryLook === current.look ? tr("現在的心情", "Current mood") : tr("心情預覽", "Mood preview")}</div><div class="largeName" aria-live="polite">${moodNames[current.galleryMood]}</div><div class="quote">${current.galleryMood === current.mood ? line : moodNotes[current.galleryMood]}</div><div class="looks">${button("skin0", tr("預設", "Default"), "", "", current.galleryLook === 0)}${button("skin1", tr("紅水手服", "Red Sailor"), "", "", current.galleryLook === 1)}</div><div class="expressions">${moodNames.map((name, index) => button("peek" + index, galleryImage(index) + `<span>${name}</span>`, "", "", index === current.galleryMood)).join("")}</div>${button("close", tr("回到桌面", "Back to desktop"), "primary")}</div></div>`
      : "";
  const activeTotal = Number(!current.task) + Number(!current.proof);
  const rightTab = (index: number, name: string, count: number) =>
    `<button type="button" id="railTab${index}" role="tab" aria-controls="railPanel${index}" data-pane="${index}" aria-selected="${current.railPane === index}" tabindex="${current.railPane === index ? "0" : "-1"}">${name}<span>${count}</span></button>`;
  const rightTabs = `<div class="miniSwitch" role="tablist" aria-label="${tr("行程與任務", "Agenda and tasks")}">${rightTab(0, tr("今日行程", "Agenda"), 3 + Number(current.added))}${rightTab(1, tr("進行中任務", "Active tasks"), activeTotal)}</div>`;
  const rightPanel = (index: number, header: string, content: string) =>
    `<div id="railPanel${index}" class="railPanel" role="tabpanel" aria-labelledby="railTab${index}"${current.railPane === index ? "" : " hidden"}><div class="railCaption">${header}</div><div class="railScroll" data-scroll="${index}" tabindex="0" aria-labelledby="railTab${index}">${content}</div></div>`;
  const agendaPanel = rightPanel(
    0,
    `<span>${tr("12 月 14 日　週一", "Mon, Dec 14")}</span>${button("tab1", tourGlyph("CalendarDays"), "push", tr("開啟日曆", "Open calendar"))}${button("tab5", tourGlyph("Plus"), "", tr("試加提醒", "Try a reminder"))}`,
    `<div class="events">${events}</div>`,
  );
  const activeItems =
    (current.task ? "" : taskRow("task", prepare, false)) + (current.proof ? "" : taskRow("proof", printer, false));
  const undo =
    current.lastDone &&
    ((current.lastDone === "task" && current.task) || (current.lastDone === "proof" && current.proof))
      ? `<div class="undoRow" role="status">${tourGlyph("Check")}<span>${tr("已移到封存", "Archived")}</span>${button("restoreTask", tr("復原", "Undo"), "push")}</div>`
      : "";
  const empty = `<div class="allDone">${tourGlyph("CircleCheck")}<b>${tr("任務全部完成了", "All tasks complete")}</b></div>`;
  const taskPanel = rightPanel(
    1,
    `<span>${tr("已完成 ", "Completed ")}${2 - activeTotal} / 2</span>${button("tab2", tr("開啟任務板", "Task board") + tourGlyph("ChevronRight"), "push goBoard")}`,
    `<div class="activeList">${activeItems || empty}${undo}</div>`,
  );
  const side = `<div class="todayPanel">${liveImage}<div class="sideInner">${rightTabs}${agendaPanel}${taskPanel}${button("tab3", `<div><span>${tourGlyph("Wallet")}${tr("本月剩餘預算", "Budget left")}</span><b>${budget}</b></div>${tourGlyph("ChevronRight")}`, "balance")}</div></div>`;
  const user = (text: string) => `<div class="mine">${text}</div>`;
  const answer = (time: string, text: string) =>
    `<div class="reply">${portrait}<div><b>Rayvi</b><time>${time}</time><div>${text}</div></div></div>`;
  const lunch = tr("午餐", "Lunch");
  const lunchText = tr("午餐花了 68 元。", "I spent HK$68 on lunch.");
  const logged =
    user(lunchText) +
    answer("12:35", tr("記好了！這筆放在「餐飲」。", "Logged under Food.")) +
    button(
      "tab3",
      `<i>${tourGlyph("Utensils")}</i><div>${lunch}<span class="dim">${tr("餐飲  ·  今天", "Food  ·  Today")}</span></div><b>−HK$68</b>${tourGlyph("ChevronRight")}`,
      "receipt",
    ) +
    `<img class="stamp4" src="/ui/show/${current.look}-emotes-happy.webp" alt="">`;
  const reply = [
    tr(
      mobile ? "四點有空。要把今天這一場<br>延後一小時嗎？" : "四點有空。要把今天這一場延後一小時嗎？",
      "4 pm is free. Move just today’s meeting?",
    ),
    tr("好，保留原來的時間。", "Okay, I kept the original time."),
    tr("改好了，其他星期的時間維持不變。", "Done. Other weeks are unchanged."),
  ][current.decision];
  const scope = `<span class="scope">${tourGlyph("Repeat2")}${tr("僅此次", "Once")}</span>`;
  const card = `<div class="meeting" aria-live="polite"><div>${tourGlyph("CalendarClock")}${meeting}${tag}</div><div class="slot"><span>${today}</span>${current.decision === 1 ? "15:00 – 16:00" : (mobile ? "15:00" : "15:00 – 16:00") + tourGlyph("ArrowRight") + "<b>16:00 – 17:00</b>"}</div><div class="choose">${scope}${current.decision ? button("again", tr("再試一次", "Retry")) + button("tab1", tr("查看日曆", "Calendar"), "primary") : button("no", tr("保留原時間", "Keep time")) + button("yes", tr("確認改期", "Confirm"), "primary")}</div></div>`;
  const welcome = `<div class="checkIn">${tr("Akina，下午三點有設計會議，要我提早提醒你嗎？", "Akina, your design review is at 3 pm. Want a reminder?")}</div>`;
  const chat = `<div class="chat"><div class="daylabel">${today}${mobile ? "  ·  13:20" : ""}</div>${mobile ? welcome : current.paid ? logged : ""}${user(tr("把今天的設計會議改到下午四點。", "Move today’s design review to 4 pm."))}${answer("13:20", reply)}${card}${mobile ? `<img class="stamp4" src="/ui/show/${current.look}-emotes-${current.decision === 2 ? "happy" : emote}.webp" alt="">` : ""}</div>`;
  const composer = mobile
    ? `<div class="sendRow">${button("picker", tourGlyph("Plus"), "attach4", tr("選擇示範訊息", "Choose a message"))}${button("picker", `<span>${tr("傳訊息給 Rayvi…", "Message Rayvi…")}</span><i>${tourGlyph("ArrowUp")}</i>`, "send4")}</div>`
    : button(
        "picker",
        `<span>${tr("傳訊息給 Rayvi…", "Message Rayvi…")}</span><div>${tourGlyph("Plus")}${tourGlyph("Image")}<i>${tourGlyph("ArrowUp")}</i></div>`,
        "composer",
        tr("選擇示範訊息", "Choose a sample message"),
      );
  const calendar = `<div class="pane cal"><div class="paneTop">${tr("2026 年 12 月", "December 2026")}<span class="badge saved">${today}</span></div>${dates}<div class="group">${tr("12 月 14 日", "Dec 14")}${button("tab5", tourGlyph("Bell") + title[5], "push")}</div>${events}${button("tab5", tourGlyph("Plus") + tr("試試自動安排提醒", "Try automatic scheduling"), "primary")}</div>`;
  const columns = [tr("待開始", "Initiatives"), tr("進行中", "Active"), tr("已封存", "Archived")];
  const board =
    '<div class="pane board">' +
    columns
      .map((name, index) => {
        if (index === 0) return `<div><b>${name}</b><div class="seed">${tr("構思新包裝", "Explore packaging")}</div></div>`;
        const taskHere = current.task === Boolean(index - 1) ? taskRow("task", prepare, current.task) : "";
        const proofHere = current.proof === Boolean(index - 1) ? taskRow("proof", printer, current.proof) : "";
        return `<div><b>${name}</b>${taskHere}${proofHere}</div>`;
      })
      .join("") +
    "</div>";
  const series = [120, 230, 100, 180, 80, 320, 150, 50, 270, 180, 140, 240, 100, spent - 2160];
  const bars =
    `<div class="bars" role="img" aria-label="${tr("十二月每日支出", "Daily expenses in December")} ${series.join(", ")}">` +
    series
      .map(
        (value, index) =>
          `<div title="12/${index + 1} · HK$${value}"><i style="height:${value / 3.2}%"></i><span>${[0, 3, 6, 9, 13].includes(index) ? index + 1 : ""}</span></div>`,
      )
      .join("") +
    "</div>";
  const expense = `<div class="pane expenses"><div class="paneTop">${tr("2026 年 12 月", "December 2026")}</div><div class="summary">${tr("本月剩餘預算", "Monthly budget left")}<div class="total4">${budget}<span>${tr("共 ", "of ")}HK$6,000</span></div><progress value="${spent}" max="6000"></progress>${tr("已支出 ", "Spent ")}${(spent / 60).toFixed(1)}%<div class="figures">${tr("支出", "Spent")} <b>${money(spent)}</b>${tr("收入", "Income")} <b>HK$8,000</b></div></div><div class="group">${tr("每日支出", "Daily expenses")}</div>${bars}<div class="group">${tr("最近交易", "Recent transactions")}</div>${current.watch ? `<div class="trans">${tourGlyph("Coffee")}${tr("咖啡", "Coffee")}<b>−HK$25</b></div>` : ""}${current.paid ? `<div class="trans">${tourGlyph("Utensils")}${lunch}<b>−HK$68</b></div>` : ""}<div class="trans">${tourGlyph("MapPin")}${tr("港鐵", "MTR")}<b>−HK$12</b></div>${current.paid ? button("watch", current.watch ? tr("重播記帳示範", "Replay expenses") : tr("用 Apple Watch 記下咖啡 · HK$25", "Log coffee on Apple Watch · $25"), "primary") : button("paid", lunchText + " ↑", "primary")}</div>`;
  const memory = `<div class="pane"><div class="paneTop">${tr("重要資訊", "Key knowledge")}</div><div class="summary">${current.keep ? tr("不吃香菜，推薦餐廳時請留意。", "Avoid coriander when suggesting restaurants.") : tr("已刪除這條偏好。", "Preference removed.")}${button("memory", current.keep ? tr("刪除示例記憶", "Delete sample") : tr("復原", "Undo"), "secondary")}</div><div class="paneTop">${tr("對你的理解", "Understanding")}</div><div class="summary">${tr("你喜歡在會議前留十分鐘準備。", "You prefer ten minutes to prepare before a meeting.")}</div></div>`;
  const reminder = `<div class="pane">${user(tr("今天提醒我去取包裹。", "Remind me to collect my parcel today."))}${answer("13:21", current.later ? tr("好，已延遲 15 分鐘。", "Snoozed for 15 minutes.") : tr(mobile ? "我找到了會議後的空檔，<br>晚餐前還有時間。" : "我找到了會議後的空檔，晚餐前還有時間。", "I found a gap after the meeting, before dinner."))}<div class="summary">${parcel}<b>${times}</b>${button("later", current.later ? tr("還原時間", "Reset time") : tr("延遲 15 分鐘", "Snooze 15 min"), "primary")}${button("tab1", tr("查看日曆", "Calendar"), "secondary")}</div></div>`;
  const settings = `<div class="pane more">${styleLink}${link(5)}${link(4)}${button("language", tourGlyph("Settings") + tr("語言　繁中 / EN", "Language　EN / 繁中"), "navitem")}${button("reset", tourGlyph("RefreshCcw") + tr("重設示範", "Reset demo"), "navitem")}</div>`;
  const body = [chat + composer, calendar, board, expense, memory, reminder, settings, settings][current.tab];
  const todayTrigger = button(
    "daySheet",
    tourGlyph("CalendarDays") + today,
    "openToday",
    tr("查看今日行程和任務", "Today’s agenda and tasks"),
  );
  const menuTrigger = button("menuSheet", tourGlyph("Menu"), "openMenu", tr("選單", "Menu"));
  const phoneIdentity = button(
    "whoSheet",
    `${portrait}<div><b>Rayvi</b><span class="currentTag"><i></i>${moodNames[current.mood]}</span></div>`,
    "phoneIdentity",
    tr("查看 Rayvi 的心情", "See Rayvi’s mood"),
  );
  const phoneHead = `<div class="head phoneHead">${current.tab ? button("tab0", tourGlyph("ArrowLeft"), "returnChat", tr("回到對話", "Back to chat")) + `<b>${title[current.tab]}</b>` : phoneIdentity}${todayTrigger}${menuTrigger}</div>`;
  const deskHead = `<div class="head">${title[current.tab]}${button("search", tourGlyph("Search"), "push", tr("搜尋示例", "Search sample"))}${button("fold", tourGlyph("PanelRight"), "tint", tr("顯示或隱藏右欄", "Toggle side panel"))}</div>`;
  const closeSheet = button("close", tourGlyph("X"), "closeSheet", tr("關閉", "Close"));
  const sheet = (name: string, className: string, contents: string) =>
    `<div class="pop ${className}" role="dialog" aria-modal="true" aria-label="${name}">${contents}</div>`;
  const todaySheet = sheet(
    today,
    "daySheet",
    `<div class="grab"></div><div class="sheetTitle">${today}${closeSheet}</div><div class="todayPanel">${rightTabs}${agendaPanel}${taskPanel}</div>`,
  );
  const menuSheet = sheet(
    tr("選單", "Menu"),
    "menuSheet",
    `<div class="drawerHead">${portrait}<div><b>Rayvi</b><span>${moodNames[current.mood]}</span></div>${closeSheet}</div><div class="drawerLinks">${[0, 1, 2, 3, 4, 5].map(link).join("")}<div class="split"></div>${styleLink}${link(6)}</div>`,
  );
  const moodSheet = sheet(
    "Rayvi",
    "whoSheet",
    `<div class="portraitFrame"><img class="uncut" src="/ui/show/${current.look}-moods-${mood}.webp" alt="">${closeSheet}</div><div class="moodWords"><b>Rayvi</b><span class="currentTag"><i></i>${moodNames[current.mood]}</span><div>${line}</div></div>${styleLink}`,
  );
  const phonePopup = mobile
    ? ({ daySheet: todaySheet, menuSheet, whoSheet: moodSheet } as Record<string, string>)[current.overlay] || ""
    : "";
  const statusBar = `<div class="statusbar">13:20<i></i>${tourGlyph("Signal")}${tourGlyph("Wifi")}${tourGlyph("BatteryFull")}</div>`;
  const pick = `<div class="pop"><div class="group">${current.overlay === "search" ? tr("搜尋示例", "Search sample") : tr("試着說", "Try saying")}${button("close", tourGlyph("X"), "push", tr("關閉", "Close"))}</div>${current.overlay === "search" ? `<input id="findDemo" placeholder="${tr("搜尋日曆、開支…", "Search the demo…")}">${[0, 1, 2, 3, 4, 5].map(link).join("")}` : button("tab5", tr("今天提醒我去取包裹。", "Remind me to collect my parcel.")) + button("paid", lunchText) + button("again", tr("把設計會議改到下午四點。", "Move the design review to 4 pm."))}</div>`;
  const popup = current.overlay ? `<div class="scrim">${phonePopup || gallery || pick}</div>` : "";
  return `<div class="app ${current.folded && !mobile ? "folded" : ""}">${mobile ? statusBar : left}<div class="main4">${mobile ? phoneHead : deskHead}${body}</div>${mobile ? '<div class="safeSpace" aria-hidden="true"></div>' : current.folded ? "" : side}${popup}</div>`;
}
