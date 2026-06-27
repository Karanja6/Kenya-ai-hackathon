from pprint import pprint

from agent.copilot.response_formatter import format_response

context = {
    "farm": "Kirinyaga",
    "crop": "maize",
    "weather": {},
    "market": [],
    "disease": [],
    "advisories": [],
    "news": [],
    "schedule": [],
}

response = format_response(
    "Irrigate your maize today.",
    context,
)

pprint(response)