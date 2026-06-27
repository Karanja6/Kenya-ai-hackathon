"""
Shamba Smart Intelligence Engine

Collects external intelligence signals:
- Weather
- Market
- News
- Advisories

This version is crop-aware and future-proof for crop_id integration.
"""

from agent.fetchers.weather_fetcher import fetch_weather
from agent.fetchers.market_fetcher import fetch_market_prices
from agent.fetchers.news_fetcher import fetch_news
from agent.fetchers.advisory_fetcher import fetch_advisories


def build_intelligence(
    crop: str,
    location: str,
    crop_id: str | None = None,
):
    
    """
    Build external intelligence for a specific crop.
    """

    # ----------------------------------------
    # WEATHER (location-based)
    # ----------------------------------------
    try:
        weather = fetch_weather(location)
    except Exception as e:
        print(f"WEATHER ERROR: {e}")
        weather = {}

    # ----------------------------------------
    # MARKET (crop-based)
    # ----------------------------------------
    try:
        market = fetch_market_prices(crop)
    except Exception as e:
        print(f"MARKET ERROR: {e}")
        market = []

    # ----------------------------------------
    # NEWS (crop-based)
    # ----------------------------------------
    try:
        news = fetch_news(crop=crop, limit=10)
    except Exception as e:
        print(f"NEWS ERROR: {e}")
        news = []

    # ----------------------------------------
    # ADVISORIES (crop-based)
    # ----------------------------------------
    try:
        advisories = fetch_advisories(crop=crop, limit=10)
    except Exception as e:
        print(f"ADVISORY ERROR: {e}")
        advisories = []

    # ----------------------------------------
    # TOP INSIGHT EXTRACTION
    # ----------------------------------------
    top_news = None
    if news:
        top_news = {
            "title": news[0].get("title"),
            "source": news[0].get("source"),
            "link": news[0].get("link"),
        }

    top_advisory = None
    if advisories:
        top_advisory = {
            "title": advisories[0].get("title"),
            "score": advisories[0].get("score"),
            "source": advisories[0].get("source"),
        }

    # ----------------------------------------
    # FINAL OUTPUT
    # ----------------------------------------
    return {
        # raw data
        "weather": weather,
        "market": market,
        "news": news,
        "advisories": advisories,

        # summaries
        "top_news": top_news,
        "top_advisory": top_advisory,

        # identity (future use)
        "crop": crop,
        "crop_id": crop_id,
        "location": location,
    }