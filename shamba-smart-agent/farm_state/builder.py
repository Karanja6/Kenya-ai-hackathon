from farm_state.schema import (
    FarmState,
    SoilState,
    WeatherState,
)


def build_farm_state(
    farm_name="Demo Farm",
    farm_id=None,
    size_acres=None,
    location=None,
    soil_type=None,
    soil_ph=None,
    temperature=None,
    rainfall=None,
    humidity=None,
    altitude=None,
):
    return FarmState(
        farm_id=farm_id,
        farm_name=farm_name,
        size_acres=size_acres,
        location=location,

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