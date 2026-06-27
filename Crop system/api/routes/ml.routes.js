const express = require("express");
const axios = require("axios");

const router = express.Router();

const ML_API_URL = process.env.ML_SERVICE_URL;

// ==============================
// HEALTH CHECK
// ==============================
router.get("/ml-health", async (req, res) => {
  try {
    const response = await axios.get(`${ML_API_URL}/`);

    res.json({
      status: "success",
      ml: response.data,
    });
  } catch (err) {
    console.error("ML HEALTH ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "ML service unavailable",
    });
  }
});

// ==============================
// AUTO FILL WEATHER + ALTITUDE
// ==============================
router.post("/auto-fill", async (req, res) => {
  try {
    const { location } = req.body;

    if (!location) {
      return res.status(400).json({
        status: "error",
        message: "Location is required",
      });
    }

    const response = await axios.post(`${ML_API_URL}/auto-fill`, {
      location,
    });

    res.json(response.data);
  } catch (err) {
    console.error("AUTO FILL ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to auto fill conditions",
    });
  }
});

// ==============================
// CROP RECOMMENDATION
// ==============================
router.post("/recommend", async (req, res) => {
  try {
    const {
      location,
      soil_type,
      soil_ph,
      temperature,
      rainfall,
      humidity,
      altitude,
    } = req.body;

    if (
      !soil_type ||
      soil_ph === undefined ||
      temperature === undefined ||
      rainfall === undefined ||
      humidity === undefined ||
      altitude === undefined
    ) {
      return res.status(400).json({
        status: "error",
        message:
          "soil_type, soil_ph, temperature, rainfall, humidity, and altitude are required",
      });
    }

    const payload = {
      location: location || "",
      soil_type: String(soil_type).toLowerCase(),
      soil_ph: Number(soil_ph),
      temperature: Number(temperature),
      rainfall: Number(rainfall),
      humidity: Number(humidity),
      altitude: Number(altitude),
    };

    const response = await axios.post(`${ML_API_URL}/predict`, payload);

    res.json(response.data);
  } catch (err) {
    console.error("RECOMMEND ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to generate recommendations",
    });
  }
});

// ==============================
// OPTIMAL CONDITIONS
// ==============================
router.post("/conditions", async (req, res) => {
  try {
    const {
      crop_name,
      variety = "standard",
      soil_type = "loamy",
      days_after_planting,
    } = req.body;

    if (!crop_name || days_after_planting === undefined) {
      return res.status(400).json({
        status: "error",
        message: "crop_name and days_after_planting are required",
      });
    }

    const response = await axios.post(`${ML_API_URL}/conditions`, {
      crop_name,
      variety,
      soil_type,
      days_after_planting: Number(days_after_planting),
    });

    res.json(response.data);
  } catch (err) {
    console.error("CONDITIONS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch optimal conditions",
    });
  }
});

// ==============================
// CROP STATUS CHECK
// Same as conditions, kept for frontend compatibility
// ==============================
router.post("/crop-status/check", async (req, res) => {
  try {
    const {
      crop_name,
      variety = "standard",
      soil_type = "loamy",
      days_after_planting,
    } = req.body;

    if (!crop_name || days_after_planting === undefined) {
      return res.status(400).json({
        status: "error",
        message: "crop_name and days_after_planting are required",
      });
    }

    const response = await axios.post(`${ML_API_URL}/conditions`, {
      crop_name,
      variety,
      soil_type,
      days_after_planting: Number(days_after_planting),
    });

    res.json(response.data);
  } catch (err) {
    console.error("CROP STATUS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to check crop status",
    });
  }
});

// ==============================
// WEATHER LOOKUP
// ==============================
router.get("/weather", async (req, res) => {
  try {
    const location = req.query.location;

    if (!location) {
      return res.status(400).json({
        status: "error",
        message: "Location is required",
      });
    }

    const response = await axios.post(`${ML_API_URL}/auto-fill`, {
      location,
    });

    res.json(response.data);
  } catch (err) {
    console.error("WEATHER ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch weather",
    });
  }
});

module.exports = router;