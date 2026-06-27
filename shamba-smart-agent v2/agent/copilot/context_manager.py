"""
Copilot Context Manager

Combines brain output, task output, and schedule output
into a single structured context dict ready for the LLM
prompt builder and the frontend dashboard.
"""

from __future__ import annotations

from agent.memory.memory_retriever import MemoryRetriever


def build_copilot_context(
    planner_output: dict,
    task_output: dict,
    schedule_output: dict,
) -> dict:
    """
    Build the full context dict for the Farm Copilot LLM.

    Parameters
    ----------
    planner_output  : output of create_daily_plan()
    task_output     : output of generate_tasks()
    schedule_output : output of schedule_tasks()

    Returns
    -------
    Structured dict consumed by prompt_builder.build_prompt()
    and the frontend dashboard.
    """
    actions: list[dict] = planner_output.get("actions", [])

    # ── Defaults ──────────────────────────────────────
    weather: dict = {}
    market: list = []
    disease: list = []
    advisories: list = []
    news: list = []

    farm = crop = crop_id = variety = stage = stage_guidance = None

    # ── Extract from first (highest-priority) action ──
    if actions:
        first = actions[0]
        weather    = first.get("weather", {}) or {}
        market     = first.get("market", []) or []
        disease    = first.get("disease", []) or []
        advisories = first.get("advisories", []) or []
        news       = first.get("news", []) or []
        farm          = first.get("farm")
        crop          = first.get("crop")
        crop_id       = first.get("crop_id")
        variety       = first.get("variety")
        stage         = first.get("stage")
        stage_guidance = first.get("stage_guidance")

    # ── Memory / history ──────────────────────────────
    history = "No previous farm history available."
    if crop_id:
        try:
            retriever = MemoryRetriever()
            history = retriever.build_history_summary(crop_id)
        except Exception as exc:
            print(f"[context_manager] Memory retriever error: {exc}")

    return {
        # Farm identity
        "farm": farm,
        "crop": crop,
        "crop_id": crop_id,
        "variety": variety,
        "stage": stage,

        # Stage guidance
        "stage_guidance": stage_guidance,

        # Memory
        "history": history,

        # External signals
        "weather": weather,
        "market": market,
        "disease": disease,
        "advisories": advisories,
        "news": news,

        # Planner
        "urgent_farm": planner_output.get("urgent_farm"),
        "urgent_crop": planner_output.get("urgent_crop"),
        "actions": actions,

        # Tasks
        "tasks": task_output.get("tasks", []),

        # Schedule
        "schedule": schedule_output.get("schedule", []),
    }
