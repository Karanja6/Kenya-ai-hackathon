const express = require("express");
const multer = require("multer");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter(req, file, cb) {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    cb(
      null,
      allowed.includes(file.mimetype)
    );
  }
});

router.post("/diagnosis/analyze", upload.single("image"), async (req, res) => {
  try {
    const description = String(req.body.description || "").toLowerCase();

    let diagnosis = {
      name: "General Crop Stress",
      category: "Unknown",
      severity: "moderate",
      confidence: 65,
      description:
        "The crop may be stressed. Check water, soil nutrients, and pests.",
      treatment: [
        "Inspect affected leaves closely",
        "Check soil moisture",
        "Remove badly affected leaves",
        "Contact an expert if symptoms spread",
      ],
      prevention: [
        "Monitor crops regularly",
        "Avoid overwatering",
        "Maintain proper spacing",
        "Use clean tools when pruning",
      ],
    };

    if (description.includes("holes") || description.includes("eaten")) {
      diagnosis = {
        name: "Possible Pest Attack",
        category: "Pest",
        severity: "high",
        confidence: 80,
        description:
          "Holes or eaten leaves may indicate pest damage such as caterpillars or armyworms.",
        treatment: [
          "Scout the crop for visible pests",
          "Remove heavily affected leaves",
          "Use recommended pesticide or biological control",
          "Repeat monitoring after treatment",
        ],
        prevention: [
          "Use crop rotation",
          "Keep the field clean",
          "Check crops early in the morning",
          "Use traps where possible",
        ],
      };
    }

    if (description.includes("yellow") || description.includes("chlorosis")) {
      diagnosis = {
        name: "Possible Nutrient Deficiency",
        category: "Nutrient",
        severity: "moderate",
        confidence: 75,
        description:
          "Yellowing leaves may indicate nutrient deficiency, water stress, or disease.",
        treatment: [
          "Check soil moisture first",
          "Apply balanced fertilizer if needed",
          "Inspect roots and stems for disease signs",
          "Avoid applying fertilizer on dry soil",
        ],
        prevention: [
          "Test soil regularly",
          "Apply manure or compost",
          "Use proper fertilizer timing",
          "Avoid waterlogging",
        ],
      };
    }

    if (description.includes("wilting") || description.includes("wilt")) {
      diagnosis = {
        name: "Possible Wilt or Water Stress",
        category: "Disease/Water Stress",
        severity: "high",
        confidence: 78,
        description:
          "Wilting may be caused by lack of water, root damage, or wilt disease.",
        treatment: [
          "Check soil moisture",
          "Inspect roots for rot",
          "Improve drainage if soil is too wet",
          "Remove severely infected plants",
        ],
        prevention: [
          "Avoid overwatering",
          "Use disease-free seedlings",
          "Improve soil drainage",
          "Rotate crops",
        ],
      };
    }

    res.json({
      status: "success",
      diagnosis,
      hasImage: Boolean(req.file),
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to analyze diagnosis",
      details: err.message,
    });
  }
});

module.exports = router;