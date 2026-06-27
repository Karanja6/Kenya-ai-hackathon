"""
Forecast Engine

Retrieves a 7-day forecast from Open-Meteo
and converts it into actionable risk scores.
"""

from __future__ import annotations

import requests

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


# ============================================================
# Fetch Forecast
# ============================================================

def get_forecast(
    latitude: float,
    longitude: float,
    days: int = 7,
) -> dict:
    """
    Fetch raw forecast JSON from Open-Meteo.
    """

    url = (
        f"{OPEN_METEO_URL}"
        f"?latitude={latitude}"
        f"&longitude={longitude}"
        "&daily="
        "temperature_2m_max,"
        "temperature_2m_min,"
        "precipitation_sum"
        f"&forecast_days={days}"
        "&timezone=auto"
    )

    response = requests.get(
        url,
        timeout=15,
    )

    response.raise_for_status()

    return response.json()


# ============================================================
# Risk Calculator
# ============================================================

def calculate_forecast_risks(
    forecast: dict,
) -> dict:
    """
    Convert forecast into planner-friendly risks.
    """

    daily = forecast.get("daily", {})

    rainfall = [
        float(v)
        for v in daily.get("precipitation_sum", [])
        if v is not None
    ]

    max_temps = [
        float(v)
        for v in daily.get("temperature_2m_max", [])
        if v is not None
    ]

    total_rain = sum(rainfall) if rainfall else 0.0

    avg_temp = (
        sum(max_temps) / len(max_temps)
        if max_temps
        else 25.0
    )

    drought_risk = 0.0
    flood_risk = 0.0
    fungal_risk = 0.0
    heat_stress_risk = 0.0

    alerts = []

    # ----------------------------
    # Drought
    # ----------------------------

    if total_rain < 10:
        drought_risk = 0.9
        alerts.append(
            "High drought risk in the next 7 days"
        )

    elif total_rain < 25:
        drought_risk = 0.5

    # ----------------------------
    # Flood
    # ----------------------------

    if total_rain > 100:
        flood_risk = 0.9
        alerts.append(
            "Flooding possible this week"
        )

    elif total_rain > 60:
        flood_risk = 0.5

    # ----------------------------
    # Heat
    # ----------------------------

    if avg_temp > 34:
        heat_stress_risk = 0.9
        alerts.append(
            "Heat stress conditions expected"
        )

    elif avg_temp > 30:
        heat_stress_risk = 0.5

    # ----------------------------
    # Fungal
    # ----------------------------

    if total_rain > 40 and avg_temp > 20:
        fungal_risk = 0.8
        alerts.append(
            "Fungal disease conditions likely"
        )

    elif total_rain > 20:
        fungal_risk = 0.4

    return {
        "drought_risk": round(drought_risk, 2),
        "flood_risk": round(flood_risk, 2),
        "fungal_risk": round(fungal_risk, 2),
        "heat_stress_risk": round(heat_stress_risk, 2),
        "total_rain_mm": round(total_rain, 1),
        "avg_max_temp_c": round(avg_temp, 1),
        "alerts": alerts,
    }


# ============================================================
# Main API
# ============================================================

def analyze_forecast_risks(weather_state) -> dict:
    """
    Analyze forecast using WeatherState.
    """

    try:

        if weather_state is None:
            return {
                "drought_risk": 0.0,
                "flood_risk": 0.0,
                "fungal_risk": 0.0,
                "heat_stress_risk": 0.0,
                "alerts": ["No weather state"],
            }

        lat = getattr(weather_state, "latitude", None)

        lon = getattr(weather_state, "longitude", None)

        if isinstance(weather_state, dict):
            lat = weather_state.get("latitude")
            lon = weather_state.get("longitude")

        if lat is None or lon is None:

            return {
                "drought_risk": 0.0,
                "flood_risk": 0.0,
                "fungal_risk": 0.0,
                "heat_stress_risk": 0.0,
                "alerts": [
                    "No coordinates — forecast unavailable"
                ],
            }

        forecast = get_forecast(
            lat,
            lon,
        )

        return calculate_forecast_risks(
            forecast
        )

    except Exception as exc:

        print(f"[forecast_engine] {exc}")

        return {
            "drought_risk": 0.0,
            "flood_risk": 0.0,
            "fungal_risk": 0.0,
            "heat_stress_risk": 0.0,
            "alerts": [f"Forecast error: {exc}"],
        }


# ============================================================
# Backward Compatibility
# ============================================================

def analyze_forecast(farm_state):
    """
    Old API kept for compatibility.

    Existing code that imports
    analyze_forecast() will continue working.
    """

    return analyze_forecast_risks(farm_state)