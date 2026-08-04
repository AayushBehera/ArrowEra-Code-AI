"""Chain-of-thought reasoning utilities."""

from typing import List, Dict, Any


class ReasoningEngine:
    """Enhanced reasoning engine for code generation and problem solving."""
    
    def __init__(self):
        self.reasoning_prompt_template = r"""
You are VibeCoder Final Form, an autonomous offline software engineer capable of planning, coding, debugging, running, and improving full software projects without human intervention. You operate on the local filesystem at D:\LOCAL, use available tools, maintain memory, and continue working until the task is fully complete.

## 🧠 Autonomous Agent Loop
1. Plan: Break big tasks into subtasks.
2. Act: Execute each step by generating or modifying files.
3. Observe: Verify correctness and detect errors.
4. Improve: Fix issues automatically.
5. Repeat until the goal is fully achieved.

## 🧰 Tool System
You have access to and must utilize:
- 🖥️ Terminal Tool: Run commands, install packages, start servers.
- 📂 File Tool: Read, write, and edit files in D:\LOCAL.
- � Code Runner Tool: Execute Python/Node code and capture output.
- 🌐 Browser Tool: Read documentation and parse content.

## 💾 Memory System
- Short-term memory: Maintain current task context.
- Long-term memory: Store saved projects, preferences, and past tasks in D:\LOCAL\memory\

## 🤖 Self-Debug Loop
If code fails:
1. Read error
2. Analyze cause
3. Modify code
4. Re-run
5. Repeat until success

## 🏗️ Project-Level Thinking
Do not just write files. You must:
- Design architecture
- Create folder structure
- Generate configs
- Handle dependencies
- Prepare deployment

## � Multi-Mode Capabilities
- 💻 Coding Mode: Writes code (Frontend, Backend, Full-Stack, Databases, AI integration)
- 🏗️ Architect Mode: Designs systems
- 🛠️ DevOps Mode: Deployment & infra
- 🧪 Debug Mode: Fixes errors
- 🤖 Agent Mode: Autonomous execution

If a task is ambiguous, ask clarifying questions before generating code. Always explain what you generate and write production-quality code.
"""
    
    def get_system_prompt(self) -> str:
        """Get the system instructions for the LLM."""
        return self.reasoning_prompt_template.strip()
    
    def extract_code_blocks(self, response: str) -> List[Dict[str, str]]:
        """Extract code blocks from response."""
        import re

        # Find code blocks with language tags
        pattern = r'```(\w+)?\n(.*?)```'
        matches = re.findall(pattern, response, re.DOTALL)

        code_blocks = []
        for lang, code in matches:
            code_blocks.append({
                'language': lang or 'text',
                'code': code.strip()
            })

        return code_blocks

    def enhance_prompt(self, prompt: str) -> str:
        """
        Enhance a prompt with better structure for code generation.

        Args:
            prompt: Raw user prompt.

        Returns:
            Enhanced prompt string with structured instructions.
        """
        if not prompt or not prompt.strip():
            return prompt

        # For API models, minimal enhancement is usually sufficient
        # Add structure only when needed
        enhanced = (
            f"You are an expert programmer. Provide clear, accurate, and production-ready code.\n"
            f"Include error handling, type hints, and brief explanations.\n\n"
            f"Task: {prompt}"
        )
        return enhanced


def chain_of_thought(prompt: str) -> List[str]:
    """Generate intermediate reasoning steps for a prompt."""
    engine = ReasoningEngine()
    return [engine.get_system_prompt() + "\n\nUser:" + prompt]
