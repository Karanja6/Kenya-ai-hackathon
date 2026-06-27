from typing import List, Optional

from farm_state.schema import (
    CropActivityState,
    CropState,
    FarmerState,
    FarmState,
)


# ==========================================================
# FARMER
# ==========================================================

def build_farmer_state(
    farmer_id: Optional[int] = None,
    farms: Optional[List[FarmState]] = None,
) -> FarmerState:
    """
    Build a FarmerState.

    Eventually this function will load the farmer,
    farms, crops and activities from PostgreSQL.
    """

    return FarmerState(
        farmer_id=farmer_id,
        farms=farms or [],
    )


# ==========================================================
# FARM
# ==========================================================

def add_farm(
    farmer_state: FarmerState,
    farm_state: FarmState,
) -> FarmerState:
    """
    Attach a farm to a farmer.
    """

    farmer_state.farms.append(farm_state)

    return farmer_state


# ==========================================================
# CROP
# ==========================================================

def add_crop(
    farm_state: FarmState,
    crop_state: CropState,
) -> FarmState:
    """
    Attach a crop to a farm.
    """

    farm_state.crops.append(crop_state)

    return farm_state


# ==========================================================
# ACTIVITY
# ==========================================================

def add_activity(
    crop_state: CropState,
    activity_state: CropActivityState,
) -> CropState:
    """
    Attach a scheduled activity to a crop.
    """

    crop_state.activities.append(activity_state)

    return crop_state


# ==========================================================
# LOOKUPS
# ==========================================================

def get_farm(
    farmer_state: FarmerState,
    farm_id: int,
) -> Optional[FarmState]:
    """
    Retrieve a farm by ID.
    """

    for farm in farmer_state.farms:
        if farm.farm_id == farm_id:
            return farm

    return None


def get_crop(
    farmer_state: FarmerState,
    crop_id: int,
) -> Optional[CropState]:
    """
    Retrieve a crop by ID.
    """

    for farm in farmer_state.farms:
        for crop in farm.crops:
            if crop.crop_id == crop_id:
                return crop

    return None