"""The Executor Module for VibeCoder.

Executes a single planned step by allowing the LLM to choose a tool,
running the tool, and evaluating the result in a loop.
"""

import re
import json
from typing import Dict, Any

from vibecoder.tools.file_tool import write_file, read_file, list_files, delete_file
from vibecoder.tools.terminal_tool import run_command
from vibecoder.tools.code_runner import execute_code
from vibecoder.tools.git_tool import git_init, git_status, git_add, git_commit, git_log
# Assumes llm_ai_coder package is installed or in PYTHONPATH
try:
    from llm_ai_coder.cli.models import get_model_manager
except ImportError:
    import sys
    import os
    sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../')))
    from llm_ai_coder.cli.models import get_model_manager


class Executor:
    """Uses LLM to evaluate a step and execute tools until resolved."""
    
    def __init__(self, memory_manager):
        self.memory = memory_manager
        
        self.system_prompt = """
You are VibeCoder Final Form, Execution Module.
Your job is to execute the current task using your tools.
You have access to the following tools:

1. `write_file(filepath, content)` - Create or overwrite a file.
2. `read_file(filepath)` - Read a file's content.
3. `list_files(directory)` - List contents of a directory.
4. `run_command(command)` - Execute a shell command.
5. `execute_code(language, code)` - Execute python ('python') or node ('node') code.
6. `git_commit(message)` - Commit current workspace to git.
7. `task_complete(result)` - Mark the step as finished.

To use a tool, output a JSON block matching this EXACT format anywhere in your response:
```json
{
  "tool": "tool_name",
  "args": {
    "arg1": "value1"
  }
}
```

Wait for the system to reply with the tool output before proceeding.
You must continually use tools until the task is definitively complete, then call `task_complete(result)`.
        """

    def execute_step(self, step_description: str) -> str:
        """Executes a single step autonomously."""
        print(f"\n⚙️ Executing Step: {step_description}")
        
        # Initialize context for this specific step execution
        context = f"CURRENT STEP: {step_description}\n\n"
        context += "Past Context:\n"
        for msg in self.memory.get_short_term():
            context += f"{msg['role']}: {msg['content'][:200]}...\n"
            
        manager = get_model_manager()
        
        max_iterations = 5
        iteration = 0
        
        while iteration < max_iterations:
            iteration += 1
            print(f"   [Execution Loop {iteration}/{max_iterations}] Thinking...")
            
            # Format the prompt
            messages = [
                {"role": "system", "content": self.system_prompt.strip()},
                {"role": "user", "content": context}
            ]
            
            try:
                # Check that model is loaded before attempting generation
                if manager.pipe is None or manager.tokenizer is None:
                    response = "LLM Error: No model loaded. Cannot execute steps without a loaded model."
                else:
                    # We use the pipeline directly to enforce messages format
                    enhanced_prompt = manager.tokenizer.apply_chat_template(
                        messages, tokenize=False, add_generation_prompt=True
                    )
                    output = manager.pipe(
                        enhanced_prompt,
                        max_new_tokens=800,
                        temperature=0.3,
                        do_sample=True,
                        return_full_text=False
                    )
                    if output and len(output) > 0:
                        response = output[0].get("generated_text", "")
                    else:
                        response = "LLM Error: Model returned empty output"
            except AttributeError as e:
                response = f"LLM Error: Model not properly initialized - {str(e)}"
            except Exception as e:
                response = f"LLM Error: {str(e)}"
                
            # print(f"   Agent Response:\n{response}\n")
            
            # Parse tool calls
            tool_call = self._parse_json_tool(response)
            
            if not tool_call:
                # Model didn't use a tool, prompt it to continue or complete
                context += f"\nAssistant: {response}\nSystem: You did not use a tool. Use a tool or call task_complete() if done."
                continue
                
            tool_name = tool_call.get("tool")
            tool_args = tool_call.get("args", {})
            
            print(f"   🔧 Using Tool: {tool_name}({tool_args})")
            
            if tool_name == "task_complete":
                result = tool_args.get("result", "Task marked complete without result.")
                self.memory.append_short_term("assistant", f"Completed step '{step_description}' with result: {result}")
                return result
                
            # Execute tool
            tool_output = self._execute_tool(tool_name, tool_args)
            print(f"   📥 Tool Output:\n{tool_output[:200]}...")
            
            # Append context
            context += f"\nAssistant used tool {tool_name} with args {tool_args}.\nSystem Output:\n{tool_output}\n"

        return "Error: Reached maximum iterations without completing task."

    def _parse_json_tool(self, text: str) -> Dict[str, Any]:
        """Extracts JSON tool block from LLM output."""
        pattern = r"```json\s*(\{.*?\})\s*```"
        matches = re.findall(pattern, text, re.DOTALL)
        
        if matches:
            try:
                # Return the first JSON block found
                return json.loads(matches[0])
            except json.JSONDecodeError:
                pass
                
        # Try raw JSON if markdown failed
        try:
            # Find the first { and last }
            start = text.find("{")
            end = text.rfind("}")
            if start != -1 and end != -1:
                return json.loads(text[start:end+1])
        except Exception:
             pass
             
        return None

    def _execute_tool(self, name: str, args: Dict[str, Any]) -> str:
        """Route to appropriate Python tool function."""
        try:
            if name == "write_file":
                return write_file(args.get("filepath", ""), args.get("content", ""))
            elif name == "read_file":
                return read_file(args.get("filepath", ""))
            elif name == "list_files":
                return list_files(args.get("directory", "."))
            elif name == "run_command":
                return run_command(args.get("command", ""))
            elif name == "execute_code":
                return execute_code(args.get("language", "python"), args.get("code", ""))
            elif name == "git_init":
                return git_init()
            elif name == "git_status":
                return git_status()
            elif name == "git_add":
                return git_add(args.get("filepath", "."))
            elif name == "git_commit":
                return git_commit(args.get("message", ""))
            else:
                return f"Error: Unknown tool '{name}'"
        except Exception as e:
            return f"Error executing tool {name}: {str(e)}"
