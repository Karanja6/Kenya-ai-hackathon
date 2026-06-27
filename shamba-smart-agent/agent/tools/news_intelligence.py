from typing import List


NEWS_RULES = [
    {
        "keyword": "armyworm",
        "issue": "Fall Armyworm Risk",
        "severity": "HIGH",
        "category": "PEST",
        "action": (
            "Inspect maize fields and deploy traps"
        ),
    },
    {
        "keyword": "locust",
        "issue": "Locust Threat",
        "severity": "HIGH",
        "category": "PEST",
        "action": (
            "Monitor fields daily and report swarms"
        ),
    },
    {
        "keyword": "drought",
        "issue": "Drought Warning",
        "severity": "HIGH",
        "category": "WEATHER",
        "action": (
            "Conserve irrigation water and prioritize critical crops"
        ),
    },
    {
        "keyword": "flood",
        "issue": "Flood Warning",
        "severity": "HIGH",
        "category": "WEATHER",
        "action": (
            "Improve drainage systems and protect seedlings"
        ),
    },
    {
        "keyword": "rust",
        "issue": "Crop Disease Risk",
        "severity": "MEDIUM",
        "category": "DISEASE",
        "action": (
            "Increase scouting frequency and prepare fungicide plan"
        ),
    },
    {
        "keyword": "blight",
        "issue": "Crop Disease Risk",
        "severity": "MEDIUM",
        "category": "DISEASE",
        "action": (
            "Inspect crops and remove infected plants"
        ),
    },
]
def analyze_news(
    articles: List[dict],
):
    """
    Convert agriculture news into structured farm alerts.
    """

    alerts = []

    seen = set()

    for article in articles:

        title = article.get(
            "title",
            "",
        )

        summary = article.get(
            "summary",
            "",
        )

        text = (
            f"{title} {summary}"
        ).lower()

        for rule in NEWS_RULES:

            if rule["keyword"] not in text:
                continue

            key = (
                rule["issue"],
                title,
            )

            if key in seen:
                continue

            seen.add(key)

            alerts.append(
                {
                    "issue": rule["issue"],
                    "severity": rule[
                        "severity"
                    ],
                    "category": rule[
                        "category"
                    ],
                    "action": rule[
                        "action"
                    ],
                    "source": title,
                    "link": article.get(
                        "link",
                        "",
                    ),
                    "published_at": article.get(
                        "published_at",
                        "",
                    ),
                }
            )

    return alerts