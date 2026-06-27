import { X, Sprout, Plus, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router";

export interface Crop {
  id: string;
  name: string;
  emoji: string;
  status: "healthy" | "warning" | "risk";
  stage: string;
  plantedDate: string;
}

export interface Farm {
  id: string;
  name: string;
  location: string;
  size: string;
  crops: Crop[];
}

interface ViewFarmCropsModalProps {
  open: boolean;
  onClose: () => void;
  farm: Farm | null;
  onAddCrop?: () => void;
}

export default function ViewFarmCropsModal({
  open,
  onClose,
  farm,
  onAddCrop,
}: ViewFarmCropsModalProps) {
  const navigate = useNavigate();

  if (!open || !farm) return null;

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

  const handleOpenCrop = (crop: Crop) => {
    onClose();
    navigate(`/evaluate/${crop.id}`, { state: { crop } });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">My Crops</h3>
            <p className="text-sm text-gray-600">
              {farm.name} • {farm.location}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <button
            type="button"
            onClick={onAddCrop}
            className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add New Crop
          </button>

          {farm.crops && farm.crops.length > 0 ? (
            <div className="space-y-3">
              {farm.crops.map((crop) => (
                <div
                  key={crop.id}
                  onClick={() => handleOpenCrop(crop)}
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

                      <div className="flex items-center gap-2 mb-2">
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
                        Planted: {crop.plantedDate}
                      </p>
                    </div>

                    <ChevronRight className="w-6 h-6 text-gray-400 flex-shrink-0" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white rounded-2xl">
              <Sprout className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No crops added yet</p>
              <p className="text-sm text-gray-400">
                Click "Add New Crop" above to get started
              </p>
            </div>
          )}
        </div>

        <div className="p-5 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}