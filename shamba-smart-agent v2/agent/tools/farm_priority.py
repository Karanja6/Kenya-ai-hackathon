"""
Farm Priority

Calculates a weighted priority score for a farm
based on all its crop analyses.
"""

from __future__ import annotations


_PRIORITY_WEIGHT = {"HIGH": 3, "MEDIUM": 2, "LOW": 1}


def calculate_farm_priority(crop_analyses: list[dict]) -> float:
    """
    Return a weighted priority score.

    Each crop contributes:  weight × acreage (defaults to 1 if unknown).
    """
    score = 0.0
    for analysis in crop_analyses:
        acreage = float(analysis.get("acreage") or 1)
        priority = str(analysis.get("priority", "LOW")).upper()
        weight = _PRIORITY_WEIGHT.get(priority, 1)
        score += weight * acreage
    return round(score, 2)


def label_farm_priority(score: float) -> str:
    """Convert numeric score to a human label."""
    if score >= 6:
        return "HIGH"
    if score >= 3:
        return "MEDIUM"
    return "LOW"
