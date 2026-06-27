import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Sprout, Eye, EyeOff } from "lucide-react";
import ForgotPasswordModal from "../components/ForgotPasswordModal";
import { authApi } from "../utils/api";

type Portal = "farmer" | "driver" | "expert";

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [portal, setPortal] = useState<Portal>("farmer");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    farmerId: "",
    password: "",
  });

  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    setFormData({
      farmerId: "",
      password: "",
    });

    setErrors({});
    setShowPassword(false);
  }, []);

  const isValidEmail = (email: string) => {
    return email.includes("@") && email.endsWith(".com");
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));

    setErrors((prev: any) => ({
      ...prev,
      [e.target.name]: "",
      general: "",
    }));
  };

  const validateForm = () => {
    const newErrors: any = {};

    if (!formData.farmerId.trim()) {
      newErrors.farmerId = "Email is required";
    } else if (!isValidEmail(formData.farmerId.trim())) {
      newErrors.farmerId = "Email must include @ and end with .com";
    }

    if (!formData.password.trim()) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const saveLoggedInUser = (user: any, token?: string) => {
  const safeUser = {
    ...user,
    farmerId: user.farmerId || formData.farmerId,
    activePortal: portal,
    points: user.points ?? 0,
    rating: user.rating ?? 5.0,
  };
  localStorage.setItem("user", JSON.stringify(safeUser));
};

  const getRoleForBackend = () => {
    if (portal === "driver") return "driver";
    if (portal === "expert") return "expert";
    return "farmer";
  };

  const redirectByRole = (role?: string) => {
    const cleanRole = String(role || "").toLowerCase();

    if (cleanRole === "driver") {
      navigate("/driver-dashboard");
      return;
    }

    if (cleanRole === "expert") {
      navigate("/expert-dashboard");
      return;
    }

    navigate("/farms");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      const response = await authApi.login({
  farmerId: formData.farmerId.trim().toLowerCase(),
  password: formData.password,
  role: getRoleForBackend(),
});

saveLoggedInUser(response.user); // NO TOKEN
redirectByRole(response.user.role);
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.message ||
        "An error occurred during login.";

      if (message.toLowerCase().includes("not found")) {
        setErrors({
          general: "Unknown user. Please register first.",
        });
      } else if (
        message.toLowerCase().includes("invalid") ||
        message.toLowerCase().includes("password") ||
        message.toLowerCase().includes("credentials")
      ) {
        setErrors({
          general: "Invalid credentials. Please check your email or password.",
        });
      } else {
        setErrors({
          general: message,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white">
      <div className="max-w-md mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Sprout className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-gray-900">Smart Farm</h1>
          <p className="text-gray-600 mt-2">Welcome back to Shamba Smart</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
          {errors.general && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
              {errors.general}
            </div>
          )}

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
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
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

            <div className="text-right mt-2">
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-green-600 font-semibold hover:text-green-700 text-sm"
              >
                Forgot Password?
              </button>
            </div>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Login As
            </label>

            <select
              value={portal}
              onChange={(e) => setPortal(e.target.value as Portal)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="farmer">Farmer</option>
              <option value="driver">Driver</option>
              <option value="expert">Expert</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-semibold text-lg transition-colors mt-6"
          >
            {isSubmitting ? "Logging In..." : "Log In"}
          </button>
        </form>

        <p className="text-center text-gray-600 mt-6">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="text-green-600 font-semibold hover:text-green-700"
          >
            Sign Up
          </button>
        </p>
      </div>

      <ForgotPasswordModal
        open={showForgotModal}
        onClose={() => setShowForgotModal(false)}
      />
    </div>
  );
}
