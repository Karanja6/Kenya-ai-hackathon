"""
test_copilot.py

Integration test for the Copilot layer:
  - context manager
  - prompt builder

Usage
-----
    python -m pytest tests/test_copilot.py -v
    # or:
    python tests/test_copilot.py
"""

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import json

from farm_state.builder import build_farm_state
from farm_state.farmer_builder import build_farmer_state, add_farm, add_crop_to_farm
from agent.brain import run_brain
from agent.copilot.context_manager import build_copilot_context
from agent.copilot.prompt_builder import build_prompt


# ─────────────────────────────────────────────────────────
# Minimal stub planner / task / schedule output
# so copilot tests don't depend on the full planner chain
# ─────────────────────────────────────────────────────────

def _stub_planner_output() -> dict:
    return {
        "urgent_farm": "Kirinyaga Farm",
        "urgent_crop": "maize",
        "actions": [
            {
                "crop_id": "crop-001",
                "crop": "maize",
                "variety": "DH04",
                "stage": "vegetative",
                "farm": "Kirinyaga Farm",
                "action_code": "irrigate",
                "title": "Irrigate",
                "priority": 90,
                "reason": "Water deficit detected: 27 mm below minimum requirement",
                "recommendation": "Apply irrigation based on soil moisture",
                "dosage": "30 mm water",
                "deadline": "Today",
                "weather": {
                    "temperature": 24.0,
                    "rainfall": 8.0,
                    "chance_of_rain": 15,
                    "condition": "Partly Cloudy",
                    "humidity": 85.0,
                    "wind_kph": 12.0,
                },
                "market": [
                    {"crop": "maize", "market": "Nairobi", "price_per_kg": 55}
                ],
                "market_price": 55,
                "disease": [
                    {
                        "title": "Maize Leaf Blight",
                        "risk": "High humidity (85%) increases blight risk.",
                    }
                ],
                "disease_alerts": 1,
                "advisories": [],
                "news": [],
                "stage_guidance": {
                    "stage": "vegetative",
                    "duration_days": 30,
                    "description": "Rapid leaf and stem growth; canopy development",
                    "recommended_activities": "Top-dress nitrogen and weed aggressively",
                    "risks": "Nutrient deficiency; gray leaf spot; army worm",
                },
                "top_advisory": None,
                "latest_news": None,
            }
        ],
    }


def _stub_task_output() -> dict:
    return {
        "tasks": [
            {
                "id": "task-001",
                "title": "Irrigate maize",
                "status": "Pending",
                "priority": "HIGH",
                "description": "Apply 30 mm irrigation today",
                "farm": "Kirinyaga Farm",
                "crop": "maize",
            }
        ]
    }


def _stub_schedule_output() -> dict:
    return {
        "schedule": [
            {
                "time_slot": "06:00 - 08:00",
                "title": "Irrigate maize",
                "order": 1,
                "scheduled_date": "2024-06-25",
            }
        ]
    }


# ─────────────────────────────────────────────────────────
# Tests
# ─────────────────────────────────────────────────────────

def test_context_manager():
    """
    Validate that build_copilot_context returns all required keys.
    """
    planner = _stub_planner_output()
    tasks = _stub_task_output()
    schedule = _stub_schedule_output()

    context = build_copilot_context(planner, tasks, schedule)

    print("\n" + "=" * 60)
    print("COPILOT CONTEXT")
    print("=" * 60)
    print(json.dumps(context, indent=2, default=str))

    required_keys = [
        "farm", "crop", "variety", "stage",
        "stage_guidance", "history",
        "weather", "market", "disease", "advisories", "news",
        "urgent_farm", "urgent_crop",
        "actions", "tasks", "schedule",
    ]
    for key in required_keys:
        assert key in context, f"Missing key in context: {key}"

    assert context["farm"] == "Kirinyaga Farm"
    assert context["crop"] == "maize"
    assert context["urgent_farm"] == "Kirinyaga Farm"

    print("\n✅  test_context_manager PASSED")


def test_prompt_builder():
    """
    Validate that build_prompt produces a non-empty prompt
    containing expected sections.
    """
    planner = _stub_planner_output()
    tasks = _stub_task_output()
    schedule = _stub_schedule_output()

    context = build_copilot_context(planner, tasks, schedule)
    question = "Should I irrigate my maize today?"

    prompt = build_prompt(context, question)

    print("\n" + "=" * 60)
    print("PROMPT (first 1500 chars)")
    print("=" * 60)
    print(prompt[:1500])

    assert len(prompt) > 200, "Prompt is too short"
    assert "FARM INFORMATION" in prompt
    assert "WEATHER" in prompt
    assert "FARMER QUESTION" in prompt
    assert question in prompt

    print("\n✅  test_prompt_builder PASSED")


def test_brain_to_copilot_pipeline():
    """
    End-to-end: brain → context → prompt.
    """
    farmer = build_farmer_state(farmer_id="e2e-test")
    farm = build_farm_state(
        farm_name="End-to-End Farm",
        location="Nairobi",
        temperature=26.0,
        rainfall=5.0,
        humidity=82.0,
        altitude=1600.0,
    )
    farm.weather.latitude = -1.2921
    farm.weather.longitude = 36.8219

    farm = add_crop_to_farm(farm, "maize", days_after_planting=40, crop_id="e2e-crop-001")
    farmer = add_farm(farmer, farm)

    brain_output = run_brain(farmer)

    # Build a minimal planner-like output from brain_output
    first_action = brain_output["daily_actions"][0] if brain_output["daily_actions"] else {}
    planner_stub = {
        "urgent_farm": brain_output.get("urgent_farm"),
        "urgent_crop": brain_output.get("urgent_crop"),
        "actions": [
            {
                **first_action,
                "title": first_action.get("action", "Review farm"),
                "action_code": "general",
                "recommendation": first_action.get("action", ""),
                "dosage": None,
                "deadline": "Today",
                "weather": brain_output["farm_analyses"][0]["weather"],
                "market": [],
                "market_price": None,
                "disease": [],
                "disease_alerts": 0,
                "advisories": [],
                "news": [],
                "stage_guidance": None,
                "top_advisory": None,
                "latest_news": None,
            }
        ] if brain_output["daily_actions"] else [],
    }

    context = build_copilot_context(planner_stub, {"tasks": []}, {"schedule": []})
    prompt = build_prompt(context, "What should I do today on my farm?")

    assert "FARM INFORMATION" in prompt
    print("\n✅  test_brain_to_copilot_pipeline PASSED")
    print(f"Prompt length: {len(prompt)} chars")


if __name__ == "__main__":
    test_context_manager()
    test_prompt_builder()
    test_brain_to_copilot_pipeline()
    print("\n🎉  All copilot tests passed.")
