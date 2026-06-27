import os
import pandas as pd
import numpy as np

# ==============================
# PATHS
# ==============================
BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

DATA_PATH = os.path.join(
    BASE_DIR,
    "Data",
    "Raw",
    "crop_growth_stages.csv"
)

# ==============================
# HELPERS
# ==============================
def safe_value(value):
    if pd.isna(value):
        return None

    if isinstance(value, np.integer):
        return int(value)

    if isinstance(value, np.floating):
        return float(value)

    if isinstance(value, np.bool_):
        return bool(value)

    return value


def normalize_crop_name(name):
    value = str(name or "").strip().lower()

    crop_map = {
        "tomatoes": "tomato",
        "tomato": "tomato",
        "maize": "maize",
        "corn": "maize",
        "beans": "bean",
        "potatoes": "potato",
    }

    return crop_map.get(value, value.replace(" ", "_").replace("s", ""))


def normalize_text(value, fallback="standard"):
    cleaned = str(value or "").strip().lower()

    if not cleaned or cleaned == "nan" or cleaned == "none":
        return fallback

    return cleaned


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


def soil_matches(input_soil, dataset_soil):
    input_soil = normalize_soil(input_soil)
    dataset_soil = normalize_soil(dataset_soil)

    if input_soil == dataset_soil:
        return True

    if input_soil in dataset_soil or dataset_soil in input_soil:
        return True

    return False


def load_and_clean_data():
    if not os.path.exists(DATA_PATH):
        raise FileNotFoundError(f"Crop growth stages file not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)
    df.columns = df.columns.str.strip().str.lower()

    text_cols = [
        "crop_name",
        "variety",
        "soil_type",
        "stage",
        "stage_applicability",
        "weeding_intensity",
        "nutrient_focus",
        "key_risks",
        "management_action",
    ]

    for col in text_cols:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip().str.lower()

    numeric_cols = [
        "stage_order",
        "min_days",
        "max_days",
        "water_min_mm",
        "water_max_mm",
        "nitrogen_min_kg_ha",
        "nitrogen_max_kg_ha",
        "phosphorus_min_kg_ha",
        "phosphorus_max_kg_ha",
        "potassium_min_kg_ha",
        "potassium_max_kg_ha",
        "temperature_min_c",
        "temperature_max_c",
        "soil_ph_min",
        "soil_ph_max",
        "humidity_min_percent",
        "humidity_max_percent",
    ]

    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")

    if "stage_applicability" in df.columns:
        df = df[df["stage_applicability"].fillna("applicable") == "applicable"]

    return df


# ==============================
# CORE FUNCTION
# ==============================
def analyze_crop_stage(
    crop_name,
    variety="standard",
    soil_type="loamy",
    days_after_planting=0,
):
    try:
        df = load_and_clean_data()

        clean_crop = normalize_crop_name(crop_name)
        clean_variety = normalize_text(variety, "standard")
        clean_soil = normalize_soil(soil_type)
        days = int(days_after_planting)

        # ==========================
        # 1. MATCH CROP
        # ==========================
        df["normalized_crop"] = df["crop_name"].apply(normalize_crop_name)

        crop_filtered = df[df["normalized_crop"] == clean_crop]

        if crop_filtered.empty:
            return {
                "success": False,
                "message": f"No data found for crop: {crop_name}",
            }

        # ==========================
        # 2. MATCH VARIETY WITH FALLBACK
        # ==========================
        variety_filtered = crop_filtered[
            crop_filtered["variety"].fillna("standard").apply(
                lambda value: normalize_text(value, "standard")
            ).isin([clean_variety, "standard"])
        ]

        if variety_filtered.empty:
            variety_filtered = crop_filtered

        # ==========================
        # 3. MATCH SOIL WITH FALLBACK
        # ==========================
        soil_filtered = variety_filtered[
            variety_filtered["soil_type"].apply(
                lambda value: soil_matches(clean_soil, value)
            )
        ]

        if soil_filtered.empty:
            soil_filtered = variety_filtered

        # ==========================
        # 4. MATCH STAGE BY DAYS
        # ==========================
        stage_rows = soil_filtered[
            (soil_filtered["min_days"] <= days)
            & (soil_filtered["max_days"] >= days)
        ].copy()

        if stage_rows.empty:
            return {
                "success": False,
                "message": "No matching stage found for the given number of days.",
            }

        # Prefer exact variety and exact soil
        stage_rows["variety_rank"] = stage_rows["variety"].apply(
            lambda value: 1
            if normalize_text(value, "standard") == clean_variety
            else 2
        )

        stage_rows["soil_rank"] = stage_rows["soil_type"].apply(
            lambda value: 1 if soil_matches(clean_soil, value) else 2
        )

        stage_rows = stage_rows.sort_values(
            by=["variety_rank", "soil_rank", "stage_order"]
        )

        row = stage_rows.iloc[0]

        return {
            "success": True,
            "crop_name": safe_value(row.get("crop_name")),
            "variety": safe_value(row.get("variety")),
            "soil_type": safe_value(row.get("soil_type")),
            "days_after_planting": days,
            "stage": safe_value(row.get("stage")),
            "stage_order": safe_value(row.get("stage_order")),
            "stage_day_range": {
                "min_days": safe_value(row.get("min_days")),
                "max_days": safe_value(row.get("max_days")),
            },
            "optimal_requirements": {
                "water_mm": {
                    "min": safe_value(row.get("water_min_mm")),
                    "max": safe_value(row.get("water_max_mm")),
                },
                "weeding_intensity": safe_value(row.get("weeding_intensity")),
                "nitrogen_kg_ha": {
                    "min": safe_value(row.get("nitrogen_min_kg_ha")),
                    "max": safe_value(row.get("nitrogen_max_kg_ha")),
                },
                "phosphorus_kg_ha": {
                    "min": safe_value(row.get("phosphorus_min_kg_ha")),
                    "max": safe_value(row.get("phosphorus_max_kg_ha")),
                },
                "potassium_kg_ha": {
                    "min": safe_value(row.get("potassium_min_kg_ha")),
                    "max": safe_value(row.get("potassium_max_kg_ha")),
                },
                "nutrient_focus": safe_value(row.get("nutrient_focus")),
                "temperature_c": {
                    "min": safe_value(row.get("temperature_min_c")),
                    "max": safe_value(row.get("temperature_max_c")),
                },
                "soil_ph": {
                    "min": safe_value(row.get("soil_ph_min")),
                    "max": safe_value(row.get("soil_ph_max")),
                },
                "humidity_percent": {
                    "min": safe_value(row.get("humidity_min_percent")),
                    "max": safe_value(row.get("humidity_max_percent")),
                },
            },
            "stage_risks": safe_value(row.get("key_risks")),
            "recommended_management_action": safe_value(
                row.get("management_action")
            ),
        }

    except Exception as error:
        return {
            "success": False,
            "message": str(error),
        }


if __name__ == "__main__":
    result = analyze_crop_stage(
        crop_name="maize",
        variety="standard",
        soil_type="sandy",
        days_after_planting=20,
    )

    print(result)