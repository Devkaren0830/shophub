import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  getMyOrders,
  fetchSellerProfile,
  createCheckoutSession,
  updateOrderStatus,
} from "../common/api/orders";
import { handleImageError } from "../common/imagePlaceholder";
import { useAuth } from "../context/AuthContext";
import Header from "./Header";
import TrackingHistory from "./TrackingHistory";
import ReviewModal from "./ReviewModal";
import { getMyReviews } from "../common/api/reviews";
import "../styles/myorders.css";
import "../styles/store.css";
import { formatCOP } from "../common/formatCurrency";

const STAGES = [
  { key: "pending", label: "Pedido realizado", icon: "🧾" },
  { key: "confirmed", label: "Pago confirmado", icon: "✅" },
  { key: "shipped", label: "En camino", icon: "🚚" },
  { key: "delivered", label: "Entregado", icon: "📦" },
];

const STATUS_TABS = [
  { key: "all", label: "Todas", icon: "📋" },
  { key: "pending", label: "Por pagar", icon: "🧾" },
  { key: "confirmed", label: "Preparando", icon: "✅" },
  { key: "shipped", label: "En camino", icon: "🚚" },
  { key: "delivered", label: "Entregadas", icon: "📦" },
  { key: "cancelled", label: "Canceladas", icon: "✕" },
];

const STATUS_INFO = {
  pending: {
    title: "Esperando tu pago",
    text: "Tu pedido está reservado. Completa el pago para que lo preparemos.",
  },
  confirmed: {
    title: "Pago confirmado",
    text: "Estamos preparando tu pedido para enviarlo.",
  },
  shipped: {
    title: "Tu pedido va en camino",
    text: "Ya salió de la tienda. Pronto llegará a tu dirección.",
  },
  delivered: {
    title: "Pedido entregado",
    text: "¡Disfrútalo! Si algo no está bien, escríbenos al chat.",
  },
  cancelled: {
    title: "Pedido cancelado",
    text: "Este pedido fue cancelado. Puedes hacer uno nuevo cuando quieras.",
  },
};

// Seguimiento del pedido, al estilo de las tiendas en línea
function OrderTracker({ status }) {
  const info = STATUS_INFO[status] || STATUS_INFO.pending;
  const current = STAGES.findIndex((s) => s.key === status);
  return (
    <div className={`order-tracker${status === "cancelled" ? " is-cancelled" : ""}`}>
      <div className="tracker-message">
        <strong>{info.title}</strong>
        <span>{info.text}</span>
      </div>
      {status !== "cancelled" && (
        <ol className="tracker-steps">
          {STAGES.map((st, i) => (
            <li
              key={st.key}
              className={i < current ? "done" : i === current ? "current" : ""}
            >
              <span className="tracker-dot">{i <= current ? st.icon : i + 1}</span>
              <span className="tracker-label">{st.label}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [myReviews, setMyReviews] = useState({}); // product_id -> reseña
  const [reviewing, setReviewing] = useState(null); // item que se está calificando
  const [searchParams, setSearchParams] = useSearchParams();
  const [notification, setNotification] = useState("");
  const { userData: user, logout: onLogout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const paymentStatus = searchParams.get("payment_status");

  useEffect(() => {
    getMyReviews()
      .then((rows) =>
        setMyReviews(Object.fromEntries(rows.map((r) => [r.product_id, r]))),
      )
      .catch((e) => console.error("Error cargando mis reseñas:", e));
  }, []);

  useEffect(() => {
    if (paymentStatus) {
      const orderId = searchParams.get("orderId");
      const handleStatusUpdate = async (newStatus) => {
        if (orderId) {
          try {
            await updateOrderStatus(orderId, newStatus);
          } catch (e) {
            console.error("Error actualizando estado:", e);
          }
        }
      };

      if (paymentStatus === "success") {
        setNotification(
          "🎉 ¡Tu pago ha sido procesado con éxito! Tu orden está confirmada.",
        );
        handleStatusUpdate("confirmed");
      } else if (paymentStatus === "cancelled") {
        setNotification("❌ Pago cancelado. La orden sigue pendiente.");
        handleStatusUpdate("cancelled");
      } else if (paymentStatus === "failure") {
        setNotification(
          "❌ El pago no pudo completarse. Por favor, inténtalo de nuevo.",
        );
      } else if (paymentStatus === "pending") {
        setNotification(
          "⏳ Tu pago está pendiente de confirmación. Te notificaremos cuando se apruebe.",
        );
      }

      setTimeout(() => {
        setNotification("");
        fetchOrders();
      }, 10000);

      const timer = setTimeout(() => {
        setSearchParams({});
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [paymentStatus, setSearchParams, searchParams]);

  const handlePayOrder = async (orderId) => {
    try {
      setIsLoading(true);
      const payment = await createCheckoutSession(orderId);
      const paymentData = payment.data;

      if (paymentData.url) {
        window.location.href = paymentData.url;
      } else {
        setNotification("❌ No se pudo iniciar el proceso de pago.");
      }
    } catch (error) {
      console.error("Error al iniciar el pago:", error);
      alert("Hubo un error al iniciar el pago.");
    } finally {
      setIsLoading(false);
      setTimeout(() => setNotification(""), 5000);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Revisa cada 20 s si cambió el estado de algún pedido y avisa
  const lastStatus = useRef({});
  useEffect(() => {
    orders.forEach((o) => {
      const prev = lastStatus.current[o.id];
      if (prev && prev !== o.status) {
        const info = STATUS_INFO[o.status];
        if (info) {
          setNotification(`📣 Orden #${o.id}: ${info.title}. ${info.text}`);
          setTimeout(() => setNotification(""), 12000);
        }
      }
      lastStatus.current[o.id] = o.status;
    });
  }, [orders]);

  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const data = await getMyOrders();
        if (data) setOrders(data);
      } catch {
        /* se reintenta en el siguiente ciclo */
      }
    }, 20000);
    return () => clearInterval(t);
  }, []);

  const fetchOrders = async () => {
    try {
      setIsLoading(true);
      const data = await getMyOrders();
      setOrders(data || []);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const countByStatus = (key) =>
    key === "all" ? orders.length : orders.filter((o) => o.status === key).length;
  const visibleOrders =
    statusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const getStatusColor = (status) => {
    const colors = {
      pending: "#FFA500",
      confirmed: "#4CAF50",
      shipped: "#2196F3",
      delivered: "#8BC34A",
      cancelled: "#d92d20",
    };
    return colors[status] || "#999";
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleContactSeller = async (order) => {
    // Nombre del vendedor del pedido (si falla, se abre igual como "Vendedor")
    let sellerName = "";
    try {
      const res = await fetchSellerProfile(order.id);
      sellerName = res?.data?.[0]?.name || "";
    } catch {
      /* sin nombre */
    }
    // Abre el chat del vendedor (widget de soporte) con el pedido como contexto
    window.dispatchEvent(
      new CustomEvent("open-seller-chat", {
        detail: {
          sellerName,
          draft: `Hola, tengo una consulta sobre mi pedido #${order.id}.`,
        },
      }),
    );
  };

  return (
    <div className="store-container">
      <Header
        user={user}
        onLogout={onLogout}
        cartCount={0}
        onCartClick={() => navigate("/")}
        onHomeClick={() => navigate("/")}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />

      <main
        className={`myorders-container ${isMobileMenuOpen ? "menu-open" : ""}`}
      >
        <div className="myorders-header">
          <h2>📦 Mis Órdenes</h2>
        </div>

        {notification && (
          <div className={`payment-notification-banner ${paymentStatus}`}>
            <p>{notification}</p>
          </div>
        )}

        {isLoading ? (
          <div className="loading-orders">
            <p>Cargando órdenes...</p>
          </div>
        ) : orders.length > 0 ? (
          <>
          <div className="status-tabs" role="tablist" aria-label="Filtrar pedidos por estado">
            {STATUS_TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={statusFilter === t.key}
                className={`status-tab${statusFilter === t.key ? " active" : ""}`}
                onClick={() => setStatusFilter(t.key)}
              >
                <span aria-hidden="true">{t.icon}</span> {t.label}
                <span className="status-tab-count">{countByStatus(t.key)}</span>
              </button>
            ))}
          </div>
          {visibleOrders.length === 0 && (
            <div className="no-orders">
              <p className="no-orders-icon">📭</p>
              <p className="no-orders-text">No tienes pedidos en este estado</p>
            </div>
          )}
          <div className="orders-list">
            {visibleOrders.map((order) => (
              <div key={order.id} className="order-card">
                <div className="order-header">
                  <div className="order-info">
                    <h3>Orden #{order.id}</h3>
                    <p className="order-date">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="order-status">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(order.status) }}
                    >
                      {(STATUS_INFO[order.status]?.title || order.status).toUpperCase()}
                    </span>
                    <span className="order-total">
                      {formatCOP(order.total)}
                    </span>
                  </div>
                </div>

                <OrderTracker status={order.status} />
                {order.tracking?.length > 0 && (
                  <div className="where-now">
                    <span>📍 Ahora está en</span>
                    <strong>{order.tracking[0].location}</strong>
                    {order.tracking[0].note && <em>{order.tracking[0].note}</em>}
                  </div>
                )}

                {order.status === "delivered" &&
                  order.items?.some((it) => !myReviews[it.product_id]) && (
                    <div className="review-prompt">
                      <div>
                        <strong>⭐ ¡Tu pedido llegó! ¿Qué tal estuvo?</strong>
                        <span>Tu opinión ayuda a otros compradores.</span>
                      </div>
                      <button
                        onClick={() => {
                          setExpandedOrder(order.id);
                          setReviewing(
                            order.items.find((it) => !myReviews[it.product_id]),
                          );
                        }}
                      >
                        Calificar ahora
                      </button>
                    </div>
                  )}

                <button
                  className="expand-btn"
                  onClick={() =>
                    setExpandedOrder(
                      expandedOrder === order.id ? null : order.id,
                    )
                  }
                >
                  {expandedOrder === order.id ? "▼" : "▶"} Ver detalles
                </button>

                {expandedOrder === order.id && (
                  <div className="order-details">
                    {order.items && order.items.length > 0 ? (
                      <div className="order-items">
                        <h4>Productos:</h4>
                        {order.items.map((item) => (
                          <div key={item.id} className="order-item">
                            {item.image && (
                              <img
                                src={item.image}
                                alt="product"
                                className="item-image"
                                onError={handleImageError}
                              />
                            )}
                            <div className="item-info">
                              <p className="item-name">
                                {item.name || `Producto #${item.product_id}`}
                              </p>
                              <p className="item-qty">
                                Cantidad: {item.quantity}
                              </p>
                              <p className="item-price">
                                {formatCOP(item.unit_price)}
                              </p>
                              {order.status === "delivered" &&
                                (myReviews[item.product_id] ? (
                                  <div className="item-reviewed">
                                    <span className="stars">
                                      {"★".repeat(myReviews[item.product_id].rating)}
                                      {"☆".repeat(5 - myReviews[item.product_id].rating)}
                                    </span>
                                    Tu reseña
                                    <button onClick={() => setReviewing(item)}>
                                      Editar
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    className="item-review-btn"
                                    onClick={() => setReviewing(item)}
                                  >
                                    ⭐ Calificar producto
                                  </button>
                                ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {(order.tracking?.length > 0 || order.shipping_address) && (
                      <div className="shipping-info">
                        <h4>Recorrido del pedido:</h4>
                        <TrackingHistory
                          events={order.tracking}
                          destination={(order.shipping_address || "").split("\n")[2]}
                        />
                      </div>
                    )}

                    {order.shipping_address && (
                      <div className="shipping-info">
                        <h4>Dirección de Envío:</h4>
                        <p>{order.shipping_address}</p>
                      </div>
                    )}

                    <div className="order-summary">
                      <p>
                        <strong>
                          Total: {formatCOP(order.total)}
                        </strong>
                      </p>
                      {order.status === "pending" && (
                        <button
                          className="pay-now-btn"
                          onClick={() => handlePayOrder(order.id)}
                          disabled={isLoading}
                        >
                          💳 Pagar con Stripe
                        </button>
                      )}
                      <button
                        className="contact-seller-btn"
                        onClick={() => handleContactSeller(order)}
                      >
                        📩 Contactar Vendedor
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
          </>
        ) : (
          <div className="no-orders">
            <p className="no-orders-icon">📦</p>
            <p className="no-orders-text">No tienes órdenes aún</p>
            <p className="no-orders-subtitle">¡Comienza a comprar ahora!</p>
          </div>
        )}
      </main>

      {reviewing && (
        <ReviewModal
          item={reviewing}
          existing={myReviews[reviewing.product_id]}
          onClose={() => setReviewing(null)}
          onSaved={(r) => {
            setMyReviews((prev) => ({ ...prev, [r.product_id]: r }));
            setReviewing(null);
            setNotification("⭐ ¡Gracias por tu reseña!");
            setTimeout(() => setNotification(""), 4000);
          }}
        />
      )}

    </div>
  );
}
