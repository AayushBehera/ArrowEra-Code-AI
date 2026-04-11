export const ROUTES = [
  {
    path: "/chat",
    key: "chat",
    title: "Chat",
    description: "Conversational workspace with isolated history and a dedicated AI assistant flow.",
    short: "CH",
  },
  {
    path: "/batch",
    key: "batch",
    title: "Batch Analysis",
    description: "Submit multiple texts, analyze them through the backend pipeline, and review aggregate results.",
    short: "BA",
  },
  {
    path: "/patterns",
    key: "patterns",
    title: "Pattern Report",
    description: "Review dominant distortions, clarity trends, and recurring cognitive signals from stored analyses.",
    short: "PR",
  },
  {
    path: "/drift",
    key: "drift",
    title: "Drift Analysis",
    description: "Compare baseline and current thinking states to detect increasing, decreasing, or stable movement.",
    short: "DA",
  },
  {
    path: "/fingerprint",
    key: "fingerprint",
    title: "Fingerprint",
    description: "Generate a structured cognitive profile from text using the centralized AI analysis engine.",
    short: "FP",
  },
  {
    path: "/training",
    key: "training",
    title: "AI Training",
    description: "Preview the dataset, prepare training-ready records, and simulate the current training pipeline.",
    short: "TR",
  },
  {
    path: "/automation",
    key: "automation",
    title: "Automation",
    description: "Turn a goal into a backend-generated workflow plan with ordered steps and delivery criteria.",
    short: "AU",
  },
];

export const routeMap = new Map(ROUTES.map((route) => [route.path, route]));

export function createInitialState() {
  return {
    route: "/chat",
    health: {
      status: "checking",
      model: "Unknown",
      mode: "Unavailable",
    },
    sessions: [],
    activeSessionId: null,
    messages: [],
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
  };
}
