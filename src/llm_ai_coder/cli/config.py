"""Configuration management for the LLM CLI."""

import os
import json
import logging
from pathlib import Path
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)


class Config:
    """Manages CLI configuration and state."""

    def __init__(self):
        self.config_dir = Path.home() / ".llm_ai_coder"
        self.config_file = self.config_dir / "config.json"
        self.models_dir = self.config_dir / "models"
        self.data_dir = self.config_dir / "data"
        self.cache_dir = self.config_dir / "cache"

        # Create directories
        try:
            self.config_dir.mkdir(exist_ok=True)
            self.models_dir.mkdir(exist_ok=True)
            self.data_dir.mkdir(exist_ok=True)
            self.cache_dir.mkdir(exist_ok=True)
        except OSError as e:
            logger.error(f"Failed to create config directories: {e}")
            # Try to continue with existing directories

        # Load config
        self.data: Dict[str, Any] = self._load_config()

    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from file or create defaults."""
        if self.config_file.exists():
            try:
                with open(self.config_file, 'r') as f:
                    return json.load(f)
            except json.JSONDecodeError as e:
                logger.warning(f"Corrupted config file, using defaults: {e}")
            except (IOError, OSError) as e:
                logger.warning(f"Could not read config file, using defaults: {e}")
            except Exception as e:
                logger.warning(f"Unexpected error loading config, using defaults: {e}")

        # Default config -- Qwen 2.5 Coder
        return {
            "model": "Qwen/Qwen2.5-Coder-7B-Instruct",
            "device": "cpu",
            "max_tokens": 2048,
            "temperature": 0.3,
            "top_p": 0.95,
            "streaming": True,
            "quantized": False,
        }

    def save(self):
        """Save configuration to file."""
        try:
            with open(self.config_file, 'w') as f:
                json.dump(self.data, f, indent=2)
        except (IOError, OSError) as e:
            logger.error(f"Failed to save config: {e}")
        except Exception as e:
            logger.error(f"Unexpected error saving config: {e}")

    def get(self, key: str, default: Any = None) -> Any:
        """Get configuration value."""
        return self.data.get(key, default)

    def set(self, key: str, value: Any):
        """Set configuration value."""
        self.data[key] = value
        self.save()


# Global config instance
_config: Optional[Config] = None


def get_config() -> Config:
    """Get or create global config instance."""
    global _config
    if _config is None:
        _config = Config()
    return _config

