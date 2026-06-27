import { X, MapPin, Maximize, Wifi, Droplets } from "lucide-react";
import { useState, useEffect } from "react";

export interface FarmData {
  id?: string;
  name: string;
  location: string;
  size: string;
  sizeUnit: "acres" | "ha";
  soilType: string;
  soilPh: string;
  hasSensors: boolean;
  humidity?: string;
  altitude?: string;
  rainfall?: string;
  temperature?: string;
  crops?: any[];
}

interface AddFarmModalProps {
  open: boolean;
  onClose: () => void;
  onAdd?: (farm: FarmData) => void;
  onUpdate?: (farm: FarmData) => void;
  farmToEdit?: FarmData | null;
}

export default function AddFarmModal({
  open,
  onClose,
  onAdd,
  onUpdate,
  farmToEdit,
}: AddFarmModalProps) {
  const isEditing = !!farmToEdit;

  const [farmName, setFarmName] = useState("");
  const [location, setLocation] = useState("");
  const [size, setSize] = useState("");
  const [sizeUnit, setSizeUnit] = useState<"acres" | "ha">("acres");
  const [soilType, setSoilType] = useState("");
  const [soilPh, setSoilPh] = useState("");
  const [hasSensors, setHasSensors] = useState(false);
  const [humidity, setHumidity] = useState("");
  const [altitude, setAltitude] = useState("");
  const [rainfall, setRainfall] = useState("");
  const [temperature, setTemperature] = useState("");
  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    if (open && farmToEdit) {
      setFarmName(farmToEdit.name || "");
      setLocation(farmToEdit.location || "");
      setSize(farmToEdit.size || "");
      setSizeUnit(farmToEdit.sizeUnit || "acres");
      setSoilType(farmToEdit.soilType || "");
      setSoilPh(farmToEdit.soilPh || "");
      setHasSensors(farmToEdit.hasSensors || false);
      setHumidity(farmToEdit.humidity || "");
      setAltitude(farmToEdit.altitude || "");
      setRainfall(farmToEdit.rainfall || "");
      setTemperature(farmToEdit.temperature || "");
      setErrors({});
    }

    if (open && !farmToEdit) {
      resetForm();
    }
  }, [open, farmToEdit]);

  useEffect(() => {
    if (location && hasSensors && !isEditing) {
      setHumidity("65");
      setAltitude("1850");
      setRainfall("25");
      setTemperature("22");
    }

    if (!hasSensors) {
      setHumidity("");
      setAltitude("");
      setRainfall("");
      setTemperature("");
    }
  }, [location, hasSensors, isEditing]);

  const resetForm = () => {
    setFarmName("");
    setLocation("");
    setSize("");
    setSizeUnit("acres");
    setSoilType("");
    setSoilPh("");
    setHasSensors(false);
    setHumidity("");
    setAltitude("");
    setRainfall("");
    setTemperature("");
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleNumberInput = (
    value: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    let cleaned = value.replace(/[^0-9.]/g, "");

    const parts = cleaned.split(".");
    if (parts.length > 2) {
      cleaned = parts[0] + "." + parts.slice(1).join("");
    }

    setter(cleaned);
  };

  const validateForm = () => {
    const newErrors: any = {};

    const sizeNumber = Number(size);
    const phNumber = Number(soilPh);

    if (!farmName.trim()) {
      newErrors.farmName = "Farm name is required";
    }

    if (!location.trim()) {
      newErrors.location = "Location is required";
    }

    if (!size.trim()) {
      newErrors.size = "Farm size is required";
    } else if (isNaN(sizeNumber) || sizeNumber <= 0) {
      newErrors.size = "Farm size must be a valid number above 0";
    }

    if (!soilType.trim()) {
      newErrors.soilType = "Soil type is required";
    }

    if (!soilPh.trim()) {
      newErrors.soilPh = "Soil pH is required";
    } else if (isNaN(phNumber) || phNumber < 0 || phNumber > 14) {
      newErrors.soilPh = "Soil pH must be a number between 0 and 14";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getPhStatus = () => {
    const ph = Number(soilPh);

    if (!soilPh || isNaN(ph)) return "Enter soil pH";
    if (ph < 5.5) return "Strongly Acidic";
    if (ph < 7) return "Slightly Acidic";
    if (ph === 7) return "Neutral";
    if (ph <= 8.5) return "Slightly Basic";
    return "Strongly Basic";
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    const farmData: FarmData = {
      id: farmToEdit?.id,
      name: farmName.trim(),
      location: location.trim(),
      size: Number(size).toString(),
      sizeUnit,
      soilType,
      soilPh: Number(soilPh).toString(),
      hasSensors,
      crops: farmToEdit?.crops || [],
      humidity: hasSensors ? humidity : undefined,
      altitude: hasSensors ? altitude : undefined,
      rainfall: hasSensors ? rainfall : undefined,
      temperature: hasSensors ? temperature : undefined,
    };

    if (isEditing && onUpdate) {
      onUpdate(farmData);
    } else if (onAdd) {
      onAdd(farmData);
    }

    resetForm();
    onClose();
  };

  if (!open) return null;

  const isFormValid = farmName && location && size && soilType && soilPh;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between p-5 border-b border-gray-200">
          <h3 className="font-bold text-gray-900 text-lg">
            {isEditing ? "Edit Farm" : "Add New Farm"}
          </h3>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <input
              type="text"
              value={farmName}
              onChange={(e) => {
                setFarmName(e.target.value);
                setErrors((prev: any) => ({ ...prev, farmName: "" }));
              }}
              placeholder="Farm Name"
              className={`w-full px-4 py-3 border ${
                errors.farmName ? "border-red-500" : "border-gray-300"
              } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
            />

            {errors.farmName && (
              <p className="text-red-500 text-sm mt-1">{errors.farmName}</p>
            )}
          </div>

          <div>
            <div className="relative">
              <MapPin className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setErrors((prev: any) => ({ ...prev, location: "" }));
                }}
                placeholder="Location"
                className={`w-full pl-11 pr-4 py-3 border ${
                  errors.location ? "border-red-500" : "border-gray-300"
                } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
              />
            </div>

            {errors.location && (
              <p className="text-red-500 text-sm mt-1">{errors.location}</p>
            )}
          </div>

          <div>
            <div className="grid grid-cols-3 gap-2">
              <div className="relative col-span-2">
                <Maximize className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  inputMode="decimal"
                  value={size}
                  onChange={(e) => {
                    handleNumberInput(e.target.value, setSize);
                    setErrors((prev: any) => ({ ...prev, size: "" }));
                  }}
                  placeholder="Farm Size"
                  className={`w-full pl-11 pr-4 py-3 border ${
                    errors.size ? "border-red-500" : "border-gray-300"
                  } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
                />
              </div>

              <select
                value={sizeUnit}
                onChange={(e) => setSizeUnit(e.target.value as "acres" | "ha")}
                className="w-full px-3 py-3 border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="acres">Acres</option>
                <option value="ha">Ha</option>
              </select>
            </div>

            {errors.size && (
              <p className="text-red-500 text-sm mt-1">{errors.size}</p>
            )}
          </div>

          <div>
            <select
              value={soilType}
              onChange={(e) => {
                setSoilType(e.target.value);
                setErrors((prev: any) => ({ ...prev, soilType: "" }));
              }}
              className={`w-full px-4 py-3 border ${
                errors.soilType ? "border-red-500" : "border-gray-300"
              } rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-green-500`}
            >
              <option value="">Select soil type</option>
              <option value="Clay">Clay</option>
              <option value="Sandy">Sandy</option>
              <option value="Loam">Loam</option>
              <option value="Silt">Silt</option>
              <option value="Peat">Peat</option>
              <option value="Chalk">Chalk</option>
              <option value="Black Cotton">Black Cotton</option>
            </select>

            {errors.soilType && (
              <p className="text-red-500 text-sm mt-1">{errors.soilType}</p>
            )}
          </div>

          <div>
            <div className="relative">
              <Droplets className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />

              <input
                type="text"
                inputMode="decimal"
                value={soilPh}
                onChange={(e) => {
                  handleNumberInput(e.target.value, setSoilPh);
                  setErrors((prev: any) => ({ ...prev, soilPh: "" }));
                }}
                placeholder="Soil pH Level e.g. 6.5"
                className={`w-full pl-11 pr-4 py-3 border ${
                  errors.soilPh ? "border-red-500" : "border-gray-300"
                } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
              />
            </div>

            {errors.soilPh && (
              <p className="text-red-500 text-sm mt-1">{errors.soilPh}</p>
            )}

            <div className="mt-3 border border-gray-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-5 text-center text-xs font-semibold">
                <div className="bg-red-100 text-red-700 py-2">
                  Strong Acid
                  <br />
                  0 - 5.4
                </div>

                <div className="bg-orange-100 text-orange-700 py-2">
                  Acidic
                  <br />
                  5.5 - 6.9
                </div>

                <div className="bg-green-100 text-green-700 py-2">
                  Neutral
                  <br />7
                </div>

                <div className="bg-blue-100 text-blue-700 py-2">
                  Basic
                  <br />
                  7.1 - 8.5
                </div>

                <div className="bg-purple-100 text-purple-700 py-2">
                  Strong Base
                  <br />
                  8.6 - 14
                </div>
              </div>

              <div className="px-3 py-2 text-center text-sm bg-gray-50 text-gray-700">
                Current pH Status:{" "}
                <span className="font-bold">{getPhStatus()}</span>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={hasSensors}
                onChange={(e) => setHasSensors(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-green-600"
              />

              <div>
                <div className="font-semibold flex items-center gap-2">
                  <Wifi className="w-4 h-4" />
                  Farm has sensors installed
                </div>

                <p className="text-sm text-gray-600">
                  Enable real-time monitoring.
                </p>
              </div>
            </label>
          </div>

          {hasSensors && (
            <div className="grid grid-cols-2 gap-3">
              <input
                value={humidity}
                readOnly
                placeholder="Humidity"
                className="px-4 py-3 border rounded-xl bg-gray-50"
              />

              <input
                value={altitude}
                readOnly
                placeholder="Altitude"
                className="px-4 py-3 border rounded-xl bg-gray-50"
              />

              <input
                value={rainfall}
                readOnly
                placeholder="Rainfall"
                className="px-4 py-3 border rounded-xl bg-gray-50"
              />

              <input
                value={temperature}
                readOnly
                placeholder="Temperature"
                className="px-4 py-3 border rounded-xl bg-gray-50"
              />
            </div>
          )}
        </div>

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
              disabled={!isFormValid}
              className="py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl"
            >
              {isEditing ? "Save Farm" : "Add Farm"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}