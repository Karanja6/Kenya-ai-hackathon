# test_enricher.py
from farm_state.builder import build_farm_state

from agent.tools.farm_enricher import (
    enrich_farm,
)

farm = build_farm_state(
    farm_name="North Farm",
    location="Nakuru",
)

farm = enrich_farm(farm)

print("ZONE:", farm.agro_zone)

print("TEMP:", farm.weather.temperature)

print("RAIN:", farm.weather.rainfall)

print("ALT:", farm.weather.altitude)

print("LAT:", farm.latitude)

print("LON:", farm.longitude)