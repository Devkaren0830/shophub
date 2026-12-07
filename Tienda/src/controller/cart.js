import Utils_DB from "../config/utils_db.js";
import pool from "../config/db_conection.js";

class CartController {
  BD = new Utils_DB(pool);

  addItem = async (req, res) => {
    try {
      const user_id = req.user.id; // Obtener user_id del token
      const { product_id, quantity } = req.body;
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ success: false, message: "Cantidad inválida" });
      }
      // El precio sale siempre de la base de datos, nunca del cliente
      const [prod] = await this.BD.pool.execute(
        "SELECT price FROM Products WHERE id = ?",
        [product_id],
      );
      if (prod.length === 0) {
        return res.status(404).json({ success: false, message: "Producto no encontrado" });
      }
      const price = prod[0].price;

      // Check if item already exists in cart for this user
      const existingItems = await this.BD.select("cart", {
        user_id,
        product_id,
      });

      if (existingItems.length > 0) {
        const item = existingItems[0];
        const newQuantity = item.quantity + qty;
        await this.BD.update(
          "cart",
          { quantity: newQuantity },
          { id: item.id },
        );
        return res.status(200).json({
          success: true,
          message: "Quantity updated",
          data: { ...item, quantity: newQuantity },
        });
      }

      const result = await this.BD.insert("cart", {
        user_id,
        product_id,
        quantity: qty,
        price,
      });

      res.status(201).json({
        success: true,
        data: { id: result.insertId, user_id, product_id, quantity: qty, price },
      });
    } catch (error) {
      console.error("Error in addItem:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  };

  getItems = async (req, res) => {
    try {
      const userId = req.user.id; // Usar user_id del token
      const query = `
        SELECT c.*, p.name, p.image, p.price as current_price, p.stock as available_stock
        FROM cart c
        JOIN Products p ON c.product_id = p.id
        WHERE c.user_id = ?
      `;
      const [items] = await this.BD.pool.execute(query, [userId]);
      res.status(200).json({ success: true, data: items });
    } catch (error) {
      console.error("Error in getItems:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  };

  updateItem = async (req, res) => {
    try {
      const { cartId, quantity } = req.body;
      await this.BD.update("cart", { quantity }, { id: cartId });
      res.status(200).json({ success: true, message: "Item updated" });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  };

  deleteItem = async (req, res) => {
    try {
      const { cartId } = req.params;
      await this.BD.delete("cart", { id: cartId });
      res
        .status(200)
        .json({ success: true, message: "Item deleted successfully" });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  };

  clearCart = async (req, res) => {
    try {
      const userId = req.user.id; // Usar user_id del token
      await this.BD.delete("cart", { user_id: userId });
      res
        .status(200)
        .json({ success: true, message: "Cart cleared successfully" });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  };
}

export default CartController;
