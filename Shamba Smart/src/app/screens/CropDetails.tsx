import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  X,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";

import AddActivityModal from "../components/AddActivityModal";
import ViewHistoryModal from "../components/ViewHistoryModal";
import { activitiesApi, cropsApi } from "../utils/api";

const DELETE_REASONS = [
  "Harvest completed",
  "Crop failed",
  "Pest or disease damage",
  "Drought / lack of water",
  "Flood damage",
  "Changed crop type",
  "Wrong crop added",
  "Farm closed",
  "Season ended",
  "Other",
];

export default function CropDetails() {
  const location = useLocation();
  const navigate = useNavigate();

  const { crop } = (location.state || {}) as any;

  const [activities, setActivities] = useState<any[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  const [showAddActivity, setShowAddActivity] = useState(false);
  const [activityToEdit, setActivityToEdit] = useState<any | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<any | null>(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const formatDate = (value: any) => {
    if (!value) return "Not set";
    return String(value).slice(0, 10);
  };

  const getPlantedDate = () => {
    return formatDate(
      crop?.planted_at ||
        crop?.plantedAt ||
        crop?.plantedDate ||
        crop?.plantingDate
    );
  };

  const loadActivities = async () => {
    if (!crop?.id) return;

    try {
      setLoadingActivities(true);
      const response = await activitiesApi.getByCrop(crop.id);
      setActivities(response.activities || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load activities");
      setActivities([]);
    } finally {
      setLoadingActivities(false);
    }
  };

  useEffect(() => {
    loadActivities();
  }, [crop?.id]);

  const handleSaveActivity = (activity: any) => {
    setActivities((prev) => {
      const exists = prev.some(
        (item) => String(item.id) === String(activity.id)
      );

      if (exists) {
        return prev.map((item) =>
          String(item.id) === String(activity.id) ? activity : item
        );
      }

      return [...prev, activity];
    });

    setActivityToEdit(null);
    loadActivities();
  };

  const handleMarkComplete = async () => {
    if (!selectedActivity) return;

    try {
      const response = await activitiesApi.complete(selectedActivity.id);

      setActivities((prev) =>
        prev.map((activity) =>
          String(activity.id) === String(selectedActivity.id)
            ? response.activity
            : activity
        )
      );

      setShowCompleteModal(false);
      setSelectedActivity(null);

      toast.success("Activity marked as complete!");
      loadActivities();
    } catch (error: any) {
      toast.error(error.message || "Failed to complete activity");
    }
  };

  const handleDeleteCrop = async () => {
    if (!crop?.id) {
      toast.error("No crop selected");
      return;
    }

    if (!deleteReason) {
      toast.error("Please select a reason");
      return;
    }

    if (deleteReason === "Other" && !customReason.trim()) {
      toast.error("Please enter your reason");
      return;
    }

    try {
      setDeleting(true);

      await cropsApi.delete(crop.id);

      const selectedFarm = JSON.parse(
        localStorage.getItem("selectedFarm") || "null"
      );

      if (selectedFarm?.crops) {
        const updatedFarm = {
          ...selectedFarm,
          crops: selectedFarm.crops.filter(
            (item: any) => String(item.id) !== String(crop.id)
          ),
        };

        localStorage.setItem("selectedFarm", JSON.stringify(updatedFarm));
      }

      const selectedCrops = JSON.parse(
        localStorage.getItem("selectedCrops") || "[]"
      );

      localStorage.setItem(
        "selectedCrops",
        JSON.stringify(
          selectedCrops.filter(
            (item: any) => String(item.id) !== String(crop.id)
          )
        )
      );

      toast.success(`Crop deleted: ${deleteReason}`);
      setShowDeleteModal(false);
      navigate("/evaluate");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete crop");
    } finally {
      setDeleting(false);
    }
  };

  if (!crop) {
    return (
      <div className="p-4">
        <p>Crop not found</p>
      </div>
    );
  }

  const completedCount = activities.filter(
    (activity) => activity.status === "completed"
  ).length;

  const progress =
    activities.length > 0 ? (completedCount / activities.length) * 100 : 0;

  const getStatusIcon = (status: string) => {
    if (status === "completed") {
      return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    }

    if (status === "overdue") {
      return <AlertCircle className="w-5 h-5 text-red-600" />;
    }

    return <Clock className="w-5 h-5 text-gray-400" />;
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-4 border-b border-gray-200 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => navigate("/evaluate")}
            className="flex items-center gap-2 text-gray-700"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="w-10 h-10 rounded-full bg-red-50 hover:bg-red-100 flex items-center justify-center"
          >
            <Trash2 className="w-5 h-5 text-red-600" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-3xl">{crop.emoji || "🌱"}</div>

          <div>
            <h1 className="text-xl font-bold text-gray-900">{crop.name}</h1>

            <p className="text-sm text-gray-600">
              {crop.farmName || "Farm"} • Planted: {getPlantedDate()}
            </p>

            <p className="text-xs text-gray-500">
              Variety: {crop.variety || "standard"} • Soil:{" "}
              {crop.soilType || crop.soil_type || "Not set"}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Crop Progress</h2>

            <span className="text-sm font-medium text-green-600">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
            <div
              className="bg-green-600 h-3 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-green-50 rounded-lg p-3">
              <div className="text-xl font-bold text-green-600">
                {completedCount}
              </div>
              <div className="text-xs text-gray-600">Completed</div>
            </div>

            <div className="bg-blue-50 rounded-lg p-3">
              <div className="text-xl font-bold text-blue-600">
                {activities.length - completedCount}
              </div>
              <div className="text-xs text-gray-600">Remaining</div>
            </div>

            <div className="bg-purple-50 rounded-lg p-3">
              <div className="text-xl font-bold text-purple-600">
                {activities.length}
              </div>
              <div className="text-xs text-gray-600">Total</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="font-semibold text-gray-900 mb-4">
            Activity Timeline
          </h2>

          {loadingActivities ? (
            <div className="text-center py-8 text-gray-500">
              Loading activities...
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No activities found from crop growth stages yet.
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div key={activity.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        activity.status === "completed"
                          ? "bg-green-100"
                          : activity.status === "overdue"
                          ? "bg-red-100"
                          : "bg-gray-100"
                      }`}
                    >
                      {getStatusIcon(activity.status)}
                    </div>

                    {index < activities.length - 1 && (
                      <div
                        className={`w-0.5 h-16 ${
                          activity.status === "completed"
                            ? "bg-green-300"
                            : "bg-gray-200"
                        }`}
                      />
                    )}
                  </div>

                  <div className="flex-1 pb-4">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className="font-medium text-gray-900">
                        {activity.name}
                      </h3>

                      <button
                        type="button"
                        onClick={() => {
                          setActivityToEdit(activity);
                          setShowAddActivity(true);
                        }}
                        className="text-gray-400"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span>Scheduled: {formatDate(activity.scheduled)}</span>
                      </div>

                      {activity.completed && (
                        <div className="flex items-center gap-2 text-green-600">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            Completed: {formatDate(activity.completed)}
                          </span>
                        </div>
                      )}

                      {activity.status !== "completed" && (
                        <div className="flex items-center gap-2 text-gray-500">
                          <Clock className="w-4 h-4" />
                          <span>
                            {activity.status === "overdue"
                              ? "Overdue"
                              : "Pending"}
                          </span>
                        </div>
                      )}

                      {activity.notes && (
                        <p className="text-xs text-gray-500 mt-1">
                          {activity.notes}
                        </p>
                      )}
                    </div>

                    {activity.status !== "completed" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedActivity(activity);
                          setShowCompleteModal(true);
                        }}
                        className="mt-2 text-sm font-medium text-green-600"
                      >
                        Mark as Complete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setActivityToEdit(null);
              setShowAddActivity(true);
            }}
            className="py-3 bg-green-600 text-white rounded-xl font-medium"
          >
            Add Activity
          </button>

          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium"
          >
            View History
          </button>
        </div>
      </div>

      {showCompleteModal && selectedActivity && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              Complete Activity?
            </h3>

            <p className="text-sm text-gray-600 mb-5">
              Are you sure you want to mark{" "}
              <span className="font-semibold">{selectedActivity.name}</span> as
              complete?
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowCompleteModal(false)}
                className="py-3 border rounded-xl font-medium"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleMarkComplete}
                className="py-3 bg-green-600 text-white rounded-xl font-medium"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg text-gray-900">
                  Delete Crop
                </h3>
                <p className="text-sm text-gray-600">
                  Why are you deleting this crop?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {DELETE_REASONS.map((reason) => (
                <button
                  type="button"
                  key={reason}
                  onClick={() => setDeleteReason(reason)}
                  className={`w-full text-left p-4 rounded-xl border ${
                    deleteReason === reason
                      ? "border-red-500 bg-red-50"
                      : "border-gray-200"
                  }`}
                >
                  {reason}
                </button>
              ))}

              {deleteReason === "Other" && (
                <textarea
                  value={customReason}
                  onChange={(event) => setCustomReason(event.target.value)}
                  placeholder="Enter your reason..."
                  className="w-full border rounded-xl p-4 min-h-[100px]"
                />
              )}
            </div>

            <div className="p-5 border-t">
              <button
                type="button"
                onClick={handleDeleteCrop}
                disabled={deleting}
                className="w-full py-3 bg-red-600 disabled:bg-gray-300 text-white rounded-xl font-semibold"
              >
                {deleting ? "Deleting..." : "Delete Crop"}
              </button>
            </div>
          </div>
        </div>
      )}

      <AddActivityModal
        open={showAddActivity}
        onClose={() => {
          setShowAddActivity(false);
          setActivityToEdit(null);
        }}
        crop={crop}
        farm={{
          id: crop.farmId || crop.farm_id,
          name: crop.farmName,
          location: crop.farmLocation,
        }}
        activityToEdit={activityToEdit}
        onSave={handleSaveActivity}
      />

      <ViewHistoryModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        activities={activities}
        cropName={crop.name}
      />
    </div>
  );
}