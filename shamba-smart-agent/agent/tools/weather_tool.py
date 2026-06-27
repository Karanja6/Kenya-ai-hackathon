import requests
import numpy as np
from geopy.geocoders import Nominatim


def get_coordinates(
    location_name,
):
    geolocator = Nominatim(
        user_agent="shamba_smart_agent"
    )

    try:

        location = geolocator.geocode(
            location_name,
            timeout=10,
        )

        if not location:
            raise ValueError(
                f"Location not found: {location_name}"
            )

        return (
            location.latitude,
            location.longitude,
        )

    except Exception as e:

        raise ValueError(
            f"Failed to geocode "
            f"{location_name}: {e}"
        )

def get_weather(location_name):
    """
    Fetch weather + elevation from Open Meteo.
    """

    lat, lon = get_coordinates(
        location_name
    )

    # ==========================
    # Weather
    # ==========================

    weather_url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}"
        f"&longitude={lon}"
        "&current_weather=true"
        "&hourly=relativehumidity_2m,precipitation"
        "&daily=precipitation_sum"
        "&forecast_days=1"
        "&timezone=auto"
    )

    response = requests.get(
        weather_url,
        timeout=15,
    )

    response.raise_for_status()

    data = response.json()

    current_weather = data.get(
        "current_weather",
        {}
    )

    temperature = float(
        current_weather.get(
            "temperature",
            24,
        )
    )

    humidity_values = (
        data.get(
            "hourly",
            {}
        ).get(
            "relativehumidity_2m",
            []
        )
    )

    humidity = (
        float(
            np.mean(
                humidity_values[:12]
            )
        )
        if humidity_values
        else 70
    )

    rainfall = (
        data.get(
            "daily",
            {}
        ).get(
            "precipitation_sum",
            [0]
        )[0]
    )

    # ==========================
    # Elevation
    # ==========================

    elevation_url = (
        "https://api.open-meteo.com/v1/elevation"
        f"?latitude={lat}"
        f"&longitude={lon}"
    )

    elevation_response = requests.get(
        elevation_url,
        timeout=15,
    )

    elevation_response.raise_for_status()

    elevation_data = (
        elevation_response.json()
    )

    altitude = float(
        elevation_data.get(
            "elevation",
            [0]
        )[0]
    )

    return {
        "temperature": round(
            temperature,
            1,
        ),

        "humidity": round(
            humidity,
            1,
        ),

        "rainfall": round(
            rainfall,
            1,
        ),

        "altitude": round(
            altitude,
            1,
        ),

        "latitude": lat,

        "longitude": lon,
    }


def enrich_weather(farm_state):

    if (
        farm_state.latitude
        and farm_state.longitude
    ):

        lat = farm_state.latitude
        lon = farm_state.longitude

    else:

        lat, lon = get_coordinates(
            farm_state.location
        )
    """
    Populate FarmState weather
    from Open Meteo.
    """

    if not farm_state.location:
        return farm_state

    weather = get_weather(
        farm_state.location
    )

    farm_state.weather.temperature = (
        weather["temperature"]
    )

    farm_state.weather.rainfall = (
        weather["rainfall"]
    )

    farm_state.weather.humidity = (
        weather["humidity"]
    )

    farm_state.weather.altitude = (
        weather["altitude"]
    )

    farm_state.latitude = (
        weather["latitude"]
    )

    farm_state.longitude = (
        weather["longitude"]
    )

    return farm_state