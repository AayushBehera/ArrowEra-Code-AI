"""
Database Module - SQLite-based storage for all user inputs, outputs, and analysis results.

Provides persistent storage for:
- User inputs and AI responses
- Analysis results (distortion, emotion, CBT, clarity)
- Session history
- Feedback data
- Training dataset
"""

import sqlite3
import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Dict, Any
from contextlib import contextmanager

logger = logging.getLogger(__name__)


class Database:
    """SQLite database manager for AI analysis system."""

    def __init__(self, db_path: Optional[str] = None):
        """Initialize database connection."""
        if db_path is None:
            config_dir = Path.home() / ".llm_ai_coder"
            config_dir.mkdir(exist_ok=True)
            db_path = str(config_dir / "ai_analysis.db")

        self.db_path = db_path
        self._init_database()

    @contextmanager
    def get_connection(self):
        """Get database connection context manager."""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        except Exception as e:
            conn.rollback()
            logger.error(f"Database error: {e}")
            raise
        finally:
            conn.close()

    def _init_database(self):
        """Initialize database schema."""
        with self.get_connection() as conn:
            cursor = conn.cursor()

            # User inputs and AI responses
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS sessions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            # Chat messages
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
                    content TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)

            # Analysis results
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS analysis_results (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT,
                    input_text TEXT NOT NULL,
                    distortion TEXT,
                    emotion TEXT,
                    reframe TEXT,
                    clarity_score REAL,
                    cognitive_data TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (session_id) REFERENCES sessions(session_id)
                )
            """)

            # Batch analysis results
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS batch_analysis (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    batch_id TEXT NOT NULL,
                    input_text TEXT NOT NULL,
                    analysis_result TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            # Feedback data
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS feedback (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    analysis_id INTEGER,
                    feedback_type TEXT NOT NULL CHECK(feedback_type IN ('correct', 'incorrect', 'improve')),
                    feedback_text TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (analysis_id) REFERENCES analysis_results(id)
                )
            """)

            # Training dataset
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS training_data (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    input_text TEXT NOT NULL,
                    output_text TEXT,
                    quality_score REAL DEFAULT 0.5,
                    is_curated BOOLEAN DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            # System statistics
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS system_stats (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    stat_key TEXT UNIQUE NOT NULL,
                    stat_value REAL DEFAULT 0,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            # Create indexes
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_analysis_session ON analysis_results(session_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_batch_batch_id ON batch_analysis(batch_id)")

            logger.info(f"Database initialized at {self.db_path}")

    # ---- Session Management ----

    def create_session(self, session_id: str) -> int:
        """Create a new session."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT OR IGNORE INTO sessions (session_id) VALUES (?)",
                (session_id,)
            )
            return cursor.lastrowid

    def get_sessions(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Get recent sessions with optimized query using indexes."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                SELECT
                    s.session_id,
                    s.created_at,
                    s.updated_at,
                    (
                        SELECT m.content
                        FROM messages m
                        WHERE m.session_id = s.session_id AND m.role = 'user'
                        ORDER BY m.created_at ASC, m.id ASC
                        LIMIT 1
                    ) AS preview,
                    (
                        SELECT COUNT(*)
                        FROM messages m
                        WHERE m.session_id = s.session_id
                    ) AS message_count
                FROM sessions s
                ORDER BY s.updated_at DESC
                LIMIT ?
                """,
                (limit,)
            )
            return [dict(row) for row in cursor.fetchall()]

    # ---- Message Management ----

    def add_message(self, session_id: str, role: str, content: str) -> int:
        """Add a message to a session."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)",
                (session_id, role, content)
            )
            # Update session timestamp
            cursor.execute(
                "UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE session_id = ?",
                (session_id,)
            )
            return cursor.lastrowid

    def get_messages(self, session_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        """Get messages for a session."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC LIMIT ?",
                (session_id, limit)
            )
            return [dict(row) for row in cursor.fetchall()]

    # ---- Analysis Results ----

    def save_analysis(self, session_id: str, input_text: str, analysis: Dict[str, Any]) -> int:
        """Save analysis result."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO analysis_results 
                (session_id, input_text, distortion, emotion, reframe, clarity_score, cognitive_data)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (
                session_id,
                input_text,
                analysis.get('detected_distortion', ''),
                analysis.get('emotion_analysis', ''),
                analysis.get('cbt_reframe', ''),
                analysis.get('clarity_score', 0.0),
                json.dumps(analysis.get('cognitive_data', {}))
            ))
            return cursor.lastrowid

    def get_all_analyses(self, limit: int = 100) -> List[Dict[str, Any]]:
        """Get all analysis results."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT * FROM analysis_results ORDER BY created_at DESC LIMIT ?",
                (limit,)
            )
            results = []
            for row in cursor.fetchall():
                result = dict(row)
                if result.get('cognitive_data'):
                    result['cognitive_data'] = json.loads(result['cognitive_data'])
                results.append(result)
            return results

    def get_analysis_stats(self) -> Dict[str, Any]:
        """Get analysis statistics."""
        with self.get_connection() as conn:
            cursor = conn.cursor()

            # Total analyses
            cursor.execute("SELECT COUNT(*) as count FROM analysis_results")
            total = cursor.fetchone()['count']

            # Average clarity score
            cursor.execute("SELECT AVG(clarity_score) as avg_clarity FROM analysis_results WHERE clarity_score > 0")
            row = cursor.fetchone()
            avg_clarity = row['avg_clarity'] if row and row['avg_clarity'] else 0.0

            # Most common distortion
            cursor.execute("""
                SELECT distortion, COUNT(*) as count 
                FROM analysis_results 
                WHERE distortion != '' AND distortion IS NOT NULL
                GROUP BY distortion 
                ORDER BY count DESC 
                LIMIT 1
            """)
            distortion_row = cursor.fetchone()
            top_distortion = distortion_row['distortion'] if distortion_row else 'None'

            # Emotion distribution
            cursor.execute("""
                SELECT emotion, COUNT(*) as count 
                FROM analysis_results 
                WHERE emotion != '' AND emotion IS NOT NULL
                GROUP BY emotion
            """)
            emotions = {row['emotion']: row['count'] for row in cursor.fetchall()}

            return {
                'total_analyses': total,
                'average_clarity_score': round(avg_clarity, 2),
                'top_distortion': top_distortion,
                'emotion_distribution': emotions
            }

    # ---- Batch Analysis ----

    def save_batch_result(self, batch_id: str, input_text: str, result: Dict[str, Any]) -> int:
        """Save batch analysis result."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO batch_analysis (batch_id, input_text, analysis_result) VALUES (?, ?, ?)",
                (batch_id, input_text, json.dumps(result))
            )
            return cursor.lastrowid

    def get_batch_results(self, batch_id: str) -> List[Dict[str, Any]]:
        """Get all results for a batch."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT * FROM batch_analysis WHERE batch_id = ? ORDER BY created_at ASC",
                (batch_id,)
            )
            results = []
            for row in cursor.fetchall():
                result = dict(row)
                if result.get('analysis_result'):
                    result['analysis_result'] = json.loads(result['analysis_result'])
                results.append(result)
            return results

    # ---- Feedback ----

    def add_feedback(self, analysis_id: int, feedback_type: str, feedback_text: str = "") -> int:
        """Add feedback for an analysis."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO feedback (analysis_id, feedback_type, feedback_text) VALUES (?, ?, ?)",
                (analysis_id, feedback_type, feedback_text)
            )
            return cursor.lastrowid

    # ---- Training Data ----

    def add_training_data(self, input_text: str, output_text: str = "", quality_score: float = 0.5) -> int:
        """Add data to training dataset."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO training_data (input_text, output_text, quality_score) VALUES (?, ?, ?)",
                (input_text, output_text, quality_score)
            )
            return cursor.lastrowid

    def get_training_dataset(self, curated_only: bool = False, limit: int = 1000) -> List[Dict[str, Any]]:
        """Get training dataset."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            if curated_only:
                cursor.execute(
                    "SELECT * FROM training_data WHERE is_curated = 1 ORDER BY quality_score DESC LIMIT ?",
                    (limit,)
                )
            else:
                cursor.execute(
                    "SELECT * FROM training_data ORDER BY created_at DESC LIMIT ?",
                    (limit,)
                )
            return [dict(row) for row in cursor.fetchall()]

    def curate_dataset(self, min_quality: float = 0.7):
        """Mark high-quality data as curated."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE training_data SET is_curated = 1 WHERE quality_score >= ?",
                (min_quality,)
            )
            return cursor.rowcount

    # ---- System Stats ----

    def update_stat(self, key: str, value: float):
        """Update a system statistic."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO system_stats (stat_key, stat_value, updated_at)
                VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(stat_key) DO UPDATE SET
                    stat_value = excluded.stat_value,
                    updated_at = CURRENT_TIMESTAMP
            """, (key, value))

    def get_stat(self, key: str, default: float = 0.0) -> float:
        """Get a system statistic."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT stat_value FROM system_stats WHERE stat_key = ?", (key,))
            row = cursor.fetchone()
            return row['stat_value'] if row else default

    def get_system_status(self) -> Dict[str, Any]:
        """Get complete system status."""
        with self.get_connection() as conn:
            cursor = conn.cursor()

            # Total inputs processed
            cursor.execute("SELECT COUNT(*) as count FROM messages WHERE role = 'user'")
            total_inputs = cursor.fetchone()['count']

            # Total analyses
            cursor.execute("SELECT COUNT(*) as count FROM analysis_results")
            total_analyses = cursor.fetchone()['count']

            # Training data count
            cursor.execute("SELECT COUNT(*) as count FROM training_data")
            training_data_count = cursor.fetchone()['count']

            # Curated data count
            cursor.execute("SELECT COUNT(*) as count FROM training_data WHERE is_curated = 1")
            curated_count = cursor.fetchone()['count']

            # Average clarity
            cursor.execute("SELECT AVG(clarity_score) as avg FROM analysis_results WHERE clarity_score > 0")
            row = cursor.fetchone()
            avg_clarity = round(row['avg'], 2) if row and row['avg'] else 0.0

            # Feedback stats
            cursor.execute("SELECT feedback_type, COUNT(*) as count FROM feedback GROUP BY feedback_type")
            feedback_stats = {row['feedback_type']: row['count'] for row in cursor.fetchall()}

            return {
                'total_inputs_processed': total_inputs,
                'total_analyses': total_analyses,
                'training_data_count': training_data_count,
                'curated_data_count': curated_count,
                'average_clarity_score': avg_clarity,
                'feedback_stats': feedback_stats
            }


# Global database instance
_db: Optional[Database] = None


def get_database() -> Database:
    """Get or create global database instance."""
    global _db
    if _db is None:
        _db = Database()
    return _db
