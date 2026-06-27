"""
Memory Retriever

Reads historical crop information from the
Shamba Smart backend and converts it into
LLM-friendly context.
"""

from typing import List, Dict, Any
import requests
import os
from dotenv import load_dotenv 
# ==========================================================
# Backend API
# ==========================================================

BASE_URL = os.getenv(
    "BACKEND_API_URL",
    "http://localhost:5000/api"
)


class MemoryRetriever:
    """
    Retrieves crop history from the backend.
    """

    def __init__(self):
        self.activities_url = f"{BASE_URL}/activities"
        self.stage_history_url = f"{BASE_URL}/stage-history"

    # ======================================================
    # Activity History
    # ======================================================

    def get_recent_activities(
        self,
        crop_id: int,
    ) -> List[Dict[str, Any]]:

        try:

            response = requests.get(
                f"{self.activities_url}/{crop_id}/history",
                timeout=10,
            )

            response.raise_for_status()

            return response.json().get(
                "activities",
                [],
            )

        except Exception as e:

            print(f"ACTIVITY ERROR: {e}")

            return []

    # ======================================================
    # Last Irrigation
    # ======================================================

    def get_last_irrigation(
        self,
        crop_id: int,
    ):

        keywords = [
            "irrig",
        ]

        for activity in self.get_recent_activities(crop_id):

            name = activity.get(
                "name",
                "",
            ).lower()

            if any(
                word in name
                for word in keywords
            ):
                return activity

        return None

    # ======================================================
    # Last Fertilizer
    # ======================================================

    def get_last_fertilizer(
        self,
        crop_id: int,
    ):

        keywords = [
            "fert",
            "nitrogen",
            "dap",
            "can",
            "urea",
            "topdress",
            "top dressing",
        ]

        for activity in self.get_recent_activities(crop_id):

            name = activity.get(
                "name",
                "",
            ).lower()

            if any(
                word in name
                for word in keywords
            ):
                return activity

        return None

    # ======================================================
    # Last Spray
    # ======================================================

    def get_last_spray(
        self,
        crop_id: int,
    ):

        keywords = [
            "spray",
            "fungicide",
            "pesticide",
            "herbicide",
            "insecticide",
        ]

        for activity in self.get_recent_activities(crop_id):

            name = activity.get(
                "name",
                "",
            ).lower()

            if any(
                word in name
                for word in keywords
            ):
                return activity

        return None

    # ======================================================
    # Complete Activity History
    # ======================================================

    def get_crop_history(
        self,
        crop_id: int,
    ):

        activities = self.get_recent_activities(crop_id)

        return sorted(
            activities,
            key=lambda x: x.get(
                "scheduled",
                "",
            ),
            reverse=True,
        )

    # ======================================================
    # Stage History
    # ======================================================

    def get_stage_history(
        self,
        crop_id: int,
    ):

        try:

            response = requests.get(
                f"{self.stage_history_url}/{crop_id}",
                timeout=10,
            )

            response.raise_for_status()

            return response.json().get(
                "history",
                [],
            )

        except Exception as e:

            print(f"STAGE HISTORY ERROR: {e}")

            return []

    # ======================================================
    # History Summary for the LLM
    # ======================================================

    def build_history_summary(
        self,
        crop_id: int,
    ) -> str:

        lines = []

        # ----------------------------------
        # Load activities once
        # ----------------------------------

        activities = self.get_recent_activities(crop_id)

        irrigation = None
        fertilizer = None
        spray = None

        # ----------------------------------
        # Detect important operations
        # ----------------------------------

        for activity in activities:

            name = activity.get(
                "name",
                "",
            ).lower()

            if (
                irrigation is None
                and "irrig" in name
            ):
                irrigation = activity

            if (
                fertilizer is None
                and any(
                    word in name
                    for word in [
                        "fert",
                        "nitrogen",
                        "dap",
                        "urea",
                        "topdress",
                    ]
                )
            ):
                fertilizer = activity

            if (
                spray is None
                and any(
                    word in name
                    for word in [
                        "spray",
                        "fungicide",
                        "pesticide",
                        "herbicide",
                    ]
                )
            ):
                spray = activity

        # ----------------------------------
        # Important events
        # ----------------------------------

        if irrigation:

            lines.append(
                f"• Irrigated on {irrigation.get('scheduled')} ({irrigation.get('status')})."
            )

        if fertilizer:

            lines.append(
                f"• {fertilizer.get('name')} applied on {fertilizer.get('scheduled')}."
            )

        if spray:

            lines.append(
                f"• {spray.get('name')} completed on {spray.get('scheduled')}."
            )

        # ----------------------------------
        # Other recent activities
        # ----------------------------------

        for activity in activities[:3]:

            if irrigation and activity.get("id") == irrigation.get("id"):
                continue

            if fertilizer and activity.get("id") == fertilizer.get("id"):
                continue

            if spray and activity.get("id") == spray.get("id"):
                continue

            lines.append(
                f"• {activity.get('name')} ({activity.get('status')}) on {activity.get('scheduled')}."
            )

        # ----------------------------------
        # Stage History
        # ----------------------------------

        stages = self.get_stage_history(crop_id)

        if stages:

            latest = stages[0]

            lines.append(
                f"• Crop entered {latest.get('stage')} stage on {latest.get('started_on')}."
            )

            if latest.get("days_in_stage") is not None:

                lines.append(
                    f"• Crop has spent {latest.get('days_in_stage')} days in the {latest.get('stage')} stage."
                )

        if not lines:

            return "No previous farm history available."

        return "\n".join(lines)