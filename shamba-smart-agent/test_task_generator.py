from pprint import pprint

from agent.Planner.daily_planner import create_daily_plan
from agent.Tasks.task_generator import generate_tasks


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

planner = create_daily_plan(brain_output)

tasks = generate_tasks(planner)

pprint(tasks)