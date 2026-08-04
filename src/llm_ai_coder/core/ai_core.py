"""
Unified AI Core Module

Central AI processing layer used by BOTH CLI and Web UI.
All AI calls (analysis, generation, reasoning) go through this module.
Model: Qwen 2.5 (default: Qwen/Qwen2.5-Coder-7B-Instruct for local, Qwen API for cloud)

Pipeline: Input -> Validation -> Processing -> AI -> Output -> Storage
"""

import os
import re
import json
import time
import logging
import hashlib
from pathlib import Path
from typing import Optional, Dict, Any, List
from dataclasses import dataclass, field, asdict
from datetime import datetime

logger = logging.getLogger(__name__)

# API Client Imports are deferred to module load time
OPENAI_CLIENT_AVAILABLE = False
REQUESTS_AVAILABLE = False
TORCH_AVAILABLE = False

from ..cli.config import get_config


# ---------------------------------------------------------------------------
# Lazy import helpers
# ---------------------------------------------------------------------------

def _ensure_openai():
    """Lazily import OpenAI client."""
    global OPENAI_CLIENT_AVAILABLE
    if not OPENAI_CLIENT_AVAILABLE:
        try:
            from openai import OpenAI as _OpenAI
            import builtins
            builtins.OpenAI = _OpenAI
            OPENAI_CLIENT_AVAILABLE = True
        except ImportError:
            pass
    return OPENAI_CLIENT_AVAILABLE


def _ensure_requests():
    """Lazily import requests."""
    global REQUESTS_AVAILABLE
    if not REQUESTS_AVAILABLE:
        try:
            import requests as _requests
            import builtins
            builtins.requests = _requests
            REQUESTS_AVAILABLE = True
        except ImportError:
            pass
    return REQUESTS_AVAILABLE


def _ensure_torch():
    """Lazily import torch and transformers."""
    global TORCH_AVAILABLE
    if not TORCH_AVAILABLE:
        try:
            import torch as _torch
            from transformers import AutoTokenizer as _AutoTokenizer
            from transformers import AutoModelForCausalLM as _AutoModel
            from transformers import pipeline as _pipeline
            import builtins
            builtins.torch = _torch
            builtins.AutoTokenizer = _AutoTokenizer
            builtins.AutoModelForCausalLM = _AutoModel
            builtins.pipeline = _pipeline
            TORCH_AVAILABLE = True
        except ImportError:
            pass
    return TORCH_AVAILABLE

# ---------------------------------------------------------------------------
# Data Models
# ---------------------------------------------------------------------------

@dataclass
class AnalysisResult:
    """Structured output from the analyze pipeline."""
    original_input: str
    detected_distortion: str
    emotion_analysis: Dict[str, str]
    cbt_reframe: str
    clarity_score: float
    cognitive_data: Dict[str, Any]
    ai_response: str
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

    def to_json(self) -> str:
        return json.dumps(self.to_dict(), indent=2)


@dataclass
class GenerationResult:
    """Output from a generation call."""
    prompt: str
    response: str
    model: str
    tokens_used: int
    duration_ms: float
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class PatternReport:
    """Output from pattern analysis."""
    patterns: List[Dict[str, Any]]
    summary: str
    confidence: float

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class DriftReport:
    """Output from drift analysis."""
    baseline: str
    current: str
    drift_detected: bool
    drift_score: float
    details: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class CognitiveFingerprint:
    """Cognitive fingerprint of a user's input."""
    thinking_style: str
    complexity: float
    emotional_tone: str
    reasoning_depth: float
    bias_indicators: List[str]

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


# ---------------------------------------------------------------------------
# Input Validation
# ---------------------------------------------------------------------------

class InputValidator:
    """Sanitizes and validates all inputs before AI processing."""

    MAX_INPUT_LENGTH = 10000
    MIN_INPUT_LENGTH = 1

    # Dangerous patterns to reject
    DANGEROUS_PATTERNS = [
        re.compile(r'<script', re.IGNORECASE),
        re.compile(r'javascript:', re.IGNORECASE),
        re.compile(r'eval\s*\(', re.IGNORECASE),
        re.compile(r'exec\s*\(', re.IGNORECASE),
        re.compile(r'__import__', re.IGNORECASE),
        re.compile(r'os\.system', re.IGNORECASE),
        re.compile(r'subprocess', re.IGNORECASE),
    ]

    @classmethod
    def validate(cls, text: str) -> tuple:
        """
        Validate input text.
        Returns (is_valid: bool, error_message: str).
        """
        if not text or not isinstance(text, str):
            return False, "Input must be a non-empty string"

        stripped = text.strip()

        if len(stripped) < cls.MIN_INPUT_LENGTH:
            return False, f"Input too short (min {cls.MIN_INPUT_LENGTH} chars)"

        if len(stripped) > cls.MAX_INPUT_LENGTH:
            return False, f"Input too long (max {cls.MAX_INPUT_LENGTH} chars, got {len(stripped)})"

        for pattern in cls.DANGEROUS_PATTERNS:
            if pattern.search(stripped):
                return False, "Input contains potentially dangerous patterns"

        return True, ""

    @classmethod
    def sanitize(cls, text: str) -> str:
        """Basic sanitization -- strip null bytes and control chars."""
        if not text:
            return ""
        # Remove null bytes
        text = text.replace('\x00', '')
        # Remove control characters except newline/tab
        text = ''.join(c for c in text if c == '\n' or c == '\t' or (ord(c) >= 32))
        return text.strip()


# ---------------------------------------------------------------------------
# Rate Limiter
# ---------------------------------------------------------------------------

class RateLimiter:
    """Simple in-memory rate limiter for AI calls."""

    def __init__(self, max_calls: int = 60, window_seconds: int = 60):
        self.max_calls = max_calls
        self.window_seconds = window_seconds
        self._calls: List[float] = []

    def is_allowed(self) -> bool:
        now = time.time()
        # Remove calls outside the window
        self._calls = [t for t in self._calls if now - t < self.window_seconds]
        if len(self._calls) >= self.max_calls:
            return False
        self._calls.append(now)
        return True

    def wait_time(self) -> float:
        """How long to wait before next call is allowed."""
        if not self._calls:
            return 0
        now = time.time()
        self._calls = [t for t in self._calls if now - t < self.window_seconds]
        if len(self._calls) < self.max_calls:
            return 0
        return self.window_seconds - (now - self._calls[0])


# ---------------------------------------------------------------------------
# Result Cache
# ---------------------------------------------------------------------------

class ResultCache:
    """Simple TTL cache for AI results with LRU eviction."""

    def __init__(self, max_size: int = 100, ttl_seconds: int = 300):
        self.max_size = max_size
        self.ttl = ttl_seconds
        self._cache: Dict[str, tuple] = {}  # key -> (result, timestamp, access_count)
        self._access_order: List[str] = []  # Track access order for LRU

    def _key(self, prompt: str, **kwargs) -> str:
        raw = json.dumps({"prompt": prompt, **kwargs}, sort_keys=True)
        return hashlib.md5(raw.encode()).hexdigest()

    def get(self, prompt: str, **kwargs) -> Optional[str]:
        key = self._key(prompt, **kwargs)
        if key in self._cache:
            result, ts, _ = self._cache[key]
            if time.time() - ts < self.ttl:
                # Update access count and move to end for LRU
                self._cache[key] = (result, ts, self._cache[key][2] + 1)
                if key in self._access_order:
                    self._access_order.remove(key)
                self._access_order.append(key)
                return result
            del self._cache[key]
            if key in self._access_order:
                self._access_order.remove(key)
        return None

    def set(self, prompt: str, result: str, **kwargs):
        key = self._key(prompt, **kwargs)
        # Evict oldest/least used if full (LRU strategy)
        if len(self._cache) >= self.max_size:
            # Remove least recently accessed item
            if self._access_order:
                oldest_key = self._access_order.pop(0)
                if oldest_key in self._cache:
                    del self._cache[oldest_key]
            else:
                # Fallback: remove by timestamp
                oldest_key = min(self._cache, key=lambda k: self._cache[k][1])
                del self._cache[oldest_key]
        
        self._cache[key] = (result, time.time(), 0)
        self._access_order.append(key)
    
    def clear(self):
        """Clear all cached items."""
        self._cache.clear()
        self._access_order.clear()
    
    def size(self) -> int:
        """Return current cache size."""
        return len(self._cache)


# ---------------------------------------------------------------------------
# Unified AI Core
# ---------------------------------------------------------------------------

class AICore:
    """
    Unified AI processing engine.

    Supports:
    - Local models via HuggingFace transformers (Qwen 2.5 Coder)
    - Cloud APIs (OpenAI-compatible, Qwen DashScope, Ollama)

    All CLI and Web calls go through this single class.
    """

    # Qwen 2.5 Coder default
    DEFAULT_LOCAL_MODEL = "Qwen/Qwen2.5-Coder-7B-Instruct"
    DEFAULT_CLOUD_MODEL = "qwen-plus"

    def __init__(self):
        self.config = get_config()
        self._local_model_loaded = False
        self._api_type: Optional[str] = None  # "qwen", "openai", "ollama"
        self._api_key: Optional[str] = None
        self._model_name: Optional[str] = None

        # Local model components
        self._tokenizer = None
        self._pipe = None

        # Caching and rate limiting
        self._cache = ResultCache(max_size=50, ttl_seconds=120)
        self._rate_limiter = RateLimiter(max_calls=30, window_seconds=60)

        # Detect available API keys
        self._init_api_keys()

    def _init_api_keys(self):
        """Load API keys from environment variables."""
        self._qwen_key = os.getenv("DASHSCOPE_API_KEY") or os.getenv("QWEN_API_KEY")
        self._openai_key = os.getenv("OPENAI_API_KEY")
        self._ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434")

    # ------------------------------------------------------------------
    # Model Loading
    # ------------------------------------------------------------------

    def load_local_model(self, model_name: Optional[str] = None, verbose: bool = True) -> bool:
        """Load a local HuggingFace model."""
        if not _ensure_torch():
            if verbose:
                logger.warning("PyTorch not installed. Cannot load local model.")
            return False

        import torch
        from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline

        model_name = model_name or self.config.get("model", self.DEFAULT_LOCAL_MODEL)
        device = self.config.get("device", "cpu")

        if verbose:
            logger.info(f"Loading local model: {model_name} on {device}")

        try:
            model_cache_dir = self.config.config_dir / "model_cache"
            model_cache_dir.mkdir(exist_ok=True)

            self._pipe = pipeline(
                "text-generation",
                model=model_name,
                device=0 if device == "cuda" else -1,
                model_kwargs={"cache_dir": str(model_cache_dir)},
                trust_remote_code=False,  # Security: disable remote code
                truncation=True,
            )

            self._tokenizer = self._pipe.tokenizer
            self._model_name = model_name
            self._local_model_loaded = True
            self._api_type = "local"

            if verbose:
                logger.info(f"Local model loaded: {model_name}")

            return True

        except Exception as e:
            logger.error(f"Failed to load local model: {e}")
            if verbose:
                print(f"Failed to load local model: {e}")
            return False

    def load_api_model(self, api_type: str = "qwen", model_name: Optional[str] = None,
                       api_key: Optional[str] = None) -> bool:
        """
        Load an API-based model.

        Args:
            api_type: "qwen", "openai", or "ollama"
            model_name: Model name (defaults to qwen-plus, gpt-4o, llama3)
            api_key: API key (not needed for Ollama)
        """
        api_type = api_type.lower()

        if api_type == "qwen":
            self._api_key = api_key or self._qwen_key
            self._model_name = model_name or self.DEFAULT_CLOUD_MODEL
            self._api_type = "qwen"
        elif api_type == "openai":
            self._api_key = api_key or self._openai_key
            self._model_name = model_name or "gpt-4o"
            self._api_type = "openai"
        elif api_type == "ollama":
            self._api_key = None
            self._model_name = model_name or "qwen2.5-coder:7b"
            self._api_type = "ollama"
        else:
            logger.error(f"Unsupported API type: {api_type}. Supported: qwen, openai, ollama")
            return False

        if api_type != "ollama" and not self._api_key:
            logger.error(f"No API key found for {api_type}")
            return False

        logger.info(f"API model configured: {api_type} - {self._model_name}")
        return True

    def unload(self):
        """Unload the local model."""
        self._pipe = None
        self._tokenizer = None
        self._local_model_loaded = False
        if _ensure_torch():
            import torch
            torch.cuda.empty_cache()

    # ------------------------------------------------------------------
    # Core Generation
    # ------------------------------------------------------------------

    def generate(self, prompt: str, max_tokens: int = 2048,
                 temperature: float = 0.7, use_reasoning: bool = True,
                 system_prompt: Optional[str] = None) -> str:
        """
        Generate text from a prompt.

        All AI generation goes through this single method.
        """
        # 1. Validate input
        is_valid, error = InputValidator.validate(prompt)
        if not is_valid:
            return f"Input validation error: {error}"

        prompt = InputValidator.sanitize(prompt)

        # 2. Check cache
        cache_key_params = {"max_tokens": max_tokens, "temperature": temperature}
        cached = self._cache.get(prompt, **cache_key_params)
        if cached:
            logger.debug("Cache hit for prompt")
            return cached

        # 3. Rate limit
        if not self._rate_limiter.is_allowed():
            wait = self._rate_limiter.wait_time()
            return f"Rate limited. Please wait {wait:.0f}s before retrying."

        # 4. Route to appropriate backend
        try:
            if self._api_type == "local":
                result = self._generate_local(prompt, max_tokens, temperature, use_reasoning, system_prompt)
            elif self._api_type == "qwen":
                result = self._generate_qwen_api(prompt, max_tokens, temperature, system_prompt)
            elif self._api_type == "openai":
                result = self._generate_openai_api(prompt, max_tokens, temperature, system_prompt)
            elif self._api_type == "ollama":
                result = self._generate_ollama_api(prompt, max_tokens, temperature, system_prompt)
            else:
                # No model loaded -- try local first
                if self._local_model_loaded or TORCH_AVAILABLE:
                    if not self._local_model_loaded:
                        self.load_local_model(verbose=False)
                    if self._local_model_loaded:
                        result = self._generate_local(prompt, max_tokens, temperature, use_reasoning, system_prompt)
                    else:
                        result = "No AI model loaded. Install torch/transformers or configure an API key."
                else:
                    result = "No AI model available. Install torch+transformers or set DASHSCOPE_API_KEY / OPENAI_API_KEY."

            # 5. Cache result
            if result and not result.startswith("Error") and not result.startswith("Failed"):
                self._cache.set(prompt, result, **cache_key_params)

            return result

        except Exception as e:
            logger.error(f"Generation error: {e}")
            return f"AI generation error: {e}"

    def _generate_local(self, prompt: str, max_tokens: int, temperature: float,
                        use_reasoning: bool, system_prompt: Optional[str]) -> str:
        """Generate using local HuggingFace model."""
        if self._pipe is None:
            return "Error: Local model not loaded"

        if use_reasoning:
            full_prompt = self._build_reasoning_prompt(prompt, system_prompt)
        else:
            full_prompt = prompt

        try:
            # Try chat template first
            try:
                messages = [
                    {"role": "system", "content": system_prompt or self._default_system_prompt()},
                    {"role": "user", "content": prompt}
                ]
                formatted = self._tokenizer.apply_chat_template(
                    messages, tokenize=False, add_generation_prompt=True
                )
            except Exception:
                formatted = full_prompt

            output = self._pipe(
                formatted,
                max_new_tokens=max_tokens,
                temperature=max(0.1, min(temperature, 0.9)),
                top_p=0.9,
                do_sample=True,
                return_full_text=False,
                pad_token_id=self._tokenizer.eos_token_id,
                repetition_penalty=1.1,
            )

            if output and len(output) > 0:
                text = output[0].get("generated_text", "").strip()
                return text if text else "[Empty response]"
            return "[Empty response]"

        except Exception as e:
            return f"Error: Local generation failed: {e}"

    def _generate_qwen_api(self, prompt: str, max_tokens: int, temperature: float,
                           system_prompt: Optional[str]) -> str:
        """Generate using Qwen DashScope API with enhanced error handling."""
        if not _ensure_requests():
            return "Error: requests library not installed. Run: pip install requests"

        # Try OpenAI-compatible endpoint first (DashScope supports it)
        base_url = os.getenv("QWEN_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1")
        
        logger.info(f"Qwen API request - Model: {self._model_name or self.DEFAULT_CLOUD_MODEL}, Base URL: {base_url}")

        try:
            if _ensure_openai():
                logger.debug("Using OpenAI client for Qwen API")
                from openai import OpenAI
                client = OpenAI(
                    api_key=self._api_key,
                    base_url=base_url
                )
                response = client.chat.completions.create(
                    model=self._model_name or self.DEFAULT_CLOUD_MODEL,
                    messages=[
                        {"role": "system", "content": system_prompt or self._default_system_prompt()},
                        {"role": "user", "content": prompt}
                    ],
                    max_tokens=max_tokens,
                    temperature=temperature,
                    timeout=120
                )
                if response.choices and len(response.choices) > 0:
                    content = response.choices[0].message.content
                    if content and content.strip():
                        logger.info(f"Qwen API success - Response length: {len(content)}")
                        return content.strip()
                logger.warning("Qwen API returned empty response")
                return "[Empty response from Qwen API]"
            else:
                logger.debug("OpenAI client not available, falling back to requests")
                return self._generate_qwen_api_requests(prompt, max_tokens, temperature, system_prompt, base_url)
        except Exception as e:
            logger.error(f"Qwen API generation failed: {e}")
            return f"Error: Qwen API failed - {str(e)}"

    def _generate_qwen_api_requests(self, prompt: str, max_tokens: int, temperature: float,
                                     system_prompt: Optional[str], base_url: str) -> str:
        """Fallback Qwen API call using requests with comprehensive error handling."""
        _ensure_requests()
        import requests
        
        url = f"{base_url}/chat/completions"
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json"
        }
        data = {
            "model": self._model_name or self.DEFAULT_CLOUD_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt or self._default_system_prompt()},
                {"role": "user", "content": prompt}
            ],
            "max_tokens": max_tokens,
            "temperature": temperature
        }

        logger.info(f"Qwen API request via requests - URL: {url}, Model: {data['model']}")

        try:
            response = requests.post(url, headers=headers, json=data, timeout=120)
            response.raise_for_status()
            result = response.json()
            
            # Parse response
            choices = result.get("choices")
            if choices and len(choices) > 0:
                content = choices[0].get("message", {}).get("content")
                if content and content.strip():
                    logger.info(f"Qwen API success via requests - Response length: {len(content)}")
                    return content.strip()
            
            logger.warning("Qwen API returned empty or malformed response")
            return "[Empty response from Qwen API]"
            
        except requests.exceptions.Timeout:
            logger.error("Qwen API request timed out")
            return "Error: Qwen API request timed out. Please try again."
        except requests.exceptions.HTTPError as e:
            logger.error(f"Qwen API HTTP error: {e}")
            status_code = e.response.status_code if hasattr(e, 'response') else 'unknown'
            if status_code == 401:
                return "Error: Invalid Qwen API key. Please check your DASHSCOPE_API_KEY."
            elif status_code == 429:
                return "Error: Qwen API rate limit exceeded. Please wait and try again."
            elif status_code == 500:
                return "Error: Qwen API server error. Please try again later."
            else:
                return f"Error: Qwen API HTTP error {status_code} - {str(e)}"
        except requests.exceptions.ConnectionError as e:
            logger.error(f"Qwen API connection error: {e}")
            return "Error: Cannot connect to Qwen API. Check your internet connection."
        except (ValueError, KeyError) as e:
            logger.error(f"Qwen API response parsing error: {e}")
            return f"Error: Qwen API response parsing error - {str(e)}"
        except Exception as e:
            logger.error(f"Qwen API unexpected error: {e}")
            return f"Error: Qwen API call failed - {str(e)}"

    def _generate_openai_api(self, prompt: str, max_tokens: int, temperature: float,
                             system_prompt: Optional[str]) -> str:
        """Generate using OpenAI API or OpenRouter (OpenAI-compatible)."""
        if not _ensure_requests() and not _ensure_openai():
            return "Error: No HTTP client available"

        # Detect if using OpenRouter
        is_openrouter = self._model_name and self._model_name.startswith("qwen/")
        base_url = getattr(self, '_api_base_url', None)

        try:
            if _ensure_openai():
                from openai import OpenAI
                client_kwargs = {"api_key": self._api_key}
                if base_url:
                    client_kwargs["base_url"] = base_url
                client = OpenAI(**client_kwargs)
                
                extra_headers = {}
                if is_openrouter:
                    extra_headers = {
                        "HTTP-Referer": "http://localhost:5173",
                        "X-Title": "LLM AI Coder"
                    }
                
                response = client.chat.completions.create(
                    model=self._model_name or "gpt-4o",
                    messages=[
                        {"role": "system", "content": system_prompt or self._default_system_prompt()},
                        {"role": "user", "content": prompt}
                    ],
                    max_tokens=max_tokens,
                    temperature=temperature,
                    extra_headers=extra_headers if is_openrouter else None
                )
                if response.choices and len(response.choices) > 0:
                    content = response.choices[0].message.content
                    return content if content else "[Empty response]"
                return "[Empty response]"
            else:
                return self._generate_openai_api_requests(prompt, max_tokens, temperature, system_prompt, base_url, is_openrouter)
        except Exception as e:
            logger.error(f"OpenAI/OpenRouter API failed: {e}")
            return f"Error: API failed - {str(e)}"

    def _generate_openai_api_requests(self, prompt: str, max_tokens: int, temperature: float,
                                       system_prompt: Optional[str], base_url: str = None, is_openrouter: bool = False) -> str:
        """Fallback OpenAI/OpenRouter API call using requests."""
        _ensure_requests()
        import requests
        
        if base_url:
            url = f"{base_url}/chat/completions"
        elif is_openrouter:
            url = "https://openrouter.ai/api/v1/chat/completions"
        else:
            url = "https://api.openai.com/v1/chat/completions"
            
        headers = {
            "Authorization": f"Bearer {self._api_key}",
            "Content-Type": "application/json"
        }
        
        if is_openrouter:
            headers["HTTP-Referer"] = "http://localhost:5173"
            headers["X-Title"] = "LLM AI Coder"
            
        data = {
            "model": self._model_name or "gpt-4o",
            "messages": [
                {"role": "system", "content": system_prompt or self._default_system_prompt()},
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
                return content if content else "[Empty response]"
            return "[Empty response]"
        except requests.exceptions.Timeout:
            return "Error: API request timed out"
        except Exception as e:
            return f"Error: API call failed - {str(e)}"

    def _generate_ollama_api(self, prompt: str, max_tokens: int, temperature: float,
                             system_prompt: Optional[str]) -> str:
        """Generate using Ollama local API."""
        if not _ensure_requests():
            return "Error: requests library not installed"

        url = f"{self._ollama_url}/api/generate"
        data = {
            "model": self._model_name or "qwen2.5-coder:7b",
            "prompt": prompt,
            "system": system_prompt or self._default_system_prompt(),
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
            return content if content else "[Empty response]"
        except requests.exceptions.ConnectionError:
            return "Error: Cannot connect to Ollama. Is it running?"
        except Exception as e:
            return f"Error: Ollama call failed: {e}"

    # ------------------------------------------------------------------
    # Analysis Pipeline (shared by CLI and Web)
    # ------------------------------------------------------------------

    def analyze(self, text: str) -> AnalysisResult:
        """
        Full analysis pipeline: Input -> Validation -> Processing -> AI -> Output -> Storage

        Returns structured result with:
        - Detected Distortion
        - Emotion Analysis
        - CBT Reframe
        - Clarity Score
        - Cognitive Data
        """
        # 1. Validate
        is_valid, error = InputValidator.validate(text)
        if not is_valid:
            return AnalysisResult(
                original_input=text,
                detected_distortion="Input Validation Error",
                emotion_analysis={"error": error},
                cbt_reframe="",
                clarity_score=0.0,
                cognitive_data={"error": error},
                ai_response=f"Cannot analyze: {error}"
            )

        text = InputValidator.sanitize(text)

        # 2. AI Analysis (single call with structured prompt)
        analysis_prompt = f"""Analyze the following input and respond with a JSON object containing these exact keys:

{{
  "detected_distortion": "Identify any cognitive distortions (e.g., catastrophizing, black-and-white thinking, overgeneralization). If none, say 'None detected'.",
  "emotion_analysis": {{"primary": "primary emotion", "secondary": "secondary emotion"}},
  "cbt_reframe": "Provide a cognitive behavioral therapy reframing of the input",
  "clarity_score": 0.0,  // Score from 0.0 to 1.0 indicating how clearly the input is expressed
  "cognitive_data": {{"word_count": 0, "sentence_count": 0, "complexity": "low/medium/high"}}
}}

Input to analyze:
{text}

Respond with ONLY the JSON object, no markdown or other formatting."""

        raw_response = self.generate(
            analysis_prompt,
            max_tokens=512,
            temperature=0.3,
            use_reasoning=False
        )

        # 3. Parse response
        try:
            # Strip markdown code blocks if present
            cleaned = raw_response.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.startswith("```"):
                cleaned = cleaned[3:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            cleaned = cleaned.strip()

            parsed = json.loads(cleaned)
        except (json.JSONDecodeError, ValueError):
            # Fallback: return raw response with minimal structure
            logger.warning(f"Failed to parse analysis JSON: {raw_response[:100]}")
            parsed = {
                "detected_distortion": "Unable to parse -- raw response: " + raw_response[:50],
                "emotion_analysis": {"primary": "unknown", "secondary": "unknown"},
                "cbt_reframe": raw_response[:200],
                "clarity_score": 0.5,
                "cognitive_data": {"word_count": len(text.split()), "sentence_count": text.count('.') + 1, "complexity": "medium"}
            }

        # 4. Build structured result
        result = AnalysisResult(
            original_input=text,
            detected_distortion=str(parsed.get("detected_distortion", "Unknown")),
            emotion_analysis=parsed.get("emotion_analysis", {"primary": "unknown", "secondary": "unknown"}),
            cbt_reframe=str(parsed.get("cbt_reframe", "")),
            clarity_score=float(parsed.get("clarity_score", 0.5)),
            cognitive_data=parsed.get("cognitive_data", {}),
            ai_response=raw_response
        )

        # 5. Store (log for audit)
        logger.info(f"Analysis complete: distortion={result.detected_distortion}, clarity={result.clarity_score}")

        return result

    # ------------------------------------------------------------------
    # Specialized Analysis Methods
    # ------------------------------------------------------------------

    def pattern_report(self, text: str) -> PatternReport:
        """Analyze patterns in text (cognitive patterns, language use)."""
        is_valid, error = InputValidator.validate(text)
        if not is_valid:
            return PatternReport(patterns=[], summary=f"Validation error: {error}", confidence=0.0)

        prompt = f"""Analyze the cognitive and linguistic patterns in this text. Return JSON:
{{
  "patterns": [{{"type": "pattern type", "description": "description", "confidence": 0.0}}],
  "summary": "Overall pattern summary",
  "confidence": 0.0
}}

Text: {text}"""

        raw = self.generate(prompt, max_tokens=512, temperature=0.3, use_reasoning=False)

        try:
            cleaned = self._extract_json(raw)
            parsed = json.loads(cleaned)
            return PatternReport(
                patterns=parsed.get("patterns", []),
                summary=parsed.get("summary", raw[:200]),
                confidence=float(parsed.get("confidence", 0.5))
            )
        except Exception:
            return PatternReport(
                patterns=[{"type": "analysis", "description": raw[:200], "confidence": 0.5}],
                summary="Pattern analysis completed (raw response)",
                confidence=0.5
            )

    def drift_analysis(self, baseline: str, current: str) -> DriftReport:
        """Compare baseline text to current text for drift."""
        is_valid_b, _ = InputValidator.validate(baseline)
        is_valid_c, error_c = InputValidator.validate(current)

        if not is_valid_b or not is_valid_c:
            return DriftReport(
                baseline=baseline[:100],
                current=current[:100],
                drift_detected=False,
                drift_score=0.0,
                details=f"Validation error: baseline valid={is_valid_b}, current valid={is_valid_c}: {error_c}"
            )

        prompt = f"""Compare these two texts for cognitive drift. Return JSON:
{{
  "drift_detected": true/false,
  "drift_score": 0.0,  // 0.0 = identical, 1.0 = completely different
  "details": "Description of what changed"
}}

Baseline: {baseline}

Current: {current}"""

        raw = self.generate(prompt, max_tokens=256, temperature=0.2, use_reasoning=False)

        try:
            cleaned = self._extract_json(raw)
            parsed = json.loads(cleaned)
            return DriftReport(
                baseline=baseline[:100],
                current=current[:100],
                drift_detected=bool(parsed.get("drift_detected", False)),
                drift_score=float(parsed.get("drift_score", 0.5)),
                details=parsed.get("details", raw[:200])
            )
        except Exception:
            # Simple lexical fallback
            b_words = set(baseline.lower().split())
            c_words = set(current.lower().split())
            overlap = len(b_words & c_words) / max(len(b_words | c_words), 1)
            return DriftReport(
                baseline=baseline[:100],
                current=current[:100],
                drift_detected=overlap < 0.5,
                drift_score=round(1.0 - overlap, 2),
                details=f"Lexical overlap: {overlap:.2f}. AI parse failed, using fallback."
            )

    def generate_fingerprint(self, text: str) -> CognitiveFingerprint:
        """Generate cognitive fingerprint of user input."""
        is_valid, error = InputValidator.validate(text)
        if not is_valid:
            return CognitiveFingerprint(
                thinking_style="unknown", complexity=0.0,
                emotional_tone="unknown", reasoning_depth=0.0, bias_indicators=[]
            )

        prompt = f"""Analyze the cognitive fingerprint of this text. Return JSON:
{{
  "thinking_style": "analytical/intuitive/emotional/structured/creative",
  "complexity": 0.0,  // 0.0-1.0
  "emotional_tone": "calm/anxious/optimistic/concerned/neutral",
  "reasoning_depth": 0.0,  // 0.0-1.0
  "bias_indicators": ["bias1", "bias2"]
}}

Text: {text}"""

        raw = self.generate(prompt, max_tokens=256, temperature=0.3, use_reasoning=False)

        try:
            cleaned = self._extract_json(raw)
            parsed = json.loads(cleaned)
            return CognitiveFingerprint(
                thinking_style=str(parsed.get("thinking_style", "unknown")),
                complexity=float(parsed.get("complexity", 0.5)),
                emotional_tone=str(parsed.get("emotional_tone", "neutral")),
                reasoning_depth=float(parsed.get("reasoning_depth", 0.5)),
                bias_indicators=parsed.get("bias_indicators", [])
            )
        except Exception:
            return CognitiveFingerprint(
                thinking_style="unknown", complexity=0.5,
                emotional_tone="neutral", reasoning_depth=0.5, bias_indicators=[]
            )

    # ------------------------------------------------------------------
    # Helpers
    # ------------------------------------------------------------------

    def _build_reasoning_prompt(self, prompt: str, system_prompt: Optional[str]) -> str:
        """Build a reasoning-enhanced prompt."""
        sp = system_prompt or self._default_system_prompt()
        return f"{sp}\n\nUser: {prompt}\n\nAssistant:"

    def _default_system_prompt(self) -> str:
        """Default system prompt for all AI calls."""
        return self.config.get(
            "system_prompt",
            "You are Qwen, an expert AI coding assistant. Provide clear, accurate, "
            "and production-ready solutions. Include error handling, type hints, "
            "and brief explanations. Always answer the exact question asked."
        )

    def _extract_json(self, text: str) -> str:
        """Extract JSON from a potentially markdown-wrapped response."""
        cleaned = text.strip()
        if cleaned.startswith("```json"):
            cleaned = cleaned[7:]
        elif cleaned.startswith("```"):
            cleaned = cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        return cleaned.strip()

    def is_loaded(self) -> bool:
        """Check if any AI model is loaded."""
        return self._local_model_loaded or self._api_type is not None

    def get_status(self) -> Dict[str, Any]:
        """Get current AI engine status."""
        return {
            "loaded": self.is_loaded(),
            "mode": self._api_type or "none",
            "model": self._model_name or "none",
            "cache_size": len(self._cache._cache),
            "rate_limit_remaining": self._rate_limiter.max_calls - len(self._rate_limiter._calls),
        }


# ---------------------------------------------------------------------------
# Global singleton
# ---------------------------------------------------------------------------

_ai_core: Optional[AICore] = None


def get_ai_core() -> AICore:
    """Get or create the global AI core instance."""
    global _ai_core
    if _ai_core is None:
        _ai_core = AICore()
    return _ai_core
