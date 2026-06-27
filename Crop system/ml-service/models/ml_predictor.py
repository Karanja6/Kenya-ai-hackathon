import glob
import os

import joblib
import numpy as np
import pandas as pd

print("ml_predictor.py is running...")

# =========================
# PATHS
# =========================
BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

MODEL_DIR = os.path.join(
    BASE_DIR,
    "Data",
    "Models",
    "crop_recommendation",
    "production"
)

print("Model directory:", MODEL_DIR)
print("Exists:", os.path.exists(MODEL_DIR))
print("Files:", os.listdir(MODEL_DIR))

# =========================
# LOAD MODELS
# =========================
def get_latest_model(pattern):
    files = glob.glob(os.path.join(MODEL_DIR, pattern))

    if not files:
        return None

    return max(files, key=os.path.getctime)


def load_file(filename):
    path = os.path.join(MODEL_DIR, filename)

    if not os.path.exists(path):
        raise FileNotFoundError(f"Missing model file: {path}")

    return joblib.load(path)


try:
    crop_model_path = get_latest_model("crop_model*.pkl")

    if not crop_model_path:
        raise FileNotFoundError("No crop_model*.pkl found")

    family_model = load_file("family_model.pkl")
    crop_model = joblib.load(crop_model_path)
    crop_encoder = load_file("crop_encoder.pkl")
    feature_columns = load_file("feature_columns.pkl")

    print("Models loaded successfully")
    print("Using crop model:", os.path.basename(crop_model_path))

except Exception as error:
    print("Error loading models:", error)

    family_model = None
    crop_model = None
    crop_encoder = None
    feature_columns = None


# =========================
# HELPERS
# =========================
def normalize_soil(soil):
    value = str(soil or "").strip().lower()

    if "sand" in value:
        return "sandy"
    if "clay" in value:
        return "clay"
    if "loam" in value:
        return "loamy"

    return "loamy"


def add_features(df):
    df = df.copy()

    temp_safe = np.clip(df["temperature"], 1e-3, None)

    df["temp_ph_interaction"] = df["temperature"] * df["soil_ph"]
    df["rain_temp_ratio"] = df["rainfall"] / temp_safe
    df["humidity_temp"] = df["humidity"] * df["temperature"]
    df["altitude_temp"] = df["altitude"] * df["temperature"]

    return df


def get_confidence(probability):
    if probability > 0.9:
        return "Very High"
    if probability > 0.75:
        return "High"
    if probability > 0.6:
        return "Moderate"

    return "Low"


def build_input_dataframe(input_data):
    df = pd.DataFrame(
        [
            {
                "soil_type": normalize_soil(input_data.get("soil_type", "loamy")),
                "rainfall": input_data.get("rainfall", 900),
                "temperature": input_data.get("temperature", 24),
                "humidity": input_data.get("humidity", 70),
                "soil_ph": input_data.get("soil_ph", 6.5),
                "altitude": input_data.get("altitude", 1000),
            }
        ]
    )

    numeric_cols = [
        "rainfall",
        "temperature",
        "humidity",
        "soil_ph",
        "altitude",
    ]

    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df = df.fillna(
        {
            "rainfall": 900,
            "temperature": 24,
            "humidity": 70,
            "soil_ph": 6.5,
            "altitude": 1000,
        }
    )

    df = add_features(df)

    if feature_columns is not None:
        for col in feature_columns:
            if col not in df.columns:
                df[col] = 0

        df = df[feature_columns]

    return df


# =========================
# CORE PREDICTION
# =========================
def predict_crop(input_data: dict, top_n=5):
    try:
        if crop_model is None or crop_encoder is None:
            return {
                "error": "Crop model not loaded"
            }

        df = build_input_dataframe(input_data)

        # Family model is optional. Only use it if the crop model expects family.
        if family_model is not None:
            try:
                family_pred = family_model.predict(df)[0]

                if "family" in getattr(crop_model, "feature_names_in_", []):
                    df["family"] = family_pred
            except Exception as error:
                print("Family prediction skipped:", error)

        probabilities = crop_model.predict_proba(df)[0]

        total = probabilities.sum()
        if total > 0:
            probabilities = probabilities / total

        labels = crop_encoder.inverse_transform(
            np.arange(len(probabilities))
        )

        probability_items = [
            (str(labels[index]).lower(), float(probabilities[index]))
            for index in range(len(probabilities))
            if probabilities[index] > 0.001
        ]

        probability_items = sorted(
            probability_items,
            key=lambda item: item[1],
            reverse=True,
        )[:top_n]

        return {
            crop: {
                "probability": round(probability, 4),
                "confidence": get_confidence(probability),
            }
            for crop, probability in probability_items
        }

    except Exception as error:
        print("Prediction error:", error)

        return {
            "error": str(error)
        }


if __name__ == "__main__":
    sample_input = {
        "soil_type": "loam",
        "rainfall": 800,
        "temperature": 25,
        "humidity": 60,
        "soil_ph": 6.5,
        "altitude": 1700,
    }

    print(predict_crop(sample_input))