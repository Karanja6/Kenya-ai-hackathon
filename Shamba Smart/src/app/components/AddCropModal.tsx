import { useState, useEffect } from "react";
import { X, Sprout, Plus, ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { recommendationApi } from "../utils/api";

interface AddCropModalProps {
  open: boolean;
  onClose: () => void;
  onAdd?: (crop: any) => void;
  onUpdate?: (crop: any, farmId: string) => void;
  cropToEdit?: any | null;
  editFarmId?: string;
  selectedFarmId?: string;
}

interface Farm {
  id: string;
  name: string;
  location: string;
  size?: string;
  soilType?: string;
  soil_type?: string;
  soilPh?: string | number;
  soil_ph?: string | number;
  temperature?: string | number;
  rainfall?: string | number;
  humidity?: string | number;
  altitude?: string | number;
  crops?: any[];
}

interface Recommendation {
  crop: string;
  best_variety?: string;
  score?: number;
  confidence_label?: string;
  reasons?: string[];
  alternatives?: { variety: string; score: number }[];
}

const MANUAL_CROPS = [
  { name: "Maize", emoji: "🌽", varieties: ["sweet", "dent", "flint", "standard"] },
  { name: "Beans", emoji: "🫘", varieties: ["common", "kidney", "black", "standard"] },
  { name: "Tomato", emoji: "🍅", varieties: ["cherry", "roma", "beefsteak", "standard"] },
  { name: "Cabbage", emoji: "🥬", varieties: ["green", "red", "savoy", "standard"] },
  { name: "Potato", emoji: "🥔", varieties: ["irish", "sweet", "standard"] },
  { name: "Carrot", emoji: "🥕", varieties: ["nantes", "danvers", "standard"] },
  { name: "Kale", emoji: "🥬", varieties: ["sukuma", "collard", "standard"] },
  { name: "Wheat", emoji: "🌾", varieties: ["hard red", "soft red", "durum", "standard"] },
  { name: "Rice", emoji: "🌾", varieties: ["basmati", "jasmine", "standard"] },
];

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

export default function AddCropModal({
  open,
  onClose,
  onAdd,
  onUpdate,
  cropToEdit,
  editFarmId,
  selectedFarmId,
}: AddCropModalProps) {
  const isEditing = !!cropToEdit;

  const [step, setStep] = useState<"choice" | "smart" | "manual" | "form">(
    "choice"
  );

  const [entryMode, setEntryMode] = useState<"smart" | "manual">("manual");

  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState("");
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recommendLoading, setRecommendLoading] = useState(false);

  const [selectedCrop, setSelectedCrop] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🌱");
  const [variety, setVariety] = useState("standard");
  const [plantedAt, setPlantedAt] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [hasSensors, setHasSensors] = useState(false);

  useEffect(() => {
    if (!open) return;

    const storedFarms: Farm[] = JSON.parse(localStorage.getItem("farms") || "[]");
    const storedSelectedFarm = JSON.parse(
      localStorage.getItem("selectedFarm") || "null"
    );

    setFarms(storedFarms);

    const defaultFarmId =
      selectedFarmId ||
      editFarmId ||
      cropToEdit?.farmId ||
      cropToEdit?.farm_id ||
      storedSelectedFarm?.id ||
      "";

    if (cropToEdit) {
      setStep("form");
      setEntryMode("manual");
      setSelectedCrop(cropToEdit.name || "");
      setSelectedEmoji(cropToEdit.emoji || "🌱");
      setVariety(cropToEdit.variety || "standard");
      setPlantedAt(
        cropToEdit.plantedAt ||
          cropToEdit.planted_at ||
          cropToEdit.plantingDate ||
          cropToEdit.plantedDate ||
          new Date().toISOString().split("T")[0]
      );
      setHasSensors(cropToEdit.hasSensors || cropToEdit.has_sensors || false);
      setSelectedFarm(defaultFarmId);
    } else {
      resetForm(defaultFarmId);
    }
  }, [open, cropToEdit, editFarmId, selectedFarmId]);

  const resetForm = (farmId = "") => {
    setStep("choice");
    setEntryMode("manual");
    setSelectedFarm(farmId);
    setRecommendations([]);
    setSelectedCrop("");
    setSelectedEmoji("🌱");
    setVariety("standard");
    setPlantedAt(new Date().toISOString().split("T")[0]);
    setHasSensors(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const selectedFarmDetails = farms.find(
    (farm) => String(farm.id) === String(selectedFarm)
  );

  const farmSoilType =
    selectedFarmDetails?.soilType || selectedFarmDetails?.soil_type || "";

  const farmSoilPh =
    selectedFarmDetails?.soilPh || selectedFarmDetails?.soil_ph || "";

  const shouldShowFarmSelector = !selectedFarm && farms.length > 1;

  const selectedManualCrop = MANUAL_CROPS.find(
    (item) => item.name === selectedCrop
  );

  const handleFarmChange = (farmId: string) => {
    setSelectedFarm(farmId);

    const farm = farms.find((item) => String(item.id) === String(farmId));
    if (farm) localStorage.setItem("selectedFarm", JSON.stringify(farm));
  };

  const handleSmartRecommendations = async () => {
    if (!selectedFarmDetails) {
      toast.error("Please select a farm first");
      return;
    }

    const soilType = selectedFarmDetails.soil_type || selectedFarmDetails.soilType;
    const soilPh = selectedFarmDetails.soil_ph ?? selectedFarmDetails.soilPh;
    const temperature = selectedFarmDetails.temperature;
    const rainfall = selectedFarmDetails.rainfall;
    const humidity = selectedFarmDetails.humidity;
    const altitude = selectedFarmDetails.altitude;

    if (
      !soilType ||
      soilPh === undefined ||
      temperature === undefined ||
      rainfall === undefined ||
      humidity === undefined ||
      altitude === undefined
    ) {
      toast.error(
        "Farm is missing soil type, soil pH, temperature, rainfall, humidity, or altitude"
      );
      return;
    }

    try {
      setRecommendLoading(true);

      const result = await recommendationApi.recommend({
        location: selectedFarmDetails.location,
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
      setStep("smart");
      toast.success("Smart recommendations generated");
    } catch (error: any) {
      toast.error(error.message || "Failed to generate recommendations");
    } finally {
      setRecommendLoading(false);
    }
  };

  const selectRecommendedCrop = (item: Recommendation) => {
    setEntryMode("smart");
    setSelectedCrop(item.crop);
    setSelectedEmoji(cropEmoji(item.crop));
    setVariety(item.best_variety || "standard");
    setStep("form");
  };

  const chooseManualCrop = (cropName: string) => {
    const crop = MANUAL_CROPS.find((item) => item.name === cropName);

    setEntryMode("manual");
    setSelectedCrop(cropName);
    setSelectedEmoji(crop?.emoji || "🌱");
    setVariety(crop?.varieties?.[0] || "standard");
  };

  const saveCropDirectlyToFarm = (crop: any, farmId: string) => {
    const storedFarms: Farm[] = JSON.parse(localStorage.getItem("farms") || "[]");

    const updatedFarms = storedFarms.map((farm) => {
      if (String(farm.id) !== String(farmId)) return farm;

      if (isEditing) {
        return {
          ...farm,
          crops: (farm.crops || []).map((existingCrop: any) =>
            String(existingCrop.id) === String(crop.id) ? crop : existingCrop
          ),
        };
      }

      return {
        ...farm,
        crops: [...(farm.crops || []), crop],
      };
    });

    localStorage.setItem("farms", JSON.stringify(updatedFarms));

    const updatedSelectedFarm = updatedFarms.find(
      (farm) => String(farm.id) === String(farmId)
    );

    if (updatedSelectedFarm) {
      localStorage.setItem("selectedFarm", JSON.stringify(updatedSelectedFarm));
    }
  };

  const handleSubmit = () => {
    if (!selectedFarm) {
      toast.error("Please select a farm");
      return;
    }

    if (!selectedCrop) {
      toast.error("Please select crop");
      return;
    }

    if (!variety) {
      toast.error("Please select crop variety");
      return;
    }

    if (!farmSoilType) {
      toast.error("Selected farm has no soil type. Please edit farm details.");
      return;
    }

    if (!plantedAt) {
      toast.error("Please select planting date");
      return;
    }

    const cropId = cropToEdit?.id || Date.now().toString();

    const savedCrop = {
      id: cropId,
      name: selectedCrop,
      emoji: selectedEmoji || "🌱",
      variety,
      soilType: String(farmSoilType).toLowerCase(),
      soil_type: String(farmSoilType).toLowerCase(),
      plantedAt,
      planted_at: plantedAt,
      plantingDate: plantedAt,
      plantedDate: plantedAt,
      hasSensors,
      farmId: selectedFarm,
      farmName: selectedFarmDetails?.name || "",
      farmLocation: selectedFarmDetails?.location || "",
      status: cropToEdit?.status || "healthy",
      stage: cropToEdit?.stage || "Growing",
    };

    if (isEditing) {
      if (onUpdate) onUpdate(savedCrop, selectedFarm);
      else saveCropDirectlyToFarm(savedCrop, selectedFarm);

      toast.success("Crop updated successfully");
    } else {
      if (onAdd) onAdd(savedCrop);
      else saveCropDirectlyToFarm(savedCrop, selectedFarm);

      toast.success(`${selectedCrop} added successfully`);
    }

    resetForm();
    onClose();
  };

  if (!open) return null;

  const isSubmitDisabled =
    !selectedFarm || !selectedCrop || !variety || !farmSoilType || !plantedAt;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between p-5 border-b">
          <div className="flex items-center gap-3">
            {step !== "choice" && !isEditing && (
              <button
                type="button"
                onClick={() => setStep("choice")}
                className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}

            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <Sprout className="w-5 h-5 text-green-600" />
            </div>

            <div>
              <h3 className="font-bold text-lg">
                {isEditing
                  ? "Edit Crop"
                  : step === "choice"
                  ? "Add Crop"
                  : step === "smart"
                  ? "Smart Recommendations"
                  : entryMode === "smart"
                  ? selectedCrop
                  : "Add Manually"}
              </h3>

              <p className="text-xs text-gray-500">
                {selectedFarmDetails
                  ? `${selectedFarmDetails.name} • ${selectedFarmDetails.location}`
                  : "Select farm to continue"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {shouldShowFarmSelector && (
            <div>
              <label className="block text-sm font-semibold mb-2">
                Select Farm *
              </label>

              <select
                value={selectedFarm}
                onChange={(event) => handleFarmChange(event.target.value)}
                className="w-full px-4 py-3 border rounded-xl bg-white"
              >
                <option value="">Choose a farm</option>

                {farms.map((farm) => (
                  <option key={farm.id} value={farm.id}>
                    {farm.name} - {farm.location}
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedFarmDetails && step === "choice" && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm font-semibold text-green-900">
                {selectedFarmDetails.name}
              </p>
              <p className="text-xs text-green-700 mt-1">
                Soil: {farmSoilType || "Not set"} • Location:{" "}
                {selectedFarmDetails.location}
              </p>
              <p className="text-xs text-green-700 mt-1">
                Soil pH: {farmSoilPh || "Not set"} • Size:{" "}
                {selectedFarmDetails.size || "Not set"}
              </p>
            </div>
          )}

          {step === "choice" && !isEditing && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleSmartRecommendations}
                disabled={recommendLoading || !selectedFarm}
                className="w-full py-5 bg-emerald-600 disabled:bg-gray-300 text-white rounded-2xl font-semibold flex items-center justify-center gap-3"
              >
                {recommendLoading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Sparkles className="w-6 h-6" />
                )}
                Smart Recommendations
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!selectedFarm) {
                    toast.error("Please select a farm first");
                    return;
                  }

                  setEntryMode("manual");
                  setStep("manual");
                }}
                className="w-full py-5 bg-green-600 text-white rounded-2xl font-semibold flex items-center justify-center gap-3"
              >
                <Plus className="w-6 h-6" />
                Add Manually
              </button>
            </div>
          )}

          {step === "smart" && (
            <div className="space-y-3">
              {recommendations.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No smart recommendations found.
                </p>
              ) : (
                recommendations.map((item, index) => (
                  <button
                    key={`${item.crop}-${index}`}
                    type="button"
                    onClick={() => selectRecommendedCrop(item)}
                    className="w-full p-4 rounded-2xl border border-green-100 bg-green-50 text-left"
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-3xl">{cropEmoji(item.crop)}</div>

                      <div className="flex-1">
                        <div className="flex justify-between gap-3">
                          <div>
                            <h4 className="font-bold capitalize">
                              {item.crop}
                            </h4>
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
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
                          Best variety: {item.best_variety || "standard"}
                        </p>

                        {item.reasons && item.reasons.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {item.reasons.map((reason, reasonIndex) => (
                              <p
                                key={reasonIndex}
                                className="text-sm text-gray-700"
                              >
                                {reason}.
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {(step === "manual" || step === "form" || isEditing) && (
            <>
              {entryMode === "manual" && (
                <>
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Select Crop *
                    </label>

                    <select
                      value={selectedCrop}
                      onChange={(event) => chooseManualCrop(event.target.value)}
                      className="w-full px-4 py-3 border rounded-xl bg-white"
                    >
                      <option value="">Choose a crop</option>

                      {MANUAL_CROPS.map((crop) => (
                        <option key={crop.name} value={crop.name}>
                          {crop.emoji} {crop.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedManualCrop && (
                    <div>
                      <label className="block text-sm font-semibold mb-2">
                        Variety / Type *
                      </label>

                      <select
                        value={variety}
                        onChange={(event) => setVariety(event.target.value)}
                        className="w-full px-4 py-3 border rounded-xl bg-white"
                      >
                        {selectedManualCrop.varieties.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {!selectedManualCrop && selectedCrop && (
                    <div>
                      <label className="block text-sm font-semibold mb-2">
                        Variety / Type *
                      </label>

                      <input
                        value={variety}
                        onChange={(event) => setVariety(event.target.value)}
                        className="w-full px-4 py-3 border rounded-xl bg-white"
                      />
                    </div>
                  )}
                </>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-blue-900">
                  Soil type is taken from the selected farm.
                </p>
                <p className="text-sm text-blue-700 mt-1">
                  Soil: {farmSoilType || "Not set"}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Planting Date *
                </label>

                <input
                  type="date"
                  value={plantedAt}
                  onChange={(event) => setPlantedAt(event.target.value)}
                  className="w-full px-4 py-3 border rounded-xl bg-white"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasSensors}
                    onChange={(event) => setHasSensors(event.target.checked)}
                    className="w-5 h-5 mt-0.5 accent-green-600"
                  />

                  <div>
                    <div className="font-semibold">Do you use farm sensors?</div>
                    <p className="text-sm text-gray-600">
                      Enables smart crop monitoring.
                    </p>
                  </div>
                </label>
              </div>
            </>
          )}
        </div>

        {(step === "manual" || step === "form" || isEditing) && (
          <div className="sticky bottom-0 bg-white p-5 border-t">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="py-3 border rounded-xl"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSubmitDisabled}
                className="py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl"
              >
                {isEditing ? "Save Crop" : "Add Crop"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}