import os
import numpy as np
import pandas as pd

from services.crop_recommender import recommend_crops
from models.ml_predictor import predict_crop

# ==============================
# PATHS
# ==============================
BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

LOG_FILE = os.path.join(
    BASE_DIR,
    "Data",
    "Processed",
    "ml_training_log.csv"
)

# ==============================
# HELPERS
# ==============================
def ensure_dict(data):
    return data if isinstance(data, dict) else {}


def get_base_crop_name(crop_name):
    if isinstance(crop_name, dict):
        crop_name = crop_name.get("crop", "")

    return str(crop_name or "").split("_")[0].strip().lower()


def is_poor(value):
    if isinstance(value, (int, float)):
        return value < 0.5

    if isinstance(value, str):
        return value.lower() in ["poor match", "not suitable", "low"]

    return False


def count_poor_matches(details):
    details = ensure_dict(details)
    return sum(1 for value in details.values() if is_poor(value))


def score_map(value):
    if isinstance(value, str):
        cleaned = value.lower()

        if "excellent" in cleaned:
            return 1.0
        if "good" in cleaned:
            return 0.75
        if "fair" in cleaned or "moderate" in cleaned:
            return 0.5

        return 0.2

    if isinstance(value, (int, float)):
        return float(value)

    return 0.5


def consistency_bonus(details):
    details = ensure_dict(details)

    scores = [score_map(value) for value in details.values()]

    if not scores:
        return 1.0

    variance = np.var(scores)

    return 1 + (0.15 * (1 - variance))


def compute_confidence(rule_score, ml_score, details):
    details = ensure_dict(details)

    if ml_score is None:
        ml_score = rule_score

    agreement = 1 - abs(rule_score - ml_score)

    scores = [score_map(value) for value in details.values()]
    variance = np.var(scores) if scores else 0
    consistency = 1 - variance

    confidence = (
        (0.4 * agreement)
        + (0.3 * consistency)
        + (0.3 * rule_score)
    )

    confidence *= 0.95
    confidence = max(0, min(confidence, 1))

    if confidence > 0.8:
        label = "Very High"
    elif confidence > 0.65:
        label = "High"
    elif confidence > 0.5:
        label = "Moderate"
    else:
        label = "Low"

    return round(confidence * 100, 2), label


def normalize_ml_probs(ml_probs):
    if not isinstance(ml_probs, dict):
        return {}

    total = sum(ml_probs.values())

    if total == 0:
        return {}

    return {
        crop: probability / total
        for crop, probability in ml_probs.items()
    }


# ==============================
# LOGGING
# ==============================
def log_training_data(user_input, results):
    try:
        rows = []

        for result in results:
            rows.append(
                {
                    "soil_type": user_input["soil_type"],
                    "rainfall": user_input["rainfall"],
                    "temperature": user_input["temperature"],
                    "humidity": user_input["humidity"],
                    "soil_ph": user_input["soil_ph"],
                    "altitude": user_input["altitude"],
                    "crop": get_base_crop_name(result["crop_name"]),
                    "target": result["score"] / 100,
                }
            )

        df_new = pd.DataFrame(rows).drop_duplicates()

        os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)

        if not os.path.exists(LOG_FILE):
            df_new.to_csv(LOG_FILE, index=False)
        else:
            existing = pd.read_csv(LOG_FILE)
            combined = (
                pd.concat([existing, df_new], ignore_index=True)
                .drop_duplicates()
            )
            combined.to_csv(LOG_FILE, index=False)

    except Exception as error:
        print("Logging error:", error)


# ==============================
# REASONS
# ==============================
def build_reasons(details):
    details = ensure_dict(details)
    reasons = []

    for key, value in details.items():
        if is_poor(value):
            continue

        key_lower = key.lower()

        if "temp" in key_lower:
            reasons.append("Temperature is suitable")
        elif "rain" in key_lower:
            reasons.append("Rainfall or water availability is adequate")
        elif "ph" in key_lower:
            reasons.append("Soil pH is suitable")
        elif "humid" in key_lower:
            reasons.append("Humidity is favorable")
        elif "alt" in key_lower:
            reasons.append("Altitude is suitable")
        elif "soil" in key_lower:
            reasons.append("Soil type is suitable")

    return list(set(reasons))


# ==============================
# VARIETY GROUPING
# ==============================
def group_and_pick_varieties(crops):
    crop_groups = {}

    for crop in crops:
        base_name = get_base_crop_name(crop["crop_name"])

        if not base_name:
            continue

        crop_groups.setdefault(base_name, []).append(crop)

    final_list = []

    for base_name, varieties in crop_groups.items():
        seen = set()
        unique_varieties = []

        for variety_item in varieties:
            variety_name = str(
                variety_item.get("variety", "standard")
            ).lower()

            if variety_name not in seen:
                seen.add(variety_name)
                unique_varieties.append(variety_item)

        sorted_varieties = sorted(
            unique_varieties,
            key=lambda item: item["score"],
            reverse=True,
        )

        for index, variety_item in enumerate(sorted_varieties):
            variety_item["adjusted_score"] = min(
                variety_item["score"] + (2 - index * 0.5),
                100,
            )

        sorted_varieties = sorted(
            sorted_varieties,
            key=lambda item: item["adjusted_score"],
            reverse=True,
        )

        best = sorted_varieties[0]
        details = ensure_dict(best.get("details", {}))

        final_list.append(
            {
                "crop": base_name,
                "best_variety": best.get("variety", "standard"),
                "score": round(best["adjusted_score"], 2),
                "confidence": best.get("confidence", 0),
                "confidence_label": best.get("confidence_label", "Low"),
                "details": details,
                "reasons": build_reasons(details),
                "alternatives": [
                    {
                        "variety": item.get("variety", "standard"),
                        "score": round(item["adjusted_score"], 2),
                    }
                    for item in sorted_varieties[1:4]
                ],
            }
        )

    return sorted(
        final_list,
        key=lambda item: item["score"],
        reverse=True,
    )


# ==============================
# HYBRID SYSTEM
# ==============================
def hybrid_recommendation(user_input, top_n=15):
    clean_input = {
        "soil_type": str(user_input.get("soil_type", "loamy")),
        "rainfall": float(user_input.get("rainfall", 900)),
        "temperature": float(user_input.get("temperature", 24)),
        "humidity": float(user_input.get("humidity", 70)),
        "soil_ph": float(user_input.get("soil_ph", 6.5)),
        "altitude": float(user_input.get("altitude", 1000)),
    }

    rule_results = recommend_crops(clean_input, top_n=50)

    if not rule_results:
        return {
            "recommendations": []
        }

    filtered = []

    for result in rule_results:
        details = ensure_dict(result.get("details", {}))

        penalty = count_poor_matches(details) * 5
        result["score"] = max(result.get("score", 0) - penalty, 0)

        filtered.append(result)

    log_training_data(clean_input, filtered)

    # =========================
    # ML PREDICTION
    # =========================
    try:
        ml_raw = predict_crop(clean_input, top_n=50)
        ml_probs = {}

        if isinstance(ml_raw, dict):
            for crop, data in ml_raw.items():
                if not isinstance(data, dict):
                    continue

                base = get_base_crop_name(crop)
                probability = float(data.get("probability", 0))

                ml_probs[base] = ml_probs.get(base, 0) + probability

        ml_probs = normalize_ml_probs(ml_probs)

    except Exception as error:
        print("ML error:", error)
        ml_probs = {}

    # =========================
    # HYBRID SCORING
    # =========================
    for result in filtered:
        base_crop = get_base_crop_name(result["crop_name"])

        rule_score = result["score"] / 100
        ml_score = ml_probs.get(base_crop)

        if ml_score is None:
            ml_score = rule_score * 0.6

        base_score = (0.65 * rule_score) + (0.35 * ml_score)

        final_score = base_score * consistency_bonus(
            result.get("details", {})
        )

        final_score = np.clip(final_score, 0, 1)

        confidence, label = compute_confidence(
            rule_score,
            ml_score,
            result.get("details", {}),
        )

        result["score"] = round(final_score * 100, 2)
        result["confidence"] = confidence
        result["confidence_label"] = label

    final = group_and_pick_varieties(filtered)

    return {
        "recommendations": final[:top_n]
    }


def run_recommendation_system(user_input):
    return hybrid_recommendation(user_input)