def analyze_future_risks(
    crop,
    forecast_risks,
):
    """
    Predict future crop risks
    before they occur.
    """

    future_risks = []

    crop_name = (
        crop.crop_name.lower()
    )

    stage = (
        getattr(
            crop,
            "stage",
            None,
        )
        or "unknown"
    )

    # ==========================
    # Drought
    # ==========================

    if (
        forecast_risks.get(
            "drought_risk",
            0,
        )
        >= 0.7
    ):

        future_risks.append(
            {
                "issue":
                    "Future Drought Stress",

                "risk_level":
                    "HIGH",

                "days_until_risk":
                    3,

                "recommended_action":
                    "Schedule irrigation before moisture stress begins",
            }
        )

    # ==========================
    # Heat Stress
    # ==========================

    if (
        forecast_risks.get(
            "heat_stress_risk",
            0,
        )
        >= 0.7
    ):

        future_risks.append(
            {
                "issue":
                    "Future Heat Stress",

                "risk_level":
                    "HIGH",

                "days_until_risk":
                    2,

                "recommended_action":
                    "Increase irrigation frequency",
            }
        )

    # ==========================
    # Maize Disease Risk
    # ==========================

    if (
        crop_name == "maize"
        and forecast_risks.get(
            "fungal_risk",
            0,
        )
        >= 0.7
    ):

        future_risks.append(
            {
                "issue":
                    "Maize Leaf Blight Risk",

                "risk_level":
                    "HIGH",

                "days_until_risk":
                    4,

                "recommended_action":
                    "Inspect leaves and prepare preventive fungicide application",
            }
        )

    # ==========================
    # Beans Disease Risk
    # ==========================

    if (
        crop_name == "beans"
        and forecast_risks.get(
            "fungal_risk",
            0,
        )
        >= 0.7
    ):

        future_risks.append(
            {
                "issue":
                    "Bean Rust Risk",

                "risk_level":
                    "HIGH",

                "days_until_risk":
                    4,

                "recommended_action":
                    "Monitor lower leaves and prepare fungicide treatment",
            }
        )

    return future_risks