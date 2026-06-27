from farm_state.farmer_builder import (
    build_farmer_state,
    add_farm_to_farmer,
)

from farm_state.builder import (
    build_farm_state,
)

from farm_state.crop_builder import (
    add_crop_to_farm,
)

from agent.brain import run_brain
from agent.planner import create_daily_plan

from pprint import pprint


# ==========================
# Farmer
# ==========================

farmer = build_farmer_state(
    farmer_id="farmer_001"
)

# ==========================
# Farm
# ==========================

farm = build_farm_state(
    farm_name="North Farm",
    location="Nakuru",
    rainfall=5,
    temperature=24,
    humidity=60,
    soil_type="loamy",
)

# ==========================
# Crops
# ==========================

add_crop_to_farm(
    farm,
    crop_name="maize",
    variety="sweet",
    acreage=5,
    days_after_planting=25,
)

add_crop_to_farm(
    farm,
    crop_name="beans",
    variety="standard",
    acreage=3,
    days_after_planting=15,
)

# ==========================
# Attach Farm
# ==========================

add_farm_to_farmer(
    farmer,
    farm,
)

# ==========================
# Run Brain
# ==========================

brain_output = run_brain(
    farmer
)

print("\nBRAIN OUTPUT\n")
pprint(brain_output)

# ==========================
# Run Planner
# ==========================

plan = create_daily_plan(
    brain_output
)

print("\nPLANNER OUTPUT\n")
pprint(plan)