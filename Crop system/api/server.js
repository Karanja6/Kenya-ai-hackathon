require("dotenv").config();
console.log("🔥 RUNNING SERVER FILE:", __filename);
const express = require("express");
const app = express();
app.set("trust proxy", 1);
const cors = require("cors");
const path = require("path");
const pool = require("./config/db");
const cookieParser = require("cookie-parser");
const chatbotRoutes = require("./routes/chatbot.routes");
const authRoutes = require("./routes/auth.routes");
const farmRoutes = require("./routes/farm.routes");
const stageHistoryRoutes = require("./routes/stageHistory");
const plannerRoutes = require("./routes/planner.routes");
const cropRoutes = require("./routes/crop.routes");
const activityRoutes = require("./routes/activity.routes");
const mlRoutes = require("./routes/ml.routes");
const weatherRoutes = require("./routes/weather.routes");
const marketRoutes = require("./routes/market.routes");
const orderRoutes = require("./routes/order.routes");
const walletRoutes = require("./routes/wallet.routes");
const chatRoutes = require("./routes/chat.routes");
const subscriptionRoutes = require("./routes/subscription.routes");
const expertRoutes = require("./routes/expert.routes");
const diagnosisRoutes = require("./routes/diagnosis.routes");
const assistantRoutes = require("./routes/assistant.routes");
const authMiddleware = require("./middleware/auth");
const FEATURES = {
  market: false,
};


console.log("✅ routes imported, including assistant.routes.js");
console.log("✅ assistant route file:", require.resolve("./routes/assistant.routes"));

const PORT = process.env.PORT || 3000;
const allowedOrigins = [
  "http://localhost:5173",
  "https://brilliant-paprenjak-a939da.netlify.app",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());

console.log("DB CHECK:");
console.log("HOST:", process.env.DB_HOST);
console.log("USER:", process.env.DB_USER);
console.log("PASS:", process.env.DB_PASSWORD ? "✅ Loaded" : "❌ Missing");

pool
  .connect()
  .then((client) => {
    console.log("✅ Database connected successfully");
    client.release();
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err.message);
  });

app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "Shamba Smart API is running",
  });
});

app.get("/api/chat-test", (req, res) => {
  res.json({
    status: "success",
    message: "Chat test route works",
    serverFile: __filename,
  });
});

app.use("/api", authRoutes);
app.use("/api", plannerRoutes);
app.use("/api", mlRoutes);
app.use("/api", expertRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api", diagnosisRoutes);
app.use("/api", assistantRoutes);
app.use("/api/", authMiddleware, orderRoutes);
app.use("/api",authMiddleware, weatherRoutes);
app.use("/api/farms", authMiddleware, farmRoutes);
app.use("/api/crops", authMiddleware, cropRoutes);
app.use("/api/activities", authMiddleware, activityRoutes);
app.use("/api/wallet", authMiddleware, walletRoutes);
app.use("/api/orders", authMiddleware, orderRoutes);
app.use("/api/stage-history", stageHistoryRoutes);
app.use("/api/market", authMiddleware, (req, res, next) => {
  if (!FEATURES.market) {
    return res.status(403).json({
      status: "error",
      message: "Market service is currently disabled",
    });
  }
  next();
}, marketRoutes);
app.use("/api/chats", authMiddleware, chatRoutes);
app.use("/api/subscription", authMiddleware, subscriptionRoutes);


console.log("✅ All API routes registered");

app.use((req, res) => {
  console.log("❌ ROUTE NOT FOUND:", req.method, req.originalUrl);

  res.status(404).json({
    status: "error",
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    serverFile: __filename,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});