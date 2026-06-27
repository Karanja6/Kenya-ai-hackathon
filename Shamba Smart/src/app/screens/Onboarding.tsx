import { useState } from "react";
import { useNavigate } from "react-router";
import { MapPin, Sprout, Gauge, CheckCircle2 } from "lucide-react";

const AVAILABLE_CROPS = [
  "Maize",
  "Beans",
  "Tomatoes",
  "Cabbage",
  "Potatoes",
  "Carrots",
  "Kale",
  "Wheat",
  "Rice",
  "Sorghum",
];

const RECOMMENDED_CROPS = ["Maize", "Beans", "Tomatoes"];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    location: "",
    farmSize: "",
    crops: [] as string[],
    hasSensors: false,
  });

  const handleCropToggle = (crop: string) => {
    setFormData((prev) => ({
      ...prev,
      crops: prev.crops.includes(crop)
        ? prev.crops.filter((c) => c !== crop)
        : [...prev.crops, crop],
    }));
  };

  const handleComplete = () => {
    navigate("/home");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <div className="max-w-md mx-auto px-4 py-8">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Sprout className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Smart Farm</h1>
          <p className="text-gray-600 mt-2">Your AI Farming Assistant</p>
        </div>

        {/* Progress Indicator */}
        <div className="flex justify-center gap-2 mb-8">
          {[1, 2, 3].map((num) => (
            <div
              key={num}
              className={`h-2 rounded-full transition-all ${
                step >= num ? "w-12 bg-green-600" : "w-8 bg-gray-200"
              }`}
            />
          ))}
        </div>

        {/* Step 1: Location & Farm Size */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <MapPin className="w-5 h-5 text-green-600" />
                Your Location
              </label>
              <input
                type="text"
                placeholder="e.g., Nairobi Region"
                value={formData.location}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, location: e.target.value }))
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-lg"
              />
              <p className="text-sm text-gray-500 mt-2">
                This helps us give you local recommendations
              </p>
            </div>

            <div>
              <label className="flex items-center gap-2 text-gray-700 font-medium mb-2">
                <Gauge className="w-5 h-5 text-green-600" />
                Farm Size (optional)
              </label>
              <input
                type="text"
                placeholder="e.g., 2 acres"
                value={formData.farmSize}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, farmSize: e.target.value }))
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 text-lg"
              />
            </div>

            <button
              onClick={() => setStep(2)}
              disabled={!formData.location}
              className="w-full py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold text-lg transition-colors"
            >
              Continue
            </button>
          </div>
        )}

        {/* Step 2: Crop Selection */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                What do you grow?
              </h2>
              <p className="text-gray-600 mb-4">
                Based on your location, we recommend: {RECOMMENDED_CROPS.join(", ")}
              </p>

              <div className="space-y-2">
                {AVAILABLE_CROPS.map((crop) => {
                  const isSelected = formData.crops.includes(crop);
                  const isRecommended = RECOMMENDED_CROPS.includes(crop);
                  return (
                    <button
                      key={crop}
                      onClick={() => handleCropToggle(crop)}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all flex items-center justify-between ${
                        isSelected
                          ? "border-green-600 bg-green-50"
                          : "border-gray-200 hover:border-green-300"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            isSelected
                              ? "border-green-600 bg-green-600"
                              : "border-gray-300"
                          }`}
                        >
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                        </div>
                        <span className="font-medium text-gray-900">{crop}</span>
                        {isRecommended && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            Recommended
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-colors"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={formData.crops.length === 0}
                className="flex-1 py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold text-lg transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Sensors */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Do you have sensors?
              </h2>
              <p className="text-gray-600 mb-6">
                Sensors help us give you real-time data about your farm
              </p>

              <div className="space-y-3">
                <button
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, hasSensors: true }))
                  }
                  className={`w-full p-6 rounded-xl border-2 transition-all ${
                    formData.hasSensors
                      ? "border-green-600 bg-green-50"
                      : "border-gray-200 hover:border-green-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-full border-2 ${
                        formData.hasSensors
                          ? "border-green-600 bg-green-600"
                          : "border-gray-300"
                      }`}
                    >
                      {formData.hasSensors && (
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <span className="font-semibold text-lg">Yes, I have sensors</span>
                  </div>
                </button>

                <button
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, hasSensors: false }))
                  }
                  className={`w-full p-6 rounded-xl border-2 transition-all ${
                    !formData.hasSensors
                      ? "border-green-600 bg-green-50"
                      : "border-gray-200 hover:border-green-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-full border-2 ${
                        !formData.hasSensors
                          ? "border-green-600 bg-green-600"
                          : "border-gray-300"
                      }`}
                    >
                      {!formData.hasSensors && (
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <span className="font-semibold text-lg">No sensors yet</span>
                  </div>
                </button>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setStep(2)}
                className="flex-1 py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleComplete}
                className="flex-1 py-4 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold text-lg transition-colors"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
