export interface ChatPlantDict {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  sunlight: string;
  water: string;
  soil: string;
  fertilizer: string;
  benefits: string;
  description: string;
  difficulty: string;
  size: string;
  emoji: string;
  image_url?: string;
}

export interface ChatContext {
  last_plant_id?: number;
}

export interface ChatCard {
  id: number;
  name: string;
  price: number;
  stock: number;
  emoji: string;
  category: string;
  subtitle: string;
  url: string;
  image_url?: string;
}

export interface ChatResponse {
  reply: string;
  speak: string;
  intent: string;
  suggestions: string[];
  cards: ChatCard[];
  context: ChatContext;
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "best", "buy", "can", "do", "for", "give",
  "good", "help", "how", "i", "in", "is", "it", "me", "my", "need", "of", "on", "or",
  "plant", "plants", "please", "should", "show", "suggest", "tell", "the", "this", "to",
  "u", "want", "what", "which", "with", "you", "your",
]);

const SYMPTOM_KNOWLEDGE = [
  {
    keys: ["yellow", "yellowing", "pale", "chlorosis"],
    title: "Yellow leaves",
    advice:
      "Yellow leaves are commonly caused by overwatering, poor drainage, low light or nutrient shortage. " +
      "Check whether the top 2 cm of soil is still wet before watering again, keep the pot drainage open, " +
      "and move the plant to bright indirect light.",
  },
  {
    keys: ["brown", "tips", "edge", "crispy", "burn"],
    title: "Brown or crispy tips",
    advice:
      "Brown tips usually indicate low humidity, irregular watering, fertilizer burn or harsh direct sun. " +
      "Trim only the dry portion, water deeply when soil is dry, and avoid strong afternoon sunlight for indoor plants.",
  },
  {
    keys: ["spot", "spots", "black", "fungal", "blight", "lesion"],
    title: "Leaf spots",
    advice:
      "Leaf spots may be fungal or bacterial, especially when leaves stay wet. Remove badly affected leaves, " +
      "keep air circulation good, water near the soil instead of on leaves, and isolate the plant for a few days.",
  },
  {
    keys: ["droop", "drooping", "wilting", "wilt", "soft"],
    title: "Drooping plant",
    advice:
      "Drooping can happen from both underwatering and overwatering. Feel the soil first: if it is dry, water slowly; " +
      "if it is soggy, stop watering and improve drainage.",
  },
  {
    keys: ["pest", "bugs", "insect", "mealy", "aphid", "whitefly", "mites"],
    title: "Pest problem",
    advice:
      "For common pests, isolate the plant, wipe leaves with a damp cloth, and spray mild neem-oil solution in the evening. " +
      "Repeat weekly until pests reduce.",
  },
];

const CATEGORY_HINTS: Record<string, string[]> = {
  indoor: ["indoor", "room", "bedroom", "office", "desk", "home", "inside"],
  outdoor: ["outdoor", "balcony", "garden", "terrace", "outside", "sunny"],
  flowering: ["flower", "flowers", "flowering", "colour", "color", "decorative"],
  herb: ["herb", "kitchen", "cooking", "mint", "curry", "basil"],
  succulent: ["succulent", "cactus", "low water", "less water"],
  medicinal: ["medicinal", "medicine", "health", "ayurvedic", "tulsi", "aloe"],
  premium: ["premium", "gift", "bonsai", "luxury"],
};

const BENEFIT_HINTS: Record<string, string[]> = {
  beginner: ["beginner", "easy", "low maintenance", "low-maintenance", "new", "first"],
  air: ["air", "oxygen", "purify", "purifier", "pollution"],
  gift: ["gift", "present", "birthday", "anniversary"],
  budget: ["cheap", "budget", "affordable", "low price", "under", "below", "less than"],
};

const SUGGESTION_BANK = {
  start: [
    "Suggest beginner plants",
    "Plants under 60000",
    "How often to water Snake Plant?",
    "Why are leaves turning yellow?",
  ],
  care: ["Tell me sunlight need", "What soil is best?", "Fertilizer tips", "Show similar plants"],
  shop: ["Add best indoor plant", "Show flowering plants", "Checkout help", "Payment options"],
  disease: ["Leaf has brown tips", "Leaf has black spots", "Upload disease image", "Neem oil treatment"],
};

function formatRp(value: number | string): string {
  return `Rp${Number(value || 0).toLocaleString("id-ID")}`;
}

function normalise(text: string): string {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9.,₹\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text: string): string[] {
  return normalise(text)
    .split(" ")
    .filter((t) => t && !STOP_WORDS.has(t));
}

function parseMoneyToken(numStr: string, suffix?: string): number | null {
  const digits = numStr.replace(/[.,]/g, "");
  const base = parseInt(digits, 10);
  if (Number.isNaN(base) || base <= 0) return null;
  if (suffix && /^(k|rb|ribu)$/i.test(suffix)) {
    return base * 1000;
  }
  return base;
}

function moneyLimit(text: string): number | null {
  let match = text.match(/(?:under|below|less than|upto|up to|within|budget|dibawah|di bawah|rp\.?|idr)\s*(\d[\d.,]*)\s*(k|rb|ribu)?/i);
  if (!match) {
    match = text.match(/(\d[\d.,]*)\s*(k|rb|ribu)?\s*(?:budget|rupiah|rp\.?|idr)/i);
  }
  return match ? parseMoneyToken(match[1], match[2]) : null;
}

function plantLookup(plants: ChatPlantDict[], plantId?: number): ChatPlantDict | undefined {
  if (!plantId) return undefined;
  return plants.find((p) => Number(p.id) === Number(plantId));
}

function similarityRatio(a: string, b: string): number {
  if (!a.length && !b.length) return 1;
  if (!a.length || !b.length) return 0;
  if (a === b) return 1;
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  const lcs = dp[a.length][b.length];
  return (2 * lcs) / (a.length + b.length);
}

function findPlantMentions(message: string, plants: ChatPlantDict[]): ChatPlantDict[] {
  const text = normalise(message);
  const compact = text.replace(/\s+/g, "");
  const found: ChatPlantDict[] = [];

  for (const plant of plants) {
    const name = normalise(plant.name);
    if (!name) continue;
    if (text.includes(name) || compact.includes(name.replace(/\s+/g, ""))) {
      found.push(plant);
    }
  }

  if (found.length > 0) return found;

  const words = tokens(message);
  if (words.length === 0) return [];

  const candidates: Array<{ score: number; plant: ChatPlantDict }> = [];
  for (const plant of plants) {
    const name = normalise(plant.name);
    const nameWords = name.split(" ");
    let score = similarityRatio(text, name);
    for (const word of words) {
      score = Math.max(score, similarityRatio(word, name));
      for (const n of nameWords) {
        score = Math.max(score, similarityRatio(word, n));
      }
    }
    if (score >= 0.72) {
      candidates.push({ score, plant });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 2).map((c) => c.plant);
}

function categoryFromMessage(text: string): string | null {
  const normal = normalise(text);
  for (const [category, hints] of Object.entries(CATEGORY_HINTS)) {
    if (hints.some((hint) => normal.includes(hint))) {
      return category;
    }
  }
  return null;
}

function matchesHint(text: string, hintGroup: string[]): boolean {
  const normal = normalise(text);
  return hintGroup.some((hint) => normal.includes(hint));
}

function scorePlant(plant: ChatPlantDict, message: string, budget: number | null, category: string | null): number {
  const text = normalise(message);
  let score = 0;
  const searchable = normalise(
    [
      plant.name,
      plant.category,
      plant.benefits,
      plant.description,
      plant.difficulty,
      plant.sunlight,
      plant.water,
      plant.soil,
      plant.size,
    ].join(" ")
  );

  for (const token of tokens(text)) {
    if (searchable.includes(token)) {
      score += 2;
    }
  }
  if (category && plant.category.toLowerCase().includes(category)) {
    score += 8;
  }
  if (budget && Number(plant.price) <= budget) {
    score += 8;
  }
  if (matchesHint(text, BENEFIT_HINTS.beginner)) {
    if (plant.difficulty.toLowerCase().includes("easy") || plant.description.toLowerCase().includes("low")) {
      score += 7;
    }
  }
  if (matchesHint(text, BENEFIT_HINTS.air)) {
    if (plant.benefits.toLowerCase().includes("air") || plant.benefits.toLowerCase().includes("oxygen")) {
      score += 7;
    }
  }
  if (matchesHint(text, BENEFIT_HINTS.gift)) {
    if (["premium", "flowering", "indoor"].includes(plant.category.toLowerCase())) {
      score += 5;
    }
  }
  if (Number(plant.stock) > 0) {
    score += 1;
  }
  return score;
}

function recommend(plants: ChatPlantDict[], message: string, limit = 4): ChatPlantDict[] {
  const budget = moneyLimit(message);
  const category = categoryFromMessage(message);
  const scored = plants
    .map((plant) => ({ score: scorePlant(plant, message, budget, category), plant }))
    .filter((item) => item.score > 0);

  if (scored.length === 0) {
    const defaultNames = new Set(["Money Plant", "Snake Plant", "Aloe Vera", "Jade Plant"]);
    const defaults = plants.filter((p) => defaultNames.has(p.name));
    return (defaults.length > 0 ? defaults : plants).slice(0, limit);
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return Number(a.plant.price) - Number(b.plant.price);
  });
  return scored.slice(0, limit).map((item) => item.plant);
}

function plantCard(plant: ChatPlantDict): ChatCard {
  return {
    id: plant.id,
    name: plant.name,
    price: plant.price,
    stock: plant.stock ?? 0,
    emoji: plant.emoji || "🌿",
    category: plant.category || "Plant",
    subtitle: `${plant.difficulty || "Easy"} care • ${plant.sunlight || "Indirect light"}`,
    url: `/plant/${plant.id}`,
    image_url: plant.image_url,
  };
}

function careReply(plant: ChatPlantDict, message: string): string {
  const text = normalise(message);
  const name = plant.name;
  if (["water", "watering", "drink"].some((w) => text.includes(w))) {
    return `For ${name}, watering guidance: ${plant.water}. Before watering, touch the top soil; water only if it feels dry.`;
  }
  if (["sun", "light", "sunlight", "shade"].some((w) => text.includes(w))) {
    return `For ${name}, light requirement: ${plant.sunlight}. Avoid sudden harsh sunlight if it is mainly an indoor plant.`;
  }
  if (["soil", "pot", "mix", "repot"].some((w) => text.includes(w))) {
    return `For ${name}, soil requirement: ${plant.soil}. Use a pot with drainage holes so roots do not stay waterlogged.`;
  }
  if (["fertilizer", "fertiliser", "compost", "feed"].some((w) => text.includes(w))) {
    return `For ${name}, fertilizer guidance: ${plant.fertilizer}. Do not over-fertilize during extreme heat or immediately after repotting.`;
  }
  if (["price", "cost", "rate", "stock", "available", "harga"].some((w) => text.includes(w))) {
    return `${name} is available at ${formatRp(plant.price)} and current stock is ${plant.stock ?? 0}. It is listed under ${plant.category || "Plants"}.`;
  }
  return (
    `${name} is a ${plant.difficulty || "Easy"} care plant. ${plant.description} ` +
    `Care summary: ${plant.sunlight}; ${plant.water}; soil: ${plant.soil}; fertilizer: ${plant.fertilizer}. ` +
    `Price: ${formatRp(plant.price)}.`
  );
}

function diseaseReply(message: string): [string, string[]] {
  const text = normalise(message);
  const matched = SYMPTOM_KNOWLEDGE.filter((item) => item.keys.some((key) => text.includes(key)));
  if (matched.length > 0) {
    const item = matched[0];
    return [
      `Possible issue: ${item.title}. ${item.advice} For more accurate result, open Disease Check and upload a clear leaf photo.`,
      SUGGESTION_BANK.disease,
    ];
  }
  return [
    "Tell me the visible symptom like yellow leaves, brown tips, black spots, drooping, pests or soft roots. " +
      "You can also use Disease Check to upload a clear leaf photo for image-based analysis.",
    SUGGESTION_BANK.disease,
  ];
}

function compareReply(plants: ChatPlantDict[]): string {
  const [a, b] = plants;
  return (
    `Comparison: ${a.name} is priced at ${formatRp(a.price)}, needs ${a.sunlight} and ${a.water}. ` +
    `${b.name} is priced at ${formatRp(b.price)}, needs ${b.sunlight} and ${b.water}. ` +
    `Choose ${a.name} if you prefer ${a.benefits.toLowerCase()}; choose ${b.name} if you prefer ${b.benefits.toLowerCase()}.`
  );
}

export function generateChatResponse(
  message: string,
  plants: ChatPlantDict[],
  context: ChatContext = {}
): ChatResponse {
  const ctx: ChatContext = { ...context };
  const raw = message || "";
  const text = normalise(raw);
  let reply = "";
  let cards: ChatCard[] = [];
  let suggestions: string[] = SUGGESTION_BANK.start;
  let intent = "general";

  if (!text) {
    return {
      reply: "Please type or speak your question. I can suggest plants, explain care, help with disease symptoms, cart and checkout.",
      speak: "Please type or speak your question.",
      intent: "empty",
      suggestions: SUGGESTION_BANK.start,
      cards: [],
      context: ctx,
    };
  }

  const plantMentions = findPlantMentions(raw, plants);
  const previousPlant = plantLookup(plants, ctx.last_plant_id);
  const careFollowUp =
    previousPlant &&
    ["water", "sun", "light", "soil", "fertilizer", "price", "cost", "stock", "care", "about it", "this plant"].some(
      (w) => text.includes(w)
    );

  const words = text.split(" ");
  if (["hi", "hello", "hey", "namaste"].some((g) => words.includes(g))) {
    intent = "greeting";
    reply =
      "Hello! I am your interactive plant assistant. You can ask things like: " +
      "best plant for beginners, plants under 60000, how to care for Snake Plant, why leaves are yellow, or help me checkout.";
    suggestions = SUGGESTION_BANK.start;
  } else if (["payment", "razorpay", "upi", "card", "online pay", "cod", "cash"].some((w) => text.includes(w))) {
    intent = "payment";
    reply =
      "Payment support: Cash on Delivery works directly in this project. Razorpay online payment is already payment-ready; " +
      "add your Razorpay Key ID and Key Secret in the environment variables, then restart the server. The backend creates an order and verifies the payment signature.";
    suggestions = ["How to checkout?", "Show cart help", "Razorpay setup", "Suggest plants under 100000"];
  } else if (["cart", "checkout", "order", "delivery", "shipping", "address"].some((w) => text.includes(w))) {
    intent = "order_help";
    reply =
      "Ordering flow: open Plants, click Add to Cart, review quantities in Cart, then go to Checkout. " +
      "Orders below Rp200.000 show a Rp15.000 delivery fee, while orders of Rp200.000 or more get free delivery in the demo.";
    suggestions = ["Show beginner plants", "Payment options", "Plants under 100000", "Open checkout"];
  } else if (
    ["disease", "sick", "infection", "yellow", "brown", "spots", "spot", "pest", "wilting", "drooping", "fungal", "leaf problem"].some(
      (w) => text.includes(w)
    )
  ) {
    intent = "disease";
    [reply, suggestions] = diseaseReply(raw);
    if (plantMentions.length > 0) {
      ctx.last_plant_id = plantMentions[0].id;
    }
  } else if ((text.includes("compare") || ` ${text} `.includes(" vs ") || text.includes(" versus ")) && plantMentions.length >= 2) {
    intent = "compare";
    reply = compareReply(plantMentions);
    ctx.last_plant_id = plantMentions[0].id;
    cards = plantMentions.slice(0, 2).map(plantCard);
    suggestions = ["Which is easier?", "Add one to cart", "Show similar plants", "Care tips"];
  } else if (plantMentions.length > 0 || careFollowUp) {
    intent = "plant_care";
    const plant = plantMentions[0] || previousPlant!;
    ctx.last_plant_id = plant.id;
    reply = careReply(plant, raw);
    cards = [plantCard(plant)];
    suggestions = SUGGESTION_BANK.care;
  } else if (
    [
      "recommend", "suggest", "which", "show", "available", "list", "under", "below",
      "budget", "beginner", "indoor", "outdoor", "flower", "herb", "succulent", "medicinal", "gift", "air",
    ].some((w) => text.includes(w))
  ) {
    intent = "recommendation";
    const recommended = recommend(plants, raw, 4);
    cards = recommended.map(plantCard);
    if (recommended.length > 0) {
      ctx.last_plant_id = recommended[0].id;
    }
    const budget = moneyLimit(raw);
    const category = categoryFromMessage(raw);
    const introBits: string[] = [];
    if (category) introBits.push(`${category} plants`);
    if (budget) introBits.push(`under ${formatRp(budget)}`);
    const intro = introBits.length > 0 ? introBits.join(" and ") : "good matching plants";
    const names = recommended.slice(0, 4).map((p) => p.name).join(", ");
    reply = `Here are ${intro}: ${names}. You can view details or add any plant to cart directly from the cards below.`;
    suggestions = SUGGESTION_BANK.shop;
  } else if (["reminder", "schedule", "notify", "watering time"].some((w) => text.includes(w))) {
    intent = "reminder";
    reply =
      "For watering reminders, open the Watering Reminder page, choose plant name and date, and save it. " +
      "For a demo, browser localStorage reminders are simple and reliable; for production, connect user login and database notifications.";
    suggestions = ["Snake Plant watering", "Aloe Vera care", "Show reminder page", "Beginner plants"];
  } else if (["admin", "dashboard", "login", "stock", "add plant", "delete plant"].some((w) => text.includes(w))) {
    intent = "admin_help";
    reply =
      "Admin panel is available from the top navigation button. Login with admin/admin123 for demo, then you can add, edit, delete plants and view recent orders and plant requests.";
    suggestions = ["How to add plant?", "Stock update", "Show orders", "Back to shop"];
  } else {
    const recommended = recommend(plants, raw, 3);
    cards = recommended.map(plantCard);
    reply =
      "I understood that you need plant-shop help. I can answer about plant care, disease symptoms, recommendations, cart, payment and admin. " +
      "Based on your message, these plants may be relevant. You can also ask a clearer follow-up, for example: 'best indoor plant for low light'.";
    suggestions = ["Best indoor plant", "Low water plants", "Plant disease help", "Checkout help"];
  }

  return {
    reply,
    speak: reply.slice(0, 220),
    intent,
    suggestions,
    cards,
    context: ctx,
  };
}
