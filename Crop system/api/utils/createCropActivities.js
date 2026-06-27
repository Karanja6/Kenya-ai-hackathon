const pool = require("../config/db");

// ==============================
// NORMALIZATION HELPERS
// ==============================
function normalizeCropName(name) {
  const value = String(name || "").trim().toLowerCase();

  const cropMap = {
    tomatoes: "tomato",
    tomato: "tomato",
    maize: "maize",
    corn: "maize",
    beans: "bean",
    potatoes: "potato",
    potato: "potato",
  };

  return cropMap[value] || value.replace(/s$/, "");
}

function normalizeText(value, fallback = "standard") {
  const cleaned = String(value || "").trim();

  if (!cleaned) return fallback.toLowerCase();

  return cleaned.toLowerCase();
}

function normalizeSoil(value) {
  const soil = String(value || "").trim().toLowerCase();

  if (!soil) return "loamy";
  if (soil.includes("sand")) return "sandy";
  if (soil.includes("clay")) return "clay";
  if (soil.includes("loam")) return "loamy";
  if (soil.includes("silt")) return "silt";
  if (soil.includes("alluvial")) return "alluvial";

  return soil;
}

function formatRange(min, max, unit = "") {
  const hasMin = min !== null && min !== undefined && min !== "";
  const hasMax = max !== null && max !== undefined && max !== "";

  if (!hasMin && !hasMax) return "not specified";
  if (hasMin && hasMax) return `${min}-${max}${unit}`;
  if (hasMin) return `${min}${unit}`;
  return `${max}${unit}`;
}

function cleanStageName(stage) {
  return String(stage || "crop care")
    .replaceAll("_", " ")
    .trim()
    .toLowerCase();
}

function buildActivityNotes(template) {
  const action = template.management_action || "Maintain crop care";
  const risk = template.key_risks || "none";

  const water = formatRange(
    template.water_min_mm,
    template.water_max_mm,
    " mm"
  );

  const nitrogen = formatRange(
    template.nitrogen_min_kg_ha,
    template.nitrogen_max_kg_ha,
    " kg/ha"
  );

  const phosphorus = formatRange(
    template.phosphorus_min_kg_ha,
    template.phosphorus_max_kg_ha,
    " kg/ha"
  );

  const potassium = formatRange(
    template.potassium_min_kg_ha,
    template.potassium_max_kg_ha,
    " kg/ha"
  );

  const temperature = formatRange(
    template.temperature_min_c,
    template.temperature_max_c,
    "°C"
  );

  const humidity = formatRange(
    template.humidity_min_percent,
    template.humidity_max_percent,
    "%"
  );

  const soilPh = formatRange(template.soil_ph_min, template.soil_ph_max);

  return [
    `Action: ${action}.`,
    `Risk: ${risk}.`,
    `Water: ${water}.`,
    `Nitrogen: ${nitrogen}.`,
    `Phosphorus: ${phosphorus}.`,
    `Potassium: ${potassium}.`,
    `Weeding: ${template.weeding_intensity || "not set"}.`,
    `Nutrient focus: ${template.nutrient_focus || "not set"}.`,
    `Temperature: ${temperature}.`,
    `Humidity: ${humidity}.`,
    `Soil pH: ${soilPh}.`,
  ].join(" ");
}

// ==============================
// MAIN FUNCTION
// ==============================
async function createCropActivities(cropId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const cropResult = await client.query(
      `
      SELECT
        c.id,
        c.farm_id,
        c.name,
        c.emoji,
        c.variety,
        c.soil_type,
        c.planted_at,
        f.name AS farm_name,
        f.location AS farm_location,
        f.soil_type AS farm_soil_type
      FROM crops c
      JOIN farms f ON c.farm_id = f.id
      WHERE c.id = $1
      `,
      [cropId]
    );

    if (cropResult.rows.length === 0) {
      throw new Error("Crop not found");
    }

    const crop = cropResult.rows[0];

    const cropName = normalizeCropName(crop.name);
    const variety = normalizeText(crop.variety, "standard");
    const soilType = normalizeSoil(crop.soil_type || crop.farm_soil_type);

    const existing = await client.query(
      "SELECT id FROM crop_activities WHERE crop_id = $1 LIMIT 1",
      [crop.id]
    );

    if (existing.rows.length > 0) {
      await client.query("COMMIT");

      return {
        created: 0,
        message: "Activities already exist for this crop",
      };
    }

    const templateResult = await client.query(
      `
      SELECT DISTINCT ON (stage_order, stage)
        *
      FROM crop_stage_templates
      WHERE LOWER(crop_name) = LOWER($1)
        AND LOWER(COALESCE(stage_applicability, 'applicable')) = 'applicable'
        AND (
          LOWER(COALESCE(variety, 'standard')) = LOWER($2)
          OR LOWER(COALESCE(variety, 'standard')) = 'standard'
        )
        AND (
          LOWER(COALESCE(soil_type, '')) = LOWER($3)
          OR LOWER(COALESCE(soil_type, '')) = 'loamy'
          OR COALESCE(soil_type, '') = ''
        )
      ORDER BY
        stage_order,
        stage,
        CASE
          WHEN LOWER(COALESCE(variety, 'standard')) = LOWER($2) THEN 1
          WHEN LOWER(COALESCE(variety, 'standard')) = 'standard' THEN 2
          ELSE 3
        END,
        CASE
          WHEN LOWER(COALESCE(soil_type, '')) = LOWER($3) THEN 1
          WHEN LOWER(COALESCE(soil_type, '')) = 'loamy' THEN 2
          ELSE 3
        END
      `,
      [cropName, variety, soilType]
    );

    if (templateResult.rows.length === 0) {
      await client.query("COMMIT");

      return {
        created: 0,
        message: `No crop stage templates found for ${cropName}, ${variety}, ${soilType}`,
      };
    }

    const plantedDate = crop.planted_at ? new Date(crop.planted_at) : new Date();

    for (const template of templateResult.rows) {
      const scheduledDate = new Date(plantedDate);
      scheduledDate.setDate(
        scheduledDate.getDate() + Number(template.min_days || 0)
      );

      const today = new Date();
      const scheduledDateOnly = scheduledDate.toISOString().split("T")[0];
      const todayOnly = today.toISOString().split("T")[0];

      const status =
        scheduledDateOnly < todayOnly ? "overdue" : "pending";

      await client.query(
        `
        INSERT INTO crop_activities (
          crop_id,
          crop_name,
          crop_emoji,
          farm_id,
          farm_name,
          farm_location,
          name,
          scheduled,
          completed,
          status,
          notes
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NULL,$9,$10)
        `,
        [
          crop.id,
          crop.name,
          crop.emoji || "🌱",
          crop.farm_id,
          crop.farm_name,
          crop.farm_location,
          cleanStageName(template.stage),
          scheduledDateOnly,
          status,
          buildActivityNotes(template),
        ]
      );
    }

    await client.query("COMMIT");

    return {
      created: templateResult.rows.length,
      message: "Activities created successfully",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = createCropActivities;