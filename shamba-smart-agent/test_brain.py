from farm_state.builder import build_farm_state
from farm_state.farmer_builder import (
    build_farmer_state,
    add_farm
    
)

from agent.brain import run_brain


farmer = build_farmer_state("farmer_001")

farm1 = build_farm_state(
    farm_name="North Farm",
    location="Nakuru",
    soil_type="sandy",
    rainfall=20,
    humidity=60,
    temperature=24,
    altitude=1800,
    crop_name="maize",
    variety="sweet",
    days_after_planting=25,
)

farm2 = build_farm_state(
    farm_name="River Farm",
    location="Naivasha",
    soil_type="sandy",
    rainfall=10,
    humidity=55,
    temperature=26,
    altitude=1700,
    crop_name="maize",
    variety="sweet",
    days_after_planting=15,
)

add_farm(farmer, farm1)
add_farm(farmer, farm2)

results = run_brain(farmer)

print(results)   # FIXED (it is NOT iterable)