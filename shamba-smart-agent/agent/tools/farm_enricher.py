from agent.tools.weather_tool import (
    enrich_weather,
)

from agent.tools.agro_zone_tool import (
    detect_agro_zone,
)


def enrich_farm(farm_state):
    """
    Enrich a farm with external data
    before analysis.
    """

    farm_state = enrich_weather(
        farm_state
    )

    rainfall = float(
        farm_state.weather.rainfall
        or 0
    )

    altitude = float(
        farm_state.weather.altitude
        or 0
    )

    farm_state.agro_zone = (
        detect_agro_zone(
            altitude,
            rainfall,
        )
    )

    return farm_state