import Stripe from "stripe";
import bd_consultas from "../config/db.js";
import pool from "../config/db_conection.js";

// Inicializar Stripe con la clave secreta desde .env
const stripe = new Stripe(process.env.STRIPER_ACCESS_TOKEN);

class PaymentController {
  db = new bd_consultas(pool);

  createCheckoutSession = async (req, res) => {
    try {
      const { orderId } = req.body;
      const userId = req.user.id;

      if (!orderId) {
        return res
          .status(400)
          .json({ error: "El ID de la orden es requerido" });
      }

      // Obtener la orden de la base de datos y verificar que pertenezca al usuario
      const order = await this.db.query(
        "SELECT * FROM Orders WHERE id = ? AND user_id = ?",
        [orderId, userId],
      );

      if (!order || order.length === 0) {
        return res.status(404).json({ error: "Orden no encontrada" });
      }

      // Si la orden ya está confirmada o entregada, no generar sesión
      if (order[0].status === "confirmed" || order[0].status === "delivered") {
        return res.status(400).json({ error: "La orden ya ha sido pagada" });
      }

      // Obtener los productos vinculados a la orden
      const items = await this.db.query(
        "SELECT oi.*, p.name FROM OrderItems oi JOIN Products p ON oi.product_id = p.id WHERE oi.order_id = ?",
        [orderId],
      );

      if (!items || items.length === 0) {
        return res
          .status(400)
          .json({ error: "La orden no contiene productos" });
      }

      // Formatear ítems para Stripe Checkout Session
      const lineItems = items.map((item) => ({
        price_data: {
          currency: "cop", // Moneda colombiana
          product_data: {
            name: item.name,
          },
          // Stripe maneja los precios en centavos (la unidad más pequeña de la moneda)
          unit_amount: Math.round(Number(item.unit_price) * 100),
        },
        quantity: Number(item.quantity),
      }));

      // Primer origen de CORS_ORIGIN = frontend público (producción); en desarrollo, el local
      const frontendUrl =
        (process.env.CORS_ORIGIN || "").split(",")[0].trim().replace(/\/$/, "") ||
        "http://localhost:5173";

      // Crear la sesión de Stripe Checkout
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: lineItems,
        mode: "payment",
        // Debe ser ≥ 30 min; el pedido sin pagar se cancela a los 35 (jobs/expirePendingOrders.js)
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        success_url: `${frontendUrl}/myorders?payment_status=success&orderId=${orderId}`,
        cancel_url: `${frontendUrl}/myorders?payment_status=cancelled&orderId=${orderId}`,
        metadata: {
          order_id: orderId.toString(),
        },
      });

      res.status(200).json({
        sessionId: session.id,
        url: session.url,
      });
    } catch (error) {
      console.error("Error al crear la sesión de Stripe Checkout:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  };

  webhook = async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
      if (endpointSecret) {
        // req.body es el Buffer crudo (ver express.raw en server.js)
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
      } else if (process.env.ALLOW_UNSIGNED_WEBHOOK === "true") {
        // Solo para pruebas locales explícitas: NUNCA en producción
        event = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
      } else {
        console.error("Webhook rechazado: falta STRIPE_WEBHOOK_SECRET.");
        return res.status(400).send("Webhook Error: firma no configurada");
      }
    } catch (err) {
      console.error("Error verificando firma de webhook:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    console.log("Notificación de Webhook recibida (Stripe):", event.type);

    // Manejar los eventos de Stripe
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const orderId = session.metadata.order_id;
        const paymentStatus = session.payment_status;

        console.log(
          `Sesión completada para orden ${orderId}, estado: ${paymentStatus}`,
        );

        if (orderId && paymentStatus === "paid") {
          // Solo confirma pedidos pendientes; uno ya cancelado (p. ej. por expirar) no se reactiva
          const [upd] = await pool.query(
            "UPDATE Orders SET status = 'confirmed' WHERE id = ? AND status = 'pending'",
            [orderId],
          );
          if (upd.affectedRows) {
            console.log(`Orden ${orderId} actualizada a 'confirmed'.`);
          } else {
            console.warn(
              `Pago recibido para la orden ${orderId}, que ya no está pendiente: revisar/reembolsar.`,
            );
          }
        }
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        console.log(`Pago fallido: ${paymentIntent.id}`);
        break;
      }

      default:
        console.log(`Evento no manejado: ${event.type}`);
    }

    res.status(200).json({ received: true });
  };
}

export default PaymentController;
