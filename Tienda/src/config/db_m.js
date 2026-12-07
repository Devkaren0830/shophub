import mongoose from "mongoose";
import colors from "colors";

export const conectionDB = async () => {
  try {
    const db = await mongoose.connect(process.env.DATABASE_URL);
    const url = `${db.connection.host}:${db.connection.port}`;
    console.log(colors.cyan.bold(`MongoDB Conectado en: ${url}`));
  } catch (error) {
    console.error(
      colors.red.bold(`Error al conectar a MongoDB: ${error.message}`),
    );
    // process.exit(1); // Opcional, pero util para detener el servidor si no hay DB
  }
};
