from pprint import pprint

from agent.copilot.farm_copilot import FarmCopilot

daily_plan = {
    "urgent_farm": "Kirinyaga",
    "urgent_crop": "maize",
    "actions": [
        {
            "title": "Irrigate",
            "priority": 95,
            "reason": "Water deficit detected",
            "recommendation": "Apply irrigation based on soil moisture",
            "weather": {
                "temperature": 18.2,
                "chance_of_rain": 19,
            },
        }
    ],
}

copilot = FarmCopilot()

response = copilot.generate_daily_brief(daily_plan)

print(response)