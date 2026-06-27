# test_disease_chunks.py

from pathlib import Path

CHUNKS = Path(
    "knowledge/chunks"
)

for file in CHUNKS.glob("*.txt"):

    text = file.read_text(
        encoding="utf-8",
        errors="ignore",
    )

    if "maize" in text.lower():

        print("\n")
        print(file.name)
        print("=" * 80)

        print(text[:1500])