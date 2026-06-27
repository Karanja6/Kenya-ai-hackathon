"""
Memory Service

Centralizes retrieval of historical crop memory.

This keeps the Planner and Assistant independent
from the memory implementation.
"""

from agent.memory.memory_retriever import MemoryRetriever

class MemoryService:

    def __init__(self):

        self.memory = MemoryRetriever()

    def get_crop_summary(self, crop_id):

        if not crop_id:
            return ""

        try:

            return self.memory.build_history_summary(
                crop_id
            )

        except Exception as e:

            print(f"MEMORY ERROR: {e}")

            return ""

    def build_memory_context(self, actions):

        context = {}

        for action in actions:

            crop_id = action.get("crop_id")

            if not crop_id:
                continue

            context[crop_id] = {

                "crop": action.get("crop"),

                "farm": action.get("farm"),

                "summary": self.get_crop_summary(
                    crop_id
                ),

            }

        return context