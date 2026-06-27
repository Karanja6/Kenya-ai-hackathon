const express = require("express");
const pool = require("../config/db");

const router = express.Router();


// =======================================
// AI HISTORY
// GET /api/activities/:cropId/history
// =======================================
router.get("/:cropId/history", async (req, res) => {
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
        id,
        crop_id,
        name,
        scheduled,
        status,
        completed,
        notes
      FROM crop_activities
      WHERE crop_id = $1
      ORDER BY scheduled DESC
      `,
      [cropId]
    );

    res.json({
      status: "success",
      activities: result.rows,
    });
  } catch (err) {
    console.error("ACTIVITY HISTORY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch activity history",
      details: err.message,
    });
  }
});


// =======================================
// GET ALL ACTIVITIES FOR A CROP
// =======================================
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
      SELECT *
      FROM crop_activities
      WHERE crop_id = $1
      ORDER BY scheduled DESC
      `,
      [cropId]
    );

    res.json({
      status: "success",
      activities: result.rows,
    });
  } catch (err) {
    console.error("FETCH ACTIVITIES ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch activities",
      details: err.message,
    });
  }
});


// =======================================
// CREATE ACTIVITY
// =======================================
router.post("/", async (req, res) => {
  try {
    const {
      crop_id,
      crop_name,
      crop_emoji,
      farm_id,
      farm_name,
      farm_location,
      name,
      scheduled,
      status,
      notes,
    } = req.body;

    if (!crop_id || !crop_name || !name || !scheduled) {
      return res.status(400).json({
        status: "error",
        message:
          "Crop, crop name, activity name and scheduled date are required",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO crop_activities (
        crop_id,
        crop_name,
        crop_emoji,
        farm_id,
        farm_name,
        farm_location,
        name,
        scheduled,
        status,
        notes
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING *
      `,
      [
        crop_id,
        crop_name,
        crop_emoji || "🌱",
        farm_id || null,
        farm_name || "",
        farm_location || "",
        name,
        scheduled,
        status || "pending",
        notes || "",
      ]
    );

    res.status(201).json({
      status: "success",
      message: "Activity created successfully",
      activity: result.rows[0],
    });
  } catch (err) {
    console.error("CREATE ACTIVITY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to create activity",
      details: err.message,
    });
  }
});


// =======================================
// UPDATE ACTIVITY
// =======================================
router.put("/:id", async (req, res) => {
  try {
    const activityId = Number(req.params.id);

    if (!activityId) {
      return res.status(400).json({
        status: "error",
        message: "Invalid activity ID",
      });
    }

    const {
      name,
      scheduled,
      status,
      notes,
    } = req.body;

    const result = await pool.query(
      `
      UPDATE crop_activities
      SET
        name = COALESCE($1,name),
        scheduled = COALESCE($2,scheduled),
        status = COALESCE($3,status),
        notes = COALESCE($4,notes),
        completed = CASE
            WHEN COALESCE($3,status)='completed'
            THEN COALESCE(completed,CURRENT_DATE)
            ELSE completed
        END
      WHERE id=$5
      RETURNING *
      `,
      [
        name || null,
        scheduled || null,
        status || null,
        notes || null,
        activityId,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        status: "error",
        message: "Activity not found",
      });
    }

    res.json({
      status: "success",
      message: "Activity updated successfully",
      activity: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE ACTIVITY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to update activity",
      details: err.message,
    });
  }
});


// =======================================
// COMPLETE ACTIVITY
// =======================================
router.patch("/:id/complete", async (req, res) => {
  try {
    const activityId = Number(req.params.id);

    const result = await pool.query(
      `
      UPDATE crop_activities
      SET
        status='completed',
        completed=CURRENT_DATE
      WHERE id=$1
      RETURNING *
      `,
      [activityId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        status: "error",
        message: "Activity not found",
      });
    }

    res.json({
      status: "success",
      message: "Activity completed successfully",
      activity: result.rows[0],
    });
  } catch (err) {
    console.error("COMPLETE ACTIVITY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to complete activity",
      details: err.message,
    });
  }
});


// =======================================
// DELETE ACTIVITY
// =======================================
router.delete("/:id", async (req, res) => {
  try {
    const activityId = Number(req.params.id);

    const result = await pool.query(
      `
      DELETE FROM crop_activities
      WHERE id=$1
      RETURNING *
      `,
      [activityId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        status: "error",
        message: "Activity not found",
      });
    }

    res.json({
      status: "success",
      message: "Activity deleted successfully",
      activity: result.rows[0],
    });
  } catch (err) {
    console.error("DELETE ACTIVITY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to delete activity",
      details: err.message,
    });
  }
});

module.exports = router;