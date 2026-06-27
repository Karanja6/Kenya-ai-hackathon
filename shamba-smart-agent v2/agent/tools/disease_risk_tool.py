"""
Disease Risk Tool

Predicts disease risks from:
  - crop type
  - growth stage
  - humidity
  - rainfall
  - temperature

Returns a deduplicated list of disease risk codes.
"""

from __future__ import annotations

from farm_state.schema import CropState, WeatherState


def detect_disease_risk(crop: CropState, weather: WeatherState) -> list[str]:
    """
    Return a list of disease risk identifiers for *crop*
    given current *weather* conditions.
    """
    risks: list[str] = []

    name = (crop.crop_name or "").lower()
    stage = (crop.stage or "").lower()
    humidity = float(weather.humidity or 0)
    rainfall = float(weather.rainfall or 0)
    temperature = float(weather.temperature or 25)

    # ── MAIZE ─────────────────────────────────
    if name == "maize":
        if humidity >= 80:
            risks.append("maize_leaf_blight")
        if humidity >= 85 and rainfall >= 15:
            risks.append("gray_leaf_spot")
        if rainfall >= 25:
            risks.append("maize_rust")

    # ── BEANS ─────────────────────────────────
    elif name == "beans":
        if humidity >= 75:
            risks.append("bean_rust")
        if rainfall >= 15:
            risks.append("anthracnose")

    # ── TOMATO ────────────────────────────────
    elif name == "tomato":
        if humidity >= 80:
            risks.append("early_blight")
        if humidity >= 85 and rainfall >= 10:
            risks.append("late_blight")

    # ── POTATO ────────────────────────────────
    elif name == "potato":
        if humidity >= 80:
            risks.append("early_blight")
        if humidity >= 85 and rainfall >= 10:
            risks.append("late_blight")

    # ── CABBAGE ───────────────────────────────
    elif name == "cabbage":
        if humidity >= 80:
            risks.append("black_rot")
        if rainfall >= 20:
            risks.append("downy_mildew")

    # ── WHEAT ─────────────────────────────────
    elif name == "wheat":
        if humidity >= 80:
            risks.append("wheat_rust")
        if temperature > 30 and humidity >= 70:
            risks.append("wheat_blast")

    # ── STAGE-SPECIFIC ────────────────────────
    if stage == "flowering" and humidity >= 85:
        risks.append("flower_rot_risk")

    # deduplicate while preserving order
    return list(dict.fromkeys(risks))
