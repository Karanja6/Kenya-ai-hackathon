const express = require("express");
const pool = require("../config/db");

const router = express.Router();

// ==============================
// CREATE FARM
// ==============================
router.post("/", async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      name,
      location,
      size,
      soilType,
      soilPh,
      hasSensors,
      humidity,
      altitude,
      rainfall,
      temperature,
    } = req.body;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    if (!name || !location) {
      return res.status(400).json({
        status: "error",
        message: "Farm name and location are required",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO farms
      (
        user_id,
        name,
        location,
        size,
        soil_type,
        soil_ph,
        has_sensors,
        humidity,
        altitude,
        rainfall,
        temperature
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *
      `,
      [
        userId,
        name,
        location,
        size || null,
        soilType || null,
        soilPh || null,
        hasSensors || false,
        humidity || null,
        altitude || null,
        rainfall || null,
        temperature || null,
      ]
    );

    res.json({
      status: "success",
      farm: result.rows[0],
    });
  } catch (err) {
    console.error("CREATE FARM ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to create farm",
      details: err.message,
    });
  }
});

// ==============================
// GET FARMS FOR LOGGED-IN USER
// ==============================
router.get("/", async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    const farmsRes = await pool.query(
      "SELECT * FROM farms WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );

    const farms = farmsRes.rows;
    const farmIds = farms.map((farm) => farm.id);

    let crops = [];

    if (farmIds.length > 0) {
      const cropsRes = await pool.query(
        "SELECT * FROM crops WHERE farm_id = ANY($1::int[])",
        [farmIds]
      );

      crops = cropsRes.rows;
    }

    const farmsWithCrops = farms.map((farm) => ({
      ...farm,
      crops: crops.filter((crop) => crop.farm_id === farm.id),
    }));

    res.json({
      status: "success",
      farms: farmsWithCrops,
    });
  } catch (err) {
    console.error("FETCH FARMS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch farms",
      details: err.message,
    });
  }
});

// ==============================
// GET SINGLE FARM
// ==============================
router.get("/:id", async (req, res) => {
  try {
    const farmId = Number(req.params.id);

    if (!farmId) {
      return res.status(400).json({
        status: "error",
        message: "Invalid farm ID",
      });
    }

    const result = await pool.query(
      "SELECT * FROM farms WHERE id = $1",
      [farmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Farm not found",
      });
    }

    res.json({
      status: "success",
      farm: result.rows[0],
    });
  } catch (err) {
    console.error("FETCH FARM ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch farm",
    });
  }
});

// ==============================
// UPDATE FARM
// ==============================
router.put("/:id", async (req, res) => {
  try {
    const userId = req.user.id;
    const farmId = Number(req.params.id);

    const {
      name,
      location,
      size,
      soilType,
      soilPh,
      hasSensors,
      humidity,
      altitude,
      rainfall,
      temperature,
    } = req.body;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    if (!farmId) {
      return res.status(400).json({
        status: "error",
        message: "Invalid farm ID",
      });
    }

    const result = await pool.query(
      `
      UPDATE farms
      SET
        name = $1,
        location = $2,
        size = $3,
        soil_type = $4,
        soil_ph = $5,
        has_sensors = $6,
        humidity = $7,
        altitude = $8,
        rainfall = $9,
        temperature = $10
      WHERE id = $11
      AND user_id = $12
      RETURNING *
      `,
      [
        name,
        location,
        size || null,
        soilType || null,
        soilPh || null,
        hasSensors || false,
        humidity || null,
        altitude || null,
        rainfall || null,
        temperature || null,
        farmId,
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Farm not found",
      });
    }

    res.json({
      status: "success",
      message: "Farm updated successfully",
      farm: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE FARM ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to update farm",
      details: err.message,
    });
  }
});

// ==============================
// DELETE FARM
// ==============================
router.delete("/:id", async (req, res) => {
  try {
    const userId = req.user.id;
    const farmId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    if (!farmId) {
      return res.status(400).json({
        status: "error",
        message: "Invalid farm ID",
      });
    }

    const result = await pool.query(
      "DELETE FROM farms WHERE id = $1 AND user_id = $2 RETURNING *",
      [farmId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Farm not found",
      });
    }

    res.json({
      status: "success",
      message: "Farm deleted successfully",
      farm: result.rows[0],
    });
  } catch (err) {
    console.error("DELETE FARM ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to delete farm",
    });
  }
});

module.exports = router;