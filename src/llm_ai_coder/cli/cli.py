"""Main LLM CLI using Click."""

import click
import logging
from pathlib import Path

from .config import get_config
from .models import get_model_manager
from .formatting import (
    print_header, print_info, print_error, print_success,
    console, get_prompt, print_table
)
from .chat import run_chat
from .api_models_fixed import get_api_model_manager
from .features import SemanticSearch, DataProcessor
from ..core.ai_core import get_ai_core

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@click.group()
@click.version_option(version="0.2.0")
def cli():
    """LLM AI Coder - Advanced Local Language Model CLI.

    Powered by Qwen 2.5. All local. All private. No internet required.
    """
    pass


@cli.command()
@click.option('--model', default=None, help='HuggingFace model ID')
def chat(model):
    """Start interactive chat session."""
    config = get_config()
    manager = get_model_manager()
    
    print_header("💬 LLM Chat Interface")
    
    # Load model if needed
    if not manager.is_loaded():
        print_info(f"Loading model: {model or config.get('model')}")
        if not manager.load_model(model):
            print_error("Failed to load model")
            return
    
    run_chat(model)


@cli.command()
@click.argument('prompt')
@click.option('--model', default=None, help='HuggingFace model ID')
@click.option('--tokens', default=128, help='Max tokens to generate')
@click.option('--temperature', default=0.7, help='Sampling temperature')
def generate(prompt, model, tokens, temperature):
    """Generate text from a prompt."""
    manager = get_model_manager()
    
    print_header("✍️ Text Generation")
    console.print(f"[cyan]Prompt:[/cyan] {prompt}\n")
    
    # Load model if needed
    if not manager.is_loaded():
        print_info("Loading model...")
        if not manager.load_model(model):
            print_error("Failed to load model")
            return
    
    # Generate
    print_info("Generating...")
    response = manager.generate(
        prompt,
        max_tokens=tokens,
        temperature=temperature
    )
    
    if not response.startswith("❌"):
        console.print(f"[green]{response}[/green]")
    else:
        print_error(response)


@cli.command()
@click.argument('concept')
@click.option('--model', default=None, help='HuggingFace model ID')
def explain(concept, model):
    """Explain a concept."""
    manager = get_model_manager()

    # Load model if needed
    if not manager.is_loaded():
        print_info("Loading model...")
        if not manager.load_model(model):
            print_error("Failed to load model")
            return

    ai = get_ai_core()
    result = ai.generate(
        prompt=f"Explain the concept '{concept}' clearly and concisely with examples.",
        max_tokens=512,
        temperature=0.5,
        use_reasoning=True
    )
    if result and not result.startswith("Error") and not result.startswith("❌"):
        console.print(f"\n[green]{result}[/green]")
    else:
        print_error(result)


@cli.command()
@click.argument('problem')
@click.option('--steps', default=3, help='Number of reasoning steps')
@click.option('--model', default=None, help='HuggingFace model ID')
def reason(problem, steps, model):
    """Solve a problem with step-by-step reasoning."""
    manager = get_model_manager()

    # Load model if needed
    if not manager.is_loaded():
        print_info("Loading model...")
        if not manager.load_model(model):
            print_error("Failed to load model")
            return

    ai = get_ai_core()
    result = ai.generate(
        prompt=f"Solve this problem with step-by-step reasoning: {problem}",
        max_tokens=1024,
        temperature=0.5,
        use_reasoning=True
    )
    if result and not result.startswith("Error") and not result.startswith("❌"):
        console.print(f"\n[green]{result}[/green]")
    else:
        print_error(result)


@cli.command()
@click.argument('query')
@click.option('--top-k', default=5, help='Number of results')
def search(query, top_k):
    """Search indexed documents."""
    search_engine = SemanticSearch()
    
    if not search_engine.load_index():
        print_error("No indexed documents found")
        print_info("Use 'index' command to index documents first")
        return
    
    print_header("🔍 Semantic Search")
    console.print(f"[cyan]Query:[/cyan] {query}\n")
    
    results = search_engine.search(query, top_k)
    
    if results:
        rows = [
            (doc[:80] + "..." if len(doc) > 80 else doc, f"{score:.3f}")
            for doc, score in results
        ]
        print_table(rows, ["Document", "Score"])
    else:
        print_info("No results found")


@cli.command()
@click.argument('text_file', type=click.Path(exists=True))
def index(text_file):
    """Index documents for semantic search."""
    print_header("📚 Indexing Documents")
    
    # Read documents
    try:
        with open(text_file, 'r') as f:
            content = f.read()
        
        # Simple split by paragraphs
        docs = [d.strip() for d in content.split('\n\n') if d.strip()]
        
        print_info(f"Found {len(docs)} documents")
        
        search_engine = SemanticSearch()
        search_engine.index_documents(docs)
    
    except Exception as e:
        print_error(f"Failed to index: {e}")


@cli.command()
@click.argument('text')
@click.option('--max-length', default=150, help='Max summary length')
def summarize(text, max_length):
    """Summarize text."""
    manager = get_model_manager()
    
    # Load model if needed
    if not manager.is_loaded():
        print_info("Loading model...")
        if not manager.load_model():
            print_error("Failed to load model")
            return
    
    print_header("📋 Text Summarization")
    summary = DataProcessor.summarize_text(text, max_length)
    
    if summary:
        console.print(f"[green]{summary}[/green]")


@cli.command()
@click.argument('text')
def sentiment(text):
    """Analyze sentiment of text."""
    manager = get_model_manager()
    
    # Load model if needed
    if not manager.is_loaded():
        print_info("Loading model...")
        if not manager.load_model():
            print_error("Failed to load model")
            return
    
    print_header("😊 Sentiment Analysis")
    console.print(f"[cyan]Text:[/cyan] {text}\n")
    
    sentiment_score = DataProcessor.classify_sentiment(text)
    
    emoji_map = {
        "positive": "😊",
        "negative": "😞",
        "neutral": "😐"
    }
    
    emoji = emoji_map.get(sentiment_score, "❓")
    console.print(f"[bold]Sentiment: {emoji} {sentiment_score.upper()}[/bold]")


@cli.command()
@click.argument('text')
def keywords(text):
    """Extract keywords from text."""
    manager = get_model_manager()
    
    # Load model if needed
    if not manager.is_loaded():
        print_info("Loading model...")
        if not manager.load_model():
            print_error("Failed to load model")
            return
    
    print_header("🏷️  Keyword Extraction")
    kws = DataProcessor.extract_keywords(text)
    
    if kws:
        console.print("[cyan]Keywords:[/cyan]")
        for i, kw in enumerate(kws[:10], 1):
            console.print(f"  {i}. {kw}")


@cli.command()
@click.option('--model', default=None, help='HuggingFace model ID to load')
def models(model):
    """Manage models."""
    config = get_config()
    manager = get_model_manager()
    
    print_header("🤖 Model Management")
    
    current_model = config.get('model')
    status = "✅ Loaded" if manager.is_loaded() else "⚠️  Not loaded"
    
    console.print(f"[cyan]Current model:[/cyan] {current_model} ({status})")
    console.print(f"[cyan]Device:[/cyan] {manager.device}")
    
    if model:
        print_info(f"Loading model: {model}")
        if manager.load_model(model):
            print_success("Model loaded successfully")
        else:
            print_error("Failed to load model")


@cli.command()
def config():
    """Show and edit configuration."""
    cfg = get_config()
    
    print_header("⚙️  Configuration")
    
    rows = [
        ("Model", cfg.get("model")),
        ("Device", cfg.get("device")),
        ("Max Tokens", cfg.get("max_tokens")),
        ("Temperature", cfg.get("temperature")),
        ("Top P", cfg.get("top_p")),
        ("Streaming", cfg.get("streaming")),
    ]
    
    print_table(rows, ["Setting", "Value"])


@cli.command()
def info():
    """Show system and runtime information."""
    config = get_config()
    manager = get_model_manager()
    
    print_header("ℹ️  System Information")
    
    try:
        import torch
        torch_available = "✅"
        torch_version = torch.__version__
        cuda_available = "✅" if torch.cuda.is_available() else "❌"
    except:
        torch_available = "❌"
        torch_version = "Not installed"
        cuda_available = "N/A"
    
    try:
        import transformers
        hf_version = transformers.__version__
    except:
        hf_version = "Not installed"
    
    rows = [
        ("PyTorch", f"{torch_available} {torch_version}"),
        ("HuggingFace", hf_version),
        ("CUDA", cuda_available),
        ("Model Status", "✅ Loaded" if manager.is_loaded() else "⚠️  Not loaded"),
        ("Config Dir", str(config.config_dir)),
    ]
    
    print_table(rows, ["Component", "Status"])


# -----------------------------------------------------------------------
# New unified analysis commands (CLI + Web share same backend)
# -----------------------------------------------------------------------

@cli.command()
@click.argument('text')
def analyze(text):
    """Full cognitive analysis of input text."""
    ai = get_ai_core()
    if not ai.is_loaded():
        print_info("Loading AI model...")
        manager = get_model_manager()
        if not manager.load_model():
            print_error("Failed to load model")
            return

    print_header("🔍 Analysis Results")
    result = ai.analyze(text)

    rows = [
        ("Detected Distortion", result.detected_distortion),
        ("Clarity Score", f"{result.clarity_score:.2f}"),
        ("Primary Emotion", result.emotion_analysis.get("primary", "N/A")),
        ("Secondary Emotion", result.emotion_analysis.get("secondary", "N/A")),
    ]
    print_table(rows, ["Metric", "Value"])

    console.print(f"\n[bold cyan]CBT Reframe:[/bold cyan]\n{result.cbt_reframe}")

    if result.cognitive_data:
        console.print(f"\n[bold cyan]Cognitive Data:[/bold cyan]")
        cog = result.cognitive_data
        console.print(f"  Word count: {cog.get('word_count', 'N/A')}")
        console.print(f"  Sentence count: {cog.get('sentence_count', 'N/A')}")
        console.print(f"  Complexity: {cog.get('complexity', 'N/A')}")


@cli.command()
@click.argument('text')
def pattern_report(text):
    """Analyze cognitive and linguistic patterns in text."""
    ai = get_ai_core()
    if not ai.is_loaded():
        print_info("Loading AI model...")
        manager = get_model_manager()
        if not manager.load_model():
            print_error("Failed to load model")
            return

    print_header("📊 Pattern Report")
    result = ai.pattern_report(text)

    console.print(f"[bold cyan]Summary:[/bold cyan] {result.summary}")
    console.print(f"[bold cyan]Confidence:[/bold cyan] {result.confidence:.2f}")

    if result.patterns:
        rows = [(p.get("type", ""), p.get("description", "")[:60], f"{p.get('confidence', 0):.2f}")
                for p in result.patterns]
        print_table(rows, ["Type", "Description", "Confidence"])


@cli.command()
@click.argument('baseline')
@click.argument('current')
def drift_analysis(baseline, current):
    """Compare two texts for cognitive drift."""
    ai = get_ai_core()
    if not ai.is_loaded():
        print_info("Loading AI model...")
        manager = get_model_manager()
        if not manager.load_model():
            print_error("Failed to load model")
            return

    print_header("📈 Drift Analysis")
    result = ai.drift_analysis(baseline, current)

    rows = [
        ("Drift Detected", "✅ Yes" if result.drift_detected else "❌ No"),
        ("Drift Score", f"{result.drift_score:.2f}"),
        ("Details", result.details[:100]),
    ]
    print_table(rows, ["Metric", "Value"])


@cli.command()
@click.argument('text')
def generate_fingerprint(text):
    """Generate cognitive fingerprint of input text."""
    ai = get_ai_core()
    if not ai.is_loaded():
        print_info("Loading AI model...")
        manager = get_model_manager()
        if not manager.load_model():
            print_error("Failed to load model")
            return

    print_header("🧠 Cognitive Fingerprint")
    result = ai.generate_fingerprint(text)

    rows = [
        ("Thinking Style", result.thinking_style),
        ("Complexity", f"{result.complexity:.2f}"),
        ("Emotional Tone", result.emotional_tone),
        ("Reasoning Depth", f"{result.reasoning_depth:.2f}"),
        ("Bias Indicators", ", ".join(result.bias_indicators) if result.bias_indicators else "None detected"),
    ]
    print_table(rows, ["Attribute", "Value"])


def main():
    """Entry point for the CLI."""
    cli()


if __name__ == '__main__':
    main()
