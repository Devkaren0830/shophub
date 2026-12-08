// Carga productos de ejemplo (con imagen) usando la API real.
// Uso:  node scripts/seed-demo.js [ruta-env]   (por defecto .env.production)
// Crea (si no existe) una cuenta de vendedor demo y guarda su contraseña
// generada en .env.seed (ignorado por git).
import "dotenv/config";
import dotenv from "dotenv";
import fs from "fs";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../src/models/user.js";

const envFile = process.argv[2] || ".env.production";
dotenv.config({ path: envFile, override: true });

const API = (process.env.SEED_API || "https://shophub-api-ktxe.onrender.com").replace(/\/$/, "") + "/api";
const EMAIL = "vendedor.demo@shophub.dev";
const seedFile = ".env.seed";

const img = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`;

const PRODUCTS = [
  ["Audífonos Studio Pro", 189000, 25, "Tecnología", "1505740420928-5e560c06d30e"],
  ["Reloj Minimal Blanco", 129000, 18, "Accesorios", "1523275335684-37898b6baf30"],
  ["Zapatillas Running Rojas", 259000, 30, "Calzado", "1542291026-7eec264c27ff"],
  ["Zapatillas Aero Negras", 239000, 22, "Calzado", "1491553895911-0055eca6402d"],
  ["Gafas de Sol Clásicas", 99000, 40, "Accesorios", "1572635196237-14b3f281503f"],
  ["Cámara Instantánea Retro", 349000, 10, "Tecnología", "1526170375885-4d8ecf77b99f"],
  ["Smartwatch Serie 5", 599000, 15, "Tecnología", "1546868871-7041f2a55e12"],
  ["Mochila Urbana Azul", 139000, 35, "Accesorios", "1553062407-98eeb64c6a62"],
  ["Portátil Ultradelgado 15\"", 3299000, 8, "Tecnología", "1496181133206-80ce9b88a853"],
  ["Smartphone Pantalla Total", 1899000, 12, "Tecnología", "1511707171634-5f897ff02aa9"],
  ["Teclado Inalámbrico Slim", 149000, 28, "Tecnología", "1587829741301-dc798b83add3"],
  ["Camiseta Negra Básica", 59000, 60, "Ropa", "1583743814966-8936f5b7be1a"],
  ["Jeans Clásicos Azul", 169000, 45, "Ropa", "1542272604-787c3835535d"],
  ["Chaqueta de Cuero Negra", 459000, 12, "Ropa", "1551028719-00167b16eac5"],
  ["Perfume Noir 100ml", 329000, 20, "Belleza", "1594035910387-fea47794261f"],
  ["Tenis Blancos Urbanos", 219000, 38, "Calzado", "1608231387042-66d1773070a5"],
  ["Bolso Tote Artesanal", 79000, 50, "Accesorios", "1544816155-12df9643f363"],
  ["Bicicleta Urbana Vintage", 1299000, 5, "Deportes", "1485965120184-e220f721d03e"],
  ["Poncho Tejido Crema", 119000, 24, "Ropa", "1434389677669-e08b4cac3105"],
  ["Zapatos de Gamuza Verde", 279000, 16, "Calzado", "1560343090-f0409e92791a"],
];

const getPassword = () => {
  if (fs.existsSync(seedFile)) {
    const m = fs.readFileSync(seedFile, "utf8").match(/SEED_PASSWORD=(.+)/);
    if (m) return m[1].trim();
  }
  const pwd = crypto.randomBytes(9).toString("base64url");
  fs.writeFileSync(seedFile, `SEED_EMAIL=${EMAIL}\nSEED_PASSWORD=${pwd}\n`);
  return pwd;
};

const password = getPassword();

await mongoose.connect(process.env.DATABASE_URL);
const exists = await User.findOne({ email: EMAIL });
if (!exists) {
  await User.create({
    name: "ShopHub Demo",
    phone: "3000000000",
    role: "vendedor",
    email: EMAIL,
    password: await bcrypt.hash(password, 10),
    data: "1",
  });
  console.log("Vendedor demo creado");
}
await mongoose.disconnect();

const login = await fetch(`${API}/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: EMAIL, password }),
});
const loginData = await login.json();
if (!login.ok || !loginData.token) {
  console.error("Login falló:", login.status, loginData.message);
  process.exit(1);
}

const current = await (await fetch(`${API}/getProducts`)).json();
const have = new Set((Array.isArray(current) ? current : []).map((p) => p.name));

let ok = 0;
for (const [name, price, stock, category, id] of PRODUCTS) {
  if (have.has(name)) {
    console.log("= ya existe:", name);
    continue;
  }
  const fd = new FormData();
  fd.append("name", name);
  fd.append("price", String(price));
  fd.append("stock", String(stock));
  fd.append("category", category);
  fd.append("imageUrls", img(id));
  const r = await fetch(`${API}/addProduct`, {
    method: "POST",
    headers: { Authorization: loginData.token },
    body: fd,
  });
  console.log(r.ok ? "+" : "!", r.status, name);
  if (r.ok) ok++;
}
console.log(`Listo: ${ok} productos nuevos`);
