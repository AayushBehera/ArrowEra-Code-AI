"""Interactive chat module for the CLI."""

from typing import List, Tuple
from pathlib import Path
import json
import os

from .config import get_config
from .models import get_model_manager
from .api_models_fixed import get_api_model_manager
from .formatting import (
    print_header, print_info, get_prompt, console, 
    print_error, print_success, get_multiline_input
)


class ChatHistory:
    """Manages chat conversation history."""
    
    def __init__(self):
        self.config = get_config()
        self.history: List[Tuple[str, str]] = []
        self.session_file = self.config.config_dir / "chat_history.json"
    
    def add(self, user: str, assistant: str):
        """Add a message pair to history."""
        self.history.append((user, assistant))
    
    def clear(self):
        """Clear chat history."""
        self.history.clear()
    
    def save(self):
        """Save chat history to disk."""
        try:
            data = {
                "messages": [
                    {"role": "user", "content": u, "assistant": a}
                    for u, a in self.history
                ]
            }
            with open(self.session_file, 'w') as f:
                json.dump(data, f, indent=2)
        except (IOError, OSError, PermissionError) as e:
            print_error(f"Could not save chat history: {e}")
        except Exception as e:
            print_error(f"Unexpected error saving chat history: {e}")
    
    def load(self):
        """Load chat history from disk."""
        if self.session_file.exists():
            try:
                with open(self.session_file, 'r') as f:
                    data = json.load(f)
                self.history = [
                    (m["content"], m["assistant"])
                    for m in data.get("messages", [])
                ]
                return True
            except Exception as e:
                print_error(f"Could not load chat history: {e}")
        return False
    
    def get_context(self, max_messages: int = 5) -> str:
        """Get recent chat context for prompt engineering."""
        recent = self.history[-max_messages:]
        context = []
        
        for user_msg, assistant_msg in recent:
            context.append(f"User: {user_msg}\nAssistant: {assistant_msg}")
        
        return "\n\n".join(context)


def run_chat(model_name: str = None, auto_load: bool = True):
    """Run interactive chat session."""
    
    # Load environment variables
    try:
        from dotenv import load_dotenv
        load_dotenv()
    except ImportError:
        pass
    
    # Initialize
    manager = get_model_manager()
    api_manager = get_api_model_manager()
    history = ChatHistory()
    use_api = False
    
    # Check for API keys
    has_qwen = os.getenv("DASHSCOPE_API_KEY") or os.getenv("QWEN_API_KEY")
    has_openai = os.getenv("OPENAI_API_KEY")
    has_anthropic = os.getenv("ANTHROPIC_API_KEY")

    # Load model if not already loaded
    if not manager.is_loaded() and not api_manager.is_loaded():
        if auto_load:
            # Auto-load Qwen if key is available
            if has_qwen:
                print_info("\n🚀 Qwen API key detected! Loading smart AI model...\n")
                if api_manager.load_api_model("qwen"):
                    use_api = True
                    print_success(f"✅ Loaded: {api_manager.model_name} (Qwen 2.5)\n")
            elif has_openai:
                print_info("\n🚀 OpenAI API key detected! Loading...\n")
                if api_manager.load_api_model("openai"):
                    use_api = True
            elif has_anthropic:
                print_info("\n🚀 Anthropic API key detected! Loading...\n")
                if api_manager.load_api_model("anthropic"):
                    use_api = True
            else:
                print_info("\n⚠️  No API key found. Using local model (limited capability).\n")
                print_info("💡 For smart AI: Get Qwen API key at https://dashscope.aliyun.com/")
                print_info("   Then set: $env:DASHSCOPE_API_KEY=\"your_key\"\n")
                if not manager.load_model(model_name):
                    print_error("Failed to load model.")
                    return
        else:
            print_error("No model loaded")
            return
    
    # Try to load chat history
    history.load()
    
    # Welcome
    print_header("💬 LLM AI Coder Chat", "Type '/help' for commands, '/quit' to exit")
    if use_api:
        print_info(f"API: {api_manager.api_type} - {api_manager.model_name}")
    else:
        print_info(f"Model: {manager.config.get('model', 'unknown')}")
        print_info(f"Device: {manager.device}")
    print_info("\n✨ Enhanced with reasoning capabilities for better code generation\n")
    
    # Commands info
    print_info("Commands: /api, /clear, /help, /quit, /load <model>, /tokens <num>")
    
    # Chat loop
    try:
        while True:
            # Get user input
            user_input = get_prompt("You").strip()
            
            if not user_input:
                continue
            
            # Handle special commands
            if user_input.lower() == "/quit":
                print_info("Saving chat history...")
                history.save()
                print_success("Goodbye!")
                break
            
            if user_input.lower() == "/clear":
                history.clear()
                print_success("Chat history cleared")
                continue
            
            if user_input.lower() == "/help":
                print_help()
                continue
            
            if user_input.lower().startswith("/api"):
                parts = user_input.split()
                if len(parts) < 2:
                    print_info("Usage: /api <qwen|openai|anthropic|ollama> [model_name]")
                    print_info("Example: /api qwen")
                    print_info("Example: /api openai gpt-4o")
                    continue

                api_type = parts[1]
                model = parts[2] if len(parts) > 2 else None

                if api_manager.load_api_model(api_type, model):
                    use_api = True
                    print_success(f"API loaded: {api_type}")
                else:
                    print_error(f"Failed to load API. Set appropriate environment variable for {api_type}.")
                continue
            
            if user_input.lower().startswith("/load"):
                parts = user_input.split(maxsplit=1)
                model = parts[1] if len(parts) > 1 else None
                use_api = False
                manager.unload()
                if manager.load_model(model):
                    print_success(f"Model loaded: {model or 'default'}")
                continue
            
            if user_input.lower().startswith("/tokens"):
                parts = user_input.split(maxsplit=1)
                if len(parts) > 1:
                    try:
                        tokens = int(parts[1])
                        manager.config.set("max_tokens", tokens)
                        print_success(f"Max tokens set to: {tokens}")
                    except ValueError:
                        print_error("Invalid number")
                else:
                    print_info(f"Current max tokens: {manager.config.get('max_tokens', 256)}")
                continue
            
            # Generate response
            console.print("[bold cyan]Assistant:[/bold cyan] ", end="")
            console.print("[dim](thinking...)[/dim]", end="\r")
            
            if use_api:
                response = api_manager.generate(
                    user_input,
                    max_tokens=manager.config.get('max_tokens', 2048),
                    temperature=0.2,
                    use_reasoning=True,
                )
            else:
                response = manager.generate(
                    user_input,
                    temperature=0.7,
                    streaming=False,
                    use_reasoning=True,
                )
            
            # Clear "thinking" message
            console.print("" * 50, end="\r")
            
            if response.startswith("❌"):
                print_error(response)
            else:
                console.print(response)
            
            # Save to history
            history.add(user_input, response)
    
    except KeyboardInterrupt:
        print_info("\nChat interrupted")
        history.save()
    
    except Exception as e:
        print_error(f"Chat error: {e}")
        import traceback
        traceback.print_exc()


def print_help():
    """Print chat help."""
    from .formatting import print_panel
    
    help_text = """
[bold]Chat Commands:[/bold]

[cyan]/api <type> [model][/cyan] - Use API model (qwen, openai, anthropic, ollama)
[cyan]/load <model>[/cyan]      - Load local model
[cyan]/tokens <num>[/cyan]      - Set max generation tokens
[cyan]/clear[/cyan]             - Clear chat history
[cyan]/help[/cyan]              - Show this help
[cyan]/quit[/cyan]              - Exit chat

[bold]API Setup:[/bold]

Qwen:      set DASHSCOPE_API_KEY=sk-...
OpenAI:    set OPENAI_API_KEY=sk-...
Anthropic: set ANTHROPIC_API_KEY=sk-ant-...
Ollama:    Install from ollama.ai (no key needed)

[bold]Example Prompts:[/bold]

• "Write a Python function to sort a list"
• "Explain how binary search works"
• "Create a REST API with FastAPI"
• "Debug this code: [paste code]"
• "Implement a linked list in Python"

[bold]Tips:[/bold]
• API models are much smarter than local models
• Qwen is powerful for coding and reasoning (recommended)
• Use /tokens 2048 for detailed responses
• Use Ctrl+C to interrupt generation
"""
    
    print_panel(help_text.strip(), title="Help", style="cyan")
