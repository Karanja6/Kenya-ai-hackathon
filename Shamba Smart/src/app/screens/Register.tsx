import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Sprout, MapPin, Eye, EyeOff, X } from "lucide-react";
import AddFarmModal from "../components/AddFarmModal";
import { authApi, farmsApi } from "../utils/api";

type UserRole = "farmer" | "driver" | "expert";

export default function Register() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showAddFarmPrompt, setShowAddFarmPrompt] = useState(false);
  const [showAddFarmModal, setShowAddFarmModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddingFarm, setIsAddingFarm] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    farmerId: "",
    contact: "",
    password: "",
    confirmPassword: "",
    role: "farmer" as UserRole,
  });

  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    setFormData({
      fullName: "",
      farmerId: "",
      contact: "",
      password: "",
      confirmPassword: "",
      role: "farmer",
    });

    setErrors({});
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, []);

  const isValidEmail = (farmer_id: string) => {
    return farmer_id.includes("@") && farmer_id.endsWith(".com");
  };

  const isValidPhoneNumber = (phone: string) => {
    return /^\d{10}$/.test(phone);
  };
  const formatFarm = (farm: any) => ({
  id: String(farm.id),
  name: farm.name,
  location: farm.location,

  size: farm.size ? String(farm.size) : "",

  crops: farm.crops || [],

  soilType: farm.soil_type || farm.soilType || "",

  soilPh: farm.soil_ph ? String(farm.soil_ph) : farm.soilPh || "",

  hasSensors:
    farm.has_sensors ?? farm.hasSensors ?? false,

  humidity: farm.humidity ? String(farm.humidity) : "",
  altitude: farm.altitude ? String(farm.altitude) : "",
  rainfall: farm.rainfall ? String(farm.rainfall) : "",
  temperature: farm.temperature ? String(farm.temperature) : "",
});
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    let value = e.target.value;

    if (e.target.name === "contact") {
      value = value.replace(/\D/g, "").slice(0, 10);
    }

    setFormData((prev) => ({
      ...prev,
      [e.target.name]: value,
    }));

    setErrors((prev: any) => ({
      ...prev,
      [e.target.name]: "",
      general: "",
    }));
  };

  const validateForm = () => {
    const newErrors: any = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }

    if (!formData.farmerId.trim()) {
      newErrors.farmerId = "Email is required";
    } else if (!isValidEmail(formData.farmerId.trim())) {
      newErrors.farmerId = "Email must include @ and end with .com";
    }

    if (!formData.contact.trim()) {
      newErrors.contact = "Contact number is required";
    } else if (!isValidPhoneNumber(formData.contact)) {
      newErrors.contact = "Phone number must be exactly 10 digits";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const saveLoggedInUser = (user: any, token?: string) => {
  const safeUser = {
    ...user,
    fullName: user.fullName || formData.fullName,
    farmerId: user.farmerId || formData.farmerId,
    contact: user.contact || formData.contact,
    role: user.role || formData.role,
    activePortal: user.role || formData.role,
    points: user.points ?? 0,
    rating: user.rating ?? 5.0,
  };
  localStorage.setItem("activePortal", safeUser.role);
};
  const redirectAfterRegister = (role: string) => {
    if (role === "driver") {
      navigate("/driver-dashboard");
      return;
    }

    if (role === "expert") {
      navigate("/expert-dashboard");
      return;
    }

    setShowAddFarmPrompt(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
const payload = {
  fullName: formData.fullName,
  farmerId: formData.farmerId.trim().toLowerCase(),
  contact: formData.contact,
  password: formData.password,
  role: formData.role,
};

const response = await authApi.register(payload);
const user = response.user;

saveLoggedInUser(user);
redirectAfterRegister(user.role || formData.role);
    } catch (error: any) {
      setErrors({
        general: error.message || "Registration failed. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddFarm = async (farm: any) => {
    try {
      setIsAddingFarm(true);

      const response = await farmsApi.create({
        name: farm.name,
        location: farm.location,
        size: farm.size,
        soilType: farm.soilType,
        soilPh: farm.soilPh,
        hasSensors: farm.hasSensors,
        humidity: farm.humidity,
        altitude: farm.altitude,
        rainfall: farm.rainfall,
        temperature: farm.temperature,
      });

      const savedFarm = formatFarm({
        ...response.farm,
        crops: [],
      });

      const existingFarms = JSON.parse(localStorage.getItem("farms") || "[]");
      const updatedFarms = [savedFarm, ...existingFarms];

      localStorage.setItem("farms", JSON.stringify(updatedFarms));
      localStorage.setItem("selectedFarm", JSON.stringify(savedFarm));

      setShowAddFarmModal(false);
      setShowAddFarmPrompt(false);

      navigate("/farms");
    } catch (error: any) {
      setErrors({
        general: error.message || "Farm was not saved. Please try again.",
      });

      setShowAddFarmModal(false);
      setShowAddFarmPrompt(true);
    } finally {
      setIsAddingFarm(false);
    }
  };

  const handleSkipFarm = () => {
    setShowAddFarmPrompt(false);
    navigate("/farms");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <div className="max-w-md mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Sprout className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-gray-900">Smart Farm</h1>
          <p className="text-gray-600 mt-2">Create Your Farming Account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.general && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
              {errors.general}
            </div>
          )}

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Full Name
            </label>

            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Enter your full name"
              autoComplete="off"
              className={`w-full px-4 py-3 border ${
                errors.fullName ? "border-red-500" : "border-gray-300"
              } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
            />

            {errors.fullName && (
              <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Email
            </label>

            <input
              type="email"
              name="farmerId"
              value={formData.farmerId}
              onChange={handleChange}
              placeholder="e.g. farmer@gmail.com"
              autoComplete="off"
              className={`w-full px-4 py-3 border ${
                errors.farmerId ? "border-red-500" : "border-gray-300"
              } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
            />

            {errors.farmerId && (
              <p className="text-red-500 text-sm mt-1">{errors.farmerId}</p>
            )}
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Contact Number
            </label>

            <input
              type="tel"
              name="contact"
              value={formData.contact}
              onChange={handleChange}
              placeholder="e.g. 0712345678"
              autoComplete="off"
              className={`w-full px-4 py-3 border ${
                errors.contact ? "border-red-500" : "border-gray-300"
              } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
            />

            {errors.contact && (
              <p className="text-red-500 text-sm mt-1">{errors.contact}</p>
            )}
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Account Type
            </label>

            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="farmer">Farmer</option>
              <option value="driver">Driver</option>
              <option value="expert">Expert</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
                className={`w-full px-4 py-3 pr-12 border ${
                  errors.password ? "border-red-500" : "border-gray-300"
                } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>

            {errors.password && (
              <p className="text-red-500 text-sm mt-1">{errors.password}</p>
            )}
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Confirm Password
            </label>

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your password"
                className={`w-full px-4 py-3 pr-12 border ${
                  errors.confirmPassword ? "border-red-500" : "border-gray-300"
                } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
              />

              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>

            {errors.confirmPassword && (
              <p className="text-red-500 text-sm mt-1">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold text-lg transition-colors mt-6"
          >
            {isSubmitting ? "Creating Account..." : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-gray-600 mt-6">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-green-600 font-semibold hover:text-green-700"
          >
            Log In
          </button>
        </p>
      </div>

      {showAddFarmPrompt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl relative">
            <button
              type="button"
              onClick={handleSkipFarm}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
              aria-label="Close"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>

            <div className="p-6 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-8 h-8 text-green-600" />
              </div>

              <h3 className="font-bold text-xl text-gray-900 mb-2">
                Welcome to Smart Farm!
              </h3>

              <p className="text-gray-600 mb-6">
                Let&apos;s get started by adding your first farm.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleSkipFarm}
                  className="py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                >
                  Skip for Now
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowAddFarmPrompt(false);
                    setShowAddFarmModal(true);
                  }}
                  className="py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors"
                >
                  Add Farm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <AddFarmModal
        open={showAddFarmModal}
        onClose={() => {
          setShowAddFarmModal(false);
          setShowAddFarmPrompt(true);
        }}
        onAdd={handleAddFarm}
      />

      {isAddingFarm && (
        <div className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center">
          <div className="bg-white rounded-xl px-5 py-4 shadow-xl text-sm font-medium text-gray-700">
            Saving farm...
          </div>
        </div>
      )}
    </div>
  );
}