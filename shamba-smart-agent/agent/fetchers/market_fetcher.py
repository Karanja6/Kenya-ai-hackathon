def fetch_market_prices(
    crop=None,
):
    """
    Mock market prices.
    Later replace with M-Farm,
    KAMIS or Nairobi market API.
    """

    prices = [
        {
            "crop": "maize",
            "market": "Nairobi",
            "price_per_kg": 55,
        },
        {
            "crop": "beans",
            "market": "Nairobi",
            "price_per_kg": 120,
        },
        {
            "crop": "potatoes",
            "market": "Nairobi",
            "price_per_kg": 65,
        },
        {
            "crop": "onion",
            "market": "Nairobi",
            "price_per_kg": 80,
        },
        {
            "crop": "cabbage",
            "market": "Nairobi",
            "price_per_kg": 35,
        },
    ]

    if crop:

        crop = crop.lower()

        prices = [
            p
            for p in prices
            if p["crop"] == crop
        ]

    return prices