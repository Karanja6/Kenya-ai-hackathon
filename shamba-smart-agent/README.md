# Shamba Smart AI Farm Copilot

A production-ready Python backend that analyses smallholder farms in Kenya,
detects agronomic risks, and generates structured daily recommendations for
a farmer-facing dashboard.

---

## Architecture

```
shamba-smart-agent/
├── agent/
│   ├── brain.py                        ← Main pipeline entry point
│   ├── intelligence/
│   │   └── intelligence_engine.py      ← Aggregates weather/market/news/advisories
│   ├── tools/
│   │   ├── crop_growth_tool.py         ← Stage analysis from CSV
│   │   ├── disease_risk_tool.py        ← Disease detection engine
│   │   ├── disease_actions.py          ← Risk → action mapping
│   │   ├── farm_priority.py            ← Farm-level priority scoring
│   │   └── forecast_engine.py          ← 7-day risk forecast (Open-Meteo)
│   ├── fetchers/
│   │   ├── weather_fetcher.py          ← WeatherAPI integration
│   │   ├── market_fetcher.py           ← Market price data
│   │   ├── news_fetcher.py             ← RSS + NewsAPI
│   │   ├── advisory_fetcher.py         ← GraphRAG knowledge chunks
│   │   └── stage_fetcher.py            ← CSV-backed stage guidance
│   ├── memory/
│   │   └── memory_retriever.py         ← Crop history from backend API
│   └── copilot/
│       ├── context_manager.py          ← Builds LLM context dict
│       └── prompt_builder.py           ← Formats final LLM prompt
│
├── farm_state/
│   ├── schema.py                       ← Pydantic models (Farm/Crop/Weather)
│   ├── builder.py                      ← FarmState factory
│   └── farmer_builder.py              ← FarmerState + crop helpers
│
├── knowledge/
│   ├── crop_growth_stages.csv          ← Stage data for 6 crops
│   └── chunks/                         ← GraphRAG JSON advisory chunks
│
├── tests/
│   ├── test_brain.py
│   └── test_copilot.py
│
└── requirements.txt
```

---

## System Flow

```
FarmerState
    │
    ▼
run_brain()                 ← agent/brain.py
    │
    ├── _enrich_farm_weather()     ← WeatherAPI per farm
    │
    └── analyze_crop()             ← per crop
            │
            ├── analyze_crop_stage()    ← CSV stage lookup
            ├── water stress detection  ← rainfall vs water_min_mm
            ├── nutrient demand flags   ← NPK as demand, NOT fertilizer
            ├── detect_disease_risk()   ← humidity/rainfall model
            └── analyze_forecast_risks()  ← Open-Meteo 7-day
    │
    ▼
brain_output  →  create_daily_plan()  →  generate_tasks()  →  schedule_tasks()
                                                │
                                                ▼
                                    build_copilot_context()
                                                │
                                                ▼
                                         build_prompt()  →  LLM
```

---

## Quick Start

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Set environment variables (optional — system works without them)
export WEATHER_API_KEY=your_key_here
export NEWS_API_KEY=your_key_here

# 3. Run tests
python tests/test_brain.py
python tests/test_copilot.py
```

---

## Key Design Decisions

### NPK Columns = Nutrient Demand, NOT Fertilizer Instructions

The CSV columns `nitrogen_min_kg_ha`, `phosphorus_min_kg_ha`, etc.
represent **what the crop needs from the soil** at each growth stage.

The system flags when demand is elevated so advisors know the crop is
hungry — it does **not** prescribe those values as fertilizer doses.

### Priority Rules

| Condition | Priority |
|-----------|----------|
| ≥ 2 issues | HIGH |
| 1 issue | MEDIUM |
| 0 issues | LOW |

Farm priority = weighted sum of crop priorities × acreage.

### Memory / History

`MemoryRetriever` calls the Shamba Smart backend REST API to pull
crop activity history. When the backend is unavailable (e.g. in tests),
it gracefully returns `"No previous farm history available."` and the
rest of the pipeline continues unaffected.

### Forecast

Uses Open-Meteo (free, no API key needed). Falls back gracefully when
the network is restricted.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `WEATHER_API_KEY` | Optional | WeatherAPI.com key for live weather |
| `NEWS_API_KEY` | Optional | NewsAPI.org key for news feed |
| `DATABASE_URL` | Optional | PostgreSQL URL for farm data |

---

## Supported Crops

maize, beans, tomato, potato, cabbage, wheat

Additional crops can be added by appending rows to
`knowledge/crop_growth_stages.csv`.
