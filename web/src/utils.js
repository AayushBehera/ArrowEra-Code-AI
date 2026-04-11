export function normalizeRoute(pathname, routeMap) {
  return routeMap.has(pathname) ? pathname : "/chat";
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function truncate(value, length) {
  const input = value || "";
  return input.length > length ? `${input.slice(0, length - 1)}...` : input;
}

export function startCase(value) {
  return String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

export function formatDate(value) {
  if (!value) {
    return "Unknown";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return "0.00";
  }
  return number.toFixed(2);
}

export function formatPercent(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return "0%";
  }
  return `${Math.round(number * 100)}%`;
}

export function formatHealthStatus(status) {
  if (status === "ready") {
    return "Ready";
  }
  if (status === "no_model") {
    return "No model loaded";
  }
  if (status === "offline") {
    return "Offline";
  }
  if (status === "warning") {
    return "Warning";
  }
  return "Checking";
}

export function mapDriftDirection(direction) {
  if (direction === "positive") {
    return { label: "Increase", tone: "success" };
  }
  if (direction === "negative") {
    return { label: "Decrease", tone: "warning" };
  }
  return { label: "Stable", tone: "neutral" };
}

export function statusTone(status) {
  if (["ready", "completed", "success", "positive"].includes(status)) {
    return "success";
  }
  if (["warning", "blocked", "negative", "offline", "error"].includes(status)) {
    return "warning";
  }
  return "neutral";
}

export function renderRichText(text) {
  const source = text || "";
  const blocks = [];

  let transformed = source.replace(/```([\w-]+)?\n([\s\S]*?)```/g, (_, language, code) => {
    const index = blocks.length;
    blocks.push(`
      <div class="code-block">
        <div class="code-header">
          <span>${escapeHtml(language || "text")}</span>
        </div>
        <pre><code>${escapeHtml(code.trim())}</code></pre>
      </div>
    `);
    return `__CODE_BLOCK_${index}__`;
  });

  transformed = escapeHtml(transformed)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n- (.*?)(?=\n|$)/g, "<li>$1</li>")
    .replace(/\n/g, "<br>");

  transformed = transformed.replace(/(<li>.*?<\/li>)/g, "<ul>$1</ul>");

  blocks.forEach((block, index) => {
    transformed = transformed.replace(`__CODE_BLOCK_${index}__`, block);
  });

  return `<div class="rich-text">${transformed}</div>`;
}
