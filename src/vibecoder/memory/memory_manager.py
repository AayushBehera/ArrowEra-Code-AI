"""Memory manager for VibeCoder.

Handles both short-term Context (what am I doing right now)
and long-term Memory (what have I done in the past, user preferences).
"""

import json
from pathlib import Path
from typing import Dict, Any, List

MEMORY_DIR = Path(r"D:\LOCAL\memory")


class MemoryManager:
    """Manages agent memory files."""

    def __init__(self):
        # Ensure memory directory exists
        MEMORY_DIR.mkdir(parents=True, exist_ok=True)
        self.short_term_file = MEMORY_DIR / "short_term.json"
        self.long_term_file = MEMORY_DIR / "long_term.json"
        
        # Initialize files if they don't exist
        self._ensure_file(self.short_term_file, {"current_task": "", "history": []})
        self._ensure_file(self.long_term_file, {"projects": {}, "past_tasks": []})

    def _ensure_file(self, filepath: Path, default_content: Dict):
        """Creates the JSON file with default content if missing."""
        if not filepath.exists():
            with open(filepath, "w", encoding="utf-8") as f:
                json.dump(default_content, f, indent=4)

    def _read_json(self, filepath: Path) -> Dict[str, Any]:
        """Read a JSON file."""
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}

    def _write_json(self, filepath: Path, data: Dict[str, Any]):
        """Write a JSON file."""
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=4)

    # --- Short Term Memory ---

    def clear_short_term(self):
        """Wipes the short-term memory for a new session."""
        self._write_json(self.short_term_file, {"current_task": "", "history": []})

    def append_short_term(self, role: str, content: str):
        """Appends a message to the current session history."""
        data = self._read_json(self.short_term_file)
        if "history" not in data:
            data["history"] = []
            
        data["history"].append({"role": role, "content": content})
        self._write_json(self.short_term_file, data)

    def get_short_term(self) -> List[Dict[str, str]]:
        """Retrieves the current session history."""
        data = self._read_json(self.short_term_file)
        return data.get("history", [])

    # --- Long Term Memory ---
    
    def log_completed_task(self, task_description: str, result: str):
        """Saves a completed task for future context."""
        data = self._read_json(self.long_term_file)
        if "past_tasks" not in data:
            data["past_tasks"] = []
            
        data["past_tasks"].append({
            "task": task_description,
            "result": result
        })
        self._write_json(self.long_term_file, data)
        
    def get_past_context(self) -> str:
        """Retrieves a summarized context of past tasks."""
        data = self._read_json(self.long_term_file)
        tasks = data.get("past_tasks", [])[-5:] # Get last 5 for brevity
        
        if not tasks:
            return "No historical context."
            
        context = "Recent Completed Tasks:\n"
        for i, t in enumerate(tasks):
            context += f"{i+1}. {t['task']}\n"
        return context
