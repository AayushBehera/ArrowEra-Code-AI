"""Rich formatting and TUI utilities for the CLI."""

from typing import Optional, List
from rich.console import Console
from rich.panel import Panel
from rich.syntax import Syntax
from rich.table import Table
from rich.markdown import Markdown
from rich.progress import Progress, SpinnerColumn, TextColumn


# Global console for colored output
console = Console()


def print_header(title: str, subtitle: Optional[str] = None):
    """Print a formatted header."""
    if subtitle:
        console.print(f"\n[bold cyan]{title}[/bold cyan]")
        console.print(f"[dim]{subtitle}[/dim]\n")
    else:
        console.print(f"\n[bold cyan]{'='*50}[/bold cyan]")
        console.print(f"[bold cyan]{title}[/bold cyan]")
        console.print(f"[bold cyan]{'='*50}[/bold cyan]\n")


def print_success(message: str):
    """Print a success message."""
    console.print(f"[green]✅ {message}[/green]")


def print_error(message: str):
    """Print an error message."""
    console.print(f"[red]❌ {message}[/red]")


def print_warning(message: str):
    """Print a warning message."""
    console.print(f"[yellow]⚠️  {message}[/yellow]")


def print_info(message: str):
    """Print an info message."""
    console.print(f"[blue]ℹ️  {message}[/blue]")


def print_code(code: str, language: str = "python"):
    """Print formatted code."""
    syntax = Syntax(code, language, theme="monokai", line_numbers=True)
    console.print(syntax)


def print_panel(content: str, title: str = "", style: str = "blue"):
    """Print content in a panel."""
    panel = Panel(content, title=title, style=style, expand=False)
    console.print(panel)


def print_table(rows: List[tuple], headers: List[str], title: Optional[str] = None):
    """Print a formatted table."""
    table = Table(title=title)
    
    for header in headers:
        table.add_column(header, style="cyan")
    
    for row in rows:
        table.add_row(*[str(x) for x in row])
    
    console.print(table)


def print_markdown(text: str):
    """Print markdown formatted text."""
    md = Markdown(text)
    console.print(md)


def get_prompt(message: str, default: str = "") -> str:
    """Get user input with prompt."""
    if default:
        message = f"{message} [{default}]: "
    else:
        message = f"{message}: "
    return console.input(f"[bold yellow]{message}[/bold yellow]") or default


def get_multiline_input(message: str = "Enter text (Ctrl+D or Ctrl+Z then Enter to finish):") -> str:
    """Get multiline input from user."""
    console.print(f"[bold yellow]{message}[/bold yellow]")
    lines = []
    try:
        while True:
            line = input()
            lines.append(line)
    except EOFError:
        pass
    
    return "\n".join(lines)


def with_spinner(text: str):
    """Context manager for progress spinner."""
    return Progress(
        SpinnerColumn(),
        TextColumn("[progress.description]{task.description}"),
        console=console,
    ).track(
        iter([None]),
        description=text,
    )


class StreamingPrinter:
    """Helper for streaming text output."""
    
    def __init__(self, prefix: str = "", color: str = "green"):
        self.prefix = prefix
        self.color = color
        self.current_line = ""
    
    def print_token(self, token: str):
        """Print a single token, wrapping to new line if needed."""
        self.current_line += token
        
        # Simple line wrapping at 80 chars
        if len(self.current_line) > 80:
            console.print(f"[{self.color}]{self.prefix}{self.current_line}[/{self.color}]")
            self.current_line = ""
        else:
            console.print(f"[{self.color}]{self.prefix}{self.current_line}[/{self.color}]", end="", soft_wrap=True)
    
    def finish(self):
        """Finish streaming output."""
        if self.current_line:
            console.print(f"[{self.color}]{self.prefix}{self.current_line}[/{self.color}]")
        console.print()  # Final newline
