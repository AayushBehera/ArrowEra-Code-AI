"""
ArrowEra Code AI - Agent Engine

Complete agent framework with tool calling, memory, planning, and multi-agent collaboration.
"""

import asyncio
import json
from typing import Optional, Dict, Any, List, Callable, Type
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum


class AgentStatus(str, Enum):
    """Agent execution status."""
    IDLE = "idle"
    RUNNING = "running"
    WAITING = "waiting"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class ToolDefinition:
    """Definition of a tool available to agents."""
    name: str
    description: str
    parameters: Dict[str, Any]
    function: Callable


@dataclass
class AgentMessage:
    """A message in an agent's conversation."""
    role: str  # "user", "assistant", "tool", "system"
    content: str
    tool_calls: Optional[List[Dict[str, Any]]] = None
    tool_call_id: Optional[str] = None
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())


@dataclass
class AgentState:
    """Current state of an agent."""
    agent_id: str
    status: AgentStatus = AgentStatus.IDLE
    current_task: Optional[str] = None
    messages: List[AgentMessage] = field(default_factory=list)
    context: Dict[str, Any] = field(default_factory=dict)
    created_at: str = field(default_factory=lambda: datetime.now().isoformat())


class AgentEngine:
    """
    AI Agent Engine for ArrowEra Code AI.
    
    Supports:
    - Tool Calling
    - Memory integration
    - Planning and reflection
    - Multi-step reasoning
    - Delegation to sub-agents
    - Multi-agent collaboration
    
    Example agents:
    - Code Agent: Write, review, refactor code
    - Research Agent: Search, analyze, summarize
    - DevOps Agent: Deploy, monitor, troubleshoot
    - Writing Agent: Draft, edit, proofread
    - Data Agent: Analyze, visualize, report
    """

    def __init__(self, model_router=None, memory_manager=None):
        self.model_router = model_router
        self.memory_manager = memory_manager
        self._agents: Dict[str, AgentState] = {}
        self._tools: Dict[str, ToolDefinition] = {}
        self._agent_types: Dict[str, Type] = {}
        
        # Register built-in tools
        self._register_builtin_tools()

    def _register_builtin_tools(self):
        """Register built-in tools."""
        # These would be implemented based on existing tool modules
        pass

    def register_tool(
        self,
        name: str,
        description: str,
        parameters: Dict[str, Any],
        function: Callable,
    ):
        """Register a tool for agent use."""
        self._tools[name] = ToolDefinition(
            name=name,
            description=description,
            parameters=parameters,
            function=function,
        )

    def get_available_tools(self) -> List[Dict[str, Any]]:
        """Get list of available tools in OpenAI format."""
        return [
            {
                "type": "function",
                "function": {
                    "name": tool.name,
                    "description": tool.description,
                    "parameters": tool.parameters,
                },
            }
            for tool in self._tools.values()
        ]

    async def execute_tool(self, name: str, arguments: Dict[str, Any]) -> Any:
        """Execute a tool with given arguments."""
        if name not in self._tools:
            raise ValueError(f"Unknown tool: {name}")
        
        tool = self._tools[name]
        try:
            result = tool.function(**arguments)
            if asyncio.iscoroutine(result):
                return await result
            return result
        except Exception as e:
            return f"Error executing tool {name}: {e}"

    def create_agent(
        self,
        agent_id: str,
        agent_type: str = "general",
        system_prompt: Optional[str] = None,
        tools: Optional[List[str]] = None,
    ) -> AgentState:
        """Create a new agent."""
        state = AgentState(
            agent_id=agent_id,
            status=AgentStatus.IDLE,
            context={
                "agent_type": agent_type,
                "system_prompt": system_prompt or self._get_default_system_prompt(agent_type),
                "enabled_tools": tools or list(self._tools.keys()),
            },
        )
        
        self._agents[agent_id] = state
        
        # Initialize agent memory if available
        if self.memory_manager:
            self.memory_manager.set_agent_state(agent_id, "initialized", True)
        
        return state

    def _get_default_system_prompt(self, agent_type: str) -> str:
        """Get default system prompt for an agent type."""
        prompts = {
            "general": "You are a helpful AI assistant. Provide accurate, thoughtful responses.",
            "code": "You are an expert software engineer. Write clean, efficient, well-documented code. Follow best practices and include error handling.",
            "research": "You are a research analyst. Gather information, analyze sources, and provide well-supported conclusions.",
            "devops": "You are a DevOps engineer. Focus on reliability, scalability, and security. Automate everything.",
            "writing": "You are a professional writer. Create clear, engaging, grammatically correct content.",
            "data": "You are a data scientist. Analyze data rigorously, visualize insights, and explain findings clearly.",
        }
        return prompts.get(agent_type, prompts["general"])

    async def run_agent(
        self,
        agent_id: str,
        task: str,
        max_iterations: int = 10,
    ) -> Dict[str, Any]:
        """
        Run an agent to complete a task.
        
        Implements a ReAct-style loop:
        1. Think about the task
        2. Decide on action (use tool or respond)
        3. Execute action
        4. Observe result
        5. Repeat until task is complete
        """
        if agent_id not in self._agents:
            raise ValueError(f"Agent {agent_id} not found")
        
        agent = self._agents[agent_id]
        agent.status = AgentStatus.RUNNING
        agent.current_task = task
        
        # Add task to messages
        agent.messages.append(AgentMessage(
            role="user",
            content=task,
        ))
        
        iteration = 0
        while iteration < max_iterations and agent.status == AgentStatus.RUNNING:
            iteration += 1
            
            # Get response from model
            response = await self._get_agent_response(agent)
            
            # Check for tool calls
            if response.get("tool_calls"):
                for tool_call in response["tool_calls"]:
                    result = await self.execute_tool(
                        tool_call["function"]["name"],
                        tool_call["function"]["arguments"],
                    )
                    
                    agent.messages.append(AgentMessage(
                        role="tool",
                        content=json.dumps(result),
                        tool_call_id=tool_call["id"],
                    ))
            else:
                # Final response
                agent.messages.append(AgentMessage(
                    role="assistant",
                    content=response.get("content", ""),
                ))
                agent.status = AgentStatus.COMPLETED
                break
        
        if agent.status != AgentStatus.COMPLETED:
            agent.status = AgentStatus.FAILED
        
        return {
            "agent_id": agent_id,
            "status": agent.status.value,
            "task": task,
            "iterations": iteration,
            "final_message": agent.messages[-1].content if agent.messages else "",
        }

    async def _get_agent_response(self, agent: AgentState) -> Dict[str, Any]:
        """Get a response from the agent's model."""
        if not self.model_router:
            # Fallback: simple echo
            return {"content": f"[No model router configured] Task: {agent.current_task}"}
        
        # Build messages for the model
        messages = []
        
        # System prompt
        messages.append({
            "role": "system",
            "content": agent.context.get("system_prompt", ""),
        })
        
        # Conversation history
        for msg in agent.messages[-10:]:  # Last 10 messages for context
            messages.append({
                "role": msg.role,
                "content": msg.content,
            })
        
        # Convert to ChatMessage format
        from .providers.base import ChatMessage
        chat_messages = [
            ChatMessage(role=m["role"], content=m["content"])
            for m in messages
        ]
        
        # Get available tools
        tools = self.get_available_tools() if agent.context.get("enabled_tools") else None
        
        # Generate response
        result = await self.model_router.generate(
            messages=chat_messages,
            tools=tools,
            tool_choice="auto" if tools else None,
        )
        
        # Parse response
        response_data = {
            "content": result.content,
        }
        
        if result.raw_response:
            choices = result.raw_response.get("choices", [])
            if choices:
                message = choices[0].get("message", {})
                if "tool_calls" in message:
                    response_data["tool_calls"] = message["tool_calls"]
        
        return response_data

    def get_agent(self, agent_id: str) -> Optional[AgentState]:
        """Get an agent by ID."""
        return self._agents.get(agent_id)

    def list_agents(self) -> List[AgentState]:
        """List all agents."""
        return list(self._agents.values())

    def delete_agent(self, agent_id: str) -> bool:
        """Delete an agent."""
        if agent_id in self._agents:
            del self._agents[agent_id]
            if self.memory_manager:
                self.memory_manager.clear_agent_state(agent_id)
            return True
        return False

    async def run_multi_agent(
        self,
        agent_ids: List[str],
        task: str,
        collaboration_mode: str = "sequential",
    ) -> Dict[str, Any]:
        """
        Run multiple agents collaboratively.
        
        Modes:
        - sequential: Each agent works in order, passing results
        - parallel: All agents work simultaneously
        - hierarchical: One lead agent delegates to others
        """
        results = {}
        
        if collaboration_mode == "sequential":
            current_context = task
            for agent_id in agent_ids:
                result = await self.run_agent(agent_id, current_context)
                results[agent_id] = result
                current_context = f"Previous result: {result['final_message']}\n\nContinue with: {task}"
        
        elif collaboration_mode == "parallel":
            tasks = [self.run_agent(aid, task) for aid in agent_ids]
            agent_results = await asyncio.gather(*tasks, return_exceptions=True)
            for agent_id, result in zip(agent_ids, agent_results):
                results[agent_id] = result if isinstance(result, dict) else {"error": str(result)}
        
        return {
            "mode": collaboration_mode,
            "agents": agent_ids,
            "results": results,
        }

    def get_agent_summary(self, agent_id: str) -> Dict[str, Any]:
        """Get a summary of an agent's state."""
        agent = self._agents.get(agent_id)
        if not agent:
            return {}
        
        return {
            "agent_id": agent.agent_id,
            "status": agent.status.value,
            "current_task": agent.current_task,
            "message_count": len(agent.messages),
            "context_keys": list(agent.context.keys()),
            "created_at": agent.created_at,
        }
