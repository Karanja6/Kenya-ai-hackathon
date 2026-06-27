import os
import pandas as pd


BASE_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

CSV_PATH = os.path.join(
    BASE_DIR,
    "data",
    "excel",
    "crop_growth_stages.csv"
)


def normalize_crop_name(name):
    return str(name).strip().lower()


def normalize_soil(soil):
    soil = str(soil).strip().lower()

    if "sand" in soil:
        return "sandy"

    if "clay" in soil:
        return "clay"

    if "loam" in soil:
        return "loamy"

    return soil


def load_growth_data():
    df = pd.read_csv(CSV_PATH)

    df.columns = (
        df.columns
        .str.strip()
        .str.lower()
    )

    return df


def analyze_crop_stage(
    crop_name,
    days_after_planting,
    soil_type="loamy",
    variety="standard",
):
    df = load_growth_data()

    crop_name = normalize_crop_name(crop_name)
    soil_type = normalize_soil(soil_type)

    crop_rows = df[
        df["crop_name"]
        .str.lower()
        .eq(crop_name)
    ]

    if crop_rows.empty:
        return {
            "success": False,
            "message": f"No data for crop: {crop_name}"
        }

    stage_rows = crop_rows[
        (crop_rows["min_days"] <= days_after_planting)
        &
        (crop_rows["max_days"] >= days_after_planting)
    ]

    if stage_rows.empty:
        return {
            "success": False,
            "message": "No matching growth stage"
        }

    row = stage_rows.iloc[0]

    return {
        "success": True,
        "crop": row["crop_name"],
        "stage": row["stage"],
        "days_after_planting": days_after_planting,

        "water_requirements": {
            "min_mm": row.get("water_min_mm"),
            "max_mm": row.get("water_max_mm"),
        },

        "nutrient_requirements": {
            "nitrogen_min":
                row.get("nitrogen_min_kg_ha"),
            "nitrogen_max":
                row.get("nitrogen_max_kg_ha"),
        },

        "weeding_intensity":
            row.get("weeding_intensity"),

        "recommended_action":
            row.get("management_action"),

        "risks":
            row.get("key_risks"),
    }