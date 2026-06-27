import { useState } from "react";
import {
  Camera,
  Paperclip,
  Search,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { diagnosisApi } from "../utils/api";

export default function Diagnosis() {
  const navigate = useNavigate();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [result, setResult] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      setSelectedImage(event.target?.result as string);
    };

    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!description.trim() && !selectedFile) {
      toast.error("Describe the issue or attach a photo first.");
      return;
    }

    try {
      setIsAnalyzing(true);

      const response = await diagnosisApi.analyze({
        description: description.trim(),
        image: selectedFile,
      });

      setResult(response.diagnosis || response.result || response.data);
    } catch (error: any) {
      toast.error(error.message || "Failed to analyze crop issue.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "low":
        return "bg-green-100 text-green-700 border-green-300";
      case "moderate":
        return "bg-yellow-100 text-yellow-700 border-yellow-300";
      case "high":
        return "bg-red-100 text-red-700 border-red-300";
      default:
        return "bg-gray-100 text-gray-700 border-gray-300";
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "low":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "moderate":
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case "high":
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const resetDiagnosis = () => {
    setResult(null);
    setSelectedImage(null);
    setSelectedFile(null);
    setDescription("");
  };

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="bg-white px-4 py-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">
          Pest & Disease Diagnosis
        </h1>
        <p className="text-gray-600">Describe the issue or upload a photo</p>
      </div>

      <div className="px-4 py-6 space-y-4">
        {!result ? (
          <>
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <h2 className="font-semibold text-gray-900 mb-3">
                Describe the Issue
              </h2>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="E.g., Yellow spots on leaves, holes in leaves, wilting..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 min-h-[100px] resize-none"
              />

              <div className="mt-4 flex gap-3">
                <label className="flex-1 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors cursor-pointer flex items-center justify-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  <Paperclip className="w-5 h-5" />
                  <span>{selectedImage ? "Change Photo" : "Attach Photo"}</span>
                </label>

                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || (!description.trim() && !selectedFile)}
                  className="flex-1 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5" />
                      Analyze
                    </>
                  )}
                </button>
              </div>
            </div>

            {selectedImage && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900">Uploaded Photo</h3>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImage(null);
                      setSelectedFile(null);
                    }}
                    className="text-sm text-red-600 hover:text-red-700 font-medium"
                  >
                    Remove
                  </button>
                </div>

                <div className="relative w-full h-48 bg-gray-100 rounded-xl overflow-hidden">
                  <img
                    src={selectedImage}
                    alt="Uploaded crop"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Tips for Best Results
              </h3>

              <ul className="space-y-1.5 text-sm text-blue-800">
                <li>• Take clear, well-lit photos of affected areas</li>
                <li>• Include close-up shots of symptoms</li>
                <li>• Describe symptoms in detail for accurate diagnosis</li>
              </ul>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-7 h-7 text-red-600" />
                </div>

                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900 mb-2">
                    {result.name || "Possible Crop Issue"}
                  </h2>

                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className={`text-sm font-medium px-3 py-1 rounded-full border flex items-center gap-1 ${getSeverityColor(
                        result.severity || "moderate"
                      )}`}
                    >
                      {getSeverityIcon(result.severity || "moderate")}
                      {(result.severity || "moderate").charAt(0).toUpperCase() +
                        (result.severity || "moderate").slice(1)}{" "}
                      Severity
                    </span>

                    <span className="text-sm text-gray-600">
                      {result.confidence || 70}% confident
                    </span>
                  </div>

                  <p className="text-gray-700 text-sm">
                    {result.description || "The system found a possible crop issue."}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-red-50 rounded-2xl p-5 border border-red-200">
              <h3 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Recommended Action
              </h3>

              <ul className="space-y-2">
                {(result.treatment || []).map((step: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-red-800">
                    <span className="font-bold mt-0.5">{idx + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-blue-50 rounded-2xl p-5 border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                <CheckCircle className="w-5 h-5" />
                Prevention Tips
              </h3>

              <ul className="space-y-2">
                {(result.prevention || []).map((tip: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-blue-800">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={resetDiagnosis}
                className="py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                New Diagnosis
              </button>

              <button
                type="button"
                onClick={() => navigate("/advice")}
                className="py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors"
              >
                Contact Expert
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}