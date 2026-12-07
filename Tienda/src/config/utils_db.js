class Utils_DB {
  constructor(pool) {
    this.pool = pool;
  }

  /**
   * Funcion que sirve para generar las columnas y los placeholders necesarios
   * para una consulta de inserción en la base de datos
   * @param {object} data - Objeto con los datos a insertar en la base de datos
   * @returns
   */
  formColums(data) {
    const columns = Object.keys(data).join(", ");
    const placeholders = Object.keys(data)
      .map(() => "?")
      .join(", ");
    return { columns, placeholders };
  }

  buildWhere(conditions, values) {
    if (Object.keys(conditions).length > 0) {
      const whereClauses = Object.keys(conditions)
        .map((key) => {
          values.push(conditions[key]);
          return `${key} = ?`;
        })
        .join(" AND ");
      return ` WHERE ${whereClauses}`;
    }
    return "";
  }

  async createTable(tableName, schema) {
    const query = `CREATE TABLE IF NOT EXISTS ${tableName} (${schema})`;
    const [result] = await this.pool.execute(query);
    console.log(`Tabla ${tableName} verificada/creada.`);
    return result;
  }

  async insert(tableName, data) {
    const { columns, placeholders } = this.formColums(data);
    const query = `INSERT INTO ${tableName} (${columns}) VALUES (${placeholders})`;
    const values = Object.values(data);
    const [result] = await this.pool.execute(query, values);
    return result;
  }

  async select(tableName, conditions = {}) {
    let query = `SELECT * FROM ${tableName}`;
    const values = [];
    query += this.buildWhere(conditions, values);
    const [rows] = await this.pool.execute(query, values);
    return rows;
  }

  async update(tableName, data, conditions) {
    const setClauses = Object.keys(data)
      .map((key) => `${key} = ?`)
      .join(", ");
    const values = Object.values(data);
    let query = `UPDATE ${tableName} SET ${setClauses}`;
    query += this.buildWhere(conditions, values);
    const [result] = await this.pool.execute(query, values);
    return result;
  }

  async delete(tableName, conditions) {
    let query = `DELETE FROM ${tableName}`;
    const values = [];
    query += this.buildWhere(conditions, values);
    const [result] = await this.pool.execute(query, values);
    return result;
  }
}

export default Utils_DB;
