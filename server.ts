import "dotenv/config";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import express, { NextFunction, Request, Response } from "express";
import session from "express-session";
import multer from "multer";
import { fileURLToPath } from "url";

import { generateChatResponse, ChatContext, ChatPlantDict } from "./src/chatbot.js";
import { predictLeafDisease } from "./src/diseaseModel.js";
import {
  getDistinctCategories,
  getNextOrderId,
  getNextPlantId,
  getNextRequestId,
  Order,
  OrderItem,
  ordersStore,
  Plant,
  plantRequestsStore,
  plantsStore,
} from "./src/data.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_DIR = fs.existsSync(path.join(__dirname, "views")) ? __dirname : process.cwd();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = "0.0.0.0";

declare module "express-session" {
  interface SessionData {
    admin_logged_in?: boolean;
    chat_context?: ChatContext;
    pending_razorpay_order_id?: string;
    flashes?: Array<{ category: string; message: string }>;
  }
}

app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(BASE_DIR, "views"));
app.locals.formatRupiah = (amount: number | string) =>
  `Rp${Number(amount || 0).toLocaleString("id-ID")}`;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/static", express.static(path.join(BASE_DIR, "static")));
app.use("/src/assets", express.static(path.join(BASE_DIR, "src", "assets")));

app.use(
  session({
    secret: process.env.SECRET_KEY || "change-this-secret-key-for-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

function addFlash(req: Request, message: string, category = "info") {
  if (!req.session.flashes) {
    req.session.flashes = [];
  }
  req.session.flashes.push({ category, message });
}

app.use((req: Request, res: Response, next: NextFunction) => {
  res.locals.adminLoggedIn = Boolean(req.session?.admin_logged_in);
  res.locals.flashes = req.session?.flashes || [];
  if (req.session) {
    req.session.flashes = [];
  }
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function adminRequired(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.admin_logged_in) {
    addFlash(req, "Please login to access admin dashboard.", "warning");
    return res.redirect("/admin/login");
  }
  next();
}

function getCartItemsFromRequest(req: Request): { items: OrderItem[]; subtotal: number } {
  const rawItems = req.body?.items ?? "[]";
  let itemList: Array<{ id?: number | string; quantity?: number | string }> = [];
  if (Array.isArray(rawItems)) {
    itemList = rawItems;
  } else if (typeof rawItems === "string") {
    try {
      itemList = JSON.parse(rawItems || "[]");
    } catch {
      itemList = [];
    }
  }

  const cleanItems: OrderItem[] = [];
  let subtotal = 0;

  for (const item of itemList) {
    const plantId = Number(item?.id || 0);
    let qty = Math.max(1, Number.parseInt(String(item?.quantity ?? 1), 10) || 1);
    const plant = plantsStore.find((p) => p.id === plantId);
    if (!plant) continue;
    qty = Math.min(qty, plant.stock);
    if (qty <= 0) continue;
    const lineTotal = plant.price * qty;
    subtotal += lineTotal;
    cleanItems.push({
      id: plant.id,
      name: plant.name,
      price: plant.price,
      quantity: qty,
      line_total: lineTotal,
      emoji: plant.image_emoji,
    });
  }

  return { items: cleanItems, subtotal };
}

function plantToChatDict(plant: Plant): ChatPlantDict {
  return {
    id: plant.id,
    name: plant.name,
    category: plant.category,
    price: plant.price,
    stock: plant.stock,
    sunlight: plant.sunlight,
    water: plant.water,
    soil: plant.soil,
    fertilizer: plant.fertilizer,
    benefits: plant.benefits,
    description: plant.description,
    difficulty: plant.difficulty,
    size: plant.size,
    emoji: plant.image_emoji,
    image_url: plant.image_url,
  };
}

// -------------------------
// Public Routes
// -------------------------

app.get("/", (_req, res) => {
  const featured = [...plantsStore].sort((a, b) => a.id - b.id).slice(0, 8);
  const categories = getDistinctCategories();
  res.render("index", { title: "Home | Akshaya AI Plant Shop", plants: featured, categories });
});

app.get("/plants", (req, res) => {
  const query = String(req.query.q || "").trim();
  const category = String(req.query.category || "").trim();
  const priceRange = String(req.query.price || "").trim();
  const sort = String(req.query.sort || "name").trim();

  let filtered = [...plantsStore];
  if (query) {
    const qLower = query.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(qLower) ||
        p.benefits.toLowerCase().includes(qLower) ||
        p.category.toLowerCase().includes(qLower) ||
        p.description.toLowerCase().includes(qLower)
    );
  }
  if (category) {
    const catLower = category.toLowerCase();
    filtered = filtered.filter((p) => p.category.toLowerCase() === catLower);
  }
  if (priceRange === "under50000" || priceRange === "under200") {
    filtered = filtered.filter((p) => p.price < 50000);
  } else if (priceRange === "50000-100000" || priceRange === "200-500") {
    filtered = filtered.filter((p) => p.price >= 50000 && p.price <= 100000);
  } else if (priceRange === "above100000" || priceRange === "above500") {
    filtered = filtered.filter((p) => p.price > 100000);
  }

  if (priceRange === "low" || sort === "low") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (priceRange === "high" || sort === "high") {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sort === "name_desc") {
    filtered.sort((a, b) => b.name.localeCompare(a.name));
  } else {
    filtered.sort((a, b) => a.name.localeCompare(b.name));
  }

  const categories = getDistinctCategories();
  res.render("plants", {
    title: "Shop Plants | Akshaya AI Plant Shop",
    plants: filtered,
    categories,
    query,
    selected_category: category,
    price_range: priceRange,
    sort,
  });
});

app.get("/plant/:id", (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const plant = plantsStore.find((p) => p.id === id);
  if (!plant) {
    return res.status(404).send("Plant not found");
  }
  const related = plantsStore.filter((p) => p.category === plant.category && p.id !== plant.id).slice(0, 4);
  res.render("plant_details", {
    title: `${plant.name} | Akshaya AI Plant Shop`,
    plant,
    related,
  });
});

app.get("/cart", (_req, res) => {
  res.render("cart", { title: "Cart | Akshaya AI Plant Shop" });
});

app.get("/checkout", (_req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  res.render("checkout", {
    title: "Checkout | Akshaya AI Plant Shop",
    razorpay_key_id: keyId,
  });
});

app.get("/care-tips", (_req, res) => {
  res.render("care_tips", { title: "Plant Care Tips | Akshaya AI Plant Shop" });
});

app.get("/disease", (_req, res) => {
  res.render("disease", { title: "Disease Check | Akshaya AI Plant Shop" });
});

app.get("/reminders", (_req, res) => {
  res.render("reminders", { title: "Plant Reminders | Akshaya AI Plant Shop" });
});

app.get("/request-plant", (_req, res) => {
  res.render("request_plant", { title: "Request Plant | Akshaya AI Plant Shop" });
});

app.post("/request-plant", (req, res) => {
  const name = String(req.body.name || "").trim();
  const phone = String(req.body.phone || "").trim();
  const plant_name = String(req.body.plant_name || "").trim();
  const message = String(req.body.message || "").trim();

  if (!name || !phone || !plant_name) {
    addFlash(req, "Please fill name, phone and plant name.", "danger");
    return res.render("request_plant", { title: "Request Plant | Akshaya AI Plant Shop" });
  }

  plantRequestsStore.push({
    id: getNextRequestId(),
    name,
    phone,
    plant_name,
    message,
    created_at: new Date(),
  });
  addFlash(req, "Plant request submitted successfully. We will contact you soon.", "success");
  res.redirect("/request-plant");
});

app.get("/contact", (_req, res) => {
  res.render("contact", { title: "Contact | Akshaya AI Plant Shop" });
});

app.post("/contact", (req, res) => {
  addFlash(req, "Thank you! Your message has been received.", "success");
  res.redirect("/contact");
});

// -------------------------
// API Routes
// -------------------------

app.get("/api/plants", (_req, res) => {
  const plants = [...plantsStore].sort((a, b) => a.name.localeCompare(b.name));
  res.json(
    plants.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      stock: p.stock,
      emoji: p.image_emoji,
      image_url: p.image_url,
      sunlight: p.sunlight,
      water: p.water,
      benefits: p.benefits,
    }))
  );
});

app.post("/api/cart/summary", (req, res) => {
  const { items, subtotal } = getCartItemsFromRequest(req);
  const delivery_fee = subtotal >= 200000 || subtotal === 0 ? 0 : 15000;
  res.json({
    items,
    subtotal,
    delivery_fee,
    total: subtotal + delivery_fee,
  });
});

app.post("/chatbot", (req, res) => {
  const message = String(req.body?.message || "");
  const plants = [...plantsStore]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(plantToChatDict);
  const chatContext = req.session.chat_context || {};
  const result = generateChatResponse(message, plants, chatContext);
  req.session.chat_context = result.context || {};
  res.json(result);
});

app.post("/chatbot/reset", (req, res) => {
  delete req.session.chat_context;
  res.json({ success: true, message: "Chat memory cleared." });
});

app.post("/detect", (req, res) => {
  upload.single("image")(req, res, async (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({
        success: false,
        message: "Image upload failed or exceeded size limit. Please upload a smaller JPG, PNG, or WEBP photo.",
        error: uploadErr instanceof Error ? uploadErr.message : String(uploadErr),
      });
    }

    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      return res.status(400).json({ success: false, message: "Please upload a clear plant leaf image." });
    }

    const ext = path.extname(file.originalname || "").toLowerCase().replace(".", "");
    const allowedExt = ["jpg", "jpeg", "png", "webp"].includes(ext);
    const allowedMime = ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(
      (file.mimetype || "").toLowerCase()
    );
    if (!allowedExt && !allowedMime) {
      return res.status(400).json({ success: false, message: "Only JPG, JPEG, PNG or WEBP images are allowed." });
    }

    try {
      const prediction = await predictLeafDisease(file.buffer);
      return res.json({
        success: true,
        disease: prediction.disease,
        confidence: prediction.confidence,
        advice: prediction.advice,
        mode: prediction.mode,
        filename: file.originalname || "leaf.jpg",
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        message: "Could not analyse this image. Please upload a clear JPG/PNG leaf photo.",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
});

app.post("/api/order", (req, res) => {
  const data = req.body || {};
  const { items, subtotal } = getCartItemsFromRequest(req);
  if (items.length === 0) {
    return res.status(400).json({ success: false, message: "Cart is empty." });
  }

  const required = ["customer_name", "email", "phone", "address", "city", "pincode", "payment_method"];
  const missing = required.filter((field) => !String(data[field] || "").trim());
  if (missing.length > 0) {
    return res.status(400).json({ success: false, message: "Please fill all checkout fields." });
  }

  const delivery_fee = subtotal >= 200000 ? 0 : 15000;
  const total = subtotal + delivery_fee;
  const now = new Date();
  const datePart = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(
    now.getUTCDate()
  ).padStart(2, "0")}`;
  const order_no = `AKS${datePart}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const payment_status =
    data.payment_method === "razorpay" && data.payment_verified ? "Paid" : "Cash on Delivery";

  const order: Order = {
    id: getNextOrderId(),
    order_no,
    customer_name: String(data.customer_name).trim(),
    email: String(data.email).trim(),
    phone: String(data.phone).trim(),
    address: String(data.address).trim(),
    city: String(data.city).trim(),
    pincode: String(data.pincode).trim(),
    items_json: JSON.stringify(items),
    subtotal,
    delivery_fee,
    total,
    payment_method: String(data.payment_method),
    payment_status,
    razorpay_order_id: data.razorpay_order_id || null,
    razorpay_payment_id: data.razorpay_payment_id || null,
    created_at: now,
  };

  ordersStore.push(order);

  for (const item of items) {
    const plant = plantsStore.find((p) => p.id === item.id);
    if (plant) {
      plant.stock = Math.max(0, plant.stock - item.quantity);
    }
  }

  res.json({
    success: true,
    order_no: order.order_no,
    total,
    payment_status: order.payment_status,
  });
});

app.post("/api/payment/create-razorpay-order", async (req, res) => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(400).json({
      success: false,
      message: "Razorpay API Keys are missing. Check your .env file.",
    });
  }

  const { items, subtotal } = getCartItemsFromRequest(req);
  if (items.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Cart is empty.",
    });
  }

  const delivery_fee = subtotal >= 200000 ? 0 : 15000;
  const total = subtotal + delivery_fee;

  try {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: total * 100,
        currency: "IDR",
        payment_capture: 1,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return res.status(400).json({
        success: false,
        message: `Razorpay order creation failed: ${errBody}`,
      });
    }

    const razorOrder = (await response.json()) as { id: string };
    req.session.pending_razorpay_order_id = razorOrder.id;

    return res.json({
      success: true,
      key_id: keyId,
      order_id: razorOrder.id,
      amount: total * 100,
      currency: "IDR",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err instanceof Error ? err.message : "Razorpay request failed",
    });
  }
});

app.post("/api/payment/verify", (req, res) => {
  const data = req.body || {};
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res.status(400).json({ success: false, message: "Payment secret not configured." });
  }

  const orderId = String(data.razorpay_order_id || "");
  const paymentId = String(data.razorpay_payment_id || "");
  const signature = String(data.razorpay_signature || "");

  if (req.session.pending_razorpay_order_id !== orderId) {
    return res.status(400).json({ success: false, message: "Payment order mismatch." });
  }

  const generated = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const sigBuf = Buffer.from(signature, "utf8");
  const genBuf = Buffer.from(generated, "utf8");

  if (sigBuf.length === genBuf.length && crypto.timingSafeEqual(sigBuf, genBuf)) {
    delete req.session.pending_razorpay_order_id;
    return res.json({ success: true, message: "Payment verified successfully." });
  }

  return res.status(400).json({ success: false, message: "Payment verification failed." });
});

// -------------------------
// Admin Routes
// -------------------------

app.get("/admin/login", (_req, res) => {
  res.render("admin_login", { title: "Admin Login | Akshaya AI Plant Shop" });
});

app.post("/admin/login", (req, res) => {
  const username = String(req.body.username || "");
  const password = String(req.body.password || "");
  const adminUser = process.env.ADMIN_USERNAME || "admin";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

  if (username === adminUser && password === adminPassword) {
    req.session.admin_logged_in = true;
    addFlash(req, "Admin login successful.", "success");
    return res.redirect("/admin");
  }

  addFlash(req, "Invalid username or password.", "danger");
  res.redirect("/admin/login");
});

app.get("/admin/logout", (req, res) => {
  delete req.session.admin_logged_in;
  addFlash(req, "Admin logged out.", "success");
  res.redirect("/");
});

app.get("/admin", adminRequired, (_req, res) => {
  const plants = [...plantsStore].sort((a, b) => b.id - a.id);
  const orders = [...ordersStore].sort((a, b) => b.created_at.getTime() - a.created_at.getTime()).slice(0, 10);
  const requests = [...plantRequestsStore]
    .sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
    .slice(0, 10);
  res.render("admin", {
    title: "Admin Dashboard | Akshaya AI Plant Shop",
    plants,
    orders,
    requests,
  });
});

app.get("/admin/plant/new", adminRequired, (_req, res) => {
  res.render("admin_plant_form", {
    title: "Plant Form | Akshaya AI Plant Shop",
    plant: {},
  });
});

app.post("/admin/plant/new", adminRequired, (req, res) => {
  handleSavePlant(req, res);
});

app.get("/admin/plant/:id/edit", adminRequired, (req, res) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const plant = plantsStore.find((p) => p.id === id);
  if (!plant) {
    return res.status(404).send("Plant not found");
  }
  res.render("admin_plant_form", {
    title: "Plant Form | Akshaya AI Plant Shop",
    plant,
  });
});

app.post("/admin/plant/:id/edit", adminRequired, (req, res) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const plant = plantsStore.find((p) => p.id === id);
  if (!plant) {
    return res.status(404).send("Plant not found");
  }
  handleSavePlant(req, res, plant);
});

function handleSavePlant(req: Request, res: Response, existingPlant?: Plant) {
  const name = String(req.body.name || "").trim();
  const category = String(req.body.category || "").trim() || "Indoor";
  const price = Number.parseInt(String(req.body.price || "0"), 10) || 0;
  const stock = Number.parseInt(String(req.body.stock || "0"), 10) || 0;
  const sunlight = String(req.body.sunlight || "").trim();
  const water = String(req.body.water || "").trim();
  const soil = String(req.body.soil || "").trim();
  const fertilizer = String(req.body.fertilizer || "").trim();
  const benefits = String(req.body.benefits || "").trim();
  const description = String(req.body.description || "").trim();
  const difficulty = String(req.body.difficulty || "Easy").trim();
  const size = String(req.body.size || "Medium").trim();
  const image_emoji = String(req.body.image_emoji || "🌿").trim() || "🌿";

  if (!name || !price) {
    addFlash(req, "Plant name and price are required.", "danger");
    return res.render("admin_plant_form", {
      title: "Plant Form | Akshaya AI Plant Shop",
      plant: existingPlant || {
        name,
        category,
        price,
        stock,
        sunlight,
        water,
        soil,
        fertilizer,
        benefits,
        description,
        difficulty,
        size,
        image_emoji,
      },
    });
  }

  if (existingPlant) {
    existingPlant.name = name;
    existingPlant.category = category;
    existingPlant.price = price;
    existingPlant.stock = stock;
    existingPlant.sunlight = sunlight;
    existingPlant.water = water;
    existingPlant.soil = soil;
    existingPlant.fertilizer = fertilizer;
    existingPlant.benefits = benefits;
    existingPlant.description = description;
    existingPlant.difficulty = difficulty;
    existingPlant.size = size;
    existingPlant.image_emoji = image_emoji;
  } else {
    plantsStore.push({
      id: getNextPlantId(),
      name,
      category,
      price,
      stock,
      sunlight,
      water,
      soil,
      fertilizer,
      benefits,
      description,
      difficulty,
      size,
      image_emoji,
      created_at: new Date(),
    });
  }

  addFlash(req, "Plant saved successfully.", "success");
  res.redirect("/admin");
}

app.post("/admin/plant/:id/delete", adminRequired, (req, res) => {
  const id = Number.parseInt(String(req.params.id), 10);
  const idx = plantsStore.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).send("Plant not found");
  }
  plantsStore.splice(idx, 1);
  addFlash(req, "Plant deleted successfully.", "success");
  res.redirect("/admin");
});

if (!process.env.VERCEL) {
  app.listen(PORT, HOST, () => {
    console.log(`Akshaya AI Plant Shop listening on http://${HOST}:${PORT}`);
  });
}

export default app;
