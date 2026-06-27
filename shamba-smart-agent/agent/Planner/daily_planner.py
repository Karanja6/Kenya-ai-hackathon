"""
Daily Planner

Converts scheduled crop activities into enriched
frontend-ready action cards.

Unlike the previous version, the Brain no longer
creates actions. Instead, it forwards scheduled
activities from the database.

The planner enriches each activity with:

- Weather
- Market prices
- Disease risks
- Advisories
- Agricultural news
- Stage guidance
- Historical farm memory
"""

from agent.tools.action_mapper import normalize_action
from agent.Planner.context_builder import build_crop_context
from agent.tools.action_reasoner import get_action_reason
from agent.tools.action_recommender import ACTION_RECOMMENDATIONS


# ==========================================================
# DAILY PLANNER
# ==========================================================

def create_daily_plan(brain_output):
    """
    Convert scheduled crop activities into enriched planner cards.
    """

    actions = []

    for item in brain_output.get("daily_actions", []):

        # -------------------------------------------------
        # Activity from database
        # -------------------------------------------------

        activity_name = item.get("activity", "")

        print(f"ACTIVITY FROM DATABASE: {activity_name}")

        normalized = normalize_action(activity_name)

        recommendation = ACTION_RECOMMENDATIONS.get(
            normalized["action_code"],
            {},
        )

        crop_id = item.get("crop_id")
        crop_name = item.get("crop")

        # -------------------------------------------------
        # Build crop intelligence
        # -------------------------------------------------

        context = build_crop_context(
            crop_id=crop_id,
            crop=crop_name,
            location=item.get(
                "location",
                item.get("farm", ""),
            ),
            variety=item.get("variety"),
            stage=item.get("stage"),
            days_after_planting=item.get(
                "days_after_planting",
                0,
            ),
        )

        weather = context.get("weather", {})
        market = context.get("market", [])
        disease = context.get("disease", [])

        # -------------------------------------------------
        # Planner card
        # -------------------------------------------------

        actions.append(

            {

                # =============================================
                # Scheduled Activity
                # =============================================

                "activity_id":
                    item.get("activity_id"),

                "scheduled":
                    item.get("scheduled"),

                "completed":
                    item.get("completed"),

                "status":
                    item.get("status"),

                "notes":
                    item.get("notes"),

                # =============================================
                # Crop Identity
                # =============================================

                "crop_id":
                    crop_id,

                "crop":
                    crop_name,

                "farm":
                    item.get("farm"),

                "farm_id":
                    item.get("farm_id"),

                "location":
                    item.get("location"),

                "variety":
                    item.get("variety"),

                "stage":
                    item.get("stage"),

                "acreage":
                    item.get("acreage"),

                "days_after_planting":
                    item.get("days_after_planting"),

                # =============================================
                # Planner Metadata
                # =============================================

                "action_code":
                    normalized["action_code"],

                # Keep the activity name from the database
                "title":
                    activity_name,

                "image":
                    normalized["image"],

                "icon":
                    normalized["icon"],

                "priority":
                    item.get("priority", "LOW"),

                # =============================================
                # Recommendation
                # =============================================

                "reason":
                    get_action_reason(
                        normalized["action_code"],
                        item.get(
                            "issues",
                            [],
                        ),
                    ),

                "recommendation":
                    recommendation.get(
                        "recommendation"
                    ),

                "dosage":
                    recommendation.get(
                        "dosage"
                    ),

                "deadline":
                    recommendation.get(
                        "deadline"
                    ),

                # =============================================
                # Weather
                # =============================================

                "weather": {

                    "temperature":
                        weather.get(
                            "temperature"
                        ),

                    "rainfall":
                        weather.get(
                            "rainfall"
                        ),

                    "chance_of_rain":
                        weather.get(
                            "chance_of_rain"
                        ),

                    "condition":
                        weather.get(
                            "condition"
                        ),

                    "humidity":
                        weather.get(
                            "humidity"
                        ),

                    "wind_kph":
                        weather.get(
                            "wind_kph"
                        ),
                },

                # =============================================
                # Market
                # =============================================

                "market_price":

                    market[0].get(
                        "price_per_kg"
                    )

                    if market

                    else None,

                "market":
                    market,

                # =============================================
                # Disease Intelligence
                # =============================================

                "disease_alerts":
                    len(disease),

                "disease":
                    disease,

                # =============================================
                # Stage Guidance
                # =============================================

                "stage_guidance":

                    context.get(
                        "stage_guidance",
                        {},
                    ),

                # =============================================
                # Advisories
                # =============================================

                "top_advisory":

                    context.get(
                        "top_advisory",
                    ),

                "advisories":

                    context.get(
                        "advisories",
                        [],
                    ),

                # =============================================
                # News
                # =============================================

                "latest_news":

                    context.get(
                        "latest_news",
                    ),

                "news":

                    context.get(
                        "news",
                        [],
                    ),

                # =============================================
                # Historical Memory
                # =============================================

                "history_summary":

                    context.get(
                        "history_summary",
                        "No previous farm history available.",
                    ),
            }

        )

    return {

        "urgent_farm":
            brain_output.get(
                "urgent_farm"
            ),

        "urgent_crop":
            brain_output.get(
                "urgent_crop"
            ),

        "actions":
            actions,
    }