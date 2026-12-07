export interface Plant {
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
  image_emoji: string;
  image_url?: string;
  created_at: Date;
}

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  line_total: number;
  emoji: string;
}

export interface Order {
  id: number;
  order_no: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  items_json: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: string;
  payment_status: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  created_at: Date;
}

export interface PlantRequest {
  id: number;
  name: string;
  phone: string;
  plant_name: string;
  message: string;
  created_at: Date;
}

const RAW_PLANT_DATA: Array<[
  string, string, number, number, string, string, string, string, string, string, string, string, string
]> = [
  ["Areca Palm", "Indoor", 100000, 18, "Bright indirect light", "Water when top soil feels dry", "Well-drained loamy soil", "Liquid fertilizer once a month", "Purifies air and adds a tropical look", "A graceful indoor palm suitable for homes, offices and balconies. It improves visual freshness and is beginner friendly.", "Easy", "Medium", "🌴"],
  ["Money Plant", "Indoor", 40000, 35, "Low to bright indirect light", "Water once in 5 to 7 days", "Regular potting mix", "Organic compost monthly", "Popular air-purifying and decorative plant", "Money Plant is one of the easiest indoor plants. It grows well in soil and water and is ideal for desks and living rooms.", "Very Easy", "Small", "🪴"],
  ["Snake Plant", "Indoor", 70000, 28, "Low to bright indirect light", "Water once in 10 to 14 days", "Sandy well-draining soil", "Mild fertilizer every 2 months", "Releases oxygen and needs low maintenance", "A strong architectural plant that survives neglect and is perfect for bedrooms and offices.", "Very Easy", "Medium", "🌵"],
  ["Peace Lily", "Flowering", 90000, 16, "Medium indirect light", "Keep soil slightly moist", "Rich moist potting soil", "Balanced fertilizer monthly", "Elegant white flowers and air purification", "Peace Lily brings a calm elegant look indoors with glossy leaves and white blooms.", "Medium", "Medium", "🌸"],
  ["Aloe Vera", "Medicinal", 50000, 30, "Bright light or morning sun", "Water once in 12 to 15 days", "Cactus or sandy soil", "Very light fertilizer", "Useful gel for skin care and home remedies", "Aloe Vera is a hardy medicinal succulent with thick useful leaves and very low water requirement.", "Very Easy", "Small", "🌱"],
  ["Tulsi Holy Basil", "Medicinal", 20000, 42, "4 to 6 hours sunlight", "Water daily in summer", "Fertile garden soil", "Organic compost every month", "Medicinal, spiritual and aromatic value", "Tulsi is a traditional Indian medicinal plant suitable for balconies and terraces.", "Easy", "Small", "🌿"],
  ["Jade Plant", "Succulent", 60000, 25, "Bright indirect light", "Water once in 10 days", "Fast-draining succulent mix", "Low nitrogen fertilizer", "Symbol of prosperity and easy decor", "A compact succulent with thick glossy leaves. It is perfect for tabletops and sunny windows.", "Easy", "Small", "🪴"],
  ["Rubber Plant", "Indoor", 120000, 14, "Bright indirect light", "Water once a week", "Well-aerated potting mix", "Fertilizer every 4 weeks", "Bold glossy leaves and air purification", "Rubber Plant is a premium indoor foliage plant that gives a stylish modern look to interiors.", "Medium", "Large", "🌳"],
  ["Spider Plant", "Indoor", 60000, 22, "Moderate indirect light", "Water weekly", "Loose potting soil", "Fertilizer twice a month in growing season", "Safe-looking hanging plant with air benefits", "Spider Plant produces baby plantlets and looks beautiful in hanging pots.", "Easy", "Small", "🌿"],
  ["ZZ Plant", "Indoor", 110000, 19, "Low to medium light", "Water every 2 weeks", "Well-draining soil", "Slow-release fertilizer", "Excellent for low-light rooms", "ZZ Plant is a glossy, premium and drought-tolerant plant suitable for beginners.", "Very Easy", "Medium", "🌱"],
  ["Lucky Bamboo", "Indoor", 50000, 40, "Filtered indoor light", "Change water weekly", "Water or pebbles", "Liquid feed once a month", "Feng shui plant for positivity", "Lucky Bamboo is easy to keep in water and makes a neat gift plant.", "Very Easy", "Small", "🎋"],
  ["Monstera Deliciosa", "Indoor", 180000, 10, "Bright indirect light", "Water when top inch is dry", "Peat-based airy soil", "Monthly fertilizer", "Premium decor plant with split leaves", "A statement plant known for large split leaves, ideal for stylish interiors.", "Medium", "Large", "🍃"],
  ["Bougainvillea", "Outdoor", 80000, 18, "Full sunlight", "Water deeply but less often", "Sandy garden soil", "Low nitrogen fertilizer", "Bright colorful outdoor flowering plant", "Bougainvillea is perfect for gardens, terraces and sunny balconies with vibrant flowers.", "Medium", "Large", "🌺"],
  ["Hibiscus", "Flowering", 70000, 20, "Full to partial sun", "Water regularly", "Nutrient-rich garden soil", "Flower booster every month", "Large colorful flowers", "Hibiscus adds bright flowers and is a popular choice for home gardens.", "Medium", "Medium", "🌺"],
  ["Rose Plant", "Flowering", 60000, 24, "5 to 6 hours sunlight", "Water daily in hot weather", "Fertile well-drained soil", "Rose fertilizer monthly", "Classic fragrant flowers", "A beautiful flowering plant for garden beds and balcony pots.", "Medium", "Medium", "🌹"],
  ["Marigold", "Flowering", 18000, 50, "Full sun", "Water moderately", "Garden soil with compost", "Organic compost", "Bright seasonal flowers and pest control", "Marigold is affordable, colorful and useful for gardens and festive decoration.", "Easy", "Small", "🌼"],
  ["Curry Leaf Plant", "Herb", 40000, 32, "Full to partial sunlight", "Water when soil dries", "Fertile garden soil", "Compost monthly", "Fresh leaves for cooking", "A useful kitchen garden plant for Indian homes with aromatic leaves.", "Easy", "Medium", "🌿"],
  ["Mint Plant", "Herb", 15000, 45, "Morning sun or partial shade", "Keep soil moist", "Rich moist soil", "Organic compost", "Fresh herb for drinks and cooking", "Mint grows quickly and is perfect for kitchen gardens and balcony planters.", "Easy", "Small", "🌿"],
  ["Lavender", "Herb", 80000, 15, "Full sun", "Water when dry", "Sandy alkaline soil", "Light fertilizer", "Aromatic and calming fragrance", "Lavender is a fragrant plant suitable for sunny balconies and outdoor pots.", "Medium", "Small", "💜"],
  ["Cactus Mix", "Succulent", 40000, 34, "Bright light", "Water once in 15 to 20 days", "Cactus soil", "Minimal fertilizer", "Low-maintenance decorative plant", "A compact cactus collection for desks and windows. Ideal for low water care.", "Very Easy", "Small", "🌵"],
  ["Calathea", "Indoor", 140000, 12, "Medium indirect light", "Keep evenly moist", "Rich airy soil", "Diluted fertilizer monthly", "Attractive patterned leaves", "Calathea has beautiful leaf patterns and gives a premium indoor aesthetic.", "Medium", "Medium", "🍂"],
  ["Fern", "Indoor", 60000, 21, "Shade or indirect light", "Keep moist", "Moist organic soil", "Light fertilizer", "Soft lush green foliage", "Fern is ideal for shaded corners and gives a fresh forest-like feel.", "Medium", "Small", "🌿"],
  ["Orchid", "Flowering", 200000, 8, "Bright filtered light", "Water weekly", "Orchid bark mix", "Orchid fertilizer", "Premium long-lasting flowers", "Orchid is a premium flowering plant for gifting and elegant indoor decoration.", "Advanced", "Small", "🌷"],
  ["Bonsai Ficus", "Premium", 260000, 7, "Bright indirect light", "Water when top soil dries", "Bonsai soil mix", "Bonsai fertilizer monthly", "Premium decorative miniature tree", "A beautiful bonsai plant that gives a professional and artistic look to any space.", "Medium", "Small", "🌳"],
];

// In-memory data store (replaces SQLite / Flask-SQLAlchemy)
let nextPlantId = 1;
let nextOrderId = 1;
let nextRequestId = 1;

const PLANT_IMAGES: Record<string, string> = {
  "Areca Palm": "/src/assets/images/areca_palm_product_1795880241093.jpg",
  "Money Plant": "/src/assets/images/money_plant_product_1795880717486.jpg",
  "Snake Plant": "/src/assets/images/snake_plant_product_1795880835961.jpg",
  "Peace Lily": "/src/assets/images/peace_lily_product_1795880973859.jpg",
  "Aloe Vera": "/src/assets/images/aloe_vera_product_1795880974366.jpg",
  "Tulsi Holy Basil": "/src/assets/images/tulsi_basil_product_1795880975228.jpg",
  "Jade Plant": "/src/assets/images/jade_plant_product_1795880975886.jpg",
  "Rubber Plant": "/src/assets/images/rubber_plant_product_1795880976146.jpg",
  "Spider Plant": "/src/assets/images/spider_plant_product_1795881270641.jpg",
  "ZZ Plant": "/src/assets/images/zz_plant_product_1795881271068.jpg",
  "Lucky Bamboo": "/src/assets/images/lucky_bamboo_product_1795881272197.jpg",
  "Monstera Deliciosa": "/src/assets/images/monstera_deliciosa_product_1795880976707.jpg",
  "Bougainvillea": "/src/assets/images/bougainvillea_product_1795881274350.jpg",
  "Hibiscus": "/src/assets/images/hibiscus_product_1795881272915.jpg",
  "Rose Plant": "/src/assets/images/rose_plant_product_1795881274112.jpg",
  "Marigold": "/src/assets/images/marigold_product_1795881668895.jpg",
  "Curry Leaf Plant": "/src/assets/images/curry_leaf_product_1795881522102.jpg",
  "Mint Plant": "/src/assets/images/mint_plant_product_1795881670495.jpg",
  "Lavender": "/src/assets/images/lavender_product_1795881523497.jpg",
  "Cactus Mix": "/src/assets/images/cactus_mix_product_1795881520483.jpg",
  "Calathea": "/src/assets/images/calathea_product_1795881521626.jpg",
  "Fern": "/src/assets/images/fern_product_1795881523712.jpg",
  "Orchid": "/src/assets/images/orchid_product_1795881670199.jpg",
  "Bonsai Ficus": "/src/assets/images/bonsai_ficus_product_1795881521231.jpg",
};

export const plantsStore: Plant[] = RAW_PLANT_DATA.map((p) => ({
  id: nextPlantId++,
  name: p[0],
  category: p[1],
  price: p[2],
  stock: p[3],
  sunlight: p[4],
  water: p[5],
  soil: p[6],
  fertilizer: p[7],
  benefits: p[8],
  description: p[9],
  difficulty: p[10],
  size: p[11],
  image_emoji: p[12],
  image_url: PLANT_IMAGES[p[0]],
  created_at: new Date(),
}));

export const ordersStore: Order[] = [];
export const plantRequestsStore: PlantRequest[] = [];

export function getNextPlantId(): number {
  return nextPlantId++;
}

export function getNextOrderId(): number {
  return nextOrderId++;
}

export function getNextRequestId(): number {
  return nextRequestId++;
}

export function getDistinctCategories(): string[] {
  const seen = new Set<string>();
  for (const p of plantsStore) {
    seen.add(p.category);
  }
  return Array.from(seen);
}
