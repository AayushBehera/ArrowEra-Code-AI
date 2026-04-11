import { request } from "./api.js";
import { ROUTES, routeMap, createInitialState } from "./config.js";
import { normalizeRoute } from "./utils.js";
import { renderShell } from "./views.js";

const state = createInitialState();
let healthTimer = null;

document.addEventListener("DOMContentLoaded", init);

function init() {
  state.route = normalizeRoute(window.location.pathname, routeMap);
  bindEvents();

  if (window.location.pathname === "/") {
    navigate("/chat", true);
  } else {
    render();
  }

  bootstrap();
  healthTimer = window.setInterval(refreshHealth, 15000);
}

async function bootstrap() {
  await Promise.all([refreshHealth(), refreshSessions()]);
  if (!state.activeSessionId && state.sessions.length) {
    await openSession(state.sessions[0].session_id, false);
  }
  await hydrateRoute(state.route);
  render();
}

function bindEvents() {
  window.addEventListener("popstate", async () => {
    state.route = normalizeRoute(window.location.pathname, routeMap);
    await hydrateRoute(state.route);
    render();
  });

  document.addEventListener("click", handleClick);
  document.addEventListener("submit", handleSubmit);
  document.addEventListener("input", handleInput);
  document.addEventListener("change", handleChange);
}

function handleClick(event) {
  const navTrigger = event.target.closest("[data-route]");
  if (navTrigger) {
    event.preventDefault();
    navigate(navTrigger.dataset.route);
    return;
  }

  const actionTrigger = event.target.closest("[data-action]");
  if (!actionTrigger) {
    return;
  }

  const { action, sessionId } = actionTrigger.dataset;
  if (action === "new-chat") {
    event.preventDefault();
    startNewChat();
    return;
  }
  if (action === "open-session" && sessionId) {
    event.preventDefault();
    openSession(sessionId, true);
  }
}

function render() {
  const app = document.getElementById("app");
  if (!app) {
    return;
  }
  const route = routeMap.get(state.route) || routeMap.get("/chat");
  app.innerHTML = renderShell({ routes: ROUTES, route, state });
  scrollChatToBottom();
}

async function handleSubmit(event) {
  const form = event.target.closest("form[data-form]");
  if (!form) {
    return;
  }

  event.preventDefault();
  const formName = form.dataset.form;

  if (formName === "chat") return sendChatMessage();
  if (formName === "batch") return runBatchAnalysis();
  if (formName === "patterns") return runPatternReport();
  if (formName === "drift") return runDriftAnalysis();
  if (formName === "fingerprint") return runFingerprint();
  if (formName === "training-prepare") return prepareTrainingData();
  if (formName === "training-dataset") return loadTrainingDataset();
  if (formName === "training-simulate") return simulateTraining();
  if (formName === "training-curate") return curateTraining();
  if (formName === "training-export") return exportTraining();
  if (formName === "automation") return runAutomationPlan();
}
function handleInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (target.id === "chat-draft") {
    state.chat.draft = target.value;
    return;
  }
  if (target.id === "batch-input") {
    state.batch.input = target.value;
    return;
  }
  if (target.id === "patterns-limit") {
    state.patterns.limit = Number(target.value || 100);
    syncRangeOutput("patterns-limit-value", state.patterns.limit);
    return;
  }
  if (target.id === "drift-baseline") {
    state.drift.baseline = target.value;
    return;
  }
  if (target.id === "drift-current") {
    state.drift.current = target.value;
    return;
  }
  if (target.id === "fingerprint-input") {
    state.fingerprint.input = target.value;
    return;
  }
  if (target.id === "training-quality") {
    state.training.minQuality = Number(target.value || 0.7);
    syncRangeOutput("training-quality-value", state.training.minQuality.toFixed(1));
    return;
  }
  if (target.id === "automation-goal") {
    state.automation.goal = target.value;
    return;
  }
  if (target.id === "automation-context") {
    state.automation.context = target.value;
  }
}

async function handleChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (target.id === "batch-file" && target.files?.[0]) {
    state.batch.input = await target.files[0].text();
    render();
    return;
  }

  if (target.id === "training-curated-only") {
    state.training.curatedOnly = target.checked;
  }
}

async function navigate(path, replace = false) {
  const normalized = normalizeRoute(path, routeMap);
  state.route = normalized;

  const method = replace ? "replaceState" : "pushState";
  window.history[method]({}, "", normalized);

  await hydrateRoute(normalized);
  render();
}

async function hydrateRoute(route) {
  if (route === "/chat") {
    if (!state.activeSessionId && state.sessions.length) {
      await openSession(state.sessions[0].session_id, false);
    }
    return;
  }

  if (route === "/training" && !state.training.stats) {
    await refreshTrainingStats();
  }
}

async function refreshHealth() {
  try {
    state.health = await request("/health");
  } catch (error) {
    state.health = {
      status: "offline",
      model: error.message,
      mode: "Unavailable",
    };
  }
  render();
}

async function refreshSessions() {
  try {
    const sessions = await request("/api/sessions?limit=12");
    state.sessions = Array.isArray(sessions) ? sessions : [];
  } catch (error) {
    console.error("Failed to load sessions", error);
    state.sessions = [];
  }
}

function startNewChat() {
  state.activeSessionId = `chat-${Date.now()}`;
  state.messages = [];
  state.chat.draft = "";
  state.chat.error = "";
  navigate("/chat");
}

async function openSession(sessionId, routeToChat) {
  state.activeSessionId = sessionId;
  state.chat.error = "";

  try {
    state.messages = await request(`/api/messages/${encodeURIComponent(sessionId)}?limit=200`);
  } catch (error) {
    state.chat.error = error.message;
    state.messages = [];
  }

  if (routeToChat) {
    await navigate("/chat");
    return;
  }
  render();
}

function syncRangeOutput(id, value) {
  const output = document.getElementById(id);
  if (output) {
    output.textContent = value;
  }
}

function scrollChatToBottom() {
  const stream = document.getElementById("chat-stream");
  if (stream) {
    stream.scrollTop = stream.scrollHeight;
  }
}

async function sendChatMessage() {
  const content = state.chat.draft.trim();
  if (!content || state.chat.sending) {
    return;
  }

  const sessionId = state.activeSessionId || `chat-${Date.now()}`;
  state.activeSessionId = sessionId;
  state.chat.sending = true;
  state.chat.error = "";
  state.messages = [...state.messages, { role: "user", content }];
  state.chat.draft = "";
  render();

  try {
    const response = await request("/api/chat", {
      method: "POST",
      body: JSON.stringify({
        session_id: sessionId,
        role: "user",
        content,
      }),
    });

    state.messages = [
      ...state.messages,
      { role: "assistant", content: response.response || "No response returned." },
    ];
    await refreshSessions();
  } catch (error) {
    state.chat.error = error.message;
    state.messages = [
      ...state.messages,
      { role: "error", content: `Request failed: ${error.message}` },
    ];
  } finally {
    state.chat.sending = false;
    render();
  }
}

async function runBatchAnalysis() {
  const texts = state.batch.input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!texts.length) {
    state.batch.error = "Provide one or more lines of text before running batch analysis.";
    render();
    return;
  }

  state.batch.loading = true;
  state.batch.error = "";
  render();

  try {
    state.batch.result = await request("/api/batch-analyze", {
      method: "POST",
      body: JSON.stringify({ texts }),
    });
  } catch (error) {
    state.batch.error = error.message;
  } finally {
    state.batch.loading = false;
    render();
  }
}

async function runPatternReport() {
  state.patterns.loading = true;
  state.patterns.error = "";
  render();

  try {
    state.patterns.result = await request("/api/pattern-report", {
      method: "POST",
      body: JSON.stringify({ limit: state.patterns.limit }),
    });
  } catch (error) {
    state.patterns.error = error.message;
  } finally {
    state.patterns.loading = false;
    render();
  }
}

async function runDriftAnalysis() {
  if (!state.drift.baseline.trim() || !state.drift.current.trim()) {
    state.drift.error = "Enter both baseline and current text to compare cognitive drift.";
    render();
    return;
  }

  state.drift.loading = true;
  state.drift.error = "";
  render();

  try {
    state.drift.result = await request("/api/drift-analysis", {
      method: "POST",
      body: JSON.stringify({
        baseline: state.drift.baseline,
        current: state.drift.current,
      }),
    });
  } catch (error) {
    state.drift.error = error.message;
  } finally {
    state.drift.loading = false;
    render();
  }
}

async function runFingerprint() {
  if (!state.fingerprint.input.trim()) {
    state.fingerprint.error = "Provide text before generating a cognitive fingerprint.";
    render();
    return;
  }

  state.fingerprint.loading = true;
  state.fingerprint.error = "";
  render();

  try {
    state.fingerprint.result = await request("/api/generate-fingerprint", {
      method: "POST",
      body: JSON.stringify({ text: state.fingerprint.input }),
    });
  } catch (error) {
    state.fingerprint.error = error.message;
  } finally {
    state.fingerprint.loading = false;
    render();
  }
}

async function refreshTrainingStats() {
  try {
    state.training.stats = await request("/api/training/stats");
  } catch (error) {
    state.training.error = error.message;
  }
}

async function loadTrainingDataset() {
  state.training.loading = true;
  state.training.error = "";
  render();

  try {
    const curatedOnly = state.training.curatedOnly ? "true" : "false";
    state.training.dataset = await request(
      `/api/training/dataset?curated_only=${curatedOnly}&limit=20`
    );
    await refreshTrainingStats();
  } catch (error) {
    state.training.error = error.message;
  } finally {
    state.training.loading = false;
    render();
  }
}

async function prepareTrainingData() {
  state.training.loading = true;
  state.training.error = "";
  render();

  try {
    state.training.prepared = await request("/api/training/prepare", {
      method: "POST",
      body: JSON.stringify({
        min_quality: state.training.minQuality,
        curated_only: state.training.curatedOnly,
      }),
    });
    await refreshTrainingStats();
  } catch (error) {
    state.training.error = error.message;
  } finally {
    state.training.loading = false;
    render();
  }
}

async function simulateTraining() {
  state.training.loading = true;
  state.training.error = "";
  render();

  try {
    state.training.simulation = await request("/api/training/simulate", {
      method: "POST",
      body: JSON.stringify({
        min_quality: state.training.minQuality,
        curated_only: state.training.curatedOnly,
      }),
    });
    await refreshTrainingStats();
  } catch (error) {
    state.training.error = error.message;
  } finally {
    state.training.loading = false;
    render();
  }
}

async function curateTraining() {
  state.training.loading = true;
  state.training.error = "";
  render();

  try {
    await request(`/api/training/curate?min_quality=${state.training.minQuality}`, {
      method: "POST",
    });
    await refreshTrainingStats();
    await loadTrainingDataset();
    await prepareTrainingData();
  } catch (error) {
    state.training.error = error.message;
    state.training.loading = false;
    render();
  }
}

async function exportTraining() {
  state.training.loading = true;
  state.training.error = "";
  render();

  try {
    const response = await request("/api/training/export", {
      method: "POST",
      body: JSON.stringify({
        format: "json",
        min_quality: state.training.minQuality,
      }),
    });
    state.training.exportPath = response.output_path || "";
  } catch (error) {
    state.training.error = error.message;
  } finally {
    state.training.loading = false;
    render();
  }
}

async function runAutomationPlan() {
  if (!state.automation.goal.trim()) {
    state.automation.error = "Provide a goal or task before generating an automation workflow.";
    render();
    return;
  }

  state.automation.loading = true;
  state.automation.error = "";
  render();

  try {
    state.automation.result = await request("/api/automation/plan", {
      method: "POST",
      body: JSON.stringify({
        goal: state.automation.goal,
        context: state.automation.context,
      }),
    });
  } catch (error) {
    state.automation.error = error.message;
  } finally {
    state.automation.loading = false;
    render();
  }
}
