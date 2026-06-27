# agent/fetchers/weather_fetcher.py

import os
import requests

from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("WEATHER_API_KEY")

LOCATION_MAPPING = {
    "kirinyaga": "Kerugoya",
    "kiambu": "Kiambu",
    "nyeri": "Nyeri",
    "nakuru": "Nakuru",
    "muranga": "Murang'a",
    "embu": "Embu",
    "meru": "Meru",
    "machakos": "Machakos",
}


def fetch_weather(location="Nairobi"):

    if not API_KEY:
        print("WEATHER_API_KEY missing")
        return None

    mapped_location = LOCATION_MAPPING.get(
        location.lower(),
        location,
    )

    url = (
        "http://api.weatherapi.com/v1/forecast.json"
    )

    params = {
        "key": API_KEY,
        "q": f"{mapped_location}, Kenya",
        "days": 3,
        "aqi": "no",
        "alerts": "yes",
    }

    try:

        response = requests.get(
            url,
            params=params,
            timeout=20,
        )

        response.raise_for_status()

        data = response.json()

        current = data["current"]

        return {
            "location": mapped_location,
            "temperature": current["temp_c"],
            "humidity": current["humidity"],
            "condition": current["condition"]["text"],
            "wind_kph": current["wind_kph"],
        }

    except Exception as e:

        print(
            f"Weather fetch error: {e}"
        )

        return None