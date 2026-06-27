import os

import psycopg2
import psycopg2.extras

from dotenv import load_dotenv

load_dotenv()


def get_connection():
    """
    Returns a PostgreSQL connection.

    Uses DATABASE_URL from .env
    """

    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        raise RuntimeError(
            "DATABASE_URL not found in environment."
        )

    return psycopg2.connect(
        database_url,
        cursor_factory=psycopg2.extras.RealDictCursor,
    )