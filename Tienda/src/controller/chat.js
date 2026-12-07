import Message from "../models/message.js";
import User from "../models/user.js";

class ChatController {
  // POST /messages/send
  // Body: { receiverId, message }
  sendMessage = async (req, res) => {
    try {
      const { receiverId, message } = req.body;
      if (!receiverId || !message) {
        return res
          .status(400)
          .json({ error: "receiverId and message are required" });
      }
      const senderId = req.user?.id || req.user?.email || "unknown";

      const newMessage = new Message({ senderId, receiverId, message });
      await newMessage.save();

      return res.status(201).json({
        message: "Message sent successfully",
        data: newMessage,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  };

  // GET /messages/conversations/:sellerId
  // Returns all messages between the logged-in buyer and a specific seller.
  // Matches by both id and email because older messages may use either.
  getConversations = async (req, res) => {
    try {
      const { sellerId } = req.params;
      const userId = req.user?.id;
      const userEmail = req.user?.email;

      const messages = await Message.find({
        $or: [
          { senderId: userId, receiverId: sellerId },
          { senderId: userEmail, receiverId: sellerId },
          { senderId: sellerId, receiverId: userId },
          { senderId: sellerId, receiverId: userEmail },
        ],
      }).sort({ createdAt: 1 });

      return res.status(200).json(messages);
    } catch (error) {
      console.error("Error fetching conversation:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  };

  // GET /messages/history/:userId
  // Seller/admin fetches full chat history with a specific buyer.
  // sellerId comes from the token; buyerId is the :userId param.
  getHistory = async (req, res) => {
    try {
      const { userId: buyerId } = req.params;
      const sellerId = req.user?.id;
      const sellerEmail = req.user?.email;

      // Solo el propio comprador o un vendedor pueden ver esta conversación
      if (sellerEmail !== buyerId && buyerId !== sellerId) {
        const me = await User.findById(sellerId).select("role");
        if (me?.role !== "vendedor") {
          return res.status(403).json({ error: "No autorizado" });
        }
      }

      // Si quien consulta es el propio comprador, devolver toda su conversación
      // (lo que él envió y lo que le respondió cualquier vendedor).
      if (sellerEmail && sellerEmail === buyerId) {
        const own = await Message.find({
          $or: [{ senderId: buyerId }, { receiverId: buyerId }],
        }).sort({ createdAt: 1 });
        return res.status(200).json(own);
      }

      const messages = await Message.find({
        $or: [
          // buyer → seller
          { senderId: buyerId, receiverId: sellerId },
          { senderId: buyerId, receiverId: sellerEmail },
          { senderId: buyerId, receiverId: "admin" }, // legacy
          // seller → buyer
          { senderId: sellerId, receiverId: buyerId },
          { senderId: sellerEmail, receiverId: buyerId },
          { senderId: "admin", receiverId: buyerId }, // legacy
        ],
      }).sort({ createdAt: 1 });

      res.status(200).json(messages);
    } catch (error) {
      console.error("Error fetching chat history:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  // GET /messages/admin
  // Returns one entry per buyer for the seller's conversation sidebar.
  getAdminHistory = async (req, res) => {
    try {
      const adminId = req.user?.id;
      const adminEmail = req.user?.email;

      // Include legacy "admin" string for messages sent before the fix
      const messages = await Message.find({
        $or: [
          { receiverId: adminId },
          { receiverId: adminEmail },
          { receiverId: "admin" },
          { senderId: adminId },
          { senderId: adminEmail },
          { senderId: "admin" },
        ],
      }).sort({ createdAt: -1 });

      const usersMap = new Map();
      for (const msg of messages) {
        const isFromAdmin =
          msg.senderId === adminId ||
          msg.senderId === adminEmail ||
          msg.senderId === "admin";
        const otherId = isFromAdmin ? msg.receiverId : msg.senderId;

        if (!usersMap.has(otherId)) {
          usersMap.set(otherId, {
            userId: otherId,
            lastMessage: msg.message,
            timestamp: msg.createdAt,
            unread: !isFromAdmin && !msg.isRead ? 1 : 0,
          });
        } else {
          const userObj = usersMap.get(otherId);
          if (!isFromAdmin && !msg.isRead) userObj.unread += 1;
        }
      }

      const list = Array.from(usersMap.values());
      const emails = list.map((c) => c.userId).filter((id) => String(id).includes("@"));
      const users = await User.find({ email: { $in: emails } }).select("name email");
      const names = new Map(users.map((u) => [u.email, u.name]));
      list.forEach((c) => (c.name = names.get(c.userId) || null));

      res.status(200).json(list);
    } catch (error) {
      console.error("Error fetching admin history:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };

  // PUT /messages/read/:userId
  // Marks messages from a buyer as read.
  markAsRead = async (req, res) => {
    try {
      const { userId: buyerId } = req.params;
      const adminId = req.user?.id;
      const adminEmail = req.user?.email;

      const me = await User.findById(adminId).select("role");
      if (me?.role !== "vendedor") {
        return res.status(403).json({ error: "No autorizado" });
      }

      console.log(`📝 Marking messages as read for buyer: ${buyerId}`);

      const result = await Message.updateMany(
        {
          senderId: buyerId,
          receiverId: { $in: [adminId, adminEmail, "admin"] },
          isRead: false,
        },
        { $set: { isRead: true } },
      );

      console.log(`✅ Updated ${result.modifiedCount} messages`);

      // Get the updated message IDs to emit via socket
      const readMessages = await Message.find(
        {
          senderId: buyerId,
          receiverId: { $in: [adminId, adminEmail, "admin"] },
          isRead: true,
        },
        { _id: 1 },
      );

      const messageIds = readMessages.map((msg) => msg._id.toString());
      console.log(`📨 Emitting messages_read to ${buyerId}:`, messageIds);

      // Emit to the buyer's room so they see the checks
      if (global.io) {
        global.io.to(buyerId).emit("messages_read", { messageIds });
      } else {
        console.warn("⚠️ global.io not available!");
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error marking messages as read:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  };
}

export default ChatController;
