export type ActivityStatus = "pending" | "completed" | "overdue";

export interface CropActivity {
  id: string;
  cropId: string;
  cropName: string;
  cropEmoji?: string;
  farmId?: string;
  farmName?: string;
  farmLocation?: string;
  name: string;
  scheduled: string;
  completed?: string;
  status: ActivityStatus;
  notes?: string;
}

const KEY = "cropActivities";

const safeParse = (value: string | null): CropActivity[] => {
  try {
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const getAllActivities = (): CropActivity[] => {
  return safeParse(localStorage.getItem(KEY));
};

export const saveAllActivities = (activities: CropActivity[]) => {
  localStorage.setItem(KEY, JSON.stringify(activities));
};

export const getActivitiesByCrop = (cropId: string): CropActivity[] => {
  return getAllActivities().filter(
    (activity) => String(activity.cropId) === String(cropId)
  );
};

export const upsertActivity = (activity: CropActivity) => {
  const activities = getAllActivities();

  const exists = activities.some(
    (item) => String(item.id) === String(activity.id)
  );

  const updated = exists
    ? activities.map((item) =>
        String(item.id) === String(activity.id) ? activity : item
      )
    : [...activities, activity];

  saveAllActivities(updated);
};

export const upsertCropActivities = (
  cropId: string,
  activities: CropActivity[]
) => {
  const otherActivities = getAllActivities().filter(
    (activity) => String(activity.cropId) !== String(cropId)
  );

  saveAllActivities([...otherActivities, ...activities]);
};

export const deleteActivity = (activityId: string) => {
  const updated = getAllActivities().filter(
    (activity) => String(activity.id) !== String(activityId)
  );

  saveAllActivities(updated);
};

export const deleteActivitiesByCrop = (cropId: string) => {
  const updated = getAllActivities().filter(
    (activity) => String(activity.cropId) !== String(cropId)
  );

  saveAllActivities(updated);
};

export const markActivityComplete = (activityId: string) => {
  const today = new Date().toISOString().split("T")[0];

  const updated = getAllActivities().map((activity) =>
    String(activity.id) === String(activityId)
      ? {
          ...activity,
          status: "completed" as const,
          completed: today,
        }
      : activity
  );

  saveAllActivities(updated);
};

export const getTodayActions = (): CropActivity[] => {
  const today = new Date().toISOString().split("T")[0];

  return getAllActivities()
    .filter((activity) => activity.status !== "completed")
    .filter((activity) => activity.scheduled <= today)
    .map((activity) => ({
      ...activity,
      status: activity.scheduled < today ? "overdue" : "pending",
    }));
};