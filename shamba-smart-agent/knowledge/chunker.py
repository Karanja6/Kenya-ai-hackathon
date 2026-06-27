from pathlib import Path
import json
import re

EXTRACTED_DIR = Path("knowledge/extracted")
CHUNKS_DIR = Path("knowledge/chunks")

CHUNKS_DIR.mkdir(
    parents=True,
    exist_ok=True,
)


def is_heading(line: str) -> bool:
    """
    Detect likely section headings.
    """

    line = line.strip()

    if len(line) < 5:
        return False

    if len(line) > 100:
        return False

    if line.startswith("AUTHOR"):
        return False

    if line.startswith("CONTACT"):
        return False

    if line.isupper():
        return True

    return False


for file in EXTRACTED_DIR.glob("*.txt"):

    print(f"Processing {file.name}")

    text = file.read_text(
        encoding="utf-8",
        errors="ignore",
    )

    lines = text.splitlines()

    chunks = []

    current_title = "INTRODUCTION"
    current_content = []

    for line in lines:

        line = line.strip()

        if not line:
            continue

        if is_heading(line):

            if current_content:

                chunks.append(
                    {
                        "title": current_title,
                        "content": " ".join(
                            current_content
                        ),
                    }
                )

            current_title = line
            current_content = []

        else:

            current_content.append(
                line
            )

    if current_content:

        chunks.append(
            {
                "title": current_title,
                "content": " ".join(
                    current_content
                ),
            }
        )

    output_file = (
        CHUNKS_DIR
        / f"{file.stem}.json"
    )

    with open(
        output_file,
        "w",
        encoding="utf-8",
    ) as f:

        json.dump(
            chunks,
            f,
            indent=2,
            ensure_ascii=False,
        )

    print(
        f"Saved {len(chunks)} chunks"
    )

print("Chunking complete.")