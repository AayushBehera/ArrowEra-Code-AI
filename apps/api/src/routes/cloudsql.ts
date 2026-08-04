// apps/api/src/routes/cloudsql.ts
import { Router } from "express";
import { requireAuth, AuthRequest } from "../../../../src/middleware/auth.ts";
import { db } from "../../../../src/db/index.ts";
import { workspaces, agentTasks, users } from "../../../../src/db/schema.ts";
import { eq, desc } from "drizzle-orm";

export const cloudSqlRouter = Router();

// Public status endpoint (returns sanitized connection health)
cloudSqlRouter.get("/api/db/status", async (req, res) => {
  try {
    await db.select().from(users).limit(1);
    res.json({
      status: "connected",
      engine: "Google Cloud SQL (PostgreSQL)",
      pool: "active",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Cloud SQL status check failed:", error);
    res.status(503).json({
      status: "error",
      message: "Database temporarily unreachable or initializing."
    });
  }
});

// Protected endpoint: Get current user profile and stats from Cloud SQL
cloudSqlRouter.get("/api/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) {
      return res.status(404).json({ error: "User profile not found in database" });
    }
    const userWorkspaces = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.userId, req.dbUser.id))
      .orderBy(desc(workspaces.createdAt));

    const userTasks = await db
      .select()
      .from(agentTasks)
      .where(eq(agentTasks.userId, req.dbUser.id))
      .orderBy(desc(agentTasks.createdAt));

    res.json({
      user: req.dbUser,
      workspaces: userWorkspaces,
      tasks: userTasks,
    });
  } catch (error) {
    console.error("Failed to fetch user data:", error);
    res.status(500).json({ error: "Failed to fetch user data from database." });
  }
});

// Protected endpoint: Create workspace
cloudSqlRouter.post("/api/workspaces", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Workspace name is required" });
    }
    const newWorkspace = await db
      .insert(workspaces)
      .values({
        userId: req.dbUser.id,
        name: String(name).trim(),
        description: description ? String(description).trim() : "",
      })
      .returning();

    res.status(201).json(newWorkspace[0]);
  } catch (error) {
    console.error("Failed to create workspace:", error);
    res.status(500).json({ error: "Failed to create workspace." });
  }
});

// Protected endpoint: Sync agent task to PostgreSQL
cloudSqlRouter.post("/api/db/tasks", requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.dbUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const { taskId, title, agent, worktree, status, mode, progress } = req.body;
    const taskRecord = await db
      .insert(agentTasks)
      .values({
        userId: req.dbUser.id,
        taskId: String(taskId),
        title: String(title),
        agent: String(agent || "Coder-V2"),
        worktree: String(worktree || ""),
        status: String(status || "RUNNING"),
        mode: String(mode || "native"),
        progress: Number(progress || 0),
      })
      .onConflictDoUpdate({
        target: agentTasks.taskId,
        set: {
          status: String(status || "RUNNING"),
          progress: Number(progress || 0),
        },
      })
      .returning();

    res.json(taskRecord[0]);
  } catch (error) {
    console.error("Failed to sync task to database:", error);
    res.status(500).json({ error: "Failed to sync task to database." });
  }
});
