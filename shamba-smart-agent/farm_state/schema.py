from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field


# ==========================
# Soil
# ==========================

class SoilState(BaseModel):
    soil_type: Optional[str] = None
    soil_ph: Optional[float] = None


# ==========================
# Weather
# ==========================

class WeatherState(BaseModel):
    temperature: Optional[float] = None
    rainfall: Optional[float] = None
    humidity: Optional[float] = None
    altitude: Optional[float] = None


# ==========================
# Crop Activity
# ==========================

class CropActivityState(BaseModel):
    activity_id: int

    name: str

    scheduled: Optional[date] = None

    completed: Optional[date] = None

    status: str = "pending"

    notes: Optional[str] = None


# ==========================
# Crop
# ==========================

class CropState(BaseModel):
    crop_id: Optional[int] = None

    crop_name: str

    variety: str = "standard"

    acreage: Optional[float] = None

    days_after_planting: int = 0

    stage: Optional[str] = None

    activities: List[CropActivityState] = Field(
        default_factory=list
    )

    issues: List[str] = Field(
        default_factory=list
    )

    priority: int = 0


# ==========================
# Farm
# ==========================

class FarmState(BaseModel):
    farm_id: Optional[int] = None

    farm_name: str

    location: Optional[str] = None

    latitude: Optional[float] = None

    longitude: Optional[float] = None

    size_acres: Optional[float] = None

    soil: SoilState = Field(
        default_factory=SoilState
    )

    weather: WeatherState = Field(
        default_factory=WeatherState
    )

    crops: List[CropState] = Field(
        default_factory=list
    )

    active_risks: List[str] = Field(
        default_factory=list
    )

    recommendations: List[str] = Field(
        default_factory=list
    )

    agro_zone: Optional[str] = None


# ==========================
# Farmer
# ==========================

class FarmerState(BaseModel):
    farmer_id: Optional[int] = None

    farms: List[FarmState] = Field(
        default_factory=list
    )


# ==========================
# Planner Action
# ==========================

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