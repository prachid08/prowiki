"""
orjson compatibility shim.

Tries to import the native orjson package.  When the compiled extension is
unavailable (e.g. Python 3.14 with no wheel yet), it falls back to stdlib
json with an API-compatible wrapper so the rest of the codebase keeps working.
"""

try:
    import orjson  # noqa: F401 – re-exported
except ImportError:
    import json
    import logging
    from datetime import datetime, date

    logging.getLogger(__name__).warning(
        "orjson native extension unavailable – falling back to stdlib json"
    )

    # ── option-flag stubs (int flags ORed together by callers) ──
    OPT_INDENT_2 = 1
    OPT_NON_STR_KEYS = 2
    OPT_SERIALIZE_NUMPY = 4
    OPT_NAIVE_UTC = 8
    OPT_SORT_KEYS = 16
    OPT_APPEND_NEWLINE = 32

    class _FallbackEncoder(json.JSONEncoder):
        """Handle types that orjson serialises natively."""

        def default(self, o):
            if isinstance(o, (datetime, date)):
                return o.isoformat()
            try:
                import numpy as np
                if isinstance(o, np.integer):
                    return int(o)
                if isinstance(o, np.floating):
                    return float(o)
                if isinstance(o, np.ndarray):
                    return o.tolist()
            except ImportError:
                pass
            return super().default(o)

    def dumps(obj, /, default=None, option=None) -> bytes:  # noqa: ARG001
        """Return JSON as bytes (matches orjson signature)."""
        indent = 2 if (option and option & OPT_INDENT_2) else None
        sort_keys = bool(option and option & OPT_SORT_KEYS)
        raw = json.dumps(
            obj, cls=_FallbackEncoder, default=default,
            indent=indent, sort_keys=sort_keys, ensure_ascii=False,
        )
        result = raw.encode("utf-8")
        if option and option & OPT_APPEND_NEWLINE:
            result += b"\n"
        return result

    def loads(data):
        """Accept both str and bytes (matches orjson signature)."""
        if isinstance(data, (bytes, bytearray, memoryview)):
            data = bytes(data).decode("utf-8")
        return json.loads(data)

    # Package the fallback into a module-like namespace so that
    # `from rag.orjson_compat import orjson; orjson.dumps(...)` works.
    import types as _types
    orjson = _types.ModuleType("orjson")
    orjson.dumps = dumps
    orjson.loads = loads
    orjson.OPT_INDENT_2 = OPT_INDENT_2
    orjson.OPT_NON_STR_KEYS = OPT_NON_STR_KEYS
    orjson.OPT_SERIALIZE_NUMPY = OPT_SERIALIZE_NUMPY
    orjson.OPT_NAIVE_UTC = OPT_NAIVE_UTC
    orjson.OPT_SORT_KEYS = OPT_SORT_KEYS
    orjson.OPT_APPEND_NEWLINE = OPT_APPEND_NEWLINE
