"""
Planner Service

Runs the Brain output through the Planner.

This becomes the single entry point for
creating enriched action cards.
"""

from agent.Planner.daily_planner import create_daily_plan


class PlannerService:

    def create_plan(self, brain_output):
        """
        Convert Brain output into planner actions.
        """

        return create_daily_plan(brain_output)