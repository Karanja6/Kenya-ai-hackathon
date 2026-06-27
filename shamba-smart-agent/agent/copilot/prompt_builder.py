"""
Farm Copilot Prompt Builder

Builds a grounded prompt for the LLM using the
Brain, Planner and Memory outputs.

The LLM NEVER invents information.
"""

from typing import Dict, Any

from agent.copilot.response_formatter import (
    format_weather,
    format_market,
    format_disease,
    format_today_actions,
)


# ==========================================================
# BRAIN
# ==========================================================

def format_brain(brain: Dict[str, Any]) -> str:

    if not brain:
        return "No brain summary available."

    urgent_crop = brain.get("urgent_crop")
    urgent_farm = brain.get("urgent_farm")

    output = []

    if urgent_farm:
        output.append(
            f"""
Urgent Farm:
- {urgent_farm.get("farm_name")}
Priority Score:
- {urgent_farm.get("farm_priority")}
"""
        )

    if urgent_crop:
        output.append(
            f"""
Urgent Crop:
- {urgent_crop.get("crop")}
Stage:
- {urgent_crop.get("stage")}
Priority:
- {urgent_crop.get("priority")}
"""
        )

    return "\n".join(output) or "No urgent priorities."


# ==========================================================
# PLANNER
# ==========================================================

def format_planner(planner: Dict[str, Any]) -> str:

    actions = planner.get("actions", [])

    if not actions:
        return "No planned activities."

    lines = []

    for action in actions:

        weather = action.get("weather", {})
        market = action.get("market", [])
        disease = action.get("disease", [])

        lines.append(
            f"""
Crop:
{action.get("crop")}

Farm:
{action.get("farm")}

Stage:
{action.get("stage")}

Status:
{action.get("status")}

Priority:
{action.get("priority")}

Activity:
{action.get("title")}

Reason:
{action.get("reason")}

Recommendation:
{action.get("recommendation")}

Deadline:
{action.get("deadline")}

Weather:
{format_weather(weather)}

Disease Alerts:
{format_disease(disease)}

Market:
{format_market(market)}
"""
        )

    return "\n".join(lines)


# ==========================================================
# MEMORY
# ==========================================================

def format_memory(memory: Dict[str, Any]) -> str:

    if not memory:
        return "No previous farm history."

    summaries = []

    for crop in memory.values():

        summaries.append(
            f"""
Crop:
{crop.get("crop")}

Farm:
{crop.get("farm")}

Summary:
{crop.get("summary")}
"""
        )

    return "\n".join(summaries)


# ==========================================================
# TASKS
# ==========================================================

def format_tasks(tasks) -> str:

    if not tasks:
        return "No scheduled tasks."

    return "\n".join(
        f"- {task.get('title')} ({task.get('status')})"
        for task in tasks
    )


# ==========================================================
# SCHEDULE
# ==========================================================

def format_schedule(schedule) -> str:

    if not schedule:
        return "No schedule."

    return "\n".join(
        f"{slot.get('time')} → {slot.get('title')}"
        for slot in schedule
    )


# ==========================================================
# BUILD PROMPT
# ==========================================================

def build_prompt(context: Dict[str, Any]):

    brain = context["brain"]
    planner = context["planner"]
    memory = context["memory"]
    tasks = context["tasks"]
    schedule = context["schedule"]
    message = context["message"]

    system_prompt = """
You are Mkulima Smart.

You are an expert agricultural assistant helping commercial
and smallholder farmers make practical farming decisions.

You MUST answer ONLY using the supplied context.

The Brain, Planner and Memory are the source of truth.

Rules

1. Never invent farms.

2. Never invent crops.

3. Never invent activities.

4. Never invent weather.

5. Never invent market prices.

6. Never invent disease risks.

7. Never recommend activities that are already completed.

8. Use Planner activities before everything else.

9. Use Brain priorities when explaining urgency.

10. Use Memory when the farmer asks about previous work.

11. If information is unavailable,
say that clearly.

12. Explain recommendations in simple language.

13. Keep responses concise unless the farmer asks for detail.
"""

    user_prompt = f"""
==================================================
BRAIN SUMMARY
==================================================

{format_brain(brain)}

==================================================
TODAY'S PLANNER
==================================================

{format_planner(planner)}

==================================================
TODAY'S TASKS
==================================================

{format_tasks(tasks)}

==================================================
TODAY'S SCHEDULE
==================================================

{format_schedule(schedule)}

==================================================
FARM HISTORY
==================================================

{format_memory(memory)}

==================================================
FARMER QUESTION
==================================================

{message}
"""

    return system_prompt, user_prompt