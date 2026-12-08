/* ==========================================================
   js/storage.js
   Handles saving and loading data from browser localStorage.
   ========================================================== */

const StorageKeys = {
  TASKS: "studyflow_tasks_v1",
  TIMETABLE: "studyflow_timetable_v1",
  THEME: "studyflow_theme_v1"
};

/**
 * Returns a local YYYY-MM-DD date string with an optional day offset.
 * Using local date parts avoids UTC timezone shifts.
 */
function getLocalDateString(dayOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Creates starter sample tasks so first-time users see a working dashboard.
 */
function createSampleTasks() {
  return [
    {
      id: "task-1",
      title: "Solve Calculus Integration Worksheet",
      subject: "Mathematics",
      date: getLocalDateString(0),
      minutes: 45,
      priority: "high",
      completed: false
    },
    {
      id: "task-2",
      title: "Revise Newton's Laws & Practice Problems",
      subject: "Physics",
      date: getLocalDateString(0),
      minutes: 60,
      priority: "medium",
      completed: true
    },
    {
      id: "task-3",
      title: "Build Binary Search Tree in JavaScript",
      subject: "Computer Science",
      date: getLocalDateString(0),
      minutes: 50,
      priority: "high",
      completed: false
    },
    {
      id: "task-4",
      title: "Summarize Organic Chemistry Functional Groups",
      subject: "Chemistry",
      date: getLocalDateString(1),
      minutes: 40,
      priority: "medium",
      completed: false
    },
    {
      id: "task-5",
      title: "Write Essay Outline on Modern Literature",
      subject: "English",
      date: getLocalDateString(1),
      minutes: 35,
      priority: "low",
      completed: true
    },
    {
      id: "task-6",
      title: "Create Timeline Flashcards for World History",
      subject: "History",
      date: getLocalDateString(2),
      minutes: 30,
      priority: "low",
      completed: false
    }
  ];
}

/**
 * Creates starter subject-wise weekly timetable slots.
 */
function createSampleTimetable() {
  return [
    {
      id: "slot-1",
      day: "Monday",
      subject: "Mathematics",
      startTime: "09:00",
      endTime: "10:15",
      topic: "Linear Algebra Lecture"
    },
    {
      id: "slot-2",
      day: "Monday",
      subject: "Computer Science",
      startTime: "11:00",
      endTime: "12:30",
      topic: "Data Structures Lab"
    },
    {
      id: "slot-3",
      day: "Tuesday",
      subject: "Physics",
      startTime: "09:30",
      endTime: "11:00",
      topic: "Mechanics & Motion"
    },
    {
      id: "slot-4",
      day: "Tuesday",
      subject: "English",
      startTime: "14:00",
      endTime: "15:00",
      topic: "Academic Writing"
    },
    {
      id: "slot-5",
      day: "Wednesday",
      subject: "Chemistry",
      startTime: "10:00",
      endTime: "11:30",
      topic: "Organic Reactions Lab"
    },
    {
      id: "slot-6",
      day: "Thursday",
      subject: "Mathematics",
      startTime: "09:00",
      endTime: "10:30",
      topic: "Problem Solving Session"
    },
    {
      id: "slot-7",
      day: "Thursday",
      subject: "Computer Science",
      startTime: "15:00",
      endTime: "16:30",
      topic: "Web Development Practice"
    },
    {
      id: "slot-8",
      day: "Friday",
      subject: "History",
      startTime: "11:00",
      endTime: "12:00",
      topic: "Modern World Seminar"
    },
    {
      id: "slot-9",
      day: "Saturday",
      subject: "Physics",
      startTime: "10:30",
      endTime: "12:00",
      topic: "Weekly Mock Quiz"
    }
  ];
}

const StudyStorage = {
  loadTasks() {
    try {
      const raw = localStorage.getItem(StorageKeys.TASKS);
      if (!raw) {
        const sample = createSampleTasks();
        this.saveTasks(sample);
        return sample;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn("Could not load tasks from localStorage:", error);
      return createSampleTasks();
    }
  },

  saveTasks(tasks) {
    try {
      localStorage.setItem(StorageKeys.TASKS, JSON.stringify(tasks));
    } catch (error) {
      console.warn("Could not save tasks to localStorage:", error);
    }
  },

  loadTimetable() {
    try {
      const raw = localStorage.getItem(StorageKeys.TIMETABLE);
      if (!raw) {
        const sample = createSampleTimetable();
        this.saveTimetable(sample);
        return sample;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn("Could not load timetable from localStorage:", error);
      return createSampleTimetable();
    }
  },

  saveTimetable(slots) {
    try {
      localStorage.setItem(StorageKeys.TIMETABLE, JSON.stringify(slots));
    } catch (error) {
      console.warn("Could not save timetable to localStorage:", error);
    }
  },

  loadTheme() {
    return localStorage.getItem(StorageKeys.THEME) || "light";
  },

  saveTheme(theme) {
    localStorage.setItem(StorageKeys.THEME, theme);
  },

  resetDemoData() {
    const tasks = createSampleTasks();
    const timetable = createSampleTimetable();
    this.saveTasks(tasks);
    this.saveTimetable(timetable);
    return { tasks, timetable };
  }
};
