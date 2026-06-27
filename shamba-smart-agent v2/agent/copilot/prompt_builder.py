"""
Prompt Builder

Converts a copilot context dict into a complete,
structured prompt for the Farm Copilot LLM.
"""

from __future__ import annotations

from typing import Any


# ─────────────────────────────────────────────────────────
# Section formatters
# ─────────────────────────────────────────────────────────

def _fmt_weather(w: dict) -> str:
    if not w:
        return "No weather data available."
    return (
        f"- Temperature  : {w.get('temperature', 'N/A')} °C\n"
        f"- Rainfall     : {w.get('rainfall', 'N/A')} mm\n"
        f"- Rain chance  : {w.get('chance_of_rain', 'N/A')} %\n"
        f"- Humidity     : {w.get('humidity', 'N/A')} %\n"
        f"- Wind         : {w.get('wind_kph', 'N/A')} kph\n"
        f"- Condition    : {w.get('condition', 'N/A')}"
    )


def _fmt_market(market: list) -> str:
    if not market:
        return "No market data available."
    return "\n".join(
        f"- {m.get('market', '?')}: {m.get('price_per_kg', '?')} KES/kg"
        for m in market
    )


def _fmt_actions(actions: list) -> str:
    if not actions:
        return "No priority actions."
    parts = []
    for a in actions:
        parts.append(
            f"Title        : {a.get('title')}\n"
            f"Priority     : {a.get('priority')}\n"
            f"Reason       : {a.get('reason')}\n"
            f"Recommendation: {a.get('recommendation')}\n"
            f"Deadline     : {a.get('deadline')}"
        )
    return "\n\n".join(parts)


def _fmt_tasks(tasks: list) -> str:
    if not tasks:
        return "No scheduled tasks."
    return "\n".join(
        f"- {t.get('title')} ({t.get('status', 'Pending')})"
        for t in tasks
    )


def _fmt_schedule(schedule: list) -> str:
    if not schedule:
        return "No schedule."
    return "\n".join(
        f"{s.get('time_slot', '?')} → {s.get('title', '?')}"
        for s in schedule
    )


def _fmt_advisories(advisories: list) -> str:
    if not advisories:
        return "No advisories available."
    parts = []
    for adv in advisories[:3]:
        parts.append(
            f"Title  : {adv.get('title')}\n"
            f"Advice : {(adv.get('advice') or '')[:350]}\n"
            f"Source : {adv.get('source')}"
        )
    return "\n\n".join(parts)


def _fmt_disease(disease: list) -> str:
    if not disease:
        return "No active disease alerts."
    return "\n".join(
        f"- {d.get('title', d.get('risk', '?'))}: {str(d.get('risk', ''))[:200]}"
        for d in disease
    )


def _fmt_news(news: list) -> str:
    if not news:
        return "No recent agricultural news."
    return "\n".join(f"- {a.get('title', '')}" for a in news)


def _fmt_stage_guidance(sg: dict | None) -> str:
    if not sg:
        return "No crop-stage guidance available."
    return (
        f"Current Stage          : {sg.get('stage')}\n"
        f"Expected Duration      : {sg.get('duration_days')} days\n"
        f"Description            : {sg.get('description')}\n"
        f"Recommended Activities : {sg.get('recommended_activities')}\n"
        f"Key Risks              : {sg.get('risks')}"
    )


def _fmt_history(history) -> str:
    if not history:
        return "No previous farm history available."
    if isinstance(history, str):
        return history
    return "\n".join(
        f"- {a.get('scheduled', '?')}: {a.get('name', '?')} ({a.get('status', '?')})"
        for a in history
    )


# ─────────────────────────────────────────────────────────
# Main builder
# ─────────────────────────────────────────────────────────

def build_prompt(context: dict[str, Any], question: str) -> str:
    """
    Build a full LLM prompt from *context* and a farmer *question*.
    """
    return f"""
You are Shamba Smart AI — an experienced agricultural advisor helping
smallholder farmers in Kenya make practical daily decisions.

Answer ONLY using the information provided below.
If additional guidance is required, use the GraphRAG advisories supplied.

{'=' * 50}
FARM INFORMATION
{'=' * 50}

Location       : {context.get('farm', 'Unknown')}
Crop           : {context.get('crop', 'Unknown')}
Variety        : {context.get('variety', 'Unknown')}
Growth Stage   : {context.get('stage', 'Unknown')}

{'=' * 50}
CROP STAGE GUIDANCE
{'=' * 50}

{_fmt_stage_guidance(context.get('stage_guidance'))}

{'=' * 50}
CURRENT WEATHER
{'=' * 50}

{_fmt_weather(context.get('weather', {}))}

{'=' * 50}
MARKET INFORMATION
{'=' * 50}

{_fmt_market(context.get('market', []))}

{'=' * 50}
ACTIVE DISEASE ALERTS
{'=' * 50}

{_fmt_disease(context.get('disease', []))}

{'=' * 50}
GRAPHRAG KNOWLEDGE (ADVISORIES)
{'=' * 50}

{_fmt_advisories(context.get('advisories', []))}

{'=' * 50}
LATEST AGRICULTURAL NEWS
{'=' * 50}

{_fmt_news(context.get('news', []))}

{'=' * 50}
RECENT FARM HISTORY
{'=' * 50}

{_fmt_history(context.get('history'))}

{'=' * 50}
TODAY'S PRIORITY ACTIONS
{'=' * 50}

{_fmt_actions(context.get('actions', []))}

{'=' * 50}
TODAY'S TASKS
{'=' * 50}

{_fmt_tasks(context.get('tasks', []))}

{'=' * 50}
TODAY'S SCHEDULE
{'=' * 50}

{_fmt_schedule(context.get('schedule', []))}

{'=' * 50}
FARMER QUESTION
{'=' * 50}

{question}

{'=' * 50}
INSTRUCTIONS
{'=' * 50}

1.  Answer as a professional agricultural advisor.
2.  Use Crop Stage Guidance FIRST.
3.  Use GraphRAG advisories to support your answer.
4.  Consider Recent Farm History before making recommendations.
5.  Explain WHY your recommendation matters.
6.  Mention weather if it affects today's activities.
7.  Mention disease risks if relevant.
8.  Mention market prices when useful.
9.  Reference planned actions or scheduled tasks when appropriate.
10. Do NOT invent information absent from the context.
11. If information is unavailable, clearly state that.
12. Keep the response concise, practical, and farmer-friendly.
"""
