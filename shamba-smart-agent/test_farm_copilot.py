from pprint import pprint

from agent.copilot.farm_copilot import build_copilot


brain_output = {
    "urgent_farm": "Kirinyaga",
    "urgent_crop": "maize",
    "daily_actions": [
        {
            "action": "irrigate",
            "priority": 95,
            "farm": "Kirinyaga",
            "crop": "maize",
            "variety": "H6213",
            "stage": "vegetative",
            "acreage": 5,
            "issues": [
                "Water deficit detected"
            ],
        }
    ],
}

copilot = build_copilot(brain_output)

pprint(copilot)