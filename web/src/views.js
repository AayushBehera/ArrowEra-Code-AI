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

export function renderShell({ routes, route, state }) {
  return `
    <div class="shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-mark">AR</div>
          <div>
            <p class="brand-kicker">ARROWERA</p>
            <h1 class="brand-title">AI Platform</h1>
          </div>
        </div>

        <button class="button button-primary button-block" data-action="new-chat">New chat</button>

        <div class="sidebar-section">
          <p class="sidebar-label">Pages</p>
          <nav class="nav-list">
            ${routes.map((item) => renderNavItem(item, state.route)).join("")}
          </nav>
        </div>

        <div class="sidebar-section">
          <p class="sidebar-label">Engine</p>
          <div class="status-tile ${statusTone(state.health.status)}">
            <div>
              <p class="status-title">${escapeHtml(formatHealthStatus(state.health.status))}</p>
              <p class="status-subtitle">${escapeHtml(state.health.model || "Model unavailable")}</p>
            </div>
            <span class="status-mode">${escapeHtml(state.health.mode || "Unavailable")}</span>
          </div>
        </div>

        <div class="sidebar-section sidebar-section-grow">
          <p class="sidebar-label">Recent chats</p>
          <div class="session-list">
            ${renderSessionList(state)}
          </div>
        </div>
      </aside>

      <div class="main-shell">
        <header class="topbar">
          <div>
            <p class="eyebrow">Multi-page AI workspace</p>
            <h2 class="page-title">${escapeHtml(route.title)}</h2>
            <p class="page-description">${escapeHtml(route.description)}</p>
          </div>
          <div class="topbar-badge ${statusTone(state.health.status)}">
            <span class="badge-dot"></span>
            ${escapeHtml(formatHealthStatus(state.health.status))}
          </div>
        </header>

        <main class="page-stage">
          ${renderRoute(route.key, state)}
        </main>
      </div>
    </div>
  `;
}

function renderNavItem(route, currentRoute) {
  const activeClass = route.path === currentRoute ? "nav-item active" : "nav-item";
  return `
    <a class="${activeClass}" href="${route.path}" data-route="${route.path}">
      <span class="nav-icon">${route.short}</span>
      <span>
        <span class="nav-title">${escapeHtml(route.title)}</span>
        <span class="nav-description">${escapeHtml(route.description)}</span>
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

function renderRoute(key, state) {
  if (key === "chat") return renderChatPage(state);
  if (key === "batch") return renderBatchPage(state);
  if (key === "patterns") return renderPatternsPage(state);
  if (key === "drift") return renderDriftPage(state);
  if (key === "fingerprint") return renderFingerprintPage(state);
  if (key === "training") return renderTrainingPage(state);
  if (key === "automation") return renderAutomationPage(state);
  return "";
}

function renderChatPage(state) {
  return `
    <section class="chat-shell">
      <div class="panel panel-chat">
        <div class="panel-heading">
          <div>
            <p class="panel-kicker">Conversation</p>
            <h3>Independent chat workspace</h3>
          </div>
          <span class="pill ${statusTone(state.health.status)}">${escapeHtml(state.health.model || "No model")}</span>
        </div>

        ${state.chat.error ? renderAlert(state.chat.error) : ""}

        <div class="chat-stream" id="chat-stream">
          ${state.messages.length ? state.messages.map(renderMessage).join("") : renderEmptyState("Chat is ready", "Your conversation history stays isolated here and is not mixed with analysis outputs.")}
          ${state.chat.sending ? renderMessage({ role: "assistant", content: "Generating response..." }, true) : ""}
        </div>

        <form class="composer" data-form="chat">
          <label class="field-label" for="chat-draft">Message</label>
          <textarea id="chat-draft" class="textarea chat-input" placeholder="Ask the AI anything" rows="4">${escapeHtml(state.chat.draft)}</textarea>
          <div class="form-actions">
            <span class="muted-copy">Session: ${escapeHtml(state.activeSessionId || "new")}</span>
            <button class="button button-primary" type="submit" ${state.chat.sending ? "disabled" : ""}>
              ${state.chat.sending ? "Sending..." : "Send message"}
            </button>
          </div>
        </form>
      </div>
    </section>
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
