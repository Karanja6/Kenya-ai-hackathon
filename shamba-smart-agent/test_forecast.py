# test_forecast.py

from farm_state.builder import (
    build_farm_state,
)

from agent.tools.forecast_engine import (
    analyze_forecast,
)

farm = build_farm_state(
    farm_name="North Farm",
    location="Nakuru",
)

farm.latitude = -0.3031
farm.longitude = 36.0800

result = analyze_forecast(
    farm
)

from pprint import pprint

pprint(result)