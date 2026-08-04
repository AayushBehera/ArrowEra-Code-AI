"""File System Tool for VibeCoder.

Allows the agent to read, write, and safely modify files within a constrained workspace.
"""

import os
import shutil
from pathlib import Path

WORKSPACE_DIR = Path(r"D:\LOCAL")

# Ensure the workspace exists
WORKSPACE_DIR.mkdir(parents=True, exist_ok=True)


def _safe_path(filepath: str) -> Path:
    """Ensure the target path is within the allowed workspace."""
    path = Path(filepath)
    if not path.is_absolute():
        path = WORKSPACE_DIR / path
        
    try:
        path = path.resolve()
        # Verify the path is relative to WORKSPACE_DIR
        path.relative_to(WORKSPACE_DIR.resolve())
        return path
    except ValueError:
        raise ValueError(f"Security Error: Path {filepath} is outside the allowed workspace D:\\LOCAL")


def write_file(filepath: str, content: str) -> str:
    """Write exact content to a file."""
    try:
        path = _safe_path(filepath)
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        return f"Successfully wrote to {filepath}"
    except Exception as e:
        return f"Error writing file {filepath}: {str(e)}"


def read_file(filepath: str) -> str:
    """Read full content of a file."""
    try:
        path = _safe_path(filepath)
        if not path.exists():
            return f"Error: File {filepath} does not exist."
        with open(path, "r", encoding="utf-8") as f:
            return f.read()
    except Exception as e:
        return f"Error reading file {filepath}: {str(e)}"


def list_files(directory: str = ".") -> str:
    """List all files in a directory."""
    try:
        path = _safe_path(directory)
        if not path.exists() or not path.is_dir():
            return f"Error: Directory {directory} does not exist."
        
        files = []
        for item in path.iterdir():
            if item.is_file():
                files.append(f"📄 {item.name}")
            elif item.is_dir():
                files.append(f"📁 {item.name}/")
                
        return "\n".join(files) if files else "Directory is empty."
    except Exception as e:
        return f"Error listing directory {directory}: {str(e)}"


def delete_file(filepath: str) -> str:
    """Delete a file or empty directory."""
    try:
        path = _safe_path(filepath)
        if not path.exists():
            return f"Error: Path {filepath} does not exist."
            
        if path.is_file():
            path.unlink()
            return f"Successfully deleted file {filepath}"
        elif path.is_dir():
            try:
                path.rmdir()
                return f"Successfully deleted directory {filepath}"
            except OSError:
                shutil.rmtree(path)
                return f"Successfully force-deleted directory {filepath} and its contents"
    except Exception as e:
        return f"Error deleting {filepath}: {str(e)}"
