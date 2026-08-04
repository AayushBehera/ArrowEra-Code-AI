"""
Analysis Engine - Core AI analysis capabilities.

Provides:
- Distortion Detection (cognitive biases)
- Emotion Analysis
- CBT Reframing
- Clarity Scoring
- Pattern Analysis
- Drift Detection
- Cognitive Fingerprinting

All analysis goes through Qwen AI with structured prompts.
"""

import logging
import json
import re
from typing import Dict, Any, List, Optional
from datetime import datetime

from ..core.ai_core import get_ai_core
from ..core.database import get_database

logger = logging.getLogger(__name__)


class AnalysisEngine:
    """AI-powered cognitive analysis engine."""

    def __init__(self):
        self.ai = get_ai_core()
        self.db = get_database()

    # ---- Core Analysis Pipeline ----

    def analyze(self, text: str, session_id: str = "default") -> Dict[str, Any]:
        """
        Full cognitive analysis pipeline.
        
        Returns structured output:
        {
            original_input: str,
            detected_distortion: str,
            emotion_analysis: str,
            cbt_reframe: str,
            clarity_score: float,
            cognitive_data: dict,
            ai_response: str
        }
        """
        logger.info(f"Analyzing text: {text[:100]}...")

        # Build analysis prompt
        analysis_prompt = f"""You are an expert cognitive psychologist and AI analyst. Analyze the following text comprehensively.

TEXT TO ANALYZE:
"{text}"

Provide your analysis in this EXACT JSON format:
{{
    "detected_distortion": "Identify the primary cognitive distortion (e.g., all-or-nothing thinking, catastrophizing, emotional reasoning, mind reading, overgeneralization, personalization, should statements, labeling, disqualifying positives, magnification/minimization). If none, say 'None detected'.",
    "emotion_analysis": "Identify the dominant emotions present (e.g., anxiety, sadness, anger, fear, joy, frustration, hope, confusion). List top 2-3 emotions with brief explanation.",
    "cbt_reframe": "Provide a cognitive behavioral therapy reframing of the thought. Offer a more balanced, realistic perspective.",
    "clarity_score": 0.0 to 1.0 (how clear and specific the thinking is. 1.0 = very clear, 0.0 = very confused/vague),
    "cognitive_data": {{
        "thinking_patterns": ["list", "of", "patterns"],
        "severity": "low/medium/high",
        "recommendations": ["brief", "actionable", "tips"]
    }}
}}

Return ONLY the JSON, no other text."""

        # Call AI
        response = self.ai.generate(
            prompt=analysis_prompt,
            max_tokens=1024,
            temperature=0.3,
            use_reasoning=False
        )

        # Parse response
        result = self._parse_analysis_response(response, text)

        # Save to database
        try:
            self.db.save_analysis(session_id, text, result)
            self.db.add_message(session_id, "user", text)
            self.db.add_message(session_id, "assistant", json.dumps(result))
        except Exception as e:
            logger.warning(f"Failed to save analysis: {e}")

        # Add to training data
        try:
            quality = result.get('clarity_score', 0.5)
            self.db.add_training_data(text, json.dumps(result), quality)
        except Exception as e:
            logger.warning(f"Failed to save training data: {e}")

        logger.info(f"Analysis complete - Distortion: {result.get('detected_distortion', 'N/A')}, Clarity: {result.get('clarity_score', 0)}")
        return result

    def _parse_analysis_response(self, response: str, original_text: str) -> Dict[str, Any]:
        """Parse AI response into structured format."""
        try:
            # Clean and extract JSON from response
            # Find JSON block
            json_match = re.search(r'```(?:json)?\s*(\{.*?\})\s*```', response, re.DOTALL)
            if not json_match:
                json_match = re.search(r'(\{.*\})', response, re.DOTALL)
            
            if json_match:
                json_str = json_match.group(1) if json_match.group(1) else json_match.group(0)
                result = json.loads(json_str)
                
                # Ensure all required fields exist
                result.setdefault('detected_distortion', 'None detected')
                result.setdefault('emotion_analysis', 'Analysis pending')
                result.setdefault('cbt_reframe', 'Reframing pending')
                result.setdefault('clarity_score', 0.5)
                result.setdefault('cognitive_data', {
                    'thinking_patterns': [],
                    'severity': 'medium',
                    'recommendations': []
                })
                
                result['original_input'] = original_text
                result['ai_response'] = response
                result['timestamp'] = datetime.now().isoformat()
                return result

            # Fallback: construct from text
            return {
                'original_input': original_text,
                'detected_distortion': self._extract_field(response, 'distortion'),
                'emotion_analysis': self._extract_field(response, 'emotion'),
                'cbt_reframe': self._extract_field(response, 'reframe'),
                'clarity_score': self._extract_clarity_score(response),
                'cognitive_data': {
                    'thinking_patterns': [],
                    'severity': 'medium',
                    'recommendations': []
                },
                'ai_response': response,
                'timestamp': datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Failed to parse analysis response: {e}")
            return {
                'original_input': original_text,
                'detected_distortion': 'Parsing error',
                'emotion_analysis': 'Parsing error',
                'cbt_reframe': 'Parsing error',
                'clarity_score': 0.5,
                'cognitive_data': {},
                'ai_response': response,
                'timestamp': datetime.now().isoformat(),
                'error': str(e)
            }

    def _extract_field(self, text: str, field_name: str) -> str:
        """Extract a field value from text response."""
        patterns = [
            rf'{field_name}[:\s]+([^\n]+)',
            rf'{field_name}\s*[-:]\s*([^\n]+)',
        ]
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(1).strip()
        return f'{field_name.title()} analysis pending'

    def _extract_clarity_score(self, text: str) -> float:
        """Extract clarity score from text."""
        match = re.search(r'clarity[_\s]?score[:\s]+([0-9.]+)', text, re.IGNORECASE)
        if match:
            try:
                return float(match.group(1))
            except:
                pass
        return 0.5

    # ---- Batch Analysis ----

    def analyze_batch(self, texts: List[str], batch_id: str = None) -> Dict[str, Any]:
        """Analyze multiple texts in batch."""
        import uuid
        batch_id = batch_id or str(uuid.uuid4())
        
        results = []
        for i, text in enumerate(texts):
            logger.info(f"Batch analysis {i+1}/{len(texts)}")
            try:
                result = self.analyze(text, session_id=f"batch_{batch_id}")
                self.db.save_batch_result(batch_id, text, result)
                results.append(result)
            except Exception as e:
                logger.error(f"Batch analysis failed for item {i}: {e}")
                results.append({'error': str(e), 'input': text})

        # Aggregate results
        return self._aggregate_batch_results(results, batch_id)

    def _aggregate_batch_results(self, results: List[Dict], batch_id: str) -> Dict[str, Any]:
        """Aggregate batch analysis results."""
        distortions = {}
        emotions = {}
        clarity_scores = []

        for result in results:
            if 'error' in result:
                continue

            distortion = result.get('detected_distortion', 'Unknown')
            distortions[distortion] = distortions.get(distortion, 0) + 1

            emotion = result.get('emotion_analysis', 'Unknown')
            emotions[emotion] = emotions.get(emotion, 0) + 1

            clarity = result.get('clarity_score', 0.5)
            clarity_scores.append(clarity)

        return {
            'batch_id': batch_id,
            'total_analyzed': len(results),
            'average_clarity_score': round(sum(clarity_scores) / len(clarity_scores), 2) if clarity_scores else 0,
            'distortion_distribution': distortions,
            'emotion_distribution': emotions,
            'results': results
        }

    # ---- Pattern Report ----

    def generate_pattern_report(self, session_id: str = None, limit: int = 100) -> Dict[str, Any]:
        """Generate comprehensive pattern report from all stored analyses."""
        analyses = self.db.get_all_analyses(limit=limit)

        if not analyses:
            return {
                'patterns': [],
                'summary': 'No analysis data available yet. Start analyzing texts to build patterns.',
                'confidence': 0.0,
                'total_analyses': 0
            }

        # Extract patterns
        distortions = {}
        emotions = {}
        clarity_scores = []
        thinking_patterns = []

        for analysis in analyses:
            distortion = analysis.get('detected_distortion', '')
            if distortion and distortion != 'None detected':
                distortions[distortion] = distortions.get(distortion, 0) + 1

            emotion = analysis.get('emotion_analysis', '')
            if emotion:
                # Extract main emotion
                main_emotion = emotion.split(',')[0].strip()
                emotions[main_emotion] = emotions.get(main_emotion, 0) + 1

            clarity = analysis.get('clarity_score', 0.5)
            clarity_scores.append(clarity)

            cog_data = analysis.get('cognitive_data', {})
            if isinstance(cog_data, dict):
                patterns = cog_data.get('thinking_patterns', [])
                thinking_patterns.extend(patterns)

        # Build report
        dominant_distortion = max(distortions.items(), key=lambda x: x[1])[0] if distortions else 'None'
        dominant_emotion = max(emotions.items(), key=lambda x: x[1])[0] if emotions else 'None'
        avg_clarity = round(sum(clarity_scores) / len(clarity_scores), 2) if clarity_scores else 0.5

        # Use AI to generate insights
        pattern_text = f"""
Based on {len(analyses)} analyses:
- Dominant distortion: {dominant_distortion} (appeared {distortions.get(dominant_distortion, 0)} times)
- Dominant emotion: {dominant_emotion} (appeared {emotions.get(dominant_emotion, 0)} times)
- Average clarity score: {avg_clarity}
- Common thinking patterns: {', '.join(set(thinking_patterns[:10])) if thinking_patterns else 'None identified'}

Provide a concise summary of the cognitive patterns observed, trends, and recommendations.
"""

        insights = self.ai.generate(
            prompt=pattern_text,
            max_tokens=512,
            temperature=0.3,
            use_reasoning=False
        )

        return {
            'patterns': {
                'distortions': distortions,
                'emotions': emotions,
                'thinking_patterns': list(set(thinking_patterns))
            },
            'summary': insights,
            'confidence': min(1.0, len(analyses) / 10.0),  # Confidence increases with data
            'total_analyses': len(analyses),
            'statistics': {
                'dominant_distortion': dominant_distortion,
                'dominant_emotion': dominant_emotion,
                'average_clarity_score': avg_clarity
            }
        }

    # ---- Drift Analysis ----

    def analyze_drift(self, baseline_text: str, current_text: str) -> Dict[str, Any]:
        """Analyze cognitive drift between baseline and current state."""
        drift_prompt = f"""You are an expert cognitive psychologist. Compare these two texts and analyze cognitive drift.

BASELINE (earlier state):
"{baseline_text}"

CURRENT (current state):
"{current_text}"

Analyze the cognitive drift and provide output in this EXACT JSON format:
{{
    "drift_detected": true/false,
    "drift_score": 0.0 to 1.0 (0 = no change, 1 = major change),
    "drift_direction": "positive/negative/stable",
    "changes": {{
        "emotional_shift": "describe emotional changes",
        "clarity_change": "describe clarity changes",
        "distortion_changes": "describe distortion changes"
    }},
    "summary": "Overall assessment of cognitive drift",
    "recommendations": ["actionable", "recommendations"]
}}

Return ONLY the JSON."""

        response = self.ai.generate(
            prompt=drift_prompt,
            max_tokens=1024,
            temperature=0.3,
            use_reasoning=False
        )

        try:
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
                result['baseline'] = baseline_text
                result['current'] = current_text
                result['timestamp'] = datetime.now().isoformat()
                return result
        except Exception as e:
            logger.error(f"Failed to parse drift analysis: {e}")

        return {
            'drift_detected': False,
            'drift_score': 0.0,
            'drift_direction': 'stable',
            'changes': {},
            'summary': response,
            'baseline': baseline_text,
            'current': current_text,
            'timestamp': datetime.now().isoformat()
        }

    # ---- Cognitive Fingerprint ----

    def generate_fingerprint(self, text: str) -> Dict[str, Any]:
        """Generate cognitive fingerprint profile."""
        fingerprint_prompt = f"""You are an expert cognitive profiler. Analyze this text and create a cognitive fingerprint.

TEXT:
"{text}"

Provide output in this EXACT JSON format:
{{
    "thinking_style": "analytical/intuitive/creative/practical/emotional/mixed",
    "complexity": 0.0 to 1.0,
    "emotional_tone": "positive/negative/neutral/mixed",
    "reasoning_depth": 0.0 to 1.0,
    "communication_style": "direct/indirect/formal/casual/technical",
    "cognitive_strengths": ["list", "of", "strengths"],
    "cognitive_biases": ["list", "of", "potential", "biases"],
    "summary": "Brief cognitive profile summary"
}}

Return ONLY the JSON."""

        response = self.ai.generate(
            prompt=fingerprint_prompt,
            max_tokens=1024,
            temperature=0.3,
            use_reasoning=False
        )

        try:
            json_match = re.search(r'\{.*\}', response, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
                result['original_text'] = text
                result['timestamp'] = datetime.now().isoformat()
                return result
        except Exception as e:
            logger.error(f"Failed to parse fingerprint: {e}")

        return {
            'thinking_style': 'unknown',
            'complexity': 0.5,
            'emotional_tone': 'unknown',
            'reasoning_depth': 0.5,
            'communication_style': 'unknown',
            'summary': response,
            'original_text': text,
            'timestamp': datetime.now().isoformat()
        }


# Global analysis engine instance
_analysis_engine: Optional[AnalysisEngine] = None


def get_analysis_engine() -> AnalysisEngine:
    """Get or create global analysis engine."""
    global _analysis_engine
    if _analysis_engine is None:
        _analysis_engine = AnalysisEngine()
    return _analysis_engine
