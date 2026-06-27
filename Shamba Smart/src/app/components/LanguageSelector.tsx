import { X, Globe, Check } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

interface LanguageSelectorProps {
  open: boolean;
  onClose: () => void;
}

const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "sw", name: "Swahili", nativeName: "Kiswahili" },
  { code: "ki", name: "Kikuyu", nativeName: "Gĩkũyũ" },
  { code: "kam", name: "Kamba", nativeName: "Kikamba" },
  { code: "luo", name: "Luo", nativeName: "Dholuo" },
  { code: "guz", name: "Kisii", nativeName: "Ekegusii" },
  { code: "luy", name: "Luhya", nativeName: "Luluhya" },
  { code: "mer", name: "Meru", nativeName: "Kĩmĩrũ" },
];

export default function LanguageSelector({ open, onClose }: LanguageSelectorProps) {
  const [selectedLanguage, setSelectedLanguage] = useState("en");

  useEffect(() => {
    const savedLanguage = localStorage.getItem("appLanguage");
    if (savedLanguage) {
      setSelectedLanguage(savedLanguage);
    }
  }, []);

  const handleSelectLanguage = (code: string) => {
    setSelectedLanguage(code);
    localStorage.setItem("appLanguage", code);
    const language = LANGUAGES.find((l) => l.code === code);
    toast.success(`Language changed to ${language?.name}`);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Globe className="w-6 h-6 text-green-600" />
            <h3 className="font-bold text-gray-900 text-lg">Select Language</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          <p className="text-sm text-gray-600 mb-4">
            Choose your preferred language for the app
          </p>

          {LANGUAGES.map((language) => (
            <button
              key={language.code}
              onClick={() => handleSelectLanguage(language.code)}
              className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                selectedLanguage === language.code
                  ? "border-green-600 bg-green-50"
                  : "border-gray-200 hover:border-gray-300 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-gray-900">{language.name}</div>
                  <div className="text-sm text-gray-600">{language.nativeName}</div>
                </div>
                {selectedLanguage === language.code && (
                  <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                    <Check className="w-5 h-5 text-white" />
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-200">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-3">
            <p className="text-sm text-blue-900">
              <span className="font-semibold">Note:</span> The app interface will update
              to your selected language. Voice assistance also supports all these
              languages.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
