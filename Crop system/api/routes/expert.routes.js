const express = require("express");
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");
const router = express.Router();
router.get("/experts", async (req, res) => {
  try {
    const { location, specialty } = req.query;

    const values = [];
    const conditions = ["role = 'expert'"];

    if (location && location !== "all") {
      values.push(location);
      conditions.push(`expert_location = $${values.length}`);
    }

    if (specialty && specialty !== "all") {
      values.push(specialty);
      conditions.push(`specialty = $${values.length}`);
    }

    const result = await pool.query(
      `
      SELECT
        id,
        full_name,
        farmer_id,
        contact,
        specialty,
        expert_location,
        consultation_fee,
        expert_bio,
        expert_available,
        expert_image,
        COALESCE(rating, 5.0) AS rating,
        COALESCE(reviews_count, 0) AS reviews_count
      FROM users
      WHERE ${conditions.join(" AND ")}
      ORDER BY full_name ASC
      `,
      values
    );

    res.json({
      status: "success",
      experts: result.rows,
    });
  } catch (err) {
    console.error("GET EXPERTS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to load experts",
      details: err.message,
    });
  }
});

router.post("/experts/:id/chat", authMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userId = req.user.id;
    
    const expertId = Number(req.params.id);

    if (!expertId) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "Invalid expert ID",
      });
    }

    if (userId === expertId) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "You cannot chat with yourself",
      });
    }

    const expertResult = await client.query(
      `
      SELECT id, full_name
      FROM users
      WHERE id = $1
        AND role = 'expert'
      `,
      [expertId]
    );

    if (expertResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        status: "error",
        message: "Expert not found",
      });
    }

    let threadResult = await client.query(
      `
      SELECT id
      FROM chat_threads
      WHERE buyer_id = $1
        AND expert_id = $2
        AND chat_type = 'expert'
      LIMIT 1
      `,
      [userId, expertId]
    );

    if (threadResult.rows.length === 0) {
      threadResult = await client.query(
        `
        INSERT INTO chat_threads (
          buyer_id,
          expert_id,
          chat_type,
          created_at,
          updated_at,
          buyer_deleted,
          expert_deleted
        )
        VALUES ($1,$2,'expert',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,false,false)
        RETURNING id
        `,
        [userId, expertId]
      );
    } else {
      await client.query(
        `
        UPDATE chat_threads
        SET
          buyer_deleted = false,
          expert_deleted = false,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        `,
        [threadResult.rows[0].id]
      );
    }

    await client.query("COMMIT");

    res.json({
      status: "success",
      threadId: threadResult.rows[0].id,
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("START EXPERT CHAT ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to start expert chat",
      details: err.message,
    });
  } finally {
    client.release();
  }
});

module.exports = router;