const express = require("express");
const pool = require("../config/db");

const router = express.Router();

// ==============================
// GET ALL MARKET PRODUCTS
// ==============================
router.get("/products", async (req, res) => {
  try {
    const { category, productType, search } = req.query;

    const values = [];
    const conditions = [];

    if (category && category !== "all") {
      values.push(category);
      conditions.push(`category = $${values.length}`);
    }

    if (productType && productType !== "all") {
      values.push(productType);
      conditions.push(`product_type = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(`LOWER(name) LIKE LOWER($${values.length})`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const result = await pool.query(
  `
  SELECT
    id,
    user_id,
    name,
    category,
    product_type,
    price,
    price_value,
    quantity_value,
    quantity_unit,
    location,
    image,
    seller,
    rating,
    rating_total,
    rating_count,
    feedback,
    quantity_sold,
    wallet_amount,
    description,
    created_at
  FROM market_products
  ${whereClause}
  ORDER BY created_at DESC
  `,
  values
);

    res.json({
      status: "success",
      products: result.rows,
    });
  } catch (err) {
    console.error("FETCH MARKET PRODUCTS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch market products",
      details: err.message,
    });
  }
});

// ==============================
// CREATE MARKET PRODUCT
// ==============================
router.post("/products", async (req, res) => {
  try {
    const userId =
  req.user.id;

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    const {
      name,
      category,
      productType,
      product_type,
      price,
      priceValue,
      price_value,
      quantity,
      unit,
      location,
      image,
      seller,
      description,
    } = req.body;

    const finalProductType = productType || product_type;
    const finalPriceValue = Number(priceValue || price_value || 0);

    if (
      !name ||
      !category ||
      !finalProductType ||
      !price ||
      !finalPriceValue ||
      !quantity ||
      !unit ||
      !location
    ) {
      return res.status(400).json({
        status: "error",
        message:
          "Name, category, product type, price, price value, quantity, unit, and location are required",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO market_products (
  user_id,
  name,
  category,
  product_type,
  price,
  price_value,
  quantity_value,
  quantity_unit,
  location,
  image,
  seller,
  description,
  rating,
  rating_total,
  rating_count,
  feedback,
  quantity_sold,
  wallet_amount
)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,0,0,0,0,'0 sold',0)
      RETURNING *
      `,
      [
  userId,
  name,
  category,
  finalProductType,
  price,
  finalPriceValue,
  quantity_value,   // FIXED
  unit,
  location,
  image || "",
  seller || "Farmer",
  description || "",
]
    );

    res.status(201).json({
      status: "success",
      message: "Product added successfully",
      product: result.rows[0],
    });
  } catch (err) {
    console.error("CREATE MARKET PRODUCT ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to add product",
      details: err.message,
    });
  }
});

// ==============================
// GET PRODUCT FEEDBACKS - PUBLIC
// ==============================
router.get("/products/:id/feedbacks", async (req, res) => {
  try {
    const productId = Number(req.params.id);

    const productCheck = await pool.query(
      `
      SELECT id
      FROM market_products
      WHERE id = $1
      `,
      [productId]
    );

    if (productCheck.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product not found",
      });
    }

    const result = await pool.query(
      `
      SELECT
        pf.id,
        pf.order_id,
        pf.product_id,
        pf.feedback_text,
        pf.product_rating,
        pf.seller_rating,
        pf.driver_rating,
        pf.created_at,
        COALESCE(u.full_name, 'Buyer') AS buyer_name
      FROM product_feedbacks pf
      LEFT JOIN users u ON u.id = pf.buyer_id
      WHERE pf.product_id = $1
      ORDER BY pf.created_at DESC
      `,
      [productId]
    );

    res.json({
      status: "success",
      feedbacks: result.rows,
    });
  } catch (err) {
    console.error("FETCH PRODUCT FEEDBACKS ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch product feedbacks",
      details: err.message,
    });
  }
});

// ==============================
// GET SINGLE PRODUCT
// ==============================
router.get("/products/:id", async (req, res) => {
  try {
    const productId = Number(req.params.id);

    const result = await pool.query(
      `
      SELECT
        id,
        user_id,
        name,
        category,
        product_type,
        price,
        price_value,
        quantity,
        unit,
        location,
        image,
        seller,
        rating,
        rating_total,
        rating_count,
        feedback,
        quantity_sold,
        wallet_amount,
        description,
        created_at
      FROM market_products
      WHERE id = $1
      `,
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product not found",
      });
    }

    res.json({
      status: "success",
      product: result.rows[0],
    });
  } catch (err) {
    console.error("FETCH PRODUCT ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to fetch product",
      details: err.message,
    });
  }
});

// ==============================
// UPDATE PRODUCT / ADD STOCK
// ==============================
router.put("/products/:id", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const productId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not authenticated",
      });
    }

    const {
      name,
      category,
      product_type,
      productType,
      price,
      price_value,
      priceValue,
      quantity,
      unit,
      location,
      image,
      seller,
      description,
    } = req.body;

    const finalProductType = product_type || productType || "tools";
    const finalPriceValue = Number(price_value || priceValue || 0);

    const result = await pool.query(
      `
      UPDATE market_products
      SET
        name = $1,
        category = $2,
        product_type = $3,
        price = $4,
        price_value = $5,
        quantity_value = COALESCE($6, quantity_value),
quantity_unit = COALESCE($7, quantity_unit),
        location = $8,
        image = COALESCE($9, image),
        seller = $10,
        description = $11
      WHERE id = $12
        AND user_id = $13
      RETURNING *
      `,
      [
        name,
        category || "sell",
        finalProductType,
        price,
        finalPriceValue,
        quantity,
        unit || "unit",
        location,
        image || null,
        seller || "Farmer",
        description || "",
        productId,
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product not found or you are not the seller",
      });
    }

    res.json({
      status: "success",
      message: "Product updated successfully",
      product: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE PRODUCT ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to update product",
      details: err.message,
    });
  }
});

// ==============================
// DELETE PRODUCT
// ==============================
router.delete("/products/:id", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const productId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    const result = await pool.query(
      `
      DELETE FROM market_products
      WHERE id = $1 AND user_id = $2
      RETURNING *
      `,
      [productId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product not found or not yours",
      });
    }

    res.json({
      status: "success",
      message: "Product deleted successfully",
    });
  } catch (err) {
    console.error("DELETE MARKET PRODUCT ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to delete product",
      details: err.message,
    });
  }
});

// ==============================
// UPDATE SELLER PRODUCT RECORDS
// ==============================
router.patch("/products/:id/records", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const productId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({
        status: "error",
        message: "Not logged in",
      });
    }

    const {
      quantity,
      quantity_sold,
      quantitySold,
      wallet_amount,
      walletAmount,
      feedback,
      rating,
    } = req.body;

    const result = await pool.query(
      `
      UPDATE market_products
      SET
        quantity = COALESCE($1, quantity),
        quantity_sold = COALESCE($2, quantity_sold),
        wallet_amount = COALESCE($3, wallet_amount),
        feedback = COALESCE($4, feedback),
        rating = COALESCE($5, rating)
      WHERE id = $6 AND user_id = $7
      RETURNING *
      `,
      [
        quantity || null,
        quantity_sold || quantitySold || null,
        wallet_amount === "" || wallet_amount === undefined
          ? walletAmount === "" || walletAmount === undefined
            ? null
            : Number(walletAmount)
          : Number(wallet_amount),
        feedback === "" || feedback === undefined ? null : Number(feedback),
        rating === "" || rating === undefined ? null : Number(rating),
        productId,
        userId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Product not found or not yours",
      });
    }

    res.json({
      status: "success",
      message: "Seller record updated successfully",
      product: result.rows[0],
    });
  } catch (err) {
    console.error("UPDATE SELLER RECORD ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to update seller record",
      details: err.message,
    });
  }
});

module.exports = router;