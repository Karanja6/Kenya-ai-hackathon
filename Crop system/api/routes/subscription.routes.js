const express = require("express");
const pool = require("../config/db");

const router = express.Router();

function getDueDate(billing) {
  const date = new Date();

  if (billing === "annual") {
    date.setDate(date.getDate() + 365);
  } else {
    date.setDate(date.getDate() + 31);
  }

  return date;
}

router.get("/current", async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    await pool.query(
      `
      UPDATE subscriptions
      SET status = 'expired'
      WHERE user_id = $1
        AND status = 'active'
        AND due_date < CURRENT_TIMESTAMP
      `,
      [userId]
    );

    const result = await pool.query(
      `
      SELECT *
      FROM subscriptions
      WHERE user_id = $1
        AND status = 'active'
        AND due_date >= CURRENT_TIMESTAMP
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [userId]
    );

    res.json({
      status: "success",
      subscription: result.rows[0] || null,
    });
  } catch (err) {
    console.error("GET SUBSCRIPTION ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to load subscription",
      details: err.message,
    });
  }
});

router.post("/activate", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userId = req.user.id;

    if (!userId) {
      await client.query("ROLLBACK");
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    const { plan, billing, amount, paymentMethod } = req.body;

    if (!["basic", "premium"].includes(plan)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "Invalid subscription plan",
      });
    }

    if (!["monthly", "annual"].includes(billing)) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "Invalid billing option",
      });
    }

    await client.query(
      `
      UPDATE subscriptions
      SET status = 'expired'
      WHERE user_id = $1
        AND status = 'active'
        AND due_date < CURRENT_TIMESTAMP
      `,
      [userId]
    );

    await client.query(
      `
      UPDATE subscriptions
      SET status = 'inactive'
      WHERE user_id = $1
        AND status = 'active'
      `,
      [userId]
    );

    const dueDate = getDueDate(billing);

    const result = await client.query(
      `
      INSERT INTO subscriptions (
        user_id,
        plan,
        billing,
        amount,
        payment_method,
        start_date,
        due_date,
        status
      )
      VALUES ($1,$2,$3,$4,$5,CURRENT_TIMESTAMP,$6,'active')
      RETURNING *
      `,
      [userId, plan, billing, Number(amount || 0), paymentMethod, dueDate]
    );

    await client.query("COMMIT");

    res.json({
      status: "success",
      message: "Subscription activated successfully",
      subscription: result.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("ACTIVATE SUBSCRIPTION ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to activate subscription",
      details: err.message,
    });
  } finally {
    client.release();
  }
});

module.exports = router;