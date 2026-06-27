from pprint import pprint

from agent.fetchers.farm_fetcher import (
    fetch_farm_data,
)

data = fetch_farm_data(
    user_id=1
)

pprint(data)