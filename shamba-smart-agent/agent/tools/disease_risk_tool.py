"""
Disease Risk Engine

Predicts disease risks using:
- Crop type
- Growth stage
- Humidity
- Rainfall
- Temperature

Returns a list of disease risk codes.
"""


def detect_disease_risk(
    crop,
    weather,
):
    risks = []

    crop_name = (
        crop.crop_name.lower()
        if crop.crop_name
        else ""
    )

    humidity = (
        weather.humidity
        or 0
    )

    rainfall = (
        weather.rainfall
        or 0
    )

    temperature = (
        weather.temperature
        or 25
    )

    stage = (
        crop.stage.lower()
        if crop.stage
        else ""
    )

    # ==========================
    # MAIZE
    # ==========================

    if crop_name == "maize":

        if humidity >= 80:
            risks.append(
                "maize_leaf_blight"
            )

        if humidity >= 85 and rainfall >= 15:
            risks.append(
                "gray_leaf_spot"
            )

        if rainfall >= 25:
            risks.append(
                "maize_rust"
            )

    # ==========================
    # BEANS
    # ==========================

    elif crop_name == "beans":

        if humidity >= 75:
            risks.append(
                "bean_rust"
            )

        if rainfall >= 15:
            risks.append(
                "anthracnose"
            )

    # ==========================
    # TOMATO
    # ==========================

    elif crop_name == "tomato":

        if humidity >= 80:
            risks.append(
                "early_blight"
            )

        if humidity >= 85 and rainfall >= 10:
            risks.append(
                "late_blight"
            )

    # ==========================
    # POTATO
    # ==========================

    elif crop_name == "potato":

        if humidity >= 80:
            risks.append(
                "early_blight"
            )

        if humidity >= 85 and rainfall >= 10:
            risks.append(
                "late_blight"
            )

    # ==========================
    # CABBAGE
    # ==========================

    elif crop_name == "cabbage":

        if humidity >= 80:
            risks.append(
                "black_rot"
            )

        if rainfall >= 20:
            risks.append(
                "downy_mildew"
            )

    # ==========================
    # STAGE-SPECIFIC RISKS
    # ==========================

    if (
        stage == "flowering"
        and humidity >= 85
    ):
        risks.append(
            "flower_rot_risk"
        )

    # Remove duplicates

    return list(
        dict.fromkeys(risks)
    )