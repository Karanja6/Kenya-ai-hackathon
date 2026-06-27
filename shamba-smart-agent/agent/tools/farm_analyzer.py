"""
Farm Analyzer

Analyzes every crop in a farm using:

• ML Stage Guidance
• Weather
• Soil
• Disease Engine
• Forecast Engine

Produces a rich crop analysis consumed by
the Brain and Planner.
"""

from agent.fetchers.stage_fetcher import (
    fetch_stage_guidance,
)

from agent.tools.farm_priority import (
    calculate_farm_priority,
)

from agent.tools.disease_risk_tool import (
    detect_disease_risk,
)

from agent.tools.disease_actions import (
    DISEASE_ACTIONS,
)

from agent.tools.forecast_engine import (
    analyze_forecast_risks,
)


def analyze_crop(crop, farm_state):
    """
    Analyze one crop.

    Returns a rich analysis that will later be
    consumed by the planner.
    """

    weather = farm_state.weather
    soil = farm_state.soil

    # ---------------------------------------
    # Fetch stage guidance from ML Service
    # ---------------------------------------

    result = fetch_stage_guidance(
        crop=crop.crop_name,
        stage=getattr(crop, "stage", None),
        variety=crop.variety,
        soil_type=soil.soil_type or "loamy",
        days_after_planting=crop.days_after_planting,
    )

    if not result:

        result = {}

    issues = []
    actions = []

    # ---------------------------------------
    # Water Requirement Analysis
    # ---------------------------------------

    rainfall = float(
        getattr(weather, "rainfall", 0) or 0
    )

    water = result.get(
        "water_requirements",
        {},
    )

    minimum_water = float(
        water.get(
            "min_mm",
            0,
        ) or 0
    )

    if rainfall < minimum_water:

        issues.append(
            "Water deficit detected"
        )

        actions.append(
            "Increase irrigation immediately"
        )

    # ---------------------------------------
    # Stage Recommendation
    # ---------------------------------------

    recommendation = result.get(
        "recommended_action"
    )

    if recommendation:

        actions.append(
            recommendation
        )

    # ---------------------------------------
    # ML Risk Analysis
    # ---------------------------------------

    risks = result.get(
        "risks"
    )

    if risks:

        if isinstance(risks, list):

            issues.extend(risks)

        elif isinstance(risks, str):

            issues.extend(
                [
                    item.strip()
                    for item in risks.split(",")
                    if item.strip()
                ]
            )

    # ---------------------------------------
    # Update crop stage from ML
    # ---------------------------------------

    crop.stage = result.get(
        "stage",
        getattr(crop, "stage", "unknown"),
    )
        # ---------------------------------------
    # Disease Risk Engine
    # ---------------------------------------

    disease_risks = detect_disease_risk(
        crop,
        weather,
    )

    for disease in disease_risks:

        issues.append(disease)

        disease_action = DISEASE_ACTIONS.get(
            disease
        )

        if disease_action:

            actions.append(
                disease_action["action"]
            )

    # ---------------------------------------
    # Forecast Engine
    # ---------------------------------------

    forecast = analyze_forecast_risks(
        weather
    )

    if forecast.get("drought_risk", 0) >= 0.7:

        issues.append(
            "Upcoming drought risk"
        )

        actions.append(
            "Prepare irrigation schedule"
        )

    if forecast.get("flood_risk", 0) >= 0.7:

        issues.append(
            "Upcoming flood risk"
        )

        actions.append(
            "Improve drainage channels"
        )

    if forecast.get("heat_stress_risk", 0) >= 0.7:

        issues.append(
            "Upcoming heat stress"
        )

        actions.append(
            "Increase crop monitoring"
        )

    if forecast.get("fungal_risk", 0) >= 0.7:

        issues.append(
            "High fungal disease risk"
        )

        actions.append(
            "Start preventive fungicide program"
        )

    # ---------------------------------------
    # Remove duplicate issues/actions
    # ---------------------------------------

    issues = list(
        dict.fromkeys(issues)
    )

    actions = list(
        dict.fromkeys(actions)
    )

    # ---------------------------------------
    # Determine Priority
    # ---------------------------------------

    if len(issues) >= 2:

        priority = "HIGH"

    elif len(issues) == 1:

        priority = "MEDIUM"

    else:

        priority = "LOW"

    # ---------------------------------------
    # Return Complete Crop Analysis
    # ---------------------------------------

    return {

        # Database identity
        "crop_id": getattr(
            crop,
            "crop_id",
            None,
        ),

        # Crop information
        "crop": crop.crop_name,

        "variety": crop.variety,

        "acreage": crop.acreage,

        "soil_type": (
            soil.soil_type
            if soil
            else "loamy"
        ),

        "days_after_planting":
            crop.days_after_planting,

        # Stage information
        "stage": result.get(
            "stage",
            getattr(
                crop,
                "stage",
                "unknown",
            ),
        ),

        "stage_guidance": result,

        # Planner
        "priority": priority,

        "issues": issues,

        "actions": actions,

        # Forecast
        "forecast": forecast,
    }


def analyze_farm(farm_state):
    """
    Analyze every crop within a farm.

    Returns one complete farm report
    consumed by the Brain.
    """

    analyses = []

    for crop in farm_state.crops:

        analyses.append(
            analyze_crop(
                crop,
                farm_state,
            )
        )

    return {

        "farm_name":
            farm_state.farm_name,

        "farm_priority":
            calculate_farm_priority(
                analyses
            ),

        "crop_analyses":
            analyses,
    }