from farm_state.builder import build_farm_state

from farm_state.crop_builder import (
    add_crop_to_farm,
)

from agent.tools.farm_analyzer import (
    analyze_farm,
)

farm = build_farm_state(
    farm_name="North Farm",
    location="Nakuru",
    soil_type="sandy",
    soil_ph=6.5,
    rainfall=10,
)

add_crop_to_farm(
    farm,
    crop_name="maize",
    variety="sweet",
    acreage=5,
    days_after_planting=25,
)

results = analyze_farm(farm)

print(results)