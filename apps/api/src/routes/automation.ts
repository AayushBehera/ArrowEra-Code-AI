import { Router } from "express";
import { getActiveModelName, getGeminiClient, isAIConfigured } from "../config/ai";

export const automationRouter = Router();

automationRouter.post("/api/automation/plan", async (req, res) => {
  const { goal = "", context = "" } = req.body || {};
  const ai = getGeminiClient();

  if (ai && isAIConfigured()) {
    try {
      const prompt = `Generate a structured automation workflow plan for:
Goal: "${goal}"
Context: "${context}"

Respond ONLY in JSON format:
{
  "goal": string,
  "summary": string,
  "workflow_type": string,
  "estimated_complexity": "low" | "medium" | "high",
  "steps": [
    {
      "id": string,
      "title": string,
      "purpose": string,
      "status": string,
      "inputs": string[],
      "outputs": string[],
      "tooling": string[]
    }
  ],
  "risks": string[],
  "success_metrics": string[]
}`;
      const response = await ai.models.generateContent({
        model: getActiveModelName(),
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });
      return res.json(JSON.parse(response.text || "{}"));
    } catch (e) {
      console.warn("Automation plan error:", e);
    }
  }

  res.json({
    goal,
    summary: `Structured execution plan designed to accomplish: "${goal}".`,
    workflow_type: "Sequential Agent Pipeline",
    estimated_complexity: "medium",
    steps: [
      {
        id: "step-1",
        title: "Requirement Ingestion & Parsing",
        purpose: "Extract parameters, validate input constraints, and construct task context.",
        status: "completed",
        inputs: ["User Goal", "Context String"],
        outputs: ["Parsed Spec"],
        tooling: ["Validator", "Parser"],
      },
      {
        id: "step-2",
        title: "Autonomous Processing Stage",
        purpose: "Execute core logic, run transformations, and generate primary outputs.",
        status: "in_progress",
        inputs: ["Parsed Spec"],
        outputs: ["Execution Artifacts"],
        tooling: ["AI Core Engine", "Transformation Tools"],
      },
      {
        id: "step-3",
        title: "Validation & Delivery",
        purpose: "Verify results against quality constraints and format output for delivery.",
        status: "planned",
        inputs: ["Execution Artifacts"],
        outputs: ["Final Delivery"],
        tooling: ["Verification Suite"],
      },
    ],
    risks: [
      "Input ambiguity in context specifications",
      "External dependency timeout risks",
    ],
    success_metrics: [
      "100% step completion rate",
      "Output matches target criteria",
    ],
  });
});
