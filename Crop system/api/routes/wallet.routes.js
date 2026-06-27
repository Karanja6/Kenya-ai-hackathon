const express = require("express");
const pool = require("../config/db");
const router = express.Router();
const authMiddleware = require("../middleware/auth");

// =========================
// GET WALLET
// =========================
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    let walletResult = await pool.query(
      `
      SELECT * FROM wallets
      WHERE user_id = $1
      `,
      [userId]
    );

    // create wallet if not exists
    if (walletResult.rows.length === 0) {
      walletResult = await pool.query(
        `
        INSERT INTO wallets (user_id, balance)
        VALUES ($1, 0)
        RETURNING *
        `,
        [userId]
      );
    }

    res.json({
      status: "success",
      wallet: walletResult.rows[0],
    });
  } catch (err) {
    console.error("GET WALLET ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch wallet",
      details: err.message,
    });
  }
});

// =========================
// TOP UP WALLET
// =========================
router.post("/topup", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const amount = Number(req.body.amount);

    if (!amount || amount <= 0) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid amount",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO wallets (user_id, balance)
      VALUES ($1, $2)
      ON CONFLICT (user_id)
      DO UPDATE SET balance = wallets.balance + EXCLUDED.balance
      RETURNING *
      `,
      [userId, amount]
    );

    res.json({
      status: "success",
      message: "Wallet topped up successfully",
      wallet: result.rows[0],
    });
  } catch (err) {
    console.error("TOPUP WALLET ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to top up wallet",
      details: err.message,
    });
  }
});

// =========================
// WITHDRAW
// =========================
router.post("/withdraw", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const amount = Number(req.body.amount);

    if (!amount || amount <= 0) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid amount",
      });
    }

    const walletResult = await pool.query(
      `SELECT * FROM wallets WHERE user_id = $1`,
      [userId]
    );

    const wallet = walletResult.rows[0];

    if (!wallet || Number(wallet.balance) < amount) {
      return res.status(400).json({
        status: "error",
        message: "Insufficient wallet balance",
      });
    }

    const result = await pool.query(
      `
      UPDATE wallets
      SET balance = balance - $1
      WHERE user_id = $2
      RETURNING *
      `,
      [amount, userId]
    );

    res.json({
      status: "success",
      message: "Withdrawal successful",
      wallet: result.rows[0],
    });
  } catch (err) {
    console.error("WITHDRAW WALLET ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to withdraw from wallet",
      details: err.message,
    });
  }
});

// =========================
// PAY
// =========================
router.post("/pay", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const amount = Number(req.body.amount);

    if (!amount || amount <= 0) {
      return res.status(400).json({
        status: "error",
        message: "Enter a valid amount",
      });
    }

    const walletResult = await pool.query(
      `SELECT * FROM wallets WHERE user_id = $1`,
      [userId]
    );

    const wallet = walletResult.rows[0];

    if (!wallet || Number(wallet.balance) < amount) {
      return res.status(400).json({
        status: "error",
        message: "Insufficient wallet balance",
      });
    }

    const result = await pool.query(
      `
      UPDATE wallets
      SET balance = balance - $1
      WHERE user_id = $2
      RETURNING *
      `,
      [amount, userId]
    );

    res.json({
      status: "success",
      message: "Payment successful",
      wallet: result.rows[0],
    });
  } catch (err) {
    console.error("PAY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Payment failed",
      details: err.message,
    });
  }
});
// =====================
// DRIVER PAYOUT
// =====================
router.post("/driver-payout", authMiddleware, async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userId = req.user.id;

    const earningsResult = await client.query(
      `
      SELECT COALESCE(SUM(delivery_fee), 0) AS total_earnings
      FROM orders
      WHERE delivery_person_id = $1
        AND status = 'completed'
        AND driver_paid = false
      `,
      [userId]
    );

    const totalEarnings = Number(
      earningsResult.rows[0]?.total_earnings || 0
    );

    if (totalEarnings <= 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "No unpaid completed delivery earnings",
      });
    }

    const walletResult = await client.query(
      `
      INSERT INTO wallets (user_id, balance)
      VALUES ($1, $2)
      ON CONFLICT (user_id)
      DO UPDATE SET balance = wallets.balance + EXCLUDED.balance
      RETURNING *
      `,
      [userId, totalEarnings]
    );

    await client.query(
      `
      UPDATE orders
      SET driver_paid = true
      WHERE delivery_person_id = $1
        AND status = 'completed'
        AND driver_paid = false
      `,
      [userId]
    );

    await client.query("COMMIT");

    res.json({
      status: "success",
      message: "Driver earnings added to wallet",
      amount: totalEarnings,
      wallet: walletResult.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");

    res.status(500).json({
      status: "error",
      message: "Failed to pay driver earnings",
      details: err.message,
    });
  } finally {
    client.release();
  }
});

module.exports = router;