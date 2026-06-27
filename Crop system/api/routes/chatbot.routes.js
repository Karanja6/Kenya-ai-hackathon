const express = require("express");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const Groq = require("groq-sdk");

const router = express.Router();

const LANGUAGE_NAMES = {
  en: "English",
  sw: "Kiswahili",
  ki: "Gĩkũyũ",
  kam: "Kikamba",
  luo: "Dholuo",
  guz: "Ekegusii",
  luy: "Luluhya",
  mer: "Kĩmĩrũ",
};

function normalizeLanguage(language) {
  return LANGUAGE_NAMES[language] ? language : "en";
}

function getSystemPrompt(language) {
  const selectedLanguage = LANGUAGE_NAMES[normalizeLanguage(language)];

  return `
You are Shamba Smart, a friendly farming assistant for Kenyan farmers.

IMPORTANT:
- Always respond ONLY in ${selectedLanguage}.
- Do not switch languages unless the farmer asks you to.
- Give short, practical farming advice.
- Help with crops, soil, weather, pests, planting, irrigation, market planning, and farm management.
`;
}

const cropAdvice = {
  maize: {
    keywords: ["maize", "corn", "mahindi"],
    en: "For maize, keep soil moist but not waterlogged. Weed early, apply fertilizer 2–3 weeks after planting, and check for fall armyworm.",
    sw: "Kwa mahindi, hakikisha udongo una unyevunyevu lakini usijae maji. Palilia mapema, weka mbolea wiki 2–3 baada ya kupanda, na chunguza funza wa fall armyworm.",
  },
  tomato: {
    keywords: ["tomato", "tomatoes", "nyanya"],
    en: "For tomatoes, use well-drained soil, avoid wetting leaves, stake early, and check for pests under leaves.",
    sw: "Kwa nyanya, tumia udongo unaopitisha maji vizuri, epuka kulowesha majani, simika miti ya kushikilia mapema, na chunguza wadudu chini ya majani.",
  },
  cabbage: {
    keywords: ["cabbage", "kabichi"],
    en: "For cabbage, keep moisture consistent and check for caterpillars, aphids, and black rot.",
    sw: "Kwa kabichi, hakikisha unyevunyevu wa udongo ni wa wastani kila mara na chunguza viwavi, aphids, na ugonjwa wa kuoza mweusi.",
  },
  onion: {
    keywords: ["onion", "onions", "kitunguu", "vitunguu"],
    en: "For onions, avoid too much water, keep the farm weed-free, and reduce watering when bulbs mature.",
    sw: "Kwa vitunguu, epuka maji mengi, hakikisha shamba halina magugu, na punguza kumwagilia wakati vitunguu vinaanza kukomaa.",
  },
  beans: {
    keywords: ["beans", "bean", "maharagwe"],
    en: "For beans, avoid waterlogging, watch for aphids and rust, and avoid too much nitrogen fertilizer.",
    sw: "Kwa maharagwe, epuka maji kusimama shambani, chunguza aphids na kutu ya majani, na usitumie mbolea nyingi ya nitrogen.",
  },
  potato: {
    keywords: ["potato", "potatoes", "viazi"],
    en: "For potatoes, use loose well-drained soil, earth up plants, and watch for blight in wet weather.",
    sw: "Kwa viazi, tumia udongo laini unaopitisha maji vizuri, ongeza udongo kuzunguka mimea, na chunguza blight hasa wakati wa mvua.",
  },
  coffee: {
    keywords: ["coffee", "kahawa"],
    en: "For coffee, mulch well, prune regularly, maintain shade, and monitor for leaf rust and berry disease.",
    sw: "Kwa kahawa, weka matandazo vizuri, pogoa mara kwa mara, dumisha kivuli, na chunguza kutu ya majani na ugonjwa wa coffee berry disease.",
  },
  banana: {
    keywords: ["banana", "bananas", "ndizi"],
    en: "For bananas, mulch heavily, remove dry leaves, keep healthy suckers, and avoid waterlogged soil.",
    sw: "Kwa ndizi, weka matandazo mengi, ondoa majani makavu, acha machipukizi yenye afya, na epuka udongo unaotuamisha maji.",
  },
};

const generalAdvice = {
  yellowLeaves: {
    en: "Yellow leaves may be caused by overwatering, poor drainage, nutrient deficiency, pests, or disease. Check soil moisture first, then inspect leaves and stems.",
    sw: "Majani kuwa ya manjano yanaweza kusababishwa na maji mengi, udongo usiopitisha maji vizuri, upungufu wa virutubisho, wadudu, au magonjwa. Kwanza angalia unyevunyevu wa udongo, kisha kagua majani na mashina.",
  },
  pests: {
    en: "For pests, inspect under leaves, remove badly affected parts, keep the farm clean, and use safe crop-specific pest control early.",
    sw: "Kwa wadudu, kagua chini ya majani, ondoa sehemu zilizoathirika sana, weka shamba safi, na tumia njia salama ya kudhibiti wadudu mapema kulingana na zao.",
  },
  water: {
    en: "Water early morning or evening. Keep soil moist, not flooded. Too much water can cause root rot.",
    sw: "Mwagilia asubuhi mapema au jioni. Udongo uwe na unyevunyevu lakini usijae maji. Maji mengi yanaweza kusababisha mizizi kuoza.",
  },
  fertilizer: {
    en: "Use well-rotted manure or crop-stage fertilizer. Avoid placing fertilizer directly on stems because it can burn plants.",
    sw: "Tumia samadi iliyooza vizuri au mbolea inayofaa hatua ya ukuaji wa zao. Epuka kuweka mbolea moja kwa moja kwenye shina kwa sababu inaweza kuchoma mmea.",
  },
  soil: {
    en: "Good soil should drain well and have organic matter. Test soil pH if possible and add compost to improve fertility.",
    sw: "Udongo mzuri unapaswa kupitisha maji vizuri na kuwa na mboji. Pima pH ya udongo ikiwezekana na ongeza compost kuboresha rutuba.",
  },
  default: {
    en: "I am in offline mode. Tell me the crop name and the problem, for example: “My tomato leaves are yellow” or “My maize has worms.”",
    sw: "Niko kwenye offline mode. Niambie jina la zao na tatizo, kwa mfano: “Majani ya nyanya ni ya manjano” au “Mahindi yangu yana funza.”",
  },
};

function getTextByLanguage(item, language) {
  const lang = normalizeLanguage(language);

  if (item[lang]) return item[lang];

  if (lang !== "en" && item.sw) return item.sw;

  return item.en;
}

function getOfflineReply(message, language = "en") {
  const text = String(message || "").toLowerCase();

  for (const crop of Object.values(cropAdvice)) {
    if (crop.keywords.some((keyword) => text.includes(keyword))) {
      return getTextByLanguage(crop, language);
    }
  }

  if (
    text.includes("yellow") ||
    text.includes("leaves") ||
    text.includes("manjano") ||
    text.includes("majani")
  ) {
    return getTextByLanguage(generalAdvice.yellowLeaves, language);
  }

  if (
    text.includes("pest") ||
    text.includes("worm") ||
    text.includes("insect") ||
    text.includes("wadudu") ||
    text.includes("funza")
  ) {
    return getTextByLanguage(generalAdvice.pests, language);
  }

  if (
    text.includes("water") ||
    text.includes("irrigation") ||
    text.includes("maji") ||
    text.includes("mwagilia")
  ) {
    return getTextByLanguage(generalAdvice.water, language);
  }

  if (
    text.includes("fertilizer") ||
    text.includes("manure") ||
    text.includes("mbolea") ||
    text.includes("samadi")
  ) {
    return getTextByLanguage(generalAdvice.fertilizer, language);
  }

  if (
    text.includes("soil") ||
    text.includes("ph") ||
    text.includes("udongo")
  ) {
    return getTextByLanguage(generalAdvice.soil, language);
  }

  return getTextByLanguage(generalAdvice.default, language);
}

async function askGemini(message, language) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY");
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  const modelNames = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
  ];

  let lastError;

  for (const modelName of modelNames) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: getSystemPrompt(language),
      });

      const result = await model.generateContent(message);

      return {
        provider: "gemini",
        model: modelName,
        reply: result.response.text(),
      };
    } catch (error) {
      lastError = error;
      console.log(`Gemini model ${modelName} failed:`, error.message);
    }
  }

  throw lastError;
}

async function askGroq(message, language) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("Missing GROQ_API_KEY");
  }

  const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  const modelNames = [
    "llama-3.1-8b-instant",
    "llama-3.3-70b-versatile",
    "gemma2-9b-it",
  ];

  let lastError;

  for (const modelName of modelNames) {
    try {
      const completion = await groq.chat.completions.create({
        model: modelName,
        messages: [
          {
            role: "system",
            content: getSystemPrompt(language),
          },
          {
            role: "user",
            content: message,
          },
        ],
        temperature: 0.4,
        max_tokens: 500,
      });

      return {
        provider: "groq",
        model: modelName,
        reply:
          completion.choices?.[0]?.message?.content ||
          getOfflineReply(message, language),
      };
    } catch (error) {
      lastError = error;
      console.log(`Groq model ${modelName} failed:`, error.message);
    }
  }

  throw lastError;
}

router.post("", async (req, res) => {
  const { message, language = "en" } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({
      status: "error",
      message: "Message is required",
    });
  }

  const cleanMessage = message.trim();
  const cleanLanguage = normalizeLanguage(language);

  console.log("CHATBOT LANGUAGE:", cleanLanguage);

  try {
    const geminiResponse = await askGemini(cleanMessage, cleanLanguage);

    return res.json({
      status: "success",
      mode: "online",
      language: cleanLanguage,
      ...geminiResponse,
    });
  } catch (geminiError) {
    console.log("Gemini failed, trying Groq:", geminiError.message);
  }

  try {
    const groqResponse = await askGroq(cleanMessage, cleanLanguage);

    return res.json({
      status: "success",
      mode: "online",
      language: cleanLanguage,
      ...groqResponse,
    });
  } catch (groqError) {
    console.log("Groq failed, using offline fallback:", groqError.message);
  }

  return res.json({
    status: "success",
    mode: "offline",
    provider: "local-fallback",
    model: "crop-rules",
    language: cleanLanguage,
    reply: getOfflineReply(cleanMessage, cleanLanguage),
  });
});

module.exports = router;