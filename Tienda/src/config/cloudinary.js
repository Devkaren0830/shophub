import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

if (process.env.CLOUDINARY_CLOUD_NAME) {
  // Comprobar la conexión haciendo un "ping" a Cloudinary solo si hay credenciales
  cloudinary.api
    .ping()
    .then(() => {
      console.log("✅ Conexión a Cloudinary establecida correctamente");
    })
    .catch((error) => {
      console.error("❌ Error de conexión con Cloudinary:", error);
    });
} else {
  console.log("⚠️ Credenciales de Cloudinary no configuradas en .env. Se omite conexión.");
}

export default cloudinary;
