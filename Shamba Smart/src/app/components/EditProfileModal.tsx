import { useEffect, useState } from "react";
import { X, User } from "lucide-react";
import { toast } from "sonner";

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (profile: any) => void;
}

export default function EditProfileModal({
  open,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const [formData, setFormData] = useState({
    fullName: "",
    farmerId: "",
    contact: "",
  });

  useEffect(() => {
    if (open) {
      const profile = JSON.parse(localStorage.getItem("userProfile") || "{}");

      setFormData({
        fullName: profile.fullName || "",
        farmerId: profile.farmerId || "",
        contact: profile.contact || "",
      });
    }
  }, [open]);

  const handleSubmit = () => {
    if (!formData.fullName || !formData.farmerId || !formData.contact) {
      toast.error("Please fill in all fields");
      return;
    }

    const oldProfile = JSON.parse(localStorage.getItem("userProfile") || "{}");

    const updatedProfile = {
      ...oldProfile,
      ...formData,
    };

    onSave(updatedProfile);
    toast.success("Profile updated successfully");
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
        <div className="sticky top-0 bg-white flex items-center justify-between p-5 border-b">
          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-green-600" />
            <h3 className="font-bold text-lg">Edit Profile</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <input
            type="text"
            value={formData.fullName}
            onChange={(e) =>
              setFormData({ ...formData, fullName: e.target.value })
            }
            placeholder="Full Name"
            className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          <input
            type="text"
            value={formData.farmerId}
            onChange={(e) =>
              setFormData({ ...formData, farmerId: e.target.value })
            }
            placeholder="Farmer ID"
            className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          <input
            type="tel"
            value={formData.contact}
            onChange={(e) =>
              setFormData({ ...formData, contact: e.target.value })
            }
            placeholder="Contact Number"
            className="w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        <div className="sticky bottom-0 bg-white p-5 border-t grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="py-3 border rounded-xl"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="py-3 bg-green-600 text-white rounded-xl"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}