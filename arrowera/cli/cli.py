"""
ArrowEra Code AI - Command Line Interface

A powerful CLI for interacting with the ArrowEra AI platform.

Commands:
    arrowera chat         Start interactive chat
    arrowera models       List available models
    arrowera pull         Pull/download a model
    arrowera remove       Remove a model
    arrowera run          Run a task or script
    arrowera serve        Start the API server
    arrowera agent        Manage AI agents
    arrowera rag          Manage RAG knowledge base
    arrowera ingest       Ingest documents into RAG
    arrowera doctor       Check system health
    arrowera config       Manage configuration
"""

import asyncio
import sys
import json
from typing import Optional
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))


class ArrowEraCLI:
    """Main CLI application for ArrowEra Code AI."""

    def __init__(self):
        self.model_router = None
        self.agent_engine = None
        self.memory_manager = None
        self.rag_engine = None
        self._initialized = False

    async def initialize(self):
        """Initialize CLI components."""
        if self._initialized:
            return

        from arrowera.core.orchestration import ModelRouter, SmartRouter
        from arrowera.core.agents import AgentEngine
        from arrowera.core.memory import MemoryManager
        from arrowera.core.rag import RAGEngine

        # Initialize model router
        self.model_router = ModelRouter()
        
        # Initialize other components
        self.memory_manager = MemoryManager()
        self.rag_engine = RAGEngine()
        self.agent_engine = AgentEngine(
            model_router=self.model_router,
            memory_manager=self.memory_manager,
        )

        self._initialized = True

    async def cmd_chat(self, args):
        """Start interactive chat session."""
        await self.initialize()
        
        print("ArrowEra Code AI - Interactive Chat")
        print("=" * 40)
        print("Type /help for commands, /quit to exit")
        print()

        # Set default provider
        provider = getattr(args, 'provider', 'ollama')
        model = getattr(args, 'model', 'qwen2.5-coder:7b')
        
        success = await self.model_router.set_provider(provider, model)
        if not success:
            print(f"Warning: Could not set provider {provider}, using available provider")

        session_messages = []
        
        while True:
            try:
                user_input = input("\nYou: ").strip()
            except (EOFError, KeyboardInterrupt):
                print("\nGoodbye!")
                break

            if not user_input:
                continue

            # Handle commands
            if user_input.startswith('/'):
                cmd_result = await self._handle_chat_command(user_input, session_messages)
                if cmd_result == 'quit':
                    break
                continue

            # Send to AI
            from arrowera.core.providers.base import ChatMessage
            
            session_messages.append(ChatMessage(role="user", content=user_input))
            
            try:
                result = await self.model_router.generate(
                    messages=session_messages,
                    max_tokens=1024,
                    temperature=0.7,
                )
                
                print(f"\nAssistant: {result.content}")
                session_messages.append(ChatMessage(role="assistant", content=result.content))
                
            except Exception as e:
                print(f"\nError: {e}")

    async def _handle_chat_command(self, command: str, messages: list) -> Optional[str]:
        """Handle chat mode commands."""
        parts = command.split(maxsplit=1)
        cmd = parts[0].lower()
        arg = parts[1] if len(parts) > 1 else ""

        if cmd in ['/quit', '/exit']:
            print("Saving session and exiting...")
            return 'quit'
        
        elif cmd == '/help':
            print("""
Chat Commands:
  /help           Show this help
  /quit, /exit    Exit chat
  /clear          Clear conversation history
  /model <name>   Switch model
  /provider <p>   Switch provider
  /status         Show current status
""")
        
        elif cmd == '/clear':
            messages.clear()
            print("Conversation cleared.")
        
        elif cmd == '/model':
            if arg:
                await self.model_router.switch_model(arg)
                print(f"Switched to model: {arg}")
            else:
                print(f"Current model: {self.model_router.get_current_model()}")
        
        elif cmd == '/provider':
            if arg:
                success = await self.model_router.set_provider(arg, self.model_router.get_current_model() or "default")
                if success:
                    print(f"Switched to provider: {arg}")
                else:
                    print(f"Failed to switch to provider: {arg}")
            else:
                print(f"Current provider: {self.model_router.get_current_provider()}")
        
        elif cmd == '/status':
            health = await self.model_router.health_check()
            print("Provider Health:")
            for provider, healthy in health.items():
                status = "✓" if healthy else "✗"
                print(f"  {status} {provider}")

        return None

    async def cmd_models(self, args):
        """List available models."""
        await self.initialize()
        
        provider = getattr(args, 'provider', None)
        
        if provider:
            success = await self.model_router.set_provider(provider, "default")
            if not success:
                print(f"Could not connect to provider: {provider}")
                return
        
        print("Available Models:")
        print("-" * 40)
        
        health = await self.model_router.health_check()
        for prov, healthy in health.items():
            if healthy:
                models = await self.model_router.list_models()
                for model in models:
                    print(f"  {model.name} ({model.provider})")
        
        if not any(health.values()):
            print("  No providers available. Start Ollama or configure API keys.")

    async def cmd_pull(self, args):
        """Pull/download a model."""
        model_name = getattr(args, 'model', None)
        if not model_name:
            print("Usage: arrowera pull <model_name>")
            return
        
        print(f"Pulling model: {model_name}")
        
        # Try Ollama first
        from arrowera.core.providers.ollama import OllamaProvider
        ollama = OllamaProvider()
        
        if await ollama.initialize():
            success = await ollama.pull_model(model_name)
            if success:
                print(f"Successfully pulled {model_name}")
            else:
                print(f"Failed to pull {model_name}")
        else:
            print("Ollama is not running. Please start Ollama first.")

    async def cmd_remove(self, args):
        """Remove a model."""
        model_name = getattr(args, 'model', None)
        if not model_name:
            print("Usage: arrowera remove <model_name>")
            return
        
        from arrowera.core.providers.ollama import OllamaProvider
        ollama = OllamaProvider()
        
        if await ollama.initialize():
            success = await ollama.remove_model(model_name)
            if success:
                print(f"Successfully removed {model_name}")
            else:
                print(f"Failed to remove {model_name}")
        else:
            print("Ollama is not running.")

    async def cmd_serve(self, args):
        """Start the API server."""
        port = getattr(args, 'port', 8000)
        host = getattr(args, 'host', '0.0.0.0')
        
        print(f"Starting ArrowEra API server on {host}:{port}")
        print("Press Ctrl+C to stop")
        
        # Import and run FastAPI server
        try:
            import uvicorn
            from arrowera.api.server import create_app
            app = create_app()
            uvicorn.run(app, host=host, port=port)
        except ImportError:
            print("uvicorn not installed. Run: pip install uvicorn fastapi")
        except Exception as e:
            print(f"Server error: {e}")

    async def cmd_agent(self, args):
        """Manage AI agents."""
        await self.initialize()
        
        action = getattr(args, 'action', 'list')
        
        if action == 'list':
            agents = self.agent_engine.list_agents()
            if not agents:
                print("No agents created.")
            else:
                print("Agents:")
                for agent in agents:
                    print(f"  - {agent.agent_id} ({agent.status.value})")
        
        elif action == 'create':
            agent_id = getattr(args, 'id', 'agent_1')
            agent_type = getattr(args, 'type', 'general')
            
            self.agent_engine.create_agent(agent_id, agent_type)
            print(f"Created agent: {agent_id}")
        
        elif action == 'run':
            agent_id = getattr(args, 'id', None)
            task = getattr(args, 'task', None)
            
            if not agent_id or not task:
                print("Usage: arrowera agent run --id <agent_id> --task <task>")
                return
            
            result = await self.agent_engine.run_agent(agent_id, task)
            print(f"Task completed: {result['final_message']}")

    async def cmd_rag(self, args):
        """Manage RAG knowledge base."""
        await self.initialize()
        
        action = getattr(args, 'action', 'status')
        
        if action == 'status':
            stats = self.rag_engine.get_statistics()
            print("RAG Knowledge Base:")
            print(f"  Documents: {stats['total_documents']}")
            print(f"  Sources: {list(stats['sources'].keys())}")
        
        elif action == 'search':
            query = getattr(args, 'query', None)
            if not query:
                print("Usage: arrowera rag search --query <text>")
                return
            
            results = await self.rag_engine.search(query)
            print(f"Search results for '{query}':")
            for result in results:
                print(f"  [{result.score:.3f}] {result.document.content[:100]}...")

    async def cmd_ingest(self, args):
        """Ingest documents into RAG."""
        await self.initialize()
        
        file_path = getattr(args, 'file', None)
        text = getattr(args, 'text', None)
        
        if file_path:
            doc_ids = await self.rag_engine.ingest_file(file_path)
            print(f"Ingested {len(doc_ids)} document(s) from {file_path}")
        elif text:
            doc_ids = await self.rag_engine.ingest_text(text)
            print(f"Ingested {len(doc_ids)} document chunk(s)")
        else:
            print("Usage: arrowera ingest --file <path> OR --text <content>")

    async def cmd_doctor(self, args):
        """Check system health."""
        print("ArrowEra Code AI - System Doctor")
        print("=" * 40)
        
        # Check Python version
        print(f"Python: {sys.version.split()[0]}")
        
        # Check dependencies
        deps = {
            'aiohttp': 'Async HTTP client',
            'openai': 'OpenAI SDK',
            'sentence_transformers': 'Embeddings',
            'uvicorn': 'API Server',
            'fastapi': 'Web Framework',
        }
        
        print("\nDependencies:")
        for pkg, desc in deps.items():
            try:
                __import__(pkg.replace('_', '-'))
                print(f"  ✓ {pkg}: {desc}")
            except ImportError:
                print(f"  ✗ {pkg}: {desc} (not installed)")
        
        # Check Ollama
        print("\nLocal AI:")
        try:
            from arrowera.core.providers.ollama import OllamaProvider
            ollama = OllamaProvider()
            if await ollama.initialize():
                models = await ollama.list_models()
                print(f"  ✓ Ollama: Running ({len(models)} models)")
            else:
                print(f"  ✗ Ollama: Not running")
        except Exception as e:
            print(f"  ✗ Ollama: Error - {e}")
        
        # Check API keys
        print("\nAPI Keys:")
        import os
        api_keys = {
            'OPENAI_API_KEY': 'OpenAI',
            'ANTHROPIC_API_KEY': 'Anthropic',
            'OPENROUTER_API_KEY': 'OpenRouter',
            'DASHSCOPE_API_KEY': 'Qwen/DashScope',
        }
        for key, name in api_keys.items():
            if os.getenv(key):
                print(f"  ✓ {name}: Configured")
            else:
                print(f"  ✗ {name}: Not set")

    async def cmd_config(self, args):
        """Manage configuration."""
        config_dir = Path.home() / ".arrowera"
        config_dir.mkdir(exist_ok=True)
        config_file = config_dir / "config.json"
        
        action = getattr(args, 'action', 'show')
        
        if action == 'show':
            if config_file.exists():
                import json
                config = json.loads(config_file.read_text())
                print(json.dumps(config, indent=2))
            else:
                print("No configuration file found.")
                print(f"Create one at: {config_file}")
        
        elif action == 'set':
            key = getattr(args, 'key', None)
            value = getattr(args, 'value', None)
            
            if not key or not value:
                print("Usage: arrowera config set --key <key> --value <value>")
                return
            
            import json
            config = {}
            if config_file.exists():
                config = json.loads(config_file.read_text())
            
            config[key] = value
            config_file.write_text(json.dumps(config, indent=2))
            print(f"Set {key} = {value}")

    def run(self, argv=None):
        """Run the CLI."""
        import argparse
        
        parser = argparse.ArgumentParser(
            prog='arrowera',
            description='ArrowEra Code AI - Multi-Model AI Platform'
        )
        
        subparsers = parser.add_subparsers(dest='command', help='Available commands')
        
        # chat command
        chat_parser = subparsers.add_parser('chat', help='Start interactive chat')
        chat_parser.add_argument('--provider', default='ollama', help='AI provider')
        chat_parser.add_argument('--model', default='qwen2.5-coder:7b', help='Model name')
        
        # models command
        models_parser = subparsers.add_parser('models', help='List available models')
        models_parser.add_argument('--provider', help='Filter by provider')
        
        # pull command
        pull_parser = subparsers.add_parser('pull', help='Pull/download a model')
        pull_parser.add_argument('model', help='Model name to pull')
        
        # remove command
        remove_parser = subparsers.add_parser('remove', help='Remove a model')
        remove_parser.add_argument('model', help='Model name to remove')
        
        # serve command
        serve_parser = subparsers.add_parser('serve', help='Start API server')
        serve_parser.add_argument('--port', type=int, default=8000, help='Port number')
        serve_parser.add_argument('--host', default='0.0.0.0', help='Host address')
        
        # agent command
        agent_parser = subparsers.add_parser('agent', help='Manage AI agents')
        agent_parser.add_argument('action', choices=['list', 'create', 'run'], help='Action')
        agent_parser.add_argument('--id', help='Agent ID')
        agent_parser.add_argument('--type', default='general', help='Agent type')
        agent_parser.add_argument('--task', help='Task to run')
        
        # rag command
        rag_parser = subparsers.add_parser('rag', help='Manage RAG knowledge base')
        rag_parser.add_argument('action', choices=['status', 'search'], help='Action')
        rag_parser.add_argument('--query', help='Search query')
        
        # ingest command
        ingest_parser = subparsers.add_parser('ingest', help='Ingest documents')
        ingest_parser.add_argument('--file', help='File path to ingest')
        ingest_parser.add_argument('--text', help='Text content to ingest')
        
        # doctor command
        subparsers.add_parser('doctor', help='Check system health')
        
        # config command
        config_parser = subparsers.add_parser('config', help='Manage configuration')
        config_parser.add_argument('action', choices=['show', 'set'], help='Action')
        config_parser.add_argument('--key', help='Config key')
        config_parser.add_argument('--value', help='Config value')
        
        args = parser.parse_args(argv)
        
        if not args.command:
            parser.print_help()
            return 1
        
        # Map commands to methods
        commands = {
            'chat': self.cmd_chat,
            'models': self.cmd_models,
            'pull': self.cmd_pull,
            'remove': self.cmd_remove,
            'serve': self.cmd_serve,
            'agent': self.cmd_agent,
            'rag': self.cmd_rag,
            'ingest': self.cmd_ingest,
            'doctor': self.cmd_doctor,
            'config': self.cmd_config,
        }
        
        cmd_func = commands.get(args.command)
        if cmd_func:
            asyncio.run(cmd_func(args))
            return 0
        else:
            parser.print_help()
            return 1


def main():
    """CLI entry point."""
    cli = ArrowEraCLI()
    sys.exit(cli.run())


if __name__ == '__main__':
    main()
