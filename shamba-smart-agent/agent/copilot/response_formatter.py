"""
Assistant Response Formatter

Formats deterministic assistant responses.
"""


def format_today_actions(planner):

    actions = planner.get("actions", [])

    if not actions:
        return "You have no farm tasks today."

    lines = []

    for action in actions:

        lines.append(
            f"• {action['title']} "
            f"for {action['crop']} "
            f"({action['priority']})"
        )

    return (
        "Here are today's farm tasks:\n\n"
        + "\n".join(lines)
    )


def format_urgent_crop(brain):

    crop = brain.get("urgent_crop")

    if not crop:
        return "There is no urgent crop today."

    return (
        f"Your highest priority crop today is "
        f"{crop.get('crop')} "
        f"at {crop.get('farm')}."
    )


def format_weather(action):

    weather = action.get("weather", {})

    if not weather:
        return "No weather information available."

    return (
        f"Temperature: {weather.get('temperature')}°C\n"
        f"Rain chance: {weather.get('chance_of_rain')}%\n"
        f"Condition: {weather.get('condition')}"
    )


def format_market(action):

    market = action.get("market", [])

    if not market:
        return "No market prices available."

    top = market[0]

    return (
        f"{top['market']} is buying at "
        f"{top['price_per_kg']} per kg."
    )


def format_disease(action):

    disease = action.get("disease", [])

    if not disease:
        return "No disease risks detected."

    lines = []

    for item in disease:

        lines.append(item["title"])

    return (
        "Disease risks:\n"
        + "\n".join(lines)
    )