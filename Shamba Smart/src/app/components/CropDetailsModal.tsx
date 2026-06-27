import { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Sprout,
} from "lucide-react";
import ReusableModal from "./ReusableModal";
import { activitiesApi } from "../utils/api";

interface CropDetailsModalProps {
  open: boolean;
  onClose: () => void;
  crop: any;
}

export default function CropDetailsModal({
  open,
  onClose,
  crop,
}: CropDetailsModalProps) {
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !crop?.id) return;

    const loadActivities = async () => {
      try {
        setLoading(true);
        const response = await activitiesApi.getByCrop(crop.id);
        setActivities(response.activities || []);
      } catch {
        setActivities([]);
      } finally {
        setLoading(false);
      }
    };

    loadActivities();
  }, [open, crop?.id]);

  if (!open || !crop) return null;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case "overdue":
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <ReusableModal
      open={open}
      onClose={onClose}
      title={`${crop.emoji || "🌱"} ${crop.name}`}
      subtitle="Crop details"
      icon={<Sprout className="w-5 h-5 text-green-600" />}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-green-600 text-white rounded-xl font-semibold"
        >
          Close
        </button>
      }
    >
      <div className="bg-green-50 border border-green-200 rounded-xl p-4">
        <p className="text-sm text-gray-700">
          <strong>Status:</strong>{" "}
          {crop.health_status || crop.status || "healthy"}
        </p>

        <p className="text-sm text-gray-700">
          <strong>Stage:</strong>{" "}
          {crop.current_stage || crop.stage || "Growing"}
        </p>

        <p className="text-sm text-gray-700">
          <strong>Planted:</strong>{" "}
          {crop.planted_at ||
            crop.plantedDate ||
            crop.plantingDate ||
            "Not set"}
        </p>

        {crop.farmName && (
          <p className="text-sm text-gray-700">
            <strong>Farm:</strong> {crop.farmName}
          </p>
        )}
      </div>

      <div>
        <h4 className="font-semibold mb-3">Activities</h4>

        {loading ? (
          <p className="text-sm text-gray-500">Loading activities...</p>
        ) : activities.length > 0 ? (
          <div className="space-y-3">
            {activities.map((item) => (
              <div key={item.id} className="border rounded-xl p-4 bg-gray-50">
                <div className="flex items-center gap-2 mb-1">
                  {getStatusIcon(item.status)}
                  <p className="font-semibold">{item.name}</p>
                </div>

                <p className="text-sm text-gray-600 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Scheduled: {String(item.scheduled).slice(0, 10)}
                </p>

                {item.completed && (
                  <p className="text-sm text-green-600 mt-1">
                    Completed: {String(item.completed).slice(0, 10)}
                  </p>
                )}

                <p className="text-sm text-gray-600 mt-1">
                  Status: {item.status}
                </p>

                {item.notes && (
                  <p className="text-sm text-gray-500 mt-1">{item.notes}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No activities added.</p>
        )}
      </div>
    </ReusableModal>
  );
}