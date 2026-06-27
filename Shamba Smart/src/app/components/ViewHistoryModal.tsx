import { X, CheckCircle2, Clock, AlertCircle, Calendar } from "lucide-react";

interface ViewHistoryModalProps {
  open: boolean;
  onClose: () => void;
  activities: any[];
  cropName: string;
}

export default function ViewHistoryModal({
  open,
  onClose,
  activities,
  cropName,
}: ViewHistoryModalProps) {
  if (!open) return null;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      case "pending":
        return <Clock className="w-5 h-5 text-gray-400" />;
      case "overdue":
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const completedActivities = activities.filter(
    (activity) => activity.status === "completed"
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">
              Activity History
            </h3>
            <p className="text-sm text-gray-600">{cropName}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="bg-green-50 rounded-xl p-4 border border-green-200">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 mb-1">
                {completedActivities.length}
              </div>
              <div className="text-sm text-gray-700">
                Activities Completed
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-gray-900 mb-3">
              All Activities
            </h4>

            {activities.length === 0 ? (
              <div className="bg-gray-50 border rounded-xl p-4 text-sm text-gray-500">
                No activities found for this crop yet.
              </div>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <div
                    key={activity.id}
                    className={`p-4 rounded-xl border ${
                      activity.status === "completed"
                        ? "bg-green-50 border-green-200"
                        : activity.status === "overdue"
                        ? "bg-red-50 border-red-200"
                        : "bg-gray-50 border-gray-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                          activity.status === "completed"
                            ? "bg-green-100"
                            : activity.status === "overdue"
                            ? "bg-red-100"
                            : "bg-gray-100"
                        }`}
                      >
                        {getStatusIcon(activity.status)}
                      </div>

                      <div className="flex-1">
                        <h5 className="font-medium text-gray-900 mb-1">
                          {activity.name}
                        </h5>

                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="w-4 h-4" />
                            <span>
                              Scheduled: {String(activity.scheduled).slice(0, 10)}
                            </span>
                          </div>

                          {activity.completed && (
                            <div className="flex items-center gap-2 text-green-600">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                Completed:{" "}
                                {String(activity.completed).slice(0, 10)}
                              </span>
                            </div>
                          )}

                          {activity.notes && (
                            <p className="text-gray-600 italic">
                              {activity.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-5 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}