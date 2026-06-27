import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Plus, Trash2, Eye, MapPin, Sprout, X } from "lucide-react";
import { toast } from "sonner";

import AddFarmModal from "../components/AddFarmModal";
import AddCropModal from "../components/AddCropModal";
import { farmsApi, cropsApi } from "../utils/api";

export interface Crop {
  id: string;
  name: string;
  emoji: string;
  status: "healthy" | "warning" | "risk";
  stage: string;
  plantedDate: string;
  plantingDate?: string;
  farmId?: string;
  farmName?: string;
  farmLocation?: string;
  activities?: any[];
  hasSensors?: boolean;
  recommendationReasons?: any;
}

export interface Farm {
  id: string;
  name: string;
  location: string;
  size: string;
  crops: Crop[];
  soilType?: string;
  soilPh?: string;
  hasSensors?: boolean;
  humidity?: string;
  altitude?: string;
  rainfall?: string;
  temperature?: string;
}

export default function Farms() {
  const navigate = useNavigate();

  const [farms, setFarms] = useState<Farm[]>([]);
  const [showAddFarm, setShowAddFarm] = useState(false);
  const [showAddCrop, setShowAddCrop] = useState(false);
  const [farmToAddCrop, setFarmToAddCrop] = useState<Farm | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [farmToDelete, setFarmToDelete] = useState<Farm | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFarms();
  }, []);

  const formatCrop = (crop: any, farm: any): Crop => ({
    id: String(crop.id),
    name: crop.name,
    emoji: crop.emoji || "🌱",
    status: crop.health_status || crop.status || "healthy",
    stage: crop.current_stage || crop.stage || "Growing",
    plantedDate: crop.planted_date || crop.plantedDate || "Not set",
    plantingDate: crop.plantingDate,
    farmId: String(farm.id),
    farmName: farm.name,
    farmLocation: farm.location,
    hasSensors: crop.has_sensors ?? crop.hasSensors ?? false,
    activities: crop.activities || [],
  });

  const formatFarm = (farm: any): Farm => ({
    id: String(farm.id),
    name: farm.name,
    location: farm.location,
    size: farm.size ? String(farm.size) : "",
    crops: (farm.crops || []).map((crop: any) => formatCrop(crop, farm)),
    soilType: farm.soil_type || farm.soilType || "",
    soilPh: farm.soil_ph ? String(farm.soil_ph) : farm.soilPh || "",
    hasSensors: farm.has_sensors ?? farm.hasSensors ?? false,
    humidity: farm.humidity ? String(farm.humidity) : "",
    altitude: farm.altitude ? String(farm.altitude) : "",
    rainfall: farm.rainfall ? String(farm.rainfall) : "",
    temperature: farm.temperature ? String(farm.temperature) : "",
  });

  const syncLocalStorage = (updatedFarms: Farm[]) => {
    localStorage.setItem("farms", JSON.stringify(updatedFarms));

    const allCrops = updatedFarms.flatMap((farm) =>
      (farm.crops || []).map((crop) => ({
        ...crop,
        farmId: farm.id,
        farmName: farm.name,
        farmLocation: farm.location,
      }))
    );

    localStorage.setItem("selectedCrops", JSON.stringify(allCrops));
  };

  const loadFarms = async () => {
    try {
      setLoading(true);

      const response = await farmsApi.getAll();
      const formattedFarms = (response.farms || []).map(formatFarm);

      setFarms(formattedFarms);
      syncLocalStorage(formattedFarms);
    } catch (error: any) {
      toast.error(error.message || "Failed to load farms");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFarm = async (farm: {
    name: string;
    location: string;
    size: string;
    soilType: string;
    soilPh: string;
    hasSensors: boolean;
    humidity?: string;
    altitude?: string;
    rainfall?: string;
    temperature?: string;
  }) => {
    try {
      const response = await farmsApi.create({
        name: farm.name,
        location: farm.location,
        size: farm.size,
        soilType: farm.soilType,
        soilPh: farm.soilPh,
        hasSensors: farm.hasSensors,
        humidity: farm.humidity,
        altitude: farm.altitude,
        rainfall: farm.rainfall,
        temperature: farm.temperature,
      });

      const newFarm = formatFarm({
        ...response.farm,
        crops: [],
      });

      const updatedFarms = [newFarm, ...farms];

      setFarms(updatedFarms);
      syncLocalStorage(updatedFarms);

      setShowAddFarm(false);
      toast.success("Farm added successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to add farm");
    }
  };

  const openAddCropFlow = () => {
    if (farms.length === 0) {
      toast.error("Please add a farm first");
      return;
    }

    if (farms.length === 1) {
      const selectedFarm = farms[0];

      setFarmToAddCrop(selectedFarm);
      localStorage.setItem("selectedFarm", JSON.stringify(selectedFarm));
    } else {
      setFarmToAddCrop(null);
      localStorage.removeItem("selectedFarm");
    }

    setShowAddCrop(true);
  };

const handleAddCrop = async (crop: any) => {
  const targetFarmId =
    crop.farmId ||
    crop.farm_id ||
    farmToAddCrop?.id ||
    JSON.parse(localStorage.getItem("selectedFarm") || "null")?.id;
    

  const cropName = crop.name || crop.crop_name;

  if (!targetFarmId) {
    toast.error("Please select a farm first");
    return;
  }

  if (!cropName) {
    toast.error("Crop name is missing");
    return;
  }

  const targetFarm = farms.find(
    (farm) => String(farm.id) === String(targetFarmId)
  );

  if (!targetFarm) {
    toast.error("Selected farm was not found");
    return;
  }

  try {
    const response = await cropsApi.create({
      farmId: targetFarmId,
      farm_id: targetFarmId,
      name: cropName,
      crop_name: cropName,
      emoji: crop.emoji || "🌱",
      variety: crop.variety || "standard",
      soilType: crop.soilType || crop.soil_type || targetFarm.soilType || "loamy",
      soil_type: crop.soilType || crop.soil_type || targetFarm.soilType || "loamy",
      plantedDate:
        crop.plantedDate ||
        crop.plantedAt ||
        crop.planted_at ||
        crop.plantingDate ||
        new Date().toISOString().split("T")[0],
      planted_at:
        crop.plantedDate ||
        crop.plantedAt ||
        crop.planted_at ||
        crop.plantingDate ||
        new Date().toISOString().split("T")[0],
      hasSensors: crop.hasSensors ?? crop.has_sensors ?? false,
      has_sensors: crop.hasSensors ?? crop.has_sensors ?? false,
      stage: crop.stage || "planting",
      status: crop.status || "healthy",
    });

    const savedCrop = formatCrop(response.crop, targetFarm);

    const updatedFarms = farms.map((farm) => {
      if (String(farm.id) !== String(targetFarmId)) return farm;

      return {
        ...farm,
        crops: [...(farm.crops || []), savedCrop],
      };
    });

    setFarms(updatedFarms);
    syncLocalStorage(updatedFarms);

    const updatedSelectedFarm = updatedFarms.find(
      (farm) => String(farm.id) === String(targetFarmId)
    );

    if (updatedSelectedFarm) {
      localStorage.setItem("selectedFarm", JSON.stringify(updatedSelectedFarm));
    }

    setFarmToAddCrop(null);
    setShowAddCrop(false);
    toast.success("Crop added successfully!");
  } catch (error: any) {
    toast.error(error.message || "Failed to add crop");
  }
};

  const handleViewCrops = (farm: Farm) => {
    const freshFarm = farms.find((item) => item.id === farm.id) || farm;

    localStorage.setItem("selectedFarm", JSON.stringify(freshFarm));
    localStorage.setItem("selectedCrops", JSON.stringify(freshFarm.crops || []));

    navigate("/evaluate");
  };

  const initiateDelete = (farm: Farm) => {
    setFarmToDelete(farm);
    setDeleteReason("");
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setFarmToDelete(null);
    setDeleteReason("");
  };

  const handleDeleteFarm = async () => {
    if (!farmToDelete) {
      toast.error("No farm selected");
      return;
    }

    if (!deleteReason) {
      toast.error("Please select a reason");
      return;
    }

    try {
      await farmsApi.delete(farmToDelete.id);

      const updatedFarms = farms.filter((farm) => farm.id !== farmToDelete.id);

      setFarms(updatedFarms);
      syncLocalStorage(updatedFarms);

      const selectedFarm = JSON.parse(
        localStorage.getItem("selectedFarm") || "null"
      );

      if (selectedFarm?.id === farmToDelete.id) {
        localStorage.removeItem("selectedFarm");
      }

      toast.success(`Farm deleted: ${deleteReason}`);
      closeDeleteModal();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete farm");
    }
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Farms & Crops
        </h1>

        <p className="text-gray-600">Manage your farms and crops</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        <div className="bg-white rounded-2xl p-1 shadow-sm border border-gray-100 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setShowAddFarm(true)}
            className="py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Farm
          </button>

          <button
            type="button"
            onClick={openAddCropFlow}
            className="py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <Sprout className="w-5 h-5" />
            Add Crop
          </button>
        </div>

        {loading ? (
          <div className="text-center py-10 bg-white rounded-2xl">
            <p className="text-gray-500">Loading farms...</p>
          </div>
        ) : farms.length > 0 ? (
          <div className="space-y-3">
            {farms.map((farm) => (
              <div
                key={farm.id}
                onClick={() => handleViewCrops(farm)}
                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
              >
                <h3 className="font-bold text-gray-900 text-lg mb-2">
                  {farm.name}
                </h3>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="w-4 h-4" />
                    <span>{farm.location}</span>
                  </div>

                  <p className="text-sm text-gray-600">
                    Size: <span className="font-medium">{farm.size || "Not set"}</span>
                  </p>

                  <p className="text-sm text-green-600 font-medium">
                    {(farm.crops || []).length} crop
                    {(farm.crops || []).length !== 1 ? "s" : ""}
                  </p>
                </div>

                <div
                  className="grid grid-cols-2 gap-2 mt-4"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => handleViewCrops(farm)}
                    className="py-2 border-2 border-green-600 text-green-600 rounded-lg font-medium hover:bg-green-50 flex items-center justify-center gap-2 text-sm"
                  >
                    <Eye className="w-4 h-4" />
                    View Crops
                  </button>

                  <button
                    type="button"
                    onClick={() => initiateDelete(farm)}
                    className="py-2 border-2 border-red-600 text-red-600 rounded-lg font-medium hover:bg-red-50 flex items-center justify-center gap-2 text-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 bg-white rounded-2xl">
            <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No farms added yet</p>
          </div>
        )}
      </div>

      <AddFarmModal
        open={showAddFarm}
        onClose={() => setShowAddFarm(false)}
        onAdd={handleAddFarm}
      />

      <AddCropModal
        open={showAddCrop}
        onClose={() => {
          setShowAddCrop(false);
          setFarmToAddCrop(null);
        }}
        onAdd={handleAddCrop}
        selectedFarmId={farmToAddCrop?.id || ""}
      />

      {showDeleteModal && farmToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <h3 className="font-bold text-gray-900 text-lg">Delete Farm</h3>

              <button
                type="button"
                onClick={closeDeleteModal}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-gray-700">
                Why are you deleting{" "}
                <span className="font-semibold">{farmToDelete.name}</span>?
              </p>

              {[
                "Sold",
                "Destroyed by natural disaster",
                "Stolen",
                "No longer farming",
                "Other",
              ].map((reason) => (
                <button
                  type="button"
                  key={reason}
                  onClick={() => setDeleteReason(reason)}
                  className={`w-full p-3 rounded-xl border-2 text-left ${
                    deleteReason === reason
                      ? "border-red-600 bg-red-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {reason}
                </button>
              ))}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  className="py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDeleteFarm}
                  disabled={!deleteReason}
                  className="py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white rounded-xl font-medium"
                >
                  Delete Farm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}