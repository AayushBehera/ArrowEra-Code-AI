"""
ArrowEra Code AI - Memory Manager

Handles short-term, long-term, knowledge, and agent memory.
"""

import json
import hashlib
from typing import Optional, Dict, Any, List
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path


@dataclass
class MemoryEntry:
    """A single memory entry."""
    id: str
    content: str
    metadata: Dict[str, Any] = field(default_factory=dict)
    created_at: str = field(default_factory=lambda: datetime.now().isoformat())
    access_count: int = 0
    last_accessed: str = field(default_factory=lambda: datetime.now().isoformat())


class MemoryManager:
    """
    Unified memory management for ArrowEra Code AI.
    
    Supports:
    - Short-term memory (conversation context)
    - Long-term memory (persistent user memories)
    - Knowledge memory (RAG documents)
    - Agent memory (agent-specific storage)
    """

    def __init__(self, storage_path: Optional[str] = None):
        if storage_path is None:
            storage_path = str(Path.home() / ".arrowera" / "memory")
        
        self.storage_path = Path(storage_path)
        self.storage_path.mkdir(parents=True, exist_ok=True)
        
        # In-memory caches
        self._short_term: Dict[str, List[MemoryEntry]] = {}  # session_id -> entries
        self._long_term: Dict[str, MemoryEntry] = {}  # memory_id -> entry
        self._agent_memory: Dict[str, Dict[str, Any]] = {}  # agent_id -> data
        
        # Load persisted memories
        self._load_memories()

    def _generate_id(self, content: str) -> str:
        """Generate a unique ID for content."""
        return hashlib.md5(f"{content}{datetime.now().isoformat()}".encode()).hexdigest()[:16]

    def _load_memories(self):
        """Load memories from disk."""
        long_term_file = self.storage_path / "long_term.json"
        if long_term_file.exists():
            try:
                with open(long_term_file, 'r') as f:
                    data = json.load(f)
                    for entry_data in data:
                        entry = MemoryEntry(**entry_data)
                        self._long_term[entry.id] = entry
            except Exception:
                pass

        agent_file = self.storage_path / "agent_memory.json"
        if agent_file.exists():
            try:
                with open(agent_file, 'r') as f:
                    self._agent_memory = json.load(f)
            except Exception:
                pass

    def _save_memories(self):
        """Save memories to disk."""
        # Save long-term memory
        long_term_file = self.storage_path / "long_term.json"
        with open(long_term_file, 'w') as f:
            data = [entry.__dict__ for entry in self._long_term.values()]
            json.dump(data, f, indent=2)

        # Save agent memory
        agent_file = self.storage_path / "agent_memory.json"
        with open(agent_file, 'w') as f:
            json.dump(self._agent_memory, f, indent=2)

    # ---- Short-Term Memory (Conversation Context) ----

    def add_to_short_term(self, session_id: str, content: str, **metadata) -> str:
        """Add an entry to short-term memory."""
        entry_id = self._generate_id(content)
        entry = MemoryEntry(
            id=entry_id,
            content=content,
            metadata=metadata,
        )
        
        if session_id not in self._short_term:
            self._short_term[session_id] = []
        
        self._short_term[session_id].append(entry)
        return entry_id

    def get_short_term(self, session_id: str, limit: int = 50) -> List[MemoryEntry]:
        """Get recent short-term memories for a session."""
        entries = self._short_term.get(session_id, [])
        return entries[-limit:]

    def clear_short_term(self, session_id: str):
        """Clear short-term memory for a session."""
        if session_id in self._short_term:
            del self._short_term[session_id]

    # ---- Long-Term Memory (Persistent User Memories) ----

    def add_long_term(
        self,
        content: str,
        category: str = "general",
        importance: float = 0.5,
        **metadata
    ) -> str:
        """Add a long-term memory."""
        entry_id = self._generate_id(content)
        entry = MemoryEntry(
            id=entry_id,
            content=content,
            metadata={
                "category": category,
                "importance": importance,
                **metadata,
            },
        )
        
        self._long_term[entry_id] = entry
        self._save_memories()
        return entry_id

    def get_long_term(
        self,
        category: Optional[str] = None,
        min_importance: float = 0.0,
        limit: int = 100,
    ) -> List[MemoryEntry]:
        """Get long-term memories with optional filtering."""
        results = []
        for entry in self._long_term.values():
            if category and entry.metadata.get("category") != category:
                continue
            if entry.metadata.get("importance", 0) < min_importance:
                continue
            results.append(entry)
        
        # Sort by importance and recency
        results.sort(
            key=lambda e: (
                e.metadata.get("importance", 0),
                e.last_accessed,
            ),
            reverse=True,
        )
        
        return results[:limit]

    def search_long_term(self, query: str) -> List[MemoryEntry]:
        """Search long-term memories by content."""
        query_lower = query.lower()
        results = []
        
        for entry in self._long_term.values():
            if query_lower in entry.content.lower():
                entry.access_count += 1
                entry.last_accessed = datetime.now().isoformat()
                results.append(entry)
        
        results.sort(key=lambda e: e.access_count, reverse=True)
        self._save_memories()
        return results

    def delete_long_term(self, memory_id: str) -> bool:
        """Delete a long-term memory."""
        if memory_id in self._long_term:
            del self._long_term[memory_id]
            self._save_memories()
            return True
        return False

    # ---- Knowledge Memory (RAG Documents) ----

    def add_knowledge(
        self,
        content: str,
        source: str = "",
        tags: Optional[List[str]] = None,
        **metadata
    ) -> str:
        """Add a knowledge document."""
        return self.add_long_term(
            content=content,
            category="knowledge",
            source=source,
            tags=tags or [],
            **metadata,
        )

    def get_knowledge(
        self,
        tags: Optional[List[str]] = None,
        source: Optional[str] = None,
    ) -> List[MemoryEntry]:
        """Get knowledge documents with optional filtering."""
        results = []
        
        for entry in self._long_term.values():
            if entry.metadata.get("category") != "knowledge":
                continue
            
            if source and entry.metadata.get("source") != source:
                continue
            
            if tags:
                entry_tags = entry.metadata.get("tags", [])
                if not any(t in entry_tags for t in tags):
                    continue
            
            results.append(entry)
        
        return results

    # ---- Agent Memory (Agent-Specific Storage) ----

    def set_agent_state(self, agent_id: str, key: str, value: Any):
        """Set a state value for an agent."""
        if agent_id not in self._agent_memory:
            self._agent_memory[agent_id] = {}
        
        self._agent_memory[agent_id][key] = {
            "value": value,
            "updated_at": datetime.now().isoformat(),
        }
        self._save_memories()

    def get_agent_state(self, agent_id: str, key: str, default: Any = None) -> Any:
        """Get a state value for an agent."""
        if agent_id not in self._agent_memory:
            return default
        
        data = self._agent_memory[agent_id].get(key, {})
        return data.get("value", default)

    def get_all_agent_state(self, agent_id: str) -> Dict[str, Any]:
        """Get all state for an agent."""
        if agent_id not in self._agent_memory:
            return {}
        
        return {
            k: v.get("value") 
            for k, v in self._agent_memory[agent_id].items()
        }

    def clear_agent_state(self, agent_id: str):
        """Clear all state for an agent."""
        if agent_id in self._agent_memory:
            del self._agent_memory[agent_id]
            self._save_memories()

    # ---- Utility Methods ----

    def get_summary(self) -> Dict[str, Any]:
        """Get a summary of all memory systems."""
        return {
            "short_term_sessions": len(self._short_term),
            "long_term_count": len(self._long_term),
            "agent_count": len(self._agent_memory),
            "storage_path": str(self.storage_path),
        }

    def export_memories(self, output_path: str):
        """Export all memories to a JSON file."""
        data = {
            "long_term": [e.__dict__ for e in self._long_term.values()],
            "agent_memory": self._agent_memory,
        }
        
        with open(output_path, 'w') as f:
            json.dump(data, f, indent=2)

    def import_memories(self, input_path: str):
        """Import memories from a JSON file."""
        with open(input_path, 'r') as f:
            data = json.load(f)
        
        for entry_data in data.get("long_term", []):
            entry = MemoryEntry(**entry_data)
            self._long_term[entry.id] = entry
        
        self._agent_memory.update(data.get("agent_memory", {}))
        self._save_memories()
