"""RAG package exports.

Keep package import side-effect free so the main API can boot even when
optional native RAG dependencies are unavailable.
"""

from importlib import import_module
from typing import Any

__all__ = ["RAGConfig", "DocumentProcessor", "QueryEngine"]

_EXPORT_MAP = {
    "RAGConfig": (".config", "RAGConfig"),
    "DocumentProcessor": (".document_processor", "DocumentProcessor"),
    "QueryEngine": (".query_engine", "QueryEngine"),
}


def __getattr__(name: str) -> Any:
    """Lazily resolve heavy RAG exports only when they are explicitly used."""
    if name not in _EXPORT_MAP:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")

    module_name, attr_name = _EXPORT_MAP[name]
    module = import_module(module_name, __name__)
    value = getattr(module, attr_name)
    globals()[name] = value
    return value
