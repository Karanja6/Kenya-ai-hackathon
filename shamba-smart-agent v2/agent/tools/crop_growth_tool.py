"""
Crop Growth Tool

Analyses crop growth stage from days-after-planting
using the crop_growth_stages.csv dataset.

NOTE on NPK columns
───────────────────
  nitrogen_min_kg_ha / nitrogen_max_kg_ha  → crop NUTRIENT DEMAND
  phosphorus_*                              → crop NUTRIENT DEMAND
  potassium_*                               → crop NUTRIENT DEMAND

These values represent what the crop needs from the soil,
NOT direct fertilizer application quantities.
"""

from __future__ import annotations

from pathlib import Path
import pandas as pd

CSV_PATH = Path(__file__).parent.parent.parent / "knowledge" / "crop_growth_stages.csv"

_df_cache: pd.DataFrame | None = None


def _load() -> pd.DataFrame:
    global _df_cache
    if _df_cache is None:
        if CSV_PATH.exists():
            df = pd.read_csv(CSV_PATH)
            df.columns = df.columns.str.strip().str.lower()
            _df_cache = df
        else:
            print(f"[crop_growth_tool] CSV not found: {CSV_PATH}")
            _df_cache = pd.DataFrame()
    return _df_cache


def _norm_crop(name: str) -> str:
    return str(name).strip().lower()


def _norm_soil(soil: str) -> str:
    soil = str(soil).strip().lower()
    if "sand" in soil:
        return "sandy"
    if "clay" in soil:
        return "clay"
    return "loamy"


def analyze_crop_stage(
    crop_name: str,
    days_after_planting: int,
    soil_type: str = "loamy",
    variety: str = "standard",
) -> dict:
    """
    Return stage analysis for a crop given days after planting.

    Returns
    -------
    dict with keys: success, crop, stage, days_after_planting,
                    water_requirements, nutrient_demand (NOT fertilizer),
                    weeding_intensity, recommended_action, risks
    """
    df = _load()
    if df.empty:
        return {"success": False, "message": "No crop growth stage data available."}

    crop_col = "crop_name" if "crop_name" in df.columns else "crop"
    if crop_col not in df.columns:
        return {"success": False, "message": "CSV missing crop column."}

    crop_lower = _norm_crop(crop_name)
    crop_rows = df[df[crop_col].astype(str).str.lower().str.strip() == crop_lower]

    if crop_rows.empty:
        return {"success": False, "message": f"No data for crop: {crop_name}"}

    # Match by day range
    if "min_days" in df.columns and "max_days" in df.columns:
        stage_rows = crop_rows[
            (crop_rows["min_days"].astype(float) <= days_after_planting)
            & (crop_rows["max_days"].astype(float) >= days_after_planting)
        ]
    else:
        stage_rows = crop_rows  # fallback: first row

    if stage_rows.empty:
        return {"success": False, "message": f"No stage match for day {days_after_planting}"}

    row = stage_rows.iloc[0].to_dict()

    def _get(*keys, default=None):
        for k in keys:
            if k in row and pd.notna(row[k]):
                return row[k]
        return default

    return {
        "success": True,
        "crop": crop_name,
        "stage": _get("stage", default="unknown"),
        "days_after_planting": days_after_planting,
        # Water: mm rainfall needed
        "water_requirements": {
            "min_mm": _get("water_min_mm", default=0),
            "max_mm": _get("water_max_mm", default=0),
        },
        # Nutrient demand — interpret as soil requirement, NOT fertilizer dose
        "nutrient_demand": {
            "nitrogen_min_kg_ha":   _get("nitrogen_min_kg_ha"),
            "nitrogen_max_kg_ha":   _get("nitrogen_max_kg_ha"),
            "phosphorus_min_kg_ha": _get("phosphorus_min_kg_ha"),
            "potassium_min_kg_ha":  _get("potassium_min_kg_ha"),
        },
        "weeding_intensity": _get("weeding_intensity"),
        "recommended_action":  _get("management_action", "recommended_action"),
        "risks": _get("key_risks", "risks"),
        "description": _get("description", "notes"),
    }
