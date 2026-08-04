"""Automation planning engine for task-to-workflow simulation."""

import json
import logging
import re
from datetime import datetime
from typing import Any, Dict, List, Optional

from ..core.ai_core import get_ai_core

logger = logging.getLogger(__name__)


class AutomationEngine:
    """Builds structured automation plans from user goals."""

    def __init__(self):
        self.ai = get_ai_core()

    def plan_workflow(self, goal: str, context: str = "") -> Dict[str, Any]:
        """Generate a structured automation workflow using the centralized AI core."""
        prompt = f"""You are an enterprise AI automation architect.

Break the following user goal into a clear automation workflow.

GOAL:
"{goal}"

OPTIONAL CONTEXT:
"{context or 'None provided'}"

Return ONLY valid JSON in this exact structure:
{{
  "goal": "restated goal",
  "summary": "1-2 sentence overview of the workflow",
  "workflow_type": "analysis/reporting/monitoring/orchestration/research/other",
  "estimated_complexity": "low/medium/high",
  "steps": [
    {{
      "id": "step-1",
      "title": "short step title",
      "purpose": "what this step does",
      "inputs": ["input 1", "input 2"],
      "outputs": ["output 1"],
      "tooling": ["system or capability used"],
      "status": "planned"
    }}
  ],
  "risks": ["important risk or dependency"],
  "success_metrics": ["metric 1", "metric 2"]
}}
"""

        response = self.ai.generate(
            prompt=prompt,
            max_tokens=1024,
            temperature=0.2,
            use_reasoning=False,
        )

        parsed = self._parse_response(response, goal, context)
        parsed["timestamp"] = datetime.now().isoformat()
        return parsed

    def _parse_response(self, response: str, goal: str, context: str) -> Dict[str, Any]:
        """Parse automation response into a normalized structure."""
        try:
            json_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", response, re.DOTALL)
            if not json_match:
                json_match = re.search(r"(\{.*\})", response, re.DOTALL)

            if json_match:
                payload = json.loads(json_match.group(1) if json_match.lastindex else json_match.group(0))
                return self._normalize_payload(payload, goal, context)
        except Exception as exc:
            logger.warning("Failed to parse automation workflow JSON: %s", exc)

        return self._fallback_payload(response, goal, context)

    def _normalize_payload(self, payload: Dict[str, Any], goal: str, context: str) -> Dict[str, Any]:
        """Ensure required keys exist even if the model output is imperfect."""
        steps = payload.get("steps") or []
        normalized_steps: List[Dict[str, Any]] = []
        for index, step in enumerate(steps, start=1):
            normalized_steps.append(
                {
                    "id": step.get("id") or f"step-{index}",
                    "title": step.get("title") or f"Step {index}",
                    "purpose": step.get("purpose") or "Complete this workflow stage.",
                    "inputs": step.get("inputs") or [],
                    "outputs": step.get("outputs") or [],
                    "tooling": step.get("tooling") or [],
                    "status": step.get("status") or "planned",
                }
            )

        if not normalized_steps:
            normalized_steps = self._fallback_steps(goal)

        return {
            "goal": payload.get("goal") or goal,
            "context": context,
            "summary": payload.get("summary") or "Workflow generated from the provided task.",
            "workflow_type": payload.get("workflow_type") or "other",
            "estimated_complexity": payload.get("estimated_complexity") or "medium",
            "steps": normalized_steps,
            "risks": payload.get("risks") or ["External dependencies may affect execution timing."],
            "success_metrics": payload.get("success_metrics") or ["All planned workflow steps complete successfully."],
            "raw_response": payload,
        }

    def _fallback_payload(self, response: str, goal: str, context: str) -> Dict[str, Any]:
        """Provide deterministic fallback output when AI JSON parsing fails."""
        return {
            "goal": goal,
            "context": context,
            "summary": response.strip() or "Workflow generated from the provided task.",
            "workflow_type": "other",
            "estimated_complexity": "medium",
            "steps": self._fallback_steps(goal),
            "risks": ["Review the generated plan before executing any external actions."],
            "success_metrics": ["The workflow produces the intended deliverable."],
            "raw_response": response,
        }

    def _fallback_steps(self, goal: str) -> List[Dict[str, Any]]:
        """Fallback workflow shape for resilient UI rendering."""
        return [
            {
                "id": "step-1",
                "title": "Collect inputs",
                "purpose": f"Gather the information required to complete: {goal}",
                "inputs": ["User goal"],
                "outputs": ["Collected source data"],
                "tooling": ["Input collector"],
                "status": "planned",
            },
            {
                "id": "step-2",
                "title": "Run processing",
                "purpose": "Analyze and transform the collected data into usable output.",
                "inputs": ["Collected source data"],
                "outputs": ["Processed findings"],
                "tooling": ["AI processor"],
                "status": "planned",
            },
            {
                "id": "step-3",
                "title": "Deliver result",
                "purpose": "Package the processed findings into the requested final output.",
                "inputs": ["Processed findings"],
                "outputs": ["Final deliverable"],
                "tooling": ["Report generator"],
                "status": "planned",
            },
        ]


_automation_engine: Optional[AutomationEngine] = None


def get_automation_engine() -> AutomationEngine:
    """Get or create global automation engine."""
    global _automation_engine
    if _automation_engine is None:
        _automation_engine = AutomationEngine()
    return _automation_engine
