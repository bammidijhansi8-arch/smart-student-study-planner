/* ==========================================================
   js/charts.js
   Draws lightweight, responsive Donut & Bar charts using
   HTML5 <canvas> without external libraries.
   ========================================================== */

const SUBJECT_COLORS = {
  Mathematics: "#4f46e5",
  Physics: "#0ea5e9",
  "Computer Science": "#8b5cf6",
  Chemistry: "#10b981",
  English: "#f59e0b",
  History: "#ec4899"
};

function getSubjectColor(subject) {
  return SUBJECT_COLORS[subject] || "#64748b";
}

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    textMain: styles.getPropertyValue("--text-main").trim() || "#182235",
    textMuted: styles.getPropertyValue("--text-muted").trim() || "#5d6b82",
    border: styles.getPropertyValue("--border-color").trim() || "#e1e7f0",
    mutedBg: styles.getPropertyValue("--bg-muted").trim() || "#eef2f8",
    surface: styles.getPropertyValue("--bg-surface").trim() || "#ffffff",
    success: styles.getPropertyValue("--success").trim() || "#10b981",
    primary: styles.getPropertyValue("--primary").trim() || "#4f46e5"
  };
}

/**
 * Draws a Donut chart for Completed vs. Pending tasks.
 */
function drawCompletionDonutChart(canvasId, legendId, tasks) {
  const canvas = document.getElementById(canvasId);
  const legendEl = document.getElementById(legendId);
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const colors = getThemeColors();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Clear canvas
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - 20;
  const lineWidth = 24;

  // Background track ring
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = colors.mutedBg;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  if (total > 0 && completed > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (completed / total) * Math.PI * 2;

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.strokeStyle = colors.success;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Center percentage text
  ctx.fillStyle = colors.textMain;
  ctx.font = "bold 28px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${percent}%`, centerX, centerY - 8);

  ctx.fillStyle = colors.textMuted;
  ctx.font = "13px Inter, Segoe UI, sans-serif";
  ctx.fillText("Completed", centerX, centerY + 18);

  if (legendEl) {
    legendEl.innerHTML = `
      <div class="legend-item">
        <span class="legend-dot" style="background: ${colors.success}"></span>
        <span>Completed: <strong>${completed}</strong></span>
      </div>
      <div class="legend-item">
        <span class="legend-dot" style="background: ${colors.mutedBg}; border: 1px solid ${colors.border}"></span>
        <span>Pending: <strong>${pending}</strong></span>
      </div>
      <div class="legend-item">
        <span class="legend-dot" style="background: ${colors.primary}"></span>
        <span>Total Tasks: <strong>${total}</strong></span>
      </div>
    `;
  }
}

/**
 * Draws a grouped/stacked Bar chart showing Total vs. Completed tasks per subject.
 */
function drawSubjectBarChart(canvasId, tasks) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const colors = getThemeColors();
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const subjects = Object.keys(SUBJECT_COLORS);
  const stats = subjects.map((subject) => {
    const subjectTasks = tasks.filter((t) => t.subject === subject);
    return {
      subject,
      shortName: subject === "Computer Science" ? "CS" : subject.slice(0, 4),
      total: subjectTasks.length,
      completed: subjectTasks.filter((t) => t.completed).length,
      color: getSubjectColor(subject)
    };
  });

  const maxCount = Math.max(1, ...stats.map((s) => s.total));
  const padding = { top: 24, right: 20, bottom: 42, left: 36 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  // Draw horizontal guide lines
  ctx.strokeStyle = colors.border;
  ctx.lineWidth = 1;
  ctx.fillStyle = colors.textMuted;
  ctx.font = "11px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  const steps = Math.min(maxCount, 4);
  for (let i = 0; i <= steps; i++) {
    const val = Math.round((maxCount / steps) * i);
    const y = padding.top + chartH - (val / maxCount) * chartH;

    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();

    ctx.fillText(String(val), padding.left - 8, y);
  }

  // Draw bars per subject
  const slotW = chartW / stats.length;
  const barW = Math.min(34, slotW * 0.52);

  stats.forEach((item, index) => {
    const x = padding.left + index * slotW + (slotW - barW) / 2;
    const totalH = (item.total / maxCount) * chartH;
    const completedH = (item.completed / maxCount) * chartH;

    // Background bar (total tasks)
    if (item.total > 0) {
      ctx.fillStyle = colors.mutedBg;
      ctx.fillRect(x, padding.top + chartH - totalH, barW, totalH);
    }

    // Foreground bar (completed tasks)
    if (item.completed > 0) {
      ctx.fillStyle = item.color;
      ctx.fillRect(x, padding.top + chartH - completedH, barW, completedH);
    }

    // Value label above bar
    ctx.fillStyle = colors.textMain;
    ctx.font = "600 11px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      `${item.completed}/${item.total}`,
      x + barW / 2,
      padding.top + chartH - totalH - 10
    );

    // Subject label below bar
    ctx.fillStyle = colors.textMuted;
    ctx.font = "12px Inter, Segoe UI, sans-serif";
    ctx.fillText(item.shortName, x + barW / 2, height - 18);
  });
}
