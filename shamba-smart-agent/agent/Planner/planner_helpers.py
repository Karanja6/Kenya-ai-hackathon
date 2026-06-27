from agent.Planner.context_builder import build_crop_context


def enrich_action_with_context(action):
    """
    Attach weather, market, disease,
    advisories, news and crop stage guidance
    to an action.
    """

    crop = action.get("crop")
    farm = action.get("farm")
    stage = action.get("stage")

    context = build_crop_context(
        crop=crop,
        location=farm,
        stage=stage,
    )

    weather = context.get("weather", {})
    market = context.get("market", [])
    disease = context.get("disease", [])
    advisories = context.get("advisories", [])
    news = context.get("news", [])
    stage_guidance = context.get("stage_guidance", {})

    # -------------------------
    # Weather
    # -------------------------

    action["weather"] = {
        "temperature": weather.get("temperature"),
        "rainfall": weather.get("rainfall"),
        "chance_of_rain": weather.get("chance_of_rain"),
        "condition": weather.get("condition"),
        "humidity": weather.get("humidity"),
        "wind_kph": weather.get("wind_kph"),
    }

    # -------------------------
    # Market
    # -------------------------

    action["market"] = market

    action["market_price"] = (
        market[0].get("price_per_kg")
        if market
        else None
    )

    # -------------------------
    # Disease
    # -------------------------

    action["disease"] = disease

    action["disease_alerts"] = len(disease)

    # -------------------------
    # Advisories
    # -------------------------

    action["advisories"] = advisories

    action["top_advisory"] = (
        context.get("top_advisory")
    )

    # -------------------------
    # News
    # -------------------------

    action["news"] = news

    action["latest_news"] = (
        context.get("latest_news")
    )

    # -------------------------
    # Crop Stage Guidance
    # -------------------------

    action["stage_guidance"] = stage_guidance

    return action