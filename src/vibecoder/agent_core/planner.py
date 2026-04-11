"""The Planner Module for VibeCoder.

Takes a high-level user goal and breaks it down into an actionable step-by-step 
JSON plan using the global AI model.
"""

import json
from typing import List, Dict

# Assumes llm_ai_coder package is installed or in PYTHONPATH
try:
    from llm_ai_coder.cli.models import get_model_manager
except ImportError:
    # If starting directly, try relative import path setup
    import sys
    import os
    sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../')))
    from llm_ai_coder.cli.models import get_model_manager


class Planner:
    """Uses the LLM to generate an execution plan."""
    
    def __init__(self):
        self.system_prompt = """
You are the Planner Module of VibeCoder Final Form.
The user will give you an objective. You must break it down into EXTREMELY specific, actionable steps.
Output ONLY a raw JSON array of strings mapping each step to take.
Do not output markdown, explanations, or codeblocks.

Example Output format:
[
    "Create directory D:\\LOCAL\\my_project",
    "Write index.html with basic boilerplate",
    "Run python -m http.server to test the app",
    "Review localhost response for errors"
]
"""
    
    def create_plan(self, objective: str) -> List[str]:
        """Given a goal, generate a list of steps."""
        prompt = f"{self.system_prompt}\n\nUser: OBJECTIVE: {objective}\n\nGenerate the JSON plan array now."

        print("\n🧠 Planner is thinking...")

        manager = get_model_manager()

        # Check if model is loaded
        if not manager.is_loaded():
            print("⚠️ No model loaded. Returning objective as single step.")
            return [objective]

        if manager.pipe is None:
            # Use the generate method which has its own error handling
            response_text = manager.generate(
                prompt,
                max_tokens=600,
                use_reasoning=False
            )
        else:
            # Use pipeline directly for better control
            try:
                output = manager.pipe(
                    prompt,
                    max_new_tokens=600,
                    temperature=0.2,
                    do_sample=True,
                    return_full_text=False
                )
                if output and len(output) > 0:
                    response_text = output[0].get("generated_text", "").strip()
                else:
                    response_text = ""
            except Exception as e:
                print(f"⚠️ Pipeline error, falling back to generate: {e}")
                response_text = manager.generate(
                    prompt,
                    max_tokens=600,
                    use_reasoning=False
                )

        # Try to parse the output as JSON
        try:
            # Clean up potential markdown formatting
            response_text = response_text.strip()
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            response_text = response_text.strip()

            steps = json.loads(response_text)
            if isinstance(steps, list):
                return steps
            else:
                return ["Error: LLM did not return a valid list array."]

        except json.JSONDecodeError:
            print("\n⚠️ Failed to parse JSON plan. Raw output:")
            print(response_text[:200])
            return [
                f"Error parsing plan JSON. Assuming single step: {objective}"
            ]
