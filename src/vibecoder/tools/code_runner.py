"""Code Runner Tool for VibeCoder.

Executes standalone Python or Node code snippets securely within the workspace.
"""

import os
import uuid
from pathlib import Path
from vibecoder.tools.terminal_tool import run_command

WORKSPACE_DIR = Path(r"D:\LOCAL")

def execute_code(language: str, code: str) -> str:
    """
    Saves and executes a code snippet.
    
    Args:
        language: 'python' or 'javascript' / 'node'
        code: The raw code string to execute
        
    Returns:
        The execution output (STDOUT/STDERR)
    """
    tmp_filename = f"vibecoder_tmp_{uuid.uuid4().hex[:8]}"
    
    if language.lower() in ['py', 'python']:
        ext = ".py"
        cmd = "python"
    elif language.lower() in ['js', 'javascript', 'node']:
        ext = ".js"
        cmd = "node"
    else:
        return f"Error: Unsupported language '{language}'. Use 'python' or 'node'."
        
    file_path = WORKSPACE_DIR / f"{tmp_filename}{ext}"
    
    try:
        # Write snippet
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(code)
            
        # Execute
        result = run_command(f"{cmd} {tmp_filename}{ext}", timeout=30)
        return result
        
    except Exception as e:
         return f"Execution failed: {str(e)}"
    finally:
         # Clean up
         if file_path.exists():
             file_path.unlink()
