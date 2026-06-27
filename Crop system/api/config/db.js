require("dotenv").config();
const { Pool } = require("pg");

// 🔍 Debug
console.log("DB URL:", process.env.DATABASE_URL ? "✅ Loaded" : "❌ Missing");

if (!process.env.DATABASE_URL) {
  console.error("❌ DATABASE_URL is missing. DB will not work.");
}

const isProduction = process.env.NODE_ENV === "production";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  // ✅ ONLY use SSL in production
  ssl: isProduction
    ? { rejectUnauthorized: false }
    : false,
});

module.exports = pool;