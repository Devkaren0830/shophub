import bd_consultas from "../config/db.js";
import pool from "../config/db_conection.js";
import Files from "../utilities/files.js";
import cloudinary from "../config/cloudinary.js";
import fs from "fs";
import { success } from "zod";

// Acepta un enlace o una lista de enlaces y devuelve solo URLs http(s) válidas.
// La columna Products.image es VARCHAR(255), por eso se limita la longitud.
const extractImageUrls = (value) => {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((u) => String(u).trim())
    .filter((u) => /^https?:\/\/\S+$/i.test(u) && u.length <= 255);
};

class ProductController {
  db = new bd_consultas(pool);
  files = new Files();

  addProduct = async (req, res) => {
    try {
      const { name, price, stock } = req.body;
      const category = req.body.category || "General";
      const description = String(req.body.description || "").trim().slice(0, 2000);

      let imagePaths = [];
      if (req.files && req.files.length > 0) {
        // Subir a Cloudinary
        for (const file of req.files) {
          const uploadResult = await cloudinary.uploader.upload(file.path, {
            folder: "tienda/productos",
          });
          imagePaths.push(uploadResult.secure_url);

          // Borrar el archivo local
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
          }
        }
      }

      // Enlaces de imagen (https://...) enviados en lugar de, o además de, archivos
      imagePaths.push(...extractImageUrls(req.body.imageUrls));

      if (imagePaths.length === 0) {
        imagePaths.push("URL_POR_DEFECTO_O_SIN_IMAGEN");
      }

      // Guardamos el producto principal y obtenemos el ID generado
      const productResult = await this.db.save("Products", {
        name,
        price,
        stock,
        category,
        description,
        image: imagePaths[0],
        id_user: req.user.id,
      });

      const productId = productResult.insertId;

      // Guardamos cada una de las imágenes en la nueva tabla product_images
      for (const url of imagePaths) {
        await this.db.save("ProductImages", {
          product_id: productId,
          url: url,
          id_user: req.user.id,
        });
      }

      res.status(201).json({
        message: "Product added successfully",
        productId,
        images: imagePaths,
      });
    } catch (error) {
      console.error("Error adding product:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  getProducts = async (req, res) => {
    try {
      // Obtenemos todos los productos
      const products = await this.db.getAll("Products");

      if (products.length === 0) {
        return res.status(200).json([]);
      }

      // Unidades vendidas por producto (los pedidos cancelados no cuentan)
      const salesRows = await this.db.query(
        `SELECT oi.product_id, COALESCE(SUM(oi.quantity), 0) AS sales,
                COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue
         FROM OrderItems oi
         JOIN Orders o ON o.id = oi.order_id
         WHERE o.status <> 'cancelled'
         GROUP BY oi.product_id`,
      );
      const salesMap = new Map(
        salesRows.map((r) => [r.product_id, { sales: Number(r.sales), revenue: Number(r.revenue) }]),
      );

      // Promedio y cantidad de reseñas por producto
      const reviewRows = await this.db.query(
        `SELECT product_id, COUNT(*) AS reviews, AVG(rating) AS rating
         FROM ProductReviews GROUP BY product_id`,
      );
      const reviewMap = new Map(reviewRows.map((r) => [r.product_id, r]));

      // Todas las imágenes en una sola consulta
      const allImages = await this.db.query("SELECT * FROM ProductImages");
      const imagesMap = new Map();
      for (const img of allImages) {
        if (!imagesMap.has(img.product_id)) imagesMap.set(img.product_id, []);
        imagesMap.get(img.product_id).push(img);
      }

      const productsWithImages = products.map((product) => {
        const rv = reviewMap.get(product.id);
        return {
          ...product,
          sales: salesMap.get(product.id)?.sales || 0,
          revenue: salesMap.get(product.id)?.revenue || 0,
          reviews: rv ? Number(rv.reviews) : 0,
          rating: rv ? Math.round(Number(rv.rating) * 10) / 10 : 0,
          images: imagesMap.get(product.id) || [],
        };
      });

      res.status(200).json(productsWithImages);
    } catch (error) {
      console.error("Error getting products:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  updateProduct = async (req, res) => {
    try {
      const { id } = req.params;
      const { name, price, stock } = req.body;
      const description = String(req.body.description || "").trim().slice(0, 2000);

      // Verificar que el producto existe
      const existing = await this.db.query(
        "SELECT * FROM Products WHERE id = ?",
        [id],
      );
      if (!existing.length) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Actualizar los campos del producto
      await this.db.query(
        "UPDATE Products SET name = ?, price = ?, stock = ?, description = ? WHERE id = ?",
        [name, price, stock, description, id],
      );

      // Procesar imágenes eliminadas (las que ya no vienen en retainedImages)
      let retainedImages = req.body.retainedImages || [];
      if (!Array.isArray(retainedImages)) retainedImages = [retainedImages];

      const oldImages = await this.db.query(
        "SELECT url FROM ProductImages WHERE product_id = ?",
        [id],
      );

      for (const img of oldImages) {
        if (!retainedImages.includes(img.url)) {
          // Borrar de Cloudinary
          const urlParts = img.url.split("/");
          const folderIndex = urlParts.indexOf("tienda");
          if (folderIndex !== -1) {
            const publicId = urlParts
              .slice(folderIndex)
              .join("/")
              .split(".")[0];
            await cloudinary.uploader.destroy(publicId);
          }
          // Borrar de la base de datos
          await this.db.query(
            "DELETE FROM ProductImages WHERE product_id = ? AND url = ?",
            [id, img.url],
          );
        }
      }

      // Si se subieron nuevas imágenes, se agregan a las existentes
      if (req.files && req.files.length > 0) {
        // 1. Subir las nuevas imágenes a Cloudinary
        const newImagePaths = [];
        for (const file of req.files) {
          const uploadResult = await cloudinary.uploader.upload(file.path, {
            folder: "tienda/productos",
          });
          newImagePaths.push(uploadResult.secure_url);
          if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        }

        // 2. Guardar nuevas imágenes
        for (const url of newImagePaths) {
          await this.db.save("ProductImages", {
            product_id: id,
            url,
            id_user: req.user.id,
          });
        }
      }

      // Enlaces de imagen nuevos (sin duplicar los que ya existen)
      const urlsToAdd = extractImageUrls(req.body.imageUrls);
      if (urlsToAdd.length > 0) {
        const existingUrls = (
          await this.db.query(
            "SELECT url FROM ProductImages WHERE product_id = ?",
            [id],
          )
        ).map((r) => r.url);
        for (const url of urlsToAdd) {
          if (existingUrls.includes(url)) continue;
          await this.db.save("ProductImages", {
            product_id: id,
            url,
            id_user: req.user.id,
          });
        }
      }

      // 3. Actualizar la imagen principal (en la tabla Products)
      // Tomamos la primera imagen que quedó en ProductImages (ya sea retenida o nueva)
      const currentImages = await this.db.query(
        "SELECT url FROM ProductImages WHERE product_id = ? LIMIT 1",
        [id],
      );
      if (currentImages.length > 0) {
        await this.db.query("UPDATE Products SET image = ? WHERE id = ?", [
          currentImages[0].url,
          id,
        ]);
      }

      res.status(200).json({ message: "Product updated successfully" });
    } catch (error) {
      console.error("Error updating product:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  getProductById = async (req, res) => {
    try {
      const { id } = req.params;

      // Obtenemos el producto
      const product = await this.db.get("Products", id);

      if (product.length === 0) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Obtenemos las imágenes asociadas
      const images = await this.db.query(
        "SELECT * FROM ProductImages WHERE product_id = ?",
        [id],
      );

      product[0].images = images;

      const [stats] = await this.db.query(
        "SELECT COUNT(*) AS reviews, AVG(rating) AS rating FROM ProductReviews WHERE product_id = ?",
        [id],
      );
      product[0].reviews = Number(stats?.reviews || 0);
      product[0].rating = stats?.rating
        ? Math.round(Number(stats.rating) * 10) / 10
        : 0;
      const [sold] = await this.db.query(
        `SELECT COALESCE(SUM(oi.quantity), 0) AS sales FROM OrderItems oi
         JOIN Orders o ON o.id = oi.order_id
         WHERE oi.product_id = ? AND o.status <> 'cancelled'`,
        [id],
      );
      product[0].sales = Number(sold?.sales || 0);
      res.status(200).json({ ...product[0], success: true });
    } catch (error) {
      console.error("Error getting product by ID:", error);
      res.status(500).json({ error: "Internal server error", success: false });
    }
  };

  deleteProduct = async (req, res) => {
    try {
      const { id } = req.params;

      // 1. Obtener las imágenes asociadas para borrarlas de Cloudinary
      const images = await this.db.query(
        "SELECT url FROM ProductImages WHERE product_id = ?",
        [id],
      );

      for (const img of images) {
        // Extraer el public_id de la URL de Cloudinary
        // Ejemplo: https://res.cloudinary.com/demo/image/upload/v1570979139/tienda/productos/sample.jpg
        // El public_id sería "tienda/productos/sample"
        const urlParts = img.url.split("/");
        const fileNameWithExtension = urlParts[urlParts.length - 1];
        const publicIdWithoutExtension = fileNameWithExtension.split(".")[0];

        // Reconstruimos el path si tiene carpetas (como "tienda/productos")
        // Buscamos el índice donde empieza el folder
        const folderIndex = urlParts.indexOf("tienda");
        if (folderIndex !== -1) {
          const publicId = urlParts.slice(folderIndex).join("/").split(".")[0];
          await cloudinary.uploader.destroy(publicId);
        }
      }

      // 2. Borrar las imágenes de la base de datos (por el ON DELETE CASCADE si existe,
      // si no, lo hacemos manualmente)
      await this.db.query("DELETE FROM ProductImages WHERE product_id = ?", [
        id,
      ]);

      // 3. Borrar el producto
      await this.db.delete("Products", id);

      res
        .status(200)
        .json({ message: "Product and images deleted successfully" });
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };
}

export default ProductController;
