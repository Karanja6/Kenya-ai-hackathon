from pprint import pprint

from agent.fetchers.news_fetcher import (
    fetch_news,
)

articles = fetch_news()

print(
    f"\nFetched {len(articles)} articles\n"
)

pprint(
    articles[:5]
)