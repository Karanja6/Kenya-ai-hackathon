const express = require("express");
const axios = require("axios");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// ======================================================
// SERVICES
// ======================================================

const ML_SERVICE =
  process.env.ML_SERVICE_URL ||
  "http://127.0.0.1:5000";

const ASSISTANT_SERVICE =
  process.env.ASSISTANT_SERVICE_URL ||
  "http://127.0.0.1:8000";

// ======================================================
// ASSISTANT CHAT
// ======================================================

router.post(
  "/assistant/chat",
  authMiddleware,
  async (req, res) => {
    try {
      const farmerId = req.user.id;

      const message = String(
        req.body.message || ""
      ).trim();

      if (!message) {
        return res.status(400).json({
          status: "error",
          message: "Message is required.",
        });
      }

      console.log("================================================");
      console.log("Forwarding Assistant Request");
      console.log("Farmer:", farmerId);
      console.log("Message:", message);
      console.log("================================================");

      const response = await axios.post(
        `${ASSISTANT_SERVICE}/assistant`,
        {
          farmer_id: farmerId,
          message,
        },
        {
          timeout: 60000,
        }
      );

      return res.status(200).json(response.data);

    } catch (err) {

      console.error("================================================");
      console.error("Assistant Proxy Error");

      if (err.response) {
        console.error("Status:", err.response.status);
        console.error("Data:", err.response.data);
      } else {
        console.error(err.message);
      }

      console.error("================================================");

      return res.status(500).json({
        status: "error",
        message:
          err.response?.data?.detail ||
          "Assistant service unavailable.",
      });
    }
  }
);

// ======================================================
// ASSISTANT HEALTH
// ======================================================

router.get(
  "/assistant/health",
  authMiddleware,
  async (req, res) => {
    try {

      const response = await axios.get(
        `${ASSISTANT_SERVICE}/assistant/health`,
        {
          timeout: 10000,
        }
      );

      return res.json(response.data);

    } catch (err) {

      console.error(
        "Assistant Health Error:",
        err.response?.data || err.message
      );

      return res.status(500).json({
        status: "error",
        service: "assistant",
        message: "Assistant Service offline",
      });
    }
  }
);

module.exports = router;