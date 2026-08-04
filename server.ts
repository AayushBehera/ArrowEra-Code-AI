import path from "path";
import express from "express";
import { createServer as createViteServer } from "vite";
import { createApiApp } from "./apps/api/src/app";
import { config } from "./apps/api/src/config/env";

const PORT = config.server.port || 3000;

async function startServer() {
  const app = createApiApp();

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      root: path.join(process.cwd(), "web"),
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "web/dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[ArrowEra Platform] Running on http://0.0.0.0:${PORT} (Mode: ${process.env.NODE_ENV || "development"})`);
  });
}

startServer();
