require("dotenv").config();

const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const pool = require("../config/db");

// ==============================
// CSV FILE PATH
// ==============================
const filePath = path.join(
  __dirname,
  "../../Data/Raw/crop_growth_stages.csv"
);

// ==============================
// CLEAN HELPERS
// ==============================
const cleanNumber = (value) => {
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    String(value).trim().toLowerCase() === "unknown"
  ) {
    return null;
  }

  const number = Number(value);
  return Number.isNaN(number) ? null : number;
};

const cleanText = (value) => {
  if (value === undefined || value === null) return null;

  const cleaned = String(value).trim();

  if (!cleaned || cleaned.toLowerCase() === "unknown") {
    return null;
  }

  return cleaned;
};

// ==============================
// MAIN SEED FUNCTION
// ==============================
async function seedTemplates() {
  try {
    if (!fs.existsSync(filePath)) {
      throw new Error(`CSV file not found at: ${filePath}`);
    }

    const rows = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => {
        rows.push(row);
      })
      .on("end", async () => {
        const client = await pool.connect();

        try {
          await client.query("BEGIN");

          await client.query("DELETE FROM crop_stage_templates");

          for (const row of rows) {
            await client.query(
              `
              INSERT INTO crop_stage_templates (
                crop_name,
                variety,
                soil_type,
                stage,
                stage_order,
                min_days,
                max_days,
                stage_applicability,
                water_min_mm,
                water_max_mm,
                weeding_intensity,
                nitrogen_min_kg_ha,
                nitrogen_max_kg_ha,
                phosphorus_min_kg_ha,
                phosphorus_max_kg_ha,
                potassium_min_kg_ha,
                potassium_max_kg_ha,
                nutrient_focus,
                temperature_min_c,
                temperature_max_c,
                soil_ph_min,
                soil_ph_max,
                humidity_min_percent,
                humidity_max_percent,
                key_risks,
                management_action
              )
              VALUES (
                $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
                $11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
                $21,$22,$23,$24,$25,$26
              )
              `,
              [
                cleanText(row.crop_name),
                cleanText(row.variety) || "standard",
                cleanText(row.soil_type),
                cleanText(row.stage),
                cleanNumber(row.stage_order),
                cleanNumber(row.min_days),
                cleanNumber(row.max_days),
                cleanText(row.stage_applicability) || "applicable",
                cleanNumber(row.water_min_mm),
                cleanNumber(row.water_max_mm),
                cleanText(row.weeding_intensity),
                cleanNumber(row.nitrogen_min_kg_ha),
                cleanNumber(row.nitrogen_max_kg_ha),
                cleanNumber(row.phosphorus_min_kg_ha),
                cleanNumber(row.phosphorus_max_kg_ha),
                cleanNumber(row.potassium_min_kg_ha),
                cleanNumber(row.potassium_max_kg_ha),
                cleanText(row.nutrient_focus),
                cleanNumber(row.temperature_min_c),
                cleanNumber(row.temperature_max_c),
                cleanNumber(row.soil_ph_min),
                cleanNumber(row.soil_ph_max),
                cleanNumber(row.humidity_min_percent),
                cleanNumber(row.humidity_max_percent),
                cleanText(row.key_risks),
                cleanText(row.management_action),
              ]
            );
          }

          await client.query("COMMIT");

          console.log(`✅ Seeded ${rows.length} crop stage templates`);
          process.exit(0);
        } catch (error) {
          await client.query("ROLLBACK");
          console.error("❌ Seed failed:", error.message);
          process.exit(1);
        } finally {
          client.release();
        }
      })
      .on("error", (error) => {
        console.error("❌ CSV read failed:", error.message);
        process.exit(1);
      });
  } catch (error) {
    console.error("❌ Seed setup failed:", error.message);
    process.exit(1);
  }
}

seedTemplates();