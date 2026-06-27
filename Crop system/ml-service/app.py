# ==============================
# ml-service/app.py
# FastAPI ML Service for Shamba Smart
# ==============================

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
import numpy as np
from geopy.geocoders import Nominatim

from services.optimal_conditions_lookup import analyze_crop_stage 
from services.hybrid_system import hybrid_recommendation


app = FastAPI(title="Shamba Smart ML API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class InputData(BaseModel):
    location: str | None = None
    soil_type: str
    soil_ph: float
    temperature: float
    rainfall: float
    humidity: float
    altitude: float


class LocationInput(BaseModel):
    location: str


class ConditionInput(BaseModel):
    crop_name: str
    variety: str = "standard"
    soil_type: str = "loamy"
    days_after_planting: int


@app.get("/")
def home():
    return {
        "status": "success",
        "message": "Shamba Smart ML API is running",
    }


def get_coordinates(location_name: str):
    geolocator = Nominatim(user_agent="shamba_smart_crop_app")
    location = geolocator.geocode(location_name)

    if not location:
        raise ValueError("Location not found")

    return location.latitude, location.longitude


def get_weather(lat: float, lon: float):
    """
    Gets current temperature, current/near humidity,
    and today's rainfall/precipitation.
    """
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        "&current_weather=true"
        "&hourly=relativehumidity_2m,precipitation"
        "&daily=precipitation_sum"
        "&forecast_days=1"
        "&timezone=auto"
    )

    response = requests.get(url, timeout=15)
    response.raise_for_status()

    data = response.json()

    current_weather = data.get("current_weather", {})
    temperature = float(current_weather.get("temperature", 24.0))

    humidity_values = data.get("hourly", {}).get("relativehumidity_2m", [])
    precipitation_hourly = data.get("hourly", {}).get("precipitation", [])

    humidity = (
        float(np.mean(humidity_values[:12]))
        if humidity_values
        else 70.0
    )

    daily_rainfall_values = data.get("daily", {}).get("precipitation_sum", [])

    if daily_rainfall_values:
        rainfall = float(daily_rainfall_values[0])
    elif precipitation_hourly:
        rainfall = float(sum(precipitation_hourly[:24]))
    else:
        rainfall = 0.0

    return {
        "temperature": round(temperature, 1),
        "humidity": round(humidity, 1),
        "rainfall": round(rainfall, 1),
    }


def get_altitude(lat: float, lon: float):
    url = (
        "https://api.open-meteo.com/v1/elevation"
        f"?latitude={lat}&longitude={lon}"
    )

    response = requests.get(url, timeout=15)
    response.raise_for_status()

    data = response.json()

    return float(data["elevation"][0])


@app.post("/auto-fill")
def auto_fill(data: LocationInput):
    try:
        latitude, longitude = get_coordinates(data.location)

        weather = get_weather(latitude, longitude)
        altitude = get_altitude(latitude, longitude)

        return {
            "status": "success",
            "data": {
                "location": data.location,
                "latitude": latitude,
                "longitude": longitude,
                "temperature": weather["temperature"],
                "humidity": weather["humidity"],
                "rainfall": weather["rainfall"],
                "altitude": altitude,
            },
        }

    except Exception as error:
        return {
            "status": "error",
            "message": str(error),
        }


@app.post("/predict")
def predict(data: InputData):
    try:
        user_input = {
            "soil_type": data.soil_type,
            "soil_ph": float(data.soil_ph),
            "temperature": float(data.temperature),
            "rainfall": float(data.rainfall),
            "humidity": float(data.humidity),
            "altitude": float(data.altitude),
        }

        results = hybrid_recommendation(user_input, top_n=10)

        return {
            "status": "success",
            "data": results,
        }

    except Exception as error:
        return {
            "status": "error",
            "message": str(error),
        }


@app.post("/conditions")
def get_conditions(data: ConditionInput):
    try:
        result = analyze_crop_stage(
            crop_name=data.crop_name,
            variety=data.variety,
            soil_type=data.soil_type,
            days_after_planting=data.days_after_planting,
        )

        return result

    except Exception as error:
        return {
            "success": False,
            "message": str(error),
        }