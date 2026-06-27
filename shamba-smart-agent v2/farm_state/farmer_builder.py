"""
Farmer Builder

Helpers to construct FarmerState objects
and attach farms / crops.
"""

from farm_state.schema import FarmerState, FarmState, CropState


def build_farmer_state(farmer_id: str | None = None) -> FarmerState:
    return FarmerState(farmer_id=farmer_id, farms=[])


def add_farm(farmer_state: FarmerState, farm_state: FarmState) -> FarmerState:
    """Attach a FarmState to a FarmerState."""
    farmer_state.farms.append(farm_state)
    return farmer_state


def add_crop_to_farm(
    farm_state: FarmState,
    crop_name: str,
    variety: str = "standard",
    acreage: float | None = None,
    days_after_planting: int = 0,
    stage: str | None = None,
    crop_id: str | None = None,
) -> FarmState:
    """
    Append a CropState to a FarmState.
    """
    farm_state.crops.append(
        CropState(
            crop_id=crop_id,
            crop_name=crop_name,
            variety=variety,
            acreage=acreage,
            days_after_planting=days_after_planting,
            stage=stage,
        )
    )
    return farm_state
