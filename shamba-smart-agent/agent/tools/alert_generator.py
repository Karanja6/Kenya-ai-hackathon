# agent/tools/alert_generator.py

def generate_alerts(
    intelligence,
):

    alerts = []

    weather = intelligence.get(
        "weather"
    )

    if weather:

        if weather[
            "temperature"
        ] > 30:

            alerts.append(
                {
                    "severity":
                        "HIGH",
                    "type":
                        "WEATHER",
                    "message":
                        "High temperatures detected",
                }
            )

    for article in intelligence.get(
        "news",
        [],
    ):

        title = article[
            "title"
        ].lower()

        if "armyworm" in title:

            alerts.append(
                {
                    "severity":
                        "HIGH",
                    "type":
                        "PEST",
                    "message":
                        "Armyworm alert reported",
                }
            )

    return alerts