"""
Advisory Fetcher

Retrieves crop-specific advisories from the
GraphRAG knowledge chunk store (JSON files).
"""

from __future__ import annotations

import json
from pathlib import Path

KNOWLEDGE_DIR = Path(__file__).parent.parent.parent / "knowledge" / "chunks"

ADVISORY_TERMS: dict[str, int] = {
    "apply": 5,
    "recommended": 5,
    "recommend": 5,
    "fertilizer": 4,
    "planting": 4,
    "spacing": 4,
    "irrigation": 4,
    "harvest": 4,
    "weed": 4,
    "spray": 4,
    "control": 4,
    "pest": 4,
    "disease": 4,
    "manage": 3,
    "management": 3,
}

BAD_TERMS = {"economics", "analysis", "research", "history", "background", "technology"}


def _score_chunk(crop: str, source: str, title: str, content: str) -> int:
    score = 0
    crop_l = crop.lower()
    if crop_l in source.lower():
        score += 15
    if crop_l in title.lower():
        score += 10
    if crop_l in content.lower():
        score += 5
    for term, weight in ADVISORY_TERMS.items():
        if term in content.lower():
            score += weight
    for term in BAD_TERMS:
        if term in content.lower():
            score -= 8
    return score


def _clean(text: str) -> str:
    text = text.replace("AUTHOR:DR.OCHIENG", "")
    text = text.replace("CONTACT:Ochibz001@gmail.com", "")
    return " ".join(text.split()).strip()


def fetch_advisories(crop: str, limit: int = 5) -> list[dict]:
    """
    Return advisory chunks relevant to *crop*, ranked by score.
    """
    crop_lower = crop.lower().strip()
    advisories: list[dict] = []

    if not KNOWLEDGE_DIR.exists():
        return []

    for file in KNOWLEDGE_DIR.glob("*.json"):
        try:
            with open(file, "r", encoding="utf-8") as fh:
                chunks: list[dict] = json.load(fh)

            for chunk in chunks:
                title = chunk.get("title", "")
                content = chunk.get("content", "")
                combined = f"{title} {content}".lower()

                if crop_lower not in combined:
                    continue

                score = _score_chunk(crop_lower, file.stem, title, content)
                if score < 20:
                    continue

                advisories.append({
                    "crop": crop_lower,
                    "source": file.stem,
                    "title": title,
                    "score": score,
                    "advice": _clean(content)[:1000],
                })

        except Exception as exc:
            print(f"[advisory_fetcher] Error reading {file.name}: {exc}")

    advisories.sort(key=lambda x: x["score"], reverse=True)
    return advisories[:limit]
