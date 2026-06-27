"""
Memory Retriever

Fetches historical crop activities and stage history
from the Shamba Smart backend REST API and converts
them into a human-readable LLM context summary.
"""

from __future__ import annotations

from typing import Any
import requests

BASE_URL = "http://localhost:5000/api"

_FERTILIZER_KEYWORDS = {"fert", "nitrogen", "dap", "urea", "topdress", "can "}
_SPRAY_KEYWORDS = {"spray", "fungicide", "pesticide", "herbicide", "insecticide"}
_IRRIGATION_KEYWORDS = {"irrig", "water"}


def _match(name: str, keywords: set[str]) -> bool:
    name_lower = name.lower()
    return any(kw in name_lower for kw in keywords)


class MemoryRetriever:
    """Reads historical crop information from the backend."""

    def __init__(self, base_url: str = BASE_URL) -> None:
        self.activities_url = f"{base_url}/activities"
        self.stage_history_url = f"{base_url}/stage-history"

    # ─────────────────────────────────────────────────
    # Raw fetchers
    # ─────────────────────────────────────────────────

    def get_recent_activities(self, crop_id: str | int) -> list[dict]:
        try:
            resp = requests.get(f"{self.activities_url}/{crop_id}", timeout=10)
            resp.raise_for_status()
            return resp.json().get("activities", [])
        except Exception as exc:
            print(f"[memory_retriever] Activity fetch error: {exc}")
            return []

    def get_stage_history(self, crop_id: str | int) -> list[dict]:
        try:
            resp = requests.get(f"{self.stage_history_url}/{crop_id}", timeout=10)
            resp.raise_for_status()
            return resp.json().get("history", [])
        except Exception as exc:
            print(f"[memory_retriever] Stage history error: {exc}")
            return []

    # ─────────────────────────────────────────────────
    # Convenience lookups
    # ─────────────────────────────────────────────────

    def get_last_irrigation(self, crop_id: str | int) -> dict | None:
        for a in self.get_recent_activities(crop_id):
            if _match(a.get("name", ""), _IRRIGATION_KEYWORDS):
                return a
        return None

    def get_last_fertilizer(self, crop_id: str | int) -> dict | None:
        for a in self.get_recent_activities(crop_id):
            if _match(a.get("name", ""), _FERTILIZER_KEYWORDS):
                return a
        return None

    def get_last_spray(self, crop_id: str | int) -> dict | None:
        for a in self.get_recent_activities(crop_id):
            if _match(a.get("name", ""), _SPRAY_KEYWORDS):
                return a
        return None

    # ─────────────────────────────────────────────────
    # Summary builder
    # ─────────────────────────────────────────────────

    def build_history_summary(self, crop_id: str | int) -> str:
        """
        Return a bullet-point farm history summary
        ready to be inserted into an LLM prompt.
        """
        lines: list[str] = []
        activities = self.get_recent_activities(crop_id)

        irrigation = fertilizer = spray = None

        for activity in activities:
            name = activity.get("name", "")
            if irrigation is None and _match(name, _IRRIGATION_KEYWORDS):
                irrigation = activity
            if fertilizer is None and _match(name, _FERTILIZER_KEYWORDS):
                fertilizer = activity
            if spray is None and _match(name, _SPRAY_KEYWORDS):
                spray = activity

        if irrigation:
            lines.append(
                f"• Irrigated on {irrigation.get('scheduled')} "
                f"({irrigation.get('status', 'completed')})."
            )
        if fertilizer:
            lines.append(
                f"• {fertilizer.get('name')} applied on "
                f"{fertilizer.get('scheduled')}."
            )
        if spray:
            lines.append(
                f"• {spray.get('name')} completed on "
                f"{spray.get('scheduled')}."
            )

        # Additional recent activities (skip already-listed ones)
        listed_ids = {
            a.get("id")
            for a in [irrigation, fertilizer, spray]
            if a is not None
        }
        for activity in activities[:5]:
            if activity.get("id") in listed_ids:
                continue
            lines.append(
                f"• {activity.get('name')} "
                f"({activity.get('status', 'pending')}) "
                f"on {activity.get('scheduled')}."
            )

        # Stage history
        stages = self.get_stage_history(crop_id)
        if stages:
            latest = stages[0]
            lines.append(
                f"• Entered {latest.get('stage')} stage on "
                f"{latest.get('started_on')}."
            )
            if latest.get("days_in_stage") is not None:
                lines.append(
                    f"• {latest.get('days_in_stage')} days in the "
                    f"{latest.get('stage')} stage."
                )

        if not lines:
            return "No previous farm history available."

        return "\n".join(lines)
