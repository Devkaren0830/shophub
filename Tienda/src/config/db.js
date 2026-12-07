import Utils_DB from "./utils_db.js";

class bd_consultas {
  constructor(connection) {
    this.connection = connection;
    this.utils = new Utils_DB(connection);
  }

  /**
   *
   * @param {string} table - Nombre de la tabla de la cual se quieren obtener los productos
   * @returns
   */
  async getAll(table) {
    try {
      let [rows] = await this.connection.execute(`SELECT * FROM ${table}`);
      return rows;
    } catch (error) {
      console.error(`Error al obtener productos de la tabla ${table}:`, error);
      throw error;
    }
  }

  async save(table, data) {
    try {
      const { columns, placeholders } = this.utils.formColums(data);
      const [result] = await this.connection.execute(
        `INSERT INTO ${table} (${columns}) VALUES (${placeholders})`,
        Object.values(data),
      );

      console.log("dato agregado correctamente");
      return result;
    } catch (error) {
      console.error(`Error al guardar en la tabla ${table}:`, error);
      throw error;
    }
  }

  async delete(table, id) {
    try {
      const [result] = await this.connection.execute(
        `DELETE FROM ${table} WHERE id = ?`,
        [id],
      );
      return result;
    } catch (error) {
      console.error(`Error al eliminar de la tabla ${table}:`, error);
      throw error;
    }
  }

  async query(sql, params = []) {
    try {
      const [rows] = await this.connection.execute(sql, params);
      return rows;
    } catch (error) {
      console.error(`Error al ejecutar consulta personalizada:`, error);
      throw error;
    }
  }

  async get(table, id) {
    try {
      const [rows] = await this.connection.execute(
        `SELECT * FROM ${table} WHERE id = ?`,
        [id],
      );
      return rows;
    } catch (error) {
      console.error(`Error al obtener de la tabla ${table}:`, error);
      throw error;
    }
  }
}

export default bd_consultas;
