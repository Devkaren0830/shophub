import pool from "../config/db_conection.js";

// Minutos tras los cuales un pedido sin pagar se cancela y devuelve su stock.
// La sesión de Stripe caduca a los 31 min (ver payment.js), así que 35 deja margen.
export const PENDING_ORDER_TTL_MIN = 35;

export async function expirePendingOrders() {
  const conn = await pool.getConnection();
  try {
    const [stale] = await conn.query(
      "SELECT id FROM Orders WHERE status = 'pending' AND created_at < (NOW() - INTERVAL ? MINUTE)",
      [PENDING_ORDER_TTL_MIN],
    );
    let cancelled = 0;
    for (const { id } of stale) {
      await conn.beginTransaction();
      try {
        // Re-verifica con bloqueo: pudo pagarse justo ahora
        const [rows] = await conn.query(
          "SELECT status FROM Orders WHERE id = ? FOR UPDATE",
          [id],
        );
        if (rows[0]?.status !== "pending") {
          await conn.rollback();
          continue;
        }
        await conn.query("UPDATE Orders SET status = 'cancelled' WHERE id = ?", [id]);
        await conn.query(
          `UPDATE Products p JOIN OrderItems oi ON oi.product_id = p.id
           SET p.stock = p.stock + oi.quantity WHERE oi.order_id = ?`,
          [id],
        );
        await conn.query(
          "INSERT INTO OrderTracking (order_id, status, location, note) VALUES (?, 'cancelled', 'Pedido cancelado', 'Cancelado automáticamente por falta de pago')",
          [id],
        );
        await conn.commit();
        cancelled++;
      } catch (err) {
        await conn.rollback().catch(() => {});
        console.error(`Error expirando el pedido ${id}:`, err.message);
      }
    }
    if (cancelled) console.log(`Pedidos sin pagar cancelados: ${cancelled}`);
    return cancelled;
  } finally {
    conn.release();
  }
}

export function startPendingOrdersJob() {
  const run = () =>
    expirePendingOrders().catch((e) =>
      console.error("Error en la limpieza de pedidos pendientes:", e.message),
    );
  run();
  setInterval(run, 5 * 60 * 1000).unref();
}
