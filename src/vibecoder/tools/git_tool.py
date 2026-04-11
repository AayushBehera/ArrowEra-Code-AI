"""Git integration tool for VibeCoder.

Allows the agent to initialize, commit, and manage git repositories locally.
"""

from vibecoder.tools.terminal_tool import run_command

def git_init() -> str:
    """Initializes a new git repository in the workspace."""
    return run_command("git init")

def git_status() -> str:
    """Checks the current git status."""
    return run_command("git status")

def git_add(filepath: str = ".") -> str:
    """Stages files for commit."""
    return run_command(f"git add {filepath}")

def git_commit(message: str) -> str:
    """Commits staged files with a message."""
    # Escape quotes in message to prevent shell insertion attacks
    safe_msg = message.replace('"', '\\"')
    return run_command(f'git commit -m "{safe_msg}"')

def git_log(count: int = 5) -> str:
    """View the recent commit history."""
    return run_command(f"git log -n {count} --oneline")
