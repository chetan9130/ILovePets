const express = require("express");
const router = express.Router();
const Article = require("../models/Article");

const KNOWLEDGE_TOPICS = {
  emergency: {
    pattern: /bleed|seizure|poison|chocolate|grape|raisin|xylitol|onion|garlic|chok|unconscious|collapse|bloat|hit by car|toxic|ate plastic|rat poison|not breathing/i,
    reply: (q) =>
      `🚨 **Urgent Safety Guidance**\n\nWhat you described sounds potentially urgent. If your pet is showing distress, vomiting repeatedly, lethargy, difficulty breathing, seizures, or ingested something toxic (like chocolate, grapes/raisins, xylitol, onions, or medication), **please contact an emergency veterinarian or animal poison control immediately**.\n\n**While you contact a vet:**\n- Keep your pet calm, warm, and still.\n- Do **not** induce vomiting unless a veterinarian specifically instructs you to.\n- Note the exact substance, approximate amount, and time it happened.\n\nYou can also book an urgent consultation with a verified vet at **/vets**.`,
  },
  nutrition: {
    pattern: /food|feed|diet|eat|kibble|treat|hungry|weight|overweight|fat|puppy food|kitten food|water|nutrition|meal|portion|catnip|milk/i,
    reply: (q, userName) =>
      `Hi ${userName}! Here is practical pet nutrition guidance:\n\n- **Balanced Diet:** Choose an AAFCO-complete formula matched to your pet's life stage (puppy/kitten, adult, or senior) and breed size.\n- **Portions & Schedule:** Feed measured meals twice daily for adult dogs/cats (3–4 smaller meals for puppies/kittens) rather than free-feeding.\n- **Hydration:** Keep fresh, clean water available 24/7 — especially for cats on dry kibble.\n- **Foods to Avoid:** Never feed chocolate, grapes/raisins, onions, garlic, macadamia nuts, alcohol, caffeine, or xylitol.\n- **Treats Rule:** Keep treats under 10% of daily calories.\n\nWant breed-specific feeding tips? Tell me your pet's breed and age!`,
  },
  training: {
    pattern: /train|bark|bite|chew|potty|pee|poop|leash|pull|crate|sit|stay|recall|scratch|litter|aggressive|anxious|separation|socializ/i,
    reply: (q, userName) =>
      `Great question, ${userName}! Positive, reward-based training works fastest and builds trust:\n\n- **Short Sessions:** Keep training to 5–10 minutes, 2–3 times a day, ending on a win.\n- **Immediate Rewards:** Mark good behavior within 1–2 seconds with a crisp word ("Yes!") followed by a tiny high-value treat or praise.\n- **Redirect, Don't Punish:** For chewing, biting, or scratching, calmly redirect to an appropriate toy or scratching post and reward when they use it.\n- **Consistency:** Make sure everyone in the household uses the same cues and rules.\n- **Exercise First:** A tired pet learns much faster—pair mental enrichment (puzzle feeders, sniff walks) with physical play.`,
  },
  grooming: {
    pattern: /groom|bath|shampoo|brush|shed|nail|ear|teeth|dental|coat|mat|flea|tick/i,
    reply: (q, userName) =>
      `Here is a quick grooming checklist, ${userName}:\n\n- **Brushing:** Brush long-haired or double-coated breeds 3–5× per week (daily for Persian cats or heavy shedders) to prevent painful mats.\n- **Bathing:** Most dogs only need a bath every 4–6 weeks using a gentle, pH-balanced pet shampoo (avoid human shampoo).\n- **Nails & Ears:** Trim nails every 3–4 weeks before they click on the floor, and inspect ears weekly for redness or odor.\n- **Dental Care:** Brush teeth several times a week with enzymatic pet toothpaste (never human toothpaste).\n- **Parasite Prevention:** Stay on a year-round vet-recommended flea, tick, and heartworm schedule.`,
  },
  vet: {
    pattern: /vet|sick|vomit|diarrhea|fever|cough|sneez|limp|itch|rash|ear infection|eye|vaccin|shot|deworm|spay|neuter|health|symptom|pain/i,
    reply: (q, userName) =>
      `Hi ${userName}! Here is general veterinary guidance *(not a substitute for an in-person exam)*:\n\n- **Monitor Closely:** Track appetite, water intake, energy level, stool/urine, and whether symptoms worsen over 12–24 hours.\n- **When to See a Vet Promptly:** Persistent vomiting/diarrhea (>24h), refusal to eat/drink, fever, breathing changes, limping, or sudden lethargy all warrant a vet visit.\n- **Preventive Care:** Keep core vaccines (Rabies, DHPP for dogs; FVRCP for cats), annual wellness exams, and parasite prevention up to date.\n\nIf you'd like a veterinarian to examine your pet, you can book an appointment anytime on **/vets**.`,
  },
};

function buildSnippet(plainText, maxLen = 360) {
  const clean = (plainText || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastPeriod = cut.lastIndexOf(".");
  return lastPeriod > 140 ? cut.slice(0, lastPeriod + 1) : cut.trim() + "…";
}

async function searchKnowledgeBase(question) {
  try {
    const stop = new Set([
      "what", "how", "why", "when", "where", "does", "do", "is", "are", "the", "a", "an",
      "my", "your", "for", "with", "about", "can", "should", "tell", "me", "give", "tips",
      "pet", "pets", "best", "good", "help", "need", "have", "from", "that", "this",
    ]);
    const tokens = (question || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stop.has(w));

    if (tokens.length === 0) return [];

    const articles = await Article.find({ status: "published" })
      .select("title slug excerpt plainText categoryName seo.canonicalPath tags")
      .lean();

    const scored = [];
    for (const a of articles) {
      const titleLower = (a.title || "").toLowerCase();
      const slugLower = (a.slug || "").toLowerCase();
      const tagsLower = (a.tags || []).join(" ").toLowerCase();
      const excerptLower = (a.excerpt || "").toLowerCase();

      let score = 0;
      for (const t of tokens) {
        if (titleLower.includes(t) || slugLower.includes(t)) score += 6;
        else if (tagsLower.includes(t)) score += 3;
        else if (excerptLower.includes(t)) score += 2;
      }
      if (score >= 4) {
        scored.push({ article: a, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 2).map((s) => s.article);
  } catch {
    return [];
  }
}

// POST /api/ai/chat
router.post("/ai/chat", async (req, res) => {
  try {
    const {
      message,
      topic = "vet",
      history = [],
      userName = "Friend",
      apiKey: userApiKey,
      model: userModel,
    } = req.body || {};

    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: "Message is required." });
    }

    const cleanMessage = String(message).trim();
    const openRouterKey = (userApiKey || process.env.OPENROUTER_API_KEY || "").trim();
    const chosenModel = (userModel || process.env.OPENROUTER_MODEL || "openrouter/free").trim();

    // 1. If an OpenRouter API key is configured, try live LLM first
    if (openRouterKey) {
      try {
        const systemPrompts = {
          vet: `You are an AI veterinary assistant for ILovePets. Address the user as ${userName}. Give clear, caring, practical pet health guidance while reminding them you don't replace an in-person veterinarian. Keep responses concise and well-formatted.`,
          nutrition: `You are an AI pet nutrition advisor for ILovePets. Address the user as ${userName}. Provide accurate, breed- and age-appropriate diet, portion, and safe-food guidance.`,
          training: `You are an AI pet training & behavior coach for ILovePets. Address the user as ${userName}. Focus on positive, reward-based training with actionable steps.`,
        };

        const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${openRouterKey}`,
            "HTTP-Referer": process.env.FRONTEND_URL || "https://ilovepets-web.vercel.app",
            "X-Title": "ILovePets AI Pet Assistant",
          },
          body: JSON.stringify({
            model: chosenModel,
            messages: [
              { role: "system", content: systemPrompts[topic] || systemPrompts.vet },
              ...history.slice(-8).map((m) => ({
                role: m.sender === "user" || m.type === "user" ? "user" : "assistant",
                content: m.content || m.text || "",
              })),
              { role: "user", content: cleanMessage },
            ],
            max_tokens: 600,
          }),
        });

        if (upstream.ok) {
          const data = await upstream.json();
          const reply = data?.choices?.[0]?.message?.content;
          if (reply) {
            return res.json({ success: true, reply, source: "openrouter" });
          }
        }
      } catch (err) {
        console.warn("OpenRouter fallback triggered:", err.message);
      }
    }

    // 2. Built-in ILovePets Knowledge & Pet Care Assistant (always works, zero API key required!)
    const matchedArticles = await searchKnowledgeBase(cleanMessage);
    let reply = "";

    if (KNOWLEDGE_TOPICS.emergency.pattern.test(cleanMessage)) {
      reply = KNOWLEDGE_TOPICS.emergency.reply(cleanMessage, userName);
    } else if (matchedArticles.length > 0) {
      const top = matchedArticles[0];
      const snippet = buildSnippet(top.plainText || top.excerpt, 420);
      reply = `Hi ${userName}! Here is what our **${top.title}** guide covers:\n\n${snippet}\n\n📖 **Read the full guide:** ${top.seo?.canonicalPath || `/articles/${top.slug}`}`;

      if (matchedArticles.length > 1) {
        const second = matchedArticles[1];
        reply += `\n\n**Related guide:** ${second.title} (${second.seo?.canonicalPath || `/articles/${second.slug}`})`;
      }

      if (topic === "nutrition" || KNOWLEDGE_TOPICS.nutrition.pattern.test(cleanMessage)) {
        reply += `\n\n💡 *Tip:* Adjust daily food portions to your pet's age and activity level, and always keep fresh water available.`;
      } else if (topic === "training" || KNOWLEDGE_TOPICS.training.pattern.test(cleanMessage)) {
        reply += `\n\n💡 *Tip:* Use short 5–10 minute positive reinforcement sessions with small treats for best results.`;
      }
    } else if (KNOWLEDGE_TOPICS.nutrition.pattern.test(cleanMessage)) {
      reply = KNOWLEDGE_TOPICS.nutrition.reply(cleanMessage, userName);
    } else if (KNOWLEDGE_TOPICS.training.pattern.test(cleanMessage)) {
      reply = KNOWLEDGE_TOPICS.training.reply(cleanMessage, userName);
    } else if (KNOWLEDGE_TOPICS.grooming.pattern.test(cleanMessage)) {
      reply = KNOWLEDGE_TOPICS.grooming.reply(cleanMessage, userName);
    } else if (KNOWLEDGE_TOPICS.vet.pattern.test(cleanMessage)) {
      reply = KNOWLEDGE_TOPICS.vet.reply(cleanMessage, userName);
    } else {
      const fallbackByTopic = KNOWLEDGE_TOPICS[topic] || KNOWLEDGE_TOPICS.vet;
      reply =
        fallbackByTopic.reply(cleanMessage, userName) +
        `\n\nYou can also ask me about any specific dog or cat breed (like **Golden Retriever**, **Persian Cat**, **French Bulldog**, **German Shepherd**, **Siamese Cat**, or **Corgi**) and I'll pull details straight from our ILovePets library!`;
    }

    return res.json({ success: true, reply, source: "ilovepets-knowledge" });
  } catch (err) {
    console.error("AI chat error:", err);
    return res.status(500).json({
      success: false,
      message: "Could not process your question right now. Please try again.",
    });
  }
});

module.exports = router;
