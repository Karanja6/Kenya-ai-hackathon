"""
Farm State Schema

All Pydantic models used across the Shamba Smart
AI Farm Copilot system.
"""

from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel, Field


# ──────────────────────────────────────────────
# Soil
# ──────────────────────────────────────────────

class SoilState(BaseModel):
    soil_type: Optional[str] = "loamy"
    soil_ph: Optional[float] = None


# ──────────────────────────────────────────────
# Weather
# ──────────────────────────────────────────────

class WeatherState(BaseModel):
    temperature: Optional[float] = None
    rainfall: Optional[float] = None
    humidity: Optional[float] = None
    altitude: Optional[float] = None
    wind_kph: Optional[float] = None
    condition: Optional[str] = None
    chance_of_rain: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


# ──────────────────────────────────────────────
# Crop
# ──────────────────────────────────────────────

class CropState(BaseModel):
    crop_id: Optional[str] = None
    crop_name: str
    variety: str = "standard"
    acreage: Optional[float] = None
    days_after_planting: int = 0
    stage: Optional[str] = None
    issues: List[str] = Field(default_factory=list)
    actions: List[str] = Field(default_factory=list)
    priority: int = 0


# ──────────────────────────────────────────────
# Farm
# ──────────────────────────────────────────────

class FarmState(BaseModel):
    farm_id: Optional[str] = None
    farm_name: str
    location: Optional[str] = "Nairobi"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    size_acres: Optional[float] = None

    soil: SoilState = Field(default_factory=SoilState)
    weather: WeatherState = Field(default_factory=WeatherState)

    crops: List[CropState] = Field(default_factory=list)
    active_risks: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    agro_zone: Optional[str] = None


# ──────────────────────────────────────────────
# Farmer
# ──────────────────────────────────────────────

class FarmerState(BaseModel):
    farmer_id: Optional[str] = None
    farms: List[FarmState] = Field(default_factory=list)


# ──────────────────────────────────────────────
# Action (output model)
# ──────────────────────────────────────────────

class FarmAction(BaseModel):
    action_code: str
    title: str
    priority: str
    crop: str
    variety: Optional[str] = None
    stage: Optional[str] = None
    acreage: Optional[float] = None
    farm: Optional[str] = None
    reason: Optional[str] = None
    recommendation: Optional[str] = None
    dosage: Optional[str] = None
