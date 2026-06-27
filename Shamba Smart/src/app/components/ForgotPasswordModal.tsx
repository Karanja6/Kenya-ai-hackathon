import { useState } from "react";
import { X, KeyRound, Eye, EyeOff } from "lucide-react";

interface ForgotPasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ForgotPasswordModal({
  open,
  onClose,
}: ForgotPasswordModalProps) {
  const [step, setStep] = useState<"request" | "verify" | "reset">("request");

  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState<any>({});
  const [successMessage, setSuccessMessage] = useState("");

  if (!open) return null;

  const isValidEmail = (email: string) => {
    return email.includes("@") && email.endsWith(".com");
  };

  const isValidPhoneNumber = (phone: string) => {
    return /^\d{10}$/.test(phone);
  };

  const getSavedUser = () => {
    const savedProfile = localStorage.getItem("userProfile");
    if (!savedProfile) return null;
    return JSON.parse(savedProfile);
  };

  const resetModal = () => {
    setStep("request");
    setIdentifier("");
    setCode("");
    setNewPassword("");
    setConfirmPassword("");
    setErrors({});
    setSuccessMessage("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleIdentifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    if (/^\d/.test(value)) {
      value = value.replace(/\D/g, "").slice(0, 10);
    }

    setIdentifier(value);
    setErrors({});
    setSuccessMessage("");
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setCode(value);
    setErrors({});
  };

  const handleSendCode = () => {
    const userProfile = getSavedUser();

    if (!userProfile) {
      setErrors({
        identifier: "No account found. Please register first.",
      });
      return;
    }

    const enteredIdentifier = identifier.trim().toLowerCase();

    const savedFarmerId = String(userProfile.farmerId || "")
      .trim()
      .toLowerCase();

    const savedContact = String(userProfile.contact || "").trim();

    if (!enteredIdentifier) {
      setErrors({
        identifier: "Enter your Farmer ID email or contact number.",
      });
      return;
    }

    const isEmailInput = enteredIdentifier.includes("@");

    if (isEmailInput && !isValidEmail(enteredIdentifier)) {
      setErrors({
        identifier: "Enter a valid Farmer ID email.",
      });
      return;
    }

    if (!isEmailInput && !isValidPhoneNumber(enteredIdentifier)) {
      setErrors({
        identifier: "Contact number must be exactly 10 digits.",
      });
      return;
    }

    if (
      enteredIdentifier !== savedFarmerId &&
      enteredIdentifier !== savedContact
    ) {
      setErrors({
        identifier: "These details do not match any registered account.",
      });
      return;
    }

    // Backend will send the real code here.
    setStep("verify");
    setSuccessMessage("Verification code sent successfully.");
  };

  const handleVerifyCode = () => {
    if (!code.trim()) {
      setErrors({
        code: "Enter the verification code.",
      });
      return;
    }

    if (code.length !== 6) {
      setErrors({
        code: "Verification code must be 6 digits.",
      });
      return;
    }

    // Backend will verify the real code here.
    setStep("reset");
    setSuccessMessage("Code verified. You can now change your password.");
  };

  const handleChangePassword = () => {
    const userProfile = getSavedUser();

    if (!userProfile) {
      setErrors({
        password: "No account found. Please register first.",
      });
      return;
    }

    if (!newPassword.trim()) {
      setErrors({
        password: "New password is required.",
      });
      return;
    }

    if (newPassword.length < 6) {
      setErrors({
        password: "Password must be at least 6 characters.",
      });
      return;
    }

    if (!confirmPassword.trim()) {
      setErrors({
        confirmPassword: "Please confirm your password.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrors({
        confirmPassword: "Passwords do not match.",
      });
      return;
    }

    const updatedProfile = {
      ...userProfile,
      password: newPassword,
    };


    setSuccessMessage("Password changed successfully. Please log in.");
    resetModal();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-green-600" />
            <h2 className="font-bold text-lg text-gray-900">
              Forgot Password
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {successMessage && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
              {successMessage}
            </div>
          )}

          {step === "request" && (
            <>
              <p className="text-gray-600 text-sm">
                Enter your Farmer ID email or contact number. We will send you a
                verification code.
              </p>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Farmer ID Email or Contact Number
                </label>

                <input
                  type="text"
                  value={identifier}
                  onChange={handleIdentifierChange}
                  placeholder="e.g. farmer@gmail.com or 0712345678"
                  className={`w-full px-4 py-3 border ${
                    errors.identifier ? "border-red-500" : "border-gray-300"
                  } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
                />

                {errors.identifier && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.identifier}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSendCode}
                className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold"
              >
                Send Code
              </button>
            </>
          )}

          {step === "verify" && (
            <>
              <p className="text-gray-600 text-sm">
                Enter the 6-digit verification code sent to your account.
              </p>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Verification Code
                </label>

                <input
                  type="text"
                  value={code}
                  onChange={handleCodeChange}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className={`w-full px-4 py-3 border ${
                    errors.code ? "border-red-500" : "border-gray-300"
                  } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
                />

                {errors.code && (
                  <p className="text-red-500 text-sm mt-1">{errors.code}</p>
                )}
              </div>

              <button
                type="button"
                onClick={handleVerifyCode}
                className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold"
              >
                Verify Code
              </button>

              <button
                type="button"
                onClick={handleSendCode}
                className="w-full py-3 border border-green-600 text-green-600 rounded-xl font-semibold"
              >
                Resend Code
              </button>
            </>
          )}

          {step === "reset" && (
            <>
              <p className="text-gray-600 text-sm">
                Create a new password for your account.
              </p>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  New Password
                </label>

                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setErrors({});
                    }}
                    placeholder="Enter new password"
                    className={`w-full px-4 py-3 pr-12 border ${
                      errors.password ? "border-red-500" : "border-gray-300"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {errors.password && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 font-medium mb-2">
                  Confirm New Password
                </label>

                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrors({});
                    }}
                    placeholder="Confirm new password"
                    className={`w-full px-4 py-3 pr-12 border ${
                      errors.confirmPassword
                        ? "border-red-500"
                        : "border-gray-300"
                    } rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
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
                type="button"
                onClick={handleChangePassword}
                className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold"
              >
                Change Password
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}