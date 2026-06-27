from typing import List

from database.connection import get_connection
from farm_state.schema import CropActivityState


def get_crop_activities(
    crop_id: int,
) -> List[CropActivityState]:
    """
    Load all scheduled activities
    belonging to one crop.
    """

    conn = get_connection()

    cur = conn.cursor()

    cur.execute(
        """
        SELECT
            id,
            name,
            scheduled,
            completed,
            status,
            notes
        FROM crop_activities
        WHERE crop_id=%s
        ORDER BY scheduled ASC
        """,
        (crop_id,),
    )

    rows = cur.fetchall()

    cur.close()
    conn.close()

    activities = []

    for row in rows:

        activities.append(

            CropActivityState(

                activity_id=row["id"],

                name=row["name"],

                scheduled=row["scheduled"],

                completed=row["completed"],

                status=row["status"],

                notes=row["notes"],

            )

        )

    return activities