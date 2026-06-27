from pprint import pprint

from agent.tools.news_intelligence import (
    analyze_news,
)

news = [
    "Government warns farmers about armyworm outbreak in maize farms.",
    "Heavy drought expected in Rift Valley.",
]

result = analyze_news(
    news,
    "maize",
)

pprint(result)
