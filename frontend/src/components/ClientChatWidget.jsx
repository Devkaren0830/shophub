import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { io } from "socket.io-client";
import { playNotifySound } from "../common/notifySound";
import "../styles/chat.css";
import { API_URL, SERVER_URL } from "../common/api/config";

const API = API_URL;
const STORE_NAME = "ShopHub"; // respaldo si no se puede leer el nombre del vendedor

const fmtTime = (d) => {
  const date = new Date(d || Date.now());
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
};

/**
 * Icono de mensajes (siempre visible). Al pulsarlo se ve el historial de
 * conversaciones; al elegir una se abre el chat.
 *  - Vendedor: una conversación por cada cliente que le ha escrito.
 *  - Cliente: la conversación con el vendedor.
 */
export default function ClientChatWidget() {
  const { userData, isAuthenticated, token } = useAuth();
  const isSeller = userData?.role === "vendedor";
  const myId = isSeller ? userData?._id || userData?.id : userData?.email;

  const [isOpen, setIsOpen] = useState(false);
  const [contacts, setContacts] = useState([]); // [{id,name,last,time,unread}]
  const [active, setActive] = useState(null); // contacto abierto (null = lista)
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [socket, setSocket] = useState(null);
  const [sellerName, setSellerName] = useState("");
  const endRef = useRef(null);
  const stateRef = useRef({});
  stateRef.current = { isOpen, active, myId, isSeller, sellerName };

  const isForMe = (id) =>
    id === userData?.email || id === userData?._id || id === userData?.id || id === "admin";

  // ----- lista de conversaciones -----
  const loadContacts = useCallback(async () => {
    if (!token || !userData) return;
    try {
      const res = await fetch(`${API}/messages/${isSeller ? "admin" : `history/${userData.email}`}`, {
        headers: { Authorization: token },
      });
      const data = await res.json();
      if (!Array.isArray(data)) return;
      if (isSeller) {
        setContacts(
          data
            .map((c) => ({
              id: c.userId,
              name: c.name || c.userId,
              last: c.lastMessage,
              time: c.timestamp,
              unread: c.unread || 0,
            }))
            .sort((a, b) => new Date(b.time) - new Date(a.time)),
        );
      } else {
        const last = data[data.length - 1];
        setContacts([
          {
            id: "admin",
            name: stateRef.current.sellerName || STORE_NAME,
            last: last?.message || "Escríbele al vendedor",
            time: last?.createdAt,
            unread: data.filter((m) => !m.isRead && m.senderId !== userData.email).length,
          },
        ]);
      }
    } catch (e) {
      console.error("Error cargando conversaciones:", e);
    }
  }, [token, userData, isSeller]);

  // ----- conexión en tiempo real -----
  useEffect(() => {
    if (!isAuthenticated || !userData) return;
    const s = io(SERVER_URL, { auth: { token: localStorage.getItem("token") } });
    setSocket(s);
    s.on("connect", () => {
      if (isSeller) s.emit("join_admin", myId);
      else s.emit("join_room", userData.email);
    });

    s.on("receive_message", (m) => {
      const { active: act } = stateRef.current;
      const mine = m.senderId === myId || m.senderId === "admin" && isSeller;
      const peer = mine ? m.receiverId : m.senderId;
      const inActive = act && (peer === act.id || (!isSeller && m.senderId !== userData.email));
      if (inActive && stateRef.current.isOpen) {
        setMessages((prev) => (prev.some((x) => x._id && x._id === m._id) ? prev : [...prev, m]));
      }
      if (!mine) playNotifySound();
      loadContacts();
    });

    s.on("message_sent", (m) => {
      setMessages((prev) => (prev.some((x) => x._id && x._id === m._id) ? prev : [...prev, m]));
      loadContacts();
    });

    s.on("messages_read", ({ messageIds = [] }) => {
      const ids = messageIds.map(String);
      setMessages((prev) =>
        prev.map((m) => (ids.includes(String(m._id || m.id)) ? { ...m, isRead: true } : m)),
      );
    });

    return () => s.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, userData?.email, myId, isSeller]);

  // Nombre del vendedor registrado (lo ve el cliente como nombre del contacto)
  useEffect(() => {
    if (!token || isSeller || !isAuthenticated) return;
    fetch(`${API}/store-profile`, { headers: { Authorization: token } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.name && setSellerName(d.name))
      .catch(() => {});
  }, [token, isSeller, isAuthenticated]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts, sellerName]);

  // "Contactar Vendedor" (Mis pedidos): abre directamente la conversación
  useEffect(() => {
    const open = (e) => {
      setIsOpen(true);
      if (!isSeller) {
        openConversation({ id: "admin", name: e.detail?.sellerName || stateRef.current.sellerName || STORE_NAME });
      }
      if (e.detail?.draft) setNewMessage(e.detail.draft);
    };
    window.addEventListener("open-seller-chat", open);
    return () => window.removeEventListener("open-seller-chat", open);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSeller, token, userData]);

  // ----- abrir una conversación -----
  const openConversation = async (contact) => {
    setActive(contact);
    setMessages([]);
    try {
      const peer = isSeller ? contact.id : userData.email;
      const res = await fetch(`${API}/messages/history/${peer}`, {
        headers: { Authorization: token },
      });
      const data = await res.json();
      if (Array.isArray(data)) setMessages(data);
    } catch (e) {
      console.error("Error cargando mensajes:", e);
    }
  };

  // Con la conversación abierta, lo recibido se marca como leído
  useEffect(() => {
    if (!isOpen || !active || !socket) return;
    const pending = messages.filter(
      (m) => m._id && !m.isRead && m.senderId !== myId && isForMe(m.receiverId),
    );
    if (!pending.length) return;
    const bySender = {};
    pending.forEach((m) => (bySender[m.senderId] ||= []).push(m._id));
    Object.entries(bySender).forEach(([senderId, messageIds]) =>
      socket.emit("mark_as_read", { messageIds, senderId, receiverId: myId }),
    );
    setMessages((prev) =>
      prev.map((m) => (pending.some((p) => p._id === m._id) ? { ...m, isRead: true } : m)),
    );
    setTimeout(loadContacts, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, isOpen, active, socket]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, active, isOpen]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socket || !active) return;
    socket.emit("send_message", {
      senderId: myId,
      receiverId: isSeller ? active.id : "admin",
      message: newMessage,
    });
    setNewMessage("");
  };

  if (!isAuthenticated) return null;

  const totalUnread = contacts.reduce((n, c) => n + (c.unread || 0), 0);
  const isOwn = (m) => m.senderId === myId || (isSeller && m.senderId === "admin");

  return (
    <div className="chat-widget-container">
      {isOpen && (
        <div className="chat-window">
          {!active ? (
            <>
              <div className="chat-header">
                <h4>💬 Mensajes</h4>
                <button className="chat-close-btn" onClick={() => setIsOpen(false)}>✕</button>
              </div>
              <ul className="chat-contacts">
                {contacts.length === 0 && (
                  <li className="chat-empty">Aún no tienes conversaciones.</li>
                )}
                {contacts.map((c) => (
                  <li key={c.id} onClick={() => openConversation(c)}>
                    <span className="chat-avatar">{String(c.name).charAt(0).toUpperCase()}</span>
                    <div className="chat-contact-info">
                      <strong>{c.name}</strong>
                      <span>{c.last}</span>
                    </div>
                    <div className="chat-contact-meta">
                      {c.time && <small>{fmtTime(c.time)}</small>}
                      {c.unread > 0 && <b className="chat-unread-dot inline">{c.unread}</b>}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="chat-header">
                <button className="chat-close-btn" onClick={() => { setActive(null); loadContacts(); }} title="Volver">←</button>
                <h4>{active.name}</h4>
                <button className="chat-close-btn" onClick={() => setIsOpen(false)}>✕</button>
              </div>
              <div className="chat-messages">
                {messages.length === 0 ? (
                  <p className="chat-empty">Escribe tu mensaje y te responderemos lo antes posible.</p>
                ) : (
                  messages.map((msg, idx) => (
                    <div key={msg._id || idx} className={`chat-message ${isOwn(msg) ? "chat-message-own" : "chat-message-other"}`}>
                      <p>{msg.message}</p>
                      <span className="chat-timestamp">
                        {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        {isOwn(msg) && (
                          <span
                            className={`message-status ${msg.isRead ? "message-status--read" : "message-status--unread"}`}
                            title={msg.isRead ? "Leído" : "Enviado"}
                          >
                            {msg.isRead ? "✓✓" : "✓"}
                          </span>
                        )}
                      </span>
                    </div>
                  ))
                )}
                <div ref={endRef} />
              </div>
              <form className="chat-input-area" onSubmit={sendMessage}>
                <input
                  type="text"
                  placeholder="Escribe un mensaje..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                />
                <button type="submit" disabled={!newMessage.trim()}>➤</button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        className="chat-toggle-btn"
        onClick={() => setIsOpen((o) => !o)}
        title={isOpen ? "Cerrar mensajes" : "Mensajes"}
        aria-label={isOpen ? "Cerrar mensajes" : "Abrir mensajes"}
      >
        {isOpen ? "✕" : "💬"}
        {!isOpen && totalUnread > 0 && (
          <span className="chat-unread-dot">{totalUnread > 9 ? "9+" : totalUnread}</span>
        )}
      </button>
    </div>
  );
}
