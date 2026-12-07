import bd_consultas from "../config/db.js";
import pool from "../config/db_conection.js";
import User from "../models/user.js";

class OrderController {
  db = new bd_consultas(pool);

  createOrder = async (req, res) => {
    try {
      const { items, shipping_address } = req.body;
      const userId = req.user.id;

      if (!items || items.length === 0) {
        return res
          .status(400)
          .json({ error: "Order must contain at least one item" });
      }

      let total = 0;
      const itemsWithPrice = [];

      for (const item of items) {
        const productId = item.product_id;
        const quantity = parseInt(item.quantity);

        const product = await this.db.get("Products", productId);

        if (!product || product.length === 0) {
          return res
            .status(404)
            .json({ error: `Product ${productId} not found` });
        }

        if (product[0].stock < quantity) {
          return res.status(400).json({
            error: `Insufficient stock for product ${product[0].name}. Available: ${product[0].stock}`,
          });
        }

        const itemTotal = product[0].price * quantity;
        total += itemTotal;

        itemsWithPrice.push({
          product_id: productId,
          quantity,
          unit_price: product[0].price,
        });
      }

      const orderData = {
        user_id: userId,
        status: "pending",
        total,
        shipping_address: shipping_address || "",
      };

      const orderResult = await this.db.save("Orders", orderData);
      const orderId = orderResult.insertId;

      for (const item of itemsWithPrice) {
        await this.db.save("OrderItems", {
          order_id: orderId,
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
        });

        await this.db.query(
          "UPDATE Products SET stock = stock - ? WHERE id = ?",
          [item.quantity, item.product_id],
        );
      }

      res.status(201).json({
        message: "Order created successfully",
        orderId,
        total,
      });
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  // Adjunta el historial de seguimiento (más reciente primero)
  attachTracking = async (orders) => {
    for (const o of orders) {
      o.tracking = await this.db.query(
        "SELECT id, status, location, note, created_at FROM OrderTracking WHERE order_id = ? ORDER BY created_at DESC, id DESC",
        [o.id],
      );
    }
    return orders;
  };

  addTracking = async (req, res) => {
    try {
      const { id } = req.params;
      const { location, note } = req.body;
      const order = await this.db.query("SELECT status FROM Orders WHERE id = ?", [id]);
      if (!order || order.length === 0) {
        return res.status(404).json({ error: "Order not found" });
      }
      await this.db.save("OrderTracking", {
        order_id: id,
        status: order[0].status,
        location,
        note: note || null,
      });
      res.status(201).json({ message: "Tracking updated" });
    } catch (error) {
      console.error("Error adding tracking:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  getUserOrders = async (req, res) => {
    try {
      const userId = req.user.id;
      console.log("Fetching orders for user:", userId);

      const orders = await this.db.query(
        "SELECT * FROM Orders WHERE user_id = ? ORDER BY created_at DESC",
        [userId],
      );
      console.log("Orders found:", orders.length);

      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const items = await this.db.query(
            "SELECT oi.*, p.name, p.image FROM OrderItems oi JOIN Products p ON oi.product_id = p.id WHERE oi.order_id = ?",
            [order.id],
          );
          return { ...order, items };
        }),
      );

      await this.attachTracking(ordersWithItems);
      res.status(200).json(ordersWithItems);
    } catch (error) {
      console.error("Error getting user orders:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  getAllOrders = async (req, res) => {
    try {
      // Obtener solo las órdenes; la información del usuario se gestiona en MongoDB
      const orders = await this.db.query(
        `SELECT * FROM Orders ORDER BY created_at DESC`,
      );

      const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
          const items = await this.db.query(
            "SELECT oi.*, p.name FROM OrderItems oi JOIN Products p ON oi.product_id = p.id WHERE oi.order_id = ?",
            [order.id],
          );
          return { ...order, items };
        }),
      );

      await this.attachTracking(ordersWithItems);
      res.status(200).json(ordersWithItems);
    } catch (error) {
      console.error("Error getting all orders:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  getOrderById = async (req, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const order = await this.db.query(
        "SELECT * FROM Orders WHERE id = ? AND user_id = ?",
        [id, userId],
      );

      if (!order || order.length === 0) {
        return res.status(404).json({ error: "Order not found" });
      }

      const items = await this.db.query(
        "SELECT oi.*, p.name, p.image FROM OrderItems oi JOIN Products p ON oi.product_id = p.id WHERE oi.order_id = ?",
        [id],
      );

      res.status(200).json({
        ...order[0],
        items,
      });
    } catch (error) {
      console.error("Error getting order by ID:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  updateOrderStatus = async (req, res) => {
    try {
      const { id } = req.params;
      const { status, location, note } = req.body;
      const userId = req.user.id;

      const order = await this.db.query("SELECT * FROM Orders WHERE id = ?", [
        id,
      ]);

      if (!order || order.length === 0) {
        return res.status(404).json({ error: "Order not found" });
      }

      await this.db.query("UPDATE Orders SET status = ? WHERE id = ?", [
        status,
        id,
      ]);

      // Cada cambio de estado queda en el historial (con lugar y nota si se envían)
      const defaults = {
        confirmed: "Pedido confirmado",
        shipped: "Pedido despachado",
        delivered: "Entregado en destino",
        cancelled: "Pedido cancelado",
      };
      if (location || defaults[status]) {
        await this.db.save("OrderTracking", {
          order_id: id,
          status,
          location: location || defaults[status],
          note: note || null,
        });
      }

      res.status(200).json({ message: "Order status updated successfully" });
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  // Nombre del vendedor (cuenta registrada con rol "vendedor") para el chat del cliente
  getStoreProfile = async (req, res) => {
    try {
      const seller = await User.findOne({ role: "vendedor" }).sort({ createdAt: 1 });
      if (!seller) return res.status(404).json({ error: "Seller not found" });
      return res.status(200).json({ id: seller._id, name: seller.name });
    } catch (err) {
      console.error("Error getting store profile:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  };

  getProfileOrder = async (req, res) => {
    try {
      const { id: orderId } = req.params; // id de la orden
      const userId = req.user.id; // quien hace la petición (solo su propia orden)
      // 1️⃣ Obtener la orden y sus items
      // 1️⃣ Obtener la orden y sus items + los sellers de cada producto
      const orderRows = await this.db.query(
        `SELECT oi.product_id, p.id_user AS seller_id
         FROM Orders o
         JOIN OrderItems oi ON oi.order_id = o.id
         JOIN Products p ON p.id = oi.product_id
         WHERE o.id = ? AND o.user_id = ?`,
        [orderId, userId],
      );
      // 2️⃣ Obtener los seller_ids de los items
      const sellerIds = [
        ...new Set(orderRows.map((row) => row.seller_id).filter(Boolean)),
      ];
      if (!orderRows.length) {
        return res.status(404).json({ error: "Order not found" });
      }
      // 3️⃣ Obtener los seller_ids consultando MongoDB (de los productos)
      const profilesOrder = await User.find({ _id: { $in: sellerIds } });

      const orderInfo = [];
      for (const profile of profilesOrder) {
        orderInfo.push({
          id: profile._id,
          name: profile.name,
        });
      }
      return res.status(200).json(orderInfo);
    } catch (err) {
      console.error("Error getting sellers for order:", err);
      return res.status(500).json({ error: "Internal server error" });
    }
  };
}

export default OrderController;
