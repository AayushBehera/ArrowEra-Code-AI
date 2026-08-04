export const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "ArrowEra Platform API",
    version: "0.2.0",
    description:
      "Comprehensive REST API specification for ArrowEra AI Platform, including Chat, Cognitive Analysis, Model Training, and Autonomous Workflows.",
    contact: {
      name: "ArrowEra Platform Engineering",
      email: "support@arrowera.ai",
    },
  },
  servers: [
    {
      url: "/",
      description: "Current Server Instance",
    },
  ],
  paths: {
    "/health": {
      get: {
        summary: "System Health Check",
        tags: ["Health & System"],
        responses: {
          "200": {
            description: "Server readiness status",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    status: { type: "string", example: "ready" },
                    model: { type: "string", example: "gemini-3.6-flash" },
                    mode: { type: "string", example: "Online" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/status": {
      get: {
        summary: "API Operational Status",
        tags: ["Health & System"],
        responses: {
          "200": {
            description: "API loaded state",
          },
        },
      },
    },
    "/api/csrf-token": {
      get: {
        summary: "Get CSRF Token",
        tags: ["Security & Auth"],
        description: "Retrieves a new CSRF token to pass in the 'x-csrf-token' header for state-changing POST requests.",
        responses: {
          "200": {
            description: "CSRF token generated successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    csrfToken: { type: "string", example: "6f9a...83d2" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/system-status": {
      get: {
        summary: "Detailed System & AI Engine Status",
        tags: ["Health & System"],
        responses: {
          "200": {
            description: "System metrics and engine telemetry",
          },
        },
      },
    },
    "/api/sessions": {
      get: {
        summary: "List Active Chat Sessions",
        tags: ["Chat & AI Interaction"],
        parameters: [
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer", default: 50 },
            description: "Max sessions to retrieve",
          },
        ],
        responses: {
          "200": {
            description: "List of chat sessions",
          },
        },
      },
    },
    "/api/messages/{session_id}": {
      get: {
        summary: "Get Session Message History",
        tags: ["Chat & AI Interaction"],
        parameters: [
          {
            name: "session_id",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "Unique Session ID",
          },
        ],
        responses: {
          "200": {
            description: "Array of session messages",
          },
        },
      },
    },
    "/api/chat": {
      post: {
        summary: "Send Message to AI Assistant",
        tags: ["Chat & AI Interaction"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["content"],
                properties: {
                  session_id: { type: "string", example: "chat-123456" },
                  content: { type: "string", example: "How do I optimize Node.js memory footprint?" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "AI response and updated session ID",
          },
        },
      },
    },
    "/api/generate": {
      post: {
        summary: "Raw Text Generation Endpoint",
        tags: ["Chat & AI Interaction"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["prompt"],
                properties: {
                  prompt: { type: "string", example: "Summarize the key principles of clean monorepo architecture." },
                  max_tokens: { type: "integer", default: 512 },
                  temperature: { type: "number", default: 0.3 },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Generated response text",
          },
        },
      },
    },
    "/api/batch-analyze": {
      post: {
        summary: "Batch Cognitive Distortion Analysis",
        tags: ["Cognitive Analysis"],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["texts"],
                properties: {
                  texts: {
                    type: "array",
                    items: { type: "string" },
                    example: ["If this deploy fails, everything is ruined.", "We must refactor all routing tomorrow."],
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Cognitive distortion breakdown and clarity scores",
          },
        },
      },
    },
    "/api/pattern-report": {
      post: {
        summary: "Compile Cognitive Pattern Report",
        tags: ["Cognitive Analysis"],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  limit: { type: "integer", default: 100 },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Aggregated pattern statistics and analysis",
          },
        },
      },
    },
    "/api/drift-analysis": {
      post: {
        summary: "Cognitive Drift Analysis",
        tags: ["Cognitive Analysis"],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  baseline: { type: "string", example: "Explore initial system design ideas." },
                  current: { type: "string", example: "Execute modular REST API implementation with explicit schemas." },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Drift detection results and shift trajectory",
          },
        },
      },
    },
    "/api/generate-fingerprint": {
      post: {
        summary: "Generate Cognitive Fingerprint",
        tags: ["Cognitive Analysis"],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  text: { type: "string", example: "Deconstruct system layers into isolated domain routers." },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Cognitive fingerprint and thinking style metrics",
          },
        },
      },
    },
    "/api/training/stats": {
      get: {
        summary: "Training Dataset Statistics",
        tags: ["Dataset & Fine-Tuning"],
        responses: {
          "200": {
            description: "Curated dataset sample metrics",
          },
        },
      },
    },
    "/api/training/dataset": {
      get: {
        summary: "Retrieve Training Dataset",
        tags: ["Dataset & Fine-Tuning"],
        parameters: [
          {
            name: "curated_only",
            in: "query",
            required: false,
            schema: { type: "boolean", default: false },
          },
        ],
        responses: {
          "200": {
            description: "Training dataset samples",
          },
        },
      },
    },
    "/api/training/prepare": {
      post: {
        summary: "Prepare Dataset for Fine-Tuning",
        tags: ["Dataset & Fine-Tuning"],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  min_quality: { type: "number", default: 0.7 },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Prepared fine-tuning dataset preview",
          },
        },
      },
    },
    "/api/training/simulate": {
      post: {
        summary: "Simulate Fine-Tuning Pipeline Step",
        tags: ["Dataset & Fine-Tuning"],
        responses: {
          "200": {
            description: "Pipeline simulation status",
          },
        },
      },
    },
    "/api/training/curate": {
      post: {
        summary: "Curate Dataset Records",
        tags: ["Dataset & Fine-Tuning"],
        responses: {
          "200": {
            description: "Curation result summary",
          },
        },
      },
    },
    "/api/training/export": {
      post: {
        summary: "Export Training Dataset File",
        tags: ["Dataset & Fine-Tuning"],
        responses: {
          "200": {
            description: "Export file location and status",
          },
        },
      },
    },
    "/api/automation/plan": {
      post: {
        summary: "Generate Autonomous Workflow Plan",
        tags: ["Autonomous Workflows"],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  goal: { type: "string", example: "Automate API document generation and schema validation." },
                  context: { type: "string", example: "Express Node.js application running behind Cloud Run." },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Structured workflow execution steps and metrics",
          },
        },
      },
    },
  },
};
