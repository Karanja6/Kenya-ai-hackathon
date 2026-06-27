from pathlib import Path
import json

KNOWLEDGE_DIR = (
    Path(__file__).parent.parent.parent
    / "knowledge"
    / "chunks"
)

ADVISORY_TERMS = {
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

BAD_TERMS = {
    "economics",
    "analysis",
    "research",
    "history",
    "background",
    "technology",
}


def score_chunk(
    crop: str,
    source: str,
    title: str,
    content: str,
) -> int:
    """
    Score chunk relevance.
    """

    score = 0

    crop = crop.lower()

    source = source.lower()
    title = title.lower()
    content = content.lower()

    if crop in source:
        score += 15

    if crop in title:
        score += 10

    if crop in content:
        score += 5

    for term, weight in ADVISORY_TERMS.items():

        if term in content:
            score += weight

    for term in BAD_TERMS:

        if term in content:
            score -= 8

    return score


def clean_text(
    text: str,
) -> str:

    text = text.replace(
        "AUTHOR:DR.OCHIENG",
        "",
    )

    text = text.replace(
        "CONTACT:Ochibz001@gmail.com",
        "",
    )

    text = " ".join(
        text.split()
    )

    return text.strip()


def fetch_advisories(
    crop: str,
    limit: int = 5,
):
    """
    Retrieve crop-specific advisories.
    """

    crop = crop.lower()

    advisories = []

    if not KNOWLEDGE_DIR.exists():

        print(
            f"Knowledge directory not found: {KNOWLEDGE_DIR}"
        )

        return []

    for file in KNOWLEDGE_DIR.glob("*.json"):

        try:

            with open(
                file,
                "r",
                encoding="utf-8",
            ) as f:

                chunks = json.load(f)

            for chunk in chunks:

                title = chunk.get(
                    "title",
                    "",
                )

                content = chunk.get(
                    "content",
                    "",
                )

                combined_text = (
                    f"{title} {content}"
                ).lower()

                if crop not in combined_text:
                    continue

                score = score_chunk(
                    crop,
                    file.stem,
                    title,
                    content,
                )

                if score < 20:
                    continue

                advisories.append(
                    {
                        "crop": crop,
                        "source": file.stem,
                        "title": title,
                        "score": score,
                        "advice": clean_text(
                            content
                        )[:1000],
                    }
                )

        except Exception as e:

            print(
                f"Error reading {file.name}: {e}"
            )

    advisories.sort(
        key=lambda x: x["score"],
        reverse=True,
    )

    return advisories[:limit]