import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { configureSecurityHeaders } from "./config/security";
import { swaggerDocument } from "./config/swagger";
import { csrfTokenHandler, doubleCsrfProtection, handleCsrfError } from "./config/csrf";
import { validateEnvironment } from "./config/validator";
import { healthRouter } from "./routes/health";
import { chatRouter } from "./routes/chat";
import { cognitiveRouter } from "./routes/cognitive";
import { trainingRouter } from "./routes/training";
import { automationRouter } from "./routes/automation";
import { agentsRouter } from "./routes/agents";
import { stackRouter } from "./routes/stack";
import { cloudSqlRouter } from "./routes/cloudsql";
import { setupWebSocketBridge, broadcastTerminalLog, getActiveWsClientCount, getWebSocketServer } from "./services/wsBridge";

export * from "./services/wsBridge";

export function createApiApp() {
  // Validate environment variables on startup
  validateEnvironment();

  const app = express();

  // Enable trust proxy for reverse proxy environments (Cloud Run / Nginx)
  app.set("trust proxy", 1);

  app.use(cors());
  app.use(cookieParser());
  app.use(express.json({ limit: "10mb" }));
  app.use(configureSecurityHeaders);

  // Serve Swagger UI documentation
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  app.get("/api/docs/openapi.json", (req, res) => res.json(swaggerDocument));

  // CSRF Token Generation Endpoint
  app.get("/api/csrf-token", csrfTokenHandler);

  // General API Rate Limiter: 100 requests per 15 minutes
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests from this IP, please try again after 15 minutes." },
  });

  // Strict Rate Limiter for AI, Chat, and Automation endpoints: 30 requests per minute
  const aiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Rate limit exceeded for AI/Automation endpoints. Please slow down." },
  });

  // Apply general rate limit to all /api routes
  app.use("/api", generalLimiter);

  // Apply strict rate limiter to specific AI and automation routes
  app.use(["/api/chat", "/api/generate", "/api/automation/plan", "/api/batch-analyze"], aiLimiter);

  // Apply CSRF Protection to state-changing POST/PUT/DELETE requests (optional for internal dev mode)
  if (process.env.ENABLE_CSRF_PROTECTION === "true") {
    app.use("/api", doubleCsrfProtection);
  }

  // Mount API routers
  app.use(healthRouter);
  app.use(chatRouter);
  app.use(cognitiveRouter);
  app.use(trainingRouter);
  app.use(automationRouter);
  app.use(agentsRouter);
  app.use(stackRouter);
  app.use(cloudSqlRouter);

  // CSRF Error Handler
  app.use(handleCsrfError);

  // WebSocket Bridge Status & Broadcast Endpoints
  app.get("/api/ws/status", (req, res) => {
    res.json({
      success: true,
      activeClients: getActiveWsClientCount(),
      wsEndpoint: "/api/ws/terminal",
      status: getWebSocketServer() ? "online" : "ready"
    });
  });

  app.post("/api/ws/broadcast", (req, res) => {
    const { message, source = "API Broadcast" } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }
    broadcastTerminalLog(message, source);
    res.json({ success: true, broadcastedTo: getActiveWsClientCount() });
  });

  // Automatically attach WebSocket upgrade bridge when HTTP server listen is invoked
  const originalListen = app.listen.bind(app);
  app.listen = function (...args: any[]) {
    const server = originalListen(...args);
    setupWebSocketBridge(server);
    return server;
  } as any;

  return app;
}

