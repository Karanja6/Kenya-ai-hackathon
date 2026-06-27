"""
Action Recommender

Contains agronomic recommendations for each normalized action.

This module stores:

- Recommendation
- Dosage
- Unit
- Deadline
- Estimated time
- Repeat interval
- Weather dependency

These values are consumed by the Daily Planner.
"""

ACTION_RECOMMENDATIONS = {

    "irrigate": {

        "recommendation": "Apply irrigation based on current soil moisture.",

        "dosage": 30,

        "unit": "mm water",

        "deadline": "Today",

        "estimated_time": "30 minutes",

        "repeat_after_days": 1,

        "requires_weather": True,

    },

    "fertilize_n": {

        "recommendation": "Apply nitrogen fertilizer.",

        "dosage": 50,

        "unit": "kg/acre",

        "deadline": "Within 3 days",

        "estimated_time": "45 minutes",

        "repeat_after_days": 30,

        "requires_weather": False,

    },

    "fertilize_p": {

        "recommendation": "Apply phosphorus fertilizer.",

        "dosage": 25,

        "unit": "kg/acre",

        "deadline": "Within 5 days",

        "estimated_time": "45 minutes",

        "repeat_after_days": 60,

        "requires_weather": False,

    },

    "fertilize_k": {

        "recommendation": "Apply potassium fertilizer.",

        "dosage": 25,

        "unit": "kg/acre",

        "deadline": "Within 5 days",

        "estimated_time": "45 minutes",

        "repeat_after_days": 60,

        "requires_weather": False,

    },

    "weed": {

        "recommendation": "Remove competing weeds around the crop.",

        "dosage": None,

        "unit": None,

        "deadline": "Within 2 days",

        "estimated_time": "1 hour",

        "repeat_after_days": 14,

        "requires_weather": False,

    },

    "spray": {

        "recommendation": "Apply the recommended fungicide or pesticide.",

        "dosage": 500,

        "unit": "ml/acre",

        "deadline": "Today",

        "estimated_time": "20 minutes",

        "repeat_after_days": 7,

        "requires_weather": True,

    },

    "harvest": {

        "recommendation": "Harvest mature crops to minimize post-harvest losses.",

        "dosage": None,

        "unit": None,

        "deadline": "This week",

        "estimated_time": "2 hours",

        "repeat_after_days": None,

        "requires_weather": False,

    },

    "general": {

        "recommendation": "Review this recommendation and take appropriate action.",

        "dosage": None,

        "unit": None,

        "deadline": "As soon as possible",

        "estimated_time": None,

        "repeat_after_days": None,

        "requires_weather": False,

    },
}