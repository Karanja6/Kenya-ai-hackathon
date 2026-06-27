def detect_agro_zone(
    altitude,
    rainfall,
):
    """
    Simple Kenyan agro-climatic classifier.
    """

    if altitude > 1800:
        return "Highland"

    if rainfall > 1200:
        return "Humid"

    if rainfall > 700:
        return "Sub-Humid"

    return "Semi-Arid"