AGRI_KEYWORDS = {
    "farm": 2,
    "farmer": 2,
    "crop": 3,
    "maize": 3,
    "beans": 3,
    "wheat": 3,
    "rice": 3,
    "coffee": 3,
    "tea": 3,
    "livestock": 3,
    "agriculture": 3,
    "agricultural": 3,
    "fertilizer": 3,
    "harvest": 3,
    "planting": 3,
    "food security": 2,
    "drought": 2,
    "rainfall": 2,
    "flood": 2,
    "armyworm": 5,
    "locust": 5,
    "rust disease": 5,
    "blight": 5,
}
def filter_agri_alerts(news_items):

    alerts = []

    for article in news_items:

        text = (
            article.get("title", "")
            + " "
            + article.get("summary", "")
        ).lower()

        score = 0
        matched_keywords = []

        for keyword, weight in AGRI_KEYWORDS.items():

            if keyword in text:

                score += weight
                matched_keywords.append(keyword)

        if score < 5:
            continue

        severity = "LOW"

        if score >= 12:
            severity = "HIGH"

        elif score >= 7:
            severity = "MEDIUM"

        alerts.append(
            {
                **article,
                "relevance_score": score,
                "severity": severity,
                "detected_keywords": matched_keywords,
            }
        )

    alerts.sort(
        key=lambda x: x["relevance_score"],
        reverse=True,
    )

    return alerts