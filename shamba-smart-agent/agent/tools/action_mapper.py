"""
Action Mapper

Converts Brain-generated actions into frontend UI metadata.

This module ONLY contains presentation information.

Agronomic recommendations, dosage and deadlines belong in
action_recommender.py.
"""

ACTION_MAP = {
    "Increase irrigation immediately": {
        "action_code": "irrigate",
        "title": "Irrigate",
        "icon": "droplets",
        "image": "/images/actions/irrigate.png",
    },

    "apply_nitrogen_fertilizer": {
        "action_code": "fertilize_n",
        "title": "Apply Nitrogen",
        "icon": "flask",
        "image": "/images/actions/fertilize_n.png",
    },

    "apply_phosphorus_fertilizer": {
        "action_code": "fertilize_p",
        "title": "Apply Phosphorus",
        "icon": "flask",
        "image": "/images/actions/fertilize_p.png",
    },

    "apply_potassium_fertilizer": {
        "action_code": "fertilize_k",
        "title": "Apply Potassium",
        "icon": "flask",
        "image": "/images/actions/fertilize_k.png",
    },

    "early_weeding": {
        "action_code": "weed",
        "title": "Weed",
        "icon": "scissors",
        "image": "/images/actions/weed.png",
    },

    "spray_fungicide": {
        "action_code": "spray",
        "title": "Spray",
        "icon": "spray-can",
        "image": "/images/actions/spray.png",
    },

    "harvest_crop": {
        "action_code": "harvest",
        "title": "Harvest",
        "icon": "package",
        "image": "/images/actions/harvest.png",
    },
}


def normalize_action(action: str):
    """
    Normalize Brain actions into standard UI actions.

    Supports:
    - Exact matches
    - Fuzzy keyword matching
    """

    action = str(action).strip()

    # -----------------------------------------
    # Exact Match
    # -----------------------------------------

    if action in ACTION_MAP:
        return ACTION_MAP[action]

    action_lower = action.lower()

    # -----------------------------------------
    # Irrigation
    # -----------------------------------------

    if "irrigat" in action_lower or "water" in action_lower:
        return ACTION_MAP["Increase irrigation immediately"]

    # -----------------------------------------
    # Nitrogen
    # -----------------------------------------

    if "nitrogen" in action_lower or "apply_n" in action_lower:
        return ACTION_MAP["apply_nitrogen_fertilizer"]

    # -----------------------------------------
    # Phosphorus
    # -----------------------------------------

    if "phosph" in action_lower:
        return ACTION_MAP["apply_phosphorus_fertilizer"]

    # -----------------------------------------
    # Potassium
    # -----------------------------------------

    if "potassium" in action_lower or "apply_k" in action_lower:
        return ACTION_MAP["apply_potassium_fertilizer"]

    # -----------------------------------------
    # Weeding
    # -----------------------------------------

    if "weed" in action_lower:
        return ACTION_MAP["early_weeding"]

    # -----------------------------------------
    # Spraying
    # -----------------------------------------

    if (
        "spray" in action_lower
        or "fungicide" in action_lower
        or "pesticide" in action_lower
    ):
        return ACTION_MAP["spray_fungicide"]

    # -----------------------------------------
    # Harvest
    # -----------------------------------------

    if "harvest" in action_lower:
        return ACTION_MAP["harvest_crop"]

    # -----------------------------------------
    # Default
    # -----------------------------------------

    return {
        "action_code": "general",
        "title": action.replace("_", " ").title(),
        "icon": "clipboard",
        "image": "/images/actions/default.png",
    }