"""
Assistant Service

Pipeline:

Farmer Builder
      ↓
Brain
      ↓
Planner
      ↓
Context Manager
      ↓
Prompt Builder
      ↓
LLM
"""

from fastapi import HTTPException

from farm_state.farmer_builder import build_farmer_state
from agent.brain import run_brain

from agent.services.planner_service import PlannerService
from agent.services.memory_service import MemoryService

from agent.copilot.context_manager import ContextManager
from agent.copilot.assistant_engine import AssistantEngine

from agent.llm.featherless_llm import FeatherlessLLM


class AssistantService:

    def __init__(self):

        self.planner = PlannerService()
        self.memory = MemoryService()
        self.context_manager = ContextManager()

        self.llm = FeatherlessLLM()
        self.engine = AssistantEngine(self.llm)

    def chat(self, farmer_id: int, message: str):

        # -----------------------------------
        # Farmer State
        # -----------------------------------
        farmer = build_farmer_state(farmer_id)

        if not farmer:
            raise HTTPException(
                status_code=404,
                detail="Farmer not found",
            )

        # -----------------------------------
        # Brain (analysis layer)
        # -----------------------------------
        brain = run_brain(farmer)

        # -----------------------------------
        # Planner (action layer)
        # -----------------------------------
        planner = self.planner.create_plan(brain)

        # -----------------------------------
        # Context Builder
        # -----------------------------------
        context = self.context_manager.build(
            message=message,
            brain=brain,
            planner=planner,
            task_output=planner,
            schedule_output=planner,
        )

        # -----------------------------------
        # LLM Response
        # -----------------------------------
        reply = self.engine.chat(
            message=message,
            context=context,
        )

        # -----------------------------------
        # Response
        # -----------------------------------
        return {
            "status": "success",
            "reply": reply,
            "planner": planner,
            "memory": context.get("memory"),
            "urgent_crop": brain.get("urgent_crop"),
            "urgent_farm": brain.get("urgent_farm"),
        }