import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { io } from "socket.io-client";
import "../styles/chat.css";
import { API_URL, SERVER_URL } from "../common/api/config";

export default function AdminChat() {
  const { token, userData } = useAuth();
  const sellerId = userData?._id || userData?.id;
  const [socket, setSocket] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef(null);
  const activeUserRef = useRef(activeUser);

  // Los clientes escriben a "admin", al id o al correo del vendedor: todos son "para mí"
  const isForMe = (id) =>
    id === sellerId || id === userData?.email || id === "admin";

  // Helper function to generate unique chatId
  const getChatId = (user1, user2) => [user1, user2].sort().join('_');

  // Keep ref in sync with state
  useEffect(() => {
    activeUserRef.current = activeUser;
  }, [activeUser]);

  // Join the chat room whenever activeUser changes
  useEffect(() => {
    if (!socket || !sellerId || !activeUser) return;

    const chatId = getChatId(sellerId, activeUser);
    socket.emit("join_chat", { chatId });

    return () => {
      socket.emit("leave_chat", { chatId });
    };
  }, [socket, sellerId, activeUser]);

  // Load conversations list
  const loadConversations = () => {
    fetch(`${API_URL}/messages/admin`, {
      headers: { Authorization: token },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setConversations(data);
        }
      })
      .catch((err) => console.error("Error loading conversations:", err));
  };

  useEffect(() => {
    if (!token) return; // Evita ejecutar si no hay token

    loadConversations();

    const newSocket = io(SERVER_URL, { auth: { token: localStorage.getItem("token") } });
    setSocket(newSocket);

    newSocket.on("connect", () => {
      newSocket.emit("join_admin", sellerId);
    });

    newSocket.on("receive_message", (message) => {
      const currentActive = activeUserRef.current;

      if (
        currentActive === message.senderId ||
        currentActive === message.receiverId
      ) {
        console.log(message);

        // ✅ LA SOLUCIÓN: Filtramos usando 'prevMsg' (el estado más actualizado de React)
        setMessages((prevMsg) => {
          // Verificamos si el mensaje ya existe en la lista más reciente
          const yaExiste = prevMsg.some((msg) => msg._id === message._id);

          // Si ya existe, devolvemos el arreglo tal cual (no agrega nada)
          if (yaExiste) return prevMsg;

          // Si no existe, lo agregamos
          return [...prevMsg, message];
        });
        
        // No necesitamos marcarlo como leído manualmente aquí si ambos están en la sala,
        // ya que el backend lo guarda con isRead: true. Pero por seguridad o para mensajes
        // perdidos, podemos emitir mark_as_read si llega como no leído y es para nosotros.
        if (!message.isRead && isForMe(message.receiverId)) {
          socket.emit("mark_as_read", {
            messageIds: [message._id],
            senderId: message.senderId,
            receiverId: sellerId
          });
          setTimeout(loadConversations, 400);
        }
      }

      // Refresh las conversaciones
      loadConversations();
    });

    // Listen for read status updates from buyers
    newSocket.on("messages_read", (data) => {
      setMessages((prev) =>
        prev.map((msg) =>
          data.messageIds.includes(msg._id?.toString() || msg.id)
            ? { ...msg, isRead: true }
            : msg,
        ),
      );
    });

    // ✅ LIMPIEZA: Esto apaga el socket correctamente antes de crear uno nuevo
    return () => {
      newSocket.off("receive_message"); // Apaga el listener
      newSocket.close(); // Cierra la conexión
    };
  }, [token, sellerId]); // Agregué sellerId por si llega a cambiar

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectConversation = (userId) => {
    setActiveUser(userId);
    fetch(`${API_URL}/messages/history/${userId}`, {
      headers: { Authorization: token },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setMessages(data);
          console.log(data);
          
          // Emit mark_as_read for any unread messages we just loaded
          if (socket) {
            const unreadIds = data
              .filter(msg => !msg.isRead && isForMe(msg.receiverId))
              .map(msg => msg._id);
            
            if (unreadIds.length > 0) {
              socket.emit("mark_as_read", {
                messageIds: unreadIds,
                senderId: userId,
                receiverId: sellerId
              });
              setTimeout(loadConversations, 400);
            }
          }
        }
      });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket || !activeUser) return;

    const msgData = {
      senderId: sellerId,
      receiverId: activeUser,
      message: newMessage,
    };

    socket.emit("send_message", msgData);

    // No optimistic UI update here because the server will emit "receive_message"
    // back to "admin_room", which we are listening to. This prevents duplicates.

    setNewMessage("");
    loadConversations();
  };

  return (
    <div className="admin-chat-container">
      <div className="admin-chat-sidebar">
        <h3>Conversaciones</h3>
        {conversations.length === 0 ? (
          <p className="no-conversations">No hay mensajes recientes.</p>
        ) : (
          <ul className="conversations-list">
            {conversations.map((conv) => (
              <li
                key={conv.userId}
                className={`conversation-item ${activeUser === conv.userId ? "active" : ""}`}
                onClick={() => selectConversation(conv.userId)}
              >
                <div className="conv-header">
                  <strong>{conv.userId.split("@")[0]}</strong>
                  {conv.unread > 0 && (
                    <span className="unread-badge">{conv.unread}</span>
                  )}
                </div>
                <p className="conv-last-msg">{conv.lastMessage}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="admin-chat-main">
        {activeUser ? (
          <>
            <div className="chat-header">
              <h4>Chat con {activeUser}</h4>
            </div>
            <div className="chat-messages">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`chat-message ${msg.senderId === sellerId || msg.senderId === "admin" ? "chat-message-own" : "chat-message-other"}`}
                >
                  <p>{msg.message}</p>
                  <span className="chat-timestamp">
                    {new Date(msg.createdAt || Date.now()).toLocaleTimeString(
                      [],
                      { hour: "2-digit", minute: "2-digit" },
                    )}
                    {(msg.senderId === sellerId ||
                      msg.senderId === "admin") && (
                      <span
                        className={`message-status ${msg.isRead ? "message-status--read" : "message-status--unread"}`}
                      >
                        ✓✓
                      </span>
                    )}
                  </span>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form className="chat-input-area" onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder="Escribe un mensaje..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <button type="submit" disabled={!newMessage.trim()}>
                ➤
              </button>
            </form>
          </>
        ) : (
          <div className="admin-chat-empty">
            <p>Selecciona una conversación para comenzar a chatear.</p>
          </div>
        )}
      </div>
    </div>
  );
}
