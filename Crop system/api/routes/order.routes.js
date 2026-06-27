const express = require("express");
const pool = require("../config/db");

const router = express.Router();

function normalizeStatus(value) {
  return String(value || "").trim().toLowerCase().replaceAll(" ", "_");
}

function extractNumber(value) {
  const cleaned = String(value || "0").replace(/[^0-9.]/g, "");
  return Number(cleaned || 0);
}

function formatQuantity(value, fallbackUnit = "") {
  const qty = Number(value || 0);
  return fallbackUnit ? `${qty} ${fallbackUnit}` : String(qty);
}

router.post("/orders", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userId =
  req.user.id;

    if (!userId) {
      await client.query("ROLLBACK");
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    const {
      items,
      delivery_location,
      delivery_fee,
      total_amount,
      county,
      town,
      phone_number,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        status: "error",
        message: "Order items are required",
      });
    }

    const checkedItems = [];

    for (const item of items) {
      const productId = Number(item.id || item.product_id);
      const requestedQty = Number(item.quantity || 1);

      const productResult = await client.query(
        `
        SELECT id, user_id, name, quantity, unit, price_value
        FROM market_products
        WHERE id = $1
        FOR UPDATE
        `,
        [productId]
      );

      if (productResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          status: "error",
          message: "Product not found",
        });
      }

      const product = productResult.rows[0];
      const availableQty = extractNumber(product.quantity);

      if (requestedQty > availableQty) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          status: "error",
          message: `${product.name} has only ${availableQty} available. You cannot buy ${requestedQty}.`,
        });
      }

      checkedItems.push({
        ...item,
        product,
        productId,
        requestedQty,
        availableQty,
      });
    }

    const sellerId = checkedItems[0].product.user_id || null;

    const orderResult = await client.query(
      `
      INSERT INTO orders (
        user_id,
        seller_id,
        county,
        town,
        phone_number,
        delivery_location,
        delivery_fee,
        total_amount,
        status,
        delivery_status,
        delivery_request_status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'processing','not_assigned','not_sent')
      RETURNING *
      `,
      [
        userId,
        sellerId,
        county || null,
        town || null,
        phone_number || null,
        delivery_location || "",
        Number(delivery_fee || 0),
        Number(total_amount || 0),
      ]
    );

    const order = orderResult.rows[0];

    for (const item of checkedItems) {
      const priceValue = Number(
        item.priceValue || item.price_value || item.product.price_value || 0
      );

      const lineTotal = Number(
        item.total_price || item.requestedQty * priceValue
      );

      await client.query(
        `
        INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          quantity,
          unit_price,
          total_price
        )
        VALUES ($1,$2,$3,$4,$5,$6)
        `,
        [
          order.id,
          item.productId,
          item.name || item.product_name || item.product.name,
          item.requestedQty,
          priceValue,
          lineTotal,
        ]
      );

      const remainingQty = item.availableQty - item.requestedQty;

      await client.query(
        `
        UPDATE market_products
        SET quantity = $1
        WHERE id = $2
        `,
        [formatQuantity(remainingQty, item.product.unit), item.productId]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      status: "success",
      message: "Order created successfully",
      order,
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("CREATE ORDER ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to create order",
      details: err.message,
    });
  } finally {
    client.release();
  }
});

router.get("/orders", async (req, res) => {
  try {
    const userId =
  req.user.id;

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    const result = await pool.query(
      `
      SELECT
        o.*,
        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'quantity', oi.quantity,
              'unit_price', oi.unit_price,
              'total_price', oi.total_price,
              'reviewed', EXISTS (
                SELECT 1
                FROM product_feedbacks pf
                WHERE pf.order_id = o.id
                  AND pf.product_id = oi.product_id
                  AND pf.buyer_id = o.user_id
              )
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC
      `,
      [userId]
    );

    res.json({ status: "success", orders: result.rows });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch orders",
      details: err.message,
    });
  }
});

router.get("/seller/orders", async (req, res) => {
  try {
    const userId =
  req.user.id;

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    const result = await pool.query(
      `
      SELECT
        o.*,
        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'quantity', oi.quantity,
              'unit_price', oi.unit_price,
              'total_price', oi.total_price
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE o.seller_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC
      `,
      [userId]
    );

    res.json({ status: "success", orders: result.rows });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch seller orders",
      details: err.message,
    });
  }
});

router.get("/delivery/orders", async (req, res) => {
  try {
    const userId =
  req.user.id;

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    const result = await pool.query(
      `
      SELECT
        o.*,
        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'quantity', oi.quantity,
              'unit_price', oi.unit_price,
              'total_price', oi.total_price
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE o.delivery_person_id = $1
         OR o.delivery_request_status = 'pending'
      GROUP BY o.id
      ORDER BY o.created_at DESC
      `,
      [userId]
    );

    res.json({ status: "success", orders: result.rows });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to fetch delivery orders",
      details: err.message,
    });
  }
});

router.patch("/orders/:id/status", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const orderId = Number(req.params.id);
    const status = normalizeStatus(req.body.status);

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    if (!["confirmed", "cancelled"].includes(status)) {
      return res.status(400).json({
        status: "error",
        message: "Seller can only confirm or cancel an order",
      });
    }

    const deliveryStatus =
      status === "confirmed" ? "ready_for_delivery" : "cancelled";

    const requestStatus = status === "confirmed" ? "not_sent" : "cancelled";

    const result = await pool.query(
      `
      UPDATE orders
      SET
        status = $1,
        delivery_status = $2,
        delivery_request_status = $3
      WHERE id = $4
        AND seller_id = $5
        AND status = 'processing'
      RETURNING *
      `,
      [status, deliveryStatus, requestStatus, orderId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        status: "error",
        message: "Order not found or cannot be updated",
      });
    }

    res.json({
      status: "success",
      message: "Order status updated successfully",
      order: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to update order status",
      details: err.message,
    });
  }
});

router.patch("/orders/:id/request-delivery", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const orderId = Number(req.params.id);
    const driverEmail = String(req.body.driver_email || "").trim().toLowerCase();

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    if (!driverEmail) {
      return res.status(400).json({
        status: "error",
        message: "Driver email is required",
      });
    }

    const driverResult = await pool.query(
      `
      SELECT id, full_name, farmer_id, contact
      FROM users
      WHERE LOWER(farmer_id) = $1
        AND role = 'driver'
      `,
      [driverEmail]
    );

    if (driverResult.rows.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "Selected driver was not found",
      });
    }

    const driver = driverResult.rows[0];

    const result = await pool.query(
      `
      UPDATE orders
      SET
        delivery_person_id = $1,
        driver_name = $2,
        driver_phone = $3,
        status = 'in_transit',
        delivery_request_status = 'pending',
        delivery_status = 'request_sent'
      WHERE id = $4
        AND seller_id = $5
        AND status = 'confirmed'
      RETURNING *
      `,
      [driver.id, driver.full_name, driver.contact, orderId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        status: "error",
        message: "Order not found or not ready for delivery request",
      });
    }

    res.json({
      status: "success",
      message: "Delivery request sent to driver",
      order: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to request delivery",
      details: err.message,
    });
  }
});

router.patch("/orders/:id/accept-delivery", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const orderId = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    const result = await pool.query(
      `
      UPDATE orders
      SET
        delivery_person_id = $1,
        delivery_request_status = 'accepted',
        status = 'in_transit',
        delivery_status = 'accepted'
      WHERE id = $2
        AND delivery_request_status = 'pending'
      RETURNING *
      `,
      [userId, orderId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        status: "error",
        message: "This delivery request is not available",
      });
    }

    res.json({
      status: "success",
      message: "Delivery request accepted",
      order: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to accept delivery",
      details: err.message,
    });
  }
});

router.patch("/orders/:id/driver-status", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const orderId = Number(req.params.id);
    let status = normalizeStatus(req.body.status);

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    if (status === "delivered") {
      status = "delivered_pending_confirmation";
    }

    if (!["out_for_delivery", "delivered_pending_confirmation"].includes(status)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid driver status",
      });
    }

    const deliveryStatus =
      status === "out_for_delivery"
        ? "out_for_delivery"
        : "awaiting_buyer_confirmation";

    const allowedCurrentStatuses =
      status === "out_for_delivery" ? ["in_transit"] : ["out_for_delivery"];

    const deliveredAtValue =
      status === "delivered_pending_confirmation" ? new Date() : null;

    const result = await pool.query(
      `
      UPDATE orders
      SET
        status = $1,
        delivery_status = $2,
        delivery_person_id = COALESCE(delivery_person_id, $4),
        delivery_request_status = 'accepted',
        delivered_at = COALESCE($6::timestamp, delivered_at)
      WHERE id = $3
        AND status = ANY($5::text[])
        AND (
          delivery_person_id = $4
          OR delivery_person_id IS NULL
          OR delivery_request_status IN ('pending', 'accepted')
        )
      RETURNING *
      `,
      [
        status,
        deliveryStatus,
        orderId,
        userId,
        allowedCurrentStatuses,
        deliveredAtValue,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        status: "error",
        message: "Order not found or cannot be updated at this stage",
      });
    }

    res.json({
      status: "success",
      message:
        status === "delivered_pending_confirmation"
          ? "Goods marked as arrived. Waiting for buyer confirmation."
          : "Delivery started successfully.",
      order: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to update delivery status",
      details: err.message,
    });
  }
});
router.patch("/orders/:id/confirm-delivery", async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userId =
  req.user.id;
    const orderId = Number(req.params.id);

    const {
      driver_rating,
      product_feedbacks = [],
      buyer_feedback,
      seller_rating,
      buyer_rating,
    } = req.body;

    if (!userId) {
      await client.query("ROLLBACK");
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    const skipReview =
      !buyer_feedback &&
      !buyer_rating &&
      !seller_rating &&
      !driver_rating &&
      (!Array.isArray(product_feedbacks) || product_feedbacks.length === 0);

    const existingOrderResult = await client.query(
      `
      SELECT *
      FROM orders
      WHERE id = $1
        AND user_id = $2
        AND status IN ('delivered_pending_confirmation', 'completed')
      `,
      [orderId, userId]
    );

    if (existingOrderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        status: "error",
        message: "This order cannot be confirmed or reviewed yet",
      });
    }

    let completedOrder = existingOrderResult.rows[0];

    if (completedOrder.status === "delivered_pending_confirmation") {
      const orderResult = await client.query(
        `
        UPDATE orders
        SET
          status = 'completed',
          delivery_status = 'buyer_confirmed',
          buyer_feedback = COALESCE($1::text, buyer_feedback),
          buyer_rating = COALESCE($2::numeric, buyer_rating),
          driver_rating = COALESCE($3::numeric, driver_rating),
          seller_rating = COALESCE($4::numeric, seller_rating),
          confirmed_at = COALESCE(confirmed_at, CURRENT_TIMESTAMP)
        WHERE id = $5
          AND user_id = $6
        RETURNING *
        `,
        [
          buyer_feedback || "",
          buyer_rating || null,
          driver_rating || null,
          seller_rating || null,
          orderId,
          userId,
        ]
      );

      completedOrder = orderResult.rows[0];
    }

    if (skipReview) {
      await client.query("COMMIT");

      return res.json({
        status: "success",
        message: "Delivery confirmed successfully. You can review later.",
        order: completedOrder,
      });
    }

    const itemsResult = await client.query(
      `
      SELECT product_id, quantity, total_price
      FROM order_items
      WHERE order_id = $1
      `,
      [orderId]
    );

    const normalizedFeedbacks =
      Array.isArray(product_feedbacks) && product_feedbacks.length > 0
        ? product_feedbacks
        : itemsResult.rows.map((item) => ({
            product_id: item.product_id,
            rating: seller_rating || buyer_rating || null,
            feedback: buyer_feedback || "",
          }));

    for (const item of itemsResult.rows) {
      const review = normalizedFeedbacks.find(
        (feedback) => Number(feedback.product_id) === Number(item.product_id)
      );

      const productRating =
        review && review.rating !== "" && review.rating !== undefined
          ? Number(review.rating)
          : null;

      const feedbackText = String(review?.feedback || "").trim();

      if (productRating !== null && (productRating < 1 || productRating > 5)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          status: "error",
          message: "Product rating must be between 1 and 5",
        });
      }

      if (productRating === null && !feedbackText) continue;

      const alreadyReviewed = await client.query(
        `
        SELECT id
        FROM product_feedbacks
        WHERE order_id = $1
          AND product_id = $2
          AND buyer_id = $3
        `,
        [orderId, item.product_id, userId]
      );

      if (alreadyReviewed.rows.length === 0) {
        await client.query(
          `
          INSERT INTO product_feedbacks (
            order_id,
            product_id,
            seller_id,
            buyer_id,
            driver_id,
            feedback_text,
            product_rating,
            driver_rating
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          `,
          [
            orderId,
            item.product_id,
            completedOrder.seller_id,
            userId,
            completedOrder.delivery_person_id || null,
            feedbackText,
            productRating,
            driver_rating || null,
          ]
        );

        await client.query(
          `
          UPDATE market_products
          SET
            rating_total = COALESCE(rating_total, 0) + COALESCE($1::numeric, 0),
            rating_count = COALESCE(rating_count, 0) + CASE WHEN $1::numeric IS NULL THEN 0 ELSE 1 END,
            rating = CASE
              WHEN $1::numeric IS NULL THEN rating
              ELSE ROUND(
                (COALESCE(rating_total, 0) + $1::numeric)
                /
                NULLIF(COALESCE(rating_count, 0) + 1, 0),
                1
              )
            END,
            feedback = COALESCE(feedback, 0) + 1
          WHERE id = $2
          `,
          [productRating, Number(item.product_id)]
        );
      }
    }

    const validProductRatings = normalizedFeedbacks
      .map((feedback) => Number(feedback.rating || 0))
      .filter((rating) => rating >= 1 && rating <= 5);

    const sellerAverageRating =
      validProductRatings.length > 0
        ? validProductRatings.reduce((sum, rating) => sum + rating, 0) /
          validProductRatings.length
        : null;

    if (sellerAverageRating && completedOrder.seller_id) {
      await client.query(
        `
        UPDATE users
        SET
          rating_total = COALESCE(rating_total, 0) + $1::numeric,
          rating_count = COALESCE(rating_count, 0) + 1,
          rating = ROUND(
            (COALESCE(rating_total, 0) + $1::numeric)
            /
            NULLIF(COALESCE(rating_count, 0) + 1, 0),
            1
          )
        WHERE id = $2
        `,
        [sellerAverageRating, completedOrder.seller_id]
      );
    }

    if (driver_rating && completedOrder.delivery_person_id) {
      await client.query(
        `
        UPDATE users
        SET
          rating_total = COALESCE(rating_total, 0) + $1::numeric,
          rating_count = COALESCE(rating_count, 0) + 1,
          rating = ROUND(
            (COALESCE(rating_total, 0) + $1::numeric)
            /
            NULLIF(COALESCE(rating_count, 0) + 1, 0),
            1
          )
        WHERE id = $2
        `,
        [Number(driver_rating), completedOrder.delivery_person_id]
      );
    }

    await client.query("COMMIT");

    res.json({
      status: "success",
      message: "Review submitted successfully",
      order: completedOrder,
    });
  } catch (err) {
    await client.query("ROLLBACK");

    console.error("CONFIRM DELIVERY ERROR:", err.message);

    res.status(500).json({
      status: "error",
      message: "Failed to confirm delivery or submit review",
      details: err.message,
    });
  } finally {
    client.release();
  }
});

router.patch("/orders/:id/report-issue", async (req, res) => {
  try {
    const userId =
  req.user.id;
    const orderId = Number(req.params.id);
    const { issue_type, issue_description } = req.body;

    if (!userId) {
      return res.status(401).json({ status: "error", message: "Not logged in" });
    }

    if (!issue_type) {
      return res.status(400).json({
        status: "error",
        message: "Issue type is required",
      });
    }

    const result = await pool.query(
      `
      UPDATE orders
      SET
        status = 'delivery_dispute',
        delivery_status = 'issue_reported',
        issue_type = $1,
        issue_description = $2,
        issue_reported_at = CURRENT_TIMESTAMP
      WHERE id = $3
        AND user_id = $4
        AND status = 'delivered_pending_confirmation'
      RETURNING *
      `,
      [issue_type, issue_description || "", orderId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(403).json({
        status: "error",
        message: "You can only report an issue after driver marks delivery",
      });
    }

    res.json({
      status: "success",
      message: "Delivery issue reported successfully",
      order: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      message: "Failed to report delivery issue",
      details: err.message,
    });
  }
});

module.exports = router;