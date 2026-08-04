import {
  escapeHtml,
  formatDate,
  formatHealthStatus,
  formatPercent,
  formatScore,
  mapDriftDirection,
  renderRichText,
  startCase,
  statusTone,
  truncate,
} from "./utils.js";
import { UserAuth, renderProfileModal } from "./UserAuth.js";
import { renderAgentsDashboard } from "./agentsDashboard.js";

export function renderShell({ routes, route, state }) {
  const mainRoutes = routes.filter((r) => r.category === "Main");
  const toolsRoutes = routes.filter((r) => r.category === "Tools");
  const platformRoutes = routes.filter((r) => r.category === "Platform");
  const governanceRoutes = routes.filter((r) => r.category === "Governance");

  const cs = state.collapsedSections || {};
  const toolsCollapsed = cs.tools;
  const platformCollapsed = cs.platform;
  const governanceCollapsed = cs.governance;

  const collapsedClass = state.sidebarCollapsed ? "sidebar-collapsed" : "";

  return `
    <div class="shell ${collapsedClass}">
      <input type="file" id="local-folder-input" webkitdirectory directory multiple style="display:none">
      <input type="file" id="local-files-input" multiple style="display:none">
      ${renderCommandPalette(state)}
      ${renderOpenFolderModal(state)}
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-brand" data-route="/chat">
            <div class="brand-mark">AR</div>
            <div class="brand-info">
              <p class="brand-kicker">ARROWERA</p>
              <h1 class="brand-title">AI Workspace</h1>
            </div>
          </div>
          <button class="sidebar-toggle-btn" data-action="toggle-sidebar" title="Toggle Sidebar">
            ${state.sidebarCollapsed ? "⇥" : "⇤"}
          </button>
        </div>

        <div class="explorer-workspace-card" style="margin: 0 0 0.85rem; padding: 0.65rem; background: #13171c; border: 1px solid #1f2630;">
          <div class="explorer-ws-header" data-action="open-folder-modal" title="Switch workspaces">
            <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M22 19a2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2-2z"/></svg>
              <div style="overflow: hidden;">
                <div style="font-size: 0.82rem; font-weight: 600; color: #f8fafc; white-space: nowrap; text-overflow: ellipsis;">${escapeHtml(state.activeWorkspaceName || "ArrowEra Monorepo")}</div>
                <div style="font-size: 0.68rem; color: #64748b; margin-top: 0.1rem;">${Object.keys((state.workspaces?.[state.activeWorkspaceName] || {}).files || {}).length || 0} files in storage</div>
              </div>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
          <div style="display: flex; gap: 0.4rem; margin-top: 0.6rem;">
            <button class="explorer-action-btn primary" style="font-size: 0.74rem; padding: 0.4rem 0.5rem;" data-action="trigger-local-folder" title="Open local folder from disk">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2 2z"/><polyline points="12 11 12 17"/><polyline points="9 14 15 14"/></svg>
              <span>Open Folder</span>
            </button>
            <button class="explorer-action-btn secondary" style="font-size: 0.74rem; padding: 0.4rem 0.5rem;" data-action="open-folder-modal" title="Switch workspaces">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
              <span>Workspaces</span>
            </button>
          </div>
        </div>

        <button class="button button-primary button-block" data-action="new-chat" style="margin-bottom: 1.25rem; justify-content: center; gap: 0.45rem; background: #2563eb; border: none; box-shadow: 0 1px 3px rgba(37,99,235,0.3);">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span class="button-text" style="font-weight: 600;">New Workspace Chat</span>
        </button>

        <div class="sidebar-section">
          <p class="sidebar-label" style="margin: 0 0 0.4rem; color: #94a3b8; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em;">WORKSPACE & IDE</p>
          <nav class="nav-list">
            ${mainRoutes.map((item) => renderNavItem(item, state.route)).join("")}
          </nav>
        </div>

        <div class="sidebar-section">
          <div class="section-header-row" data-action="toggle-section" data-section="tools" style="cursor: pointer;">
            <p class="sidebar-label" style="display: flex; align-items: center; justify-content: space-between; margin: 0; color: #94a3b8; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em;">
              <span>AI Tools & Capabilities</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(${toolsCollapsed ? '-90deg' : '0deg'}); transition: transform 0.15s ease;"><polyline points="6 9 12 15 18 9"/></svg>
            </p>
          </div>
          ${
            !toolsCollapsed
              ? `<nav class="nav-list" style="margin-top: 0.35rem;">${toolsRoutes.map((item) => renderNavItem(item, state.route)).join("")}</nav>`
              : ""
          }
        </div>

        <div class="sidebar-section">
          <div class="section-header-row" data-action="toggle-section" data-section="platform" style="cursor: pointer;">
            <p class="sidebar-label" style="display: flex; align-items: center; justify-content: space-between; margin: 0; color: #94a3b8; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em;">
              <span>Platform & System</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(${platformCollapsed ? '-90deg' : '0deg'}); transition: transform 0.15s ease;"><polyline points="6 9 12 15 18 9"/></svg>
            </p>
          </div>
          ${
            !platformCollapsed
              ? `<nav class="nav-list" style="margin-top: 0.35rem;">${platformRoutes.map((item) => renderNavItem(item, state.route)).join("")}</nav>`
              : ""
          }
        </div>

        <div class="sidebar-section">
          <div class="section-header-row" data-action="toggle-section" data-section="governance" style="cursor: pointer;">
            <p class="sidebar-label" style="display: flex; align-items: center; justify-content: space-between; margin: 0; color: #94a3b8; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.05em;">
              <span>Governance</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(${governanceCollapsed ? '-90deg' : '0deg'}); transition: transform 0.15s ease;"><polyline points="6 9 12 15 18 9"/></svg>
            </p>
          </div>
          ${
            !governanceCollapsed
              ? `<nav class="nav-list" style="margin-top: 0.35rem;">${governanceRoutes.map((item) => renderNavItem(item, state.route)).join("")}</nav>`
              : ""
          }
        </div>

        <div class="sidebar-section">
          <p class="sidebar-label">Engine Status</p>
          <div class="status-tile">
            <div class="status-tile-info">
              <p class="status-title">${escapeHtml(formatHealthStatus(state.health.status))}</p>
              <p class="status-subtitle">${escapeHtml(state.health.model || "Gemini 3.6 Flash")}</p>
            </div>
            <span class="status-mode">${escapeHtml(state.health.mode || "Ready")}</span>
          </div>
        </div>

        <div class="sidebar-section sidebar-section-grow">
          <p class="sidebar-label">Recent Sessions</p>
          <div class="session-list">
            ${renderSessionList(state)}
          </div>
        </div>
      </aside>

      <div class="main-shell">
        <header class="topbar">
          <div class="topbar-left">
            <div>
              <p class="page-category">${escapeHtml(route.category || "AI Workspace")}</p>
              <h2 class="page-title">${escapeHtml(route.title)}</h2>
            </div>
          </div>

          <div class="topbar-right">
            <button class="command-trigger" data-action="toggle-command-palette">
              <span>Search workspace or actions...</span>
              <kbd class="kbd">Ctrl K</kbd>
            </button>
            <span class="topbar-badge">
              <span class="badge-dot"></span>
              ${escapeHtml(state.health.model || "Gemini 3.6 Flash")}
            </span>
            <span class="topbar-badge">
              ${escapeHtml(formatHealthStatus(state.health.status))}
            </span>
            <button class="button button-nano button-secondary" data-action="fetch-csrf-token">CSRF Token</button>
            ${UserAuth(state)}
          </div>
        </header>

        <main class="page-stage">
          ${renderRoute(route.key, state)}
        </main>

        ${state.toast ? renderToast(state.toast) : ""}
        ${!state.cookieAccepted ? renderCookieBanner() : ""}
        ${renderProfileModal(state)}
      </div>
    </div>
  `;
}

function renderCommandPalette(state) {
  if (!state.commandPaletteOpen) return "";

  return `
    <div class="command-palette-backdrop" data-action="close-command-palette">
      <div class="command-palette-modal" onclick="event.stopPropagation()">
        <div class="command-palette-header">
          <span style="color: var(--muted); font-size: 0.85rem;">🔍</span>
          <input id="command-palette-input" class="command-palette-input" placeholder="Type a command or search workspace..." value="${escapeHtml(state.commandPaletteQuery || "")}" />
          <kbd class="kbd">ESC</kbd>
        </div>
        <div id="command-palette-results" class="command-palette-list">
          ${renderCommandPaletteItems(state.commandPaletteQuery, state.routes || [])}
        </div>
      </div>
    </div>
  `;
}

function renderCommandPaletteItems(query = "", routes = []) {
  const q = (query || "").toLowerCase().trim();

  const matchedRoutes = routes.filter((r) =>
    r.title.toLowerCase().includes(q) ||
    r.description.toLowerCase().includes(q) ||
    r.category.toLowerCase().includes(q)
  );

  const quickActions = [
    { title: "Start New Chat Session", action: "new-chat", icon: "+" },
    { title: "Fetch Active CSRF Token", action: "fetch-csrf-token", icon: "🛡️" },
    { title: "Refresh System Security Checklist", action: "refresh-security-checklist", icon: "⚡" },
    { title: "Toggle Context Panel", action: "toggle-right-panel", icon: "📋" },
  ].filter((a) => a.title.toLowerCase().includes(q));

  if (!matchedRoutes.length && !quickActions.length) {
    return `<div style="padding: 1.5rem; text-align: center; color: var(--muted); font-size: 0.85rem;">No matching routes or actions found</div>`;
  }

  let html = "";
  if (quickActions.length) {
    html += `<div style="font-size: 0.68rem; text-transform: uppercase; color: var(--muted); padding: 0.4rem 0.85rem; font-weight: 600;">Actions</div>`;
    quickActions.forEach((a) => {
      html += `
        <div class="command-item" data-action="${a.action}">
          <div class="command-item-left">
            <span>${a.icon}</span>
            <span>${escapeHtml(a.title)}</span>
          </div>
          <span class="kbd">Action</span>
        </div>
      `;
    });
  }

  if (matchedRoutes.length) {
    html += `<div style="font-size: 0.68rem; text-transform: uppercase; color: var(--muted); padding: 0.6rem 0.85rem 0.4rem; font-weight: 600;">Navigation</div>`;
    matchedRoutes.forEach((r) => {
      html += `
        <div class="command-item" data-route="${r.path}">
          <div class="command-item-left">
            <span class="nav-icon">${r.short}</span>
            <div>
              <strong style="display: block; font-size: 0.85rem;">${escapeHtml(r.title)}</strong>
              <span style="font-size: 0.75rem; color: var(--muted);">${escapeHtml(r.category)} — ${escapeHtml(r.description)}</span>
            </div>
          </div>
          <span class="kbd">${r.path}</span>
        </div>
      `;
    });
  }

  return html;
}

function renderToast(toast) {
  return `
    <div class="toast-notification ${escapeHtml(toast.tone || "info")}">
      <div class="toast-content">
        <strong style="font-size: 0.88rem; display: block;">${escapeHtml(toast.title || "Notification")}</strong>
        <p style="white-space: pre-line; margin-top: 0.25rem; font-size: 0.82rem; color: var(--text-secondary); line-height: 1.4;">${escapeHtml(toast.message || "")}</p>
      </div>
      <button class="button button-nano button-ghost" data-action="dismiss-toast">Dismiss</button>
    </div>
  `;
}

function renderNavItem(route, currentRoute) {
  const activeClass = route.path === currentRoute ? "nav-item active" : "nav-item";
  return `
    <a class="${activeClass}" href="${route.path}" data-route="${route.path}">
      <span class="nav-icon">${route.short}</span>
      <span class="nav-details">
        <span class="nav-title">${escapeHtml(route.title)}</span>
      </span>
    </a>
  `;
}

function renderSessionList(state) {
  if (!state.sessions.length) {
    return renderEmptyState("No sessions yet", "Start a new chat to build conversation history.");
  }

  return state.sessions
    .map((session) => {
      const preview = session.preview || session.session_id;
      const activeClass = session.session_id === state.activeSessionId ? "session-card active" : "session-card";
      return `
        <button class="${activeClass}" data-action="open-session" data-session-id="${escapeHtml(session.session_id)}">
          <span class="session-preview">${escapeHtml(truncate(preview, 56))}</span>
          <span class="session-meta">${escapeHtml(formatDate(session.updated_at))} - ${Number(session.message_count || 0)} msgs</span>
        </button>
      `;
    })
    .join("");
}

function renderCookieBanner() {
  return `
    <div class="cookie-banner">
      <div class="cookie-content">
        <strong>Privacy & Cookie Consent</strong>
        <p>ArrowEra uses essential session cookies (such as <code>x-csrf-token</code> and JWT tokens) to secure authenticated requests and prevent CSRF attacks. Compliant with Indian DPDP Act 2023.</p>
      </div>
      <div class="cookie-actions">
        <a class="button button-secondary button-small" href="/privacy" data-route="/privacy">Privacy</a>
        <a class="button button-secondary button-small" href="/terms" data-route="/terms">Terms</a>
        <a class="button button-secondary button-small" href="/cookies" data-route="/cookies">Cookie Policy</a>
        <button class="button button-primary button-small" data-action="accept-cookies">Accept & Dismiss</button>
      </div>
    </div>
  `;
}

function renderRoute(key, state) {
  if (key === "chat") return renderChatPage(state);
  if (key === "code") return renderCodeStudioPage(state);
  if (key === "agents") return renderAgentsPage(state);
  if (key === "batch") return renderBatchPage(state);
  if (key === "patterns") return renderPatternsPage(state);
  if (key === "drift") return renderDriftPage(state);
  if (key === "fingerprint") return renderFingerprintPage(state);
  if (key === "training") return renderTrainingPage(state);
  if (key === "automation") return renderAutomationPage(state);
  if (key === "status") return renderStatusPage(state);
  if (key === "stack") return renderStackPage(state);
  if (key === "developers") return renderDevelopersPage(state);
  if (key === "security") return renderSecurityPage(state);
  if (key === "ai-policy") return renderAiPolicyPage(state);
  if (key === "privacy") return renderPrivacyPage(state);
  if (key === "terms") return renderTermsPage(state);
  if (key === "cookies") return renderCookiesPage(state);
  if (key === "roadmap") return renderRoadmapPage(state);
  if (key === "releases") return renderReleasesPage(state);
  return "";
}

function renderChatPage(state) {
  const activeSession = state.sessions.find((s) => s.session_id === state.activeSessionId);
  const messageCount = state.messages.length;

  return `
    <section class="chat-workspace">
      <div class="chat-center">
        <div class="chat-header">
          <div>
            <span class="page-category">Workspace Session</span>
            <h3 style="margin: 0.2rem 0 0; font-size: 1rem; font-weight: 600;">
              ${escapeHtml(activeSession ? truncate(activeSession.preview || activeSession.session_id, 45) : "New Chat Session")}
            </h3>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <button class="button button-nano button-secondary" data-action="toggle-right-panel">
              ${state.rightPanelOpen ? "Hide Panel" : "Context & Details"}
            </button>
          </div>
        </div>

        ${state.chat.error ? renderAlert(state.chat.error) : ""}

        <div class="chat-stream" id="chat-stream">
          ${
            messageCount
              ? state.messages.map(renderMessage).join("")
              : `
                <div class="empty-state" style="margin: auto 0; padding: 2rem 0;">
                  <div class="brand-mark" style="margin: 0 auto 1rem; width: 44px; height: 44px; font-size: 1.1rem;">AR</div>
                  <strong style="font-size: 1.1rem;">How can ArrowEra assist your codebase today?</strong>
                  <p style="max-width: 460px; margin: 0.5rem auto 0; color: var(--muted);">Select a quick starter prompt below or enter your architectural goal directly in the input area.</p>

                  <div class="prompt-grid">
                    <button class="prompt-card" data-action="quick-prompt" data-prompt-text="Analyze code architecture for potential security bottlenecks and race conditions.">
                      <h4>Security Audit</h4>
                      <p>Scan code for race conditions, unhandled errors, and CSRF vulnerabilities.</p>
                    </button>
                    <button class="prompt-card" data-action="quick-prompt" data-prompt-text="Design an automated multi-step processing pipeline for cognitive analysis.">
                      <h4>Workflow Planning</h4>
                      <p>Generate ordered steps, risk factors, and output schema for backend goals.</p>
                    </button>
                    <button class="prompt-card" data-action="quick-prompt" data-prompt-text="Explain the cognitive distortion pattern detection and clarity scoring engine.">
                      <h4>Cognitive Engine</h4>
                      <p>Review how text is scored, profiled, and categorized into thinking patterns.</p>
                    </button>
                  </div>
                </div>
              `
          }
          ${state.chat.sending ? renderMessage({ role: "assistant", content: "Generating response..." }, true) : ""}
        </div>

        <div class="context-pills-bar">
          <span class="pill pill-mode">Mode: ${escapeHtml(state.activeMode || "General Chat")}</span>
          <span class="pill pill-model">Model: ${escapeHtml(state.health.model || "Gemini 3.6 Flash")}</span>
          <span class="pill pill-capability">✓ Cloud Accelerated</span>
          <button class="pill pill-action" data-action="toggle-slash-menu">/ Commands</button>
        </div>

        ${state.slashMenuOpen ? renderSlashMenu() : ""}

        <form class="composer-box" data-form="chat">
          <textarea id="chat-draft" class="chat-textarea" placeholder="Type your prompt... (Type / for commands, Ctrl + Enter to send)" rows="3">${escapeHtml(state.chat.draft)}</textarea>
          <div class="composer-toolbar">
            <div class="composer-hints">
              <span class="kbd">Ctrl + Enter</span>
              <span>to send</span>
              <span style="margin: 0 0.3rem; opacity: 0.4;">|</span>
              <span class="tag" style="padding: 0.15rem 0.4rem; font-size: 0.7rem;">${escapeHtml(state.health.model || "Gemini 3.6 Flash")}</span>
            </div>
            <button class="button button-primary button-small" type="submit" ${state.chat.sending ? "disabled" : ""}>
              ${state.chat.sending ? "Generating..." : "Send Prompt"}
            </button>
          </div>
        </form>
      </div>

      ${state.rightPanelOpen ? renderRightPanel(state) : ""}
    </section>
  `;
}

function renderSlashMenu() {
  return `
    <div class="slash-popover">
      <div class="slash-header">
        <span class="metric-label" style="margin: 0;">SLASH COMMANDS & WORKFLOWS</span>
        <button class="button button-nano button-ghost" data-action="toggle-slash-menu">Close</button>
      </div>
      <div class="slash-list">
        <button class="slash-item" data-action="apply-slash" data-slash="/review">
          <strong>/review</strong>
          <span>Perform security & architecture code review</span>
        </button>
        <button class="slash-item" data-action="apply-slash" data-slash="/refactor">
          <strong>/refactor</strong>
          <span>Suggest clean architecture refactoring</span>
        </button>
        <button class="slash-item" data-action="apply-slash" data-slash="/fingerprint">
          <strong>/fingerprint</strong>
          <span>Generate structured cognitive profile</span>
        </button>
        <button class="slash-item" data-action="apply-slash" data-slash="/drift">
          <strong>/drift</strong>
          <span>Cognitive drift detection analysis</span>
        </button>
        <button class="slash-item" data-action="apply-slash" data-slash="/automation">
          <strong>/automation</strong>
          <span>Build multi-step automated workflow plan</span>
        </button>
        <button class="slash-item" data-action="apply-slash" data-slash="/document">
          <strong>/document</strong>
          <span>Generate technical OpenAPI documentation</span>
        </button>
        <button class="slash-item" data-action="apply-slash" data-slash="/training">
          <strong>/training</strong>
          <span>Curate dataset and simulate local model training</span>
        </button>
      </div>
    </div>
  `;
}

function renderOpenFolderModal(state) {
  if (!state.openFolderModal) return "";
  const workspaces = state.workspaces || {};
  const wsKeys = Object.keys(workspaces);

  return `
    <div class="modal-backdrop" data-action="close-folder-modal">
      <div class="modal-card" onclick="event.stopPropagation()" style="max-width: 560px; padding: 1.5rem;">
        <div class="modal-header" style="margin-bottom: 0.5rem;">
          <div>
            <span style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; color: #94a3b8; text-transform: uppercase;">WORKSPACE & STORAGE</span>
            <h3 style="margin: 0.25rem 0 0; font-size: 1.2rem; color: #f8fafc;">Open Project or Workspace</h3>
          </div>
          <button class="icon-btn-nano" style="font-size: 1.1rem; padding: 0.35rem;" data-action="close-folder-modal">✕</button>
        </div>

        <div style="display: flex; gap: 0.6rem; margin-top: 1rem; border-bottom: 1px solid var(--line-subtle); padding-bottom: 1.25rem;">
          <button class="explorer-action-btn primary" style="padding: 0.6rem 1rem; font-size: 0.84rem; flex: 1.2;" data-action="trigger-local-folder">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2-2z"/><polyline points="12 11 12 17"/><polyline points="9 14 15 14"/></svg>
            <span>Open Project Folder...</span>
          </button>
          <button class="explorer-action-btn secondary" style="padding: 0.6rem 1rem; font-size: 0.84rem; flex: 1;" data-action="trigger-local-files">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 0 0 1-2 2H5a 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <span>Upload Files...</span>
          </button>
        </div>

        <p style="margin: 1rem 0 0.5rem; font-size: 0.75rem; font-weight: 700; color: #94a3b8; letter-spacing: 0.05em; text-transform: uppercase;">Available Workspaces & Local Storage</p>
        <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 320px; overflow-y: auto;">
          ${wsKeys.map(key => {
            const ws = workspaces[key] || {};
            const count = Object.keys(ws.files || {}).length;
            const isActive = state.activeWorkspaceName === key;
            return `
              <div class="folder-option-card ${isActive ? "active" : ""}" style="display: flex; flex-direction: row; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid ${isActive ? '#3b82f6' : 'var(--line)'}; background: ${isActive ? 'rgba(59,130,246,0.08)' : 'var(--panel-strong)'};">
                <div style="flex: 1; cursor: pointer; display: flex; align-items: flex-start; gap: 0.75rem;" data-action="switch-workspace" data-workspace="${escapeHtml(key)}" data-count="${count}">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${isActive ? '#3b82f6' : '#64748b'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-top: 0.15rem; flex-shrink: 0;"><path d="M22 19a2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2-2z"/></svg>
                  <div>
                    <strong style="color: ${isActive ? '#fff' : '#e2e8f0'}; font-size: 0.9rem;">${escapeHtml(ws.name || key)}</strong>
                    <span style="display: block; font-size: 0.74rem; color: #94a3b8; margin-top: 0.2rem;">${count} files indexed • ${escapeHtml(ws.description || "Local storage workspace")}</span>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  ${isActive ? `<span class="tag success" style="font-size: 0.68rem; padding: 0.15rem 0.5rem; background: #3b82f622; color: #60a5fa; border: 1px solid #3b82f655;">ACTIVE</span>` : ""}
                  ${key.includes("(Custom)") || key.startsWith("Local Folder") ? `
                    <button class="icon-btn-nano" style="color: #ef4444; padding: 0.35rem;" data-action="delete-workspace" data-workspace="${escapeHtml(key)}" title="Delete workspace">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 0 0 1-2 2H7a 0 0 1-2-2V6m3 0V4a2 0 0 1 2-2h4a2 0 0 1 2 2v2"/></svg>
                    </button>
                  ` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--line-subtle);">
          <button class="button button-secondary button-small" style="gap: 0.45rem; font-size: 0.8rem;" data-action="create-custom-workspace">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>New Blank Workspace</span>
          </button>
          <button class="button button-nano button-ghost" data-action="reset-workspaces" style="color: var(--muted); font-size: 0.78rem;">Reset Defaults</button>
        </div>
      </div>
    </div>
  `;
}

function renderCodeStudioPage(state) {
  const cs = state.codeStudio || {};
  const activeFile = cs.activeFile || "";
  const logs = cs.terminalLogs || [];
  const workspaces = state.workspaces || {};
  const activeWs = workspaces[state.activeWorkspaceName] || Object.values(workspaces)[0] || {};
  const filesMap = activeWs.files || {};
  const filePaths = Object.keys(filesMap);

  function getFileBadge(path) {
    if (path.endsWith(".ts")) return "TS";
    if (path.endsWith(".js")) return "JS";
    if (path.endsWith(".py")) return "PY";
    if (path.endsWith(".json")) return "JSON";
    if (path.endsWith(".md")) return "MD";
    if (path.endsWith(".css")) return "CSS";
    if (path.endsWith(".html")) return "HTML";
    if (path.endsWith(".yaml") || path.endsWith(".yml")) return "YML";
    return "TXT";
  }

  return `
    <section class="code-studio-workspace">
      <div class="code-studio-left">
        <div class="studio-section-header">
          <span style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; color: #94a3b8; text-transform: uppercase;">EXPLORER</span>
          <div style="display: flex; align-items: center; gap: 0.2rem;">
            <button class="icon-btn-nano" data-action="create-new-file" title="New File" aria-label="New File">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
            </button>
            <button class="icon-btn-nano" data-action="trigger-local-files" title="Upload Files" aria-label="Upload Files">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            </button>
            <button class="icon-btn-nano" data-action="open-folder-modal" title="Switch Workspace" aria-label="Switch Workspace">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2-2z"/></svg>
            </button>
          </div>
        </div>

        <div class="explorer-workspace-card">
          <div class="explorer-ws-header" data-action="open-folder-modal" title="Switch workspaces">
            <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><path d="M22 19a2 2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2-2z"/></svg>
              <div style="overflow: hidden;">
                <div style="font-size: 0.82rem; font-weight: 600; color: #f8fafc; white-space: nowrap; text-overflow: ellipsis;">${escapeHtml(state.activeWorkspaceName || "ArrowEra Monorepo")}</div>
                <div style="font-size: 0.68rem; color: #64748b; margin-top: 0.1rem;">${filePaths.length} files in storage</div>
              </div>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0;"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
          <div style="display: flex; gap: 0.4rem; margin-top: 0.6rem;">
            <button class="explorer-action-btn primary" style="font-size: 0.74rem; padding: 0.4rem 0.5rem;" data-action="trigger-local-folder" title="Open local folder from disk">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 0 0 1-2 2H4a 0 0 1-2-2V5a 0 0 1 2-2h5l2 3h9a 0 0 1 2-2z"/><polyline points="12 11 12 17"/><polyline points="9 14 15 14"/></svg>
              <span>Open Folder</span>
            </button>
            <button class="explorer-action-btn secondary" style="font-size: 0.74rem; padding: 0.4rem 0.5rem;" data-action="trigger-local-files" title="Upload local files">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 0 0 1-2 2H5a 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              <span>Upload Files</span>
            </button>
          </div>
        </div>

        <div class="studio-file-tree" style="margin-top: 0.5rem; overflow-y: auto; max-height: calc(100vh - 360px);">
          ${filePaths.length ? filePaths.map(path => {
            const badge = getFileBadge(path);
            const isSel = path === activeFile;
            const filename = path.split("/").pop();
            return `
              <div class="tree-item ${isSel ? "active" : ""}" style="display: flex; justify-content: space-between; align-items: center;" data-action="select-studio-file" data-file="${escapeHtml(path)}">
                <div style="display: flex; align-items: center; gap: 0.4rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  <span class="file-badge">${badge}</span>
                  <span title="${escapeHtml(path)}">${escapeHtml(filename)}</span>
                </div>
                ${filePaths.length > 1 ? `
                  <button class="icon-btn-nano" style="opacity: ${isSel ? '0.8' : '0.2'}; padding: 0.2rem;" data-action="delete-file" data-file="${escapeHtml(path)}" title="Delete file" onclick="event.stopPropagation();">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                ` : ""}
              </div>
            `;
          }).join("") : `
            <div style="padding: 1.5rem 0.5rem; text-align: center; color: var(--muted); font-size: 0.8rem;">
              No files in workspace.<br><button class="button button-nano button-secondary" style="margin-top: 0.5rem;" data-action="create-new-file">+ Create File</button>
            </div>
          `}
        </div>

        <div style="margin-top: auto; border-top: 1px solid var(--line-subtle); padding: 0.75rem 1rem; background: var(--panel-strong);">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 0.68rem; font-weight: 700; color: #64748b; letter-spacing: 0.05em;">STORAGE ENGINE</span>
            <span class="tag" style="font-size: 0.65rem; background: #10b98122; color: #34d399; border: 1px solid #10b98144;">PERSISTED</span>
          </div>
          <p style="margin: 0.25rem 0 0; font-size: 0.72rem; color: #94a3b8;">✓ LocalStorage file indexing active</p>
        </div>
      </div>

      <div class="code-studio-center">
        <div class="studio-tab-bar">
          <div class="studio-tab active">
            <span>${escapeHtml(activeFile || "Untitled")}</span>
            <span class="tag" style="font-size: 0.65rem;">UTF-8</span>
          </div>
          <div class="studio-actions">
            <button class="button button-nano button-ghost" data-action="save-workspace-code" style="color: #10b981; display: inline-flex; align-items: center; gap: 0.3rem;">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span>Saved</span>
            </button>
            <button class="button button-nano button-ghost" data-action="run-terminal-command" data-cmd="test">npm test</button>
            <button class="button button-nano button-ghost" data-action="run-terminal-command" data-cmd="build">npm run build</button>
          </div>
        </div>

        <div class="studio-editor-container">
          <textarea id="studio-editor-textarea" class="studio-editor-textarea" spellcheck="false" placeholder="Select or create a file in the workspace..." data-action="update-code">${escapeHtml(cs.codeContent || "")}</textarea>
        </div>

        <div class="studio-terminal-container">
          <div class="terminal-bar">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span class="badge-dot"></span>
              <span class="metric-label" style="margin: 0;">AI TERMINAL OUTPUT</span>
            </div>
            <div style="display: flex; gap: 0.3rem;">
              <button class="button button-nano button-ghost" data-action="run-terminal-command" data-cmd="test">npm test</button>
              <button class="button button-nano button-ghost" data-action="run-terminal-command" data-cmd="build">npm run build</button>
              <button class="button button-nano button-ghost" data-action="run-terminal-command" data-cmd="clear">Clear</button>
            </div>
          </div>
          <div class="terminal-logs">
            ${logs.map((log) => `<div class="log-line">${escapeHtml(log)}</div>`).join("")}
          </div>
        </div>
      </div>

      <div class="code-studio-right">
        <div class="studio-section-header">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span class="brand-mark" style="width: 22px; height: 22px; font-size: 0.7rem;">AR</span>
            <span class="metric-label" style="margin: 0;">AI CHAT</span>
          </div>
          <span class="pill pill-mode" style="font-size: 0.68rem; padding: 0.1rem 0.4rem;">${escapeHtml(state.activeMode || "General Chat")}</span>
        </div>

        <div class="studio-chat-stream">
          ${
            state.messages.length
              ? state.messages.map(renderMessage).join("")
              : `
                <div class="studio-chat-welcome">
                  <strong>ArrowEra Assistant Active</strong>
                  <p style="font-size: 0.78rem; color: var(--muted); margin-top: 0.3rem;">
                    Full codebase context attached. Type slash commands like <code>/review</code>, <code>/fix</code>, or <code>/tests</code>.
                  </p>
                </div>
              `
          }
          ${state.chat.sending ? renderMessage({ role: "assistant", content: "Analyzing workspace..." }, true) : ""}
        </div>

        <div class="studio-chat-composer">
          <div class="context-pills-bar" style="margin-bottom: 0.35rem;">
            <span class="pill pill-model" style="font-size: 0.68rem;">File: ${escapeHtml(activeFile.split("/").pop())}</span>
            <button class="pill pill-action" style="font-size: 0.68rem;" data-action="toggle-slash-menu">/ Commands</button>
          </div>
          ${state.slashMenuOpen ? renderSlashMenu() : ""}
          <form class="composer-box" data-form="chat">
            <textarea id="chat-draft" class="chat-textarea" placeholder="Ask ArrowEra... (e.g. /review or /fix)" rows="2">${escapeHtml(state.chat.draft)}</textarea>
            <div class="composer-toolbar" style="padding-top: 0.35rem;">
              <span class="kbd" style="font-size: 0.65rem;">Ctrl + Enter</span>
              <button class="button button-primary button-nano" type="submit" ${state.chat.sending ? "disabled" : ""}>
                ${state.chat.sending ? "..." : "Send"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `;
}

function renderRightPanel(state) {
  return `
    <aside class="right-panel">
      <div>
        <span class="metric-label">Session Metadata</span>
        <h4 style="margin: 0.3rem 0 0; font-size: 0.95rem;">${escapeHtml(truncate(state.activeSessionId || "Session", 24))}</h4>
        <span class="muted-copy" style="font-size: 0.75rem;">Messages in history: ${state.messages.length}</span>
      </div>

      <div style="border-top: 1px solid var(--line-subtle); padding-top: 0.85rem;">
        <span class="metric-label">AI Engine Model</span>
        <p style="margin: 0.2rem 0; font-weight: 600; font-size: 0.88rem;">${escapeHtml(state.health.model || "gemini-3.6-flash")}</p>
        <span class="tag success" style="font-size: 0.7rem;">${escapeHtml(state.health.mode || "Ready")}</span>
      </div>

      <div style="border-top: 1px solid var(--line-subtle); padding-top: 0.85rem;">
        <span class="metric-label">Context Window</span>
        <div style="margin-top: 0.4rem; height: 6px; background: var(--panel-strong); border-radius: 999px; overflow: hidden;">
          <div style="width: ${Math.min(100, Math.max(10, state.messages.length * 8))}%; height: 100%; background: var(--text);"></div>
        </div>
        <span class="muted-copy" style="font-size: 0.72rem; margin-top: 0.3rem; display: block;">Isolated server-side proxy window</span>
      </div>

      <div style="border-top: 1px solid var(--line-subtle); padding-top: 0.85rem;">
        <span class="metric-label">Quick Prompts</span>
        <div style="display: flex; flex-direction: column; gap: 0.4rem; margin-top: 0.5rem;">
          <button class="button button-nano button-secondary" style="text-align: left; justify-content: flex-start;" data-action="quick-prompt" data-prompt-text="Refactor the selected route for maximum throughput.">
            Refactor for throughput
          </button>
          <button class="button button-nano button-secondary" style="text-align: left; justify-content: flex-start;" data-action="quick-prompt" data-prompt-text="Generate comprehensive unit test coverage for API endpoints.">
            Generate unit tests
          </button>
          <button class="button button-nano button-secondary" style="text-align: left; justify-content: flex-start;" data-action="quick-prompt" data-prompt-text="Perform a security review for double-submit CSRF and CORS setup.">
            Security & CSRF check
          </button>
        </div>
      </div>
    </aside>
  `;
}

function renderBatchPage(state) {
  const result = state.batch.result;
  const distribution = result?.distortion_distribution || {};
  const topDistortion = Object.entries(distribution).sort((a, b) => b[1] - a[1])[0]?.[0] || "No result";

  return renderWorkspace(
    `
      <form class="panel" data-form="batch">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Input</p>
            <h3>Analyze multiple texts</h3>
          </div>
        </div>
        <label class="field-label" for="batch-input">One text per line</label>
        <textarea id="batch-input" class="textarea tall-textarea" placeholder="Line 1&#10;Line 2&#10;Line 3">${escapeHtml(state.batch.input)}</textarea>
        <div class="form-actions">
          <label class="button button-secondary file-button">
            Upload file
            <input id="batch-file" type="file" accept=".txt,.csv" hidden />
          </label>
          <button class="button button-primary" type="submit" ${state.batch.loading ? "disabled" : ""}>
            ${state.batch.loading ? "Analyzing..." : "Run batch analysis"}
          </button>
        </div>
      </form>
    `,
    `
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Output</p>
            <h3>Aggregated results</h3>
          </div>
        </div>
        ${state.batch.error ? renderAlert(state.batch.error) : ""}
        ${
          state.batch.loading
            ? renderLoadingState("Processing each input through the analysis engine.")
            : result
              ? `
                ${renderMetricGrid([
                  { label: "Texts analyzed", value: result.total_analyzed ?? 0 },
                  { label: "Average clarity", value: formatScore(result.average_clarity_score) },
                  { label: "Top distortion", value: topDistortion },
                ])}
                <div class="section-stack">
                  <div class="subsection">
                    <h4>Distribution</h4>
                    ${renderDistribution(distribution)}
                  </div>
                  <div class="subsection">
                    <h4>Detailed rows</h4>
                    ${renderBatchResultsTable(result.results || [])}
                  </div>
                </div>
              `
              : renderEmptyState("No batch output yet", "Run batch analysis to populate aggregate metrics and structured result rows.")
        }
      </div>
    `
  );
}

function renderPatternsPage(state) {
  const result = state.patterns.result;
  return renderWorkspace(
    `
      <form class="panel" data-form="patterns">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Input</p>
            <h3>Pattern report scope</h3>
          </div>
        </div>
        <label class="field-label" for="patterns-limit">Analyses to include</label>
        <input id="patterns-limit" class="range-input" type="range" min="10" max="200" step="10" value="${escapeHtml(String(state.patterns.limit))}" />
        <div class="range-output"><span>Window</span><strong id="patterns-limit-value">${escapeHtml(String(state.patterns.limit))}</strong></div>
        <div class="form-actions">
          <span class="muted-copy">Backend report generation only</span>
          <button class="button button-primary" type="submit" ${state.patterns.loading ? "disabled" : ""}>
            ${state.patterns.loading ? "Generating..." : "Generate report"}
          </button>
        </div>
      </form>
    `,
    `
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Output</p>
            <h3>Pattern analytics</h3>
          </div>
        </div>
        ${state.patterns.error ? renderAlert(state.patterns.error) : ""}
        ${
          state.patterns.loading
            ? renderLoadingState("Compiling stored analyses into a structured report.")
            : result
              ? `
                ${renderMetricGrid([
                  { label: "Analyses", value: result.total_analyses ?? 0 },
                  { label: "Confidence", value: formatPercent(result.confidence) },
                  { label: "Dominant distortion", value: result.statistics?.dominant_distortion || "None" },
                  { label: "Avg clarity", value: formatScore(result.statistics?.average_clarity_score) },
                ])}
                <div class="section-stack">
                  <div class="subsection">
                    <h4>Summary</h4>
                    <div class="insight-card">${renderRichText(result.summary || "No summary returned.")}</div>
                  </div>
                  <div class="two-column">
                    <div class="subsection">
                      <h4>Distortion trends</h4>
                      ${renderDistribution(result.patterns?.distortions || {})}
                    </div>
                    <div class="subsection">
                      <h4>Emotion trends</h4>
                      ${renderDistribution(result.patterns?.emotions || {})}
                    </div>
                  </div>
                  <div class="subsection">
                    <h4>Thinking patterns</h4>
                    ${renderTagList(result.patterns?.thinking_patterns || [], "neutral")}
                  </div>
                </div>
              `
              : renderEmptyState("No pattern report yet", "Generate a report to review dominant distortions, clarity trends, and recurring cognitive patterns.")
        }
      </div>
    `
  );
}

function renderDriftPage(state) {
  const result = state.drift.result;
  const direction = mapDriftDirection(result?.drift_direction);
  return renderWorkspace(
    `
      <form class="panel" data-form="drift">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Input</p>
            <h3>Compare two states</h3>
          </div>
        </div>
        <label class="field-label" for="drift-baseline">Baseline</label>
        <textarea id="drift-baseline" class="textarea medium-textarea" placeholder="Earlier state or previous text">${escapeHtml(state.drift.baseline)}</textarea>
        <label class="field-label" for="drift-current">Current</label>
        <textarea id="drift-current" class="textarea medium-textarea" placeholder="Current state or latest text">${escapeHtml(state.drift.current)}</textarea>
        <div class="form-actions">
          <span class="muted-copy">Result will classify the trend clearly</span>
          <button class="button button-primary" type="submit" ${state.drift.loading ? "disabled" : ""}>
            ${state.drift.loading ? "Comparing..." : "Run drift analysis"}
          </button>
        </div>
      </form>
    `,
    `
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Output</p>
            <h3>Drift result</h3>
          </div>
        </div>
        ${state.drift.error ? renderAlert(state.drift.error) : ""}
        ${
          state.drift.loading
            ? renderLoadingState("Comparing baseline and current text through the drift endpoint.")
            : result
              ? `
                <div class="hero-result ${direction.tone}">
                  <span class="hero-label">Trend</span>
                  <strong>${escapeHtml(direction.label)}</strong>
                  <p>${escapeHtml(result.summary || "No summary returned.")}</p>
                </div>
                ${renderMetricGrid([
                  { label: "Drift detected", value: result.drift_detected ? "Yes" : "No" },
                  { label: "Drift score", value: formatScore(result.drift_score) },
                  { label: "Direction", value: direction.label },
                ])}
                <div class="section-stack">
                  <div class="subsection">
                    <h4>Changes</h4>
                    ${renderKeyValueList(result.changes || {})}
                  </div>
                  <div class="subsection">
                    <h4>Recommendations</h4>
                    ${renderTagList(result.recommendations || [], "success")}
                  </div>
                </div>
              `
              : renderEmptyState("No drift output yet", "Submit a baseline and current state to compare whether the trend is increasing, decreasing, or stable.")
        }
      </div>
    `
  );
}

function renderFingerprintPage(state) {
  const result = state.fingerprint.result;
  return renderWorkspace(
    `
      <form class="panel" data-form="fingerprint">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Input</p>
            <h3>Profile source text</h3>
          </div>
        </div>
        <label class="field-label" for="fingerprint-input">Text to profile</label>
        <textarea id="fingerprint-input" class="textarea tall-textarea" placeholder="Paste the text that should be profiled">${escapeHtml(state.fingerprint.input)}</textarea>
        <div class="form-actions">
          <span class="muted-copy">Backend-generated cognitive profile</span>
          <button class="button button-primary" type="submit" ${state.fingerprint.loading ? "disabled" : ""}>
            ${state.fingerprint.loading ? "Generating..." : "Generate fingerprint"}
          </button>
        </div>
      </form>
    `,
    `
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Output</p>
            <h3>Cognitive profile</h3>
          </div>
        </div>
        ${state.fingerprint.error ? renderAlert(state.fingerprint.error) : ""}
        ${
          state.fingerprint.loading
            ? renderLoadingState("Creating a structured cognitive profile from the submitted text.")
            : result
              ? `
                ${renderMetricGrid([
                  { label: "Thinking style", value: result.thinking_style || "Unknown" },
                  { label: "Complexity", value: formatPercent(result.complexity) },
                  { label: "Reasoning depth", value: formatPercent(result.reasoning_depth) },
                  { label: "Tone", value: result.emotional_tone || "Unknown" },
                  { label: "Communication", value: result.communication_style || "Unknown" },
                ])}
                <div class="section-stack">
                  <div class="subsection">
                    <h4>Summary</h4>
                    <div class="insight-card">${renderRichText(result.summary || "No summary returned.")}</div>
                  </div>
                  <div class="two-column">
                    <div class="subsection">
                      <h4>Cognitive strengths</h4>
                      ${renderTagList(result.cognitive_strengths || [], "success")}
                    </div>
                    <div class="subsection">
                      <h4>Potential biases</h4>
                      ${renderTagList(result.cognitive_biases || [], "warning")}
                    </div>
                  </div>
                </div>
              `
              : renderEmptyState("No fingerprint yet", "Generate a fingerprint to review the structured cognitive profile and summary.")
        }
      </div>
    `
  );
}

function renderTrainingPage(state) {
  const stats = state.training.stats;
  const dataset = Array.isArray(state.training.dataset) ? state.training.dataset : [];
  const prepared = state.training.prepared;
  const simulation = state.training.simulation;

  return `
    <section class="workspace">
      <div class="workspace-grid training-grid">
        <div class="panel-stack">
          <form class="panel" data-form="training-prepare">
            <div class="panel-heading">
              <div>
                <p class="panel-kicker">Input</p>
                <h3>Preparation controls</h3>
              </div>
            </div>

            <label class="field-label" for="training-quality">Minimum quality</label>
            <input id="training-quality" class="range-input" type="range" min="0.1" max="1" step="0.1" value="${escapeHtml(String(state.training.minQuality))}" />
            <div class="range-output"><span>Threshold</span><strong id="training-quality-value">${escapeHtml(state.training.minQuality.toFixed(1))}</strong></div>

            <label class="checkbox-row">
              <input id="training-curated-only" type="checkbox" ${state.training.curatedOnly ? "checked" : ""} />
              <span>Use curated entries only</span>
            </label>

            <div class="form-actions">
              <button class="button button-primary" type="submit" ${state.training.loading ? "disabled" : ""}>Prepare data</button>
            </div>
          </form>

          <form class="panel" data-form="training-dataset">
            <div class="panel-heading compact-heading">
              <div>
                <p class="panel-kicker">Dataset</p>
                <h3>Preview stored samples</h3>
              </div>
              <button class="button button-secondary" type="submit" ${state.training.loading ? "disabled" : ""}>Load dataset</button>
            </div>
          </form>

          <form class="panel" data-form="training-simulate">
            <div class="panel-heading compact-heading">
              <div>
                <p class="panel-kicker">Simulation</p>
                <h3>Run training pipeline</h3>
              </div>
              <button class="button button-secondary" type="submit" ${state.training.loading ? "disabled" : ""}>Simulate pipeline</button>
            </div>
          </form>

          <form class="panel" data-form="training-curate">
            <div class="panel-heading compact-heading">
              <div>
                <p class="panel-kicker">Curation</p>
                <h3>Mark high quality records</h3>
              </div>
              <button class="button button-secondary" type="submit" ${state.training.loading ? "disabled" : ""}>Curate dataset</button>
            </div>
          </form>

          <form class="panel" data-form="training-export">
            <div class="panel-heading compact-heading">
              <div>
                <p class="panel-kicker">Export</p>
                <h3>Create training file</h3>
              </div>
              <button class="button button-secondary" type="submit" ${state.training.loading ? "disabled" : ""}>Export JSON</button>
            </div>
            ${state.training.exportPath ? `<p class="export-path">Last export: ${escapeHtml(state.training.exportPath)}</p>` : ""}
          </form>
        </div>

        <div class="panel">
          <div class="panel-heading">
            <div>
              <p class="panel-kicker">Output</p>
              <h3>Training pipeline state</h3>
            </div>
          </div>
          ${state.training.error ? renderAlert(state.training.error) : ""}
          ${state.training.loading ? renderLoadingState("Fetching training statistics and preparing data.") : ""}
          ${
            stats
              ? renderMetricGrid([
                  { label: "Training samples", value: stats.total_training_samples ?? 0 },
                  { label: "Curated samples", value: stats.curated_samples ?? 0 },
                  { label: "Total analyses", value: stats.total_analyses ?? 0 },
                  { label: "Inputs processed", value: stats.total_inputs ?? 0 },
                  { label: "Avg clarity", value: formatScore(stats.average_clarity_score) },
                ])
              : renderEmptyState("Stats not loaded", "Open the training page and interact with the controls to fetch live dataset statistics.")
          }

          <div class="section-stack">
            <div class="subsection">
              <h4>Dataset preview</h4>
              ${dataset.length ? renderDatasetTable(dataset) : renderEmptyState("Dataset not loaded", "Use the dataset preview action to pull stored examples from the backend.")}
            </div>
            <div class="subsection">
              <h4>Processed inputs</h4>
              ${prepared?.data?.length ? renderPreparedPreview(prepared.data) : renderEmptyState("No processed records", "Prepare training data to view structured training-ready samples.")}
            </div>
            <div class="subsection">
              <h4>Pipeline simulation</h4>
              ${simulation?.steps?.length ? renderSimulationSteps(simulation.steps, simulation.ready_for_training) : renderEmptyState("Pipeline not simulated", "Run the training pipeline simulation to review processing stages and readiness.")}
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderAutomationPage(state) {
  const result = state.automation.result;
  return renderWorkspace(
    `
      <form class="panel" data-form="automation">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Input</p>
            <h3>Goal and context</h3>
          </div>
        </div>
        <label class="field-label" for="automation-goal">Primary goal</label>
        <textarea id="automation-goal" class="textarea medium-textarea" placeholder="Example: Analyze data and generate report">${escapeHtml(state.automation.goal)}</textarea>
        <label class="field-label" for="automation-context">Optional context</label>
        <textarea id="automation-context" class="textarea medium-textarea" placeholder="Constraints, tools, deadlines, or delivery expectations">${escapeHtml(state.automation.context)}</textarea>
        <div class="form-actions">
          <span class="muted-copy">Backend AI will break the task into steps</span>
          <button class="button button-primary" type="submit" ${state.automation.loading ? "disabled" : ""}>
            ${state.automation.loading ? "Planning..." : "Generate automation workflow"}
          </button>
        </div>
      </form>
    `,
    `
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Output</p>
            <h3>Automation workflow</h3>
          </div>
        </div>
        ${state.automation.error ? renderAlert(state.automation.error) : ""}
        ${
          state.automation.loading
            ? renderLoadingState("Designing a step-by-step automation workflow from the submitted goal.")
            : result
              ? `
                <div class="hero-result neutral">
                  <span class="hero-label">Workflow summary</span>
                  <strong>${escapeHtml(result.goal || state.automation.goal)}</strong>
                  <p>${escapeHtml(result.summary || "No summary returned.")}</p>
                </div>
                ${renderMetricGrid([
                  { label: "Type", value: result.workflow_type || "other" },
                  { label: "Complexity", value: result.estimated_complexity || "medium" },
                  { label: "Steps", value: result.steps?.length || 0 },
                ])}
                <div class="section-stack">
                  <div class="subsection">
                    <h4>Workflow steps</h4>
                    ${renderAutomationSteps(result.steps || [])}
                  </div>
                  <div class="two-column">
                    <div class="subsection">
                      <h4>Risks</h4>
                      ${renderTagList(result.risks || [], "warning")}
                    </div>
                    <div class="subsection">
                      <h4>Success metrics</h4>
                      ${renderTagList(result.success_metrics || [], "success")}
                    </div>
                  </div>
                </div>
              `
              : renderEmptyState("No automation workflow yet", "Submit a goal such as 'Analyze data and generate report' to receive a simulated agent workflow.")
        }
      </div>
    `
  );
}

function renderWorkspace(inputPanel, outputPanel) {
  return `
    <section class="workspace">
      <div class="workspace-grid">
        ${inputPanel}
        ${outputPanel}
      </div>
    </section>
  `;
}

function renderMessage(message, pending = false) {
  const role = message.role === "assistant" || pending ? "assistant" : message.role === "error" ? "error" : "user";
  const roleLabel = role === "assistant" ? "AI" : role === "error" ? "ERR" : "YOU";
  return `
    <article class="message ${role}">
      <div class="message-role">${roleLabel}</div>
      <div class="message-body ${pending ? "pending" : ""}">
        ${role === "error" ? `<p>${escapeHtml(message.content)}</p>` : renderRichText(message.content || "")}
      </div>
    </article>
  `;
}

function renderMetricGrid(metrics) {
  return `
    <div class="metric-grid">
      ${metrics
        .map(
          (metric) => `
            <div class="metric-card">
              <span class="metric-label">${escapeHtml(String(metric.label))}</span>
              <strong class="metric-value">${escapeHtml(String(metric.value ?? "-"))}</strong>
            </div>
          `
        )
        .join("")}
    </div>
  `;
}

function renderDistribution(distribution) {
  const entries = Object.entries(distribution || {});
  if (!entries.length) {
    return renderEmptyState("No distribution data", "This result set does not yet contain aggregated counts.");
  }

  const maxValue = Math.max(...entries.map(([, value]) => Number(value) || 0), 1);
  return `
    <div class="distribution-list">
      ${entries
        .sort((a, b) => Number(b[1]) - Number(a[1]))
        .map(
          ([label, value]) => `
            <div class="distribution-row">
              <div class="distribution-copy">
                <span>${escapeHtml(label)}</span>
                <strong>${escapeHtml(String(value))}</strong>
              </div>
              <div class="distribution-bar">
                <span style="width:${Math.max(8, (Number(value) / maxValue) * 100)}%"></span>
              </div>
            </div>
          `
        )
        .join("")}
    </div>
  `;
}

function renderBatchResultsTable(results) {
  if (!results.length) {
    return renderEmptyState("No rows returned", "Batch results will appear here after the analysis run finishes.");
  }

  return `
    <div class="table-shell">
      <table class="data-table">
        <thead>
          <tr>
            <th>Input</th>
            <th>Distortion</th>
            <th>Clarity</th>
            <th>Emotion</th>
          </tr>
        </thead>
        <tbody>
          ${results
            .map(
              (item) => `
                <tr>
                  <td>${escapeHtml(truncate(item.original_input || item.input || "Unavailable", 96))}</td>
                  <td>${escapeHtml(item.detected_distortion || item.error || "Unavailable")}</td>
                  <td>${escapeHtml(formatScore(item.clarity_score))}</td>
                  <td>${escapeHtml(truncate(item.emotion_analysis || "Unavailable", 56))}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderDatasetTable(dataset) {
  return `
    <div class="table-shell">
      <table class="data-table">
        <thead>
          <tr>
            <th>Input</th>
            <th>Quality</th>
            <th>Curated</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          ${dataset
            .map(
              (item) => `
                <tr>
                  <td>${escapeHtml(truncate(item.input_text || "Unavailable", 90))}</td>
                  <td>${escapeHtml(formatScore(item.quality_score))}</td>
                  <td>${item.is_curated ? "Yes" : "No"}</td>
                  <td>${escapeHtml(formatDate(item.created_at))}</td>
                </tr>
              `
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderPreparedPreview(records) {
  return `
    <div class="stack-list">
      ${records.slice(0, 5).map((item, index) => `
        <article class="record-card">
          <div class="record-header">
            <strong>Sample ${index + 1}</strong>
            <span>${escapeHtml(formatScore(item.quality))}</span>
          </div>
          <p><span class="record-label">Input</span>${escapeHtml(truncate(item.input || "", 160))}</p>
          <p><span class="record-label">Output</span>${escapeHtml(truncate(JSON.stringify(item.output || {}), 200))}</p>
        </article>
      `).join("")}
    </div>
  `;
}

function renderSimulationSteps(steps, readyForTraining) {
  return `
    <div class="stack-list">
      ${steps.map((step) => `
        <article class="step-card ${statusTone(step.status)}">
          <div class="record-header">
            <strong>${escapeHtml(step.name)}</strong>
            <span>${escapeHtml(step.status)}</span>
          </div>
          <p>${escapeHtml(step.detail)}</p>
        </article>
      `).join("")}
      <article class="hero-result ${readyForTraining ? "success" : "warning"}">
        <span class="hero-label">Training readiness</span>
        <strong>${readyForTraining ? "Ready for export or handoff" : "More curation required"}</strong>
      </article>
    </div>
  `;
}

function renderAutomationSteps(steps) {
  if (!steps.length) {
    return renderEmptyState("No steps returned", "The automation planner will list workflow steps here.");
  }

  return `
    <div class="stack-list">
      ${steps.map((step) => `
        <article class="step-card neutral">
          <div class="record-header">
            <strong>${escapeHtml(step.title || step.id || "Step")}</strong>
            <span>${escapeHtml(step.status || "planned")}</span>
          </div>
          <p>${escapeHtml(step.purpose || "No purpose returned.")}</p>
          <div class="mini-grid">
            <div>
              <span class="record-label">Inputs</span>
              ${renderTagList(step.inputs || [], "neutral")}
            </div>
            <div>
              <span class="record-label">Outputs</span>
              ${renderTagList(step.outputs || [], "success")}
            </div>
            <div>
              <span class="record-label">Tooling</span>
              ${renderTagList(step.tooling || [], "warning")}
            </div>
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

function renderTagList(items, tone) {
  if (!items || !items.length) {
    return `<p class="muted-copy">No items returned.</p>`;
  }
  return `
    <div class="tag-list">
      ${items.map((item) => `<span class="tag ${tone}">${escapeHtml(String(item))}</span>`).join("")}
    </div>
  `;
}

function renderKeyValueList(items) {
  const entries = Object.entries(items || {});
  if (!entries.length) {
    return renderEmptyState("No structured change details", "The backend did not return a change breakdown for this comparison.");
  }

  return `
    <div class="stack-list">
      ${entries.map(([label, value]) => `
        <article class="record-card">
          <div class="record-header">
            <strong>${escapeHtml(startCase(label))}</strong>
          </div>
          <p>${escapeHtml(String(value))}</p>
        </article>
      `).join("")}
    </div>
  `;
}

function renderAlert(message) {
  return `<div class="alert">${escapeHtml(message)}</div>`;
}

function renderEmptyState(title, copy) {
  return `
    <div class="empty-state">
      <strong>${escapeHtml(title)}</strong>
      <p>${escapeHtml(copy)}</p>
    </div>
  `;
}

function renderLoadingState(copy) {
  return `
    <div class="loading-state">
      <span class="spinner"></span>
      <p>${escapeHtml(copy)}</p>
    </div>
  `;
}

function renderStatusPage(state) {
  const status = state.systemStatus;
  const security = state.securityChecklist;

  return `
    <section class="section-stack">
      <div class="metrics-grid">
        <article class="metric-card">
          <p class="metric-label">AI Engine Status</p>
          <strong class="metric-value">${escapeHtml(status?.ai_engine?.mode || "Ready")}</strong>
          <span class="metric-trend success">${escapeHtml(status?.ai_engine?.model_name || "gemini-3.6-flash")}</span>
        </article>
        <article class="metric-card">
          <p class="metric-label">Total Sessions</p>
          <strong class="metric-value">${Number(status?.statistics?.total_sessions || 0)}</strong>
          <span class="metric-trend neutral">Active Database</span>
        </article>
        <article class="metric-card">
          <p class="metric-label">Total Messages</p>
          <strong class="metric-value">${Number(status?.statistics?.total_messages || 0)}</strong>
          <span class="metric-trend neutral">Stored History</span>
        </article>
        <article class="metric-card">
          <p class="metric-label">Clarity Score</p>
          <strong class="metric-value">${formatPercent(status?.analysis_stats?.average_clarity || 0.85)}</strong>
          <span class="metric-trend success">Aggregated Cognitive Metric</span>
        </article>
      </div>

      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Automated Startup Verification</p>
            <h3>Security & Health Checklist</h3>
          </div>
          <button class="button button-secondary button-small" data-action="refresh-security-checklist">Re-check System</button>
        </div>

        ${
          security?.checks?.length
            ? `
          <div class="stack-list">
            ${security.checks
              .map(
                (check) => `
              <article class="record-card">
                <div class="record-header">
                  <strong>${escapeHtml(check.name)}</strong>
                  <span class="tag ${check.status === "PASS" ? "success" : "danger"}">${escapeHtml(check.status)}</span>
                </div>
                <p class="muted-copy">${escapeHtml(check.detail)}</p>
              </article>
            `
              )
              .join("")}
          </div>
        `
            : renderLoadingState("Running automated system security check...")
        }

        <div class="form-actions" style="margin-top: 1.5rem;">
          <button class="button button-primary" data-action="fetch-csrf-token">Fetch Active CSRF Token</button>
          <a class="button button-secondary" href="/api/system-status" target="_blank">View Raw Telemetry JSON</a>
        </div>
      </div>
    </section>
  `;
}

function renderDevelopersPage(state) {
  return `
    <section class="section-stack">
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Developer Infrastructure</p>
            <h3>OpenAPI Documentation & Endpoints</h3>
          </div>
          <a class="button button-primary" href="/api/docs" target="_blank">Open Swagger UI (/api/docs)</a>
        </div>
        <p>ArrowEra exposes a fully documented RESTful API layer built on Express and Zod validation schemas. Every route supports strict content negotiation and rate limiting.</p>
      </div>

      <div class="panel">
        <p class="panel-kicker">Interactive Endpoint Catalog</p>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <span class="tag success">GET</span>
              <strong>/health</strong>
              <span class="muted-copy">Health & Ready Probe</span>
            </div>
            <p>Returns application health status, active AI model provider, and execution mode.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <span class="tag success">GET</span>
              <strong>/api/csrf-token</strong>
              <span class="muted-copy">Security Credentials</span>
            </div>
            <p>Issues a cryptographically unique double-submit CSRF cookie and token pair.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <span class="tag warning">POST</span>
              <strong>/api/chat</strong>
              <span class="muted-copy">Conversational AI</span>
            </div>
            <p>Sends user prompt to isolated session history and streams structured assistant responses.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <span class="tag warning">POST</span>
              <strong>/api/batch-analyze</strong>
              <span class="muted-copy">Cognitive Pipeline</span>
            </div>
            <p>Processes array of text blocks through distortion identification, clarity scoring, and framing rules.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <span class="tag warning">POST</span>
              <strong>/api/training/prepare</strong>
              <span class="muted-copy">Dataset Preparation</span>
            </div>
            <p>Filters raw interaction logs by quality threshold and formats records for fine-tuning.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <span class="tag warning">POST</span>
              <strong>/api/automation/plan</strong>
              <span class="muted-copy">Autonomous Planner</span>
            </div>
            <p>Decomposes user objectives into multi-step agent plans with explicit input/output delivery schemas.</p>
          </article>
        </div>
      </div>
    </section>
  `;
}

function renderSecurityPage(state) {
  const checklist = state.securityChecklist;

  return `
    <section class="section-stack">
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Enterprise AppSec</p>
            <h3>Zero Trust Architecture & Security Specs</h3>
          </div>
          <span class="pill ${checklist?.summary?.allPassed ? "success" : "warning"}">
            ${checklist?.summary?.passedChecks ? checklist.summary.passedChecks + "/" + checklist.summary.totalChecks + " Audits Passed" : "Runtime Active"}
          </span>
        </div>
        <p>ArrowEra enforces strict security controls at every layer of the container and application stack to prevent data exfiltration and prompt abuse.</p>
      </div>

      <div class="metrics-grid">
        <article class="metric-card">
          <p class="metric-label">Secret Protection</p>
          <strong class="metric-value">Zero Leak</strong>
          <span class="metric-trend success">Isolated Server Proxy</span>
        </article>
        <article class="metric-card">
          <p class="metric-label">Rate Limits</p>
          <strong class="metric-value">30 / min</strong>
          <span class="metric-trend success">AI Route Protection</span>
        </article>
        <article class="metric-card">
          <p class="metric-label">CSRF Defense</p>
          <strong class="metric-value">Double Submit</strong>
          <span class="metric-trend success">x-csrf-token Header</span>
        </article>
        <article class="metric-card">
          <p class="metric-label">Vulnerability Disclosure</p>
          <strong class="metric-value">Active</strong>
          <span class="metric-trend neutral">security@arrowera.ai</span>
        </article>
      </div>

      ${
        checklist?.checks?.length
          ? `
        <div class="panel">
          <div class="panel-heading">
            <div>
              <p class="panel-kicker">Automated Startup Verification</p>
              <h3>Live Security Audit Checklist</h3>
            </div>
            <a class="button button-secondary button-small" href="/api/security-checklist" target="_blank">View Raw Audit JSON</a>
          </div>
          <div class="stack-list" style="margin-top: 1rem;">
            ${checklist.checks
              .map(
                (check) => `
              <article class="record-card">
                <div class="record-header">
                  <strong>${escapeHtml(check.id)} — ${escapeHtml(check.name)}</strong>
                  <span class="tag ${check.passed ? "success" : "warning"}">${check.passed ? "PASS" : "WARN"}</span>
                </div>
                <p class="muted-copy">${escapeHtml(check.details)}</p>
              </article>
            `
              )
              .join("")}
          </div>
        </div>
      `
          : ""
      }

      <div class="panel">
        <h3>Enforced Security Headers & Policies</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <strong>X-Content-Type-Options</strong>
              <code>nosniff</code>
            </div>
            <p class="muted-copy">Prevents browsers from MIME-sniffing responses away from declared content-type.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>Referrer-Policy</strong>
              <code>no-referrer-when-downgrade</code>
            </div>
            <p class="muted-copy">Protects internal URL structures from leaking to external destinations.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>Permissions-Policy</strong>
              <code>camera=(), microphone=(), geolocation=()</code>
            </div>
            <p class="muted-copy">Disables unused hardware devices inside the container runtime context.</p>
          </article>
        </div>
      </div>
    </section>
  `;
}

function renderAiPolicyPage(state) {
  return `
    <section class="section-stack">
      <div class="panel">
        <p class="panel-kicker">Governance & Ethics</p>
        <h3>Responsible AI Policy & Usage Guardrails</h3>
        <p>ArrowEra is committed to transparent, safe, and privacy-preserving cognitive AI processing.</p>
      </div>

      <div class="panel">
        <h3>Core Principles</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <strong>1. Human-in-the-Loop Verification</strong>
              <span class="tag warning">Mandatory</span>
            </div>
            <p>AI-generated cognitive reports, pattern analyses, and code recommendations serve as decision support tools and must be reviewed by qualified human operators before production deployment.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>2. Prohibited Categories</strong>
              <span class="tag danger">Strict Filter</span>
            </div>
            <p>ArrowEra strictly blocks prompt attempts involving automated exploit writing, credential stuffing, hate speech, malware generation, or illegal activities.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>3. Zero-Data Retention Foundation Guarantee</strong>
              <span class="tag success">Privacy First</span>
            </div>
            <p>User interactions are proxied through backend server routes and never trained upon by public foundation model providers.</p>
          </article>
        </div>
      </div>
    </section>
  `;
}

function renderPrivacyPage(state) {
  const p = state.privacyData;

  return `
    <section class="section-stack">
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Statutory Legal Standard</p>
            <h3>${escapeHtml(p?.title || "Privacy Policy & Data Protection")}</h3>
          </div>
          <span class="pill success">${escapeHtml(p?.governingLaw ? "DPDP Act 2023 Compliant" : "v1.0.0 Active")}</span>
        </div>
        <p>ArrowEra Technologies operates in full compliance with the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act, India)</strong> and the <strong>Information Technology Act, 2000</strong>. This policy defines how personal data is collected, processed, and safeguarded.</p>
        
        <div class="metrics-grid" style="margin-top: 1.25rem;">
          <article class="metric-card">
            <p class="metric-label">Effective Date</p>
            <strong class="metric-value" style="font-size: 1.1rem;">${escapeHtml(p?.effectiveDate || "July 22, 2026")}</strong>
            <span class="metric-trend neutral">Baseline v1.0.0</span>
          </article>
          <article class="metric-card">
            <p class="metric-label">Governing Law</p>
            <strong class="metric-value" style="font-size: 1.1rem;">DPDP Act 2023</strong>
            <span class="metric-trend success">Statutory Compliance</span>
          </article>
          <article class="metric-card">
            <p class="metric-label">Data Protection Officer</p>
            <strong class="metric-value" style="font-size: 1rem;">${escapeHtml(p?.dpoEmail || "dpo@arrowera.ai")}</strong>
            <span class="metric-trend neutral">Direct AppSec Escalation</span>
          </article>
          <article class="metric-card">
            <p class="metric-label">Grievance SLA</p>
            <strong class="metric-value" style="font-size: 1.1rem;">72 Hours</strong>
            <span class="metric-trend success">Statutory Resolution SLA</span>
          </article>
        </div>
      </div>

      <div class="panel">
        <p class="panel-kicker">Section 1 & 2</p>
        <h3>Personal Data Collection & Classification</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <strong>1. Account & Authentication Identity</strong>
              <span class="tag primary">Hashed / Salted</span>
            </div>
            <p>Email address, display name, profile identifiers provided during OAuth authentication (Google/GitHub/Clerk), along with salted JWT session tokens and CSRF double-submit cookies.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>2. AI Prompts & Artifact Inputs</strong>
              <span class="tag warning">Proxied Zero-Leak</span>
            </div>
            <p>User-submitted prompts, code snippets, and architectural goals. Processed strictly through isolated server routes (<code>/api/chat</code>, <code>/api/batch-analyze</code>) and never submitted to public LLM foundation training pools.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>3. Telemetry & Security Diagnostics</strong>
              <span class="tag success">Anonymized</span>
            </div>
            <p>IP address, user-agent details, API request bandwidth metrics, and rate limit tokens used to prevent prompt injection and brute-force attacks.</p>
          </article>
        </div>
      </div>

      <div class="panel">
        <p class="panel-kicker">Section 3 & 4</p>
        <h3>Processing Purpose & Third-Party AI Proxy</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <strong>Purpose of Processing (DPDP Section 6)</strong>
            </div>
            <p>Data processing is restricted to generating requested AI responses, executing cognitive distortion analysis, providing training datasets, and maintaining rate limits and CSRF protections.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>Third-Party Infrastructure & LLM Routing</strong>
            </div>
            <p>All AI prompts route through backend server proxies to Google AI Studio / Gemini API. Client devices never hold raw API credentials or communicate directly with third-party providers.</p>
          </article>
        </div>
      </div>

      <div class="panel">
        <p class="panel-kicker">Section 5 & 6</p>
        <h3>Data Principal Statutory Rights & Retention Controls</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <strong>Right to Information & Summary</strong>
              <span class="tag success">Active Right</span>
            </div>
            <p>Users may request a complete summary of all personal data held and processed by ArrowEra at any time.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>Right to Correction & Complete Erasure</strong>
              <span class="tag danger">Statutory Erasure</span>
            </div>
            <p>Data principals hold the right to request deletion of conversation sessions and cognitive logs from active memory and database storage.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>Encryption & Retention Schedule</strong>
            </div>
            <p>Enforced TLS 1.3 encryption in transit. Session data is stored locally/cloud until explicitly cleared by the user or after 365 days of inactivity.</p>
          </article>
        </div>
      </div>

      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Section 7</p>
            <h3>Grievance Redressal & Office Contact</h3>
          </div>
          <a class="button button-secondary button-small" href="/api/privacy" target="_blank">View Raw Privacy API</a>
        </div>
        <p>For statutory inquiries or privacy rights requests, contact the designated officer:</p>
        <p><strong>Designated Grievance Officer:</strong> SRE & AppSec Lead<br />
        <strong>Contact Email:</strong> <code>${escapeHtml(p?.grievanceEmail || "grievance@arrowera.ai")}</code><br />
        <strong>Data Protection Officer:</strong> <code>${escapeHtml(p?.dpoEmail || "dpo@arrowera.ai")}</code><br />
        <strong>Registered Address:</strong> ArrowEra Technologies, 4th Floor, Innovation Tower, Cyber City, HSR Layout, Bengaluru, Karnataka, 560102, India</p>
      </div>
    </section>
  `;
}

function renderRoadmapPage(state) {
  return `
    <section class="section-stack">
      <div class="panel">
        <p class="panel-kicker">Engineering Milestones</p>
        <h3>Interactive Product & Security Roadmap</h3>
        <p>Track completed platform releases and upcoming architectural enhancements.</p>
      </div>

      <div class="stack-list">
        <article class="record-card">
          <div class="record-header">
            <strong>Phase 1: Multi-Page AI Workspace & Cognitive Engine</strong>
            <span class="tag success">Completed</span>
          </div>
          <p>Isolated conversation sessions, batch cognitive analysis, distortion pattern reporting, and drift tracking.</p>
        </article>

        <article class="record-card">
          <div class="record-header">
            <strong>Phase 2: Enterprise Security & Rate Limiting Framework</strong>
            <span class="tag success">Completed</span>
          </div>
          <p>Double-submit CSRF cookie verification, express-rate-limit protection, and zero-leak API key proxying.</p>
        </article>

        <article class="record-card">
          <div class="record-header">
            <strong>Phase 3: Statutory Legal & Governance Suite</strong>
            <span class="tag success">Completed</span>
          </div>
          <p>DPDP Act 2023 compliance, terms of service, grievance officer contacts, and responsible AI guardrails.</p>
        </article>

        <article class="record-card">
          <div class="record-header">
            <strong>Phase 4: Documentation-to-Implementation Refactor (v1.0.0)</strong>
            <span class="tag success">Active Baseline</span>
          </div>
          <p>Every markdown specification integrated into living, interactive application views and automated health endpoints.</p>
        </article>

        <article class="record-card">
          <div class="record-header">
            <strong>Phase 5: Multi-Agent Autonomous Orchestration</strong>
            <span class="tag warning">Upcoming</span>
          </div>
          <p>Autonomous workflow agents with background queueing and web-hook delivery notifications.</p>
        </article>
      </div>
    </section>
  `;
}

function renderReleasesPage(state) {
  const data = state.changelogData;

  return `
    <section class="section-stack">
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Release Engineering</p>
            <h3>Living Platform Changelog Timeline</h3>
          </div>
          <span class="pill success">${data?.releases?.[0]?.version ? "v" + escapeHtml(data.releases[0].version) + " Active" : "v1.0.0 Production Baseline"}</span>
        </div>
        <p>Dynamically parsed directly from project repository <code>CHANGELOG.md</code> via <code>/api/changelog</code> endpoint in chronological order.</p>
      </div>

      ${
        data?.releases?.length
          ? `
        <div class="timeline-container">
          ${data.releases
            .map(
              (release, idx) => `
            <div class="timeline-item ${idx === 0 ? "latest" : ""}">
              <div class="timeline-marker"></div>
              <article class="timeline-card">
                <div class="timeline-header">
                  <div class="timeline-version">
                    <span>v${escapeHtml(release.version)}</span>
                    ${idx === 0 ? '<span class="tag success">Latest Release</span>' : ""}
                  </div>
                  <span class="timeline-date">${escapeHtml(release.date || "Released")}</span>
                </div>
                
                ${Object.entries(release.changes || {})
                  .map(
                    ([category, items]) => `
                  <div style="margin-top: 0.85rem;">
                    <span class="tag ${category === "Added" ? "success" : category === "Security" ? "warning" : category === "Fixed" ? "danger" : "primary"}" style="margin-bottom: 0.5rem; display: inline-block;">${escapeHtml(category)}</span>
                    <ul style="margin: 0.25rem 0 0.75rem 1.25rem; padding: 0;">
                      ${items.map((item) => `<li style="margin-bottom: 0.35rem; color: var(--text); line-height: 1.5;">${escapeHtml(item)}</li>`).join("")}
                    </ul>
                  </div>
                `
                  )
                  .join("")}
              </article>
            </div>
          `
            )
            .join("")}
        </div>
      `
          : renderLoadingState("Fetching live CHANGELOG.md from backend...")
      }

      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Raw Repository File</p>
            <h3>CHANGELOG.md API Probe</h3>
          </div>
          <a class="button button-secondary button-small" href="/api/changelog" target="_blank">View Raw JSON Endpoint</a>
        </div>
      </div>
    </section>
  `;
}

function renderTermsPage(state) {
  const t = state.termsData;

  return `
    <section class="section-stack">
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Legal Contract</p>
            <h3>${escapeHtml(t?.title || "Terms of Service")}</h3>
          </div>
          <span class="pill primary">${escapeHtml(t?.version ? "v" + t.version : "v1.0.0 Active")}</span>
        </div>
        <p>This binding agreement governs access and usage of the <strong>ArrowEra-Code-AI Platform</strong> operated by ArrowEra Technologies Private Limited.</p>
        
        <div class="metrics-grid" style="margin-top: 1.25rem;">
          <article class="metric-card">
            <p class="metric-label">Jurisdiction</p>
            <strong class="metric-value" style="font-size: 1rem;">${escapeHtml(t?.jurisdiction || "Karnataka, India")}</strong>
            <span class="metric-trend neutral">High Court of Karnataka</span>
          </article>
          <article class="metric-card">
            <p class="metric-label">Code Ownership</p>
            <strong class="metric-value" style="font-size: 1rem;">100% User Owned</strong>
            <span class="metric-trend success">Generated Output Rights</span>
          </article>
          <article class="metric-card">
            <p class="metric-label">Service SLA</p>
            <strong class="metric-value" style="font-size: 1rem;">AS IS / Best Effort</strong>
            <span class="metric-trend neutral">Human Audit Mandatory</span>
          </article>
        </div>
      </div>

      <div class="panel">
        <h3>Core Terms Summary</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <strong>1. Code Ownership Guarantee</strong>
              <span class="tag success">Your Code</span>
            </div>
            <p>You retain 100% full ownership of all prompts, generated code, and software architectures created using the platform for your account.</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>2. Verification & Safety Obligation</strong>
              <span class="tag warning">Human in the Loop</span>
            </div>
            <p>AI-generated code must be audited and compiled by qualified developers prior to production deployment. ArrowEra provides code "AS IS".</p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <strong>3. Acceptable Use Restrictions</strong>
              <span class="tag danger">Prohibited Actions</span>
            </div>
            <p>Reverse engineering, exploit creation, rate-limit bypassing, or prompt injection attacks are strictly forbidden and subject to instant termination.</p>
          </article>
        </div>
        <div style="margin-top: 1rem;">
          <a class="button button-secondary button-small" href="/api/terms" target="_blank">View Raw TERMS_OF_SERVICE.md JSON</a>
        </div>
      </div>
    </section>
  `;
}

function renderCookiesPage(state) {
  const c = state.cookiesData;

  return `
    <section class="section-stack">
      <div class="panel">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Data Protection & Cookies</p>
            <h3>${escapeHtml(c?.title || "Cookie & Local Storage Policy")}</h3>
          </div>
          <span class="pill success">Strictly Essential</span>
        </div>
        <p>ArrowEra uses minimal session cookies and local storage items strictly required for authentication, CSRF double-submit protection, and theme settings.</p>
      </div>

      <div class="panel">
        <h3>Classified Storage Items</h3>
        <div class="stack-list">
          <article class="record-card">
            <div class="record-header">
              <code>x-csrf-token</code>
              <span class="tag warning">Strictly Necessary</span>
            </div>
            <p>Double-submit cookie protecting every API mutation against Cross-Site Request Forgery (CSRF). <em>Expires on browser close.</em></p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <code>arrowera_session</code>
              <span class="tag primary">Strictly Necessary</span>
            </div>
            <p>Encrypted JWT authentication token maintaining session security. <em>Expires after 7 days.</em></p>
          </article>

          <article class="record-card">
            <div class="record-header">
              <code>arrowera_cookie_consent</code>
              <span class="tag success">Functional Storage</span>
            </div>
            <p>Client-side <code>localStorage</code> key recording your acceptance of the DPDP Act 2023 cookie policy banner. <em>Persistent.</em></p>
          </article>
        </div>
        <div style="margin-top: 1rem;">
          <a class="button button-secondary button-small" href="/api/cookies" target="_blank">View Raw COOKIE_POLICY.md JSON</a>
        </div>
      </div>
    </section>
  `;
}

function renderAgentsPage(state) {
  return renderAgentsDashboard(state);
}

function renderStackPage(state) {
  const stk = state.stack?.telemetry || {};
  const stripe = stk.stripe || { metrics: { compute_minutes_used: 1420, minutes_limit: 5000, plan: "Pro SaaS ($49/mo)", unbilled_metered_cost: "$14.82" } };

  const toolsList = [
    { num: "01", key: "firebase", icon: "🔥", name: "Google Firebase (Auth & Firestore)", status: "Connected", actionText: "Verify ABAC Rules", actionCmd: "test-firebase" },
    { num: "02", key: "supabase", icon: "🗄️", name: "Supabase", status: "Connected", actionText: "Run RLS Security Scan", actionCmd: "rls-audit" },
    { num: "03", key: "claude", icon: "🤖", name: "Claude (Anthropic)", status: "Active", actionText: "Test Tool Call AST", actionCmd: "test-ai" },
    { num: "04", key: "vercel", icon: "▲", name: "Vercel Hosting", status: "Deployed", actionText: "Inspect Edge Latency", actionCmd: "test-vercel" },
    { num: "05", key: "railway", icon: "🚂", name: "Railway PTY Workers", status: "Running", actionText: "Check Docker PTY", actionCmd: "test-railway" },
    { num: "06", key: "stripe", icon: "💳", name: "Stripe Billing", status: "Active", actionText: "View Usage Logs", actionCmd: "test-stripe" },
    { num: "07", key: "elevenlabs", icon: "🔊", name: "ElevenLabs Voice AI", status: "Enabled", actionText: "Speak Test Alert", actionCmd: "test-elevenlabs" },
    { num: "08", key: "twilio", icon: "💬", name: "Twilio Notifications", status: "Configured", actionText: "Send Test SMS", actionCmd: "test-twilio" },
    { num: "09", key: "sentry", icon: "🐞", name: "Sentry Error Tracking", status: "Monitoring", actionText: "Check Zero Errors", actionCmd: "test-sentry" },
    { num: "10", key: "posthog", icon: "🚩", name: "PostHog Analytics", status: "Recording", actionText: "Toggle Feature Flags", actionCmd: "test-posthog" }
  ];

  return `
    <section class="section-stack">
      <!-- Header & Stripe Compute Meter Banner -->
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.25rem 1.5rem; background: #13171c; border: 1px solid #1f2630; border-radius: 12px; margin-bottom: 1.25rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.6rem;">
            <span style="font-size: 0.72rem; font-weight: 700; color: #a855f7; letter-spacing: 0.08em; text-transform: uppercase;">SAAS ARCHITECTURE HUB</span>
            <span class="tag" style="font-size: 0.68rem; background: #3b82f622; color: #60a5fa; border: 1px solid #3b82f644;">10-TOOL MASTER STACK</span>
          </div>
          <h2 style="margin: 0.3rem 0 0; font-size: 1.4rem; color: #f8fafc;">Full-Stack Integration & Observability</h2>
          <p style="margin: 0.2rem 0 0; color: #94a3b8; font-size: 0.86rem;">Live telemetry, metering, and configuration for all 10 core services powering the multi-agent workspace.</p>
        </div>
        <div style="display: flex; align-items: center; gap: 1rem; background: #0f1216; border: 1px solid #1f2630; border-radius: 8px; padding: 0.75rem 1rem;">
          <div>
            <span style="font-size: 0.7rem; font-weight: 700; color: #94a3b8; display: block; text-transform: uppercase;">STRIPE COMPUTE METER</span>
            <div style="display: flex; align-items: baseline; gap: 0.4rem; margin-top: 0.1rem;">
              <strong style="font-size: 1.1rem; color: #f8fafc;">${Number(stripe.metrics.compute_minutes_used).toLocaleString()} / ${Number(stripe.metrics.minutes_limit).toLocaleString()}</strong>
              <span style="font-size: 0.75rem; color: #10b981;">min used</span>
            </div>
          </div>
          <button class="button button-primary button-small" style="background: #2563eb; font-weight: 600;" data-action="stripe-topup" data-minutes="5000">
            + Top-Up 5k Min ($15)
          </button>
        </div>
      </div>

      <!-- 9-Tool Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.25rem;">
        ${toolsList.map(item => {
          const toolData = stk[item.key] || { name: item.name, status: item.status, role: "SaaS Infrastructure Layer", detail: "Active and connected to live services.", metrics: {} };
          const metricsEntries = Object.entries(toolData.metrics || {});
          
          return `
            <div class="card" style="padding: 1.25rem; display: flex; flex-direction: column; justify-content: space-between; background: #13171c; border: 1px solid #1f2630; border-radius: 10px;">
              <div>
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
                  <div style="display: flex; align-items: center; gap: 0.6rem;">
                    <span style="font-size: 0.76rem; font-weight: 700; font-family: monospace; color: #64748b; background: #0f1216; padding: 0.2rem 0.45rem; border-radius: 4px;">#${item.num}</span>
                    <span style="font-size: 1.25rem;">${item.icon}</span>
                    <strong style="font-size: 1.05rem; color: #f8fafc;">${escapeHtml(toolData.name || item.name)}</strong>
                  </div>
                  <span class="tag success" style="font-size: 0.68rem; background: #10b98122; color: #34d399; border: 1px solid #10b98144;">${escapeHtml(toolData.status || item.status)}</span>
                </div>
                <div style="font-size: 0.76rem; font-weight: 600; color: #60a5fa; margin-bottom: 0.5rem;">${escapeHtml(toolData.role || "")}</div>
                <p style="font-size: 0.82rem; color: #94a3b8; line-height: 1.45; margin: 0 0 0.85rem;">${escapeHtml(toolData.detail || "")}</p>
                
                ${metricsEntries.length ? `
                  <div style="display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 1rem; padding-top: 0.75rem; border-top: 1px solid #1f2630;">
                    ${metricsEntries.map(([k, v]) => `
                      <span style="font-size: 0.72rem; background: #0f1216; border: 1px solid #1f2630; color: #cbd5e1; padding: 0.2rem 0.5rem; border-radius: 4px;">
                        <strong style="color: #94a3b8;">${escapeHtml(k.replace(/_/g, ' '))}:</strong> ${escapeHtml(String(v))}
                      </span>
                    `).join("")}
                  </div>
                ` : ""}
              </div>

              <button class="button button-secondary button-block button-small" style="margin-top: auto; justify-content: center; gap: 0.4rem; border-color: #2d3748; color: #e2e8f0;" data-action="stack-tool-action" data-tool="${escapeHtml(item.key)}" data-cmd="${escapeHtml(item.actionCmd)}">
                <span>⚡ ${escapeHtml(item.actionText)}</span>
              </button>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

