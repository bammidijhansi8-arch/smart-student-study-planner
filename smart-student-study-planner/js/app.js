/* ==========================================================
   js/app.js
   Main application controller for Smart Student Study Planner.
   ========================================================== */

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const STUDY_TIPS = [
  "Break big chapters into 25-minute focused study sprints.",
  "Review your class notes within 24 hours to boost recall.",
  "Tackle your highest-priority subject when your energy is highest.",
  "Teach a concept out loud to test whether you truly understand it.",
  "End each day by planning tomorrow's top 3 study tasks."
];

const SECTION_TITLES = {
  overview: "Dashboard Overview",
  tasks: "Daily Study Tasks",
  timetable: "Subject-Wise Timetable",
  analytics: "Progress & Analytics"
};

// Application state
const state = {
  tasks: [],
  timetable: [],
  activeSection: "overview",
  selectedDayFilter: "all",
  theme: "light"
};

/**
 * Escapes HTML special characters so user input renders safely.
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Formats minutes into "Xh Ym" for summary cards.
 */
function formatMinutes(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${mins}m`;
}

/**
 * Returns today's weekday name (e.g., "Thursday").
 */
function getTodayWeekdayName() {
  return new Date().toLocaleDateString("en-US", { weekday: "long" });
}

/**
 * Initializes the application on page load.
 */
function initApp() {
  state.tasks = StudyStorage.loadTasks();
  state.timetable = StudyStorage.loadTimetable();
  state.theme = StudyStorage.loadTheme();

  applyTheme(state.theme);
  setHeaderDateAndTip();
  populateSubjectFilter();
  setDefaultFormDates();
  bindEvents();
  renderAll();
}

function setHeaderDateAndTip() {
  const dateEl = document.getElementById("current-date");
  const todayDayLabel = document.getElementById("today-day-label");
  const tipEl = document.getElementById("daily-tip");

  const now = new Date();
  dateEl.textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  todayDayLabel.textContent = `${getTodayWeekdayName()}'s scheduled blocks`;

  const tipIndex = now.getDate() % STUDY_TIPS.length;
  tipEl.textContent = STUDY_TIPS[tipIndex];
}

function populateSubjectFilter() {
  const filterSelect = document.getElementById("task-filter-subject");
  Object.keys(SUBJECT_COLORS).forEach((subject) => {
    const option = document.createElement("option");
    option.value = subject;
    option.textContent = subject;
    filterSelect.appendChild(option);
  });
}

function setDefaultFormDates() {
  document.getElementById("task-date").value = getLocalDateString(0);
  document.getElementById("slot-day").value = getTodayWeekdayName();
}

/**
 * Applies light or dark theme and updates toggle labels.
 */
function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  StudyStorage.saveTheme(theme);

  const isDark = theme === "dark";
  document.getElementById("theme-icon").innerHTML = isDark ? "&#9728;" : "&#9790;";
  document.getElementById("theme-label").textContent = isDark ? "Light Mode" : "Dark Mode";
  document.getElementById("mobile-theme-toggle").innerHTML = isDark ? "&#9728;" : "&#9790;";

  renderCharts();
}

function toggleTheme() {
  applyTheme(state.theme === "light" ? "dark" : "light");
}

/**
 * Switches between dashboard sections.
 */
function switchSection(sectionName) {
  state.activeSection = sectionName;

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionName);
  });

  document.querySelectorAll(".dashboard-section").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `section-${sectionName}`);
  });

  document.getElementById("page-title").textContent =
    SECTION_TITLES[sectionName] || "Dashboard";

  closeMobileSidebar();
  renderCharts();
}

function openMobileSidebar() {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebar-backdrop").classList.add("open");
}

function closeMobileSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-backdrop").classList.remove("open");
}

/**
 * Renders every section of the dashboard.
 */
function renderAll() {
  renderSummaryStats();
  renderOverview();
  renderTaskList();
  renderTimetable();
  renderSubjectBreakdown();
  renderCharts();
}

function renderSummaryStats() {
  const today = getLocalDateString(0);
  const todayWeekday = getTodayWeekdayName();

  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const todayTasks = state.tasks.filter((t) => t.date === today).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalMinutes = state.tasks.reduce((sum, t) => sum + Number(t.minutes || 0), 0);
  const completedMinutes = state.tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + Number(t.minutes || 0), 0);

  const todaySlots = state.timetable.filter((s) => s.day === todayWeekday).length;

  document.getElementById("stat-total-tasks").textContent = totalTasks;
  document.getElementById("stat-today-count").textContent = `${todayTasks} scheduled for today`;
  document.getElementById("stat-completed-tasks").textContent = completedTasks;
  document.getElementById("stat-completion-rate").textContent = `${completionRate}% completion rate`;
  document.getElementById("stat-study-hours").textContent = formatMinutes(totalMinutes);
  document.getElementById("stat-completed-hours").textContent = `${formatMinutes(completedMinutes)} completed`;
  document.getElementById("stat-timetable-slots").textContent = state.timetable.length;
  document.getElementById("stat-today-classes").textContent = `${todaySlots} sessions today`;
}

function renderOverview() {
  const today = getLocalDateString(0);
  const todayWeekday = getTodayWeekdayName();

  // Show today's tasks first, otherwise upcoming pending tasks (max 5)
  let focusTasks = state.tasks.filter((t) => t.date === today);
  if (focusTasks.length === 0) {
    focusTasks = state.tasks.filter((t) => !t.completed).slice(0, 5);
  } else {
    focusTasks = focusTasks.slice(0, 5);
  }

  const overviewList = document.getElementById("overview-task-list");
  if (focusTasks.length === 0) {
    overviewList.innerHTML = `<li class="empty-state">No study tasks yet. Click "+ New Study Task" to add one!</li>`;
  } else {
    overviewList.innerHTML = focusTasks.map(createTaskItemHtml).join("");
  }

  // Today's timetable blocks
  const todaySchedule = state.timetable
    .filter((s) => s.day === todayWeekday)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const scheduleEl = document.getElementById("overview-schedule-list");
  if (todaySchedule.length === 0) {
    scheduleEl.innerHTML = `<div class="empty-state">No classes scheduled for ${todayWeekday}.</div>`;
  } else {
    scheduleEl.innerHTML = todaySchedule
      .map(
        (slot) => `
        <div class="schedule-item" style="border-left-color: ${getSubjectColor(slot.subject)}">
          <div>
            <div class="schedule-time">${escapeHtml(slot.startTime)} - ${escapeHtml(slot.endTime)}</div>
            <p class="schedule-subject">${escapeHtml(slot.subject)}</p>
            <p class="schedule-topic">${escapeHtml(slot.topic)}</p>
          </div>
          <span class="tag" style="background: ${getSubjectColor(slot.subject)}20; color: ${getSubjectColor(slot.subject)}">
            ${escapeHtml(slot.day)}
          </span>
        </div>
      `
      )
      .join("");
  }
}

function createTaskItemHtml(task) {
  const subjectColor = getSubjectColor(task.subject);
  const isToday = task.date === getLocalDateString(0);
  const dateLabel = isToday ? "Today" : task.date;

  return `
    <li class="task-item ${task.completed ? "completed" : ""}" data-task-id="${escapeHtml(task.id)}">
      <div class="task-left">
        <input
          type="checkbox"
          class="task-checkbox"
          data-action="toggle"
          aria-label="Mark ${escapeHtml(task.title)} as completed"
          ${task.completed ? "checked" : ""}
        />
        <div class="task-info">
          <p class="task-title">${escapeHtml(task.title)}</p>
          <div class="task-meta">
            <span class="tag" style="background: ${subjectColor}20; color: ${subjectColor}">
              ${escapeHtml(task.subject)}
            </span>
            <span class="tag priority-${escapeHtml(task.priority)}">
              ${escapeHtml(task.priority.toUpperCase())}
            </span>
            <span>&#128197; ${escapeHtml(dateLabel)}</span>
            <span>&#9201; ${Number(task.minutes)}m</span>
          </div>
        </div>
      </div>
      <div class="task-actions">
        <button class="action-btn" data-action="edit" type="button">Edit</button>
        <button class="action-btn delete" data-action="delete" type="button">Delete</button>
      </div>
    </li>
  `;
}

function renderTaskList() {
  const searchQuery = document.getElementById("task-search").value.trim().toLowerCase();
  const statusFilter = document.getElementById("task-filter-status").value;
  const subjectFilter = document.getElementById("task-filter-subject").value;
  const today = getLocalDateString(0);

  const filtered = state.tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery) ||
      task.subject.toLowerCase().includes(searchQuery);

    const matchesSubject = subjectFilter === "all" || task.subject === subjectFilter;

    let matchesStatus = true;
    if (statusFilter === "pending") matchesStatus = !task.completed;
    if (statusFilter === "completed") matchesStatus = task.completed;
    if (statusFilter === "today") matchesStatus = task.date === today;

    return matchesSearch && matchesSubject && matchesStatus;
  });

  // Sort pending tasks first, then by date ascending
  filtered.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return a.date.localeCompare(b.date);
  });

  const listEl = document.getElementById("full-task-list");
  if (filtered.length === 0) {
    listEl.innerHTML = `<li class="empty-state">No matching study tasks found.</li>`;
    return;
  }

  listEl.innerHTML = filtered.map(createTaskItemHtml).join("");
}

function renderTimetable() {
  const gridEl = document.getElementById("timetable-grid");
  const visibleDays =
    state.selectedDayFilter === "all" ? DAYS_OF_WEEK : [state.selectedDayFilter];

  gridEl.innerHTML = visibleDays
    .map((day) => {
      const slots = state.timetable
        .filter((s) => s.day === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      const slotsHtml =
        slots.length === 0
          ? `<div class="empty-state">No sessions</div>`
          : slots
              .map(
                (slot) => `
              <div class="timetable-slot" style="border-left-color: ${getSubjectColor(slot.subject)}">
                <div>
                  <div class="schedule-time">${escapeHtml(slot.startTime)} - ${escapeHtml(slot.endTime)}</div>
                  <p class="schedule-subject">${escapeHtml(slot.subject)}</p>
                  <p class="schedule-topic">${escapeHtml(slot.topic)}</p>
                </div>
                <button
                  class="action-btn delete"
                  data-delete-slot="${escapeHtml(slot.id)}"
                  type="button"
                  aria-label="Remove timetable slot"
                >
                  &times;
                </button>
              </div>
            `
              )
              .join("");

      return `
        <div class="day-column">
          <div class="day-column-header">
            <h4 class="day-column-title">${day}</h4>
            <span class="day-slot-count">${slots.length} slot${slots.length === 1 ? "" : "s"}</span>
          </div>
          ${slotsHtml}
        </div>
      `;
    })
    .join("");
}

function renderSubjectBreakdown() {
  const container = document.getElementById("subject-progress-list");
  const subjects = Object.keys(SUBJECT_COLORS);

  container.innerHTML = subjects
    .map((subject) => {
      const subjectTasks = state.tasks.filter((t) => t.subject === subject);
      const total = subjectTasks.length;
      const completed = subjectTasks.filter((t) => t.completed).length;
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
      const minutes = subjectTasks.reduce((sum, t) => sum + Number(t.minutes || 0), 0);
      const color = getSubjectColor(subject);

      return `
        <div class="subject-progress-card">
          <div class="subject-progress-top">
            <span>${escapeHtml(subject)}</span>
            <span style="color: ${color}">${percent}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${percent}%; background: ${color}"></div>
          </div>
          <div class="subject-progress-meta">
            ${completed} of ${total} tasks completed &bull; ${formatMinutes(minutes)} planned
          </div>
        </div>
      `;
    })
    .join("");
}

function renderCharts() {
  drawCompletionDonutChart("overview-donut-chart", "overview-donut-legend", state.tasks);
  drawSubjectBarChart("overview-bar-chart", state.tasks);

  drawCompletionDonutChart("analytics-donut-chart", "analytics-donut-legend", state.tasks);
  drawSubjectBarChart("analytics-bar-chart", state.tasks);
}

/* ==========================================================
   Task & Timetable CRUD Actions
   ========================================================== */

function addTask(event) {
  event.preventDefault();

  const titleInput = document.getElementById("task-title");
  const subjectInput = document.getElementById("task-subject");
  const dateInput = document.getElementById("task-date");
  const minutesInput = document.getElementById("task-minutes");
  const priorityInput = document.getElementById("task-priority");

  const title = titleInput.value.trim();
  if (!title) return;

  const newTask = {
    id: `task-${Date.now()}`,
    title,
    subject: subjectInput.value,
    date: dateInput.value || getLocalDateString(0),
    minutes: Number(minutesInput.value) || 30,
    priority: priorityInput.value,
    completed: false
  };

  state.tasks.unshift(newTask);
  StudyStorage.saveTasks(state.tasks);

  titleInput.value = "";
  renderAll();
}

function handleTaskListClick(event) {
  const taskItem = event.target.closest("[data-task-id]");
  if (!taskItem) return;

  const taskId = taskItem.dataset.taskId;
  const action = event.target.dataset.action;

  if (action === "toggle") {
    state.tasks = state.tasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    StudyStorage.saveTasks(state.tasks);
    renderAll();
  } else if (action === "delete") {
    state.tasks = state.tasks.filter((t) => t.id !== taskId);
    StudyStorage.saveTasks(state.tasks);
    renderAll();
  } else if (action === "edit") {
    openEditModal(taskId);
  }
}

function openEditModal(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  document.getElementById("edit-task-id").value = task.id;
  document.getElementById("edit-task-title").value = task.title;
  document.getElementById("edit-task-subject").value = task.subject;
  document.getElementById("edit-task-priority").value = task.priority;
  document.getElementById("edit-task-date").value = task.date;
  document.getElementById("edit-task-minutes").value = task.minutes;

  document.getElementById("edit-modal").classList.add("open");
}

function closeEditModal() {
  document.getElementById("edit-modal").classList.remove("open");
}

function saveEditedTask(event) {
  event.preventDefault();

  const taskId = document.getElementById("edit-task-id").value;
  const updatedTitle = document.getElementById("edit-task-title").value.trim();
  if (!updatedTitle) return;

  state.tasks = state.tasks.map((t) =>
    t.id === taskId
      ? {
          ...t,
          title: updatedTitle,
          subject: document.getElementById("edit-task-subject").value,
          priority: document.getElementById("edit-task-priority").value,
          date: document.getElementById("edit-task-date").value,
          minutes: Number(document.getElementById("edit-task-minutes").value) || 30
        }
      : t
  );

  StudyStorage.saveTasks(state.tasks);
  closeEditModal();
  renderAll();
}

function clearCompletedTasks() {
  state.tasks = state.tasks.filter((t) => !t.completed);
  StudyStorage.saveTasks(state.tasks);
  renderAll();
}

function addTimetableSlot(event) {
  event.preventDefault();

  const day = document.getElementById("slot-day").value;
  const subject = document.getElementById("slot-subject").value;
  const startTime = document.getElementById("slot-start").value;
  const endTime = document.getElementById("slot-end").value;
  const topicInput = document.getElementById("slot-topic");
  const topic = topicInput.value.trim();

  if (!topic) return;

  if (endTime <= startTime) {
    alert("End time should be later than start time.");
    return;
  }

  const newSlot = {
    id: `slot-${Date.now()}`,
    day,
    subject,
    startTime,
    endTime,
    topic
  };

  state.timetable.push(newSlot);
  StudyStorage.saveTimetable(state.timetable);

  topicInput.value = "";
  renderAll();
}

function handleTimetableClick(event) {
  const slotId = event.target.dataset.deleteSlot;
  if (!slotId) return;

  state.timetable = state.timetable.filter((s) => s.id !== slotId);
  StudyStorage.saveTimetable(state.timetable);
  renderAll();
}

/* ==========================================================
   Event Listeners
   ========================================================== */

function bindEvents() {
  // Navigation
  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.addEventListener("click", () => switchSection(btn.dataset.section));
  });

  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => switchSection(btn.dataset.jump));
  });

  // Top bar quick actions
  document.getElementById("quick-add-task-btn").addEventListener("click", () => {
    switchSection("tasks");
    document.getElementById("task-title").focus();
  });

  document.getElementById("quick-add-slot-btn").addEventListener("click", () => {
    switchSection("timetable");
    document.getElementById("slot-topic").focus();
  });

  // Mobile sidebar
  document.getElementById("menu-toggle").addEventListener("click", openMobileSidebar);
  document.getElementById("sidebar-close").addEventListener("click", closeMobileSidebar);
  document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);

  // Theme toggles
  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
  document.getElementById("mobile-theme-toggle").addEventListener("click", toggleTheme);

  // Reset sample data
  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    const confirmed = confirm("Restore sample tasks and timetable? Your current edits will be replaced.");
    if (!confirmed) return;

    const demo = StudyStorage.resetDemoData();
    state.tasks = demo.tasks;
    state.timetable = demo.timetable;
    renderAll();
  });

  // Task form & filters
  document.getElementById("task-form").addEventListener("submit", addTask);
  document.getElementById("task-search").addEventListener("input", renderTaskList);
  document.getElementById("task-filter-status").addEventListener("change", renderTaskList);
  document.getElementById("task-filter-subject").addEventListener("change", renderTaskList);
  document.getElementById("clear-completed-btn").addEventListener("click", clearCompletedTasks);

  // Task list interactions (delegated for both Overview & Tasks view)
  document.getElementById("overview-task-list").addEventListener("click", handleTaskListClick);
  document.getElementById("full-task-list").addEventListener("click", handleTaskListClick);

  // Edit task modal
  document.getElementById("edit-task-form").addEventListener("submit", saveEditedTask);
  document.getElementById("close-edit-modal").addEventListener("click", closeEditModal);
  document.getElementById("cancel-edit-btn").addEventListener("click", closeEditModal);
  document.getElementById("edit-modal").addEventListener("click", (event) => {
    if (event.target.id === "edit-modal") closeEditModal();
  });

  // Timetable form, filters & delete
  document.getElementById("timetable-form").addEventListener("submit", addTimetableSlot);
  document.getElementById("timetable-grid").addEventListener("click", handleTimetableClick);
  document.getElementById("day-filter-pills").addEventListener("click", (event) => {
    const pill = event.target.closest("[data-day]");
    if (!pill) return;

    state.selectedDayFilter = pill.dataset.day;
    document.querySelectorAll("#day-filter-pills .pill").forEach((el) => {
      el.classList.toggle("active", el === pill);
    });
    renderTimetable();
  });
}

document.addEventListener("DOMContentLoaded", initApp);
