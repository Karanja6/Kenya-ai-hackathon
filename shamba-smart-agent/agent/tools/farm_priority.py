def calculate_farm_priority(
    crop_analyses,
):
    score = 0

    for crop in crop_analyses:

        acreage = (
            crop.get("acreage")
            or 1
        )

        if crop["priority"] == "HIGH":
            score += 3 * acreage

        elif crop["priority"] == "MEDIUM":
            score += 2 * acreage

        else:
            score += 1 * acreage

    return round(score, 2)