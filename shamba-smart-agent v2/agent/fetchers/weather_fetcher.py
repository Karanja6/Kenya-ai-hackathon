"""
Weather Fetcher

Fetches current weather from WeatherAPI.
Falls back to safe defaults if the API key
is missing or the call fails.
"""

from __future__ import annotations

import os
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY: str | None = os.getenv("WEATHER_API_KEY")

COUNTY_MAPPING: dict[str, str] = {
    "kirinyaga": "Kerugoya",
    "kiambu": "Kikuyu",
    "nyeri": "Nyeri",
    "muranga": "Murang'a",
    "embu": "Embu",
    "meru": "Meru",
    "nakuru": "Nakuru",
    "machakos": "Machakos",
    "kajiado": "Kajiado",
    "uasin gishu": "Eldoret",
    "trans nzoia": "Kitale",
    "kisumu": "Kisumu",
    "mombasa": "Mombasa",
}

_FALLBACK = {
    "location": "Unknown",
    "temperature": 24.0,
    "humidity": 65.0,
    "condition": "Partly Cloudy",
    "wind_kph": 10.0,
    "rainfall": 0.0,
    "chance_of_rain": 20,
}


def fetch_weather(location: str = "Nairobi") -> dict:
    """
    Return current weather for *location*.
    Returns a fallback dict when the API is unavailable.
    """
    if not API_KEY:
        print("[weather_fetcher] WEATHER_API_KEY not set — using fallback.")
        return {**_FALLBACK, "location": location}

    mapped = COUNTY_MAPPING.get(location.lower(), location)

    try:
        response = requests.get(
            "http://api.weatherapi.com/v1/forecast.json",
            params={
                "key": API_KEY,
                "q": mapped,
                "days": 3,
                "aqi": "no",
                "alerts": "yes",
            },
            timeout=20,
        )
        response.raise_for_status()
        data = response.json()
        current = data["current"]

        # chance_of_rain lives on forecast day 0
        chance_of_rain = 0
        try:
            chance_of_rain = (
                data["forecast"]["forecastday"][0]
                ["day"]["daily_chance_of_rain"]
            )
        except (KeyError, IndexError):
            pass

        return {
            "location": data["location"]["name"],
            "temperature": float(current["temp_c"]),
            "humidity": float(current["humidity"]),
            "condition": current["condition"]["text"],
            "wind_kph": float(current["wind_kph"]),
            "rainfall": float(current["precip_mm"]),
            "chance_of_rain": int(chance_of_rain),
        }

    except Exception as exc:
        print(f"[weather_fetcher] Error: {exc} — using fallback.")
        return {**_FALLBACK, "location": location}
