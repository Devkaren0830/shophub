import mysql from "mysql2/promise";

// 1. Definimos la configuración (Fuera del try para que sea exportable)
const access = {
  host: process.env.HOST_DB,
  user: process.env.USER_DB,
  password: process.env.PASSWORD_DB,
  database: process.env.NAME_DB,
  port: process.env.PORT_DB || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Bases en la nube (TiDB, Aiven...) exigen TLS: DB_SSL=true
  ...(process.env.DB_SSL === "true" && { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }),
};

const pool = mysql.createPool(access);

// 2. Verificamos la conexión real de forma asíncrona
pool
  .getConnection()
  .then((connection) => {
    console.log("✅ Conexión a MySQL establecida correctamente");
    connection.release(); // Importante liberar la conexión al terminar la prueba
  })
  .catch((error) => {
    console.error("❌ Error real de conexión:", error.message);
  });

export default pool;
