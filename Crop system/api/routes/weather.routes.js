const express = require("express");
const axios = require("axios");

const router = express.Router();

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
    const response = await axios.post(
      `${ML_API_URL}/auto-fill`,
      req.body
    );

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
    const response = await axios.post(
      `${ML_API_URL}/predict`,
      req.body
    );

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
    const response = await axios.post(
      `${ML_API_URL}/conditions`,
      req.body
    );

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
// ==============================
router.post("/crop-status/check", async (req, res) => {
  try {
    const response = await axios.post(
      `${CROP_STATUS_URL}/crop-status`,
      req.body
    );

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

    const response = await axios.post(
      `${ML_API_URL}/auto-fill`,
      { location }
    );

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