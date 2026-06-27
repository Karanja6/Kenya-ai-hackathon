import os
import requests
from datetime import datetime

import numpy as np
import pandas as pd
from geopy.geocoders import Nominatim

print("crop_recommender.py is running...")

# =========================
# PATHS
# =========================
BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

DATA_PATH = os.path.join(
    BASE_DIR,
    "Data",
    "Processed",
    "crop_model_ready.csv"
)

# =========================
# CROP NORMALIZATION
# =========================
CROP_NAME_MAP = {
    "tomatoes": "tomato",
    "tomato": "tomato",

    "potatoes": "potato",
    "potato": "potato",

    "beans": "bean",
    "bean": "bean",

    "soybeans": "soybean",
    "soybean": "soybean",

    "sweetpotato": "sweet potato",
    "sweet potato": "sweet potato",

    "passionfruit": "passion fruit",
    "passion fruit": "passion fruit",

    "treetomato": "tree tomato",
    "tree tomato": "tree tomato",

    "greengram": "green gram",
    "green gram": "green gram",

    "bambaranuts": "bambara nuts",
    "bambara nuts": "bambara nuts",

    "thinai(foxtail millet)": "foxtail millet",
    "thinai foxtail millet": "foxtail millet",
    "foxtail millet": "foxtail millet",

    "varagu(kodo millet)": "kodo millet",
    "varagu kodo millet": "kodo millet",
    "kodo millet": "kodo millet",

    "capsicum": "capsicum",
    "spinach": "spinach",
    "sugarcane": "sugarcane",

    "maize": "maize",
    "corn": "maize",
}

DO_NOT_SINGULARIZE = {
    "spinach",
    "asparagus",
    "grass",
    "cassava",
    "citrus",
    "sugarcane",
    "passion fruit",
    "capsicum",
}


def normalize_crop(name):
    value = str(name or "").strip().lower()
    value = " ".join(value.split())

    if value in CROP_NAME_MAP:
        return CROP_NAME_MAP[value]

    if (
        value.endswith("s")
        and len(value) > 4
        and value not in DO_NOT_SINGULARIZE
    ):
        return value[:-1]

    return value


def get_base_crop(name):
    return normalize_crop(name)


# =========================
# LOAD DATA
# =========================
def load_rules_data():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Crop model data not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")

    if "crop_name" not in df.columns:
        raise ValueError("crop_name column is missing in crop_model_ready.csv")

    df["crop_name"] = df["crop_name"].apply(normalize_crop)

    if "variety" not in df.columns:
        df["variety"] = "standard"

    df["variety"] = df["variety"].astype(str).str.strip().str.lower()

    return df.drop_duplicates().reset_index(drop=True)


rules_df = load_rules_data()

print(f"Dataset loaded: {rules_df.shape[0]} entries")


# =========================
# SOIL NORMALIZATION
# =========================
def normalize_soil(soil):
    value = str(soil or "").strip().lower()

    if not value or value == "nan":
        return "loamy"

    if "sand" in value:
        return "sandy"
    if "clay" in value:
        return "clay"
    if "loam" in value:
        return "loamy"
    if "silt" in value:
        return "silt"
    if "alluvial" in value:
        return "alluvial"

    return value


def split_soil(soil):
    soil = normalize_soil(soil)
    tags = []

    if "sandy" in soil:
        tags.append("sandy")
    if "clay" in soil:
        tags.append("clay")
    if "loamy" in soil:
        tags.append("loamy")
    if "silt" in soil:
        tags.append("silt")
    if "alluvial" in soil:
        tags.append("alluvial")

    return tags if tags else [soil]


# =========================
# WEATHER HELPERS
# =========================
def get_coordinates(location_name):
    geolocator = Nominatim(user_agent="shamba_smart_crop_app")
    location = geolocator.geocode(location_name)

    if location is None:
        raise ValueError("Location not found")

    return location.latitude, location.longitude


def get_weather_data(lat, lon):
    try:
        url = (
            "https://api.open-meteo.com/v1/forecast"
            f"?latitude={lat}&longitude={lon}"
            "&current_weather=true"
            "&hourly=relativehumidity_2m"
        )

        response = requests.get(url, timeout=15)
        response.raise_for_status()
        data = response.json()

        temperature = float(data["current_weather"]["temperature"])
        humidity_values = data.get("hourly", {}).get(
            "relativehumidity_2m", []
        )

        humidity = (
            float(np.mean(humidity_values[:12]))
            if humidity_values
            else 70.0
        )

        return temperature, humidity

    except Exception:
        return 24.0, 70.0


def get_rainfall(lat, lon):
    try:
        year = datetime.now().year

        url = (
            "https://archive-api.open-meteo.com/v1/archive"
            f"?latitude={lat}&longitude={lon}"
            "&daily=precipitation_sum"
            f"&start_date={year - 5}-01-01"
            f"&end_date={year - 1}-12-31"
        )

        response = requests.get(url, timeout=20)
        response.raise_for_status()
        data = response.json()

        rainfall_values = data.get("daily", {}).get(
            "precipitation_sum", []
        )

        if not rainfall_values:
            return 900.0

        return float(sum(rainfall_values) / 5)

    except Exception:
        return 900.0


def get_altitude(lat, lon):
    try:
        url = (
            "https://api.open-meteo.com/v1/elevation"
            f"?latitude={lat}&longitude={lon}"
        )

        response = requests.get(url, timeout=15)
        response.raise_for_status()
        data = response.json()

        return float(data["elevation"][0])

    except Exception:
        return 1000.0


# =========================
# SCORING HELPERS
# =========================
def get_column(row, names, default=None):
    for name in names:
        if name in row.index:
            return row.get(name)

    return default


def score_soil(user_soil, crop_soil):
    if pd.isna(crop_soil):
        return 0.5

    user_tags = split_soil(user_soil)
    crop_tags = split_soil(crop_soil)

    overlap = set(user_tags) & set(crop_tags)

    if overlap:
        return 1.0 if len(overlap) >= 2 else 0.9

    return 0.3


def score_range(value, min_value, max_value):
    if pd.isna(min_value) or pd.isna(max_value):
        return 0.3

    value = float(value)
    min_value = float(min_value)
    max_value = float(max_value)

    if min_value <= value <= max_value:
        midpoint = (min_value + max_value) / 2
        spread = max((max_value - min_value) / 2, 1)
        distance = abs(value - midpoint)

        score = 1 - (distance / spread)
        return max(score, 0.5)

    diff = min(abs(value - min_value), abs(value - max_value))
    range_size = max(max_value - min_value, 1)
    normalized = diff / range_size

    if normalized <= 0.2:
        return 0.4
    if normalized <= 0.5:
        return 0.2

    return 0.0


def evaluate_row(row, user_input):
    scores = {
        "temperature": score_range(
            user_input["temperature"],
            get_column(row, ["temperature_min_c"]),
            get_column(row, ["temperature_max_c"]),
        ),
        "rainfall": score_range(
            user_input["rainfall"],
            get_column(row, ["rainfall_min_mm", "water_min_mm"]),
            get_column(row, ["rainfall_max_mm", "water_max_mm"]),
        ),
        "soil_ph": score_range(
            user_input["soil_ph"],
            get_column(row, ["soil_ph_min"]),
            get_column(row, ["soil_ph_max"]),
        ),
        "humidity": score_range(
            user_input["humidity"],
            get_column(
                row,
                ["relative_humidity_min_percent", "humidity_min_percent"],
            ),
            get_column(
                row,
                ["relative_humidity_max_percent", "humidity_max_percent"],
            ),
        ),
        "altitude": score_range(
            user_input["altitude"],
            get_column(row, ["altitude_min_m"]),
            get_column(row, ["altitude_max_m"]),
        ),
        "soil_type": score_soil(
            user_input["soil_type"],
            get_column(row, ["soil_type"]),
        ),
    }

    weights = {
        "temperature": 0.25,
        "rainfall": 0.25,
        "soil_type": 0.20,
        "soil_ph": 0.10,
        "humidity": 0.10,
        "altitude": 0.10,
    }

    total_score = sum(scores[key] * weights[key] for key in scores)

    penalty = sum(1 for value in scores.values() if value < 0.5) * 0.15
    total_score = max(0, total_score - penalty)

    return float(total_score), scores


# =========================
# MAIN RECOMMENDER
# =========================
def recommend_crops(user_input, top_n=15):
    clean_input = {
        "temperature": float(user_input.get("temperature", 24)),
        "humidity": float(user_input.get("humidity", 70)),
        "rainfall": float(user_input.get("rainfall", 900)),
        "altitude": float(user_input.get("altitude", 1000)),
        "soil_ph": float(user_input.get("soil_ph", 6.5)),
        "soil_type": normalize_soil(user_input.get("soil_type", "loamy")),
    }

    results = []

    for _, row in rules_df.iterrows():
        rule_score, details = evaluate_row(row, clean_input)

        crop_name = normalize_crop(row["crop_name"])

        results.append(
            {
                "crop_name": crop_name,
                "variety": row.get("variety", "standard"),
                "rule_score": rule_score,
                "score": round(rule_score * 100, 2),
                "details": details,
            }
        )

    results = sorted(
        results,
        key=lambda item: item["rule_score"],
        reverse=True,
    )[:50]

    # =========================
    # ML SCORING
    # =========================
    try:
        from models.ml_predictor import predict_crop

        ml_results = predict_crop(clean_input, top_n=50)

        ml_probs = {}

        if isinstance(ml_results, dict):
            for crop_name, data in ml_results.items():
                if not isinstance(data, dict):
                    continue

                name = normalize_crop(crop_name)
                probability = float(data.get("probability", 0))

                ml_probs[name] = probability

    except Exception as error:
        print("ML error:", error)
        ml_probs = {}

    for result in results:
        crop = normalize_crop(result["crop_name"])
        ml_score = ml_probs.get(crop)

        if ml_score is None:
            final_score = result["rule_score"]
        else:
            final_score = (0.6 * result["rule_score"]) + (0.4 * ml_score)

        result["score"] = round(final_score * 100, 2)

    results = sorted(results, key=lambda item: item["score"], reverse=True)

    return results[:top_n]


if __name__ == "__main__":
    location = "Nairobi, Kenya"

    lat, lon = get_coordinates(location)
    temperature, humidity = get_weather_data(lat, lon)
    rainfall = get_rainfall(lat, lon)
    altitude = get_altitude(lat, lon)

    user_input = {
        "temperature": temperature,
        "humidity": humidity,
        "rainfall": rainfall,
        "altitude": altitude,
        "soil_ph": 6.5,
        "soil_type": "loam",
    }

    recommendations = recommend_crops(user_input)

    for index, item in enumerate(recommendations, 1):
        print(
            f"{index}. {item['crop_name'].title()} - {item['score']}%"
        )