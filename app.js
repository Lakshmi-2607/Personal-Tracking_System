const storageKey = "trackerHubData";
const data = JSON.parse(localStorage.getItem(storageKey) || "{}");

const $ = (id) => document.getElementById(id);
const saveData = () => localStorage.setItem(storageKey, JSON.stringify(data));

data.profile ||= { nickname: "Friend", role: "teacher" };
data.plans ||= [];
data.todos ||= [];
data.targets ||= { week: "", month: "", year: "" };
data.health ||= { water: 0, steps: 0, lastDate: new Date().toDateString() };
data.finance ||= [];
data.notes ||= "";
data.reminders ||= [];

function resetDailyHealthIfNeeded() {
  const today = new Date().toDateString();
  if (data.health.lastDate !== today) {
    data.health = { water: 0, steps: 0, lastDate: today };
    saveData();
  }
}

function renderPlans() {
  const list = $("planList");
  list.innerHTML = "";
  data.plans
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .forEach((p) => {
      const li = document.createElement("li");
      li.textContent = `${p.date}: ${p.text}`;
      list.appendChild(li);
    });
}

function renderTodos() {
  const list = $("todoList");
  list.innerHTML = "";
  data.todos.forEach((t, idx) => {
    const li = document.createElement("li");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = t.done;
    box.onchange = () => {
      data.todos[idx].done = box.checked;
      saveData();
    };
    li.append(box, ` ${t.text}`);
    if (t.done) li.style.textDecoration = "line-through";
    list.appendChild(li);
  });
}

function renderHealth() {
  $("healthSummary").textContent = `Today: ${data.health.water} glasses water, ${data.health.steps} steps walked.`;
}

function calculate(range) {
  const now = new Date();
  return data.finance.filter((f) => {
    const d = new Date(f.date);
    if (range === "day") return d.toDateString() === now.toDateString();
    if (range === "week") {
      const diffDays = (now - d) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 7;
    }
    if (range === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return d.getFullYear() === now.getFullYear();
  });
}

function renderFinance() {
  const range = $("financeRange").value;
  const rows = calculate(range);
  const income = rows.filter((r) => r.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = rows.filter((r) => r.type === "expense").reduce((a, b) => a + b.amount, 0);
  $("financeSummary").textContent = `${range.toUpperCase()} → Income: ₹${income.toFixed(2)} | Expense: ₹${expense.toFixed(2)} | Balance: ₹${(income - expense).toFixed(2)}`;

  const list = $("financeList");
  list.innerHTML = "";
  rows.slice().reverse().forEach((r) => {
    const li = document.createElement("li");
    li.textContent = `${r.date} • ${r.type.toUpperCase()} • ₹${r.amount} • ${r.note}`;
    list.appendChild(li);
  });
}

function renderReminders() {
  const list = $("reminderList");
  list.innerHTML = "";
  data.reminders.forEach((r) => {
    const li = document.createElement("li");
    li.textContent = `${r.time} — ${r.text}`;
    list.appendChild(li);
  });
}

function aiResponse(input) {
  const name = data.profile.nickname || "Friend";
  const role = data.profile.role;

  const tones = {
    doctor: `Hi ${name}, health first. Breathe slowly, drink water now, and take a 10-minute walk.` ,
    teacher: `Hi ${name}, let us learn from this moment. What is one small win you can complete in 15 minutes?`,
    parent: `Hey ${name}, I am proud of you. Be kind to yourself, then do one meaningful task.`
  };

  const lower = input.toLowerCase();
  if (lower.includes("stress") || lower.includes("sad") || lower.includes("anxious")) {
    return `${tones[role]} You are safe. Write 3 feelings in notes, then do a calm breathing set.`;
  }
  if (lower.includes("money") || lower.includes("expense")) {
    return `${name}, review your month spending now and set one budget limit for this week.`;
  }
  if (lower.includes("communication") || lower.includes("speak")) {
    return `${name}, record your 3-minute video now, then watch once and note one strength + one improvement.`;
  }
  return `${tones[role]} Also remember: consistency beats perfection.`;
}

function addChatLine(text, cls) {
  const line = document.createElement("div");
  line.className = `chat-line ${cls}`;
  line.textContent = text;
  const box = $("chatBox");
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}

function setupCalculator() {
  const keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "=", "+", "C"];
  const grid = $("calcGrid");
  let expr = "";
  keys.forEach((k) => {
    const b = document.createElement("button");
    b.textContent = k;
    b.onclick = () => {
      if (k === "C") expr = "";
      else if (k === "=") {
        try {
          expr = String(Function(`"use strict"; return (${expr || 0})`)());
        } catch {
          expr = "Error";
        }
      } else expr += k;
      $("calcDisplay").value = expr;
    };
    grid.appendChild(b);
  });
}

let mediaStream;
let recorder;
let chunks = [];

$("startCam").onclick = async () => {
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    $("preview").srcObject = mediaStream;
    $("recordStatus").textContent = "Camera started.";
  } catch (e) {
    $("recordStatus").textContent = `Camera unavailable: ${e.message}`;
  }
};

$("startRecord").onclick = () => {
  if (!mediaStream) return ($("recordStatus").textContent = "Start camera first.");
  chunks = [];
  recorder = new MediaRecorder(mediaStream);
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const v = document.createElement("video");
    v.controls = true;
    v.src = url;
    $("recordings").prepend(v);
    $("recordStatus").textContent = "Recording saved in this session. Watch and note feedback in Notes.";
  };
  recorder.start();
  $("recordStatus").textContent = "Recording... keep it to 3 minutes.";
  setTimeout(() => {
    if (recorder && recorder.state === "recording") recorder.stop();
  }, 3 * 60 * 1000);
};

$("stopRecord").onclick = () => {
  if (recorder && recorder.state === "recording") recorder.stop();
};

$("saveProfile").onclick = () => {
  data.profile.nickname = $("nickname").value || "Friend";
  data.profile.role = $("aiRole").value;
  saveData();
  $("profileStatus").textContent = "Profile saved.";
};

$("addPlan").onclick = () => {
  const date = $("planDate").value;
  const text = $("planText").value.trim();
  if (!date || !text) return;
  data.plans.push({ date, text });
  $("planText").value = "";
  saveData();
  renderPlans();
};

$("addTodo").onclick = () => {
  const text = $("todoInput").value.trim();
  if (!text) return;
  data.todos.push({ text, done: false });
  $("todoInput").value = "";
  saveData();
  renderTodos();
};

$("saveTargets").onclick = () => {
  data.targets.week = $("weekTarget").value;
  data.targets.month = $("monthTarget").value;
  data.targets.year = $("yearTarget").value;
  saveData();
};

$("drinkWater").onclick = () => {
  data.health.water += 1;
  saveData();
  renderHealth();
};

$("walkDone").onclick = () => {
  data.health.steps += 500;
  saveData();
  renderHealth();
};

$("addFinance").onclick = () => {
  const amount = Number($("financeAmount").value);
  if (!amount) return;
  data.finance.push({
    type: $("financeType").value,
    amount,
    note: $("financeNote").value || "-",
    date: new Date().toISOString().slice(0, 10)
  });
  $("financeAmount").value = "";
  $("financeNote").value = "";
  saveData();
  renderFinance();
};

$("refreshFinance").onclick = renderFinance;

$("saveNotes").onclick = () => {
  data.notes = $("notes").value;
  saveData();
  $("notesStatus").textContent = "Notes saved.";
};

$("exportReport").onclick = () => {
  const rows = ["date,type,amount,note", ...data.finance.map((r) => `${r.date},${r.type},${r.amount},\"${r.note.replaceAll('"', '""')}\"`)];
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "finance-report.csv";
  a.click();
};

$("setReminder").onclick = () => {
  const text = $("reminderText").value.trim();
  const time = $("reminderTime").value;
  if (!text || !time) return;
  data.reminders.push({ text, time });
  saveData();
  renderReminders();
};

$("sendAI").onclick = () => {
  const input = $("aiInput").value.trim();
  if (!input) return;
  addChatLine(`You: ${input}`, "user");
  const reply = aiResponse(input);
  addChatLine(`AI: ${reply}`, "ai");
  $("aiInput").value = "";
};

function runReminderLoop() {
  setInterval(() => {
    const now = new Date();
    const hhmm = now.toTimeString().slice(0, 5);
    data.reminders.forEach((r) => {
      if (r.time === hhmm) {
        if (Notification.permission === "granted") {
          new Notification(`Reminder: ${r.text}`);
        } else {
          alert(`Reminder: ${r.text}`);
        }
      }
    });
  }, 30000);
}

function init() {
  resetDailyHealthIfNeeded();
  $("nickname").value = data.profile.nickname;
  $("aiRole").value = data.profile.role;
  $("weekTarget").value = data.targets.week;
  $("monthTarget").value = data.targets.month;
  $("yearTarget").value = data.targets.year;
  $("notes").value = data.notes;

  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();

  renderPlans();
  renderTodos();
  renderHealth();
  renderFinance();
  renderReminders();
  addChatLine("AI: Welcome! I am your personal support assistant.", "ai");
  setupCalculator();
  runReminderLoop();
}

init();
