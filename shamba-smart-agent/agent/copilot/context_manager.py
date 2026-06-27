"""
Farm Copilot Context Manager

Responsible for assembling the context that will be
sent to the LLM.

The Context Manager DOES NOT perform reasoning.

It simply organises Brain, Planner, Memory and
farmer-specific information into a structured object
for the Prompt Builder.
"""

from typing import Dict, Any

from agent.memory.memory_retriever import MemoryRetriever


class ContextManager:
    """
    Builds the complete conversational context.

    Responsibilities

    - Preserve Brain output
    - Preserve Planner output
    - Build crop history for every crop
    - Expose tasks and schedule
    - Prepare data for Prompt Builder

    It does NOT call the LLM.
    """

    def __init__(self):

        self.memory = MemoryRetriever()

    def _build_memory(self, planner: Dict[str, Any]) -> Dict[str, Any]:
        """
        Retrieve memory for every crop appearing
        in today's planner.
        """

        actions = planner.get("actions", [])

        crop_history = {}

        visited = set()

        for action in actions:

            crop_id = action.get("crop_id")

            if not crop_id:
                continue

            if crop_id in visited:
                continue

            visited.add(crop_id)

            try:

                summary = self.memory.build_history_summary(
                    crop_id
                )

            except Exception as e:

                print(
                    f"Memory retrieval failed for crop {crop_id}: {e}"
                )

                summary = "No previous farm history available."

            crop_history[crop_id] = {

                "crop_id": crop_id,

                "crop": action.get("crop"),

                "farm": action.get("farm"),

                "summary": summary,
            }

        return crop_history

    def build(
        self,
        message: str,
        brain: Dict[str, Any],
        planner: Dict[str, Any],
        task_output: Dict[str, Any],
        schedule_output: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Build the full context.

        This context is later filtered (if necessary)
        by the Prompt Builder before sending to the LLM.
        """

        memory = self._build_memory(planner)

        return {

            # ---------------------------------
            # User Question
            # ---------------------------------

            "message": message,

            # ---------------------------------
            # Brain Output
            # ---------------------------------

            "brain": {

                "urgent_crop": brain.get("urgent_crop"),

                "urgent_farm": brain.get("urgent_farm"),

                "farm_rankings": brain.get(
                    "farm_rankings",
                    [],
                ),

            },

            # ---------------------------------
            # Planner
            # ---------------------------------

            "planner": planner,

            # ---------------------------------
            # Memory
            # ---------------------------------

            "memory": memory,

            # ---------------------------------
            # Tasks
            # ---------------------------------

            "tasks": task_output.get(
                "tasks",
                [],
            ),

            # ---------------------------------
            # Schedule
            # ---------------------------------

            "schedule": schedule_output.get(
                "schedule",
                [],
            ),

        }