"""
Intelligence Engine

Aggregates all external intelligence signals for
a specific crop and location:
  - Weather
  - Market prices
  - Agricultural news
  - Advisory knowledge chunks
"""

from __future__ import annotations

from agent.fetchers.weather_fetcher import fetch_weather
from agent.fetchers.market_fetcher import fetch_market_prices
from agent.fetchers.news_fetcher import fetch_news
from agent.fetchers.advisory_fetcher import fetch_advisories


def build_intelligence(
    crop: str,
    location: str,
    crop_id: str | None = None,
) -> dict:
    """
    Return a consolidated intelligence dict for *crop* at *location*.

    Keys
    ----
    weather, market, news, advisories,
    top_news, top_advisory, crop, crop_id, location
    """

    # ── Weather ───────────────────────────────────────
    try:
        weather = fetch_weather(location)
    except Exception as exc:
        print(f"[intelligence_engine] WEATHER ERROR: {exc}")
        weather = {}

    # ── Market ────────────────────────────────────────
    try:
        market = fetch_market_prices(crop)
    except Exception as exc:
        print(f"[intelligence_engine] MARKET ERROR: {exc}")
        market = []

    # ── News ──────────────────────────────────────────
    try:
        news = fetch_news(crop=crop, limit=10)
    except Exception as exc:
        print(f"[intelligence_engine] NEWS ERROR: {exc}")
        news = []

    # ── Advisories ────────────────────────────────────
    try:
        advisories = fetch_advisories(crop=crop, limit=10)
    except Exception as exc:
        print(f"[intelligence_engine] ADVISORY ERROR: {exc}")
        advisories = []

    # ── Summaries ─────────────────────────────────────
    top_news = (
        {
            "title": news[0].get("title"),
            "source": news[0].get("source"),
            "link": news[0].get("link"),
        }
        if news
        else None
    )

    top_advisory = (
        {
            "title": advisories[0].get("title"),
            "score": advisories[0].get("score"),
            "source": advisories[0].get("source"),
        }
        if advisories
        else None
    )

    return {
        "weather": weather,
        "market": market,
        "news": news,
        "advisories": advisories,
        "top_news": top_news,
        "top_advisory": top_advisory,
        "crop": crop,
        "crop_id": crop_id,
        "location": location,
    }
