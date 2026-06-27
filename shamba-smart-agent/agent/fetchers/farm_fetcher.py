import os
from dotenv import load_dotenv
import psycopg2

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

def fetch_farm_data(user_id: int):
    """
    Fetch farms and crops for a user.
    """

    if not DATABASE_URL:
        print("DATABASE_URL not found")
        return []

    try:

        conn = psycopg2.connect(
            DATABASE_URL
        )

        cursor = conn.cursor()

        cursor.execute(
            """
            SELECT
                f.id,
                f.name,
                f.location,
                c.name
            FROM farms f
            LEFT JOIN crops c
                ON c.farm_id = f.id
            WHERE f.user_id = %s
            """,
            (user_id,),
        )

        rows = cursor.fetchall()

        farms = {}

        for row in rows:

            farm_id = row[0]
            farm_name = row[1]
            location = row[2]
            crop_name = row[3]

            if farm_id not in farms:

                farms[farm_id] = {
                    "farm_id": farm_id,
                    "farm_name": farm_name,
                    "location": location,
                    "crops": [],
                }

            if crop_name:

                farms[farm_id]["crops"].append(
                    crop_name.lower()
                )

        return list(
            farms.values()
        )

    except Exception as e:

        print(
            f"Farm fetch error: {e}"
        )

        return []

    finally:

        try:
            conn.close()
        except:
            pass