import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Lock,
  User,
  Bell,
  Globe,
  Mic,
  ChevronRight,
  Sprout,
  Map,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import LanguageSelector from "../components/LanguageSelector";
import VoiceAccessibility from "../components/VoiceAccessibility";
import AddFarmModal from "../components/AddFarmModal";
import AddCropModal from "../components/AddCropModal";
import EditProfileModal from "../components/EditProfileModal";
import ChangePasswordModal from "../components/ChangePasswordModal";
import { authApi, farmsApi, cropsApi } from "../utils/api";

export default function Settings() {
  const navigate = useNavigate();

  const [userProfile, setUserProfile] = useState<any>(null);
  const [farms, setFarms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const [showFarmPicker, setShowFarmPicker] = useState(false);
  const [showCropPicker, setShowCropPicker] = useState(false);

  const [showFarmModal, setShowFarmModal] = useState(false);
  const [farmToEdit, setFarmToEdit] = useState<any>(null);

  const [showCropModal, setShowCropModal] = useState(false);
  const [cropToEdit, setCropToEdit] = useState<any>(null);
  const [cropFarmId, setCropFarmId] = useState("");

  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [showVoiceAccess, setShowVoiceAccess] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState("English");

  const [notificationPrefs, setNotificationPrefs] = useState({
    weatherAlerts: true,
    pestAlerts: true,
    taskReminders: true,
    marketUpdates: false,
    chats: true,
  });

  const formatDate = (value: any) => {
    if (!value) return "Not set";
    return String(value).slice(0, 10);
  };

  const normalizeCrop = (crop: any, farm: any) => ({
    id: String(crop.id),
    name: crop.name,
    emoji: crop.emoji || "🌱",
    status: crop.health_status || crop.status || "healthy",
    stage: crop.current_stage || crop.stage || "Growing",
    variety: crop.variety || "standard",
    soilType: crop.soil_type || crop.soilType || farm.soilType || "",
    soil_type: crop.soil_type || crop.soilType || farm.soilType || "",
    plantedAt: crop.planted_at || crop.plantedAt || crop.plantedDate || "",
    planted_at: crop.planted_at || crop.plantedAt || crop.plantedDate || "",
    plantedDate: formatDate(
      crop.planted_at || crop.plantedAt || crop.plantedDate
    ),
    plantingDate: formatDate(
      crop.planted_at || crop.plantedAt || crop.plantedDate
    ),
    farmId: String(crop.farm_id || crop.farmId || farm.id),
    farmName: farm.name,
    farmLocation: farm.location,
    hasSensors: crop.has_sensors ?? crop.hasSensors ?? false,
  });

  const normalizeFarm = (farm: any) => {
    const normalizedFarm = {
      id: String(farm.id),
      name: farm.name,
      location: farm.location,
      size: farm.size ? String(farm.size) : "",
      soilType: farm.soil_type || farm.soilType || "",
      soilPh: farm.soil_ph ? String(farm.soil_ph) : farm.soilPh || "",
      hasSensors: farm.has_sensors ?? farm.hasSensors ?? false,
      humidity: farm.humidity ? String(farm.humidity) : "",
      altitude: farm.altitude ? String(farm.altitude) : "",
      rainfall: farm.rainfall ? String(farm.rainfall) : "",
      temperature: farm.temperature ? String(farm.temperature) : "",
      crops: [],
    };

    return {
      ...normalizedFarm,
      crops: (farm.crops || []).map((crop: any) =>
        normalizeCrop(crop, normalizedFarm)
      ),
    };
  };

  const loadData = async () => {
    try {
      setLoading(true);

      const meResponse = await authApi.me();
      setUserProfile(meResponse.user);

      const farmsResponse = await farmsApi.getAll();
      const normalizedFarms = (farmsResponse.farms || []).map(normalizeFarm);
      setFarms(normalizedFarms);

      const savedPrefs = localStorage.getItem("notificationPrefs");

      if (savedPrefs) {
        setNotificationPrefs({
          weatherAlerts: true,
          pestAlerts: true,
          taskReminders: true,
          marketUpdates: false,
          chats: true,
          ...JSON.parse(savedPrefs),
        });
      }

      const savedLanguage = localStorage.getItem("appLanguage");

      const languageNames: { [key: string]: string } = {
        en: "English",
        sw: "Kiswahili",
        ki: "Gĩkũyũ",
        kam: "Kikamba",
        luo: "Dholuo",
        guz: "Ekegusii",
        luy: "Luluhya",
        mer: "Kĩmĩrũ",
      };

      setCurrentLanguage(languageNames[savedLanguage || "en"] || "English");
    } catch (error: any) {
      toast.error(error.message || "Failed to load settings data");
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleNotificationToggle = (key: keyof typeof notificationPrefs) => {
    setNotificationPrefs((prev) => {
      const updated = {
        ...prev,
        [key]: !prev[key],
      };

      localStorage.setItem("notificationPrefs", JSON.stringify(updated));
      return updated;
    });

    toast.success("Notification preferences updated!");
  };

  const getNotificationLabel = (key: string) => {
    switch (key) {
      case "weatherAlerts":
        return "Weather Alerts";
      case "pestAlerts":
        return "Pest Alerts";
      case "taskReminders":
        return "Task Reminders";
      case "marketUpdates":
        return "Market Updates";
      case "chats":
        return "Chats";
      default:
        return key;
    }
  };

  const handleFarmUpdate = async (updatedFarm: any) => {
    try {
      await farmsApi.update(updatedFarm.id, {
        name: updatedFarm.name,
        location: updatedFarm.location,
        size: updatedFarm.size,
        soilType: updatedFarm.soilType,
        soilPh: updatedFarm.soilPh,
        hasSensors: updatedFarm.hasSensors,
        humidity: updatedFarm.humidity,
        altitude: updatedFarm.altitude,
        rainfall: updatedFarm.rainfall,
        temperature: updatedFarm.temperature,
      });

      setFarmToEdit(null);
      setShowFarmModal(false);
      await loadData();

      toast.success("Farm updated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to update farm");
    }
  };

  const handleDeleteFarm = async (farm: any) => {
    try {
      await farmsApi.delete(farm.id);
      await loadData();

      toast.success("Farm deleted successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete farm");
    }
  };

  const handleCropUpdate = async (updatedCrop: any, farmId: string) => {
    try {
      await cropsApi.update(updatedCrop.id, {
        name: updatedCrop.name,
        emoji: updatedCrop.emoji || "🌱",
        variety: updatedCrop.variety || "standard",
        soil_type: updatedCrop.soilType || updatedCrop.soil_type || "",
        planted_at:
          updatedCrop.plantedAt ||
          updatedCrop.planted_at ||
          updatedCrop.plantingDate ||
          updatedCrop.plantedDate,
        has_sensors: updatedCrop.hasSensors || false,
        current_stage: updatedCrop.stage || "Growing",
        health_status: updatedCrop.status || "healthy",
      });

      setCropToEdit(null);
      setCropFarmId("");
      setShowCropModal(false);
      await loadData();

      toast.success("Crop updated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to update crop");
    }
  };

  const handleDeleteCrop = async (crop: any) => {
    try {
      await cropsApi.delete(crop.id);
      await loadData();

      toast.success("Crop deleted successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete crop");
    }
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();

      localStorage.removeItem("notificationPrefs");
      sessionStorage.clear();

      setUserProfile(null);
      setFarms([]);

      toast.success("Logged out successfully");
      navigate("/login", { replace: true });
    } catch (error: any) {
      toast.error(error.message || "Failed to logout properly");
    }
  };

  const openFarmForEdit = (farm: any) => {
    setFarmToEdit(farm);
    setShowFarmPicker(false);
    setShowFarmModal(true);
  };

  const openCropForEdit = (crop: any, farmId: string) => {
    setCropToEdit(crop);
    setCropFarmId(farmId);
    setShowCropPicker(false);
    setShowCropModal(true);
  };

  const settingsMenuItems = [
    {
      icon: <User className="w-5 h-5 text-green-600" />,
      title: "Profile Information",
      description: "Edit your personal details",
      onClick: () => setShowProfileModal(true),
    },
    {
      icon: <Lock className="w-5 h-5 text-blue-600" />,
      title: "Change Password",
      description: "Update your password",
      onClick: () => setShowPasswordModal(true),
    },
    {
      icon: <Map className="w-5 h-5 text-orange-600" />,
      title: "Edit Farms",
      description: "Manage your farm details",
      onClick: () => setShowFarmPicker(true),
    },
    {
      icon: <Sprout className="w-5 h-5 text-purple-600" />,
      title: "Edit Crops",
      description: "Manage your crops",
      onClick: () => setShowCropPicker(true),
    },
  ];

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-4 border-b border-gray-200 sticky top-0 z-10">
        <button
          type="button"
          onClick={() => navigate("/home")}
          className="flex items-center gap-2 text-gray-700 hover:text-gray-900 mb-3"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Back</span>
        </button>

        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
      </div>

      <div className="px-4 py-6 space-y-4">
        {userProfile && (
          <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-2xl p-5 text-white shadow-lg">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-white" />
              </div>

              <div>
                <h3 className="font-bold text-xl">
                  {userProfile.fullName || userProfile.full_name}
                </h3>
                <p className="text-green-100 text-sm">
                  Email: {userProfile.farmerId || userProfile.farmer_id}
                </p>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="bg-white rounded-2xl p-5 text-center text-gray-500">
            Loading settings...
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {settingsMenuItems.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={item.onClick}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 border-b last:border-0"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center">
                  {item.icon}
                </div>

                <div className="text-left">
                  <div className="font-semibold">{item.title}</div>
                  <div className="text-sm text-gray-600">
                    {item.description}
                  </div>
                </div>
              </div>

              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowLanguageSelector(true)}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 border-b"
          >
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-gray-600" />

              <div className="text-left">
                <div className="font-semibold">Language</div>
                <div className="text-sm text-gray-600">{currentLanguage}</div>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>

          <button
            type="button"
            onClick={() => setShowVoiceAccess(true)}
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
          >
            <div className="flex items-center gap-3">
              <Mic className="w-5 h-5 text-blue-600" />

              <div className="text-left">
                <div className="font-semibold">Voice Assistance</div>
                <div className="text-sm text-gray-600">
                  Talk and listen features
                </div>
              </div>
            </div>

            <ChevronRight className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-5 h-5 text-green-600" />
            <h2 className="font-semibold">Notifications</h2>
          </div>

          <div className="space-y-3">
            {Object.entries(notificationPrefs).map(([key, value]) => (
              <label
                key={key}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
              >
                <span className="font-medium">{getNotificationLabel(key)}</span>

                <input
                  type="checkbox"
                  checked={value}
                  onChange={() =>
                    handleNotificationToggle(
                      key as keyof typeof notificationPrefs
                    )
                  }
                  className="w-5 h-5 accent-green-600"
                />
              </label>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 bg-red-50 text-red-600 rounded-xl font-medium"
        >
          Log Out
        </button>
      </div>

      {showFarmPicker && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col">
            <div className="p-5 border-b flex justify-between items-center">
              <h3 className="font-bold text-lg">Choose Farm to Edit</h3>
              <button type="button" onClick={() => setShowFarmPicker(false)}>
                ✕
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto">
              {farms.length === 0 && <p>No farms found.</p>}

              {farms.map((farm) => (
                <div key={farm.id} className="border rounded-xl p-4">
                  <button
                    type="button"
                    onClick={() => openFarmForEdit(farm)}
                    className="w-full text-left"
                  >
                    <div className="font-semibold">{farm.name}</div>
                    <div className="text-sm text-gray-600">
                      {farm.location}
                    </div>
                    <div className="text-xs text-gray-500">
                      Soil: {farm.soilType || "Not set"}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteFarm(farm)}
                    className="mt-3 w-full py-2 bg-red-50 text-red-600 rounded-xl font-medium flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Farm
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showCropPicker && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col">
            <div className="p-5 border-b flex justify-between items-center">
              <h3 className="font-bold text-lg">Choose Crop to Edit</h3>
              <button type="button" onClick={() => setShowCropPicker(false)}>
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {farms.every((farm) => !farm.crops?.length) && (
                <p>No crops found.</p>
              )}

              {farms.map((farm) =>
                (farm.crops || []).map((crop: any) => (
                  <div key={crop.id} className="border rounded-xl p-4">
                    <button
                      type="button"
                      onClick={() => openCropForEdit(crop, farm.id)}
                      className="w-full text-left"
                    >
                      <div className="font-semibold">
                        {crop.emoji} {crop.name}
                      </div>

                      <div className="text-sm text-gray-600">
                        Farm: {farm.name}
                      </div>

                      <div className="text-sm text-gray-600">
                        Variety: {crop.variety || "standard"}
                      </div>

                      <div className="text-sm text-gray-600">
                        Soil: {crop.soilType || "Not set"}
                      </div>

                      <div className="text-sm text-gray-600">
                        Planted: {crop.plantedDate}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteCrop(crop)}
                      className="mt-3 w-full py-2 bg-red-50 text-red-600 rounded-xl font-medium flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Crop
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <EditProfileModal
        open={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onSave={(profile) => {
          setUserProfile(profile);
          loadData();
        }}
      />

      <ChangePasswordModal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />

      <AddFarmModal
        open={showFarmModal}
        onClose={() => {
          setShowFarmModal(false);
          setFarmToEdit(null);
        }}
        farmToEdit={farmToEdit}
        onUpdate={handleFarmUpdate}
      />

      <AddCropModal
        open={showCropModal}
        onClose={() => {
          setShowCropModal(false);
          setCropToEdit(null);
          setCropFarmId("");
        }}
        cropToEdit={cropToEdit}
        editFarmId={cropFarmId}
        selectedFarmId={cropFarmId}
        onUpdate={handleCropUpdate}
      />

      <LanguageSelector
        open={showLanguageSelector}
        onClose={() => {
          setShowLanguageSelector(false);
          loadData();
        }}
      />

      <VoiceAccessibility
        open={showVoiceAccess}
        onClose={() => setShowVoiceAccess(false)}
      />
    </div>
  );
}