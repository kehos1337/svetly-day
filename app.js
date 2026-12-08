const STORAGE_KEY = "svetly-day-data";

const moodNames = ["Очень тяжело", "Тяжело", "Нормально", "Хорошо", "Очень хорошо"];
const data = loadData();

const mood = document.querySelector("#mood");
const moodValue = document.querySelector("#moodValue");
const taskProgress = document.querySelector("#taskProgress");
const historyElement = document.querySelector("#history");
const crisisCard = document.querySelector("#crisisCard");

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
      moodHistory: [],
      stateHistory: [],
      journal: [],
      phrases: [],
      tasks: {},
      contact: null,
      theme: "light"
    };
  } catch {
    return {
      moodHistory: [],
      stateHistory: [],
      journal: [],
      phrases: [],
      tasks: {},
      contact: null,
      theme: "light"
    };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function renderHistory() {
  if (!data.moodHistory.length) {
    historyElement.innerHTML = '<p class="range-labels">Пока нет записей</p>';
    return;
  }

  historyElement.innerHTML = data.moodHistory
    .slice(-7)
    .reverse()
    .map((entry) => `
      <div class="history-row">
        <span>${moodNames[entry.value - 1]}</span>
        <span>${formatDate(entry.date)}</span>
      </div>
    `)
    .join("");
}

function renderTasks() {
  const today = new Date().toISOString().slice(0, 10);
  document.querySelectorAll("[data-task]").forEach((checkbox) => {
    checkbox.checked = data.tasks[today]?.[checkbox.dataset.task] === true;
  });
  updateTaskProgress();
}

function updateTaskProgress() {
  const checked = [...document.querySelectorAll("[data-task]:checked")].length;
  taskProgress.textContent = `${checked} из 3`;
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  data.theme = theme;
  saveData();
}

document.querySelector("#today").textContent = new Date().toLocaleDateString("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long"
});

setTheme(data.theme || "light");

mood.addEventListener("input", () => {
  moodValue.textContent = moodNames[Number(mood.value) - 1];
});

document.querySelector("#saveMoodButton").addEventListener("click", () => {
  const value = Number(mood.value);
  data.moodHistory.push({ value, date: new Date().toISOString() });
  data.moodHistory = data.moodHistory.slice(-30);
  saveData();
  moodValue.textContent = moodNames[value - 1];
  renderHistory();
  renderWeekChart();
  crisisCard.hidden = value > 2;
  document.querySelector("#greeting").textContent =
    value <= 2 ? "Сделайте один мягкий шаг навстречу себе" : "Вы справляетесь шаг за шагом";

  if (value <= 2) {
    document.querySelector('[data-task="walk"]').parentElement.style.opacity = "0.65";
    document.querySelector('[data-task="contact"]').parentElement.style.opacity = "0.65";
  } else {
    document.querySelector('[data-task="walk"]').parentElement.style.opacity = "";
    document.querySelector('[data-task="contact"]').parentElement.style.opacity = "";
  }
});

document.querySelector("#openMoodButton").addEventListener("click", () => {
  document.querySelector("#mood").scrollIntoView({ behavior: "smooth", block: "center" });
});

document.querySelectorAll("[data-task]").forEach((checkbox) => {
  checkbox.addEventListener("change", () => {
    const today = new Date().toISOString().slice(0, 10);
    data.tasks[today] ||= {};
    data.tasks[today][checkbox.dataset.task] = checkbox.checked;
    saveData();
    updateTaskProgress();
  });
});

document.querySelector("#clearHistoryButton").addEventListener("click", () => {
  data.moodHistory = [];
  saveData();
  renderHistory();
});

data.stateHistory ||= [];
data.journal ||= [];
data.phrases ||= [];

function renderWeekChart() {
  const chart = document.querySelector("#weekChart");
  const averageElement = document.querySelector("#weekAverage");
  const today = new Date();
  const days = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setHours(12, 0, 0, 0);
    date.setDate(today.getDate() - offset);
    const key = date.toISOString().slice(0, 10);
    const entries = data.moodHistory.filter((entry) => entry.date.slice(0, 10) === key);
    const average = entries.length
      ? entries.reduce((sum, entry) => sum + entry.value, 0) / entries.length
      : null;
    days.push({ date, average });
  }

  chart.innerHTML = days.map((day) => {
    const label = day.date.toLocaleDateString("ru-RU", { weekday: "short" });
    const height = day.average ? Math.max(14, day.average * 24) : 8;
    return `
      <div class="chart-day">
        <div class="chart-bar" style="height:${height}px" title="${day.average ? day.average.toFixed(1) : "Нет данных"}"></div>
        <span>${label}</span>
      </div>
    `;
  }).join("");

  const available = days.filter((day) => day.average !== null);
  averageElement.textContent = available.length
    ? `Среднее: ${(available.reduce((sum, day) => sum + day.average, 0) / available.length).toFixed(1)}`
    : "Среднее: —";
}

document.querySelector("#saveStateButton").addEventListener("click", () => {
  data.stateHistory.push({
    date: new Date().toISOString(),
    anxiety: Number(document.querySelector("#anxiety").value),
    sleep: Number(document.querySelector("#sleep").value),
    energy: Number(document.querySelector("#energy").value)
  });
  data.stateHistory = data.stateHistory.slice(-30);
  saveData();
  document.querySelector("#saveStateButton").textContent = "Сохранено";
  setTimeout(() => {
    document.querySelector("#saveStateButton").textContent = "Сохранить состояние";
  }, 1200);
});

document.querySelector("#thoughtForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const situation = document.querySelector("#situation").value.trim();
  const thought = document.querySelector("#thought").value.trim();
  const action = document.querySelector("#action").value.trim();

  if (!situation && !thought && !action) {
    return;
  }

  data.journal.push({
    date: new Date().toISOString(),
    situation,
    thought,
    action
  });
  data.journal = data.journal.slice(-100);
  saveData();
  event.target.reset();

  const button = event.target.querySelector("button");
  button.textContent = "Запись сохранена";
  setTimeout(() => { button.textContent = "Сохранить запись"; }, 1200);
});

const supportPhrases = [
  "Мне не нужно решать всё прямо сейчас.",
  "Один маленький шаг уже является прогрессом.",
  "Сегодня я могу быть мягким к себе.",
  "Мои чувства имеют право быть здесь.",
  "Я могу попросить о поддержке.",
  "Следующая правильная вещь — это просто сделать следующий шаг."
];
let phraseIndex = 0;

document.querySelector("#nextPhraseButton").addEventListener("click", () => {
  phraseIndex = (phraseIndex + 1) % supportPhrases.length;
  document.querySelector("#supportPhrase").textContent = supportPhrases[phraseIndex];
});

function renderSavedPhrases() {
  const element = document.querySelector("#savedPhrases");
  element.innerHTML = data.phrases.length
    ? data.phrases.slice(-5).map((phrase) => `<div>• ${phrase}</div>`).join("")
    : "<div>Нет сохранённых фраз</div>";
}

document.querySelector("#savePhraseButton").addEventListener("click", () => {
  const phrase = document.querySelector("#supportPhrase").textContent;
  if (!data.phrases.includes(phrase)) {
    data.phrases.push(phrase);
  }
  saveData();
  renderSavedPhrases();
});

document.querySelector("#contactsForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#contactName").value.trim();
  const phone = document.querySelector("#contactPhone").value.trim();
  if (!name || !phone) {
    return;
  }
  data.contact = { name, phone };
  saveData();
  renderContact();
});

function renderContact() {
  const element = document.querySelector("#contactResult");
  if (!data.contact) {
    element.innerHTML = "";
    return;
  }
  const phoneLink = data.contact.phone.replace(/[^+\d]/g, "");
  element.innerHTML = `
    <div>${data.contact.name}</div>
    <a class="primary" href="tel:${phoneLink}">Позвонить</a>
  `;
}

document.querySelector("#exportButton").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `svetly-day-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#themeButton").addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

const breathingCircle = document.querySelector("#breathingCircle");
const breathingText = document.querySelector("#breathingText");
const breathingStatus = document.querySelector("#breathingStatus");
const breathingButton = document.querySelector("#breathingButton");
let breathingTimer = null;

breathingButton.addEventListener("click", () => {
  if (breathingTimer) {
    clearInterval(breathingTimer);
    breathingTimer = null;
  }

  let remaining = 60;
  breathingCircle.classList.add("active");
  breathingButton.disabled = true;
  breathingStatus.textContent = "Идёт упражнение";

  const updateBreathing = () => {
    const phase = remaining % 8;
    breathingText.textContent = phase >= 4 ? "Выдох" : "Вдох";
    remaining -= 1;

    if (remaining < 0) {
      clearInterval(breathingTimer);
      breathingTimer = null;
      breathingCircle.classList.remove("active");
      breathingText.textContent = "Готово";
      breathingStatus.textContent = "Завершено";
      breathingButton.disabled = false;
      breathingButton.textContent = "Повторить";
    }
  };

  updateBreathing();
  breathingTimer = setInterval(updateBreathing, 1000);
});

const notificationTime = document.querySelector("#notificationTime");
const notificationButton = document.querySelector("#notificationButton");
const testNotificationButton = document.querySelector("#testNotificationButton");
const notificationStatus = document.querySelector("#notificationStatus");

data.notificationTime ||= "19:00";
data.notificationsEnabled ||= false;
notificationTime.value = data.notificationTime;

function updateNotificationStatus() {
  if (!("Notification" in window)) {
    notificationStatus.textContent = "Уведомления не поддерживаются браузером";
    notificationButton.disabled = true;
    testNotificationButton.disabled = true;
    return;
  }

  if (Notification.permission === "denied") {
    notificationStatus.textContent = "Разрешение заблокировано в браузере";
    notificationButton.textContent = "Разрешение заблокировано";
    notificationButton.disabled = true;
    return;
  }

  if (data.notificationsEnabled && Notification.permission === "granted") {
    notificationStatus.textContent = `Напоминание включено на ${data.notificationTime}`;
    notificationButton.textContent = "Выключить";
  } else {
    notificationStatus.textContent = "Уведомления выключены";
    notificationButton.textContent = "Включить";
  }
}

function sendNotification(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return false;
  }

  new Notification(title, {
    body,
    tag: "svetly-day-reminder"
  });
  return true;
}

notificationButton.addEventListener("click", async () => {
  if (data.notificationsEnabled) {
    data.notificationsEnabled = false;
    saveData();
    updateNotificationStatus();
    return;
  }

  if (!("Notification" in window)) {
    updateNotificationStatus();
    return;
  }

  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    data.notificationsEnabled = true;
    data.notificationTime = notificationTime.value;
    saveData();
  }
  updateNotificationStatus();
});

notificationTime.addEventListener("change", () => {
  data.notificationTime = notificationTime.value || "19:00";
  saveData();
  updateNotificationStatus();
});

testNotificationButton.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    updateNotificationStatus();
    return;
  }

  if (Notification.permission !== "granted") {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      data.notificationsEnabled = true;
      saveData();
    }
  }

  if (!sendNotification("Светлый день", "Сделайте один маленький шаг: отметьте настроение или выпейте воды.")) {
    updateNotificationStatus();
  }
});

let lastReminderKey = "";
setInterval(() => {
  if (!data.notificationsEnabled || Notification.permission !== "granted") {
    return;
  }

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const reminderKey = `${now.toISOString().slice(0, 10)}-${hh}:${mm}`;

  if (`${hh}:${mm}` === data.notificationTime && reminderKey !== lastReminderKey) {
    lastReminderKey = reminderKey;
    sendNotification(
      "Время для небольшого шага",
      "Отметьте настроение и выполните одну маленькую приятную задачу."
    );
  }
}, 30000);

updateNotificationStatus();
renderHistory();
renderTasks();
renderWeekChart();
renderSavedPhrases();
renderContact();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
