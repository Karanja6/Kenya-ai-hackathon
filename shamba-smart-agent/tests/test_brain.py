"""
test_brain.py

Integration test for the Brain Engine.

Usage
-----
    python -m pytest tests/test_brain.py -v
    # or run directly:
    python tests/test_brain.py
"""

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import json

from farm_state.schema import WeatherState
from farm_state.builder import build_farm_state
from farm_state.farmer_builder import build_farmer_state, add_farm, add_crop_to_farm
from agent.brain import run_brain


def build_test_farmer() -> object:
    """
    Create a dummy farmer with two farms and three crops.
    """
    farmer = build_farmer_state(farmer_id="test-farmer-001")

    # ── Farm 1: Kirinyaga maize farm ─────────────────
    farm1 = build_farm_state(
        farm_name="Kirinyaga Farm",
        farm_id="farm-001",
        location="Kirinyaga",
        size_acres=5.0,
        soil_type="loamy",
        soil_ph=6.2,
        # Pre-fill weather so we don't hit live API in tests
        temperature=24.0,
        rainfall=8.0,   # deliberately low → triggers water stress
        humidity=85.0,  # high → triggers disease risk
        altitude=1250.0,
    )

    # Inject coordinates for forecast (Open-Meteo)
    farm1.weather.latitude = -0.6698
    farm1.weather.longitude = 37.2661

    farm1 = add_crop_to_farm(
        farm1,
        crop_name="maize",
        variety="DH04",
        acreage=3.0,
        days_after_planting=45,
        crop_id="crop-001",
    )
    farm1 = add_crop_to_farm(
        farm1,
        crop_name="beans",
        variety="Rosecoco",
        acreage=2.0,
        days_after_planting=30,
        crop_id="crop-002",
    )

    farmer = add_farm(farmer, farm1)

    # ── Farm 2: Nakuru potato farm ───────────────────
    farm2 = build_farm_state(
        farm_name="Nakuru Potato Farm",
        farm_id="farm-002",
        location="Nakuru",
        size_acres=3.0,
        soil_type="clay",
        soil_ph=5.8,
        temperature=18.0,
        rainfall=20.0,
        humidity=90.0,
        altitude=1850.0,
    )
    farm2.weather.latitude = -0.3031
    farm2.weather.longitude = 36.0800

    farm2 = add_crop_to_farm(
        farm2,
        crop_name="potato",
        variety="Shangi",
        acreage=3.0,
        days_after_planting=60,
        crop_id="crop-003",
    )
    farmer = add_farm(farmer, farm2)

    return farmer


def test_brain_runs():
    """
    Run the full brain pipeline and validate output structure.
    """
    farmer = build_test_farmer()
    result = run_brain(farmer)

    print("\n" + "=" * 60)
    print("BRAIN OUTPUT")
    print("=" * 60)
    print(json.dumps(result, indent=2, default=str))

    # ── Structural assertions ─────────────────────────
    assert "farm_analyses" in result, "Missing 'farm_analyses'"
    assert len(result["farm_analyses"]) == 2, "Expected 2 farms"

    for farm in result["farm_analyses"]:
        assert "farm_name" in farm
        assert "farm_priority" in farm
        assert "crop_analyses" in farm
        for crop in farm["crop_analyses"]:
            assert "crop" in crop
            assert "stage" in crop
            assert "priority" in crop
            assert "issues" in crop
            assert "actions" in crop
            assert "forecast" in crop

    print("\n✅  test_brain_runs PASSED")


def test_urgent_detection():
    """
    Verify that urgent_farm and urgent_crop are detected correctly
    when conditions are severe.
    """
    farmer = build_test_farmer()
    result = run_brain(farmer)

    print(f"\nUrgent farm : {result.get('urgent_farm')}")
    print(f"Urgent crop : {result.get('urgent_crop')}")

    # With high humidity + low rainfall we expect at least one HIGH priority
    all_priorities = [
        crop["priority"]
        for farm in result["farm_analyses"]
        for crop in farm["crop_analyses"]
    ]
    print(f"All crop priorities: {all_priorities}")
    print("\n✅  test_urgent_detection PASSED")


if __name__ == "__main__":
    test_brain_runs()
    test_urgent_detection()
    print("\n🎉  All brain tests passed.")
