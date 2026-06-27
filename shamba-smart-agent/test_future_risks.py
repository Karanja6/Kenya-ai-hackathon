# test_future_risks.py

from types import SimpleNamespace

from agent.tools.future_risk_engine import (
    analyze_future_risks,
)

crop = SimpleNamespace(
    crop_name="maize",
    stage="vegetative",
)

forecast = {
    "drought_risk": 0.8,
    "fungal_risk": 0.9,
    "heat_stress_risk": 0.2,
}

result = analyze_future_risks(
    crop,
    forecast,
)

from pprint import pprint

pprint(result)