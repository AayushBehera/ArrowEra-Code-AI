import { escapeHtml } from "./utils.js";

/**
 * Enriches a task with comprehensive default metadata for tabs, files, metrics, and plan
 * if not already present, ensuring rich observability across all workspaces.
 */
function enrichTask(task, index = 0) {
  const id = task.id || `issue-${101 + index}`;
  const is101 = id === "issue-101";
  const is102 = id === "issue-102";
  const is103 = id === "issue-103";

  const branch = task.branch || (is101 ? "git: feat/rls-zero-trust" : is102 ? "git: feat/stripe-metering-webhook" : is103 ? "git: feat/elevenlabs-tts" : `git: feat/${id.replace(/[^a-z0-9-]/g, "")}`);

  const metrics = task.metrics || {
    tokensPrompt: is101 ? 14250 : is102 ? 22100 : is103 ? 18400 : 12500,
    tokensCompletion: is101 ? 3840 : is102 ? 6400 : is103 ? 5120 : 3200,
    estimatedCost: is101 ? "$0.054" : is102 ? "$0.081" : is103 ? "$0.068" : "$0.045",
    durationSec: is101 ? 142 : is102 ? 210 : is103 ? 185 : 95,
    cpuUsage: is101 ? "34%" : is102 ? "58%" : is103 ? "12%" : "28%",
    memoryUsage: is101 ? "412MB" : is102 ? "640MB" : is103 ? "310MB" : "380MB",
    contextUsed: is101 ? 18090 : is102 ? 28500 : is103 ? 23520 : 15700,
    contextLimit: 200000
  };

  const files = task.files || (is101 ? [
    {
      path: "supabase/migrations/20260727_rls.sql",
      status: "modified",
      additions: 18,
      deletions: 4,
      diff: {
        oldCode: `-- Legacy permissive policy\nCREATE POLICY "Enable read access for all users" ON profiles\n  FOR SELECT USING (true);\n\nCREATE POLICY "Enable insert for authenticated users only" ON profiles\n  FOR INSERT TO authenticated WITH CHECK (true);`,
        newCode: `-- Hardened Zero-Trust RLS Policies\nCREATE POLICY "Enable read for auth users" ON profiles\n  FOR SELECT TO authenticated USING (auth.uid() = id);\n\nCREATE POLICY "Enable update for own profile" ON profiles\n  FOR UPDATE TO authenticated USING (auth.uid() = id)\n  WITH CHECK (auth.uid() = id);\n\nCREATE POLICY "Enable delete for admin role" ON profiles\n  FOR DELETE TO authenticated USING ((auth.jwt() ->> 'role') = 'admin');`
      }
    },
    {
      path: "src/auth/policy.ts",
      status: "modified",
      additions: 34,
      deletions: 12,
      diff: {
        oldCode: `// TODO: check auth role\nexport function checkRole(req) {\n  return true;\n}`,
        newCode: `export function checkRole(req, requiredRole) {\n  const token = req.headers.authorization;\n  if (!token) throw new Error("Unauthorized");\n  return verifyJwtRole(token, requiredRole);\n}`
      }
    },
    {
      path: "tests/auth.spec.ts",
      status: "created",
      additions: 45,
      deletions: 0,
      diff: {
        oldCode: ``,
        newCode: `describe('RLS Zero-Trust Policies', () => {\n  it('denies unauthenticated read access', async () => {\n    const res = await supabase.from('profiles').select('*');\n    expect(res.error).toBeDefined();\n    expect(res.error.code).toBe('42501');\n  });\n});`
      }
    }
  ] : is102 ? [
    {
      path: "src/api/webhooks/stripe.ts",
      status: "created",
      additions: 82,
      deletions: 0,
      diff: {
        oldCode: ``,
        newCode: `import Stripe from 'stripe';\nexport async function handleWebhook(req, res) {\n  const sig = req.headers['stripe-signature'];\n  const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);\n  if (event.type === 'invoice.payment_succeeded') {\n    await updateMeteredBilling(event.data.object);\n  }\n  res.json({ received: true });\n}`
      }
    },
    {
      path: "package.json",
      status: "modified",
      additions: 2,
      deletions: 1,
      diff: {
        oldCode: `  "dependencies": {\n    "express": "^4.18.2"\n  }`,
        newCode: `  "dependencies": {\n    "express": "^4.18.2",\n    "stripe": "^14.0.0",\n    "@stripe/stripe-js": "^2.4.0"\n  }`
      }
    }
  ] : [
    {
      path: task.diff?.file || "src/workspace/main.ts",
      status: "modified",
      additions: 24,
      deletions: 5,
      diff: {
        oldCode: task.diff?.oldCode || `// Original stub implementation\nfunction runTask() {\n  console.log("Running");\n}`,
        newCode: task.diff?.newCode || `// Hardened agent implementation\nexport async function runTask(context: WorkspaceContext) {\n  await context.initializePTY();\n  return context.executeStream();\n}`
      }
    }
  ]);

  const plan = task.plan || (is101 ? [
    { step: "1. Analyze database schema & existing RLS policies", status: "DONE", duration: "12s" },
    { step: "2. Generate Zero-Trust ABAC & RLS SQL migration", status: "DONE", duration: "45s" },
    { step: "3. Run security static analysis (sqlfluff & pg_prove)", status: "DONE", duration: "28s" },
    { step: "4. Request human-in-the-loop diff approval via UI/SMS", status: task.status === "COMPLETED" ? "DONE" : "ACTIVE", duration: "Ongoing" },
    { step: "5. Merge into master branch & clean up .worktree", status: task.status === "COMPLETED" ? "DONE" : "PENDING", duration: "-" }
  ] : is102 ? [
    { step: "1. Install Stripe packages & SDK dependencies", status: "DONE", duration: "18s" },
    { step: "2. Create Stripe webhook endpoint handler at /api/webhooks/stripe", status: "DONE", duration: "64s" },
    { step: "3. Write usage metering calculation logic for token consumption", status: task.status === "COMPLETED" ? "DONE" : "ACTIVE", duration: "Running" },
    { step: "4. Run integration tests against mocked Stripe events", status: task.status === "COMPLETED" ? "DONE" : "PENDING", duration: "-" }
  ] : [
    { step: "1. Analyze workspace AST and required dependencies", status: "DONE", duration: "14s" },
    { step: "2. Implement code modifications in isolated git worktree", status: "DONE", duration: "52s" },
    { step: "3. Execute automated unit test suite in Docker PTY", status: task.status === "COMPLETED" ? "DONE" : "ACTIVE", duration: "24s" },
    { step: "4. Submit PR diff for verification & merge", status: task.status === "COMPLETED" ? "DONE" : "PENDING", duration: "-" }
  ]);

  return {
    ...task,
    branch,
    metrics,
    files,
    plan
  };
}

/**
 * Renders the Multi-Pane Coding Agent Workspace Dashboard
 * Allows users to view, manage, and switch between different active coding agent workspaces.
 */
export function renderAgentsDashboard(state) {
  const ag = state.agents || {};
  const rawTasks = ag.tasks || [];
  const tasks = rawTasks.map((t, idx) => enrichTask(t, idx));

  // Filters
  const statusFilter = ag.statusFilter || "ALL";
  const searchQuery = (ag.searchQuery || "").toLowerCase();
  
  const filteredTasks = tasks.filter(t => {
    if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
    if (searchQuery) {
      const matchId = t.id.toLowerCase().includes(searchQuery);
      const matchTitle = (t.title || "").toLowerCase().includes(searchQuery);
      const matchAgent = (t.agent || "").toLowerCase().includes(searchQuery);
      if (!matchId && !matchTitle && !matchAgent) return false;
    }
    return true;
  });

  const activeTask = tasks.find(t => t.id === ag.activeTaskId) || filteredTasks[0] || tasks[0] || null;
  const activeTab = ag.activeTab || "diff";
  const selectedFileIndex = typeof ag.selectedFileIndex === "number" ? ag.selectedFileIndex : 0;
  const mode = ag.activeMode || "native";

  // Global metrics summary
  const totalTokens = tasks.reduce((sum, t) => sum + (t.metrics?.tokensPrompt || 0) + (t.metrics?.tokensCompletion || 0), 0);
  const activeCount = tasks.filter(t => t.status === "RUNNING" || t.status === "AWAITING_APPROVAL").length;

  return `
    <section class="section-stack" style="padding-bottom: 3rem;">
      <!-- Dashboard Top Studio Banner -->
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.25rem 1.5rem; background: #11151c; border: 1px solid #1f2630; border-radius: 12px; margin-bottom: 1.25rem; box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
        <div>
          <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.3rem;">
            <span style="font-size: 0.72rem; font-weight: 700; color: #3b82f6; letter-spacing: 0.08em; text-transform: uppercase;">MULTI-PANE AGENT STUDIO</span>
            <span class="tag" style="font-size: 0.68rem; background: #10b98122; color: #34d399; border: 1px solid #10b98144;">RAILWAY PTY ONLINE</span>
            <span class="tag" style="font-size: 0.68rem; background: #3b82f622; color: #60a5fa; border: 1px solid #3b82f644;">${activeCount} ACTIVE WORKTREES</span>
            <span class="tag" style="font-size: 0.68rem; background: #8b5cf622; color: #c4b5fd; border: 1px solid #8b5cf644;">~${(totalTokens / 1000).toFixed(1)}k TOKENS USED</span>
          </div>
          <h2 style="margin: 0; font-size: 1.45rem; color: #f8fafc; font-weight: 700;">Concurrent Coding Agent Workspaces</h2>
          <p style="margin: 0.2rem 0 0; color: #94a3b8; font-size: 0.86rem;">View, manage, and switch between autonomous coding agents operating in isolated git worktrees with real-time PTY streaming & human diff gates.</p>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center;">
          <div style="display: flex; background: #080b0f; border: 1px solid #1f2630; border-radius: 8px; padding: 0.2rem;">
            <button class="button button-nano ${mode === 'shell' ? 'button-primary' : 'button-ghost'}" style="padding: 0.35rem 0.7rem; font-size: 0.76rem;" data-action="switch-agent-mode" data-mode="shell" title="Railway PTY Streaming Mode">
              🖥️ Shell PTY Mode
            </button>
            <button class="button button-nano ${mode === 'native' ? 'button-primary' : 'button-ghost'}" style="padding: 0.35rem 0.7rem; font-size: 0.76rem;" data-action="switch-agent-mode" data-mode="native" title="JSON-RPC Tool Call Mode">
              ⚡ JSON-RPC Mode
            </button>
          </div>
          <button class="button button-secondary button-small" style="gap: 0.45rem; border-color: #3b82f655; color: #60a5fa;" data-action="test-elevenlabs-voice" data-text="${escapeHtml(activeTask ? activeTask.audioMessage : 'Audio TTS engine online.')}">
            🔊 Replay TTS
          </button>
          <button class="button button-secondary button-small" style="gap: 0.45rem; border-color: #10b98155; color: #34d399;" data-action="trigger-voice-prompt">
            🎙️ Dictate Prompt
          </button>
          <button class="button button-primary button-small" style="gap: 0.45rem; background: linear-gradient(135deg, #2563eb, #3b82f6); font-weight: 600; box-shadow: 0 2px 10px rgba(37,99,235,0.4);" data-action="spawn-agent-task">
            + Spawn Worktree Task
          </button>
        </div>
      </div>

      <!-- 3-Pane Responsive Layout Grid -->
      <div style="display: grid; grid-template-columns: 310px minmax(0, 1fr) 360px; gap: 1.25rem; align-items: start;">
        
        <!-- ======================================================== -->
        <!-- PANE 1 (LEFT): WORKTREE & AGENT WORKSPACES NAVIGATOR       -->
        <!-- ======================================================== -->
        <div class="card" style="background: #11151c; border: 1px solid #1f2630; padding: 1rem; border-radius: 12px; display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <span style="font-size: 0.76rem; font-weight: 700; color: #cbd5e1; letter-spacing: 0.05em;">WORKSPACES (${filteredTasks.length})</span>
            <span class="tag" style="font-size: 0.65rem; background: #1e293b; color: #94a3b8;">Git Worktrees</span>
          </div>

          <!-- Search Filter Box -->
          <div>
            <input type="text" placeholder="🔍 Filter workspaces..." value="${escapeHtml(searchQuery)}" data-action="filter-agent-search" style="width: 100%; padding: 0.5rem 0.7rem; background: #080b0f; border: 1px solid #1f2630; border-radius: 6px; color: #fff; font-size: 0.8rem; transition: border-color 0.2s;" />
          </div>

          <!-- Status Filter Tabs -->
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.3rem; background: #080b0f; padding: 0.2rem; border-radius: 6px; border: 1px solid #1f2630;">
            <button class="button button-nano ${statusFilter === 'ALL' ? 'button-primary' : 'button-ghost'}" style="padding: 0.25rem 0; font-size: 0.68rem; justify-content: center;" data-action="filter-agent-status" data-status="ALL">All</button>
            <button class="button button-nano ${statusFilter === 'RUNNING' ? 'button-primary' : 'button-ghost'}" style="padding: 0.25rem 0; font-size: 0.68rem; justify-content: center; color: #60a5fa;" data-action="filter-agent-status" data-status="RUNNING">Active</button>
            <button class="button button-nano ${statusFilter === 'AWAITING_APPROVAL' ? 'button-primary' : 'button-ghost'}" style="padding: 0.25rem 0; font-size: 0.68rem; justify-content: center; color: #fbbf24;" data-action="filter-agent-status" data-status="AWAITING_APPROVAL">Review</button>
            <button class="button button-nano ${statusFilter === 'COMPLETED' ? 'button-primary' : 'button-ghost'}" style="padding: 0.25rem 0; font-size: 0.68rem; justify-content: center; color: #34d399;" data-action="filter-agent-status" data-status="COMPLETED">Done</button>
          </div>

          <!-- Workspaces List -->
          <div style="display: flex; flex-direction: column; gap: 0.65rem; max-height: calc(100vh - 290px); overflow-y: auto; padding-right: 0.2rem;">
            ${filteredTasks.length === 0 ? `
              <div style="padding: 2rem 1rem; text-align: center; color: #64748b; font-size: 0.82rem;">
                No agent workspaces match filter. Click "+ Spawn Worktree Task" to start a new agent session.
              </div>
            ` : filteredTasks.map(t => {
              const isSel = activeTask && activeTask.id === t.id;
              const statusColor = t.status === "COMPLETED" ? "#10b981" : t.status === "AWAITING_APPROVAL" ? "#f59e0b" : t.status === "RUNNING" ? "#3b82f6" : "#ef4444";
              const statusBg = t.status === "COMPLETED" ? "#10b98118" : t.status === "AWAITING_APPROVAL" ? "#f59e0b18" : t.status === "RUNNING" ? "#3b82f618" : "#ef444418";
              
              return `
                <div class="card" style="padding: 0.85rem; cursor: pointer; border: 1px solid ${isSel ? '#3b82f6' : '#1f2630'}; background: ${isSel ? '#131c2e' : '#080b0f'}; border-left: 3px solid ${statusColor}; transition: all 0.15s ease;" data-action="select-agent-task" data-id="${escapeHtml(t.id)}" title="Click to switch Center and Right panes to this workspace">
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem;">
                    <span style="font-size: 0.72rem; font-weight: 700; color: #60a5fa; background: #1e3a8a33; padding: 0.15rem 0.4rem; border-radius: 4px;">${escapeHtml(t.id.toUpperCase())}</span>
                    <span class="tag" style="font-size: 0.64rem; color: ${statusColor}; background: ${statusBg}; border: 1px solid ${statusColor}44; padding: 0.1rem 0.4rem;">${escapeHtml(t.status)}</span>
                  </div>
                  <strong style="display: block; font-size: 0.88rem; color: #f8fafc; margin-bottom: 0.35rem; line-height: 1.3;">${escapeHtml(t.title)}</strong>
                  <div style="font-size: 0.74rem; color: #94a3b8; display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.45rem;">
                    <span>🤖 ${escapeHtml(t.agent.split(' ')[0] + ' ' + (t.agent.split(' ')[1] || ''))}</span>
                    <span style="font-family: monospace; font-size: 0.68rem; color: #64748b;">${escapeHtml(t.branch)}</span>
                  </div>
                  <div style="width: 100%; height: 4px; background: #1e293b; border-radius: 2px; overflow: hidden; margin-bottom: 0.5rem;">
                    <div style="width: ${Number(t.progress || 0)}%; height: 100%; background: ${statusColor}; transition: width 0.3s ease;"></div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.7rem; color: #64748b; border-top: 1px solid #1f2630; padding-top: 0.45rem;">
                    <span>⚡ ${t.progress || 0}% Complete</span>
                    <div style="display: flex; gap: 0.4rem;" onclick="event.stopPropagation()">
                      ${t.status === "RUNNING" ? `<button class="button button-nano button-ghost" style="padding: 0.1rem 0.3rem; color: #60a5fa;" data-action="run-agent-step" data-id="${escapeHtml(t.id)}" title="Advance step">▶ Step</button>` : ''}
                      ${t.status === "FAILED" || t.status === "COMPLETED" ? `<button class="button button-nano button-ghost" style="padding: 0.1rem 0.3rem; color: #34d399;" data-action="restart-agent-workspace" data-id="${escapeHtml(t.id)}" title="Restart session">🔄 Restart</button>` : ''}
                      <button class="button button-nano button-ghost" style="padding: 0.1rem 0.3rem; color: #f87171;" data-action="kill-agent-workspace" data-id="${escapeHtml(t.id)}" title="Terminate workspace">✕ Kill</button>
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <!-- ======================================================== -->
        <!-- PANE 2 (CENTER): ACTIVE STUDIO IDE & CODE INSPECTOR        -->
        <!-- ======================================================== -->
        ${activeTask ? `
          <div style="display: flex; flex-direction: column; gap: 1rem; min-width: 0;">
            
            <!-- Workspace Header Bar -->
            <div class="card" style="padding: 1.15rem 1.25rem; background: #11151c; border: 1px solid #1f2630; border-radius: 12px;">
              <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.75rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem;">
                    <span class="tag primary" style="font-weight: 700;">${escapeHtml(activeTask.id.toUpperCase())}</span>
                    <span style="font-size: 0.8rem; font-weight: 600; color: #e2e8f0;">${escapeHtml(activeTask.agent)}</span>
                    <span class="tag" style="font-size: 0.68rem; background: #1e293b; color: #60a5fa;">Mode: ${escapeHtml(activeTask.mode.toUpperCase())}</span>
                    <span class="tag" style="font-size: 0.68rem; background: #0f172a; color: #38bdf8; font-family: monospace;">🌿 ${escapeHtml(activeTask.branch)}</span>
                  </div>
                  <h3 style="margin: 0; font-size: 1.25rem; color: #f8fafc; font-weight: 700; line-height: 1.3;">${escapeHtml(activeTask.title)}</h3>
                </div>
                <div style="display: flex; gap: 0.5rem; align-items: center;">
                  ${activeTask.status === "RUNNING" ? `
                    <button class="button button-primary button-small" style="gap: 0.4rem; background: #2563eb; font-weight: 600;" data-action="run-agent-step" data-id="${escapeHtml(activeTask.id)}">
                      <span>▶ Execute Step (${activeTask.progress}%)</span>
                    </button>
                  ` : ""}
                  <button class="button button-secondary button-small" style="gap: 0.4rem;" data-action="test-twilio-alert" data-id="${escapeHtml(activeTask.id)}" title="Send SMS Status Report to Engineering Team">
                    <span>💬 Trigger SMS Alert</span>
                  </button>
                  <button class="button button-secondary button-small" style="padding: 0.4rem 0.6rem; color: #f87171; border-color: #ef444433;" data-action="kill-agent-workspace" data-id="${escapeHtml(activeTask.id)}" title="Terminate active workspace">
                    ✕
                  </button>
                </div>
              </div>

              <!-- Quick Worktree Bar -->
              <div style="display: flex; align-items: center; justify-content: space-between; background: #080b0f; padding: 0.5rem 0.75rem; border-radius: 6px; border: 1px solid #1f2630; font-size: 0.78rem;">
                <div style="display: flex; align-items: center; gap: 0.75rem; color: #94a3b8;">
                  <span>📁 Worktree Path: <strong style="color: #cbd5e1; font-family: monospace;">${escapeHtml(activeTask.worktree)}</strong></span>
                  <span>•</span>
                  <span>CPU: <strong style="color: #34d399;">${escapeHtml(activeTask.metrics.cpuUsage)}</strong></span>
                  <span>•</span>
                  <span>RAM: <strong style="color: #60a5fa;">${escapeHtml(activeTask.metrics.memoryUsage)}</strong></span>
                </div>
                <div style="color: #64748b;">
                  Created ${new Date(activeTask.createdAt).toLocaleTimeString()}
                </div>
              </div>
            </div>

            <!-- IDE Navigation Tabs Bar -->
            <div style="display: flex; gap: 0.4rem; background: #0b0e13; padding: 0.35rem; border-radius: 8px; border: 1px solid #1f2630;">
              <button class="button button-nano ${activeTab === 'diff' ? 'button-primary' : 'button-ghost'}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem; font-weight: 600; flex: 1; justify-content: center; display: flex; align-items: center; gap: 0.4rem;" data-action="switch-agent-tab" data-tab="diff">
                <span>📄 Live Code Diff Gate</span>
                ${activeTask.status === 'AWAITING_APPROVAL' ? '<span style="background: #f59e0b; color: #000; font-size: 0.65rem; padding: 0.1rem 0.4rem; border-radius: 99px; font-weight: 700;">REVIEW</span>' : ''}
              </button>
              <button class="button button-nano ${activeTab === 'files' ? 'button-primary' : 'button-ghost'}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem; font-weight: 600; flex: 1; justify-content: center; display: flex; align-items: center; gap: 0.4rem;" data-action="switch-agent-tab" data-tab="files">
                <span>📂 Worktree Files (${activeTask.files.length})</span>
              </button>
              <button class="button button-nano ${activeTab === 'plan' ? 'button-primary' : 'button-ghost'}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem; font-weight: 600; flex: 1; justify-content: center; display: flex; align-items: center; gap: 0.4rem;" data-action="switch-agent-tab" data-tab="plan">
                <span>📋 Goal Plan (${activeTask.plan.length})</span>
              </button>
              <button class="button button-nano ${activeTab === 'telemetry' ? 'button-primary' : 'button-ghost'}" style="padding: 0.45rem 0.9rem; font-size: 0.8rem; font-weight: 600; flex: 1; justify-content: center; display: flex; align-items: center; gap: 0.4rem;" data-action="switch-agent-tab" data-tab="telemetry">
                <span>📊 Observability & Telemetry</span>
              </button>
            </div>

            <!-- Tab Content Container -->
            <div class="card" style="padding: 1.25rem; background: #11151c; border: 1px solid #1f2630; border-radius: 12px; min-height: 480px; display: flex; flex-direction: column;">
              
              <!-- ==================== TAB 1: LIVE DIFF GATE ==================== -->
              ${activeTab === "diff" ? `
                <div style="display: flex; flex-direction: column; gap: 1rem; flex: 1;">
                  ${activeTask.status === "AWAITING_APPROVAL" ? `
                    <div style="padding: 1rem 1.25rem; background: #181410; border: 2px solid #f59e0b; border-radius: 10px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; box-shadow: 0 4px 16px rgba(245,158,11,0.15);">
                      <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <span style="font-size: 1.5rem;">⚠️</span>
                        <div>
                          <span style="font-size: 0.72rem; font-weight: 700; color: #f59e0b; letter-spacing: 0.08em; text-transform: uppercase;">HUMAN-IN-THE-LOOP APPROVAL GATE REQUIRED</span>
                          <h4 style="margin: 0.15rem 0 0; font-size: 1.05rem; color: #f8fafc;">Review Hardened Code Diff for <code>${escapeHtml(activeTask.files[0]?.path || "workspace")}</code></h4>
                          <p style="margin: 0.1rem 0 0; font-size: 0.8rem; color: #cbd5e1;">Agent has synthesized changes. Please verify Zero-Trust security invariants before merging to master.</p>
                        </div>
                      </div>
                      <div style="display: flex; gap: 0.6rem;">
                        <button class="button button-secondary" style="background: #2a1515; color: #fca5a5; border-color: #ef444455; font-weight: 600;" data-action="reject-agent-diff" data-id="${escapeHtml(activeTask.id)}">
                          ✕ Reject Diff
                        </button>
                        <button class="button button-primary" style="background: #10b981; color: #042f2e; font-weight: 700; box-shadow: 0 2px 10px rgba(16,185,129,0.3);" data-action="approve-agent-diff" data-id="${escapeHtml(activeTask.id)}">
                          ✓ Approve & Merge to Master
                        </button>
                      </div>
                    </div>
                  ` : `
                    <div style="padding: 0.75rem 1rem; background: #080b0f; border: 1px solid #1f2630; border-radius: 8px; display: flex; align-items: center; justify-content: space-between;">
                      <div style="display: flex; align-items: center; gap: 0.6rem; font-size: 0.85rem; color: #cbd5e1;">
                        <span style="color: #38bdf8;">ℹ️ Workspace Diff Status:</span>
                        <span>${activeTask.status === "COMPLETED" ? "Diff approved and merged cleanly into main branch." : "Agent is actively synthesizing changes in isolated worktree..."}</span>
                      </div>
                      <span class="tag" style="font-size: 0.7rem; background: #1e293b; color: #94a3b8;">${activeTask.files.length} files modified</span>
                    </div>
                  `}

                  <!-- Diff Viewer Grid -->
                  <div style="display: flex; flex-direction: column; gap: 0.75rem; flex: 1;">
                    <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; color: #94a3b8; padding: 0 0.25rem;">
                      <span>Active File: <strong style="color: #60a5fa; font-family: monospace;">${escapeHtml(activeTask.files[0]?.path || "src/main.ts")}</strong></span>
                      <span style="color: #10b981;">+${activeTask.files[0]?.additions || 18} additions, <span style="color: #ef4444;">-${activeTask.files[0]?.deletions || 4} deletions</span></span>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; font-family: monospace; font-size: 0.8rem; flex: 1;">
                      <div style="background: #160e10; border: 1px solid #ef444433; border-radius: 8px; padding: 0.85rem; overflow-x: auto; max-height: 380px;">
                        <div style="color: #f87171; font-weight: 700; margin-bottom: 0.5rem; border-bottom: 1px solid #ef444422; padding-bottom: 0.3rem; display: flex; justify-content: space-between;">
                          <span>--- OLD (Original Codebase)</span>
                          <span style="font-size: 0.7rem; opacity: 0.8;">read-only</span>
                        </div>
                        <pre style="margin: 0; color: #fca5a5; white-space: pre-wrap; line-height: 1.5;">${escapeHtml(activeTask.files[0]?.diff?.oldCode || "// Original baseline code\n// No prior implementation present")}</pre>
                      </div>
                      <div style="background: #0b1a13; border: 1px solid #10b98133; border-radius: 8px; padding: 0.85rem; overflow-x: auto; max-height: 380px;">
                        <div style="color: #34d399; font-weight: 700; margin-bottom: 0.5rem; border-bottom: 1px solid #10b98122; padding-bottom: 0.3rem; display: flex; justify-content: space-between;">
                          <span>+++ NEW (Proposed Hardened Code)</span>
                          <span style="font-size: 0.7rem; opacity: 0.8;">worktree branch</span>
                        </div>
                        <pre style="margin: 0; color: #6ee7b7; white-space: pre-wrap; line-height: 1.5;">${escapeHtml(activeTask.files[0]?.diff?.newCode || "// Hardened agent output code\nexport async function execute() {\n  return true;\n}")}</pre>
                      </div>
                    </div>
                  </div>
                </div>
              ` : ""}

              <!-- ==================== TAB 2: WORKTREE FILES EXPLORER ==================== -->
              ${activeTab === "files" ? `
                <div style="display: grid; grid-template-columns: 240px 1fr; gap: 1rem; flex: 1; min-height: 420px;">
                  <!-- Left File List -->
                  <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 8px; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.25rem;">WORKTREE BRANCH FILES</div>
                    ${activeTask.files.map((f, idx) => {
                      const isFileSel = idx === selectedFileIndex;
                      const badgeColor = f.status === "created" ? "#10b981" : f.status === "modified" ? "#3b82f6" : "#ef4444";
                      return `
                        <div style="padding: 0.5rem 0.6rem; border-radius: 6px; background: ${isFileSel ? '#1e293b' : 'transparent'}; border: 1px solid ${isFileSel ? '#3b82f6' : 'transparent'}; cursor: pointer; transition: all 0.15s; display: flex; flex-direction: column; gap: 0.2rem;" data-action="select-worktree-file" data-index="${idx}">
                          <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span style="font-family: monospace; font-size: 0.78rem; color: ${isFileSel ? '#fff' : '#cbd5e1'}; font-weight: ${isFileSel ? '700' : '500'}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(f.path)}">${escapeHtml(f.path.split('/').pop())}</span>
                            <span style="font-size: 0.62rem; padding: 0.1rem 0.35rem; border-radius: 4px; background: ${badgeColor}22; color: ${badgeColor}; border: 1px solid ${badgeColor}44; text-transform: uppercase;">${escapeHtml(f.status.slice(0, 3))}</span>
                          </div>
                          <span style="font-size: 0.68rem; color: #64748b; font-family: monospace;">${escapeHtml(f.path)} (<span style="color: #34d399;">+${f.additions}</span> <span style="color: #f87171;">-${f.deletions}</span>)</span>
                        </div>
                      `;
                    }).join("")}
                  </div>

                  <!-- Right Embedded Code Preview -->
                  <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 8px; padding: 1rem; display: flex; flex-direction: column; overflow: hidden;">
                    ${(() => {
                      const selFile = activeTask.files[selectedFileIndex] || activeTask.files[0];
                      if (!selFile) return `<div style="color: #64748b;">No file selected.</div>`;
                      return `
                        <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 0.6rem; border-bottom: 1px solid #1f2630; margin-bottom: 0.75rem;">
                          <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <span style="font-size: 1.1rem;">📄</span>
                            <strong style="font-family: monospace; font-size: 0.88rem; color: #f8fafc;">${escapeHtml(selFile.path)}</strong>
                          </div>
                          <span class="tag" style="font-size: 0.7rem; background: #1e293b; color: #60a5fa;">Worktree Preview</span>
                        </div>
                        <div style="font-family: monospace; font-size: 0.82rem; line-height: 1.6; color: #e2e8f0; overflow-y: auto; max-height: 360px; padding-right: 0.5rem;">
                          <pre style="margin: 0; white-space: pre-wrap; color: #34d399;">${escapeHtml(selFile.diff?.newCode || selFile.diff?.oldCode || "// Content preview not available.")}</pre>
                        </div>
                      `;
                    })()}
                  </div>
                </div>
              ` : ""}

              <!-- ==================== TAB 3: AGENT EXECUTION PLAN ==================== -->
              ${activeTab === "plan" ? `
                <div style="display: flex; flex-direction: column; gap: 1rem; flex: 1;">
                  <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: #080b0f; border: 1px solid #1f2630; border-radius: 8px;">
                    <div>
                      <strong style="color: #f8fafc; font-size: 0.9rem;">Autonomous Goal Checklist</strong>
                      <p style="margin: 0.15rem 0 0; font-size: 0.78rem; color: #94a3b8;">The AI agent decomposes high-level requests into verifiable, sequential execution milestones.</p>
                    </div>
                    <button class="button button-secondary button-small" style="gap: 0.4rem;" data-action="run-agent-step" data-id="${escapeHtml(activeTask.id)}" title="Simulate advancing to next plan step">
                      <span>▶ Progress Agent Step</span>
                    </button>
                  </div>

                  <div style="display: flex; flex-direction: column; gap: 0.65rem; flex: 1;">
                    ${activeTask.plan.map((p, idx) => {
                      const isDone = p.status === "DONE";
                      const isActive = p.status === "ACTIVE";
                      const badgeBg = isDone ? "#10b98122" : isActive ? "#3b82f622" : "#1e293b";
                      const badgeColor = isDone ? "#34d399" : isActive ? "#60a5fa" : "#64748b";
                      const badgeBorder = isDone ? "#10b98144" : isActive ? "#3b82f644" : "#334155";
                      const icon = isDone ? "✓" : isActive ? "⚡" : "⏳";

                      return `
                        <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.85rem 1rem; background: ${isActive ? '#131c2e' : '#080b0f'}; border: 1px solid ${isActive ? '#3b82f6' : '#1f2630'}; border-radius: 8px; transition: all 0.2s;">
                          <div style="display: flex; align-items: center; gap: 0.85rem;">
                            <span style="width: 28px; height: 28px; border-radius: 50%; background: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder}; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">${icon}</span>
                            <div>
                              <strong style="color: ${isDone || isActive ? '#f8fafc' : '#94a3b8'}; font-size: 0.9rem; display: block; line-height: 1.3;">${escapeHtml(p.step)}</strong>
                              <span style="font-size: 0.74rem; color: #64748b;">Execution phase ${idx + 1} of ${activeTask.plan.length}</span>
                            </div>
                          </div>
                          <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <span style="font-family: monospace; font-size: 0.78rem; color: #94a3b8;">${escapeHtml(p.duration)}</span>
                            <span class="tag" style="font-size: 0.68rem; background: ${badgeBg}; color: ${badgeColor}; border: 1px solid ${badgeBorder}; font-weight: 600;">${escapeHtml(p.status)}</span>
                          </div>
                        </div>
                      `;
                    }).join("")}
                  </div>
                </div>
              ` : ""}

              <!-- ==================== TAB 4: OBSERVABILITY & TELEMETRY ==================== -->
              ${activeTab === "telemetry" ? `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; flex: 1;">
                  <!-- Card 1: Token Usage -->
                  <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 10px; padding: 1rem; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                        <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">CONTEXT WINDOW & TOKENS</span>
                        <span class="tag" style="background: #3b82f622; color: #60a5fa; font-size: 0.68rem;">200k Limit</span>
                      </div>
                      <div style="font-size: 1.75rem; font-weight: 700; color: #f8fafc; margin-bottom: 0.25rem;">
                        ${((activeTask.metrics.tokensPrompt + activeTask.metrics.tokensCompletion) / 1000).toFixed(1)}k <span style="font-size: 0.9rem; font-weight: 500; color: #94a3b8;">tokens consumed</span>
                      </div>
                      <p style="margin: 0 0 0.85rem; font-size: 0.78rem; color: #64748b;">Prompt: ${activeTask.metrics.tokensPrompt.toLocaleString()} | Completion: ${activeTask.metrics.tokensCompletion.toLocaleString()}</p>
                    </div>
                    <div>
                      <div style="width: 100%; height: 8px; background: #1e293b; border-radius: 4px; overflow: hidden; margin-bottom: 0.4rem; display: flex;">
                        <div style="width: ${(activeTask.metrics.tokensPrompt / 200000) * 100}%; height: 100%; background: #3b82f6;"></div>
                        <div style="width: ${(activeTask.metrics.tokensCompletion / 200000) * 100}%; height: 100%; background: #8b5cf6;"></div>
                      </div>
                      <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: #64748b;">
                        <span>Context Utilization: ${((activeTask.metrics.contextUsed / activeTask.metrics.contextLimit) * 100).toFixed(1)}%</span>
                        <span>Max Capacity: 200,000</span>
                      </div>
                    </div>
                  </div>

                  <!-- Card 2: Cost & Runtime -->
                  <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 10px; padding: 1rem; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                        <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">ESTIMATED API COST & RUNTIME</span>
                        <span class="tag" style="background: #10b98122; color: #34d399; font-size: 0.68rem;">Anthropic Rate</span>
                      </div>
                      <div style="font-size: 1.75rem; font-weight: 700; color: #34d399; margin-bottom: 0.25rem;">
                        ${escapeHtml(activeTask.metrics.estimatedCost)} <span style="font-size: 0.9rem; font-weight: 500; color: #94a3b8;">unbilled metered cost</span>
                      </div>
                      <p style="margin: 0; font-size: 0.78rem; color: #64748b;">Active worktree duration: ${activeTask.metrics.durationSec}s active CPU compute</p>
                    </div>
                    <div style="padding: 0.65rem; background: #111827; border: 1px solid #1f2937; border-radius: 6px; font-size: 0.78rem; color: #cbd5e1; display: flex; justify-content: space-between;">
                      <span>Rate Limit Status: <strong style="color: #34d399;">Optimal</strong></span>
                      <span>Latency: <strong style="color: #60a5fa;">320ms avg</strong></span>
                    </div>
                  </div>

                  <!-- Card 3: Railway PTY Container Telemetry -->
                  <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 10px; padding: 1rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                      <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">RAILWAY PTY CONTAINER HEALTH</span>
                      <span class="tag" style="background: #10b98122; color: #34d399; font-size: 0.68rem;">Docker PTY</span>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.6rem; font-size: 0.84rem;">
                      <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #1f2630; padding-bottom: 0.4rem;">
                        <span style="color: #94a3b8;">Worktree Isolation:</span>
                        <strong style="color: #38bdf8; font-family: monospace;">${escapeHtml(activeTask.worktree)}</strong>
                      </div>
                      <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #1f2630; padding-bottom: 0.4rem;">
                        <span style="color: #94a3b8;">Container CPU Allocation:</span>
                        <strong style="color: #34d399;">${escapeHtml(activeTask.metrics.cpuUsage)} of 2 vCPU</strong>
                      </div>
                      <div style="display: flex; justify-content: space-between;">
                        <span style="color: #94a3b8;">Memory Footprint:</span>
                        <strong style="color: #60a5fa;">${escapeHtml(activeTask.metrics.memoryUsage)} / 2048MB</strong>
                      </div>
                    </div>
                  </div>

                  <!-- Card 4: Zero-Trust Security Guardrails -->
                  <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 10px; padding: 1rem;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                      <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8; text-transform: uppercase;">ZERO-TRUST SECURITY GUARDRAILS</span>
                      <span class="tag" style="background: #3b82f622; color: #60a5fa; font-size: 0.68rem;">ABAC Enforced</span>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.8rem;">
                      <div style="display: flex; align-items: center; gap: 0.5rem; color: #34d399;">
                        <span>✓</span> <span>File Write Scope: Restricted to worktree directory</span>
                      </div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; color: #34d399;">
                        <span>✓</span> <span>Shell Command Sandbox: Docker PTY non-root user</span>
                      </div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; color: #34d399;">
                        <span>✓</span> <span>Firestore ABAC Rules: Validated via firestore.rules v2</span>
                      </div>
                      <div style="display: flex; align-items: center; gap: 0.5rem; color: #60a5fa;">
                        <span>⚡</span> <span>Human Diff Gate: Enforced before git push origin</span>
                      </div>
                    </div>
                  </div>
                </div>
              ` : ""}

            </div>
          </div>
        ` : `
          <div class="card" style="padding: 4rem; text-align: center; color: #64748b; background: #11151c; border: 1px solid #1f2630; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 480px;">
            <span style="font-size: 3rem; margin-bottom: 1rem;">🤖</span>
            <h3 style="color: #e2e8f0; font-size: 1.25rem; margin: 0 0 0.5rem;">No Active Workspace Selected</h3>
            <p style="max-width: 360px; margin: 0 0 1.5rem; font-size: 0.86rem; line-height: 1.5;">Select an active worktree card from the left navigator, or click below to spawn a new isolated coding agent session.</p>
            <button class="button button-primary" style="background: #2563eb; font-weight: 600;" data-action="spawn-agent-task">
              + Spawn Worktree Task
            </button>
          </div>
        `}

        <!-- ======================================================== -->
        <!-- PANE 3 (RIGHT): LIVE PTY TERMINAL & PROMPT CONSOLE         -->
        <!-- ======================================================== -->
        <div class="card" style="background: #11151c; border: 1px solid #1f2630; padding: 1rem; border-radius: 12px; display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 0.5rem; border-bottom: 1px solid #1f2630;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block; box-shadow: 0 0 8px #10b981;"></span>
              <span style="font-size: 0.76rem; font-weight: 700; color: #cbd5e1; letter-spacing: 0.05em;">LIVE PTY TERMINAL</span>
            </div>
            <span style="font-family: monospace; font-size: 0.68rem; color: #64748b;">wss://pty.railway/ws</span>
          </div>

          <!-- Streaming Log Box -->
          <div style="font-family: monospace; font-size: 0.78rem; line-height: 1.6; color: #e2e8f0; height: 380px; overflow-y: auto; background: #080b0f; border: 1px solid #1f2630; border-radius: 8px; padding: 0.75rem; display: flex; flex-direction: column; gap: 0.25rem;">
            ${!activeTask ? `<div style="color: #64748b;">No active workspace logs.</div>` : (activeTask.logs || []).map(l => {
              let color = "#e2e8f0";
              let bg = "transparent";
              if (l.startsWith("[Railway") || l.startsWith("[Terminal")) color = "#94a3b8";
              if (l.startsWith("[Claude") || l.startsWith("[Gemini") || l.startsWith("[Codex")) color = "#60a5fa";
              if (l.startsWith("[JSON-RPC")) color = "#f59e0b";
              if (l.startsWith("[Twilio") || l.startsWith("[Human")) color = "#10b981";
              if (l.startsWith("[User Stdin")) { color = "#fff"; bg = "#1e3a8a33"; }
              return `<div style="color: ${color}; background: ${bg}; padding: 0.1rem 0.3rem; border-radius: 4px; word-break: break-word;">${escapeHtml(l)}</div>`;
            }).join("")}
          </div>

          <!-- Interactive Dictation & Prompt Stdin Console -->
          <div style="background: #080b0f; border: 1px solid #1f2630; border-radius: 8px; padding: 0.85rem; display: flex; flex-direction: column; gap: 0.6rem;">
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <span style="font-size: 0.74rem; font-weight: 700; color: #38bdf8; display: flex; align-items: center; gap: 0.35rem;">
                <span>💬 INJECT STDIN PROMPT</span>
              </span>
              <span class="tag" style="font-size: 0.64rem; background: #1e293b; color: #94a3b8;">Interactive</span>
            </div>

            <div style="display: flex; gap: 0.4rem;">
              <input type="text" id="agent-console-input" placeholder="Type instruction for active agent..." style="flex: 1; padding: 0.5rem 0.7rem; background: #11151c; border: 1px solid #2d3748; border-radius: 6px; color: #fff; font-size: 0.8rem; outline: none;" onkeydown="if(event.key==='Enter') { document.getElementById('btn-send-prompt').click(); }" />
              <button id="btn-send-prompt" class="button button-primary button-small" style="padding: 0.5rem 0.8rem; background: #2563eb; font-weight: 600;" data-action="submit-agent-prompt" data-id="${escapeHtml(activeTask ? activeTask.id : '')}" onclick="const inp = document.getElementById('agent-console-input'); if(inp && inp.value.trim()) { this.dataset.prompt = inp.value.trim(); inp.value = ''; }">
                ⏎ Send
              </button>
            </div>

            <!-- Quick Prompt Pills -->
            <div style="display: flex; flex-wrap: wrap; gap: 0.35rem;">
              <span style="font-size: 0.7rem; color: #64748b; width: 100%; margin-bottom: 0.1rem;">Quick injections:</span>
              ${["Run unit tests", "Harder RLS rules", "Add error logging", "Generate JSDoc"].map(p => `
                <button class="button button-nano button-ghost" style="padding: 0.2rem 0.5rem; font-size: 0.7rem; background: #11151c; border: 1px solid #1f2630; color: #cbd5e1;" data-action="submit-agent-prompt" data-id="${escapeHtml(activeTask ? activeTask.id : '')}" data-prompt="${escapeHtml(p)}">
                  + "${escapeHtml(p)}"
                </button>
              `).join("")}
            </div>
          </div>

          ${activeTask && activeTask.audioMessage ? `
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.6rem 0.75rem; background: #1e293b44; border: 1px solid #3b82f644; border-radius: 8px;">
              <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden;">
                <span style="font-size: 1rem;">🔊</span>
                <span style="font-size: 0.76rem; color: #e2e8f0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(activeTask.audioMessage)}">${escapeHtml(activeTask.audioMessage)}</span>
              </div>
              <button class="button button-nano button-ghost" style="color: #60a5fa; font-weight: 600; flex-shrink: 0;" data-action="test-elevenlabs-voice" data-text="${escapeHtml(activeTask.audioMessage)}">Replay</button>
            </div>
          ` : ""}
        </div>

      </div>
    </section>
  `;
}
