import math
from typing import Any

import numpy as np

from app.core.config import settings
from app.core.exceptions import CurveDomainError


def sanitize_float(value: Any) -> float | None:
    """Convert any scalar numeric value to finite Python float, or None for NaN/Inf."""
    if value is None:
        return None
    try:
        f = float(value)
    except (TypeError, ValueError):
        return None
    return f if math.isfinite(f) else None


def sanitize_array(values: Any) -> list[float | None]:
    """Convert an array-like sequence to a JSON-safe list where NaN/Inf become None."""
    arr = np.asarray(values, dtype=float)
    out: list[float | None] = []
    for item in arr.tolist():
        if isinstance(item, (int, float)) and math.isfinite(item):
            out.append(float(item))
        else:
            out.append(None)
    return out


def sanitize_nested(obj: Any) -> Any:
    """Recursively sanitize floats in dicts/lists/tuples so JSON never contains NaN/Infinity."""
    if obj is None or isinstance(obj, (bool, str)):
        return obj
    if isinstance(obj, (int, np.integer)):
        return int(obj)
    if isinstance(obj, (float, np.floating)):
        f = float(obj)
        return f if math.isfinite(f) else None
    if isinstance(obj, np.ndarray):
        return sanitize_nested(obj.tolist())
    if isinstance(obj, list):
        return [sanitize_nested(v) for v in obj]
    if isinstance(obj, tuple):
        return [sanitize_nested(v) for v in obj]
    if isinstance(obj, dict):
        return {str(k): sanitize_nested(v) for k, v in obj.items()}
    return obj


def validate_domain_bounds(xmin: float, xmax: float, points: int) -> None:
    """Validate strictly ordered finite bounds and bounded sample point counts."""
    if not (math.isfinite(xmin) and math.isfinite(xmax)):
        raise CurveDomainError("Les bornes xmin et xmax doivent être des nombres finis.")
    if xmin >= xmax:
        raise CurveDomainError("La borne xmin doit être strictement inférieure à xmax.")
    if points < 2 or points > settings.max_curve_points:
        raise CurveDomainError(
            f"Le nombre de points doit être compris entre 2 et {settings.max_curve_points}."
        )
