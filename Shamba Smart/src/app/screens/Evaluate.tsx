import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Sprout,
  Plus,
  ChevronRight,
  ArrowLeft,
  Sparkles,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import AddCropModal from "../components/AddCropModal";
import { cropsApi, recommendationApi } from "../utils/api";

interface Crop {
  id: string;
  name: string;
  emoji: string;
  status: "healthy" | "warning" | "risk";
  stage: string;
  plantedDate: string;
  plantingDate?: string;
  plantedAt?: string;
  planted_at?: string;
  variety?: string;
  soilType?: string;
  farmId?: string;
  farmName?: string;
  farmLocation?: string;
  hasSensors?: boolean;
  activities?: any[];
}

interface Farm {
  id: string;
  name: string;
  location: string;
  size?: string;
  crops: Crop[];
  soilType?: string;
  soil_type?: string;
  soilPh?: string | number;
  soil_ph?: string | number;
  hasSensors?: boolean;
  temperature?: string | number;
  rainfall?: string | number;
  humidity?: string | number;
  altitude?: string | number;
}

interface Recommendation {
  crop: string;
  best_variety?: string;
  score?: number;
  confidence?: number;
  confidence_label?: string;
  reasons?: string[];
  alternatives?: { variety: string; score: number }[];
}

const cropEmoji = (crop: string) => {
  const name = crop.toLowerCase();

  if (name.includes("maize")) return "🌽";
  if (name.includes("tomato")) return "🍅";
  if (name.includes("bean") || name.includes("soy")) return "🫘";
  if (name.includes("coffee")) return "☕";
  if (name.includes("rice")) return "🌾";
  if (name.includes("potato")) return "🥔";
  if (name.includes("onion")) return "🧅";
  if (name.includes("orange") || name.includes("lemon")) return "🍊";
  if (name.includes("banana")) return "🍌";
  if (name.includes("pumpkin")) return "🎃";

  return "🌱";
};

export default function Evaluate() {
  const navigate = useNavigate();

  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [showAddCrop, setShowAddCrop] = useState(false);
  const [loading, setLoading] = useState(true);

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recommendLoading, setRecommendLoading] = useState(false);

  const formatCrop = (crop: any, farm?: Farm | null): Crop => ({
    id: String(crop.id),
    name: crop.name,
    emoji: crop.emoji || "🌱",
    status: crop.health_status || crop.status || "healthy",
    stage: crop.current_stage || crop.stage || "Growing",
    plantedDate:
  crop.planted_at ||
  crop.plantedDate ||
  crop.plantingDate ||
  crop.plantedAt ||
  "Not set",
    plantingDate: crop.plantingDate,
    plantedAt: crop.planted_at || crop.plantedAt || "",
    planted_at: crop.planted_at || crop.plantedAt || "",
    variety: crop.variety || "standard",
    soilType:
      crop.soil_type || crop.soilType || farm?.soil_type || farm?.soilType || "",
    farmId: String(crop.farm_id || crop.farmId || farm?.id || ""),
    farmName: crop.farmName || farm?.name || "",
    farmLocation: crop.farmLocation || farm?.location || "",
    hasSensors: crop.has_sensors ?? crop.hasSensors ?? false,
    activities: crop.activities || [],
  });

  const loadSelectedFarm = async () => {
    try {
      setLoading(true);

      const savedFarm = JSON.parse(
        localStorage.getItem("selectedFarm") || "null"
      );

      if (!savedFarm?.id) {
        setSelectedFarm(null);
        setCrops([]);
        return;
      }

      const farm: Farm = {
        ...savedFarm,
        id: String(savedFarm.id),
        crops: savedFarm.crops || [],
      };

      const response = await cropsApi.getByFarm(farm.id);

      const backendCrops = (response.crops || []).map((crop: any) =>
        formatCrop(crop, farm)
      );

      const updatedFarm = {
        ...farm,
        crops: backendCrops,
      };

      setSelectedFarm(updatedFarm);
      setCrops(backendCrops);

      localStorage.setItem("selectedFarm", JSON.stringify(updatedFarm));
      localStorage.setItem("selectedCrops", JSON.stringify(backendCrops));
    } catch (error: any) {
      toast.error(error.message || "Failed to load crops");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSelectedFarm();
  }, []);

  const handleRecommendCrops = async () => {
    if (!selectedFarm) {
      toast.error("Please select a farm first");
      return;
    }

    const soilType = selectedFarm.soil_type || selectedFarm.soilType;
    const soilPh = selectedFarm.soil_ph ?? selectedFarm.soilPh;
    const temperature = selectedFarm.temperature;
    const rainfall = selectedFarm.rainfall;
    const humidity = selectedFarm.humidity;
    const altitude = selectedFarm.altitude;

    if (
      !soilType ||
      soilPh === undefined ||
      temperature === undefined ||
      rainfall === undefined ||
      humidity === undefined ||
      altitude === undefined
    ) {
      toast.error(
        "Farm is missing soil pH, temperature, rainfall, humidity, altitude, or soil type"
      );
      return;
    }

    try {
      setRecommendLoading(true);

      const result = await recommendationApi.recommend({
        location: selectedFarm.location,
        soil_type: String(soilType),
        soil_ph: Number(soilPh),
        temperature: Number(temperature),
        rainfall: Number(rainfall),
        humidity: Number(humidity),
        altitude: Number(altitude),
      });

      const recs =
        result?.data?.recommendations ||
        result?.recommendations ||
        result?.data ||
        [];

      setRecommendations(Array.isArray(recs) ? recs : []);
      toast.success("Smart recommendations generated");
    } catch (error: any) {
      toast.error(error.message || "Failed to generate recommendations");
    } finally {
      setRecommendLoading(false);
    }
  };

  const handleAddCrop = async (crop: any) => {
    if (!selectedFarm?.id) {
      toast.error("No farm was selected");
      return;
    }

    try {
      const today = new Date().toISOString().split("T")[0];

      const response = await cropsApi.create({
        farmId: selectedFarm.id,
        name: crop.name,
        emoji: crop.emoji || "🌱",
        variety: crop.variety || "standard",
        soilType:
          crop.soilType || selectedFarm.soil_type || selectedFarm.soilType || "",
        plantedDate: crop.plantedAt || crop.planted_at || today,
        hasSensors: crop.hasSensors || false,
      });

      const savedCrop = formatCrop(response.crop, selectedFarm);
      const updatedCrops = [...crops, savedCrop];

      const updatedFarm = {
        ...selectedFarm,
        crops: updatedCrops,
      };

      setCrops(updatedCrops);
      setSelectedFarm(updatedFarm);

      localStorage.setItem("selectedFarm", JSON.stringify(updatedFarm));
      localStorage.setItem("selectedCrops", JSON.stringify(updatedCrops));

      setShowAddCrop(false);
      toast.success("Crop added successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to add crop");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-100 text-green-700 border-green-200";
      case "warning":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "risk":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

const getStatusIcon = (status: string) => {
  switch (status) {
    case "healthy":
      return "🟢";
    case "warning":
      return "🟡";
    case "risk":
      return "🔴";
    default:
      return "⚪";
  }
};

const formatDate = (date?: string) => {
  if (!date || date === "Not set") return "Not set";

  try {
    return new Date(date).toLocaleDateString("en-KE", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return date;
  }
};

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-5 border-b border-gray-200">
        <button
          type="button"
          onClick={() => navigate("/farms")}
          className="flex items-center gap-2 text-gray-700 hover:text-green-700 mb-4 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Back to Farms</span>
        </button>

        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          {selectedFarm ? `${selectedFarm.name} Crops` : "My Crops"}
        </h1>

        <p className="text-gray-600">
          {selectedFarm
            ? `${selectedFarm.location} • Track and manage your crops`
            : "Track and manage your crops"}
        </p>
      </div>

      <div className="px-4 py-6 space-y-4">
        <button
          type="button"
          onClick={handleRecommendCrops}
          disabled={recommendLoading || !selectedFarm}
          className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          {recommendLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Sparkles className="w-5 h-5" />
          )}
          {recommendLoading ? "Generating..." : "Smart Recommendations"}
        </button>

        {recommendations.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">
            <div>
              <h2 className="font-bold text-gray-900">Smart Recommendations</h2>
              <p className="text-sm text-gray-500">
                Based on this farm&apos;s soil, weather, rainfall, pH, humidity,
                and altitude.
              </p>
            </div>

            {recommendations.map((item, index) => (
              <div
                key={`${item.crop}-${index}`}
                className="border border-green-100 bg-green-50 rounded-2xl p-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center text-3xl flex-shrink-0">
                    {cropEmoji(item.crop)}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-gray-900 capitalize">
                          {item.crop}
                        </h3>

                        <span className="inline-block mt-1 text-xs font-semibold px-2 py-1 rounded-full bg-green-100 text-green-700 border border-green-200">
                          Recommended
                        </span>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-green-700">
                          {Number(item.score || 0).toFixed(1)}%
                        </p>
                        <p className="text-xs text-gray-500">
                          {item.confidence_label || "Confidence"}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-gray-600 mt-2">
                      Best variety:{" "}
                      <span className="font-medium">
                        {item.best_variety || "standard"}
                      </span>
                    </p>

                    {item.reasons && item.reasons.length > 0 && (
                      <div className="mt-3 space-y-1">
                        {item.reasons.map((reason, reasonIndex) => (
                          <p key={reasonIndex} className="text-sm text-gray-700">
                            {reason}.
                          </p>
                        ))}
                      </div>
                    )}

                    {item.alternatives && item.alternatives.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs font-semibold text-gray-500 mb-1">
                          Alternative varieties
                        </p>

                        <div className="flex flex-wrap gap-2">
                          {item.alternatives.map((alternative, altIndex) => (
                            <span
                              key={altIndex}
                              className="text-xs bg-white border border-green-100 text-gray-700 px-2 py-1 rounded-full"
                            >
                              {alternative.variety}{" "}
                              {Number(alternative.score || 0).toFixed(1)}%
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (!selectedFarm?.id) {
              toast.error("No farm was selected. Go back and choose a farm.");
              return;
            }

            setShowAddCrop(true);
          }}
          className="w-full py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" />
          Add New Crop
        </button>

        {loading ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-gray-100">
            <p className="text-gray-500">Loading crops...</p>
          </div>
        ) : crops.length > 0 ? (
          <div className="space-y-3">
            {crops.map((crop) => (
              <div
                key={crop.id}
                onClick={() =>
                  navigate(`/evaluate/${crop.id}`, {
                    state: { crop, farm: selectedFarm },
                  })
                }
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-center gap-4 p-4">
                  <div className="w-16 h-16 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0 text-3xl">
                    {crop.emoji}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 text-lg">
                        {crop.name}
                      </h3>

                      <span className="text-lg">
                        {getStatusIcon(crop.status)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-full border ${getStatusColor(
                          crop.status
                        )}`}
                      >
                        {crop.status.charAt(0).toUpperCase() +
                          crop.status.slice(1)}
                      </span>

                      <span className="text-xs text-gray-500">•</span>

                      <span className="text-xs text-gray-600">
                        {crop.stage}
                      </span>
                    </div>

                    <p className="text-sm text-gray-500">
                      Variety: {crop.variety || "standard"}
                    </p>

                    <p className="text-sm text-gray-500">
                      Soil: {crop.soilType || "Not set"}
                    </p>

                    <p className="text-sm text-gray-500">
                      Planted: {formatDate(crop.plantedDate)}
                    </p>
                  </div>

                  <ChevronRight className="w-6 h-6 text-gray-400 flex-shrink-0" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-gray-100">
            <Sprout className="w-16 h-16 text-gray-300 mx-auto mb-4" />

            <p className="text-gray-500 mb-2">
              {selectedFarm ? "No crops added yet" : "No farm selected"}
            </p>

            <p className="text-sm text-gray-400">
              {selectedFarm
                ? 'Click "Add New Crop" above to get started'
                : "Go back to Farms and select a farm first"}
            </p>
          </div>
        )}
      </div>

      <AddCropModal
        open={showAddCrop}
        onClose={() => setShowAddCrop(false)}
        onAdd={handleAddCrop}
        selectedFarmId={selectedFarm?.id || ""}
      />
    </div>
  );
}