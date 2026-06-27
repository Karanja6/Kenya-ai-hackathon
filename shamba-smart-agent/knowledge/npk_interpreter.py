"""
NPK Interpretation Layer

IMPORTANT:
These values represent crop nutrient demand per stage,
NOT fertilizer application instructions.
"""


def interpret_npk(stage_row: dict) -> dict:
    """
    Converts raw DB stage data into semantic nutrient demand.
    """

    return {
        "nitrogen_demand_kg_ha": {
            "min": stage_row.get("nitrogen_min_kg_ha"),
            "max": stage_row.get("nitrogen_max_kg_ha"),
        },
        "phosphorus_demand_kg_ha": {
            "min": stage_row.get("phosphorus_min_kg_ha"),
            "max": stage_row.get("phosphorus_max_kg_ha"),
        },
        "potassium_demand_kg_ha": {
            "min": stage_row.get("potassium_min_kg_ha"),
            "max": stage_row.get("potassium_max_kg_ha"),
        },
    }