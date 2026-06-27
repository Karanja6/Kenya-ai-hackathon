"""
Market Price Fetcher

Returns current KES/kg prices for common crops.
Data is mocked; replace with M-Farm / KAMIS API
by swapping _fetch_live() below.
"""

from __future__ import annotations

MOCK_PRICES: list[dict] = [
    {"crop": "maize",    "market": "Nairobi",  "price_per_kg": 55},
    {"crop": "maize",    "market": "Eldoret",  "price_per_kg": 48},
    {"crop": "beans",    "market": "Nairobi",  "price_per_kg": 120},
    {"crop": "beans",    "market": "Kisumu",   "price_per_kg": 110},
    {"crop": "potatoes", "market": "Nairobi",  "price_per_kg": 65},
    {"crop": "onion",    "market": "Nairobi",  "price_per_kg": 80},
    {"crop": "cabbage",  "market": "Nairobi",  "price_per_kg": 35},
    {"crop": "tomato",   "market": "Nairobi",  "price_per_kg": 90},
    {"crop": "wheat",    "market": "Nakuru",   "price_per_kg": 42},
    {"crop": "rice",     "market": "Mombasa",  "price_per_kg": 95},
]


def fetch_market_prices(crop: str | None = None) -> list[dict]:
    """
    Return market prices, optionally filtered by crop name.
    """
    prices = MOCK_PRICES.copy()

    if crop:
        crop_lower = crop.lower().strip()
        prices = [p for p in prices if p["crop"] == crop_lower]

    return prices
