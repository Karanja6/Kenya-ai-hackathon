import { X, Cloud, AlertCircle, CheckCircle, Wifi, Thermometer, Droplets, Wind, Activity } from "lucide-react";
import { useEffect, useState } from "react";
import { farmsApi, weatherApi } from "../utils/api";

interface WeatherSoilModalProps {
  open: boolean;
  onClose: () => void;
  cropName: string;
  cropStage?: string;
  crop?: any;
  allCrops?: any[];
  plannerActions?: any[];
}

interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  soilMoisture: number;
  condition?: string;
  wind_kph?: number;
}

interface Farm {
  id: string | number;
  name: string;
  location: string;
  has_sensors?: boolean;
  hasSensors?: boolean;
  temperature?: number | string | null;
  humidity?: number | string | null;
  rainfall?: number | string | null;
  soil_moisture?: number | string | null;
  soilMoisture?: number | string | null;
}

export default function WeatherSoilModal({
  open,
  onClose,
  cropName,
  crop,
  allCrops = [],
  plannerActions = [],
}: WeatherSoilModalProps) {
  const [inputMethod, setInputMethod] = useState<"weather" | "sensor">("weather");
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState("manual");
  const [farmLocation, setFarmLocation] = useState("");
  const [result, setResult] = useState<any>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [isFetchingSensor, setIsFetchingSensor] = useState(false);
  const [error, setError] = useState("");
  const [dataSource, setDataSource] = useState("");

  // ─── Load farms on open ───────────────────────────────────────
  useEffect(() => {
    if (!open) return;
    const loadFarms = async () => {
      try {
        const response = await farmsApi.getAll();
        setFarms(response.farms || []);
      } catch (err) {
        console.error("LOAD FARMS ERROR:", err);
        setFarms([]);
      }
    };
    loadFarms();
  }, [open]);

  const selectedFarm = farms.find((f) => String(f.id) === String(selectedFarmId));

  // ─── Farm select ──────────────────────────────────────────────
  const handleFarmSelect = (farmId: string) => {
    setSelectedFarmId(farmId);
    setError("");
    setResult(null);
    setDataSource("");
    if (farmId === "manual") {
      setFarmLocation("");
      return;
    }
    const farm = farms.find((f) => String(f.id) === farmId);
    if (farm) setFarmLocation(farm.location || "");
  };

  // ─── Normalise live weather response ─────────────────────────
  const getNum = (value: any, fallback = 0) => {
    const n = Number(value);
    return Number.isNaN(n) ? fallback : n;
  };

  const pick = (source: any, keys: string[], fallback = 0) => {
    for (const key of keys) {
      const v = source?.[key];
      if (v !== undefined && v !== null && v !== "") {
        const n = Number(v);
        if (!Number.isNaN(n)) return n;
      }
    }
    return fallback;
  };

  const normalizeWeatherResponse = (response: any): WeatherData => {
    const data = response?.data || response?.weather || response;
    return {
      temperature: getNum(pick(data, ["temperature", "temp", "temperature_c"], 24)),
      humidity:    getNum(pick(data, ["humidity"], 70)),
      rainfall:    getNum(pick(data, ["rainfall_mm", "precipitation_mm", "rain_mm", "rainfall", "rain"], 0)),
      soilMoisture: getNum(pick(data, ["soilMoisture", "soil_moisture", "soil_moisture_percent"], 55)),
      condition:   data?.condition || "",
      wind_kph:    getNum(pick(data, ["wind_kph", "wind_speed"], 0)),
    };
  };

  // ─── Analyse one planner action against live weather ─────────
  const analyzeAction = (action: any, liveWeather: WeatherData) => {
    const sg = action.stage_guidance || {};
    const plannerWeather = action.weather || {};

    // Prefer live weather, fallback to planner-enriched weather
    const temp     = liveWeather.temperature ?? getNum(plannerWeather.temperature, 24);
    const humid    = liveWeather.humidity    ?? getNum(plannerWeather.humidity, 70);
    const rainfall = liveWeather.rainfall    ?? getNum(plannerWeather.rainfall, 0);
    const moisture = liveWeather.soilMoisture;

    // Stage guidance ranges (from planner, not regex)
    const waterReq    = sg.water_requirement   || {};
    const waterMin    = Number(waterReq.min_mm  ?? 0);
    const waterMax    = Number(waterReq.max_mm  ?? 999);

    const checkVal = (val: number, min?: number, max?: number) => {
      if (min === undefined && max === undefined) return "unknown";
      if (min !== undefined && val < min) return "warning";
      if (max !== undefined && val > max) return "warning";
      return "good";
    };

    const details = [
      {
        label: "Temperature",
        value: `${temp.toFixed(1)}°C`,
        expected: "18 – 32°C",
        status: checkVal(temp, 18, 32),
      },
      {
        label: "Humidity",
        value: `${humid.toFixed(1)}%`,
        expected: "40 – 85%",
        status: checkVal(humid, 40, 85),
      },
      {
        label: "Rainfall / Water",
        value: `${rainfall.toFixed(1)} mm`,
        expected: waterMin || waterMax < 999
          ? `${waterMin} – ${waterMax === 999 ? "?" : waterMax} mm`
          : "Stage data unavailable",
        status: waterMin > 0 ? checkVal(rainfall, waterMin, waterMax) : "unknown",
      },
      {
        label: "Soil Moisture",
        value: `${moisture.toFixed(1)}%`,
        expected: "Sensor reading",
        status: "unknown" as const,
      },
    ];

    // Activity timing
    const titleLower = String(action.title || "").toLowerCase();
    let timing = "Suitable now";

    if (titleLower.includes("spray") || titleLower.includes("fungicide") || titleLower.includes("pesticide")) {
      timing = rainfall > 5 ? "Not suitable — rain expected" : "Suitable now";
    } else if (titleLower.includes("irrigat") || titleLower.includes("water")) {
      timing = rainfall > 10 || moisture > 75 ? "Not needed — adequate moisture" : "Suitable now";
    } else if (titleLower.includes("fertiliz")) {
      timing = rainfall > 25 ? "Not suitable — heavy rain" : "Suitable now";
    } else if (details.some((d) => d.status === "warning")) {
      timing = "Conditions not ideal — check details";
    }

    const hasWarning = details.some((d) => d.status === "warning") || timing.startsWith("Not");

    return {
      cropName:  action.crop || cropName,
      variety:   action.variety || "standard",
      stage:     action.stage || sg.stage || "Current Stage",
      farm:      action.farm || action.location || "",
      title:     action.title,
      reason:    action.reason,
      recommendation: action.recommendation,
      disease:   action.disease || [],
      market:    action.market || [],
      stageGuidance: sg,
      status:    hasWarning ? "warning" : "optimal",
      timing,
      details,
    };
  };

  // ─── Run analysis over all planner actions ────────────────────
  const runAnalysis = async (liveWeather: WeatherData) => {
    // If we have planner actions, use them directly — no reconstruction
    const actionsToAnalyze =
      plannerActions.length > 0
        ? plannerActions
        : allCrops.map((c) => ({ crop: c.name, icon: c.emoji, stage: c.stage, variety: c.variety, farm: c.farm }));

    if (actionsToAnalyze.length === 0) {
      setError("No crops or actions found to analyse.");
      return;
    }

    const cropResults = actionsToAnalyze.map((action) => analyzeAction(action, liveWeather));
    const hasWarning = cropResults.some((r) => r.status === "warning");

    setResult({
      status: hasWarning ? "warning" : "optimal",
      message: hasWarning
        ? "Some crop conditions need attention"
        : "Farm conditions look suitable",
      cropResults,
      liveWeather,
    });
  };

  // ─── Weather fetch ────────────────────────────────────────────
  const handleGetWeatherAndAnalyze = async () => {
    if (!farmLocation.trim()) {
      setError("Please choose a farm or enter the farm location first.");
      return;
    }
    setError("");
    setResult(null);
    setIsFetchingWeather(true);
    try {
      const response = await weatherApi.getWeather(farmLocation);
      const liveWeather = normalizeWeatherResponse(response);
      setDataSource(`Live weather for ${farmLocation}`);
      await runAnalysis(liveWeather);
    } catch {
      setError("Failed to fetch weather data. Please check the location and try again.");
    } finally {
      setIsFetchingWeather(false);
    }
  };

  // ─── Sensor fetch ─────────────────────────────────────────────
  const handleSensorFetchAndAnalyze = async () => {
    setError("");
    setResult(null);

    if (!selectedFarm || selectedFarmId === "manual") {
      setError("Please select a saved farm with connected sensors.");
      return;
    }
    const hasSensors = Boolean(selectedFarm.has_sensors || selectedFarm.hasSensors);
    if (!hasSensors) {
      setError("No sensors connected to this farm.");
      return;
    }

    const sensorData: WeatherData = {
      temperature:  Number(selectedFarm.temperature ?? 24),
      humidity:     Number(selectedFarm.humidity ?? 70),
      rainfall:     Number(selectedFarm.rainfall ?? 0),
      soilMoisture: Number(selectedFarm.soil_moisture ?? selectedFarm.soilMoisture ?? 55),
    };

    if ([sensorData.temperature, sensorData.humidity, sensorData.soilMoisture].some(Number.isNaN)) {
      setError("Sensor data is incomplete for this farm.");
      return;
    }

    setIsFetchingSensor(true);
    try {
      setDataSource(`Sensor data from ${selectedFarm.name}`);
      await runAnalysis(sensorData);
    } finally {
      setIsFetchingSensor(false);
    }
  };

  // ─── Reset ────────────────────────────────────────────────────
  const resetForm = () => {
    setSelectedFarmId("manual");
    setFarmLocation("");
    setResult(null);
    setError("");
    setInputMethod("weather");
    setDataSource("");
  };

  if (!open) return null;

  const isBusy = isFetchingWeather || isFetchingSensor;

  // ─── Render ───────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">Weather & Soil Data</h3>
            <p className="text-sm text-gray-600">{selectedFarm?.name || cropName}</p>
          </div>
          <button
            type="button"
            onClick={() => { onClose(); resetForm(); }}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">

          {!result ? (
            <>
              {/* Tab switcher */}
              <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-xl">
                {(["weather", "sensor"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => { setInputMethod(method); setError(""); }}
                    className={`py-2 rounded-lg font-medium flex items-center justify-center gap-1.5 ${
                      inputMethod === method
                        ? "bg-white text-green-600 shadow-sm"
                        : "text-gray-600"
                    }`}
                  >
                    {method === "weather"
                      ? <><Cloud className="w-4 h-4" /> Weather</>
                      : <><Wifi className="w-4 h-4" /> Sensor</>
                    }
                  </button>
                ))}
              </div>

              {error && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-xl text-sm">
                  {error}
                </div>
              )}

              {/* Inputs */}
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 space-y-3">
                <select
                  value={selectedFarmId}
                  onChange={(e) => handleFarmSelect(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                >
                  <option value="manual">
                    {inputMethod === "sensor" ? "Select farm with sensors" : "Enter location manually"}
                  </option>
                  {farms.map((farm) => (
                    <option key={farm.id} value={String(farm.id)}>
                      {farm.name} — {farm.location}
                    </option>
                  ))}
                </select>

                {inputMethod === "weather" && (
                  <input
                    type="text"
                    value={farmLocation}
                    onChange={(e) => { setFarmLocation(e.target.value); setSelectedFarmId("manual"); }}
                    placeholder="e.g. Nairobi, Kiambu, Nakuru"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
                  />
                )}

                <button
                  type="button"
                  onClick={inputMethod === "weather" ? handleGetWeatherAndAnalyze : handleSensorFetchAndAnalyze}
                  disabled={isBusy}
                  className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-medium transition-colors"
                >
                  {isFetchingWeather ? "Fetching Weather..."
                    : isFetchingSensor ? "Reading Sensors..."
                    : inputMethod === "weather" ? "Check Weather & Analyse"
                    : "Fetch Sensor Data & Analyse"}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">

              {/* Overall status banner */}
              <div className={`rounded-xl p-4 border flex items-start gap-3 ${
                result.status === "optimal"
                  ? "bg-green-50 border-green-200"
                  : "bg-yellow-50 border-yellow-200"
              }`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  result.status === "optimal" ? "bg-green-100" : "bg-yellow-100"
                }`}>
                  {result.status === "optimal"
                    ? <CheckCircle className="w-5 h-5 text-green-600" />
                    : <AlertCircle className="w-5 h-5 text-yellow-600" />
                  }
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{result.message}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{dataSource}</p>
                  {/* Live weather summary */}
                  {result.liveWeather && (
                    <div className="flex gap-3 mt-2 flex-wrap">
                      <span className="text-xs text-gray-600 flex items-center gap-1">
                        <Thermometer className="w-3 h-3" />
                        {result.liveWeather.temperature?.toFixed(1)}°C
                      </span>
                      <span className="text-xs text-gray-600 flex items-center gap-1">
                        <Droplets className="w-3 h-3" />
                        {result.liveWeather.humidity?.toFixed(0)}% humidity
                      </span>
                      <span className="text-xs text-gray-600 flex items-center gap-1">
                        <Cloud className="w-3 h-3" />
                        {result.liveWeather.rainfall?.toFixed(1)} mm rain
                      </span>
                      {result.liveWeather.wind_kph > 0 && (
                        <span className="text-xs text-gray-600 flex items-center gap-1">
                          <Wind className="w-3 h-3" />
                          {result.liveWeather.wind_kph?.toFixed(0)} kph
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Per-action cards */}
              {result.cropResults.map((r: any, idx: number) => (
                <div key={idx} className="border border-gray-200 rounded-2xl overflow-hidden bg-white">

                  {/* Card header */}
                  <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-gray-900">{r.cropName}</p>
                      <p className="text-xs text-gray-500">
                        {r.variety} • {r.stage}{r.farm ? ` • ${r.farm}` : ""}
                      </p>
                    </div>
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                      r.status === "optimal"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {r.status === "optimal" ? "Good" : "Attention"}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    {/* Activity + timing */}
                    {r.title && (
                      <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
                        <p className="text-xs text-gray-500 mb-0.5">Today's Activity</p>
                        <p className="font-semibold text-gray-900 text-sm">{r.title}</p>
                        <p className={`text-xs mt-1 font-medium ${
                          r.timing.startsWith("Not") || r.timing.startsWith("Conditions")
                            ? "text-yellow-600"
                            : "text-green-600"
                        }`}>
                          {r.timing}
                        </p>
                      </div>
                    )}

                    {/* Condition grid */}
                    <div className="grid grid-cols-2 gap-2">
                      {r.details.map((d: any, i: number) => (
                        <div key={i} className={`rounded-xl p-3 border ${
                          d.status === "good"    ? "bg-green-50 border-green-200"
                          : d.status === "warning" ? "bg-yellow-50 border-yellow-200"
                          : "bg-gray-50 border-gray-200"
                        }`}>
                          <p className="text-xs text-gray-500">{d.label}</p>
                          <p className="font-bold text-gray-900 text-sm">{d.value}</p>
                          <p className="text-[11px] text-gray-400 mt-0.5">Target: {d.expected}</p>
                        </div>
                      ))}
                    </div>

                    {/* Recommendation from planner */}
                    {r.recommendation && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
                        <p className="text-xs text-blue-600 font-medium mb-0.5">Recommendation</p>
                        <p className="text-sm text-blue-900">{r.recommendation}</p>
                      </div>
                    )}

                    {/* Reason */}
                    {r.reason && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                        <p className="text-xs text-amber-600 font-medium mb-0.5">Why this matters</p>
                        <p className="text-sm text-amber-900">{r.reason}</p>
                      </div>
                    )}

                    {/* Disease alerts */}
                    {r.disease && r.disease.length > 0 && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                        <p className="text-xs text-red-600 font-medium mb-1 flex items-center gap-1">
                          <Activity className="w-3 h-3" /> Disease Alerts
                        </p>
                        {r.disease.slice(0, 2).map((d: any, i: number) => (
                          <p key={i} className="text-xs text-red-800 mt-0.5">
                            • {d.title || d.risk || String(d)}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Market price */}
                    {r.market && r.market.length > 0 && (
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                        <p className="text-xs text-gray-500 font-medium mb-1">Market Price</p>
                        {r.market.slice(0, 2).map((m: any, i: number) => (
                          <p key={i} className="text-xs text-gray-700">
                            {m.market}: <span className="font-semibold">KES {m.price_per_kg}/kg</span>
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Stage guidance summary */}
                    {r.stageGuidance?.recommended_activities && (
                      <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                        <p className="text-xs text-green-600 font-medium mb-0.5">Stage Guidance</p>
                        <p className="text-xs text-green-900">{r.stageGuidance.recommended_activities}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Footer buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                >
                  New Check
                </button>
                <button
                  type="button"
                  onClick={() => { onClose(); resetForm(); }}
                  className="py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
