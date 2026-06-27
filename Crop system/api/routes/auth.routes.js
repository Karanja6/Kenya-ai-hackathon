const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const router = express.Router();
const authMiddleware = require("../middleware/auth");

const {
  generateAccessToken,
  generateRefreshToken,
} = require("../middleware/jwt");

const ALLOWED_ROLES = ["farmer", "driver", "expert"];
// =======================
// CLEAN ROLE (TRUST NO ONE)
// =======================
function cleanRole(role) {
  const value = String(role || "farmer").trim().toLowerCase();
  return ALLOWED_ROLES.includes(value) ? value : "farmer";
}
function cleanRole(role) {
  const value = String(role || "farmer").trim().toLowerCase();
  return ALLOWED_ROLES.includes(value) ? value : "farmer";
}
// =======================
// BUILD SAFE SESSION USER
// =======================
function buildSessionUser(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    farmerId: user.farmer_id,
    contact: user.contact,
    role: user.role || "farmer",
    vehicleType: user.vehicle_type,
    vehicleRegistration: user.vehicle_registration,
    driverRating: user.driver_rating,
    mpesaNumber: user.mpesa_number,
  };
}
const accessCookieOptions = {
  httpOnly: true,
  sameSite: "lax", // safer default for dev + production consistency
  secure: process.env.NODE_ENV === "production",
  maxAge: 15 * 60 * 1000,
};
const refreshCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};
// =======================
// REGISTER
// =======================
router.post("/register", async (req, res) => {
  try {
    const { fullName, farmerId, contact, password, role } = req.body;

    if (!fullName || !farmerId || !contact || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!farmerId.includes("@")) {
      return res.status(400).json({ message: "Invalid email" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password too short" });
    }

    const safeRole = cleanRole(role);
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (full_name, farmer_id, contact, password, role)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id, full_name, farmer_id, contact, role`,
      [fullName, farmerId.toLowerCase(), contact, hashedPassword, safeRole]
    );

    const user = result.rows[0];

    const sessionUser = {
      id: user.id,
      farmerId: user.farmer_id,
      role: user.role,
    };

    const accessToken = generateAccessToken(sessionUser);
    const refreshToken = generateRefreshToken(sessionUser);

    await pool.query(
      "INSERT INTO refresh_tokens (user_id, token) VALUES ($1,$2)",
      [user.id, refreshToken]
    );

    res.cookie("accessToken", accessToken, accessCookieOptions);
    res.cookie("refreshToken", refreshToken, refreshCookieOptions);

    res.json({
      status: "success",
      user: sessionUser,
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// =======================
// LOGIN
// =======================
router.post("/login", async (req, res) => {
  const { farmerId, password, role } = req.body;

  if (!farmerId || !password) {
    return res.status(400).json({ message: "Missing credentials" });
  }

  const result = await pool.query(
    "SELECT * FROM public.users WHERE farmer_id = $1",
    [farmerId.toLowerCase()]
  );

  if (!result.rows.length) {
    return res.status(400).json({ message: "User not found" });
  }

  const user = result.rows[0];

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const safeRole = cleanRole(role || user.role);

  if (role && safeRole !== user.role) {
    return res.status(403).json({ message: "Wrong portal selected" });
  }

  const sessionUser = {
    id: user.id,
    farmerId: user.farmer_id,
    role: user.role,
  };

  const accessToken = generateAccessToken(sessionUser);
  const refreshToken = generateRefreshToken(sessionUser);

  await pool.query(
    "INSERT INTO refresh_tokens (user_id, token) VALUES ($1,$2)",
    [user.id, refreshToken]
  );

  res.cookie("accessToken", accessToken, accessCookieOptions);
  res.cookie("refreshToken", refreshToken, refreshCookieOptions);

  console.log("Setting access token cookie");
  console.log("User:", sessionUser);

  res.json({
    status: "success",
    user: sessionUser,
  });
});

// =======================
// CURRENT USER
// =======================
router.get("/me", authMiddleware, async (req, res) => {
  const result = await pool.query(
    "SELECT id, full_name, farmer_id, contact, role FROM users WHERE id = $1",
    [req.user.id]
  );

  res.json({
    status: "success",
    user: buildSessionUser(result.rows[0]),
  });
});

// GET REGISTERED DRIVERS
router.get("/drivers", async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        id,
        full_name,
        farmer_id,
        contact,
        vehicle_type,
        vehicle_registration,
        driver_rating,
        mpesa_number
      FROM users
      WHERE role = 'driver'
      ORDER BY full_name ASC
      `
    );

    res.json({
      status: "success",
      drivers: result.rows,
    });
  } catch (err) {
    console.error("GET DRIVERS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch drivers",
      details: err.message,
    });
  }
});

// GET USER SHIPPING ADDRESSES
router.get("/me/delivery-options", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not authenticated",
      });
    }

    const result = await pool.query(
      `
      SELECT
        id,
        full_name,
        phone_number,
        label,
        address_line,
        apartment,
        town,
        county,
        postal_code,
        delivery_location,
        is_default
      FROM user_addresses
      WHERE user_id = $1
      ORDER BY is_default DESC, created_at DESC
      `,
      [userId]
    );

    res.json({
      status: "success",
      addresses: result.rows,
    });
  } catch (err) {
    console.error("GET DELIVERY OPTIONS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to load delivery addresses",
      details: err.message,
    });
  }
});

// CREATE SHIPPING ADDRESS
router.post("/me/addresses", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not authenticated",
      });
    }

    const {
      full_name,
      phone_number,
      label,
      address_line,
      apartment,
      town,
      county,
      postal_code,
      delivery_location,
      is_default,
    } = req.body;

    if (!full_name || !phone_number || !address_line || !town || !county) {
      return res.status(400).json({
        status: "error",
        message: "Name, phone, address, town, and county are required",
      });
    }

    if (is_default) {
      await pool.query(
        "UPDATE user_addresses SET is_default = false WHERE user_id = $1",
        [userId]
      );

      await pool.query("UPDATE users SET contact = $1 WHERE id = $2", [
        phone_number,
        userId,
      ]);
    }

    const result = await pool.query(
      `
      INSERT INTO user_addresses (
        user_id,
        full_name,
        phone_number,
        label,
        address_line,
        apartment,
        town,
        county,
        postal_code,
        delivery_location,
        is_default
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *
      `,
      [
        userId,
        full_name,
        phone_number,
        label || "Home",
        address_line,
        apartment || "",
        town,
        county,
        postal_code || "",
        delivery_location ||
          [address_line, apartment, town, county, "Kenya", postal_code]
            .filter(Boolean)
            .join(", "),
        Boolean(is_default),
      ]
    );

    res.json({
      status: "success",
      message: "Shipping address saved",
      address: result.rows[0],
    });
  } catch (err) {
    console.error("CREATE ADDRESS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to save address",
      details: err.message,
    });
  }
});

// UPDATE SHIPPING ADDRESS
router.patch("/me/addresses/:id",authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const addressId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not authenticated",
      });
    }

    const {
      full_name,
      phone_number,
      label,
      address_line,
      apartment,
      town,
      county,
      postal_code,
      delivery_location,
      is_default,
    } = req.body;

    if (!full_name || !phone_number || !address_line || !town || !county) {
      return res.status(400).json({
        status: "error",
        message: "Name, phone, address, town, and county are required",
      });
    }

    if (is_default) {
      await pool.query(
        "UPDATE user_addresses SET is_default = false WHERE user_id = $1",
        [userId]
      );

      await pool.query("UPDATE users SET contact = $1 WHERE id = $2", [
        phone_number,
        userId,
      ]);
    }

    const finalDeliveryLocation =
      delivery_location ||
      [address_line, apartment, town, county, "Kenya", postal_code]
        .filter(Boolean)
        .join(", ");

    const result = await pool.query(
      `
      UPDATE user_addresses
      SET
        full_name = $1,
        phone_number = $2,
        label = $3,
        address_line = $4,
        apartment = $5,
        town = $6,
        county = $7,
        postal_code = $8,
        delivery_location = $9,
        is_default = $10
      WHERE id = $11 AND user_id = $12
      RETURNING *
      `,
      [
        full_name,
        phone_number,
        label || "Home",
        address_line,
        apartment || "",
        town,
        county,
        postal_code || "",
        finalDeliveryLocation,
        Boolean(is_default),
        addressId,
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Address not found",
      });
    }

    res.json({
      status: "success",
      message: "Shipping address updated",
      address: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE ADDRESS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to update address",
      details: err.message,
    });
  }
});

// SET DEFAULT SHIPPING ADDRESS
router.patch("/me/addresses/:id/default",authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const addressId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not authenticated",
      });
    }

    await pool.query(
      "UPDATE user_addresses SET is_default = false WHERE user_id = $1",
      [userId]
    );

    const result = await pool.query(
      `
      UPDATE user_addresses
      SET is_default = true
      WHERE id = $1 AND user_id = $2
      RETURNING *
      `,
      [addressId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Address not found",
      });
    }

    await pool.query("UPDATE users SET contact = $1 WHERE id = $2", [
      result.rows[0].phone_number,
      userId,
    ]);

    res.json({
      status: "success",
      message: "Default shipping address updated",
      address: result.rows[0],
    });
  } catch (err) {
    console.error("SET DEFAULT ADDRESS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to set default address",
      details: err.message,
    });
  }
});

// =======================
// REFRESH TOKEN (FIXED)
// =======================
router.post("/refresh", async (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) {
    return res.status(401).json({ message: "No refresh token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);

    const result = await pool.query(
      "SELECT id, farmer_id, role FROM users WHERE id = $1",
      [decoded.id]
    );

    if (!result.rows.length) {
      return res.status(401).json({ message: "User not found" });
    }

    const user = result.rows[0];

    const stored = await pool.query(
      "SELECT 1 FROM refresh_tokens WHERE user_id = $1 AND token = $2",
      [user.id, token]
    );

    if (!stored.rows.length) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    await pool.query("DELETE FROM refresh_tokens WHERE token = $1", [token]);

    const sessionUser = {
      id: user.id,
      role: user.role,
      farmerId: user.farmer_id,
    };

    const newAccessToken = generateAccessToken(sessionUser);
    const newRefreshToken = generateRefreshToken(sessionUser);

    await pool.query(
      "INSERT INTO refresh_tokens (user_id, token) VALUES ($1,$2)",
      [user.id, newRefreshToken]
    );

    // ✅ FIXED BUG HERE (was accessToken undefined)
    res.cookie("accessToken", newAccessToken, accessCookieOptions);
    res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);

    res.json({ status: "success" });
  } catch (err) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
});

// =======================
// LOGOUT
// =======================
router.post("/logout", async (req, res) => {
  const token = req.cookies.refreshToken;

  if (token) {
    await pool.query("DELETE FROM refresh_tokens WHERE token = $1", [token]);
  }

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");

  res.json({ status: "success" });
});

module.exports = router;



