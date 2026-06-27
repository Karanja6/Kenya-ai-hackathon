"""
Disease Actions

Maps disease risk codes to recommended farm actions.
"""

from __future__ import annotations

DISEASE_ACTIONS: dict[str, dict] = {
    "maize_leaf_blight": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Mancozeb or Copper-based fungicide",
    },
    "gray_leaf_spot": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Triazole fungicide",
    },
    "maize_rust": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Propiconazole",
    },
    "bean_rust": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Sulfur-based fungicide",
    },
    "anthracnose": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Chlorothalonil",
    },
    "early_blight": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Mancozeb",
    },
    "late_blight": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Metalaxyl + Mancozeb",
    },
    "black_rot": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Copper oxychloride",
    },
    "downy_mildew": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Fosetyl-aluminium",
    },
    "wheat_rust": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Tebuconazole",
    },
    "wheat_blast": {
        "action": "spray_fungicide",
        "priority": "HIGH",
        "product_hint": "Trifloxystrobin",
    },
    "flower_rot_risk": {
        "action": "crop_scouting",
        "priority": "MEDIUM",
        "product_hint": None,
    },
}
