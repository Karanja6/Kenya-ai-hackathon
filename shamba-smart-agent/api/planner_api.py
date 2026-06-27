from fastapi import APIRouter, HTTPException
from farm_state.builder import build_farm_state
from farm_state.farmer_builder import build_farmer_state
from agent.brain import run_brain
from agent.Planner.daily_planner import create_daily_plan

router = APIRouter(
    prefix="/planner",
    tags=["Planner"],
)


@router.get("/{farmer_id}")
def get_daily_plan(farmer_id: int):
    """
    Build the complete farmer state,
    run the Brain,
    then enrich it with the Planner.

    Returns the exact data structure consumed
    by the dashboard and assistant.
    """

    try:
        # ------------------------------------------
        # Build FarmerState
        # ------------------------------------------

        farmer_state = build_farmer_state(
            farmer_id=farmer_id
        )

        # ------------------------------------------
        # Run Brain
        # ------------------------------------------

        brain_output = run_brain(
            farmer_state
        )

        # ------------------------------------------
        # Run Planner
        # ------------------------------------------

        planner_output = create_daily_plan(
            brain_output
        )

        return planner_output

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )