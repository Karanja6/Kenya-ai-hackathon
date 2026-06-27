from farm_state.builder import build_farm_state

from farm_state.crop_builder import (
    build_crop,
    add_crop,
)

farm = build_farm_state(
    farm_name="North Farm",
    size_acres=12,
    location="Nakuru",
)

maize = build_crop(
    crop_name="maize",
    variety="sweet",
    acreage=5,
    days_after_planting=25,
)

beans = build_crop(
    crop_name="beans",
    acreage=3,
    days_after_planting=12,
)

tomatoes = build_crop(
    crop_name="tomato",
    acreage=4,
    days_after_planting=40,
)

add_crop(farm, maize)
add_crop(farm, beans)
add_crop(farm, tomatoes)

print(farm)