from farm_state.schema import CropState


def add_crop_to_farm(
    farm_state,
    crop_name,
    variety="standard",
    acreage=None,
    days_after_planting=0,
    stage=None,
):
    """
    Add a crop to the farm state.

    Parameters
    ----------
    crop_name : str
    variety : str
    acreage : float
    days_after_planting : int
    stage : str
        Current crop growth stage.
    """

    farm_state.crops.append(
        CropState(
            crop_name=crop_name,
            variety=variety,
            acreage=acreage,
            days_after_planting=days_after_planting,
            stage=stage,
        )
    )

    return farm_state