import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { playNotifySound } from "../common/notifySound";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import "../styles/admin.css";

import AdminChat from "./AdminChat";
import AdminOrders from "./AdminOrders";
import SellerDashboard from "./SellerDashboard";
import { formatCOP } from "../common/formatCurrency";
import { API_URL, SERVER_URL } from "../common/api/config";

export default function AdminDashboard() {
  const { userData: user, logout: onLogout, token } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState("products"); // products | messages
  const [unreadMessages, setUnreadMessages] = useState(0);
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    stock: "",
    description: "",
    images: [],
    imageUrl: "",
    retainedImages: [],
  });
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState({
    visible: false,
    message: "",
    type: "success",
  });

  // Avisos de mensajes nuevos de clientes aunque no estés en la pestaña Mensajes
  useEffect(() => {
    if (!token) return;
    const myId = user?._id || user?.id;
    fetch(`${API_URL}/messages/admin`, {
      headers: { Authorization: token },
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && activeTabRef.current !== "messages") {
          setUnreadMessages(data.reduce((s, c) => s + (c.unread || 0), 0));
        }
      })
      .catch(() => {});
    const socket = io(SERVER_URL, { auth: { token: localStorage.getItem("token") } });
    socket.on("connect", () => socket.emit("join_admin", myId));
    socket.on("receive_message", (message) => {
      if (message.senderId === myId || message.senderId === "admin") return;
      if (activeTabRef.current !== "messages") {
        setUnreadMessages((n) => n + 1);
        showToast("💬 Nuevo mensaje de un cliente");
      }
      playNotifySound();
    });
    return () => socket.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?._id, user?.id]);

  useEffect(() => {
    if (activeTab === "messages") setUnreadMessages(0);
  }, [activeTab]);

  const showToast = (message, type = "success") => {
    setToast({ visible: true, message, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 5000);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_URL}/getProducts`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setProducts(data.map((p) => ({ ...p, sales: Number(p.sales) || 0, revenue: Number(p.revenue) || 0 })));
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === "file" && files) {
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, ...Array.from(files)],
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const removeNewImage = (index) => {
    setFormData((prev) => {
      const newImages = [...prev.images];
      newImages.splice(index, 1);
      return { ...prev, images: newImages };
    });
  };

  const removeRetainedImage = (urlToRemove) => {
    setFormData((prev) => ({
      ...prev,
      retainedImages: prev.retainedImages.filter((url) => url !== urlToRemove),
    }));
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.price || !formData.stock) return;

    try {
      const fd = new FormData();
      fd.append("name", formData.name);
      fd.append("price", formData.price);
      fd.append("stock", formData.stock);
      fd.append("description", formData.description);

      if (formData.images.length > 0) {
        formData.images.forEach((file) => {
          fd.append("images", file);
        });
      }

      const imageUrl = formData.imageUrl.trim();
      if (imageUrl) {
        if (!/^https?:\/\/\S+$/i.test(imageUrl) || imageUrl.length > 255) {
          showToast("El enlace de la imagen no es válido", "error");
          return;
        }
        fd.append("imageUrls", imageUrl);
      }

      if (editingId) {
        formData.retainedImages.forEach((url) => {
          fd.append("retainedImages", url);
        });

        const res = await fetch(
          `${API_URL}/updateProduct/${editingId}`,
          {
            method: "PUT",
            headers: {
              Authorization: token,
            },
            body: fd,
          },
        );
        if (res.ok) {
          setEditingId(null);
          setShowForm(false);
          fetchProducts();
          showToast("Producto actualizado correctamente");
        } else {
          showToast("Error al actualizar producto", "error");
        }
      } else {
        const res = await fetch(`${API_URL}/addProduct`, {
          method: "POST",
          headers: {
            Authorization: token,
          },
          body: fd,
        });
        if (res.ok) {
          setShowForm(false);
          fetchProducts();
          showToast("Producto creado correctamente");
        } else {
          showToast("Error al crear producto", "error");
        }
      }
      setFormData({
        name: "",
        price: "",
        stock: "",
        description: "",
        images: [],
        imageUrl: "",
        retainedImages: [],
      });
    } catch (error) {
      console.error(error);
      showToast("Ocurrió un error en la conexión", "error");
    }
  };

  const handleEditProduct = (product) => {
    setFormData({
      name: product.name,
      price: product.price.toString(),
      stock: product.stock.toString(),
      description: product.description || "",
      images: [],
      imageUrl: "",
      retainedImages:
        product.images && product.images.length > 0
          ? product.images.map((img) => img.url)
          : product.image
            ? [product.image]
            : [],
    });
    setEditingId(product.id);
    setShowForm(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este producto?")) return;
    try {
      const res = await fetch(`${API_URL}/deleteProduct/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: token,
        },
      });
      if (res.ok) {
        fetchProducts();
        showToast("Producto eliminado correctamente");
      } else {
        showToast("Error al eliminar producto", "error");
      }
    } catch (error) {
      console.error(error);
    }
  };

  const totalSales = products.reduce(
    (sum, p) => sum + (p.revenue || 0),
    0,
  );
  const totalProducts = products.reduce(
    (sum, p) => sum + parseInt(p.stock || 0),
    0,
  );
  const totalVentas = products.reduce((sum, p) => sum + p.sales, 0);

  return (
    <div className="admin-container">
      <aside className="admin-side">
        <div className="admin-side-logo">
          Shop<i>Hub</i>
        </div>
        <nav className="admin-tabs">
          <button
            className={`admin-tab ${activeTab === "products" ? "active" : ""}`}
            onClick={() => setActiveTab("products")}
          >
            <span>📦</span> Productos
          </button>
          <button
            className={`admin-tab ${activeTab === "orders" ? "active" : ""}`}
            onClick={() => setActiveTab("orders")}
          >
            <span>🛍️</span> Órdenes
          </button>
          <button
            className={`admin-tab ${activeTab === "messages" ? "active" : ""}`}
            onClick={() => setActiveTab("messages")}
          >
            <span>💬</span> Mensajes
            {unreadMessages > 0 && (
              <span className="unread-badge">{unreadMessages}</span>
            )}
          </button>
          <button
            className={`admin-tab ${activeTab === "stats" ? "active" : ""}`}
            onClick={() => setActiveTab("stats")}
          >
            <span>📈</span> Estadísticas
          </button>
        </nav>
        <div className="admin-side-foot">
          <button className="admin-side-link" onClick={toggleTheme}>
            {theme === "light" ? "🌙 Modo oscuro" : "☀️ Modo claro"}
          </button>
          <Link to="/" className="admin-side-link">
            ← Ver tienda
          </Link>
          <div className="admin-me">
            <div className="admin-avatar">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="admin-me-info">
              <b>{user?.name}</b>
              <span>Vendedor</span>
            </div>
            <button onClick={onLogout} title="Cerrar sesión">
              ⎋
            </button>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <section className="admin-banner">
          <h1>Hola, {user?.name || "vendedor"}</h1>
          <p>Esto es lo que pasa hoy en tu tienda.</p>
        </section>

        {activeTab === "orders" ? (
          <AdminOrders />
        ) : activeTab === "messages" ? (
          <AdminChat />
        ) : activeTab === "stats" ? (
          <SellerDashboard id_vendedor={user?._id || user?.id} />
        ) : (
          <>
            {/* Estadísticas */}
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">📦</div>
                <div className="stat-content">
                  <h3>{products.length}</h3>
                  <p>Productos</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📊</div>
                <div className="stat-content">
                  <h3>{formatCOP(totalSales)}</h3>
                  <p>Ventas Totales</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">🛍️</div>
                <div className="stat-content">
                  <h3>{totalVentas}</h3>
                  <p>Unidades Vendidas</p>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📈</div>
                <div className="stat-content">
                  <h3>{totalProducts}</h3>
                  <p>Stock Total</p>
                </div>
              </div>
            </section>

            {/* Botón Agregar Producto */}
            <div className="products-header">
              <h2>Mis Productos</h2>
              <button
                className="add-product-btn"
                onClick={() => {
                  setShowForm(!showForm);
                  setEditingId(null);
                  setFormData({
                    name: "",
                    price: "",
                    stock: "",
                    description: "",
                    images: [],
                    imageUrl: "",
                    retainedImages: [],
                  });
                }}
              >
                {showForm ? "✕ Cancelar" : "➕ Agregar Producto"}
              </button>
            </div>

            {/* Formulario */}
            {showForm && (
              <form className="product-form" onSubmit={handleAddProduct}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nombre del Producto</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleFormChange}
                      placeholder="Ej. Camiseta"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Precio</label>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleFormChange}
                      step="0.01"
                      placeholder="0.00"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Stock</label>
                    <input
                      type="number"
                      name="stock"
                      value={formData.stock}
                      onChange={handleFormChange}
                      placeholder="10"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Enlace de la imagen (opcional)</label>
                    <input
                      type="url"
                      name="imageUrl"
                      value={formData.imageUrl}
                      onChange={handleFormChange}
                      placeholder="https://ejemplo.com/foto.jpg"
                    />
                    {formData.imageUrl.trim() && (
                      <div className="image-preview-grid" style={{ marginTop: "10px" }}>
                        <div className="preview-item">
                          <img
                            src={formData.imageUrl.trim()}
                            alt="Vista previa del enlace"
                            className="preview-img"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className="form-group full-width"
                  style={{ marginBottom: "20px" }}
                >
                  <label>Descripción</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleFormChange}
                    rows={4}
                    maxLength={2000}
                    placeholder="Describe el producto: características, materiales, uso..."
                  />
                  <small className="field-hint">
                    {formData.description.length}/2000
                  </small>
                </div>

                <div
                  className="form-group full-width"
                  style={{ marginBottom: "20px" }}
                >
                  <label>Imágenes del Producto</label>
                  <div className="image-upload-container">
                    <div className="file-upload-wrapper">
                      <input
                        type="file"
                        className="file-input-hidden"
                        name="image"
                        multiple
                        onChange={handleFormChange}
                        accept="image/*"
                      />
                      <div className="upload-placeholder">
                        <span className="upload-icon">📸</span>
                        <p className="upload-text-main">
                          Haz clic o arrastra imágenes
                        </p>
                        <p className="upload-text-sub">
                          SVG, PNG, JPG o GIF (Max. 5MB)
                        </p>
                      </div>
                    </div>

                    {(formData.images.length > 0 ||
                      formData.retainedImages.length > 0) && (
                      <div className="image-preview-grid">
                        {formData.retainedImages.map((url, idx) => (
                          <div className="preview-item" key={`ret-${idx}`}>
                            <img
                              src={url}
                              alt="Preview"
                              className="preview-img"
                            />
                            <button
                              type="button"
                              className="remove-image-btn"
                              onClick={() => removeRetainedImage(url)}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        {formData.images.map((file, idx) => (
                          <div className="preview-item" key={`new-${idx}`}>
                            <img
                              src={URL.createObjectURL(file)}
                              alt="Preview"
                              className="preview-img"
                            />
                            <button
                              type="button"
                              className="remove-image-btn"
                              onClick={() => removeNewImage(idx)}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button type="submit" className="submit-btn">
                  {editingId ? "📝 Actualizar" : "➕ Agregar"}
                </button>
              </form>
            )}

            {/* Tabla de Productos */}
            <div className="products-table">
              {isLoading ? (
                <p style={{ textAlign: "center", padding: "20px" }}>
                  Cargando productos...
                </p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Producto</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Vendidas</th>
                      <th>Ingresos</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td className="product-image">
                          <img
                            src={
                              product.image ||
                              (product.images && product.images.length > 0
                                ? product.images[0].url
                                : "https://via.placeholder.com/150")
                            }
                            alt={product.name}
                          />
                        </td>
                        <td className="product-name">{product.name}</td>
                        <td className="product-price">
                          {formatCOP(product.price)}
                        </td>
                        <td className="product-stock">
                          <span
                            className={
                              product.stock > 20
                                ? "stock-high"
                                : product.stock > 5
                                  ? "stock-medium"
                                  : "stock-low"
                            }
                          >
                            {product.stock}
                          </span>
                        </td>
                        <td className="product-sales">{product.sales}</td>
                        <td className="product-revenue">
                          {formatCOP(product.revenue || 0)}
                        </td>
                        <td className="actions">
                          <button
                            className="btn-edit"
                            onClick={() => handleEditProduct(product)}
                            title="Editar"
                          >
                            ✏️
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDeleteProduct(product.id)}
                            title="Eliminar"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    ))}
                    {products.length === 0 && (
                      <tr>
                        <td colSpan="7" style={{ textAlign: "center" }}>
                          No hay productos creados
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </main>

      {/* Toast Notification */}
      {toast.visible && (
        <div className={`toast-notification toast-${toast.type}`}>
          {toast.type === "success" ? "✅" : "❌"} {toast.message}
        </div>
      )}
    </div>
  );
}
