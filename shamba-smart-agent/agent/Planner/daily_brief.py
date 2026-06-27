from typing import Dict


def generate_daily_brief(plan: Dict):
    """
    Build a farmer-friendly summary
    from today's plan.
    """

    if not plan["actions"]:
        return {
            "headline": "No urgent farm activities today.",
            "summary": "Everything looks good. Continue monitoring your crops."
        }

    action = plan["actions"][0]

    weather = action.get("weather", {})
    advisory = action.get("top_advisory")

    headline = (
        f"{action['title']} your "
        f"{action['crop']} today"
    )

    summary = []

    # Why?

    summary.append(
        f"Reason: {action['reason']}."
    )

    # Weather

    if weather:

        temp = weather.get("temperature")
        rain = weather.get("chance_of_rain")
        condition = weather.get("condition")

        summary.append(

            f"Weather: {temp}°C, "
            f"{condition}, "
            f"{rain}% chance of rain."
        )

    # Market

    if action.get("market_price"):

        summary.append(

            f"Market price: "
            f"KES {action['market_price']}/kg."
        )

    # Recommendation

    if action.get("recommendation"):

        recommendation = action["recommendation"]

        dosage = action.get("dosage")

        if dosage:

            recommendation += (
                f" ({dosage})"
            )

        summary.append(recommendation)

    # Advisory

    if advisory:

        summary.append(

            f"Tip: {advisory['title']}."
        )

    return {

        "headline": headline,

        "priority": action["priority"],

        "farm": action["farm"],

        "crop": action["crop"],

        "summary": " ".join(summary),

        "action": action,
    }