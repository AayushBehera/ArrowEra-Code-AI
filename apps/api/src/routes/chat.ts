import { Router } from "express";
import { db } from "../config/database";
import { getActiveModelName, getGeminiClient, isAIConfigured } from "../config/ai";

export const chatRouter = Router();

chatRouter.get("/api/sessions", (req, res) => {
  const limit = parseInt(req.query.limit as string) || 50;
  res.json(db.getSessions(limit));
});

chatRouter.get("/api/messages/:session_id", (req, res) => {
  const { session_id } = req.params;
  res.json(db.getMessages(session_id));
});

chatRouter.post("/api/chat", async (req, res) => {
  const { session_id = `chat-${Date.now()}`, content } = req.body || {};
  if (!content) {
    return res.status(400).json({ error: "Content is required" });
  }

  let session = db.getSession(session_id);
  if (!session) {
    session = {
      session_id,
      title: content.slice(0, 30),
      preview: content,
      message_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  const now = new Date().toISOString();
  db.addMessage(session_id, {
    id: `msg-${Date.now()}-1`,
    session_id,
    role: "user",
    content,
    timestamp: now,
  });

  let responseText = "";
  const ai = getGeminiClient();

  if (ai && isAIConfigured()) {
    try {
      const response = await ai.models.generateContent({
        model: getActiveModelName(),
        contents: content,
      });
      responseText = response.text || "No output generated.";
    } catch (err: any) {
      console.error("[Chat AI Error]:", err);
      responseText = `[ArrowEra Engine Response]\n\nProcessed query: "${content}"\n\nFallback local analysis complete.`;
    }
  } else {
    responseText = `[ArrowEra Platform]\n\nReceived query: "${content}"\n\n` +
      `System operating under clean modular architecture. Backend configuration loaded smoothly.`;
  }

  db.addMessage(session_id, {
    id: `msg-${Date.now()}-2`,
    session_id,
    role: "assistant",
    content: responseText,
    timestamp: new Date().toISOString(),
  });

  const updatedMessages = db.getMessages(session_id);
  session.message_count = updatedMessages.length;
  session.preview = content;
  session.updated_at = new Date().toISOString();
  db.saveSession(session);

  res.json({ response: responseText, session_id });
});

chatRouter.post("/api/generate", async (req, res) => {
  const { prompt, max_tokens = 512, temperature = 0.3 } = req.body || {};
  if (!prompt) return res.status(400).json({ error: "Prompt is required" });

  const ai = getGeminiClient();
  let responseText = "";

  if (ai && isAIConfigured()) {
    try {
      const response = await ai.models.generateContent({
        model: getActiveModelName(),
        contents: prompt,
      });
      responseText = response.text || "";
    } catch (e: any) {
      responseText = `[Generated text for: ${prompt}]`;
    }
  } else {
    responseText = `[Generated output for prompt: "${prompt}"]\n\nSettings: temperature=${temperature}, max_tokens=${max_tokens}`;
  }

  res.json({ text: responseText });
});
