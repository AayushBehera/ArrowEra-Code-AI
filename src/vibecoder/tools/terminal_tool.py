"""Terminal execution tool for VibeCoder.

Allows the agent to securely run shell commands and capture their output.
"""

import subprocess
import os
from pathlib import Path

WORKSPACE_DIR = Path(r"D:\LOCAL")


def run_command(command: str, timeout: int = 60) -> str:
    """
    Run a shell command in the workspace directory.
    
    Args:
        command: The command to run (e.g., 'npm install', 'python script.py')
        timeout: Maximum execution time in seconds
        
    Returns:
        The standard output or standard error of the command execution.
    """
    try:
        # We run commands with shell=True inside the D:\LOCAL workspace
        result = subprocess.run(
            command,
            cwd=str(WORKSPACE_DIR),
            shell=True,
            capture_output=True,
            text=True,
            timeout=timeout
        )
        
        output = ""
        if result.stdout:
            output += f"--- STDOUT ---\n{result.stdout}\n"
        if result.stderr:
            output += f"--- STDERR ---\n{result.stderr}\n"
            
        if result.returncode == 0:
            if not output:
                return f"Command execution successful (No output returned)."
            return output
        else:
            return f"Command failed with exit code {result.returncode}:\n{output}"
            
    except subprocess.TimeoutExpired:
        return f"Error: Command timed out after {timeout} seconds."
    except Exception as e:
        return f"Error executing command: {str(e)}"
