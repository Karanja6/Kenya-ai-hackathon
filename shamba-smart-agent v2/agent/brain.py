"""
Brain Engine

Main entry point for the Shamba Smart AI Farm Copilot.

Pipeline
────────
  1. Receive FarmerState
  2. For each farm → enrich weather
  3. For each crop → analyse stage, water, nutrients,
                      disease, forecast
  4. Assign priority (HIGH / MEDIUM / LOW)
  5. Return structured output ready for the frontend
"""

from __future__ import annotations

from farm_state.schema import FarmerState, FarmState, CropState, WeatherState
from agent.fetchers.weather_fetcher import fetch_weather
from agent.tools.crop_growth_tool import analyze_crop_stage
from agent.tools.disease_risk_tool import detect_disease_risk
from agent.tools.disease_actions import DISEASE_ACTIONS
from agent.tools.forecast_engine import analyze_forecast_risks
from agent.tools.farm_priority import calculate_farm_priority, label_farm_priority


# ─────────────────────────────────────────────────────────
# Internal helpers
# ─────────────────────────────────────────────────────────

def _enrich_farm_weather(farm: FarmState) -> FarmState:
    """
    Populate farm.weather from WeatherAPI if not already set.
    Coordinates are stored for forecast use.
    """
    if farm.weather.temperature is not None:
        return farm  # already enriched

    try:
        data = fetch_weather(farm.location or "Nairobi")
        farm.weather.temperature = data.get("temperature")
        farm.weather.humidity = data.get("humidity")
        farm.weather.rainfall = data.get("rainfall")
        farm.weather.wind_kph = data.get("wind_kph")
        farm.weather.condition = data.get("condition")
        farm.weather.chance_of_rain = data.get("chance_of_rain")
    except Exception as exc:
        print(f"[brain] Weather enrichment error for {farm.farm_name}: {exc}")

    return farm


def _detect_nutrient_issues(nutrient_demand: dict, issues: list[str], actions: list[str]) -> None:
    """
    Nutrient demand columns represent CROP SOIL REQUIREMENTS —
    not fertilizer prescriptions.

    We flag when demand is non-trivial so the farmer knows
    the crop has elevated nutrient needs at this stage.
    """
    n_min = nutrient_demand.get("nitrogen_min_kg_ha")
    p_min = nutrient_demand.get("phosphorus_min_kg_ha")
    k_min = nutrient_demand.get("potassium_min_kg_ha")

    if n_min and float(n_min) > 30:
        issues.append("Elevated nitrogen demand at this growth stage")
        actions.append("Assess soil nitrogen and consider top-dressing if deficient")

    if p_min and float(p_min) > 20:
        issues.append("Elevated phosphorus demand at this growth stage")
        actions.append("Check soil phosphorus availability")

    if k_min and float(k_min) > 20:
        issues.append("Elevated potassium demand at this growth stage")
        actions.append("Check soil potassium availability")


def _priority_label(issue_count: int) -> str:
    if issue_count >= 2:
        return "HIGH"
    if issue_count == 1:
        return "MEDIUM"
    return "LOW"


# ─────────────────────────────────────────────────────────
# Core crop analyser
# ─────────────────────────────────────────────────────────

def analyze_crop(crop: CropState, farm: FarmState) -> dict:
    """
    Full analysis for a single crop.

    Returns
    -------
    dict with keys:
        crop, variety, acreage, stage, priority,
        issues, actions, forecast, stage_data
    """
    weather = farm.weather
    issues: list[str] = []
    actions: list[str] = []

    # ── A. Stage analysis ─────────────────────────────
    stage_data = analyze_crop_stage(
        crop_name=crop.crop_name,
        days_after_planting=crop.days_after_planting,
        soil_type=farm.soil.soil_type or "loamy",
        variety=crop.variety,
    )

    resolved_stage = stage_data.get("stage") if stage_data.get("success") else (crop.stage or "unknown")
    crop.stage = resolved_stage  # update in-place for downstream use

    # ── B. Water stress ───────────────────────────────
    if stage_data.get("success"):
        rainfall = float(weather.rainfall or 0)
        water_req = stage_data.get("water_requirements", {})
        water_min = float(water_req.get("min_mm") or 0)

        if rainfall < water_min:
            deficit = round(water_min - rainfall, 1)
            issues.append(f"Water deficit: {deficit} mm below minimum requirement")
            actions.append("Increase irrigation immediately")

        # ── C. Nutrient demand indicator ──────────────
        nutrient_demand = stage_data.get("nutrient_demand", {})
        _detect_nutrient_issues(nutrient_demand, issues, actions)

        # ── Stage-recommended action ───────────────────
        stage_action = stage_data.get("recommended_action")
        if stage_action:
            actions.append(stage_action)

        # ── Stage risks ───────────────────────────────
        stage_risks = stage_data.get("risks")
        if stage_risks:
            if isinstance(stage_risks, list):
                issues.extend(stage_risks)
            else:
                issues.extend(r.strip() for r in str(stage_risks).split(",") if r.strip())

    # ── D. Disease risk detection ─────────────────────
    disease_codes = detect_disease_risk(crop, weather)
    for code in disease_codes:
        issues.append(code.replace("_", " ").title())
        da = DISEASE_ACTIONS.get(code)
        if da:
            hint = da.get("product_hint")
            action_text = da["action"]
            if hint:
                action_text += f" ({hint})"
            actions.append(action_text)

    # ── E. 7-day forecast risks ───────────────────────
    forecast = analyze_forecast_risks(weather)

    if forecast.get("drought_risk", 0) >= 0.7:
        issues.append("Upcoming drought risk (next 7 days)")
        actions.append("Schedule irrigation before moisture stress begins")

    if forecast.get("flood_risk", 0) >= 0.7:
        issues.append("Upcoming flood risk (next 7 days)")
        actions.append("Improve drainage channels")

    if forecast.get("heat_stress_risk", 0) >= 0.7:
        issues.append("Upcoming heat stress")
        actions.append("Increase crop monitoring frequency")

    if forecast.get("fungal_risk", 0) >= 0.7:
        issues.append("High fungal disease risk (forecast)")
        actions.append("Start preventive fungicide programme")

    # ── Deduplicate ───────────────────────────────────
    issues = list(dict.fromkeys(issues))
    actions = list(dict.fromkeys(actions))

    return {
        "crop": crop.crop_name,
        "variety": crop.variety,
        "acreage": crop.acreage,
        "stage": resolved_stage,
        "days_after_planting": crop.days_after_planting,
        "priority": _priority_label(len(issues)),
        "issues": issues,
        "actions": actions,
        "forecast": forecast,
        "stage_data": stage_data if stage_data.get("success") else {},
    }


# ─────────────────────────────────────────────────────────
# Brain entry point
# ─────────────────────────────────────────────────────────

def run_brain(farmer_state: FarmerState) -> dict:
    """
    Run the full analysis pipeline for a farmer.

    Returns
    -------
    {
        "farmer_id": str,
        "farm_analyses": [
            {
                "farm_name": str,
                "farm_priority": str,
                "farm_priority_score": float,
                "location": str,
                "weather": dict,
                "crop_analyses": [ ... ]
            }
        ],
        "urgent_farm": str | None,
        "urgent_crop": str | None,
        "daily_actions": [ ... ]   # flat list for downstream planners
    }
    """
    farm_analyses: list[dict] = []
    daily_actions: list[dict] = []

    for farm in farmer_state.farms:
        farm = _enrich_farm_weather(farm)
        crop_results: list[dict] = []

        for crop in farm.crops:
            result = analyze_crop(crop, farm)
            crop_results.append(result)

            # Build flat action entries for planner
            for action in result["actions"]:
                daily_actions.append({
                    "farm": farm.farm_name,
                    "location": farm.location,
                    "crop": crop.crop_name,
                    "crop_id": crop.crop_id,
                    "variety": crop.variety,
                    "acreage": crop.acreage,
                    "stage": result["stage"],
                    "action": action,
                    "priority": _priority_score(result["priority"]),
                    "issues": result["issues"],
                })

        priority_score = calculate_farm_priority(crop_results)
        priority_label = label_farm_priority(priority_score)

        farm_analyses.append({
            "farm_name": farm.farm_name,
            "farm_priority": priority_label,
            "farm_priority_score": priority_score,
            "location": farm.location,
            "weather": farm.weather.model_dump(),
            "crop_analyses": crop_results,
        })

    # Identify single most urgent farm + crop
    urgent_farm = _find_urgent_farm(farm_analyses)
    urgent_crop = _find_urgent_crop(farm_analyses)

    # Sort daily_actions by priority descending
    daily_actions.sort(key=lambda x: x["priority"], reverse=True)

    return {
        "farmer_id": farmer_state.farmer_id,
        "farm_analyses": farm_analyses,
        "urgent_farm": urgent_farm,
        "urgent_crop": urgent_crop,
        "daily_actions": daily_actions,
    }


def _priority_score(label: str) -> int:
    return {"HIGH": 90, "MEDIUM": 70, "LOW": 40}.get(label.upper(), 40)


def _find_urgent_farm(farm_analyses: list[dict]) -> str | None:
    for farm in farm_analyses:
        if farm["farm_priority"] == "HIGH":
            return farm["farm_name"]
    for farm in farm_analyses:
        if farm["farm_priority"] == "MEDIUM":
            return farm["farm_name"]
    return None


def _find_urgent_crop(farm_analyses: list[dict]) -> str | None:
    for farm in farm_analyses:
        for crop in farm["crop_analyses"]:
            if crop["priority"] == "HIGH":
                return crop["crop"]
    return None
