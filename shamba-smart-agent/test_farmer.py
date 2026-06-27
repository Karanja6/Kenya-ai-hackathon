from farm_state.builder import build_farm_state
from farm_state.farmer_builder import (
    build_farmer_state,
    add_farm,
)

farmer = build_farmer_state(
    farmer_id="farmer_001"
)

farm1 = build_farm_state(
    farm_name="North Farm",
    location="Nakuru",
    crop_name="maize",
    days_after_planting=25,
)

farm2 = build_farm_state(
    farm_name="River Farm",
    location="Naivasha",
    crop_name="tomato",
    days_after_planting=40,
)

add_farm(farmer, farm1)
add_farm(farmer, farm2)

print(farmer)