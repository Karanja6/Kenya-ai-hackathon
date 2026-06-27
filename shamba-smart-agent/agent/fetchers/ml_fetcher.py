"""
ML Fetcher

Centralized communication with the
Shamba Smart FastAPI ML service.

All planner components should communicate
with the ML service through this module.
"""

import os
import requests

# ==========================================================
# Configuration
# ==========================================================

ML_API_URL = os.getenv(
    "ML_API_URL",
    "http://localhost:5000",
)

REQUEST_TIMEOUT = 20


# ==========================================================
# Internal helper
# ==========================================================

def _post(endpoint: str, payload: dict):
    """
    Send POST request to the ML service.
    """

    url = f"{ML_API_URL}{endpoint}"

    response = requests.post(
        url,
        json=payload,
        timeout=REQUEST_TIMEOUT,
    )

    response.raise_for_status()

    return response.json()


# ==========================================================
# Crop Recommendation
# ==========================================================

def predict_best_crops(
    soil_type: str,
    soil_ph: float,
    temperature: float,
    rainfall: float,
    humidity: float,
    altitude: float,
):
    """
    Calls

    POST /predict
    """

    payload = {
        "soil_type": soil_type,
        "soil_ph": soil_ph,
        "temperature": temperature,
        "rainfall": rainfall,
        "humidity": humidity,
        "altitude": altitude,
    }

    result = _post("/predict", payload)

    return result.get("data", [])


# ==========================================================
# Crop Stage Guidance
# ==========================================================

def get_stage_guidance(
    crop_name: str,
    variety: str = "standard",
    soil_type: str = "loamy",
    days_after_planting: int = 0,
):
    """
    Calls

    POST /conditions
    """

    payload = {
        "crop_name": crop_name,
        "variety": variety,
        "soil_type": soil_type,
        "days_after_planting": days_after_planting,
    }

    result = _post("/conditions", payload)

    return result


# ==========================================================
# Weather Auto Fill
# ==========================================================

def auto_fill_location(
    location: str,
):
    """
    Calls

    POST /auto-fill
    """

    payload = {
        "location": location,
    }

    result = _post("/auto-fill", payload)

    return result.get("data", {})