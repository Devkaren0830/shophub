import React, { useState, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { DollarSign, ShoppingBag, TrendingUp, Package, Calendar } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useAuth } from "../context/AuthContext";
import "../styles/SellerDashboard.css";
import { formatCOP } from "../common/formatCurrency";
import { API_URL } from "../common/api/config";

// ── Variantes de animación (Framer Motion) ────────────────────────────────────
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

// Helper para fecha en formato YYYY-MM-DD
const getTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Helper para mes en formato YYYY-MM
const getCurrentMonthString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const formatCurrency = formatCOP;

// ── Tooltip personalizado para la gráfica ─────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip-container">
        <p className="tooltip-label">{label}</p>
        <p className="tooltip-value">{formatCurrency(payload[0].value)}</p>
      </div>
    );
  }
  return null;
};

// ── Componente principal ──────────────────────────────────────────────────────
const SellerDashboard = ({ id_vendedor }) => {
  const { token, userData } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rango, setRango] = useState("mes"); // 'hoy' | 'semana' | 'mes' | 'dia_especifico' | 'mes_especifico'
  const [fechaSeleccionada, setFechaSeleccionada] = useState("");

  const sellerId = id_vendedor || userData?._id || userData?.id;

  useEffect(() => {
    if (!sellerId) {
      setError("No se pudo identificar el ID del vendedor.");
      setLoading(false);
      return;
    }

    const fetchEstadisticas = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = { rango };
        if (rango === "dia_especifico" || rango === "mes_especifico") {
          params.fecha = fechaSeleccionada;
        }

        const response = await axios.get(
          `${API_URL}/estadisticas/${sellerId}`,
          {
            params,
            headers: { Authorization: token },
          },
        );

        if (response.data.success) {
          setData(response.data.data);
        } else {
          setError("No se pudieron cargar los datos.");
        }
      } catch (err) {
        console.error("Error cargando estadísticas:", err);
        setError("Error de conexión al obtener estadísticas.");
      } finally {
        setLoading(false);
      }
    };

    fetchEstadisticas();
  }, [sellerId, token, rango, fechaSeleccionada]);

  if (loading && !data) {
    return (
      <div className="loading-container">
        <div className="spinner" />
        <p>Calculando estadísticas en tiempo real...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-empty-error">
        <p>{error}</p>
        <button onClick={() => setRango(rango)} className="retry-btn">
          Reintentar
        </button>
      </div>
    );
  }

  const descargarExcel = async () => {
    try {
      const res = await axios.get(`${API_URL}/download-excel`, {
        headers: { Authorization: token },
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "reporte-ventas.xlsx";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("No se pudo descargar el reporte:", e);
      alert("No se pudo descargar el reporte de Excel.");
    }
  };

  const metricas = data?.metricas || { totalVendido: 0, ingresosTotales: 0, totalStock: 0 };
  const topProductos = data?.topProductos || [];
  const grafica = data?.grafica || [];

  // Título del gráfico dinámico
  const getChartTitle = () => {
    if (rango === "hoy") return "Ventas por hora (Hoy)";
    if (rango === "semana") return "Ventas de los últimos 7 días";
    if (rango === "mes") return "Ventas de este mes";
    if (rango === "dia_especifico") return `Ventas por hora (${fechaSeleccionada})`;
    if (rango === "mes_especifico") return `Ventas del mes (${fechaSeleccionada})`;
    return "Ventas";
  };

  return (
    <div className="dashboard-container">
      {/* CABECERA Y FILTROS */}
      <div className="dashboard-header-flex">
        <div className="dashboard-header-text">
          <motion.h1
            className="dashboard-title"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            Panel de Estadísticas
          </motion.h1>
          <motion.p
            className="dashboard-subtitle"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            Monitorea el volumen de ventas, ingresos totales y productos más populares.
          </motion.p>
        </div>

        {/* SELECTOR DE FILTRO DE FECHAS */}
        <motion.div
          className="filter-group"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <button
            className={`filter-btn ${rango === "hoy" ? "active" : ""}`}
            onClick={() => setRango("hoy")}
          >
            Hoy
          </button>
          <button
            className={`filter-btn ${rango === "semana" ? "active" : ""}`}
            onClick={() => setRango("semana")}
          >
            Semana
          </button>
          <button
            className={`filter-btn ${rango === "mes" ? "active" : ""}`}
            onClick={() => setRango("mes")}
          >
            Mes
          </button>
          <button
            className={`filter-btn ${rango === "dia_especifico" ? "active" : ""}`}
            onClick={() => {
              setRango("dia_especifico");
              if (fechaSeleccionada.length !== 10) {
                setFechaSeleccionada(getTodayString());
              }
            }}
          >
            Día Específico
          </button>
          <button
            className={`filter-btn ${rango === "mes_especifico" ? "active" : ""}`}
            onClick={() => {
              setRango("mes_especifico");
              if (fechaSeleccionada.length !== 7) {
                setFechaSeleccionada(getCurrentMonthString());
              }
            }}
          >
            Mes Específico
          </button>
          <button className="filter-btn" onClick={descargarExcel}>
            ⬇ Descargar Excel
          </button>
        </motion.div>
      </div>

      {/* SELECTOR DE FECHA / MES ADICIONAL */}
      {(rango === "dia_especifico" || rango === "mes_especifico") && (
        <motion.div
          className="date-picker-subcontainer"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <span className="picker-label">
            {rango === "dia_especifico" ? "Selecciona el día:" : "Selecciona el mes:"}
          </span>
          <input
            type={rango === "dia_especifico" ? "date" : "month"}
            value={fechaSeleccionada}
            onChange={(e) => setFechaSeleccionada(e.target.value)}
            className="picker-input"
          />
        </motion.div>
      )}

      {/* TARJETAS DE RESUMEN */}
      <motion.div
        className="metrics-grid"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Total ventas del rango */}
        <motion.div className="metric-card" variants={cardVariants}>
          <div className="metric-icon-wrapper sales-icon">
            <ShoppingBag size={24} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Total Ventas</span>
            <h3 className="metric-value">
              {metricas.totalVendido} <span className="metric-unit">uds</span>
            </h3>
          </div>
        </motion.div>

        {/* Ingresos totales */}
        <motion.div className="metric-card" variants={cardVariants}>
          <div className="metric-icon-wrapper revenue-icon">
            <DollarSign size={24} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Ingresos Totales</span>
            <h3 className="metric-value">
              {formatCurrency(metricas.ingresosTotales)}
            </h3>
          </div>
        </motion.div>

        {/* Total productos en inventario */}
        <motion.div className="metric-card" variants={cardVariants}>
          <div className="metric-icon-wrapper stock-icon">
            <Package size={24} />
          </div>
          <div className="metric-content">
            <span className="metric-label">En Inventario</span>
            <h3 className="metric-value">
              {metricas.totalStock} <span className="metric-unit">uds</span>
            </h3>
          </div>
        </motion.div>
      </motion.div>

      {/* SECCIÓN PRINCIPAL: GRÁFICA + TOP PRODUCTOS */}
      <div className="dashboard-grid-main">
        {/* GRÁFICA DE VENTAS */}
        <motion.div
          className="chart-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <h2 className="chart-title">{getChartTitle()}</h2>
          <div className="chart-container">
            {grafica.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={grafica}
                  margin={{ top: 10, right: 10, bottom: 5, left: -10 }}
                >
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d4a73a" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#d4a73a" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255, 255, 255, 0.05)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="punto_temporal"
                    stroke="#8b8a85"
                    tick={{ fill: "#8b8a85", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#8b8a85"
                    tick={{ fill: "#8b8a85", fontSize: 11 }}
                    tickFormatter={(val) =>
                      val >= 1000000 ? `$${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `$${(val / 1000).toFixed(0)}k` : `$${val}`
                    }
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="total_ventas"
                    stroke="#d4a73a"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorSales)"
                    dot={{
                      r: 4,
                      fill: "#0f0f12",
                      stroke: "#d4a73a",
                      strokeWidth: 2,
                    }}
                    activeDot={{
                      r: 6,
                      fill: "#d4a73a",
                      stroke: "#fff",
                      strokeWidth: 1,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="no-chart-data">
                <Calendar size={48} />
                <p>No se registran ventas en este período</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* TOP 5 PRODUCTOS MÁS VENDIDOS */}
        <motion.div
          className="top-products-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="top-products-header">
            <h2 className="section-title">Top 5 Más Vendidos</h2>
            <span className="badge-purple">Filtrado</span>
          </div>

          <div className="top-products-list-wrapper">
            {topProductos.length > 0 ? (
              <table className="top-products-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Vendido</th>
                    <th>Ingresos</th>
                  </tr>
                </thead>
                <tbody>
                  {topProductos.map((prod) => (
                    <tr key={prod.id}>
                      <td>
                        <div className="product-info-cell">
                          <img
                            src={prod.image || "https://via.placeholder.com/60"}
                            alt={prod.name}
                            className="top-product-img"
                          />
                          <div className="product-meta">
                            <span className="top-product-name">{prod.name}</span>
                            <span className="top-product-price">
                              {formatCurrency(prod.price)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="top-product-sales-col">
                        <span className="sales-number">{prod.total_vendido}</span>
                        <span className="sales-subtext">uds</span>
                      </td>
                      <td className="top-product-revenue-col">
                        {formatCurrency(prod.ingresos_producto)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="no-top-data">
                <TrendingUp size={48} />
                <p>No hay suficientes datos de ventas para mostrar los productos más vendidos.</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SellerDashboard;
