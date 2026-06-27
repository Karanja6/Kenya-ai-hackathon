const express = require("express");
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

/* =========================
   HELPERS
========================= */

function getDeleteAndClearColumns(chat, userId) {
  if (Number(chat.buyer_id) === Number(userId)) {
    return {
      deletedColumn: "buyer_deleted",
      clearedColumn: "buyer_cleared_at",
    };
  }

  if (Number(chat.seller_id) === Number(userId)) {
    return {
      deletedColumn: "seller_deleted",
      clearedColumn: "seller_cleared_at",
    };
  }

  if (Number(chat.driver_id) === Number(userId)) {
    return {
      deletedColumn: "driver_deleted",
      clearedColumn: "driver_cleared_at",
    };
  }

  if (Number(chat.expert_id) === Number(userId)) {
    return {
      deletedColumn: "expert_deleted",
      clearedColumn: "expert_cleared_at",
    };
  }

  return null;
}

function getReceiverId(chat, userId) {
  if (Number(chat.buyer_id) === Number(userId)) {
    return chat.seller_id || chat.driver_id || chat.expert_id || null;
  }
  return chat.buyer_id || null;
}

/* =========================
   GET CHATS (FILTER DELETED)
========================= */

router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `
      SELECT *
      FROM chat_threads
      WHERE 
        (
          buyer_id = $1 AND buyer_deleted IS NOT true
        )
        OR (
          seller_id = $1 AND seller_deleted IS NOT true
        )
        OR (
          driver_id = $1 AND driver_deleted IS NOT true
        )
        OR (
          expert_id = $1 AND expert_deleted IS NOT true
        )
      `,
      [userId]
    );

    res.json({
      status: "success",
      chats: result.rows,
    });
  } catch (err) {
    console.error("GET CHATS ERROR:", err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

/* =========================
   CREATE CHAT
========================= */

router.post("/", authMiddleware, async (req, res) => {
  try {
    const buyerId = req.user.id;

    const {
      seller_id,
      driver_id,
      expert_id,
      product_id,
      order_id,
      chat_type,
    } = req.body;

    if (!chat_type) {
      return res.status(400).json({ message: "chat_type is required" });
    }

    const result = await pool.query(
      `
      INSERT INTO chat_threads (
        buyer_id, seller_id, driver_id, expert_id,
        product_id, order_id, chat_type
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
      `,
      [
        buyerId,
        seller_id || null,
        driver_id || null,
        expert_id || null,
        product_id || null,
        order_id || null,
        chat_type,
      ]
    );

    res.status(201).json({
      status: "success",
      chat: result.rows[0],
    });
  } catch (err) {
    console.error("CREATE CHAT ERROR:", err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

/* =========================
   GET MESSAGES
========================= */
router.get("/:id/chats/messages", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const threadId = Number(req.params.id);

    const result = await pool.query(
      `
      SELECT *
      FROM chat_messages
      WHERE thread_id = $1
      ORDER BY created_at ASC
      `,
      [threadId]
    );

    const messages = result.rows.map((m) => ({
      id: m.id,
      text: m.message,
      from: Number(m.sender_id) === Number(userId) ? "me" : "them",
      deletedForEveryone: m.deleted_for_everyone,
      time: new Date(m.created_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      is_mine: Number(m.sender_id) === Number(userId),
    }));

    res.json({
      status: "success",
      messages,
    });
  } catch (err) {
    console.error("GET CHAT MESSAGES ERROR:", err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

/* =========================
   SEND MESSAGE
========================= */

router.post("/:id/chats/messages", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const threadId = Number(req.params.id);
    const { message } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    const chat = await pool.query(
      `SELECT * FROM chat_threads WHERE id = $1`,
      [threadId]
    );

    if (!chat.rows.length) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const receiverId = getReceiverId(chat.rows[0], userId);

    const result = await pool.query(
      `
      INSERT INTO chat_messages (thread_id, sender_id, receiver_id, message)
      VALUES ($1,$2,$3,$4)
      RETURNING *
      `,
      [threadId, userId, receiverId, message.trim()]
    );

    res.status(201).json({
      status: "success",
      message: result.rows[0],
    });
  } catch (err) {
    console.error("SEND MESSAGE ERROR:", err.message);
    res.status(500).json({ status: "error", message: err.message });
  }
});

/* =========================
   DELETE CHAT (SOFT DELETE)
========================= */

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const threadId = Number(req.params.id);

    const thread = await pool.query(
      `
      SELECT *
      FROM chat_threads
      WHERE id = $1
        AND (
          buyer_id = $2
          OR seller_id = $2
          OR driver_id = $2
          OR expert_id = $2
        )
      `,
      [threadId, userId]
    );

    if (!thread.rows.length) {
      return res.status(404).json({
        status: "error",
        message: "Chat not found",
      });
    }

    const chat = thread.rows[0];
    const columns = getDeleteAndClearColumns(chat, userId);

    if (!columns) {
      return res.status(403).json({
        status: "error",
        message: "You cannot delete this chat",
      });
    }

    await pool.query(
      `
      UPDATE chat_threads
      SET ${columns.deletedColumn} = TRUE,
          ${columns.clearedColumn} = NOW()
      WHERE id = $1
      `,
      [threadId]
    );

    res.json({
      status: "success",
      message: "Chat deleted for you",
    });
  } catch (err) {
    console.error("DELETE CHAT ERROR:", err.message);
    res.status(500).json({
      status: "error",
      message: "Failed to delete chat",
      details: err.message,
    });
  }
});

/* =========================
   DELETE MESSAGE (FOR ME)
========================= */

router.patch(
  "/chats/messages/:id/delete-for-me",
  authMiddleware,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const messageId = Number(req.params.id);

      const messageResult = await pool.query(
        `
        SELECT *
        FROM chat_messages
        WHERE id = $1
          AND (sender_id = $2 OR receiver_id = $2)
        `,
        [messageId, userId]
      );

      if (!messageResult.rows.length) {
        return res.status(404).json({
          status: "error",
          message: "Message not found",
        });
      }

      const msg = messageResult.rows[0];

      if (Number(msg.sender_id) === Number(userId)) {
        await pool.query(
          `
          UPDATE chat_messages
          SET sender_deleted = TRUE
          WHERE id = $1
          `,
          [messageId]
        );
      } else {
        await pool.query(
          `
          UPDATE chat_messages
          SET receiver_deleted = TRUE
          WHERE id = $1
          `,
          [messageId]
        );
      }

      res.json({
        status: "success",
        message: "Message deleted for you",
      });
    } catch (err) {
      console.error("DELETE MESSAGE FOR ME ERROR:", err.message);
      res.status(500).json({
        status: "error",
        message: "Failed to delete message",
        details: err.message,
      });
    }
  }
);
router.patch("/:id/delete-for-me", authMiddleware, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    await MessageDeletion.create({
      messageId: id,
      userId,
    });

    res.json({
      success: true,
      message: "Message deleted for user",
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
});

/* =========================
   DELETE MESSAGE (FOR EVERYONE)
========================= */

router.patch(
  "chats/messages/:id/delete-for-everyone",
  authMiddleware,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const messageId = Number(req.params.id);

      const result = await pool.query(
        `
        UPDATE chat_messages
        SET
          deleted_for_everyone = TRUE,
          message = 'This message was deleted',
          deleted_at = NOW()
        WHERE id = $1
          AND sender_id = $2
        RETURNING *
        `,
        [messageId, userId]
      );

      if (!result.rows.length) {
        return res.status(403).json({
          status: "error",
          message: "You can only delete your own messages for everyone",
        });
      }

      res.json({
        status: "success",
        message: "Message deleted for everyone",
        deletedMessage: result.rows[0],
      });
    } catch (err) {
      console.error("DELETE MESSAGE FOR EVERYONE ERROR:", err.message);
      res.status(500).json({
        status: "error",
        message: "Failed to delete message for everyone",
        details: err.message,
      });
    }
  }
);

module.exports = router;