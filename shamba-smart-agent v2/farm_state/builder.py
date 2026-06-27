"""
Farm Builder

Helper functions to construct FarmState objects.
"""

from farm_state.schema import FarmState, SoilState, WeatherState


def build_farm_state(
    farm_name: str = "Demo Farm",
    farm_id: str | None = None,
    location: str = "Nairobi",
    size_acres: float | None = None,
    soil_type: str | None = "loamy",
    soil_ph: float | None = None,
    temperature: float | None = None,
    rainfall: float | None = None,
    humidity: float | None = None,
    altitude: float | None = None,
) -> FarmState:
    """
    Construct a FarmState with soil and weather defaults.
    """
    return FarmState(
        farm_id=farm_id,
        farm_name=farm_name,
        location=location,
        size_acres=size_acres,
        soil=SoilState(
            soil_type=soil_type,
            soil_ph=soil_ph,
        ),
        weather=WeatherState(
            temperature=temperature,
            rainfall=rainfall,
            humidity=humidity,
            altitude=altitude,
        ),
    )
