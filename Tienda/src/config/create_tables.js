import "dotenv/config";
import pool from "./db_conection.js";
import Utils_DB from "./utils_db.js";

export default async function setup() {
  const utils = new Utils_DB(pool);
  try {
    console.log("Iniciando creación de la tabla ProductImages...");

    const schema = `
            id INT AUTO_INCREMENT PRIMARY KEY,
            product_id INT NOT NULL,
            url VARCHAR(255) NOT NULL,
        id_user VARCHAR(255) NOT NULL,
            user_id VARCHAR(255) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        `;

    await utils.createTable("ProductImages", schema);

    try {
      await utils.pool.execute(
        "ALTER TABLE ProductImages MODIFY user_id VARCHAR(255) NULL",
      );
    } catch (err) {
      // ya es opcional
    }

    console.log("Iniciando creación de la tabla Products...");

    const schema2 = `
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        price DECIMAL(10, 2) NOT NULL,
        stock INT NOT NULL,
        image VARCHAR(255),
        category VARCHAR(100) DEFAULT 'General',
        id_user VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT 
        CURRENT_TIMESTAMP
    `;

    await utils.createTable("Products", schema2);

    // Bases de datos creadas antes de existir la categoría
    try {
      await utils.pool.execute(
        "ALTER TABLE Products ADD COLUMN category VARCHAR(100) DEFAULT 'General'",
      );
      console.log("Columna category añadida a Products.");
    } catch (err) {
      // Ya existe: no hay nada que hacer
    }

    // Bases de datos creadas antes de existir la descripción
    try {
      await utils.pool.execute("ALTER TABLE Products ADD COLUMN description TEXT NULL");
      console.log("Columna description añadida a Products.");
    } catch (err) {
      // Ya existe: no hay nada que hacer
    }

    console.log("Iniciando creación de la tabla Orders...");

    const schema3 = `
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        total DECIMAL(10, 2) NOT NULL,
        shipping_address VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    `;

    await utils.createTable("Orders", schema3);

    console.log("Iniciando creación de la tabla OrderItems...");

    const schema4 = `
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    `;

    await utils.createTable("OrderItems", schema4);

    // Historial de seguimiento: dónde está el pedido (lo publica el vendedor)
    await utils.createTable(
      "OrderTracking",
      `
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        status VARCHAR(50),
        location VARCHAR(255) NOT NULL,
        note VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    `,
    );

    // Reseñas de clientes (una por usuario y producto)
    await utils.createTable(
      "ProductReviews",
      `
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        user_id VARCHAR(255) NOT NULL,
        user_name VARCHAR(255),
        rating TINYINT NOT NULL,
        comment VARCHAR(1000),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    `,
    );

    const cartSchema = `
      id SERIAL PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      product_id INT NOT NULL,
      quantity INT NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    `;

    await utils.createTable("cart", cartSchema);

    try {
      await utils.pool.execute(
        "ALTER TABLE cart MODIFY user_id VARCHAR(255) NOT NULL",
      );
      console.log("Tabla cart modificada para user_id VARCHAR(255).");
    } catch (err) {
      console.log(
        "No fue necesario modificar la tabla cart o ya estaba modificada:",
        err.message,
      );
    }
  } catch (error) {
    console.error("❌ Error al crear la tabla:", error);
  }
}
