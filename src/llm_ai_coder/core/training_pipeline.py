"""
Training Pipeline - Dataset Builder and Trainer modules.

Provides:
- Dataset builder from user interactions
- Data filtering and curation
- Training dataset generation
- Export capabilities
"""

import logging
import json
import uuid
from typing import List, Dict, Any, Optional
from datetime import datetime
from pathlib import Path

from ..core.database import get_database

logger = logging.getLogger(__name__)


class DatasetBuilder:
    """Builds and manages training datasets from user interactions."""

    def __init__(self):
        self.db = get_database()

    def build_dataset_from_analyses(self, limit: int = 1000, min_quality: float = 0.5) -> List[Dict[str, Any]]:
        """Build dataset from stored analysis results."""
        logger.info(f"Building dataset from analyses (limit={limit}, min_quality={min_quality})")

        analyses = self.db.get_all_analyses(limit=limit)
        dataset = []

        for analysis in analyses:
            clarity = analysis.get('clarity_score', 0.5)
            if clarity >= min_quality:
                dataset.append({
                    'input': analysis.get('input_text', ''),
                    'output': {
                        'distortion': analysis.get('detected_distortion', ''),
                        'emotion': analysis.get('emotion_analysis', ''),
                        'reframe': analysis.get('cbt_reframe', ''),
                        'clarity_score': clarity,
                        'cognitive_data': analysis.get('cognitive_data', {})
                    },
                    'quality_score': clarity,
                    'source': 'analysis'
                })

        logger.info(f"Built dataset with {len(dataset)} samples from {len(analyses)} analyses")
        return dataset

    def build_dataset_from_messages(self, limit: int = 1000) -> List[Dict[str, Any]]:
        """Build dataset from chat messages."""
        logger.info(f"Building dataset from messages (limit={limit})")

        sessions = self.db.get_sessions(limit=100)
        dataset = []

        for session in sessions:
            messages = self.db.get_messages(session['session_id'], limit=50)

            # Create input-output pairs
            for i in range(0, len(messages) - 1, 2):
                if messages[i]['role'] == 'user' and messages[i+1]['role'] == 'assistant':
                    dataset.append({
                        'input': messages[i]['content'],
                        'output': messages[i+1]['content'],
                        'quality_score': 0.7,  # Default quality
                        'source': 'chat'
                    })

        logger.info(f"Built dataset with {len(dataset)} samples from messages")
        return dataset

    def filter_dataset(self, dataset: List[Dict[str, Any]], min_quality: float = 0.7) -> List[Dict[str, Any]]:
        """Filter dataset by quality score."""
        filtered = [item for item in dataset if item.get('quality_score', 0) >= min_quality]
        logger.info(f"Filtered dataset: {len(dataset)} -> {len(filtered)} samples (min_quality={min_quality})")
        return filtered

    def export_dataset(self, dataset: List[Dict[str, Any]], output_path: str = None) -> str:
        """Export dataset to JSON file."""
        if output_path is None:
            output_path = str(Path.home() / ".llm_ai_coder" / f"dataset_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json")

        Path(output_path).parent.mkdir(parents=True, exist_ok=True)

        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump({
                'metadata': {
                    'created_at': datetime.now().isoformat(),
                    'total_samples': len(dataset),
                    'average_quality': sum(item.get('quality_score', 0) for item in dataset) / len(dataset) if dataset else 0
                },
                'data': dataset
            }, f, indent=2, ensure_ascii=False)

        logger.info(f"Exported dataset to {output_path} ({len(dataset)} samples)")
        return output_path

    def get_dataset_stats(self) -> Dict[str, Any]:
        """Get dataset statistics."""
        system_status = self.db.get_system_status()

        return {
            'total_training_samples': system_status['training_data_count'],
            'curated_samples': system_status['curated_data_count'],
            'total_analyses': system_status['total_analyses'],
            'total_inputs': system_status['total_inputs_processed'],
            'average_clarity_score': system_status['average_clarity_score'],
            'feedback_stats': system_status['feedback_stats']
        }


class Trainer:
    """Training module for fine-tuning and model improvement."""

    def __init__(self):
        self.db = get_database()
        self.dataset_builder = DatasetBuilder()

    def prepare_training_data(self, min_quality: float = 0.7, curated_only: bool = True) -> Dict[str, Any]:
        """Prepare training data from database."""
        logger.info(f"Preparing training data (min_quality={min_quality}, curated_only={curated_only})")

        # Get curated dataset
        training_data = self.db.get_training_dataset(curated_only=curated_only, limit=1000)

        # Filter by quality
        high_quality = [item for item in training_data if item.get('quality_score', 0) >= min_quality]

        # Build structured dataset
        structured_data = []
        for item in high_quality:
            try:
                output_data = json.loads(item.get('output_text', '{}')) if item.get('output_text') else {}
                structured_data.append({
                    'input': item.get('input_text', ''),
                    'output': output_data,
                    'quality': item.get('quality_score', 0.5)
                })
            except Exception as e:
                logger.warning(f"Failed to parse training data item: {e}")

        stats = {
            'total_samples': len(training_data),
            'high_quality_samples': len(high_quality),
            'structured_samples': len(structured_data),
            'average_quality': sum(item.get('quality_score', 0) for item in training_data) / len(training_data) if training_data else 0
        }

        logger.info(f"Training data prepared: {stats}")
        return {
            'data': structured_data,
            'stats': stats
        }

    def simulate_training_pipeline(self, min_quality: float = 0.7, curated_only: bool = True) -> Dict[str, Any]:
        """Simulate the training pipeline using current dataset state."""
        training_prep = self.prepare_training_data(min_quality=min_quality, curated_only=curated_only)
        structured_samples = training_prep['data']
        stats = training_prep['stats']

        steps = [
            {
                'name': 'Collect dataset',
                'status': 'completed',
                'detail': f"Loaded {stats['total_samples']} stored samples from the training dataset."
            },
            {
                'name': 'Quality filter',
                'status': 'completed',
                'detail': f"Retained {stats['high_quality_samples']} samples with quality >= {min_quality:.1f}."
            },
            {
                'name': 'Structure examples',
                'status': 'completed',
                'detail': f"Built {stats['structured_samples']} training-ready records for downstream fine-tuning."
            },
            {
                'name': 'Validation check',
                'status': 'completed' if structured_samples else 'warning',
                'detail': 'Examples contain paired input/output records.' if structured_samples else 'No structured records available yet.'
            },
            {
                'name': 'Training handoff',
                'status': 'ready' if structured_samples else 'blocked',
                'detail': 'Dataset is ready to export or pass to a training job.' if structured_samples else 'Add or curate more samples before training.'
            },
        ]

        preview = structured_samples[:5]
        return {
            'stats': stats,
            'steps': steps,
            'preview': preview,
            'ready_for_training': bool(structured_samples),
        }

    def export_training_data(
        self,
        output_format: str = 'json',
        output_path: str = None,
        min_quality: float = 0.7,
        curated_only: bool = True
    ) -> str:
        """Export training data in various formats."""
        training_prep = self.prepare_training_data(
            min_quality=min_quality,
            curated_only=curated_only
        )

        if output_path is None:
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            output_path = str(Path.home() / ".llm_ai_coder" / f"training_data_{timestamp}.{output_format}")

        Path(output_path).parent.mkdir(parents=True, exist_ok=True)

        if output_format == 'json':
            with open(output_path, 'w', encoding='utf-8') as f:
                json.dump({
                    'metadata': {
                        'exported_at': datetime.now().isoformat(),
                        'stats': training_prep['stats']
                    },
                    'data': training_prep['data']
                }, f, indent=2, ensure_ascii=False)
        elif output_format == 'jsonl':
            with open(output_path, 'w', encoding='utf-8') as f:
                for item in training_prep['data']:
                    f.write(json.dumps(item, ensure_ascii=False) + '\n')
        else:
            raise ValueError(f"Unsupported format: {output_format}")

        logger.info(f"Exported training data to {output_path}")
        return output_path

    def add_feedback(self, analysis_id: int, feedback_type: str, feedback_text: str = "") -> int:
        """Add feedback for training improvement."""
        return self.db.add_feedback(analysis_id, feedback_type, feedback_text)

    def curate_dataset(self, min_quality: float = 0.7) -> int:
        """Mark high-quality data as curated."""
        count = self.db.curate_dataset(min_quality)
        logger.info(f"Curated {count} samples with quality >= {min_quality}")
        return count


# Global instances
_dataset_builder: Optional[DatasetBuilder] = None
_trainer: Optional[Trainer] = None


def get_dataset_builder() -> DatasetBuilder:
    """Get or create global dataset builder."""
    global _dataset_builder
    if _dataset_builder is None:
        _dataset_builder = DatasetBuilder()
    return _dataset_builder


def get_trainer() -> Trainer:
    """Get or create global trainer."""
    global _trainer
    if _trainer is None:
        _trainer = Trainer()
    return _trainer
