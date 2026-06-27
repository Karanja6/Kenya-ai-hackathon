from farm_state.builder import (
    build_farm_state
)

from farm_state.weather_enricher import (
    enrich_weather
)

farm = build_farm_state(
    farm_name="North Farm",
    location="Nakuru"
)

farm = enrich_weather(farm)

print(farm.weather)