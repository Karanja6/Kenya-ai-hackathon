from pathlib import Path

KNOWLEDGE_DIR = (
    Path(__file__).parent.parent.parent
    / "knowledge"
    / "chunks"
)

DISEASE_KEYWORDS = [
    "disease",
    "blight",
    "rust",
    "mildew",
    "fungus",
    "fungal",
    "virus",
    "bacterial",
    "pest",
    "infection",
]


def score_disease_chunk(
    crop: str,
    text: str,
) -> int:

    score = 0

    text_lower = text.lower()

    if crop in text_lower:
        score += 10

    for keyword in DISEASE_KEYWORDS:
        if keyword in text_lower:
            score += 3

    return score


def extract_title(chunk: str) -> str:

    first_line = (
        chunk.strip()
        .split("\n")[0]
        .strip()
    )

    if len(first_line) > 100:
        return "Disease Advisory"

    return first_line


def fetch_disease_risks(
    crop: str,
    limit: int = 5,
):
    """
    Retrieve disease and pest
    advisories for a crop.
    """

    crop = crop.lower()

    results = []

    if not KNOWLEDGE_DIR.exists():
        return []

    for file in KNOWLEDGE_DIR.glob("*.txt"):

        try:

            text = file.read_text(
                encoding="utf-8",
                errors="ignore",
            )

            chunks = text.split(
                "=== CHUNK"
            )

            for chunk in chunks:

                chunk_lower = chunk.lower()

                if crop not in chunk_lower:
                    continue

                if not any(
                    keyword in chunk_lower
                    for keyword in DISEASE_KEYWORDS
                ):
                    continue

                score = score_disease_chunk(
                    crop,
                    chunk,
                )

                results.append(
                    {
                        "crop": crop,
                        "source": file.stem,
                        "score": score,
                        "title": extract_title(
                            chunk
                        ),
                        "risk": (
                            chunk[:800]
                            .replace("\n", " ")
                            .strip()
                        ),
                    }
                )

        except Exception as e:
            print(
                f"Error reading {file.name}: {e}"
            )

    results.sort(
        key=lambda x: x["score"],
        reverse=True,
    )

    return results[:limit]


# Compatibility wrapper for planner
def fetch_disease_alerts(
    crop: str,
    location: str = None,
    limit: int = 5,
):
    """
    Wrapper used by context_builder.
    """

    return fetch_disease_risks(
        crop=crop,
        limit=limit,
    )