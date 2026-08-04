import { auth, syncWorkspaceToFirestore } from "./firebase.js";

export const ROUTES = [
  {
    path: "/chat",
    key: "chat",
    title: "Chat Workspace",
    description: "Conversational AI OS interface with slash commands and integrated tools.",
    short: "CH",
    category: "Main",
  },
  {
    path: "/code",
    key: "code",
    title: "Code Studio",
    description: "Professional AI IDE workspace with file explorer, code editor, and AI terminal.",
    short: "CS",
    category: "Main",
  },
  {
    path: "/agents",
    key: "agents",
    title: "Multi-Agent Workspace",
    description: "Orchestrate concurrent AI coding agents in isolated Git worktrees with audio & diff gates.",
    short: "AG",
    category: "Main",
  },
  {
    path: "/batch",
    key: "batch",
    title: "Batch Analysis",
    description: "Submit multiple code or text inputs and process aggregate AI results.",
    short: "BA",
    category: "Tools",
  },
  {
    path: "/patterns",
    key: "patterns",
    title: "Knowledge & Patterns",
    description: "Review cognitive signals, distortion patterns, and clarity trends.",
    short: "KP",
    category: "Tools",
  },
  {
    path: "/drift",
    key: "drift",
    title: "Drift Analysis",
    description: "Compare baseline vs current thinking states for cognitive variance.",
    short: "DA",
    category: "Tools",
  },
  {
    path: "/fingerprint",
    key: "fingerprint",
    title: "Fingerprint Profiler",
    description: "Generate structured cognitive profiles using centralized AI models.",
    short: "FP",
    category: "Tools",
  },
  {
    path: "/training",
    key: "training",
    title: "AI Training Studio",
    description: "Curate datasets and simulate local model training pipelines.",
    short: "TR",
    category: "Tools",
  },
  {
    path: "/automation",
    key: "automation",
    title: "Workflows & Automation",
    description: "Generate automated multi-step backend goal execution plans.",
    short: "AU",
    category: "Tools",
  },
  {
    path: "/status",
    key: "status",
    title: "System & Engine Telemetry",
    description: "Real-time AI engine status, security checklist, and infrastructure health.",
    short: "ST",
    category: "Platform",
  },
  {
    path: "/stack",
    key: "stack",
    title: "9-Tool SaaS Architecture",
    description: "Configure Supabase, Claude, Vercel, Railway, Stripe, ElevenLabs, Twilio, Sentry & PostHog.",
    short: "STK",
    category: "Platform",
  },
  {
    path: "/developers",
    key: "developers",
    title: "Developer Portal",
    description: "Interactive OpenAPI / Swagger documentation and endpoints catalog.",
    short: "API",
    category: "Platform",
  },
  {
    path: "/security",
    key: "security",
    title: "Security & Trust",
    description: "Zero Trust specifications, CSRF protection, and audit controls.",
    short: "SEC",
    category: "Platform",
  },
  {
    path: "/ai-policy",
    key: "ai-policy",
    title: "AI Usage Policy",
    description: "Responsible AI guidelines, safety disclaimers, and guardrails.",
    short: "AI",
    category: "Governance",
  },
  {
    path: "/privacy",
    key: "privacy",
    title: "Privacy Policy",
    description: "DPDP Act 2023 compliance, data encryption, and terms of service.",
    short: "LEG",
    category: "Governance",
  },
];

export const routeMap = new Map(ROUTES.map((route) => [route.path, route]));

export function createInitialState() {
  return {
    user: null,
    authLoading: true,
    profileModalOpen: false,
    route: "/chat",
    health: {
      status: "checking",
      model: "gemini-3.6-flash",
      mode: "Online",
    },
    systemStatus: null,
    securityChecklist: null,
    changelogData: null,
    privacyData: null,
    termsData: null,
    cookiesData: null,
    sessions: [],
    activeSessionId: null,
    messages: [],
    cookieAccepted: localStorage.getItem("arrowera_cookie_consent") === "true",
    toast: null,
    commandPaletteOpen: false,
    commandPaletteQuery: "",
    rightPanelOpen: false,
    sidebarCollapsed: false,
    activeMode: "General Chat",
    activePills: ["Gemini 3.6 Flash", "Full Context Window"],
    slashMenuOpen: false,
    slashMenuQuery: "",
    collapsedSections: {
      tools: true,
      platform: true,
      governance: true,
    },
    openFolderModal: false,
    workspaces: loadWorkspacesFromStorage(),
    activeWorkspaceName: "ArrowEra Monorepo",
    indexedFilesCount: Object.keys((loadWorkspacesFromStorage()["ArrowEra Monorepo"] || {}).files || {}).length || 8,
    codeStudio: {
      activeFile: "apps/api/src/routes/chat.ts",
      activeTab: "editor",
      codeContent: (loadWorkspacesFromStorage()["ArrowEra Monorepo"] || {}).files?.["apps/api/src/routes/chat.ts"] || "",
      terminalLogs: [
        "[ArrowEra IDE] Workspace initialized successfully.",
        `[Workspace] Loaded "ArrowEra Monorepo" from local storage.`,
        "[Compiler] Build status: 0 errors, 0 warnings.",
        "[AI Engine] Proxy attached to gemini-3.6-flash.",
      ],
    },
    chat: { draft: "", sending: false, error: "" },
    batch: { input: "", loading: false, error: "", result: null },
    patterns: { limit: 100, loading: false, error: "", result: null },
    drift: { baseline: "", current: "", loading: false, error: "", result: null },
    fingerprint: { input: "", loading: false, error: "", result: null },
    training: {
      minQuality: 0.7,
      curatedOnly: true,
      loading: false,
      error: "",
      stats: null,
      dataset: null,
      prepared: null,
      simulation: null,
      exportPath: "",
    },
    automation: { goal: "", context: "", loading: false, error: "", result: null },
    agents: {
      activeMode: "native", // 'native' (T3.Code inline diffs) or 'shell' (PTY streaming)
      activeTaskId: "issue-101",
      loading: false,
      error: "",
      tasks: [
        {
          id: "issue-101",
          title: "Optimize Auth RLS Policies in Supabase Postgres",
          agent: "Claude 3.5 Sonnet (Driver API)",
          worktree: ".worktrees/agent-issue-101",
          status: "AWAITING_APPROVAL",
          mode: "native",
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
      ]
    },
    stack: {
      loading: false,
      error: "",
      telemetry: {
        firebase: {
          name: "Google Firebase (Firestore & Auth)",
          status: "Connected",
          role: "Cloud Persistence, Google OAuth & ABAC Zero-Trust Rules",
          detail: "Google Cloud Firestore Enterprise (us-west1) with Attribute-Based Access Control (ABAC) enforced via firestore.rules.",
          metrics: { auth_provider: "Google OAuth 2.0", rules_version: "v2", collections_indexed: 3, connection: "Online" }
        },
        supabase: {
          name: "Supabase (Postgres & Auth)",
          status: "Connected",
          role: "Primary Database, Auth, RLS & Realtime Sync",
          detail: "PostgreSQL 16.2 running with Row Level Security (RLS) enforced. Realtime WebSockets active for multi-agent task state.",
          metrics: { active_connections: 18, rls_policies_active: 24, latency_ms: 14, ws_subscribers: 6 }
        },
        claude: {
          name: "Claude Code / Anthropic API",
          status: "Active",
          role: "Core AI Engine & Code Generation Driver",
          detail: "@anthropic-ai/sdk configured with Claude 3.5 Sonnet & Codex Pro fallback. Generating AST tool calls and structured diffs.",
          metrics: { tokens_consumed: 142850, generation_rate: "4,120 tok/sec", active_worktrees: 3, tool_calls_today: 84 }
        },
        vercel: {
          name: "Vercel Frontend & Edge Hosting",
          status: "Deployed",
          role: "High-performance Next.js App Router & Edge API Routes",
          detail: "Next.js 15 (React 19, TypeScript) hosted on Vercel Global Edge Network (sfo1/iad1) with Tailwind CSS + Shadcn UI.",
          metrics: { edge_requests_24h: "48,210", cache_hit_rate: "94.2%", avg_edge_latency: "22ms", deployments_today: 4 }
        },
        railway: {
          name: "Railway Backend & PTY Orchestrator",
          status: "Running",
          role: "Docker containerized Node.js PTY process manager & Git worktree host",
          detail: "Running node-pty inside isolated Docker containers on Railway infrastructure. Spawns virtual terminal tabs over WebSockets.",
          metrics: { containers_running: 4, active_pty_sessions: 3, memory_usage: "1.2 GB / 4.0 GB", uptime: "99.98%" }
        },
        stripe: {
          name: "Stripe Subscriptions & Metering",
          status: "Active",
          role: "Meter-based billing for compute minutes & agent token consumption",
          detail: "Stripe Checkout & Webhook event listeners active. Tracking agent execution runtimes at $0.003 / agent-minute.",
          metrics: { plan: "Pro SaaS ($49/mo)", compute_minutes_used: 1420, minutes_limit: 5000, unbilled_metered_cost: "$14.82" }
        },
        elevenlabs: {
          name: "ElevenLabs Voice AI Synthesis",
          status: "Enabled",
          role: "Real-time audio status updates & voice-assisted prompt input",
          detail: "ElevenLabs TTS REST API v1 active using Rachel (21m00Tcm4TlvDq8ikWAM) neural voice model for developer notifications.",
          metrics: { audio_summaries_generated: 42, avg_synthesis_time: "380ms", voice_prompt_sessions: 12, quality: "Ultra HD 44.1kHz" }
        },
        twilio: {
          name: "Twilio SMS & WhatsApp Push Alerts",
          status: "Configured",
          role: "Urgent SMS/WhatsApp alerts for critical build failures & human approvals",
          detail: "Twilio Messaging API connected. Dispatches instant notifications when agent tasks enter AWAITING_APPROVAL state.",
          metrics: { alerts_dispatched: 14, delivery_rate: "100%", sms_channel: "+1 (800) 555-0199", whatsapp_enabled: true }
        },
        sentry: {
          name: "Sentry Full-Stack Observability",
          status: "Monitoring",
          role: "Full-stack error tracking across Vercel frontend & Railway backend workers",
          detail: "@sentry/nextjs and @sentry/node initialized with release tag v2.4.0-pro. Error boundaries capturing unhandled exceptions.",
          metrics: { unhandled_exceptions: 0, transactions_traced: "18,420", apdex_score: "0.99", alert_rules_active: 8 }
        },
        posthog: {
          name: "PostHog Analytics & Feature Flags",
          status: "Recording",
          role: "Product analytics, session replays & feature flags for developer workflows",
          detail: "posthog-js and posthog-node tracking developer UX events, terminal interactions, and feature flags in real-time.",
          metrics: { session_replays_active: 4, feature_flags_enabled: 6, total_events_24h: "12,840", a_b_tests_running: 2 }
        }
      }
    },
  };
}

export function getDefaultWorkspaces() {
  return {
    "ArrowEra Monorepo": {
      name: "ArrowEra Monorepo",
      description: "Root repository • TypeScript, Python, Express, Web",
      files: {
        "apps/api/src/routes/chat.ts": `import { Router } from "express";
import { getActiveModelName, getGeminiClient } from "../config/ai";

export const chatRouter = Router();

chatRouter.post("/", async (req, res) => {
  const { prompt } = req.body;
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: getActiveModelName(),
    contents: prompt,
  });
  return res.json({ text: response.text });
});`,
        "apps/api/src/routes/cognitive.ts": `import { Router } from "express";
import { getActiveModelName, getGeminiClient } from "../config/ai";

export const cognitiveRouter = Router();

cognitiveRouter.post("/fingerprint", async (req, res) => {
  const { text } = req.body;
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: getActiveModelName(),
    contents: \`Analyze cognitive distortions: \${text}\`,
    config: { responseMimeType: "application/json" },
  });
  return res.json(JSON.parse(response.text || "{}"));
});`,
        "apps/api/src/config/ai.ts": `import { GoogleGenAI } from "@google/genai";

export function getActiveModelName(): string {
  return process.env.GEMINI_MODEL || "gemini-3.6-flash";
}

export function getGeminiClient(): GoogleGenAI | null {
  if (process.env.GEMINI_API_KEY) {
    return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return null;
}`,
        "web/src/app.js": `import { renderShell } from "./views.js";
import { createInitialState } from "./config.js";

const state = createInitialState();
document.addEventListener("DOMContentLoaded", () => {
  console.log("ArrowEra Web Workspace Initialized");
});`,
        "web/src/views.js": `export function renderShell({ state }) {
  return \`<main class="app-container">Active view: \${state.route}</main>\`;
}`,
        "web/src/style.css": `/* ArrowEra Core CSS */
:root {
  --bg: #0d0f12;
  --panel: #161a20;
  --text: #e2e8f0;
}
body { background: var(--bg); color: var(--text); font-family: sans-serif; }`,
        "arrowera/core/orchestration/smart_router.py": `class SmartRouter:
    def __init__(self):
        self.default_model = "gemini-3.6-flash"
    
    def route_request(self, payload):
        print(f"[SmartRouter] Routing payload via {self.default_model}")
        return {"status": "routed", "model": self.default_model}`,
        "README.md": `# ArrowEra Monorepo
Welcome to the ArrowEra conversational workspace and IDE.
- apps/api: Backend Express services
- web: Frontend SPA client
- arrowera/core: Python orchestration engine`
      }
    },
    "apps/api (Backend Service)": {
      name: "apps/api (Backend Service)",
      description: "Node.js, Express, Swagger, Gemini SDK",
      files: {
        "src/routes/chat.ts": `import { Router } from "express";
import { getActiveModelName, getGeminiClient } from "../config/ai";

export const chatRouter = Router();

chatRouter.post("/", async (req, res) => {
  const { prompt } = req.body;
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: getActiveModelName(),
    contents: prompt,
  });
  return res.json({ text: response.text });
});`,
        "src/routes/cognitive.ts": `import { Router } from "express";
import { getActiveModelName, getGeminiClient } from "../config/ai";

export const cognitiveRouter = Router();

cognitiveRouter.post("/fingerprint", async (req, res) => {
  const { text } = req.body;
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: getActiveModelName(),
    contents: \`Analyze cognitive distortions: \${text}\`,
  });
  return res.json({ result: response.text });
});`,
        "src/config/ai.ts": `import { GoogleGenAI } from "@google/genai";

export function getActiveModelName(): string {
  return "gemini-3.6-flash";
}`,
        "package.json": `{
  "name": "@arrowera/api",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "express": "^4.18.2",
    "@google/genai": "^0.1.2"
  }
}`
      }
    },
    "arrowera/core (Engine)": {
      name: "arrowera/core (Engine)",
      description: "Python, SmartRouter, Orchestration",
      files: {
        "orchestration/smart_router.py": `class SmartRouter:
    def __init__(self):
        self.default_model = "gemini-3.6-flash"
    
    def route_request(self, payload):
        return {"status": "routed", "model": self.default_model}`,
        "models/cognitive_drift.py": `def calculate_drift(baseline, current):
    # Calculate cognitive variance and distortion drift
    return {"drift_score": 0.14, "status": "stable"}`,
        "agents/research_agent.py": `class DeepResearchAgent:
    def execute_plan(self, goal):
        return f"[ResearchAgent] Executing deep investigation for: {goal}"`,
        "config.yaml": `engine:
  mode: autonomous
  max_retries: 3
  model_fallback: gemini-3.6-flash`
      }
    },
    "web (Frontend Workspace)": {
      name: "web (Frontend Workspace)",
      description: "Vanilla JS, CSS3, SPA Router",
      files: {
        "src/app.js": `import { renderShell } from "./views.js";
console.log("Frontend Workspace SPA Router Active");`,
        "src/views.js": `export function renderShell({ state }) {
  return \`<main class="app-container">Active view: \${state.route}</main>\`;
}`,
        "src/style.css": `body { margin: 0; padding: 0; background: #0b0e11; color: #fff; }`,
        "index.html": `<!DOCTYPE html>
<html>
  <head><title>ArrowEra SPA</title></head>
  <body><div id="app"></div></body>
</html>`
      }
    },
    "Local Storage Workspace (Custom)": {
      name: "Local Storage Workspace (Custom)",
      description: "Persisted in browser localStorage • Create or upload local files",
      files: {
        "scratchpad.ts": `// Custom Local Storage Script
// You can edit this file, create new files, or import local files from disk!

export function greetLocalWorkspace(): string {
  return "Hello from your persistent local storage workspace!";
}

console.log(greetLocalWorkspace());`,
        "notes.md": `# Custom Local Storage Workspace
Use the buttons above to:
- 📁 Open a local folder from disk
- 📄 Upload files from your machine
- ➕ Create custom files stored in browser localStorage
- 💾 Automatically persist code edits across browser refreshes`
      }
    }
  };
}

export function loadWorkspacesFromStorage() {
  const defaults = getDefaultWorkspaces();
  try {
    const saved = localStorage.getItem("arrowera_workspaces");
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaults, ...parsed };
    }
  } catch (e) {
    console.warn("Failed to load workspaces from localStorage", e);
  }
  return defaults;
}

export function saveWorkspacesToStorage(workspaces) {
  try {
    localStorage.setItem("arrowera_workspaces", JSON.stringify(workspaces));
    if (auth?.currentUser && workspaces) {
      Object.keys(workspaces).forEach((wsId) => {
        syncWorkspaceToFirestore(auth.currentUser.uid, wsId, workspaces[wsId]);
      });
    }
  } catch (e) {
    console.warn("Failed to save workspaces to localStorage/Firestore", e);
  }
}
