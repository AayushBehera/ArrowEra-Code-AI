import { Router } from "express";
import { broadcastTerminalLog } from "../services/wsBridge";

export const agentsRouter = Router();

// In-memory persistent state for multi-agent tasks & worktrees
let agentTasks = [
  {
    id: "issue-101",
    title: "Optimize Auth RLS Policies in Supabase Postgres",
    agent: "Claude 3.5 Sonnet (Driver API)",
    worktree: ".worktrees/agent-issue-101",
    status: "AWAITING_APPROVAL",
    mode: "native", // 'native' = T3.Code style JSON-RPC inline diffs, 'shell' = PTY terminal wrapper
    progress: 85,
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    logs: [
      "[Railway PTY] Spawning git worktree at .worktrees/agent-issue-101 from master...",
      "[Claude Engine] Connecting to Supabase Postgres database via SDK...",
      "[Claude Engine] Analyzing existing Row Level Security (RLS) policies on table 'profiles'...",
      "[Claude Engine] Detected overly permissive SELECT policy using (true).",
      "[Claude Engine] Generated 4 hardened RLS policy updates in supabase/migrations/20260727_rls.sql.",
      "[JSON-RPC] Tool Call: request_diff_approval (ID: call_auth_rls_01)",
      "[Twilio API] Push alert sent to developer: 'Agent Claude requires approval for Issue #101 diff.'"
    ],
    diff: {
      file: "supabase/migrations/20260727_rls.sql",
      oldCode: `-- Legacy permissive policy\nCREATE POLICY "Enable read access for all users" ON profiles\n  FOR SELECT USING (true);\n\nCREATE POLICY "Enable insert for authenticated users only" ON profiles\n  FOR INSERT TO authenticated WITH CHECK (true);`,
      newCode: `-- Hardened Zero-Trust RLS Policies\nCREATE POLICY "Enable read for auth users" ON profiles\n  FOR SELECT TO authenticated USING (auth.uid() = id);\n\nCREATE POLICY "Enable update for own profile" ON profiles\n  FOR UPDATE TO authenticated USING (auth.uid() = id)\n  WITH CHECK (auth.uid() = id);\n\nCREATE POLICY "Enable delete for admin role" ON profiles\n  FOR DELETE TO authenticated USING ((auth.jwt() ->> 'role') = 'admin');`
    },
    audioMessage: "Attention: Agent Claude has completed Row Level Security optimization for Issue #101 in worktree agent-issue-101. Awaiting human diff approval."
  },
  {
    id: "issue-102",
    title: "Implement Stripe Webhook Metering for Token Consumption",
    agent: "Gemini 3.6 Flash (Omni Driver)",
    worktree: ".worktrees/agent-issue-102",
    status: "RUNNING",
    mode: "shell",
    progress: 60,
    createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    logs: [
      "[Railway PTY] Spawning git worktree at .worktrees/agent-issue-102 from master...",
      "[Terminal] $ npm install stripe @stripe/stripe-js",
      "[Terminal] added 14 packages in 2.1s",
      "[Gemini Engine] Creating webhook endpoint listener at /api/webhooks/stripe...",
      "[Gemini Engine] Writing usage metering calculation logic for agent token runtimes.",
      "[Terminal] $ npm run build:server -- --filter=api",
      "[Terminal] Bundling Stripe webhook edge functions for Vercel Edge runtime...",
      "[Terminal] Running unit tests: 4 passed, 0 failed."
    ],
    diff: null,
    audioMessage: "Agent Gemini is currently running Stripe billing unit tests in worktree agent-issue-102."
  },
  {
    id: "issue-103",
    title: "Integrate ElevenLabs Voice Synthesis TTS Endpoint",
    agent: "Codex Pro Driver (v4.2)",
    worktree: ".worktrees/agent-issue-103",
    status: "COMPLETED",
    mode: "shell",
    progress: 100,
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    logs: [
      "[Railway PTY] Spawning git worktree at .worktrees/agent-issue-103 from master...",
      "[Codex Engine] Implementing Anthropic API client & ElevenLabs REST API v1 binding...",
      "[Codex Engine] Added streamable MP3 audio buffering for voice status summaries.",
      "[Terminal] $ git add . && git commit -m 'feat: add ElevenLabs audio status announcements'",
      "[Terminal] [worktree/agent-issue-103 c84b1a2] feat: add ElevenLabs audio status announcements",
      "[Terminal] 3 files changed, 142 insertions(+), 8 deletions(-)",
      "[Railway PTY] Worktree task completed cleanly. Ready for PR merge."
    ],
    diff: null,
    audioMessage: "Agent Codex successfully integrated ElevenLabs voice synthesis into the notification center. Branch agent-issue-103 is ready for merge."
  }
];

// GET all active agent tasks
agentsRouter.get("/api/agents/tasks", (req, res) => {
  res.json({
    success: true,
    total: agentTasks.length,
    tasks: agentTasks
  });
});

// POST spawn new agent task in isolated git worktree
agentsRouter.post("/api/agents/tasks", (req, res) => {
  const { title, agent, mode = "native", issueId } = req.body;
  const id = issueId || `issue-${100 + agentTasks.length + 1}`;
  const worktree = `.worktrees/agent-${id}`;
  
  const newTask = {
    id,
    title: title || `Implement feature request for ${id}`,
    agent: agent || "Claude 3.5 Sonnet (Driver API)",
    worktree,
    status: "RUNNING",
    mode: mode === "shell" ? "shell" : "native",
    progress: 15,
    createdAt: new Date().toISOString(),
    logs: [
      `[Railway PTY] Spawning git worktree at ${worktree} from master...`,
      `[${agent || "Claude Engine"}] Parsing GitHub issue #${id} & initializing project AST...`,
      `[${agent || "Claude Engine"}] Spawning virtual terminal shell tab on Railway container...`,
      `[Terminal] $ git checkout -b agent-${id}`
    ],
    diff: mode === "native" ? {
      file: `src/features/${id}.ts`,
      oldCode: `// TODO: Implement ${title || id}\nexport function executeFeature() {\n  throw new Error("Not implemented");\n}`,
      newCode: `// Fully functional production implementation\nexport async function executeFeature(config: FeatureConfig): Promise<Result> {\n  const client = await SupabaseClient.getInstance();\n  const telemetry = await PostHog.track("feature_executed", { id: "${id}" });\n  return { success: true, timestamp: Date.now(), telemetry };\n}`
    } : null,
    audioMessage: `Agent ${agent || "Claude"} spawned new worktree ${worktree} for Issue #${id}.`
  };
  
  agentTasks.unshift(newTask);
  
  broadcastTerminalLog(`[Railway PTY] Spawning git worktree at ${worktree} from master...`, "Railway");
  broadcastTerminalLog(`[Terminal] $ git checkout -b agent-${id}`, "Terminal");

  res.json({
    success: true,
    message: `Successfully spawned agent worktree ${worktree}`,
    task: newTask
  });
});

// POST approve human-in-the-loop diff gate
agentsRouter.post("/api/agents/tasks/:id/approve", (req, res) => {
  const { id } = req.params;
  const task = agentTasks.find(t => t.id === id);
  
  if (!task) {
    return res.status(404).json({ error: "Task worktree not found" });
  }
  
  task.status = "COMPLETED";
  task.progress = 100;
  task.logs.push("[Human-in-the-Loop] Diff approved by Principal Engineer via Web UI.");
  task.logs.push(`[Terminal] $ git checkout master && git merge agent-${id} --no-ff`);
  task.logs.push(`[Terminal] Merge made by the 'recursive' strategy. 2 files changed, 28 insertions(+).`);
  task.logs.push("[Railway PTY] Worktree cleanly merged and removed.");
  task.audioMessage = `Success! Issue #${id} diff has been approved by the engineer and merged into main.`;
  
  broadcastTerminalLog(`[Human-in-the-Loop] Diff approved for ${id}. Merged agent-${id} to master.`, "Human-in-the-Loop");
  broadcastTerminalLog(`[Railway PTY] Worktree cleanly merged and removed.`, "Railway");

  res.json({
    success: true,
    message: `Diff approved for ${id} and merged into master branch.`,
    task
  });
});

// POST reject human-in-the-loop diff gate
agentsRouter.post("/api/agents/tasks/:id/reject", (req, res) => {
  const { id } = req.params;
  const task = agentTasks.find(t => t.id === id);
  
  if (!task) {
    return res.status(404).json({ error: "Task worktree not found" });
  }
  
  task.status = "FAILED";
  task.logs.push("[Human-in-the-Loop] Diff rejected by Principal Engineer. Flagged for review.");
  task.logs.push("[Twilio API] Alert SMS dispatched to on-call engineer: 'Diff rejected for " + id + ".'");
  task.audioMessage = `Warning: Issue #${id} diff was rejected. Twilio alert dispatched to on-call team.`;
  
  broadcastTerminalLog(`[Human-in-the-Loop] Diff rejected for ${id}. Alert SMS dispatched.`, "Human-in-the-Loop");

  res.json({
    success: true,
    message: `Diff rejected for ${id}. Agent notified.`,
    task
  });
});

// POST simulate stepping forward an agent task
agentsRouter.post("/api/agents/tasks/:id/step", (req, res) => {
  const { id } = req.params;
  const task = agentTasks.find(t => t.id === id);
  
  if (!task) {
    return res.status(404).json({ error: "Task worktree not found" });
  }
  
  if (task.status === "RUNNING") {
    task.progress = Math.min(100, task.progress + 20);
    const stepLog = `[Terminal] Executing automated test suite... (${task.progress}% complete)`;
    task.logs.push(stepLog);
    broadcastTerminalLog(stepLog, "Terminal");
    if (task.progress >= 80 && task.mode === "native") {
      task.status = "AWAITING_APPROVAL";
      task.logs.push("[JSON-RPC] Tool Call: request_diff_approval generated.");
      task.logs.push("[Twilio API] SMS notification triggered for human-in-the-loop sign-off.");
      task.audioMessage = `Agent completed code synthesis for Issue #${id}. Awaiting human diff approval.`;
      broadcastTerminalLog("[JSON-RPC] Tool Call: request_diff_approval generated. Awaiting human diff approval.", "JSON-RPC");
    } else if (task.progress >= 100) {
      task.status = "COMPLETED";
      task.logs.push("[Terminal] $ git push origin agent-" + id);
      task.logs.push("[Railway PTY] Task finished successfully.");
      task.audioMessage = `Agent successfully completed Issue #${id}. Worktree ready for deployment.`;
      broadcastTerminalLog("[Terminal] $ git push origin agent-" + id, "Terminal");
      broadcastTerminalLog("[Railway PTY] Task finished successfully.", "Railway");
    }
  }
  
  res.json({ success: true, task });
});

// POST send simulated Twilio alert SMS / WhatsApp
agentsRouter.post("/api/agents/alerts/twilio", (req, res) => {
  const { phone = "+1 (555) 019-2834", message, channel = "SMS" } = req.body;
  res.json({
    success: true,
    sid: `SM_${Math.random().toString(36).substring(2, 12)}`,
    channel,
    recipient: phone,
    status: "delivered",
    timestamp: new Date().toISOString(),
    payload: message || "URGENT [Twilio Alert]: Agent Claude requires human approval for destructive schema change in worktree .worktrees/agent-issue-101."
  });
});
