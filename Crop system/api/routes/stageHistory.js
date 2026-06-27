const express = require("express");
const pool = require("../config/db");

const router = express.Router();


// ==============================
// GET STAGE HISTORY BY CROP
// ==============================
router.get("/:cropId", async (req, res) => {
  try {
    const cropId = Number(req.params.cropId);

    if (!cropId) {
      return res.status(400).json({
        status: "error",
        message: "Invalid crop ID",
      });
    }

    const result = await pool.query(
      `
      SELECT
        stage,
        started_on,
        ended_on,
        days_in_stage
      FROM crop_stage_history
      WHERE crop_id = $1
      ORDER BY started_on DESC
      `,
      [cropId]
    );

    res.json({
      status: "success",
      history: result.rows,
    });

  } catch (err) {
    console.error("STAGE HISTORY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch stage history",
      details: err.message,
    });
  }
});

module.exports = router;