from agent.Tasks.task_helpers import (
    generate_task_id,
    priority_label,
    today,
)
from agent.Tasks.task_types import (
    TASK_DURATION,
)


def generate_tasks(plan: dict):
    """
    Convert the daily planner output into
    actionable farm tasks.

    Input:
        create_daily_plan(...)

    Output:
        {
            "urgent_farm": "...",
            "urgent_crop": "...",
            "tasks": [...]
        }
    """

    tasks = []

    for action in plan.get("actions", []):

        action_code = action.get(
            "action_code",
            "general",
        )

        recommendation = (
            action.get("recommendation")
            or action.get("title")
        )

        task = {

            # Unique ID
            "id": generate_task_id(),

            # Basic information
            "title": f"{action.get('title')} {action.get('crop')}",

            "description": recommendation,

            "action_code": action_code,

            # Farm
            "farm": action.get("farm"),

            "crop": action.get("crop"),

            "variety": action.get("variety"),

            "stage": action.get("stage"),

            "acreage": action.get("acreage"),

            # Status
            "status": "Pending",

            "completed": False,

            # Priority
            "priority_score": action.get(
                "priority",
                0,
            ),

            "priority": priority_label(
                action.get(
                    "priority",
                    0,
                )
            ),

            # Timing
            "created_at": today(),

            "deadline": action.get(
                "deadline",
                "Today",
            ),

            "estimated_duration": TASK_DURATION.get(
                action_code,
                "1 hour",
            ),

            # AI explanation
            "reason": action.get("reason"),

            "recommendation": recommendation,

            "dosage": action.get("dosage"),

            # Weather context
            "weather": action.get(
                "weather",
                {},
            ),

            # Market context
            "market_price": action.get(
                "market_price"
            ),

            "market": action.get(
                "market",
                [],
            ),

            # Disease
            "disease_alerts": action.get(
                "disease_alerts",
                0,
            ),

            "disease": action.get(
                "disease",
                [],
            ),

            # Advisory
            "top_advisory": action.get(
                "top_advisory"
            ),

            # News
            "latest_news": action.get(
                "latest_news"
            ),
        }

        tasks.append(task)

    return {

        "urgent_farm": plan.get(
            "urgent_farm"
        ),

        "urgent_crop": plan.get(
            "urgent_crop"
        ),

        "tasks": tasks,
    }