"""
News Fetcher

Pulls agriculture-relevant news from:
  1. RSS feeds (FAO, ReliefWeb)
  2. NewsAPI (crop + Kenya keywords)

Articles are scored and filtered for relevance.
"""

from __future__ import annotations

import os
import feedparser
import requests
from dotenv import load_dotenv

load_dotenv()

NEWS_API_KEY: str | None = os.getenv("NEWS_API_KEY")
NEWS_URL = "https://newsapi.org/v2/everything"

RSS_FEEDS = [
    "https://www.fao.org/news/rss/en/",
    "https://reliefweb.int/updates/rss.xml",
]

AGRI_KEYWORDS: dict[str, int] = {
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
    "kenya", "east africa", "kirinyaga", "embu",
    "meru", "nyeri", "nakuru", "uasin gishu",
    "trans nzoia", "kalro",
]

BLOCKED_KEYWORDS = [
    "vaccination", "vaccine", "hospital", "malnutrition",
    "humanitarian", "war", "conflict", "covid",
    "cholera", "measles", "polio",
]


def _score(text: str) -> int:
    text = text.lower()
    score = 0
    agri_found = False
    for kw, weight in AGRI_KEYWORDS.items():
        if kw in text:
            score += weight
            agri_found = True
    if not agri_found:
        return 0
    for kw in KENYA_KEYWORDS:
        if kw in text:
            score += 10
    return score


def _is_blocked(text: str) -> bool:
    text = text.lower()
    return any(kw in text for kw in BLOCKED_KEYWORDS)


def _fetch_rss() -> list[dict]:
    articles: list[dict] = []
    for feed_url in RSS_FEEDS:
        try:
            feed = feedparser.parse(feed_url)
            for entry in feed.entries:
                title = entry.get("title", "")
                summary = entry.get("summary", "")
                full = f"{title} {summary}"
                if _is_blocked(full):
                    continue
                score = _score(full)
                if score < 8:
                    continue
                articles.append({
                    "title": title,
                    "summary": summary,
                    "link": entry.get("link", ""),
                    "source": feed.feed.get("title", "RSS"),
                    "score": score,
                })
        except Exception as exc:
            print(f"[news_fetcher] RSS error ({feed_url}): {exc}")
    return articles


def _fetch_newsapi(limit: int = 20) -> list[dict]:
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
        "pageSize": min(limit, 100),
        "apiKey": NEWS_API_KEY,
    }
    try:
        resp = requests.get(NEWS_URL, params=params, timeout=20)
        resp.raise_for_status()
        articles: list[dict] = []
        for art in resp.json().get("articles", []):
            title = art.get("title", "")
            summary = art.get("description", "")
            full = f"{title} {summary}"
            if _is_blocked(full):
                continue
            score = _score(full)
            if score < 8:
                continue
            articles.append({
                "title": title,
                "summary": summary,
                "link": art.get("url", ""),
                "source": art.get("source", {}).get("name", ""),
                "published_at": art.get("publishedAt", ""),
                "score": score,
            })
        return articles
    except Exception as exc:
        print(f"[news_fetcher] NewsAPI error: {exc}")
        return []


def fetch_news(crop: str | None = None, limit: int = 10) -> list[dict]:
    """
    Return scored, deduplicated agriculture news.
    Optionally filtered by crop keyword.
    """
    articles = _fetch_rss() + _fetch_newsapi(limit)
    articles.sort(key=lambda x: x["score"], reverse=True)

    # Deduplicate by title
    seen: set[str] = set()
    unique: list[dict] = []
    for art in articles:
        key = art.get("title", "").strip().lower()
        if key in seen:
            continue
        seen.add(key)
        unique.append(art)

    # Crop-specific filter
    if crop:
        crop_lower = crop.lower()
        crop_specific = [
            a for a in unique
            if crop_lower in (a.get("title", "") + " " + a.get("summary", "")).lower()
        ]
        if crop_specific:
            unique = crop_specific

    return unique[:limit]
