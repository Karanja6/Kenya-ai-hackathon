import os
import requests

from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("WEATHER_API_KEY")

COUNTY_MAPPING = {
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


def fetch_weather(location="Nairobi"):

    if not API_KEY:
        print("WEATHER_API_KEY missing")
        return None

    location = COUNTY_MAPPING.get(
        location.lower(),
        location,
    )

    url = (
        "http://api.weatherapi.com/v1/forecast.json"
    )

    params = {
        "key": API_KEY,
        "q": location,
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
            "location":
                data["location"]["name"],

            "temperature":
                current["temp_c"],

            "humidity":
                current["humidity"],

            "condition":
                current["condition"]["text"],

            "wind_kph":
                current["wind_kph"],

            "rainfall":
                current["precip_mm"],

            "chance_of_rain":
                current.get(
                    "chance_of_rain",
                    0,
                ),
        }

    except Exception as e:

        print(
            f"Weather fetch error: {e}"
        )

        return None