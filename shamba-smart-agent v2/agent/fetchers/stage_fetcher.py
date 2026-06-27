"""
Crop Stage Fetcher

Loads crop growth stage data from a CSV file
and returns stage-specific guidance.
"""

from __future__ import annotations

from pathlib import Path
import pandas as pd

DATA_FILE = Path(__file__).parent.parent.parent / "knowledge" / "crop_growth_stages.csv"

_cache: pd.DataFrame | None = None


def _load() -> pd.DataFrame:
    global _cache
    if _cache is None:
        if DATA_FILE.exists():
            df = pd.read_csv(DATA_FILE)
            df.columns = df.columns.str.strip().str.lower()
            _cache = df
        else:
            print(f"[stage_fetcher] CSV not found: {DATA_FILE}")
            _cache = pd.DataFrame()
    return _cache


def fetch_stage_guidance(crop: str, stage: str | None) -> dict | None:
    """
    Return guidance dict for *crop* at *stage*, or None if not found.
    """
    if not stage:
        return None

    df = _load()
    if df.empty:
        return None

    crop_col = "crop_name" if "crop_name" in df.columns else "crop"
    stage_col = "stage"

    if crop_col not in df.columns or stage_col not in df.columns:
        return None

    mask = (
        df[crop_col].astype(str).str.lower().str.strip() == crop.lower().strip()
    ) & (
        df[stage_col].astype(str).str.lower().str.strip() == stage.lower().strip()
    )

    matches = df[mask]
    if matches.empty:
        return None

    row = matches.iloc[0].to_dict()

    def _get(*keys: str, default=None):
        for k in keys:
            if k in row and pd.notna(row[k]):
                return row[k]
        return default

    return {
        "crop": crop,
        "stage": stage,
        "duration_days": _get("expected_days", "duration_days"),
        "description": _get("description", "notes"),
        "recommended_activities": _get("recommended_action", "management_action"),
        "risks": _get("key_risks", "risks"),
        "water_requirement": {
            "min_mm": _get("water_min_mm"),
            "max_mm": _get("water_max_mm"),
        },
        "nutrient_demand": {
            "nitrogen_min_kg_ha": _get("nitrogen_min_kg_ha"),
            "nitrogen_max_kg_ha": _get("nitrogen_max_kg_ha"),
            "phosphorus_min_kg_ha": _get("phosphorus_min_kg_ha"),
            "phosphorus_max_kg_ha": _get("phosphorus_max_kg_ha"),
            "potassium_min_kg_ha": _get("potassium_min_kg_ha"),
            "potassium_max_kg_ha": _get("potassium_max_kg_ha"),
        },
    }
