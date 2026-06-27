import os
import feedparser
import requests

from dotenv import load_dotenv

load_dotenv()

NEWS_API_KEY = os.getenv("NEWS_API_KEY")

NEWS_URL = "https://newsapi.org/v2/everything"

RSS_FEEDS = [
    "https://www.fao.org/news/rss/en/",
    "https://reliefweb.int/updates/rss.xml",
]

AGRI_KEYWORDS = {
    "agriculture": 2,
    "farming": 2,
    "farmer": 3,
    "crop": 4,
    "maize": 8,
    "beans": 8,
    "coffee": 8,
    "tea": 8,
    "rice": 6,
    "wheat": 6,
    "livestock": 8,
    "fertilizer": 8,
    "irrigation": 8,
    "harvest": 8,
    "food security": 6,
    "drought": 10,
    "flood": 10,
    "armyworm": 15,
    "locust": 15,
    "blight": 12,
    "rust": 12,
    "crop disease": 15,
    "market price": 12,
    "yield": 6,
}

KENYA_KEYWORDS = [
    "kenya",
    "east africa",
    "kirinyaga",
    "embu",
    "meru",
    "nyeri",
    "nakuru",
    "uasin gishu",
    "trans nzoia",
    "kalro",
]

BLOCKED_KEYWORDS = [
    "vaccination",
    "vaccine",
    "hospital",
    "malnutrition",
    "humanitarian",
    "war",
    "conflict",
    "covid",
    "cholera",
    "measles",
    "polio",
]


def score_article(text: str) -> int:

    text = text.lower()

    score = 0
    agri_found = False

    for keyword, weight in AGRI_KEYWORDS.items():
        if keyword in text:
            score += weight
            agri_found = True

    # Reject non-agriculture articles
    if not agri_found:
        return 0

    for keyword in KENYA_KEYWORDS:
        if keyword in text:
            score += 10

    return score

def is_blocked(text: str) -> bool:
    """
    Remove irrelevant humanitarian/health news.
    """

    text = text.lower()

    return any(
        keyword in text
        for keyword in BLOCKED_KEYWORDS
    )


def fetch_rss_news():
    articles = []

    for feed_url in RSS_FEEDS:

        try:
            feed = feedparser.parse(feed_url)

            for entry in feed.entries:

                title = entry.get(
                    "title",
                    "",
                )

                summary = entry.get(
                    "summary",
                    "",
                )

                full_text = f"{title} {summary}"

                if is_blocked(full_text):
                    continue

                score = score_article(
                    full_text
                )

                if score < 8:
                    continue

                articles.append(
                    {
                        "title": title,
                        "summary": summary,
                        "link": entry.get(
                            "link",
                            "",
                        ),
                        "source": feed.feed.get(
                            "title",
                            "RSS",
                        ),
                        "score": score,
                    }
                )

        except Exception as e:
            print(
                f"RSS Error ({feed_url}): {e}"
            )

    return articles


def fetch_newsapi_news(limit=20):

    if not NEWS_API_KEY:
        return []

    params = {
        "q": (
            "(maize OR beans OR coffee OR tea OR livestock "
            "OR fertilizer OR drought OR flood "
            "OR armyworm OR crop disease) "
            "AND (Kenya OR East Africa)"
        ),
        "language": "en",
        "sortBy": "publishedAt",
        "pageSize": int(limit),
        "apiKey": NEWS_API_KEY,
    }

    try:

        response = requests.get(
            NEWS_URL,
            params=params,
            timeout=20,
        )

        response.raise_for_status()

        data = response.json()

        articles = []

        for article in data.get(
            "articles",
            [],
        ):

            title = article.get(
                "title",
                "",
            )

            summary = article.get(
                "description",
                "",
            )

            full_text = (
                f"{title} {summary}"
            )

            if is_blocked(full_text):
                continue

            score = score_article(
                full_text
            )

            if score < 8:
                continue

            articles.append(
                {
                    "title": title,
                    "summary": summary,
                    "link": article.get(
                        "url",
                        "",
                    ),
                    "source": article.get(
                        "source",
                        {},
                    ).get(
                        "name",
                        "",
                    ),
                    "published_at": article.get(
                        "publishedAt",
                        "",
                    ),
                    "score": score,
                }
            )

        return articles

    except Exception as e:

        print(
            f"NewsAPI fetch error: {e}"
        )

        return []


def fetch_news(
    crop=None,
    limit=10,
):
    """
    Main news function.
    """

    articles = []

    articles.extend(
        fetch_rss_news()
    )

    articles.extend(
        fetch_newsapi_news(limit)
    )

    articles.sort(
        key=lambda x: x["score"],
        reverse=True,
    )

    # Deduplicate
    seen = set()
    unique = []

    for article in articles:

        title = article.get(
            "title",
            "",
        ).strip()

        if title.lower() in seen:
            continue

        seen.add(
            title.lower()
        )

        unique.append(article)

    # Crop-specific filtering
    if crop:

        crop = crop.lower()

        crop_articles = []

        for article in unique:

            text = (
                article.get(
                    "title",
                    "",
                )
                + " "
                + article.get(
                    "summary",
                    "",
                )
            ).lower()

            if crop in text:
                crop_articles.append(
                    article
                )

        # Use crop-specific articles if available
        if crop_articles:
            unique = crop_articles

    return unique[: int(limit)]