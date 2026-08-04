"""API-based model manager for smart AI agents."""

import os
import json
from typing import Optional
from pathlib import Path

# Try to import OpenAI client
try:
    from openai import OpenAI
    OPENAI_CLIENT_AVAILABLE = True
except ImportError:
    OPENAI_CLIENT_AVAILABLE = False

try:
    import requests
except ImportError:
    requests = None

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from .config import get_config
from ..core.reasoning_module import ReasoningEngine


class APIModelManager:
    """Manages API-based AI models (OpenAI, Anthropic, etc.)."""
    
    def __init__(self):
        self.config = get_config()
        self.reasoning_engine = ReasoningEngine()
        self.api_key = None
        self.api_type = None
        self.model_name = None
        
    def load_api_model(self, api_type: str = "qwen", model_name: str = None, api_key: str = None) -> bool:
        """
        Load an API-based model.

        Args:
            api_type: "qwen", "openai", "anthropic", or "ollama"
            model_name: Model name (e.g., "qwen-plus", "gpt-4", "claude-3-sonnet")
            api_key: API key (or None for local APIs like Ollama)
        """
        self.api_type = api_type.lower()

        # Set default models
        if model_name is None:
            if self.api_type == "qwen":
                model_name = "qwen-plus"  # Qwen Plus - balanced performance
            elif self.api_type == "openai":
                model_name = "gpt-4o"
            elif self.api_type == "anthropic":
                model_name = "claude-3-5-sonnet-20240620"
            elif self.api_type == "ollama":
                model_name = "llama3"

        self.model_name = model_name

        # Get API key from env or parameter
        if api_key:
            self.api_key = api_key
        elif self.api_type == "qwen":
            self.api_key = os.getenv("DASHSCOPE_API_KEY") or os.getenv("QWEN_API_KEY")
        elif self.api_type == "openai":
            self.api_key = os.getenv("OPENAI_API_KEY")
        elif self.api_type == "anthropic":
            self.api_key = os.getenv("ANTHROPIC_API_KEY")
        elif self.api_type == "ollama":
            self.api_key = None  # Ollama doesn't need API key

        if self.api_type != "ollama" and not self.api_key:
            print(f"❌ No API key found for {self.api_type}. Please set the appropriate environment variable.")
            return False

        print(f"✅ API Model configured: {self.api_type} - {self.model_name}")
        return True
    
    def generate(self, prompt: str, max_tokens: int = 2048, temperature: float = 0.7, use_reasoning: bool = True) -> str:
        """Generate text using API."""
        
        if not self.api_type:
            return "❌ No API model loaded. Use /api command."
        
        if requests is None:
            return "❌ Install requests: pip install requests"
        
        # For API models, use minimal enhancement (they're already smart)
        if use_reasoning:
            enhanced_prompt = self.reasoning_engine.enhance_prompt(prompt)
        else:
            enhanced_prompt = prompt
        
        try:
            if self.api_type == "qwen":
                return self._call_qwen(enhanced_prompt, max_tokens, temperature)
            elif self.api_type == "openai":
                return self._call_openai(enhanced_prompt, max_tokens, temperature)
            elif self.api_type == "anthropic":
                return self._call_anthropic(enhanced_prompt, max_tokens, temperature)
            elif self.api_type == "ollama":
                return self._call_ollama(enhanced_prompt, max_tokens, temperature)
            else:
                return f"❌ Unsupported API type: {self.api_type}"
        except Exception as e:
            return f"❌ API call failed: {e}"
    
    def _call_openai(self, prompt: str, max_tokens: int, temperature: float) -> str:
        """Call OpenAI API using official client."""
        if not OPENAI_CLIENT_AVAILABLE:
            # Fallback to requests if openai package not installed
            return self._call_openai_fallback(prompt, max_tokens, temperature)

        try:
            client = OpenAI(api_key=self.api_key)

            response = client.chat.completions.create(
                model=self.model_name,
                messages=[
                    {"role": "system", "content": "You are an expert programmer and coding assistant. Provide accurate, working code and clear explanations. Always answer the exact question asked."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=max_tokens,
                temperature=temperature
            )

            if response.choices and len(response.choices) > 0:
                content = response.choices[0].message.content
                if content:
                    return content
            return "[Empty response from API]"
        except Exception as e:
            return f"❌ OpenAI API error: {e}"
    
    def _call_openai_fallback(self, prompt: str, max_tokens: int, temperature: float) -> str:
        """Fallback OpenAI API call using requests."""
        if requests is None:
            return "❌ requests library not installed. Install with: pip install requests"

        url = "https://api.openai.com/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        data = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": "You are an expert programmer and coding assistant. Provide accurate, working code and clear explanations. Always answer the exact question asked."},
                {"role": "user", "content": prompt}
            ],
            "max_tokens": max_tokens,
            "temperature": temperature
        }

        try:
            response = requests.post(url, headers=headers, json=data, timeout=60)
            response.raise_for_status()
            result = response.json()
            choices = result.get("choices")
            if choices and len(choices) > 0:
                content = choices[0].get("message", {}).get("content")
                if content:
                    return content
            return "[Empty response from API]"
        except requests.exceptions.Timeout:
            return "❌ OpenAI API request timed out"
        except requests.exceptions.HTTPError as e:
            return f"❌ OpenAI API HTTP error: {e}"
        except (ValueError, KeyError) as e:
            return f"❌ OpenAI API response parsing error: {e}"
        except Exception as e:
            return f"❌ OpenAI API error: {e}"
    
    def _call_anthropic(self, prompt: str, max_tokens: int, temperature: float) -> str:
        """Call Anthropic API."""
        if requests is None:
            return "❌ requests library not installed. Install with: pip install requests"

        url = "https://api.anthropic.com/v1/messages"
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json"
        }
        data = {
            "model": self.model_name,
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": max_tokens,
            "temperature": temperature
        }

        try:
            response = requests.post(url, headers=headers, json=data, timeout=60)
            response.raise_for_status()
            result = response.json()
            content_list = result.get("content")
            if content_list and len(content_list) > 0:
                text = content_list[0].get("text")
                if text:
                    return text
            return "[Empty response from API]"
        except requests.exceptions.Timeout:
            return "❌ Anthropic API request timed out"
        except requests.exceptions.HTTPError as e:
            return f"❌ Anthropic API HTTP error: {e}"
        except (ValueError, KeyError) as e:
            return f"❌ Anthropic API response parsing error: {e}"
        except Exception as e:
            return f"❌ Anthropic API error: {e}"
    
    def _call_qwen(self, prompt: str, max_tokens: int, temperature: float) -> str:
        """Call Qwen DashScope API with comprehensive error handling."""
        if requests is None:
            return "❌ requests library not installed. Install with: pip install requests"

        # Use OpenAI-compatible endpoint (DashScope supports it)
        base_url = os.getenv("QWEN_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
        url = f"{base_url}/chat/completions"
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        system_prompt = """You are QwenCoder, expert AI coding assistant powered by Qwen 2.5.
- Provide PRODUCTION-READY, tested code
- Use best practices & modern Python
- Include error handling & type hints
- Think step-by-step before answering
- Verify facts before responding
- Prefer clarity over verbosity
- Always answer the exact question asked"""

        data = {
            "model": self.model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt}
            ],
            "max_tokens": max_tokens,
            "temperature": temperature
        }

        try:
            response = requests.post(url, headers=headers, json=data, timeout=120)
            response.raise_for_status()
            result = response.json()
            choices = result.get("choices")
            if choices and len(choices) > 0:
                content = choices[0].get("message", {}).get("content")
                if content and content.strip():
                    return content.strip()
            return "[Empty response from Qwen API]"
        except requests.exceptions.Timeout:
            return "❌ Qwen API request timed out. Please try again."
        except requests.exceptions.HTTPError as e:
            status_code = e.response.status_code if hasattr(e, 'response') else 'unknown'
            if status_code == 401:
                return "❌ Invalid Qwen API key. Please check your DASHSCOPE_API_KEY."
            elif status_code == 429:
                return "❌ Qwen API rate limit exceeded. Please wait and try again."
            else:
                return f"❌ Qwen API HTTP error: {e}"
        except (ValueError, KeyError) as e:
            return f"❌ Qwen API response parsing error: {e}"
        except Exception as e:
            return f"❌ Qwen API error: {e}"
    
    def _call_ollama(self, prompt: str, max_tokens: int, temperature: float) -> str:
        """Call Ollama local API."""
        if requests is None:
            return "❌ requests library not installed. Install with: pip install requests"

        url = "http://localhost:11434/api/generate"
        data = {
            "model": self.model_name,
            "prompt": prompt,
            "stream": False,
            "options": {
                "num_predict": max_tokens,
                "temperature": temperature
            }
        }

        try:
            response = requests.post(url, json=data, timeout=120)
            response.raise_for_status()
            result = response.json()
            content = result.get("response")
            if content:
                return content
            return "[Empty response from Ollama]"
        except requests.exceptions.ConnectionError:
            return "❌ Cannot connect to Ollama. Is Ollama running on localhost:11434?"
        except requests.exceptions.Timeout:
            return "❌ Ollama request timed out"
        except (ValueError, KeyError) as e:
            return f"❌ Ollama response parsing error: {e}"
        except Exception as e:
            return f"❌ Ollama error: {e}"
    
    def is_loaded(self) -> bool:
        """Check if API model is configured."""
        return self.api_type is not None


_api_manager: Optional[APIModelManager] = None

def get_api_model_manager() -> APIModelManager:
    """Get or create global API model manager."""
    global _api_manager
    if _api_manager is None:
        _api_manager = APIModelManager()
    return _api_manager

