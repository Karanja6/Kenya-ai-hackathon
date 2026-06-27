from pprint import pprint

from agent.fetchers.advisory_fetcher import (
    fetch_advisories,
)

results = fetch_advisories(
    "maize"
)

print(
    f"Found {len(results)} advisories"
)

pprint(results[:5])