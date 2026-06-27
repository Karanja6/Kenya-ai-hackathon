"""
Planner Context Builder

Collects all external intelligence required
by the Planner before actions are sent to
the Copilot.
"""

from agent.fetchers.weather_fetcher import fetch_weather
from agent.fetchers.market_fetcher import fetch_market_prices
from agent.fetchers.disease_fetcher import fetch_disease_risks
from agent.fetchers.advisory_fetcher import fetch_advisories
from agent.fetchers.news_fetcher import fetch_news
from agent.fetchers.stage_fetcher import fetch_stage_guidance

from agent.memory.memory_retriever import MemoryRetriever

# ==========================================================
# Memory
# ==========================================================

memory = MemoryRetriever()


# ==========================================================
# Context Builder
# ==========================================================

def build_crop_context(
    crop_id: int,
    crop: str,
    location: str,
    stage: str | None = None,
    variety: str = "standard",
    soil_type: str = "loamy",
    days_after_planting: int = 0,
):
    """
    Collect every external source required
    by the Planner.

    Returns one unified context object containing

    • Weather
    • Market
    • Disease Risks
    • Advisories
    • News
    • Stage Guidance
    • Farm Memory
    """

    # --------------------------------------------------
    # Weather
    # --------------------------------------------------

    try:
        weather = fetch_weather(location)

    except Exception as e:

        print(f"WEATHER ERROR: {e}")

        weather = {}

    # --------------------------------------------------
    # Market
    # --------------------------------------------------

    try:
        market = fetch_market_prices(crop)

    except Exception as e:

        print(f"MARKET ERROR: {e}")

        market = []

    # --------------------------------------------------
    # Disease Risks
    # --------------------------------------------------

    try:

        disease = fetch_disease_risks(
            crop=crop,
            limit=5,
        )

    except Exception as e:

        print(f"DISEASE ERROR: {e}")

        disease = []

    # --------------------------------------------------
    # Advisories
    # --------------------------------------------------

    try:

        advisories = fetch_advisories(
            crop=crop,
            limit=3,
        )

    except Exception as e:

        print(f"ADVISORY ERROR: {e}")

        advisories = []

    # --------------------------------------------------
    # Agricultural News
    # --------------------------------------------------

    try:

        news = fetch_news(
            crop=crop,
            limit=3,
        )

    except Exception as e:

        print(f"NEWS ERROR: {e}")

        news = []

    # --------------------------------------------------
    # Stage Guidance
    # --------------------------------------------------

    try:

        stage_guidance = fetch_stage_guidance(
            crop=crop,
            stage=stage,
            variety=variety,
            soil_type=soil_type,
            days_after_planting=days_after_planting,
        )

    except Exception as e:

        print(f"STAGE GUIDANCE ERROR: {e}")

        stage_guidance = {}

    # --------------------------------------------------
    # Farm Memory
    # --------------------------------------------------

    try:

        history_summary = memory.build_history_summary(
            crop_id
        )

    except Exception as e:

        print(f"MEMORY ERROR: {e}")

        history_summary = "No previous farm history available."

    # --------------------------------------------------
    # Top Advisory
    # --------------------------------------------------

    top_advisory = None

    if advisories:

        top_advisory = {

            "title": advisories[0].get("title"),

            "score": advisories[0].get("score"),

            "source": advisories[0].get("source"),
        }

    # --------------------------------------------------
    # Latest News
    # --------------------------------------------------

    latest_news = None

    if news:

        latest_news = {

            "title": news[0].get("title"),

            "source": news[0].get("source"),

            "link": news[0].get("link"),
        }

    # --------------------------------------------------
    # Unified Context
    # --------------------------------------------------

    return {

        # Weather
        "weather": weather,

        # Market
        "market": market,

        # Disease Intelligence
        "disease": disease,

        # Advisories
        "advisories": advisories,

        "top_advisory": top_advisory,

        # News
        "news": news,

        "latest_news": latest_news,

        # Stage Intelligence
        "stage_guidance": stage_guidance,

        # Farm Memory
        "history_summary": history_summary,
    }