"""
Stage Fetcher

Thin wrapper around the ML service.

The planner imports this file rather than
calling the ML service directly.
"""

from agent.fetchers.ml_fetcher import get_stage_guidance


def fetch_stage_guidance(
    crop: str,
    stage: str | None = None,
    variety: str = "standard",
    soil_type: str = "loamy",
    days_after_planting: int = 0,
):
    """
    Fetch stage guidance from the ML service.

    The planner only needs the crop name and
    days after planting.

    Parameters
    ----------
    crop
        Crop name.

    stage
        Current stage (optional).

    variety
        Crop variety.

    soil_type
        Soil type.

    days_after_planting
        Crop age.

    Returns
    -------
    dict
        Stage guidance returned by the ML API.
    """

    try:

        result = get_stage_guidance(
            crop_name=crop,
            variety=variety,
            soil_type=soil_type,
            days_after_planting=days_after_planting,
        )

        if isinstance(result, dict):

            return result

        return {}

    except Exception as e:

        print(f"STAGE FETCH ERROR: {e}")

        return {
            "stage": stage,
            "duration_days": None,
            "description": None,
            "recommended_activities": [],
            "risks": [],
        }