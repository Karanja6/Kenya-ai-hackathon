import { useState } from "react";
import { X, Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ChangePasswordModal({
  open,
  onClose,
}: ChangePasswordModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleClose = () => {
    setFormData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    onClose();
  };

  const handleSubmit = () => {
    const profile = JSON.parse(localStorage.getItem("userProfile") || "{}");

    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }

    if (profile.password && profile.password !== formData.currentPassword) {
      toast.error("Current password is incorrect");
      return;
    }

    if (formData.newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    const updatedProfile = {
      ...profile,
      password: formData.newPassword,
    };

    toast.success("Password updated successfully");
    handleClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-lg">Change Password</h3>
          </div>

          <button onClick={handleClose} className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <input
            type="password"
            value={formData.currentPassword}
            onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
            placeholder="Current Password"
            className="w-full px-4 py-3 border rounded-xl"
          />

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={formData.newPassword}
              onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
              placeholder="New Password"
              className="w-full px-4 py-3 border rounded-xl"
            />
            <button
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2"
              type="button"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

          <input
            type="password"
            value={formData.confirmPassword}
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
            placeholder="Confirm New Password"
            className="w-full px-4 py-3 border rounded-xl"
          />
        </div>

        <div className="p-5 border-t grid grid-cols-2 gap-3">
          <button onClick={handleClose} className="py-3 border rounded-xl">
            Cancel
          </button>
          <button onClick={handleSubmit} className="py-3 bg-green-600 text-white rounded-xl">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}