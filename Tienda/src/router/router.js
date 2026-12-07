import ProductController from "../controller/product.js";
import { requireSeller } from "../middleware/requireSeller.js";
import OrderController from "../controller/orders.js";
import multer from "multer";
import { Router } from "express";
import UserController from "../controller/users.js";
import ChatController from "../controller/chat.js";
import { validateSchema } from "../middleware/validatorShema.js";
import {
  validatorRegister,
  validatorVerifyEmail,
} from "../validator/validatorUser.js";
import { productSchema } from "../validator/productSchema.js";
import {
  createOrderSchema,
  updateOrderStatusSchema,
  addTrackingSchema,
} from "../validator/orderSchema.js";
import { validateToken } from "../middleware/validatorToken.js";
import path from "path";
import { fileURLToPath } from "url";
import CartController from "../controller/cart.js";
import PaymentController from "../controller/payment.js";
import { ventasController } from "../controller/ventasController.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, "../uploads");

const upload = multer({ dest: uploadsDir });
const router = Router();
const User = new UserController();
const produc_controller = new ProductController();
const order_controller = new OrderController();
const chat_controller = new ChatController();
const payment_controller = new PaymentController();
const ventas_controller = new ventasController();

router.post(
  `/addProduct`,
  validateToken,
  upload.array("images", 10), // Acepta hasta 10 imágenes
  validateSchema(productSchema),
  produc_controller.addProduct,
);
router.get("/getProducts", produc_controller.getProducts);
router.get("/get-product/:id", produc_controller.getProductById);
router.put(
  "/updateProduct/:id",
  validateToken,
  upload.array("images", 10),
  validateSchema(productSchema),
  produc_controller.updateProduct,
);
router.delete(
  "/deleteProduct/:id",
  validateToken,
  produc_controller.deleteProduct,
);
router.post("/register", validateSchema(validatorRegister), User.register);
router.post(
  "/verify-email",
  validateSchema(validatorVerifyEmail),
  User.verifyEmail,
);
router.post("/login", User.login);
router.post("/logout", User.logout);
router.post("/validation-token", validateToken, UserController.validationToken);

// Order routes
router.post(
  "/createOrder",
  validateToken,
  validateSchema(createOrderSchema),
  order_controller.createOrder,
);
router.get("/getMyOrders", validateToken, order_controller.getUserOrders);
router.get("/getAllOrders", validateToken, requireSeller, order_controller.getAllOrders);
router.get("/get-order/:id", validateToken, order_controller.getOrderById);
router.put(
  "/updateOrderStatus/:id",
  validateToken,
  requireSeller,
  validateSchema(updateOrderStatusSchema),
  order_controller.updateOrderStatus,
);

router.post(
  "/orders/:id/tracking",
  validateToken,
  requireSeller,
  validateSchema(addTrackingSchema),
  order_controller.addTracking,
);

router.get("/store-profile", validateToken, order_controller.getStoreProfile);

// Mock seller profile endpoint
router.get("/sellers/:id", validateToken, order_controller.getProfileOrder);

// Payment routes (Stripe)
router.post(
  "/payment/create-checkout-session",
  validateToken,
  payment_controller.createCheckoutSession,
);
router.post("/payment/webhook", payment_controller.webhook);

// Chat routes
router.get(
  "/messages/history/:userId",
  validateToken,
  chat_controller.getHistory,
);
router.post("/messages/send", validateToken, chat_controller.sendMessage);
router.get("/messages/admin", validateToken, requireSeller, chat_controller.getAdminHistory);
router.get(
  "/messages/conversations/:sellerId",
  validateToken,
  chat_controller.getConversations,
);
router.put("/messages/read/:userId", validateToken, chat_controller.markAsRead);
const cart_controller = new CartController();

// Cart routes
router.post("/AddCart", validateToken, cart_controller.addItem);
router.get("/cart", validateToken, cart_controller.getItems);
router.put("/cart", validateToken, cart_controller.updateItem);
router.delete("/cart/:cartId", validateToken, cart_controller.deleteItem);
router.delete("/cart/clear", validateToken, cart_controller.clearCart);

// ventas estadisticas
router.get(
  "/estadisticas/:id_vendedor",
  validateToken,
  ventas_controller.getVentasEstadisticas,
);


router.get(
  '/download-excel',
  validateToken,
  ventas_controller.downloadExcelReport
)

export default router;
