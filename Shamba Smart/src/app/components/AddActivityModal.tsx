import { X, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { activitiesApi } from "../utils/api";

type ActivityStatus = "pending" | "completed" | "overdue";

interface AddActivityModalProps {
  open: boolean;
  onClose: () => void;
  crop: any;
  farm?: any;
  activityToEdit?: any | null;
  onSave: (activity: any) => void;
}

const ACTIVITY_OPTIONS = [
  "Planting",
  "First Watering",
  "Apply Fertilizer",
  "Pest Control",
  "Second Fertilizer",
  "Harvest",
  "Irrigation",
  "Weeding",
  "Soil Testing",
  "Disease Check",
];

export default function AddActivityModal({
  open,
  onClose,
  crop,
  farm,
  activityToEdit,
  onSave,
}: AddActivityModalProps) {
  const [name, setName] = useState("");
  const [scheduled, setScheduled] = useState("");
  const [status, setStatus] = useState<ActivityStatus>("pending");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    setName(activityToEdit?.name || "");
    setScheduled(
      activityToEdit?.scheduled
        ? String(activityToEdit.scheduled).slice(0, 10)
        : ""
    );
    setStatus(activityToEdit?.status || "pending");
    setNotes(activityToEdit?.notes || "");
  }, [open, activityToEdit]);

  if (!open) return null;

  const resetForm = () => {
    setName("");
    setScheduled("");
    setStatus("pending");
    setNotes("");
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!crop?.id) {
      toast.error("No crop selected");
      return;
    }

    if (!name || !scheduled) {
      toast.error("Please fill in activity name and scheduled date");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        crop_id: crop.id,
        crop_name: crop.name,
        crop_emoji: crop.emoji || "🌱",
        farm_id: farm?.id || crop.farmId || crop.farm_id || null,
        farm_name: farm?.name || crop.farmName || "",
        farm_location: farm?.location || crop.farmLocation || "",
        name,
        scheduled,
        status,
        notes,
      };

      const response = activityToEdit?.id
        ? await activitiesApi.update(activityToEdit.id, {
            name,
            scheduled,
            status,
            notes,
          })
        : await activitiesApi.create(payload);

      onSave(response.activity);

      toast.success(activityToEdit ? "Activity updated!" : "Activity added!");
      resetForm();
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to save activity");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h3 className="font-bold text-lg">
              {activityToEdit ? "Edit Activity" : "Add Activity"}
            </h3>
            <p className="text-sm text-gray-600">
              {crop?.emoji || "🌱"} {crop?.name}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-sm font-medium mb-1">
              Activity Name *
            </label>

            <select
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full px-4 py-3 border rounded-xl bg-white"
            >
              <option value="">Choose activity</option>

              {ACTIVITY_OPTIONS.map((activityName) => (
                <option key={activityName} value={activityName}>
                  {activityName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Scheduled Date *
            </label>

            <input
              type="date"
              value={scheduled}
              onChange={(event) => setScheduled(event.target.value)}
              className="w-full px-4 py-3 border rounded-xl"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Status</label>

            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as ActivityStatus)
              }
              className="w-full px-4 py-3 border rounded-xl bg-white"
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional notes"
              className="w-full px-4 py-3 border rounded-xl min-h-[90px] resize-none"
            />
          </div>
        </div>

        <div className="p-5 border-t grid grid-cols-2 gap-3">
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
            disabled={saving}
            className="py-3 bg-green-600 disabled:bg-gray-300 text-white rounded-xl flex items-center justify-center gap-2"
          >
            {saving ? (
              "Saving..."
            ) : activityToEdit ? (
              "Save Activity"
            ) : (
              <>
                <Plus className="w-4 h-4" />
                Add Activity
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}