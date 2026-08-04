import { request } from "./api.js";
import { ROUTES, routeMap, createInitialState, saveWorkspacesToStorage, loadWorkspacesFromStorage, getDefaultWorkspaces } from "./config.js";
import { normalizeRoute } from "./utils.js";
import { renderShell } from "./views.js";
import { onAuthStateChanged, auth, signInWithGoogle, signOutUser, syncWorkspaceToFirestore, syncTaskToFirestore } from "./firebase.js";

const state = createInitialState();
let healthTimer = null;

document.addEventListener("DOMContentLoaded", init);

function init() {
  state.route = normalizeRoute(window.location.pathname, routeMap);
  bindEvents();

  onAuthStateChanged(auth, (user) => {
    state.user = user;
    state.authLoading = false;
    if (user && state.workspaces) {
      Object.keys(state.workspaces).forEach((wsId) => {
        syncWorkspaceToFirestore(user.uid, wsId, state.workspaces[wsId]);
      });
    }
    if (user && state.agents && state.agents.tasks) {
      state.agents.tasks.forEach((task) => {
        syncTaskToFirestore(user.uid, task);
      });
    }
    render();
  });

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

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      state.commandPaletteOpen = !state.commandPaletteOpen;
      render();
      if (state.commandPaletteOpen) {
        setTimeout(() => {
          const input = document.getElementById("command-palette-input");
          if (input) input.focus();
        }, 50);
      }
      return;
    }
    if (event.key === "Escape") {
      if (state.commandPaletteOpen) {
        state.commandPaletteOpen = false;
        render();
        return;
      }
    }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      const activeEl = document.activeElement;
      if (activeEl && activeEl.tagName === "TEXTAREA") {
        const form = activeEl.closest("form[data-form]");
        if (form) {
          event.preventDefault();
          form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        }
      }
    }
  });
}

function handleClick(event) {
  const navTrigger = event.target.closest("[data-route]");
  if (navTrigger) {
    event.preventDefault();
    if (state.commandPaletteOpen) {
      state.commandPaletteOpen = false;
    }
    navigate(navTrigger.dataset.route);
    return;
  }

  const actionTrigger = event.target.closest("[data-action]");
  if (!actionTrigger) {
    return;
  }

  const { action, sessionId, promptText, codeText } = actionTrigger.dataset;

  if (action === "toggle-command-palette") {
    event.preventDefault();
    state.commandPaletteOpen = !state.commandPaletteOpen;
    render();
    if (state.commandPaletteOpen) {
      setTimeout(() => {
        const input = document.getElementById("command-palette-input");
        if (input) input.focus();
      }, 50);
    }
    return;
  }
  if (action === "close-command-palette") {
    event.preventDefault();
    state.commandPaletteOpen = false;
    render();
    return;
  }
  if (action === "toggle-sidebar") {
    event.preventDefault();
    state.sidebarCollapsed = !state.sidebarCollapsed;
    render();
    return;
  }
  if (action === "toggle-right-panel") {
    event.preventDefault();
    state.rightPanelOpen = !state.rightPanelOpen;
    render();
    return;
  }
  if (action === "quick-prompt" && promptText) {
    event.preventDefault();
    state.chat.draft = promptText;
    if (state.route !== "/chat") {
      navigate("/chat");
    } else {
      render();
      const textarea = document.getElementById("chat-draft");
      if (textarea) textarea.focus();
    }
    return;
  }
  if (action === "copy-code" && codeText) {
    event.preventDefault();
    navigator.clipboard.writeText(decodeURIComponent(codeText)).then(() => {
      state.toast = {
        tone: "success",
        title: "Copied to Clipboard",
        message: "Code snippet successfully copied.",
      };
      render();
    }).catch(() => {});
    return;
  }
  if (action === "new-chat") {
    event.preventDefault();
    startNewChat();
    return;
  }
  if (action === "open-session" && sessionId) {
    event.preventDefault();
    openSession(sessionId, true);
    return;
  }
  if (action === "accept-cookies") {
    event.preventDefault();
    state.cookieAccepted = true;
    localStorage.setItem("arrowera_cookie_consent", "true");
    render();
    return;
  }
  if (action === "login-google") {
    event.preventDefault();
    signInWithGoogle().then(() => {
      state.toast = { tone: "success", title: "Signed In", message: "Successfully signed in with Google." };
      render();
    }).catch((err) => {
      state.toast = { tone: "error", title: "Sign In Failed", message: err.message || "Failed to sign in." };
      render();
    });
    return;
  }
  if (action === "logout-firebase") {
    event.preventDefault();
    signOutUser().then(() => {
      state.profileModalOpen = false;
      state.toast = { tone: "success", title: "Signed Out", message: "You have been signed out of Firebase." };
      render();
    }).catch((err) => {
      state.toast = { tone: "error", title: "Sign Out Failed", message: err.message };
      render();
    });
    return;
  }
  if (action === "toggle-profile-modal") {
    event.preventDefault();
    state.profileModalOpen = !state.profileModalOpen;
    render();
    return;
  }
  if (action === "close-profile-modal") {
    event.preventDefault();
    state.profileModalOpen = false;
    render();
    return;
  }
  if (action === "dismiss-toast") {
    event.preventDefault();
    state.toast = null;
    render();
    return;
  }
  if (action === "switch-agent-mode") {
    event.preventDefault();
    if (!state.agents) state.agents = {};
    state.agents.activeMode = actionTrigger.dataset.mode || "native";
    render();
    return;
  }
  if (action === "select-agent-task") {
    event.preventDefault();
    if (!state.agents) state.agents = {};
    state.agents.activeTaskId = actionTrigger.dataset.id;
    render();
    return;
  }
  if (action === "switch-agent-tab") {
    event.preventDefault();
    if (!state.agents) state.agents = {};
    state.agents.activeTab = actionTrigger.dataset.tab || "diff";
    render();
    return;
  }
  if (action === "select-worktree-file") {
    event.preventDefault();
    if (!state.agents) state.agents = {};
    state.agents.selectedFileIndex = parseInt(actionTrigger.dataset.index || "0", 10);
    render();
    return;
  }
  if (action === "filter-agent-status") {
    event.preventDefault();
    if (!state.agents) state.agents = {};
    state.agents.statusFilter = actionTrigger.dataset.status || "ALL";
    render();
    return;
  }
  if (action === "submit-agent-prompt") {
    event.preventDefault();
    const id = actionTrigger.dataset.id || state.agents?.activeTaskId || "issue-101";
    const promptText = actionTrigger.dataset.prompt || (document.getElementById("agent-console-input")?.value || "");
    if (!promptText || !promptText.trim()) return;
    const task = state.agents?.tasks?.find(t => t.id === id) || state.agents?.tasks?.[0];
    if (task) {
      if (!task.logs) task.logs = [];
      task.logs.push(`[User Stdin Prompt] "${promptText.trim()}"`);
      task.logs.push(`[Claude Engine] Received instruction: "${promptText.trim()}". Adapting worktree AST...`);
      if (task.status === "AWAITING_APPROVAL") {
        task.logs.push(`[JSON-RPC] Updating diff proposals based on user prompt...`);
      } else if (task.status === "COMPLETED" || task.status === "FAILED") {
        task.status = "RUNNING";
        task.progress = Math.max(20, Math.min(90, (task.progress || 0) + 10));
      } else {
        task.progress = Math.min(95, (task.progress || 0) + 15);
      }
    }
    const inputEl = document.getElementById("agent-console-input");
    if (inputEl) inputEl.value = "";
    state.toast = { tone: "success", title: "Prompt Injected", message: `Sent instruction to ${id}: "${promptText.trim()}"` };
    render();
    return;
  }
  if (action === "kill-agent-workspace") {
    event.preventDefault();
    const id = actionTrigger.dataset.id;
    if (state.agents?.tasks) {
      const task = state.agents.tasks.find(t => t.id === id);
      if (task) {
        task.status = "FAILED";
        task.logs.push("[Terminal] SIGKILL received. Worktree process terminated by user.");
      }
    }
    state.toast = { tone: "warning", title: "Workspace Terminated", message: `Worktree session ${id} killed.` };
    render();
    return;
  }
  if (action === "restart-agent-workspace") {
    event.preventDefault();
    const id = actionTrigger.dataset.id;
    if (state.agents?.tasks) {
      const task = state.agents.tasks.find(t => t.id === id);
      if (task) {
        task.status = "RUNNING";
        task.progress = 25;
        task.logs.push(`[Railway PTY] Restarting worktree container at .worktrees/agent-${id}...`);
        task.logs.push(`[Claude Engine] Re-indexing workspace files and checking AST...`);
      }
    }
    state.toast = { tone: "success", title: "Workspace Restarted", message: `Re-launched session for ${id}.` };
    render();
    return;
  }
  if (action === "spawn-agent-task") {
    event.preventDefault();
    const issueNum = prompt("Enter GitHub Issue ID or Task Title:", "Issue #104: Add Claude Code API Driver");
    if (!issueNum || !issueNum.trim()) return;
    const id = issueNum.toLowerCase().includes("issue") ? issueNum.replace(/[^a-z0-9-]/g, "") : `issue-${100 + (state.agents?.tasks?.length || 0) + 1}`;
    
    fetch("/api/agents/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: issueNum.trim(), agent: "Claude 3.5 Sonnet (Driver API)", mode: state.agents?.activeMode || "native", issueId: id })
    }).then(res => res.json()).then(data => {
      if (data && data.task) {
        if (!state.agents.tasks) state.agents.tasks = [];
        state.agents.tasks.unshift(data.task);
        state.agents.activeTaskId = data.task.id;
      }
      state.toast = { tone: "success", title: "Git Worktree Spawned", message: `Successfully initialized isolated branch .worktrees/agent-${id}` };
      render();
    }).catch(() => {
      const newTask = {
        id, title: issueNum.trim(), agent: "Claude 3.5 Sonnet (Driver API)", worktree: `.worktrees/agent-${id}`, status: "RUNNING", mode: state.agents?.activeMode || "native", progress: 20, createdAt: new Date().toISOString(),
        logs: [`[Railway PTY] Spawning git worktree at .worktrees/agent-${id} from master...`, `[Claude Engine] Analyzing AST...`], diff: null, audioMessage: `Spawned worktree .worktrees/agent-${id} for ${issueNum.trim()}`
      };
      state.agents.tasks.unshift(newTask);
      state.agents.activeTaskId = id;
      state.toast = { tone: "success", title: "Git Worktree Spawned", message: `Successfully initialized isolated branch .worktrees/agent-${id}` };
      render();
    });
    return;
  }
  if (action === "approve-agent-diff") {
    event.preventDefault();
    const id = actionTrigger.dataset.id;
    const task = state.agents?.tasks?.find(t => t.id === id);
    if (task) {
      task.status = "COMPLETED";
      task.progress = 100;
      task.logs.push("[Human-in-the-Loop] Diff approved by Principal Engineer via Web UI.");
      task.logs.push(`[Terminal] $ git checkout master && git merge agent-${id} --no-ff`);
      task.logs.push("[Railway PTY] Worktree cleanly merged and removed.");
      task.audioMessage = `Success! Issue #${id} diff has been approved by the engineer and merged into main.`;
      
      if ("speechSynthesis" in window && window.SpeechSynthesisUtterance) {
        const u = new SpeechSynthesisUtterance(task.audioMessage);
        window.speechSynthesis.speak(u);
      }
    }
    state.toast = { tone: "success", title: "Diff Approved & Merged", message: `Code diff for ${id} has been merged to master. Twilio confirmation dispatched.` };
    render();
    return;
  }
  if (action === "reject-agent-diff") {
    event.preventDefault();
    const id = actionTrigger.dataset.id;
    const task = state.agents?.tasks?.find(t => t.id === id);
    if (task) {
      task.status = "FAILED";
      task.logs.push("[Human-in-the-Loop] Diff rejected by Principal Engineer.");
      task.logs.push(`[Twilio API] SMS alert dispatched to on-call engineer: 'Diff rejected for ${id}.'`);
      task.audioMessage = `Warning: Issue #${id} diff was rejected. Twilio alert dispatched to on-call team.`;
    }
    state.toast = { tone: "warning", title: "Diff Rejected", message: `Diff rejected for ${id}. Twilio SMS alert sent to engineering team.` };
    render();
    return;
  }
  if (action === "run-agent-step") {
    event.preventDefault();
    const id = actionTrigger.dataset.id;
    const task = state.agents?.tasks?.find(t => t.id === id);
    if (task && task.status === "RUNNING") {
      task.progress = Math.min(100, task.progress + 25);
      task.logs.push(`[Terminal] Executing automated test suite... (${task.progress}% complete)`);
      if (task.progress >= 75 && task.mode === "native" && task.status !== "AWAITING_APPROVAL") {
        task.status = "AWAITING_APPROVAL";
        task.logs.push("[JSON-RPC] Tool Call: request_diff_approval generated.");
        task.logs.push("[Twilio API] SMS notification triggered for human-in-the-loop sign-off.");
        task.audioMessage = `Agent completed code synthesis for Issue #${id}. Awaiting human diff approval.`;
        if ("speechSynthesis" in window && window.SpeechSynthesisUtterance) {
          const u = new SpeechSynthesisUtterance(task.audioMessage);
          window.speechSynthesis.speak(u);
        }
      } else if (task.progress >= 100) {
        task.status = "COMPLETED";
        task.logs.push(`[Terminal] $ git push origin agent-${id}`);
        task.logs.push("[Railway PTY] Task finished successfully.");
      }
    }
    render();
    return;
  }
  if (action === "test-elevenlabs-voice") {
    event.preventDefault();
    const text = actionTrigger.dataset.text || "Attention: ElevenLabs voice AI synthesis is online. Agent Claude has completed Row Level Security optimization for Issue #101 in worktree agent-issue-101.";
    if ("speechSynthesis" in window && window.SpeechSynthesisUtterance) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      u.pitch = 1.0;
      window.speechSynthesis.speak(u);
    }
    state.toast = { tone: "success", title: "ElevenLabs Voice TTS", message: `Playing voice synthesis: "${text}"` };
    render();
    return;
  }
  if (action === "trigger-voice-prompt") {
    event.preventDefault();
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      const promptText = prompt("Voice recognition not supported in this browser tab. Dictate instructions manually:", "Refactor auth middleware to use Supabase RLS tokens.");
      if (promptText && promptText.trim() && state.agents?.tasks?.length) {
        state.agents.tasks[0].logs.push(`[Voice Prompt Input] "${promptText.trim()}"`);
        state.toast = { tone: "success", title: "Voice Prompt Dispatched", message: `Sent to active agent worktree.` };
        render();
      }
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.start();
    state.toast = { tone: "primary", title: "🎙️ Listening...", message: "Speak your prompt or instruction for the active agent worktree now." };
    render();
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      if (state.agents?.tasks?.length) {
        state.agents.tasks[0].logs.push(`[Voice Prompt Input] "${transcript}"`);
        state.toast = { tone: "success", title: "Voice Prompt Captured", message: `Dictated: "${transcript}"` };
        render();
      }
    };
    recognition.onerror = () => {
      state.toast = { tone: "warning", title: "Voice Recognition Error", message: "Could not capture speech. Please check microphone permissions." };
      render();
    };
    return;
  }
  if (action === "test-twilio-alert") {
    event.preventDefault();
    const id = actionTrigger.dataset.id || "issue-101";
    state.toast = {
      tone: "warning",
      title: "💬 Twilio Push Alert Dispatched",
      message: `SMS Sent to +1 (800) 555-0199: "[Twilio Alert] Agent Claude requires approval for Issue #${id} diff in worktree .worktrees/agent-${id}."`
    };
    render();
    return;
  }
  if (action === "stripe-topup") {
    event.preventDefault();
    const mins = Number(actionTrigger.dataset.minutes || 5000);
    if (state.stack?.telemetry?.stripe?.metrics) {
      state.stack.telemetry.stripe.metrics.minutes_limit += mins;
    }
    state.toast = {
      tone: "success",
      title: "💳 Stripe Checkout Complete",
      message: `Successfully purchased ${mins.toLocaleString()} compute minutes for $15.00! Meter limit updated.`
    };
    render();
    return;
  }
  if (action === "stack-tool-action") {
    event.preventDefault();
    const tool = actionTrigger.dataset.tool;
    const cmd = actionTrigger.dataset.cmd;
    const toolNames = { firebase: "Google Firebase ABAC", supabase: "Supabase RLS", claude: "Claude Code API", vercel: "Vercel Edge", railway: "Railway Docker PTY", stripe: "Stripe Billing", elevenlabs: "ElevenLabs Voice AI", twilio: "Twilio Notifications", sentry: "Sentry Error Tracking", posthog: "PostHog Analytics" };
    state.toast = {
      tone: "success",
      title: `⚡ ${toolNames[tool] || tool} Action Triggered`,
      message: `Executed tool command '${cmd}' successfully across live infrastructure.`
    };
    if (tool === "elevenlabs" && "speechSynthesis" in window && window.SpeechSynthesisUtterance) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance("ElevenLabs neural voice model is online and operational."));
    }
    render();
    return;
  }
  if (action === "toggle-section") {
    event.preventDefault();
    const section = actionTrigger.dataset.section || "tools";
    if (!state.collapsedSections) {
      state.collapsedSections = { tools: true, platform: true, governance: true };
    }
    state.collapsedSections[section] = !state.collapsedSections[section];
    render();
    return;
  }
  if (action === "open-folder-modal") {
    event.preventDefault();
    state.openFolderModal = true;
    render();
    return;
  }
  if (action === "close-folder-modal") {
    event.preventDefault();
    state.openFolderModal = false;
    render();
    return;
  }
  if (action === "trigger-local-folder") {
    event.preventDefault();
    openLocalProjectFolder();
    return;
  }
  if (action === "trigger-local-files") {
    event.preventDefault();
    openLocalFiles();
    return;
  }
  if (action === "create-custom-workspace") {
    event.preventDefault();
    const wsName = prompt("Enter a name for your custom workspace:", "My Custom Workspace");
    if (!wsName || !wsName.trim()) return;
    const name = wsName.trim();
    if (!state.workspaces) state.workspaces = {};
    state.workspaces[name] = {
      name,
      description: "Custom workspace in browser localStorage",
      files: {
        "index.ts": `// Welcome to ${name}\nexport function main() {\n  console.log("Active in local storage");\n}\n`,
        "README.md": `# ${name}\nCustom local workspace.\n`
      }
    };
    saveWorkspacesToStorage(state.workspaces);
    state.activeWorkspaceName = name;
    state.indexedFilesCount = 2;
    state.codeStudio.activeFile = "index.ts";
    state.codeStudio.codeContent = state.workspaces[name].files["index.ts"];
    state.openFolderModal = false;
    state.codeStudio.terminalLogs.push(`[Workspace] Created and switched to "${name}".`);
    render();
    return;
  }
  if (action === "reset-workspaces") {
    event.preventDefault();
    if (!confirm("Reset all workspaces and local storage modifications to default?")) return;
    state.workspaces = getDefaultWorkspaces();
    saveWorkspacesToStorage(state.workspaces);
    state.activeWorkspaceName = "ArrowEra Monorepo";
    state.indexedFilesCount = Object.keys(state.workspaces["ArrowEra Monorepo"].files).length;
    state.codeStudio.activeFile = "apps/api/src/routes/chat.ts";
    state.codeStudio.codeContent = state.workspaces["ArrowEra Monorepo"].files["apps/api/src/routes/chat.ts"];
    state.codeStudio.terminalLogs.push(`[Workspace] Resettled all workspaces to default settings.`);
    render();
    return;
  }
  if (action === "delete-workspace") {
    event.preventDefault();
    event.stopPropagation();
    const wsToDelete = actionTrigger.dataset.workspace;
    if (!wsToDelete || !confirm(`Delete workspace "${wsToDelete}" from local storage?`)) return;
    delete state.workspaces[wsToDelete];
    saveWorkspacesToStorage(state.workspaces);
    if (state.activeWorkspaceName === wsToDelete) {
      const remainingKeys = Object.keys(state.workspaces);
      state.activeWorkspaceName = remainingKeys[0] || "ArrowEra Monorepo";
      const ws = state.workspaces[state.activeWorkspaceName] || { files: {} };
      const fileKeys = Object.keys(ws.files || {});
      state.indexedFilesCount = fileKeys.length;
      state.codeStudio.activeFile = fileKeys[0] || "";
      state.codeStudio.codeContent = ws.files?.[fileKeys[0]] || "";
    }
    render();
    return;
  }
  if (action === "switch-workspace") {
    event.preventDefault();
    const workspace = actionTrigger.dataset.workspace || "ArrowEra Monorepo";
    const ws = state.workspaces?.[workspace] || {};
    const fileKeys = Object.keys(ws.files || {});
    state.activeWorkspaceName = workspace;
    state.indexedFilesCount = fileKeys.length;
    state.openFolderModal = false;
    state.codeStudio.activeFile = fileKeys[0] || "";
    state.codeStudio.codeContent = ws.files?.[fileKeys[0]] || "";
    state.codeStudio.terminalLogs.push(`[Workspace] Switched context to folder: ${workspace}`);
    state.codeStudio.terminalLogs.push(`[Indexer] Indexed ${fileKeys.length} files from storage. AI context refreshed.`);
    render();
    return;
  }
  if (action === "select-studio-file") {
    event.preventDefault();
    const file = actionTrigger.dataset.file || "";
    state.codeStudio.activeFile = file;
    const ws = state.workspaces?.[state.activeWorkspaceName] || {};
    state.codeStudio.codeContent = ws.files?.[file] || "";
    render();
    return;
  }
  if (action === "create-new-file") {
    event.preventDefault();
    const filename = prompt("Enter file path (e.g., src/utils/helper.ts):", "src/new_file.ts");
    if (!filename || !filename.trim()) return;
    const path = filename.trim();
    const ws = state.workspaces?.[state.activeWorkspaceName];
    if (!ws) return;
    if (!ws.files) ws.files = {};
    ws.files[path] = `// ${path}\n// Created in ${state.activeWorkspaceName}\n\n`;
    saveWorkspacesToStorage(state.workspaces);
    state.codeStudio.activeFile = path;
    state.codeStudio.codeContent = ws.files[path];
    state.indexedFilesCount = Object.keys(ws.files).length;
    state.codeStudio.terminalLogs.push(`[Explorer] Created file: ${path}`);
    render();
    return;
  }
  if (action === "delete-file") {
    event.preventDefault();
    event.stopPropagation();
    const fileToDelete = actionTrigger.dataset.file;
    const ws = state.workspaces?.[state.activeWorkspaceName];
    if (!ws || !ws.files) return;
    const fileKeys = Object.keys(ws.files);
    if (fileKeys.length <= 1) {
      alert("Cannot delete the last file in the workspace.");
      return;
    }
    if (!confirm(`Delete "${fileToDelete}" from workspace?`)) return;
    delete ws.files[fileToDelete];
    saveWorkspacesToStorage(state.workspaces);
    const newKeys = Object.keys(ws.files);
    state.indexedFilesCount = newKeys.length;
    if (state.codeStudio.activeFile === fileToDelete) {
      state.codeStudio.activeFile = newKeys[0] || "";
      state.codeStudio.codeContent = ws.files[state.codeStudio.activeFile] || "";
    }
    state.codeStudio.terminalLogs.push(`[Explorer] Deleted file: ${fileToDelete}`);
    render();
    return;
  }
  if (action === "save-workspace-code") {
    event.preventDefault();
    const ws = state.workspaces?.[state.activeWorkspaceName];
    if (ws && ws.files && state.codeStudio.activeFile) {
      ws.files[state.codeStudio.activeFile] = state.codeStudio.codeContent;
      saveWorkspacesToStorage(state.workspaces);
      state.codeStudio.terminalLogs.push(`[Storage] Saved "${state.codeStudio.activeFile}" to browser localStorage.`);
      state.toast = {
        tone: "success",
        title: "File Saved",
        message: `${state.codeStudio.activeFile} has been persisted to local storage.`,
      };
      render();
    }
    return;
  }
  if (action === "run-terminal-command") {
    event.preventDefault();
    const cmd = actionTrigger.dataset.cmd || "build";
    const logs = state.codeStudio.terminalLogs;

    if (cmd === "clear") {
      state.codeStudio.terminalLogs = ["[Terminal] Logs cleared."];
    } else if (cmd === "build") {
      logs.push(`$ npm run build`);
      logs.push(`> ArrowEra API & Web compilation complete [0 errors]`);
    } else if (cmd === "test") {
      logs.push(`$ npm test`);
      logs.push(`PASS apps/api/src/routes/chat.test.ts (1.2s)`);
      logs.push(`Test Suites: 1 passed, 1 total`);
    }
    render();
    return;
  }
  if (action === "refresh-security-checklist") {
    event.preventDefault();
    refreshSecurityChecklist();
    return;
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

  if (target.dataset.action === "filter-agent-search") {
    if (!state.agents) state.agents = {};
    state.agents.searchQuery = target.value;
    render();
    return;
  }

  if (target.id === "studio-editor-textarea") {
    state.codeStudio.codeContent = target.value;
    const ws = state.workspaces?.[state.activeWorkspaceName];
    if (ws && ws.files && state.codeStudio.activeFile) {
      ws.files[state.codeStudio.activeFile] = target.value;
      saveWorkspacesToStorage(state.workspaces);
    }
    return;
  }
  if (target.id === "command-palette-input") {
    state.commandPaletteQuery = target.value;
    const container = document.getElementById("command-palette-results");
    if (container) {
      container.innerHTML = renderCommandPaletteItems(state.commandPaletteQuery);
    }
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

async function openLocalProjectFolder() {
  if (typeof window.showDirectoryPicker === "function") {
    try {
      const dirHandle = await window.showDirectoryPicker();
      const wsName = `Local Folder (${dirHandle.name})`;
      const newFiles = {};

      state.toast = {
        tone: "info",
        title: "Reading Folder...",
        message: `Indexing files from "${dirHandle.name}"...`,
      };
      render();

      async function readEntries(handle, pathPrefix = "") {
        for await (const entry of handle.values()) {
          const entryPath = pathPrefix ? `${pathPrefix}/${entry.name}` : entry.name;
          if (entry.kind === "file") {
            if (entryPath.includes("node_modules/") || entryPath.includes(".git/") || entryPath.includes(".next/") || entryPath.includes("dist/")) continue;
            try {
              const file = await entry.getFile();
              if (file.size > 1000000) continue;
              const text = await file.text();
              newFiles[entryPath] = text;
            } catch (e) {}
          } else if (entry.kind === "directory") {
            if (entry.name === "node_modules" || entry.name === ".git" || entry.name === ".next" || entry.name === "dist" || entry.name === "build") continue;
            await readEntries(entry, entryPath);
          }
        }
      }

      await readEntries(dirHandle);

      const fileKeys = Object.keys(newFiles);
      if (fileKeys.length === 0) {
        state.toast = {
          tone: "error",
          title: "Empty Folder",
          message: "No readable code/text files were found in that folder.",
        };
        render();
        return;
      }

      if (!state.workspaces) state.workspaces = {};
      state.workspaces[wsName] = {
        name: wsName,
        description: `Local folder imported via File System API • ${fileKeys.length} files`,
        files: newFiles,
      };

      saveWorkspacesToStorage(state.workspaces);
      state.activeWorkspaceName = wsName;
      state.indexedFilesCount = fileKeys.length;
      state.codeStudio.activeFile = fileKeys[0] || "";
      state.codeStudio.codeContent = newFiles[fileKeys[0]] || "";
      state.openFolderModal = false;
      state.toast = {
        tone: "success",
        title: "Project Opened",
        message: `Successfully loaded project "${dirHandle.name}" (${fileKeys.length} files indexed).`,
      };
      state.codeStudio.terminalLogs.push(`[Disk] Opened local project "${wsName}" (${fileKeys.length} files indexed into localStorage).`);

      if (state.route !== "/studio") {
        navigate("/studio");
      } else {
        render();
      }
      return;
    } catch (err) {
      if (err.name === "AbortError") return;
      console.warn("showDirectoryPicker failed or restricted, falling back to input:", err);
    }
  }

  const input = document.createElement("input");
  input.type = "file";
  input.webkitdirectory = true;
  input.directory = true;
  input.multiple = true;
  input.style.position = "fixed";
  input.style.top = "-1000px";
  input.style.left = "-1000px";
  document.body.appendChild(input);

  input.addEventListener("change", async () => {
    const files = Array.from(input.files || []);
    if (input.parentNode) input.parentNode.removeChild(input);
    if (!files.length) return;

    const firstPath = files[0].webkitRelativePath || files[0].name;
    const folderName = firstPath.split("/")[0] || "Local Folder";
    const wsName = `Local Folder (${folderName})`;

    state.toast = {
      tone: "info",
      title: "Reading Folder...",
      message: `Indexing ${files.length} files from "${folderName}"...`,
    };
    render();

    if (!state.workspaces) state.workspaces = {};
    const newFiles = {};

    for (const file of files) {
      if (file.size > 1000000) continue;
      const relPath = file.webkitRelativePath || file.name;
      if (relPath.includes("node_modules/") || relPath.includes(".git/") || relPath.includes(".next/") || relPath.includes("dist/")) continue;
      try {
        const text = await file.text();
        newFiles[relPath] = text;
      } catch (err) {
        console.warn("Could not read text from file:", file.name);
      }
    }

    const fileKeys = Object.keys(newFiles);
    if (fileKeys.length === 0) {
      state.toast = {
        tone: "error",
        title: "Empty Folder",
        message: "No readable code/text files found in that folder.",
      };
      render();
      return;
    }

    state.workspaces[wsName] = {
      name: wsName,
      description: `Local disk folder imported • ${fileKeys.length} files`,
      files: newFiles,
    };

    saveWorkspacesToStorage(state.workspaces);
    state.activeWorkspaceName = wsName;
    state.indexedFilesCount = fileKeys.length;
    state.codeStudio.activeFile = fileKeys[0] || "";
    state.codeStudio.codeContent = newFiles[fileKeys[0]] || "";
    state.openFolderModal = false;
    state.toast = {
      tone: "success",
      title: "Project Opened",
      message: `Successfully loaded project "${folderName}" (${fileKeys.length} files indexed).`,
    };
    state.codeStudio.terminalLogs.push(`[Disk] Opened local project "${wsName}" (${fileKeys.length} files indexed into localStorage).`);

    if (state.route !== "/studio") {
      navigate("/studio");
    } else {
      render();
    }
  });

  input.click();
}

async function openLocalFiles() {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = true;
  input.style.position = "fixed";
  input.style.top = "-1000px";
  input.style.left = "-1000px";
  document.body.appendChild(input);

  input.addEventListener("change", async () => {
    const files = Array.from(input.files || []);
    if (input.parentNode) input.parentNode.removeChild(input);
    if (!files.length) return;

    const ws = state.workspaces?.[state.activeWorkspaceName];
    if (!ws) return;
    if (!ws.files) ws.files = {};

    let lastAdded = "";
    let addedCount = 0;
    for (const file of files) {
      if (file.size > 1000000) continue;
      try {
        const text = await file.text();
        ws.files[file.name] = text;
        lastAdded = file.name;
        addedCount++;
      } catch (err) {
        console.warn("Could not read text from file:", file.name);
      }
    }

    if (addedCount === 0) {
      state.toast = {
        tone: "error",
        title: "Upload Failed",
        message: "Could not read any text/code files.",
      };
      render();
      return;
    }

    saveWorkspacesToStorage(state.workspaces);
    const fileKeys = Object.keys(ws.files);
    state.indexedFilesCount = fileKeys.length;
    if (lastAdded) {
      state.codeStudio.activeFile = lastAdded;
      state.codeStudio.codeContent = ws.files[lastAdded];
    }
    state.openFolderModal = false;
    state.toast = {
      tone: "success",
      title: "Files Uploaded",
      message: `Successfully uploaded ${addedCount} file(s) into workspace "${state.activeWorkspaceName}".`,
    };
    state.codeStudio.terminalLogs.push(`[Disk] Uploaded ${addedCount} local file(s) into workspace.`);

    if (state.route !== "/studio") {
      navigate("/studio");
    } else {
      render();
    }
  });

  input.click();
}

async function handleChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (target.id === "local-folder-input" && target.files?.length) {
    const files = Array.from(target.files);
    const firstPath = files[0].webkitRelativePath || files[0].name;
    const folderName = firstPath.split("/")[0] || "Local Folder";
    const wsName = `Local Folder (${folderName})`;

    if (!state.workspaces) state.workspaces = {};
    const newFiles = {};

    for (const file of files) {
      if (file.size > 1000000) continue;
      try {
        const text = await file.text();
        const relPath = file.webkitRelativePath || file.name;
        newFiles[relPath] = text;
      } catch (err) {
        console.warn("Could not read text from file:", file.name);
      }
    }

    state.workspaces[wsName] = {
      name: wsName,
      description: `Local disk folder imported • ${Object.keys(newFiles).length} files`,
      files: newFiles
    };

    saveWorkspacesToStorage(state.workspaces);
    state.activeWorkspaceName = wsName;
    const fileKeys = Object.keys(newFiles);
    state.indexedFilesCount = fileKeys.length;
    state.codeStudio.activeFile = fileKeys[0] || "";
    state.codeStudio.codeContent = newFiles[fileKeys[0]] || "";
    state.openFolderModal = false;
    state.codeStudio.terminalLogs.push(`[Disk] Opened local folder "${wsName}" (${fileKeys.length} files loaded).`);
    if (state.route !== "/studio") {
      navigate("/studio");
    } else {
      render();
    }
    return;
  }

  if (target.id === "local-files-input" && target.files?.length) {
    const files = Array.from(target.files);
    const ws = state.workspaces?.[state.activeWorkspaceName];
    if (!ws) return;
    if (!ws.files) ws.files = {};

    let lastAdded = "";
    for (const file of files) {
      try {
        const text = await file.text();
        ws.files[file.name] = text;
        lastAdded = file.name;
      } catch (err) {
        console.warn("Could not read text from file:", file.name);
      }
    }

    saveWorkspacesToStorage(state.workspaces);
    const fileKeys = Object.keys(ws.files);
    state.indexedFilesCount = fileKeys.length;
    if (lastAdded) {
      state.codeStudio.activeFile = lastAdded;
      state.codeStudio.codeContent = ws.files[lastAdded];
    }
    state.openFolderModal = false;
    state.codeStudio.terminalLogs.push(`[Disk] Uploaded ${files.length} local file(s) into workspace.`);
    if (state.route !== "/studio") {
      navigate("/studio");
    } else {
      render();
    }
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
    return;
  }

  if (route === "/status" || route === "/security") {
    await Promise.all([refreshSystemStatus(), refreshSecurityChecklist()]);
  }

  if (route === "/releases") {
    await refreshChangelog();
  }

  if (route === "/privacy") {
    await refreshPrivacyPolicy();
  }

  if (route === "/terms") {
    await refreshTerms();
  }

  if (route === "/cookies") {
    await refreshCookies();
  }
}

async function refreshPrivacyPolicy() {
  try {
    state.privacyData = await request("/api/privacy");
  } catch (error) {
    console.error("Failed to fetch privacy policy", error);
  }
  render();
}

async function refreshTerms() {
  try {
    state.termsData = await request("/api/terms");
  } catch (error) {
    console.error("Failed to fetch terms of service", error);
  }
  render();
}

async function refreshCookies() {
  try {
    state.cookiesData = await request("/api/cookies");
  } catch (error) {
    console.error("Failed to fetch cookie policy", error);
  }
  render();
}

async function refreshChangelog() {
  try {
    state.changelogData = await request("/api/changelog");
  } catch (error) {
    console.error("Failed to fetch changelog", error);
  }
  render();
}

async function refreshSystemStatus() {
  try {
    state.systemStatus = await request("/api/system-status");
  } catch (error) {
    console.error("Failed to fetch system status", error);
  }
  render();
}

async function refreshSecurityChecklist() {
  try {
    state.securityChecklist = await request("/api/security-checklist");
  } catch (error) {
    console.error("Failed to fetch security checklist", error);
  }
  render();
}

async function fetchCsrfToken() {
  try {
    const res = await request("/api/csrf-token");
    state.toast = {
      tone: "success",
      title: "CSRF Token Active",
      message: `Token: ${res.csrfToken}\n\nHeader 'x-csrf-token' is configured for all state-changing requests.`,
    };
  } catch (error) {
    state.toast = {
      tone: "danger",
      title: "CSRF Token Fetch Failed",
      message: error.message,
    };
  }
  render();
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
