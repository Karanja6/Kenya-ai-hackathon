import pandas as pd
from pathlib import Path

CSV_DIR = Path(
    "knowledge"
)

OUTPUT_DIR = Path(
    "knowledge/extracted"
)

OUTPUT_DIR.mkdir(
    exist_ok=True
)

for csv_file in CSV_DIR.glob(
    "*.csv"
):

    df = pd.read_csv(
        csv_file
    )

    output_file = (
        OUTPUT_DIR
        / f"{csv_file.stem}.txt"
    )

    with open(
        output_file,
        "w",
        encoding="utf-8",
    ) as f:

        for row in df.astype(
            str
        ).to_dict(
            orient="records"
        ):

            f.write(
                str(row)
                + "\n"
            )

    print(
        f"Saved {output_file.name}"
    )