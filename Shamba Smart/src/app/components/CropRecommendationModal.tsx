import { useState } from "react";
import { CheckCircle2, Plus, X } from "lucide-react";

interface CropRecommendation {
  name: string;
  emoji: string;
  reason: string;
  type: "recommended" | "custom";
}

const RECOMMENDED_CROPS = [
  {
    name: "Maize",
    emoji: "🌽",
    reason: "Suitable for your soil type and rainfall pattern",
    type: "recommended" as const,
  },
  {
    name: "Beans",
    emoji: "🌱",
    reason: "Thrives in your location's climate conditions",
    type: "recommended" as const,
  },
  {
    name: "Poultry",
    emoji: "🐔",
    reason: "Good supplement income for smallholder farmers",
    type: "recommended" as const,
  },
];

const ADDITIONAL_CROPS = [
  { name: "Tomatoes", emoji: "🍅" },
  { name: "Cabbage", emoji: "🥬" },
  { name: "Potatoes", emoji: "🥔" },
  { name: "Carrots", emoji: "🥕" },
  { name: "Kale", emoji: "🥬" },
  { name: "Wheat", emoji: "🌾" },
];

interface CropRecommendationModalProps {
  userProfile: any;
  onComplete: () => void;
}

export default function CropRecommendationModal({
  userProfile,
  onComplete,
}: CropRecommendationModalProps) {
  const [selectedCrops, setSelectedCrops] = useState<string[]>([]);
  const [showCustomCrops, setShowCustomCrops] = useState(false);

  const toggleCrop = (cropName: string) => {
    setSelectedCrops((prev) =>
      prev.includes(cropName)
        ? prev.filter((c) => c !== cropName)
        : [...prev, cropName]
    );
  };

  const handleComplete = () => {
    // Save selected crops
    const cropsData = selectedCrops.map((cropName) => {
      const crop = [...RECOMMENDED_CROPS, ...ADDITIONAL_CROPS].find(
        (c) => c.name === cropName
      );
      return {
        name: cropName,
        emoji: crop?.emoji || "🌱",
      };
    });

    localStorage.setItem("selectedCrops", JSON.stringify(cropsData));
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-br from-green-600 to-green-700 text-white p-6 rounded-t-3xl">
          <h2 className="text-2xl font-bold mb-2">
            Recommended Crops for You 🌱
          </h2>
          <p className="text-green-100">
            Based on your location: {userProfile.location} and soil type:{" "}
            {userProfile.soilType}
          </p>
        </div>

        <div className="p-6 space-y-6">
          {/* Recommended Crops */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900 mb-3">AI Recommendations</h3>
            {RECOMMENDED_CROPS.map((crop) => {
              const isSelected = selectedCrops.includes(crop.name);
              return (
                <button
                  key={crop.name}
                  onClick={() => toggleCrop(crop.name)}
                  className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                    isSelected
                      ? "border-green-600 bg-green-50"
                      : "border-gray-200 hover:border-green-300"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-1 ${
                        isSelected
                          ? "border-green-600 bg-green-600"
                          : "border-gray-300"
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-2xl">{crop.emoji}</span>
                        <span className="font-semibold text-gray-900 text-lg">
                          {crop.name}
                        </span>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                          Recommended
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{crop.reason}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Add Custom Crop */}
          <div>
            {!showCustomCrops ? (
              <button
                onClick={() => setShowCustomCrops(true)}
                className="w-full py-3 border-2 border-dashed border-gray-300 text-gray-600 rounded-xl font-semibold hover:border-green-400 hover:text-green-600 transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Custom Crop
              </button>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">Other Crops</h3>
                  <button
                    onClick={() => setShowCustomCrops(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ADDITIONAL_CROPS.map((crop) => {
                    const isSelected = selectedCrops.includes(crop.name);
                    return (
                      <button
                        key={crop.name}
                        onClick={() => toggleCrop(crop.name)}
                        className={`p-3 rounded-xl border-2 transition-all ${
                          isSelected
                            ? "border-green-600 bg-green-50"
                            : "border-gray-200 hover:border-green-300"
                        }`}
                      >
                        <div className="text-2xl mb-1">{crop.emoji}</div>
                        <div className="text-sm font-medium text-gray-900">
                          {crop.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Selected Count */}
          {selectedCrops.length > 0 && (
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
              <p className="text-blue-900 font-medium">
                ✓ {selectedCrops.length} crop{selectedCrops.length !== 1 ? "s" : ""}{" "}
                selected
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleComplete}
              disabled={selectedCrops.length === 0}
              className="w-full py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold text-lg transition-colors"
            >
              Continue to Dashboard
            </button>
            <button
              onClick={() => onComplete()}
              className="w-full py-3 text-gray-600 hover:text-gray-800 font-medium"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
