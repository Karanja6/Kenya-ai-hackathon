from pprint import pprint

from agent.Planner.context_builder import build_crop_context

context = build_crop_context(
    crop="maize",
    location="Kirinyaga",
)

print("\nWEATHER")
pprint(context["weather"])

print("\nMARKET")
pprint(context["market"])

print("\nDISEASE")
pprint(context["disease"])

print("\nTOP ADVISORY")
pprint(context["top_advisory"])

print("\nLATEST NEWS")
pprint(context["latest_news"])