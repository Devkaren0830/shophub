import pool from "../config/db_conection.js";
import exceljs from "exceljs";

export class ventasController {
  async getVentasEstadisticas(req, res) {
    const { id_vendedor } = req.params;
    const { rango, fecha } = req.query; // rango: 'hoy' | 'semana' | 'mes' | 'dia_especifico' | 'mes_especifico', fecha: 'YYYY-MM-DD' o 'YYYY-MM'

    try {
      // 1. Definir la condición de filtro por fecha y los parámetros correspondientes
      let dateConditionSql = "1=1";
      let chartConditionSql = "1=1";
      let chartGroupBy = "%Y-%m-%d";
      let queryParams = [id_vendedor];
      let chartParams = [id_vendedor];

      if (rango === "dia_especifico") {
        dateConditionSql = "DATE(o.created_at) = ?";
        chartConditionSql = "DATE(o.created_at) = ?";
        chartGroupBy = "%H:00";
        queryParams.push(fecha); // fecha: '2026-06-20'
        chartParams.push(fecha);
      } else if (rango === "mes_especifico") {
        dateConditionSql = "DATE_FORMAT(o.created_at, '%Y-%m') = ?";
        chartConditionSql = "DATE_FORMAT(o.created_at, '%Y-%m') = ?";
        chartGroupBy = "%Y-%m-%d";
        queryParams.push(fecha); // fecha: '2026-06'
        chartParams.push(fecha);
      } else if (rango === "hoy") {
        dateConditionSql = "o.created_at >= CURDATE()";
        chartConditionSql = "o.created_at >= CURDATE()";
        chartGroupBy = "%H:00";
      } else if (rango === "semana") {
        dateConditionSql =
          "o.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
        chartConditionSql =
          "o.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
        chartGroupBy = "%Y-%m-%d";
      } else {
        // mes (mes actual) es por defecto
        dateConditionSql = "o.created_at >= DATE_FORMAT(NOW(), '%Y-%m-01')";
        chartConditionSql = "o.created_at >= DATE_FORMAT(NOW(), '%Y-%m-01')";
        chartGroupBy = "%Y-%m-%d";
      }

      // 2. Obtener resumen de ventas e ingresos en el rango de fechas
      const queryResumen = `
        SELECT 
          COALESCE(SUM(oi.quantity), 0) AS total_vendido_rango,
          COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS ingresos_totales_rango
        FROM OrderItems oi
        JOIN Products p ON oi.product_id = p.id
        JOIN Orders o ON oi.order_id = o.id
        WHERE (p.id_user = ? OR p.id_user IS NULL) AND o.status <> 'cancelled' AND ${dateConditionSql}
      `;
      const [resumenResults] = await pool.query(queryResumen, queryParams);
      const totalVendido = Number(resumenResults[0].total_vendido_rango);
      const ingresosTotales = Number(resumenResults[0].ingresos_totales_rango);

      // 3. Obtener stock total en inventario (estático, no depende del rango de fechas)
      const queryInventario = `
        SELECT COALESCE(SUM(stock), 0) AS total_stock
        FROM Products
        WHERE (id_user = ? OR id_user IS NULL)
      `;
      const [inventarioResults] = await pool.query(queryInventario, [
        id_vendedor,
      ]);
      const totalStock = Number(inventarioResults[0].total_stock);

      // 4. Obtener los 5 productos más vendidos en el rango de fechas
      const queryTopProducts = `
        SELECT 
          p.id,
          p.name,
          p.price,
          p.image,
          COALESCE(SUM(oi.quantity), 0) AS total_vendido,
          COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS ingresos_producto
        FROM Products p
        JOIN OrderItems oi ON p.id = oi.product_id
        JOIN Orders o ON oi.order_id = o.id
        WHERE (p.id_user = ? OR p.id_user IS NULL) AND o.status <> 'cancelled' AND ${dateConditionSql}
        GROUP BY p.id, p.name, p.price, p.image
        ORDER BY total_vendido DESC
        LIMIT 5
      `;
      const [topProductsResults] = await pool.query(
        queryTopProducts,
        queryParams,
      );

      // 5. Obtener datos para la gráfica según el rango de fechas
      const queryGrafica = `
        SELECT 
          DATE_FORMAT(o.created_at, '${chartGroupBy}') AS punto_temporal,
          COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS total_ventas
        FROM OrderItems oi
        JOIN Products p ON oi.product_id = p.id
        JOIN Orders o ON oi.order_id = o.id
        WHERE (p.id_user = ? OR p.id_user IS NULL) AND o.status <> 'cancelled' AND ${chartConditionSql}
        GROUP BY DATE_FORMAT(o.created_at, '${chartGroupBy}')
        ORDER BY punto_temporal ASC
      `;
      const [graficaResults] = await pool.query(queryGrafica, chartParams);

      res.json({
        success: true,
        data: {
          metricas: {
            totalVendido,
            ingresosTotales,
            totalStock,
          },
          topProductos: topProductsResults,
          grafica: graficaResults,
        },
      });
    } catch (error) {
      console.error("Error al obtener estadísticas del vendedor:", error);
      res.status(500).json({
        success: false,
        message: "Error interno del servidor al procesar estadísticas",
      });
    }
  }

  async downloadExcelReport(req, res) {
    // Solo las ventas del vendedor autenticado
    const id_vendedor = req.user.id;
    try {
      const [porMes] = await pool.query(
        `SELECT DATE_FORMAT(o.created_at, '%Y-%m') AS mes,
                SUM(oi.quantity) AS unidades,
                SUM(oi.quantity * oi.unit_price) AS ingresos
         FROM OrderItems oi
         JOIN Products p ON oi.product_id = p.id
         JOIN Orders o ON oi.order_id = o.id
         WHERE (p.id_user = ? OR p.id_user IS NULL) AND o.status <> 'cancelled'
         GROUP BY mes ORDER BY mes ASC`,
        [id_vendedor],
      );
      const [porProducto] = await pool.query(
        `SELECT p.name AS producto, p.stock,
                COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN oi.quantity END), 0) AS unidades,
                COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN oi.quantity * oi.unit_price END), 0) AS ingresos
         FROM Products p
         LEFT JOIN OrderItems oi ON oi.product_id = p.id
         LEFT JOIN Orders o ON oi.order_id = o.id
         WHERE (p.id_user = ? OR p.id_user IS NULL)
         GROUP BY p.id, p.name, p.stock
         ORDER BY unidades DESC`,
        [id_vendedor],
      );

      const workbook = new exceljs.Workbook();
      const header = (ws) => {
        ws.getRow(1).font = { bold: true };
        ws.views = [{ state: "frozen", ySplit: 1 }];
      };

      const ws1 = workbook.addWorksheet("Ventas por mes");
      ws1.columns = [
        { header: "Mes", key: "mes", width: 14 },
        { header: "Unidades vendidas", key: "unidades", width: 20 },
        { header: "Ingresos (COP)", key: "ingresos", width: 20, style: { numFmt: "#,##0" } },
      ];
      porMes.forEach((r) =>
        ws1.addRow({ mes: r.mes, unidades: Number(r.unidades), ingresos: Number(r.ingresos) }),
      );
      header(ws1);

      const ws2 = workbook.addWorksheet("Ventas por producto");
      ws2.columns = [
        { header: "Producto", key: "producto", width: 40 },
        { header: "Stock actual", key: "stock", width: 14 },
        { header: "Unidades vendidas", key: "unidades", width: 20 },
        { header: "Ingresos (COP)", key: "ingresos", width: 20, style: { numFmt: "#,##0" } },
      ];
      porProducto.forEach((r) =>
        ws2.addRow({
          producto: r.producto,
          stock: Number(r.stock),
          unidades: Number(r.unidades),
          ingresos: Number(r.ingresos),
        }),
      );
      header(ws2);

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader("Content-Disposition", 'attachment; filename="reporte-ventas.xlsx"');
      await workbook.xlsx.write(res);
      res.end();
    } catch (error) {
      console.error("Error al generar el reporte Excel:", error);
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: "Error interno del servidor al generar el reporte Excel",
        });
      }
    }
  }
}
