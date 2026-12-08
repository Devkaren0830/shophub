import "dotenv/config";
import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { conectionDB } from "./config/db_m.js";
import router from "./router/router.js";
import pool from "./config/db_conection.js";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import setup from "./config/create_tables.js";
import Message from "./models/message.js";
import User from "./models/user.js";
import jwt from "jsonwebtoken";

setup();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

pool
  .getConnection()
  .then((connection) => {
    console.log("✅ Conexión a MySQL establecida correctamente");
    connection.release(); // Importante liberar la conexión al terminar la prueba
  })
  .catch((error) => {
    console.error("❌ Error real de conexión:", error.message);
  });

("use strict");

// Orígenes permitidos: CORS_ORIGIN (lista separada por comas) en producción;
// en desarrollo se permite además el frontend local.
const isProd = process.env.NODE_ENV === "production";
const allowedOrigins = [
  ...(process.env.CORS_ORIGIN || "").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean),
  ...(isProd ? [] : ["http://localhost:5173"]),
];

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});
const uploadsDir = path.join(__dirname, "...uploads");
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.use(express.static(uploadsDir));

conectionDB();
// El webhook de Stripe necesita el cuerpo sin parsear para verificar la firma.
app.use("/api/payment/webhook", express.raw({ type: "application/json" }));
app.use(express.json());
app.use("/api", router);

// Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("Express Error Handler:", err);
  res.status(500).json({
    error: "Ocurrió un error interno en el servidor",
    details: err.message,
  });
});

// Autenticación de sockets: la identidad sale del token, no de lo que envíe el cliente
io.use(async (socket, next) => {
  try {
    const raw = socket.handshake.auth?.token || "";
    const token = raw.startsWith("Bearer ") ? raw.slice(7).trim() : "";
    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    const user = await User.findById(decoded.id).select("role email");
    if (!user) return next(new Error("No autorizado"));
    socket.data.ids = [String(user._id), user.email];
    socket.data.isSeller = user.role === "vendedor";
    next();
  } catch {
    next(new Error("No autorizado"));
  }
});

// Socket.IO Logic
io.on("connection", (socket) => {
  const isMine = (id) => socket.data.ids.includes(String(id));
  console.log("Nuevo cliente conectado:", socket.id);

  if (!global.socketUsers) global.socketUsers = new Map();
  if (!global.activeChats) global.activeChats = new Map();

  // Join a personal room based on email/ID to receive private messages (notifications)
  socket.on("join_room", (userId) => {
    if (!isMine(userId)) return;
    socket.join(userId);
    console.log(
      `📍 User ${userId} joined personal room ${userId}. Socket ID: ${socket.id}`,
    );
    global.socketUsers.set(socket.id, userId);
  });

  // Join a specific 1-on-1 chat room
  socket.on("join_chat", ({ chatId }) => {
    const parts = String(chatId || "").split("_");
    if (!socket.data.isSeller && !parts.some(isMine)) return;
    socket.join(chatId);
    console.log(`Socket ${socket.id} se unió a la sala del chat: ${chatId}`);
  });

  // Leave a specific 1-on-1 chat room
  socket.on("leave_chat", ({ chatId }) => {
    socket.leave(chatId);
    console.log(`Socket ${socket.id} abandonó la sala del chat: ${chatId}`);
  });

  // Handle sending a message
  socket.on("send_message", async (data) => {
    try {
      // data: { senderId, receiverId, message }
      const { senderId, receiverId, message } = data;
      if (!message || !receiverId || !isMine(senderId)) return;
      const chatId = [senderId, receiverId].sort().join('_');

      // 1. Verificar cuántos usuarios hay en la sala
      const room = io.sockets.adapter.rooms.get(chatId);
      const numUsersInRoom = room ? room.size : 0;

      // Si hay 2 usuarios en la sala, ambos tienen el chat abierto en pantalla
      const isRead = numUsersInRoom === 2;

      const newMessage = new Message({
        senderId,
        receiverId,
        message,
        isRead,
      });
      await newMessage.save();

      // Confirmar al propio remitente (su widget no está en la sala del chat)
      socket.emit("message_sent", newMessage);

      // Emit to the specific chat room
      io.to(chatId).emit("receive_message", newMessage);
      // Also emit to admin_room to keep sidebars updated if an admin is watching globally
      io.to("admin_room").emit("receive_message", newMessage);

      // If already read, notify sender immediately with a read event.
      if (isRead) {
        io.to(senderId).emit("messages_read", {
          messageIds: [newMessage._id.toString()],
        });
      } else {
        // Notificar al canal personal por si el receptor está en otra parte de la app
        io.to(receiverId).emit("receive_message", newMessage);
      }
    } catch (error) {
      console.error("Error saving message:", error);
    }
  });

  // Admin joining the admin room and their personal room
  socket.on("join_admin", (sellerId) => {
    if (!socket.data.isSeller) return;
    socket.join("admin_room");
    if (sellerId && isMine(sellerId)) {
      socket.join(sellerId);
      console.log(`Admin joined admin_room and personal room: ${sellerId}`);
      global.socketUsers.set(socket.id, sellerId);
    } else {
      console.log("Admin joined admin_room");
    }
  });

  // Listen for mark_as_read event to update DB and emit
  socket.on("mark_as_read", async (data) => {
    try {
      // data: { messageIds, senderId, receiverId }
      const { messageIds, senderId, receiverId } = data;
      const chatId = [senderId, receiverId].sort().join('_');

      if (!messageIds || messageIds.length === 0) return;

      // Solo se marcan como leídos mensajes dirigidos a quien lo pide
      const targets = [...socket.data.ids, ...(socket.data.isSeller ? ["admin"] : [])];
      await Message.updateMany(
        { _id: { $in: messageIds }, receiverId: { $in: targets } },
        { $set: { isRead: true } }
      );

      // Emit to the specific chat room
      io.to(chatId).emit("messages_read", { messageIds });
      // ALSO emit to the sender's personal room to guarantee they receive it
      io.to(senderId).emit("messages_read", { messageIds });
    } catch (error) {
      console.error("Error updating read status:", error);
    }
  });

  socket.on("disconnect", () => {
    console.log("Cliente desconectado:", socket.id);
    const uid = global.socketUsers.get(socket.id);
    if (uid) {
      global.socketUsers.delete(socket.id);
      global.activeChats.delete(uid);
    }
  });
});

// Export io for use in controllers
export { app, server, io };
