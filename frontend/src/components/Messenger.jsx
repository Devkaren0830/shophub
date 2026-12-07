import { useState, useEffect, useRef } from "react";
import {
  MessageCircle,
  Send,
  X,
  Search,
  Circle,
  ChevronLeft,
  Plus,
  Pencil,
} from "lucide-react";
import { sendMessageToSeller } from "../common/api/orders";
import { io } from "socket.io-client";
import "../styles/Messenger.css";
import { SERVER_URL } from "../common/api/config";

const Messenger = ({
  contacts = [],
  conversations = {},
  currentUser = {},
  isOpen = false,
  onClose = () => {},
}) => {
  const [internalIsOpen, setInternalIsOpen] = useState(isOpen);
  const [selectedContact, setSelectedContact] = useState(null);
  const [localContacts, setLocalContacts] = useState(contacts);
  const [messages, setMessages] = useState(conversations);
  const [searchTerm, setSearchTerm] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [showContactsOnMobile, setShowContactsOnMobile] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [socket, setSocket] = useState(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [editingContactId, setEditingContactId] = useState(null);
  const [contactForm, setContactForm] = useState({
    name: "",
    avatar: "",
    status: "online",
  });
  const messagesEndRef = useRef(null);

  // Initialize socket connection for real-time messaging
  useEffect(() => {
    if (currentUser?.id) {
      const newSocket = io(SERVER_URL, { auth: { token: localStorage.getItem("token") } });
      setSocket(newSocket);

      newSocket.on("connect", () => {
        newSocket.emit("join_room", currentUser.id);
      });

      newSocket.on("receive_message", (message) => {
        // Find which seller sent the message (either senderId or receiverId)
        const isFromMe =
          message.senderId === currentUser.id ||
          message.senderId === currentUser.email;
        const sellerId = isFromMe ? message.receiverId : message.senderId;

        const newMsg = {
          id: message._id || message.id || Math.random(),
          senderId: message.senderId,
          text: message.message,
          timestamp: new Date(message.createdAt || Date.now()),
          read: message.isRead || false, // Use the real read status
        };

        setMessages((prev) => ({
          ...prev,
          [sellerId]: [...(prev[sellerId] || []), newMsg],
        }));
      });

      newSocket.on("messages_read", (data) => {
        setMessages((prev) => {
          const newMessages = { ...prev };
          // We need to iterate over all conversations to find and update the messages
          Object.keys(newMessages).forEach((sellerId) => {
            newMessages[sellerId] = newMessages[sellerId].map((msg) =>
              data.messageIds.includes(msg.id?.toString())
                ? { ...msg, read: true }
                : msg
            );
          });
          return newMessages;
        });
      });

      return () => newSocket.close();
    }
  }, [currentUser?.id]);

  // Handle joining and leaving chat rooms based on selectedContact
  useEffect(() => {
    if (!socket || !currentUser?.id || !selectedContact?.id) return;

    const chatId = [currentUser.id, selectedContact.id].sort().join('_');
    socket.emit("join_chat", { chatId });

    // When we open the chat, if there are unread messages from this contact, mark them as read
    const currentMsgs = messages[selectedContact.id] || [];
    const unreadIds = currentMsgs
      .filter((msg) => !msg.read && msg.senderId === selectedContact.id)
      .map((msg) => msg.id);

    if (unreadIds.length > 0) {
      socket.emit("mark_as_read", {
        messageIds: unreadIds,
        senderId: selectedContact.id,
        receiverId: currentUser.id
      });
      
      // Optimizamos la vista local
      setMessages((prev) => {
        const updated = { ...prev };
        updated[selectedContact.id] = (updated[selectedContact.id] || []).map(msg => 
          unreadIds.includes(msg.id) ? { ...msg, read: true } : msg
        );
        return updated;
      });
    }

    return () => {
      socket.emit("leave_chat", { chatId });
    };
  }, [socket, currentUser?.id, selectedContact?.id, messages]);

  useEffect(() => {
    setInternalIsOpen(isOpen);
  }, [isOpen]);

  useEffect(() => {
    setLocalContacts(contacts);
  }, [contacts]);

  useEffect(() => {
    setMessages(conversations);
    if (localContacts.length > 0 && !selectedContact) {
      setSelectedContact(localContacts[0]);
    } else if (
      selectedContact &&
      !localContacts.some((contact) => contact.id === selectedContact.id)
    ) {
      setSelectedContact(localContacts[0] || null);
    }
  }, [localContacts, conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedContact]);

  const filteredContacts = localContacts.filter((contact) =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact || sendingMessage) return;

    try {
      setSendingMessage(true);

      // Emitir evento por socket.io para tiempo real
      if (socket) {
        socket.emit("send_message", {
          senderId: currentUser.id || "me",
          receiverId: selectedContact.id,
          message: newMessage,
        });
      }

      // Actualizar UI localmente - No lo hacemos optimisticamente porque 'receive_message' se encargará de agregarlo,
      // a menos que no estemos escuchando la sala personal y sólo el canal global.
      // Pero para evitar duplicados si la db lo devuelve por receive_message, mejor solo esperamos.
      // Si necesitamos update optimistic, asegurar filtrar duplicados como en AdminChat.

      setNewMessage("");
    } catch (error) {
      console.error("Error sending message:", error);
      alert("No se pudo enviar el mensaje");
    } finally {
      setSendingMessage(false);
    }
  };

  const resetContactForm = () => {
    setShowContactForm(false);
    setEditingContactId(null);
    setContactForm({ name: "", avatar: "", status: "online" });
  };

  const handleOpenAddContact = () => {
    setEditingContactId(null);
    setContactForm({ name: "", avatar: "", status: "online" });
    setShowContactForm(true);
  };

  const handleOpenEditContact = (contact) => {
    setEditingContactId(contact.id);
    setContactForm({
      name: contact.name || "",
      avatar: contact.avatar || "",
      status: contact.status || "online",
    });
    setShowContactForm(true);
  };

  const handleSaveContact = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim()) return;

    const name = contactForm.name.trim();
    const existingContact = localContacts.find(
      (contact) => contact.id === editingContactId,
    );
    const avatar =
      contactForm.avatar.trim() ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=667eea&color=fff`;

    const newContact = {
      ...existingContact,
      id: editingContactId || Date.now(),
      name,
      avatar,
      status: contactForm.status || "offline",
      lastMessage: existingContact?.lastMessage || "Nuevo contacto",
      timestamp: existingContact?.timestamp || new Date(),
      unread: existingContact?.unread || 0,
    };

    setLocalContacts((prev) => {
      if (editingContactId) {
        return prev.map((contact) =>
          contact.id === editingContactId ? { ...contact, ...newContact } : contact,
        );
      }

      return [newContact, ...prev];
    });

    setSelectedContact(newContact);
    resetContactForm();
  };

  const handleSelectContact = (contact) => {
    setSelectedContact(contact);
    if (window.innerWidth <= 480) {
      setShowContactsOnMobile(false);
    }
  };

  const handleBackToContacts = () => {
    setShowContactsOnMobile(true);
    setSearchTerm("");
  };

  const handleClose = () => {
    setInternalIsOpen(false);
    onClose();
  };

  const formatTime = (date) => {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Ahora";
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;

    return date.toLocaleDateString("es-ES");
  };

  const currentMessages = selectedContact
    ? messages[selectedContact.id] || []
    : [];

  return (
    <>
      {internalIsOpen && (
        <div className="messenger-panel">
          <div className="messenger-header">
            <h2>Mensajes</h2>
            <button className="close-btn" onClick={handleClose}>
              <X size={20} />
            </button>
          </div>

          <div className="messenger-container">
            {showContactsOnMobile && (
              <div className="contacts-list">
                <div className="search-container">
                  <Search size={18} />
                  <input
                    type="text"
                    placeholder="Buscar contactos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <div className="contacts-actions">
                  <button
                    type="button"
                    className="contacts-action-btn"
                    onClick={handleOpenAddContact}
                  >
                    <Plus size={14} />
                    Agregar
                  </button>
                  {selectedContact && (
                    <button
                      type="button"
                      className="contacts-action-btn secondary"
                      onClick={() => handleOpenEditContact(selectedContact)}
                    >
                      <Pencil size={14} />
                      Editar
                    </button>
                  )}
                </div>

                <div className="contacts">
                  {filteredContacts.map((contact) => (
                    <div
                      key={contact.id}
                      className={`contact-item ${
                        selectedContact?.id === contact.id ? "active" : ""
                      }`}
                      onClick={() => handleSelectContact(contact)}
                    >
                      <div className="contact-avatar-wrapper">
                        <img
                          src={contact.avatar}
                          alt={contact.name}
                          className="contact-avatar"
                        />
                        <span
                          className={`status-indicator ${contact.status || "offline"}`}
                        />
                      </div>

                      <div className="contact-info">
                        <div className="contact-name">{contact.name}</div>
                        <div className="contact-last-message">
                          {contact.lastMessage?.substring(0, 35)}
                          {contact.lastMessage?.length > 35 ? "..." : ""}
                        </div>
                      </div>

                      <div className="contact-meta">
                        <span className="timestamp">
                          {contact.timestamp
                            ? formatTime(contact.timestamp)
                            : ""}
                        </span>
                        {contact.unread > 0 && (
                          <span className="unread-count">{contact.unread}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="contact-edit-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditContact(contact);
                        }}
                        title={`Editar ${contact.name}`}
                      >
                        <Pencil size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedContact && !showContactsOnMobile ? (
              <div className="chat-section">
                <div className="chat-header-wrapper">
                  <button
                    className="back-button"
                    onClick={handleBackToContacts}
                    title="Volver a contactos"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <div className="chat-header-info">
                    <img
                      src={selectedContact.avatar}
                      alt={selectedContact.name}
                      className="chat-avatar"
                    />
                    <div className="chat-info">
                      <h3>{selectedContact.name}</h3>
                      <div className="status-text">
                        <Circle
                          size={8}
                          className={`status-dot ${selectedContact.status || "offline"}`}
                          fill="currentColor"
                        />
                        {selectedContact.status === "online"
                          ? "En línea"
                          : "Desconectado"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="messages">
                  {currentMessages.map((message) => (
                    <div
                      key={message.id}
                      className={`message ${
                        message.senderId === (currentUser.id || "me") ||
                        (currentUser.email &&
                          message.senderId === currentUser.email)
                          ? "sent"
                          : "received"
                      }`}
                    >
                      <div className="message-bubble">
                        <p>{message.text}</p>
                        <span className="message-time">
                          {message.timestamp instanceof Date
                            ? message.timestamp.toLocaleTimeString("es-ES", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : new Date(message.timestamp).toLocaleTimeString(
                                "es-ES",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                          {(message.senderId === currentUser.id || message.senderId === currentUser.email) && (
                            <span className={`message-status ${message.read ? "message-status--read" : "message-status--unread"}`}>
                              ✓✓
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <form
                  className="message-input-form"
                  onSubmit={handleSendMessage}
                >
                  <input
                    type="text"
                    placeholder="Escribe un mensaje..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    disabled={sendingMessage}
                  />
                  <button
                    type="submit"
                    className="send-btn"
                    disabled={sendingMessage}
                  >
                    <Send size={20} />
                  </button>
                </form>
              </div>
            ) : selectedContact && showContactsOnMobile ? (
              <div className="chat-section">
                <div className="chat-header">
                  <img
                    src={selectedContact.avatar}
                    alt={selectedContact.name}
                    className="chat-avatar"
                  />
                  <div className="chat-info">
                    <h3>{selectedContact.name}</h3>
                    <div className="status-text">
                      <Circle
                        size={8}
                        className={`status-dot ${selectedContact.status || "offline"}`}
                        fill="currentColor"
                      />
                      {selectedContact.status === "online"
                        ? "En línea"
                        : "Desconectado"}
                    </div>
                  </div>
                </div>

                <div className="messages">
                  {currentMessages.map((message) => (
                    <div
                      key={message.id}
                      className={`message ${
                        message.senderId === (currentUser.id || "me")
                          ? "sent"
                          : "received"
                      }`}
                    >
                      <div className="message-bubble">
                        <p>{message.text}</p>
                        <span className="message-time">
                          {message.timestamp instanceof Date
                            ? message.timestamp.toLocaleTimeString("es-ES", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : new Date(message.timestamp).toLocaleTimeString(
                                "es-ES",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                          {(message.senderId === currentUser.id || message.senderId === currentUser.email) && (
                            <span className={`message-status ${message.read ? "message-status--read" : "message-status--unread"}`}>
                              ✓✓
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <form
                  className="message-input-form"
                  onSubmit={handleSendMessage}
                >
                  <input
                    type="text"
                    placeholder="Escribe un mensaje..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    disabled={sendingMessage}
                  />
                  <button
                    type="submit"
                    className="send-btn"
                    disabled={sendingMessage}
                  >
                    <Send size={20} />
                  </button>
                </form>
              </div>
            ) : (
              <div className="no-contact">
                <MessageCircle size={48} opacity={0.5} />
                <p>Selecciona un contacto para empezar a chatear</p>
              </div>
            )}
          </div>
        </div>
      )}

      {showContactForm && (
        <div className="contact-form-overlay" onClick={resetContactForm}>
          <div className="contact-form-modal" onClick={(e) => e.stopPropagation()}>
            <div className="contact-form-header">
              <h3>{editingContactId ? "Editar contacto" : "Agregar contacto"}</h3>
              <button type="button" className="close-btn" onClick={resetContactForm}>
                <X size={18} />
              </button>
            </div>

            <form className="contact-form" onSubmit={handleSaveContact}>
              <label>
                Nombre
                <input
                  type="text"
                  value={contactForm.name}
                  onChange={(e) =>
                    setContactForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Ej. Ana Pérez"
                  required
                />
              </label>

              <label>
                Avatar (opcional)
                <input
                  type="text"
                  value={contactForm.avatar}
                  onChange={(e) =>
                    setContactForm((prev) => ({ ...prev, avatar: e.target.value }))
                  }
                  placeholder="URL de imagen"
                />
              </label>

              <label>
                Estado
                <select
                  value={contactForm.status}
                  onChange={(e) =>
                    setContactForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value="online">En línea</option>
                  <option value="offline">Desconectado</option>
                </select>
              </label>

              <div className="contact-form-actions">
                <button type="button" className="contact-form-cancel" onClick={resetContactForm}>
                  Cancelar
                </button>
                <button type="submit" className="contact-form-submit">
                  {editingContactId ? "Guardar" : "Agregar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Messenger;
