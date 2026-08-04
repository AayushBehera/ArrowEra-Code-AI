"""
ArrowEra Code AI - API Module

REST API endpoints for the platform.
"""

from .server import create_app, app

__all__ = [
    "create_app",
    "app",
]
