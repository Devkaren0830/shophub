import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { handleImageError } from "../common/imagePlaceholder";
import "../styles/admin-orders.css";
import { formatCOP } from "../common/formatCurrency";
import TrackingHistory from "./TrackingHistory";
import { API_URL } from "../common/api/config";

// Ciudad de destino: la tercera línea de la dirección es "Barrio, Ciudad, Departamento"
const destinationCity = (address = "") => {
  const parts = (address.split("\n")[2] || "").split(",").map((p) => p.trim());
  return parts.length >= 2 ? parts[parts.length - 2] : "";
};

const locationSuggestions = (order) => {
  const city = destinationCity(order.shipping_address);
  return [
    "Preparando tu pedido en bodega",
    "Entregado a la transportadora",
    "En tránsito hacia " + (city || "tu ciudad"),
    "Llegó a la ciudad de destino" + (city ? ` (${city})` : ""),
    "En reparto: sale hoy a tu dirección",
    "Intento de entrega fallido, reprogramado",
  ];
};

export default function AdminOrders() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [track, setTrack] = useState({}); // { [orderId]: { location, note } }
  const setTrackField = (id, field, value) =>
    setTrack((t) => ({ ...t, [id]: { ...t[id], [field]: value } }));

  const publishTracking = async (orderId) => {
    const { location = "", note = "" } = track[orderId] || {};
    if (location.trim().length < 2) {
      showToast("Escribe dónde está el pedido (ciudad o lugar)", "error");
      return;
    }
    try {
      const res = await fetch(`${API_URL}/orders/${orderId}/tracking`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({ location: location.trim(), note: note.trim() }),
      });
      if (res.ok) {
        showToast("Ubicación publicada: el cliente ya la ve");
        setTrack((t) => ({ ...t, [orderId]: { location: "", note: "" } }));
        fetchOrders();
      } else {
        showToast("No se pudo publicar la ubicación", "error");
      }
    } catch {
      showToast("Ocurrió un error en la conexión", "error");
    }
  };
  const [toast, setToast] = useState({ visible: false, message: "", type: "success" });

  useEffect(() => {
    fetchOrders();
  }, []);

  const showToast = (message, type = "success") => {
    setToast({ visible: true, message, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 5000);
  };

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_URL}/getAllOrders`, {
        headers: {
          Authorization: token,
        },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
      } else {
        setOrders([]);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      showToast("Error al obtener las órdenes", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await fetch(`${API_URL}/updateOrderStatus/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        showToast(`Estado de la orden #${orderId} actualizado a ${newStatus}`);
        fetchOrders();
      } else {
        showToast("Error al actualizar la orden", "error");
      }
    } catch (error) {
      console.error("Error updating order:", error);
      showToast("Ocurrió un error en la conexión", "error");
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "#FFA500",
      confirmed: "#4CAF50",
      shipped: "#2196F3",
      delivered: "#8BC34A",
    };
    return colors[status] || "#999";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="admin-orders-container">
      {toast.visible && (
        <div className={`toast-notification toast-${toast.type}`}>
          {toast.type === "success" ? "✅" : "❌"} {toast.message}
        </div>
      )}

      <div className="orders-header-admin">
        <h2>Gestión de Órdenes</h2>
        <p>Administra las compras realizadas por tus clientes</p>
      </div>

      {isLoading ? (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Cargando órdenes...</p>
        </div>
      ) : orders.length > 0 ? (
        <div className="admin-orders-list">
          {orders.map((order) => (
            <div key={order.id} className="admin-order-card">
              <div className="admin-order-header">
                <div className="order-main-info">
                  <h3>Orden #{order.id}</h3>
                  <p className="order-date">{formatDate(order.created_at)}</p>
                  <div className="client-info">
                    <span className="client-icon">👤</span>
                    <span>{order.user_name || "Cliente"}</span>
                    <span className="client-email">({order.user_email || "N/A"})</span>
                  </div>
                </div>
                <div className="order-actions-info">
                  <div className="status-selector">
                    <label>Estado:</label>
                    <select
                      value={order.status}
                      onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                      style={{ borderLeft: `4px solid ${getStatusColor(order.status)}` }}
                    >
                      <option value="pending">Pendiente</option>
                      <option value="confirmed">Confirmado</option>
                      <option value="shipped">Enviado</option>
                      <option value="delivered">Entregado</option>
                      <option value="cancelled">Cancelado</option>
                    </select>
                  </div>
                  <span className="order-total-admin">{formatCOP(order.total)}</span>
                </div>
              </div>

              <button
                className="expand-admin-btn"
                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
              >
                {expandedOrder === order.id ? "Ocultar Detalles ▲" : "Ver Detalles ▼"}
              </button>

              {expandedOrder === order.id && (
                <div className="admin-order-details">
                  <div className="details-grid">
                    <div className="items-column">
                      <h4>Productos Comprados</h4>
                      <div className="admin-order-items">
                        {order.items && order.items.map((item) => (
                          <div key={item.id} className="admin-order-item">
                            <div className="item-details">
                              <p className="item-name">{item.name || `Producto #${item.product_id}`}</p>
                              <p className="item-meta">
                                {item.quantity} x {formatCOP(item.unit_price)}
                              </p>
                            </div>
                            <span className="item-subtotal">
                              {formatCOP(item.quantity * item.unit_price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="info-column">
                      <h4>Dirección de Envío</h4>
                      <div className="shipping-box">
                        <p>{order.shipping_address || "No especificada"}</p>
                      </div>

                    </div>
                  </div>

                  <div className="tracking-panel">
                    <div className="tracking-panel-form">
                      <h4>📍 Seguimiento para el cliente</h4>
                      <p className="tracking-hint">
                        Cuéntale dónde está su pedido. Lo verá en “Mis Órdenes”.
                      </p>
                      <div className="tracking-chips">
                        {locationSuggestions(order).map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setTrackField(order.id, "location", s)}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      <label>
                        ¿Dónde está ahora?
                        <input
                          type="text"
                          placeholder="Ej: Bodega Medellín · En reparto en Armenia"
                          value={track[order.id]?.location || ""}
                          onChange={(e) => setTrackField(order.id, "location", e.target.value)}
                        />
                      </label>
                      <label>
                        Nota (opcional)
                        <input
                          type="text"
                          placeholder="Ej: Llega mañana antes de las 6 p. m."
                          value={track[order.id]?.note || ""}
                          onChange={(e) => setTrackField(order.id, "note", e.target.value)}
                        />
                      </label>
                      <button type="button" onClick={() => publishTracking(order.id)}>
                        Publicar ubicación
                      </button>
                    </div>
                    <div className="tracking-panel-history">
                      <h4>Recorrido publicado</h4>
                      {order.tracking?.length ? (
                        <TrackingHistory events={order.tracking} />
                      ) : (
                        <p className="tracking-hint">Aún no has publicado ninguna ubicación.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="no-admin-orders">
          <p className="icon">🛒</p>
          <h3>Aún no hay órdenes</h3>
          <p>Las compras de tus clientes aparecerán aquí.</p>
        </div>
      )}
    </div>
  );
}
