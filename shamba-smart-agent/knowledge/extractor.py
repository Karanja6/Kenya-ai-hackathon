from pathlib import Path
import pdfplumber

BASE_DIR = Path(__file__).parent

PDF_DIR = BASE_DIR / "pdf_guides"
OUTPUT_DIR = BASE_DIR / "extracted"

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)

for pdf_file in PDF_DIR.glob("*.pdf"):

    print(f"Processing {pdf_file.name}")

    text = ""

    try:

        with pdfplumber.open(pdf_file) as pdf:

            for page in pdf.pages:

                page_text = page.extract_text()

                if page_text:
                    text += page_text + "\n"

        output_file = (
            OUTPUT_DIR /
            f"{pdf_file.stem}.txt"
        )

        with open(
            output_file,
            "w",
            encoding="utf-8"
        ) as f:

            f.write(text)

        print(
            f"Saved {output_file.name}"
        )

    except Exception as e:

        print(
            f"Failed {pdf_file.name}: {e}"
        )

print("Extraction complete.")