const express = require("express");
const pool = require("../config/db");
const createCropActivities = require("../utils/createCropActivities");

const router = express.Router();

// ==============================
// CREATE CROP
// ==============================
router.post("/", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userId =
  req.user.id;

    if (!userId) {
      await client.query("ROLLBACK");
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    const {
      farmId,
      farm_id,
      name,
      crop_name,
      emoji,
      variety,
      plantedDate,
      plantedAt,
      planted_at,
      plantingDate,
      soilType,
      soil_type,
      status,
      health_status,
      stage,
      current_stage,
      hasSensors,
      has_sensors,
    } = req.body;

    const finalFarmId = farmId || farm_id;
    const finalName = name || crop_name;
    const finalSoilType = soilType || soil_type;
    const finalPlantedDate =
      plantedDate || plantedAt || planted_at || plantingDate || new Date();

    const finalStage = stage || current_stage || "planting";
    const finalStatus = status || health_status || "healthy";
    const finalHasSensors = hasSensors ?? has_sensors ?? false;

    if (!finalFarmId || !finalName) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "Farm and crop name are required",
      });
    }

    const farmCheck = await client.query(
      "SELECT * FROM farms WHERE id = $1 AND user_id = $2",
      [finalFarmId, userId]
    );

    if (farmCheck.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        status: "error",
        message: "Farm not found",
      });
    }

    const farm = farmCheck.rows[0];

    const result = await client.query(
      `
      INSERT INTO crops (
        farm_id,
        name,
        emoji,
        variety,
        soil_type,
        planted_at,
        current_stage,
        health_status,
        has_sensors
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *
      `,
      [
        finalFarmId,
        finalName,
        emoji || "🌱",
        variety || "standard",
        finalSoilType || farm.soil_type || "loamy",
        finalPlantedDate,
        finalStage,
        finalStatus,
        finalHasSensors,
      ]
    );

    const crop = result.rows[0];

    await client.query("COMMIT");

    let activitiesCreated = 0;
    let activitiesMessage = "";

    try {
      const activityResult = await createCropActivities(crop.id);
      activitiesCreated = activityResult.created || 0;
      activitiesMessage = activityResult.message || "";
    } catch (activityError) {
      console.error("ACTIVITY CREATE WARNING:", activityError.message);
      activitiesMessage = "Crop saved, but activities were not created";
    }

    res.json({
      status: "success",
      message: "Crop created successfully",
      crop,
      activitiesCreated,
      activitiesMessage,
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("CREATE CROP ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to create crop",
      details: err.message,
    });
  } finally {
    client.release();
  }
});

// ==============================
// GET CROPS BY FARM
// ==============================
router.get("/:farmId", async (req, res) => {
  try {
    const farmId = Number(req.params.farmId);

    const result = await pool.query(
      `
      SELECT *
      FROM crops
      WHERE farm_id = $1
      ORDER BY created_at DESC
      `,
      [farmId]
    );

    res.json({
      status: "success",
      crops: result.rows,
    });
  } catch (err) {
    console.error("FETCH CROPS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch crops",
    });
  }
});

// ==============================
// GET SINGLE CROP
// ==============================
router.get("/:id", async (req, res) => {
  try {
    const cropId = Number(req.params.id);

    const result = await pool.query(
      `
      SELECT
        c.*,
        f.name AS farm_name,
        f.location AS farm_location
      FROM crops c
      JOIN farms f ON c.farm_id = f.id
      WHERE c.id = $1
      `,
      [cropId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Crop not found",
      });
    }

    res.json({
      status: "success",
      crop: result.rows[0],
    });
  } catch (err) {
    console.error("FETCH CROP ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch crop",
    });
  }
});

// ==============================
// UPDATE CROP
// ==============================
router.put("/:id", async (req, res) => {
  try {
    const cropId = Number(req.params.id);

    const {
      name,
      crop_name,
      emoji,
      variety,
      plantedDate,
      plantedAt,
      planted_at,
      plantingDate,
      soilType,
      soil_type,
      status,
      health_status,
      stage,
      current_stage,
      hasSensors,
      has_sensors,
    } = req.body;

    const finalName = name || crop_name;
    const finalSoilType = soilType || soil_type;
    const finalPlantedDate =
      plantedDate || plantedAt || planted_at || plantingDate;

    const finalStage = stage || current_stage || "growing";
    const finalStatus = status || health_status || "healthy";
    const finalHasSensors = hasSensors ?? has_sensors ?? false;

    const result = await pool.query(
      `
      UPDATE crops
      SET
        name = COALESCE($1, name),
        emoji = COALESCE($2, emoji),
        variety = COALESCE($3, variety),
        soil_type = COALESCE($4, soil_type),
        planted_at = COALESCE($5, planted_at),
        current_stage = COALESCE($6, current_stage),
        health_status = COALESCE($7, health_status),
        has_sensors = COALESCE($8, has_sensors)
      WHERE id = $9
      RETURNING *
      `,
      [
        finalName || null,
        emoji || null,
        variety || null,
        finalSoilType || null,
        finalPlantedDate || null,
        finalStage || null,
        finalStatus || null,
        finalHasSensors,
        cropId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Crop not found",
      });
    }

    res.json({
      status: "success",
      message: "Crop updated successfully",
      crop: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE CROP ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to update crop",
      details: err.message,
    });
  }
});

// ==============================
// DELETE CROP
// ==============================
router.delete("/:id", async (req, res) => {
  try {
    const cropId = Number(req.params.id);

    const result = await pool.query(
      "DELETE FROM crops WHERE id = $1 RETURNING *",
      [cropId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Crop not found",
      });
    }

    res.json({
      status: "success",
      message: "Crop deleted successfully",
    });
  } catch (err) {
    console.error("DELETE CROP ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to delete crop",
      details: err.message,
    });
  }
});

module.exports = router;