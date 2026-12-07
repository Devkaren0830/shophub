import { useState, useEffect } from "react";
import {
  getDepartments,
  getMunicipalities,
  getNeighborhoods,
  searchNeighborhoods,
} from "../common/api/locations";
import { createOrder, createCheckoutSession } from "../common/api/orders";
import Autocomplete from "./Autocomplete";
import { handleImageError } from "../common/imagePlaceholder";
import "../styles/cart.css";
import { formatCOP } from "../common/formatCurrency";

const FALLBACK_DEPARTMENTS = [
  "Amazonas", "Antioquia", "Arauca", "Atlántico", "Bogotá D.C.", "Bolívar",
  "Boyacá", "Caldas", "Caquetá", "Casanare", "Cauca", "Cesar", "Chocó",
  "Córdoba", "Cundinamarca", "Guainía", "Guaviare", "Huila", "La Guajira",
  "Magdalena", "Meta", "Nariño", "Norte de Santander", "Putumayo", "Quindío",
  "Risaralda", "San Andrés y Providencia", "Santander", "Sucre", "Tolima",
  "Valle del Cauca", "Vaupés", "Vichada",
];

const DELIVERY_OPTIONS = [
  {
    id: "domicilio",
    title: "Envío a domicilio",
    desc: "Llega en 3 a 5 días hábiles a la dirección que indiques.",
    price: 0,
  },
  {
    id: "retiro",
    title: "Retiro en tienda",
    desc: "Recoge tu pedido cuando esté listo, sin costo.",
    price: 0,
  },
];

const DOC_TYPES = [
  { value: "CC", label: "Cédula de ciudadanía" },
  { value: "CE", label: "Cédula de extranjería" },
  { value: "NIT", label: "NIT" },
  { value: "PAS", label: "Pasaporte" },
];

const STEPS = ["Carrito", "Dirección", "Entrega", "Pago"];

const emptyForm = {
  fullName: "",
  docType: "CC",
  docNumber: "",
  phone: "",
  department: "",
  city: "",
  neighborhood: "",
  address: "",
  details: "",
  addressType: "Casa",
  notes: "",
};

// Definido fuera del componente para no perder el foco al escribir
function Field({ ctx, name, label, placeholder, full, ...rest }) {
  const { form, setField, fieldErrors, isLoading } = ctx;
  return (
    <div className={`form-field${full ? " full" : ""}${fieldErrors[name] ? " has-error" : ""}`}>
      <label htmlFor={`ship-${name}`}>{label}</label>
      <input
        id={`ship-${name}`}
        value={form[name]}
        onChange={setField(name)}
        placeholder={placeholder}
        disabled={isLoading}
        {...rest}
      />
      {fieldErrors[name] && <span className="field-error">{fieldErrors[name]}</span>}
    </div>
  );
}

export default function Cart({ items, onRemove, onUpdateQuantity, onOrderComplete }) {
  const [step, setStep] = useState(0); // 0 carrito · 1 dirección · 2 entrega · 3 pago
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [delivery, setDelivery] = useState("domicilio");
  const [accepted, setAccepted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [departments, setDepartments] = useState(
    FALLBACK_DEPARTMENTS.map((name) => ({ id: null, name })),
  );
  const [municipalities, setMunicipalities] = useState([]);
  const [neighborhoods, setNeighborhoods] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingBarrios, setLoadingBarrios] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryOption = DELIVERY_OPTIONS.find((d) => d.id === delivery);
  // El backend y Stripe cobran solo la suma de los productos (envío gratis).
  const finalTotal = total;

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
  }, []);

  const selectDepartment = async (name) => {
    const dep = departments.find((d) => d.name === name);
    setForm({ ...form, department: name, city: "", neighborhood: "" });
    setFieldErrors({ ...fieldErrors, department: "", city: "" });
    setMunicipalities([]);
    setNeighborhoods([]);
    if (!dep?.id) return;
    setLoadingCities(true);
    try {
      setMunicipalities(await getMunicipalities(dep.id));
    } catch {
      setMunicipalities([]);
    } finally {
      setLoadingCities(false);
    }
  };

  const selectCity = async (name) => {
    setForm({ ...form, city: name, neighborhood: "" });
    setFieldErrors({ ...fieldErrors, city: "" });
    setNeighborhoods([]);
    if (!name) return;
    setLoadingBarrios(true);
    setNeighborhoods(await getNeighborhoods(name, form.department));
    setLoadingBarrios(false);
  };

  const setField = (name) => (e) => {
    setForm({ ...form, [name]: e.target.value });
    if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: "" });
  };

  const validateAddress = () => {
    const errs = {};
    if (form.fullName.trim().length < 3) errs.fullName = "Escribe tu nombre completo";
    if (!/^[0-9A-Za-z-]{5,15}$/.test(form.docNumber.trim()))
      errs.docNumber = "Documento no válido";
    if (!/^[0-9+\s-]{7,15}$/.test(form.phone.trim())) errs.phone = "Teléfono no válido";
    if (!form.department) errs.department = "Selecciona el departamento";
    if (!form.city.trim()) errs.city = "Indica la ciudad";
    if (form.address.trim().length < 5) errs.address = "Indica la dirección";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const goTo = (n) => {
    setError("");
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const next = () => {
    if (step === 0) return goTo(1);
    if (step === 1) {
      if (!validateAddress()) {
        setError("Revisa los campos marcados en rojo");
        return;
      }
      return goTo(2);
    }
    if (step === 2) return goTo(3);
  };

  // El backend guarda una sola cadena de envío: se compone con los campos
  const buildShippingAddress = () =>
    [
      `${form.fullName.trim()} · ${form.docType} ${form.docNumber.trim()} · Tel: ${form.phone.trim()}`,
      delivery === "retiro"
        ? "Entrega: Retiro en tienda"
        : `${form.address.trim()}${form.details.trim() ? `, ${form.details.trim()}` : ""} (${form.addressType})`,
      `${form.neighborhood.trim() ? `${form.neighborhood.trim()}, ` : ""}${form.city.trim()}, ${form.department}`,
      form.notes.trim() ? `Notas: ${form.notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

  const handleCheckout = async () => {
    if (items.length === 0) {
      setError("El carrito está vacío");
      return;
    }
    if (!accepted) {
      setError("Acepta los términos y condiciones para continuar");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const orderItems = items.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));

      const response = await createOrder(orderItems, buildShippingAddress());

      // createCheckoutSession devuelve la respuesta de axios: la URL viene en .data
      const paymentData = (await createCheckoutSession(response.orderId)).data;

      setSuccess(true);
      setForm(emptyForm);

      setTimeout(() => {
        items.forEach((item) => onRemove(item.id));
        if (onOrderComplete) onOrderComplete();
        if (paymentData.url) {
          window.location.href = paymentData.url;
        } else {
          setError("No se pudo iniciar el proceso de pago.");
        }
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || "Error al crear la orden");
      console.error("Error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const ctx = { form, setField, fieldErrors, isLoading };

  if (items.length === 0 && !success) {
    return (
      <main className="cart-container">
        <div className="empty-cart">
          <p className="empty-cart-icon">🛍️</p>
          <p className="empty-cart-text">Tu carrito está vacío</p>
          <p className="empty-cart-subtitle">¡Comienza a comprar ahora!</p>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-container">
      {/* Progreso */}
      <ol className="checkout-steps">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={`${i === step ? "current" : ""} ${i < step ? "done" : ""}`}
          >
            <button
              type="button"
              disabled={i >= step || isLoading}
              onClick={() => goTo(i)}
            >
              <span className="step-dot">{i < step ? "✓" : i + 1}</span>
              <span className="step-label">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      {success && (
        <div className="success-message">
          <p>✓ ¡Orden creada! Te llevamos al pago seguro…</p>
        </div>
      )}
      {error && (
        <div className="error-message">
          <p>✕ {error}</p>
        </div>
      )}

      <div className="cart-content">
        <div className="cart-left">
          {/* ---------- PASO 0: CARRITO ---------- */}
          {step === 0 && (
            <>
              <div className="cart-header">
                <h2>Tu carrito</h2>
                <span className="cart-items-count">
                  {cartCount} {cartCount === 1 ? "artículo" : "artículos"}
                </span>
              </div>
              <div className="cart-items">
                {items.map((item) => (
                  <div key={item.id} className="cart-item">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="cart-item-image"
                      onError={handleImageError}
                    />
                    <div className="cart-item-details">
                      <h4>{item.name}</h4>
                      <p className="item-price">{formatCOP(item.price)} c/u</p>
                      <p className="item-ship">Envío gratis</p>
                    </div>
                    <div className="cart-item-quantity">
                      <button
                        onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                        className="qty-btn"
                        disabled={isLoading}
                      >
                        −
                      </button>
                      <span className="qty-value">{item.quantity}</span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        className="qty-btn"
                        disabled={isLoading}
                      >
                        +
                      </button>
                    </div>
                    <div className="cart-item-total">
                      <span>{formatCOP(Number(item.price) * item.quantity)}</span>
                    </div>
                    <button
                      onClick={() => onRemove(item.id)}
                      className="remove-btn"
                      disabled={isLoading}
                      title="Quitar"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <div className="trust-row">
                <div><b>Compra protegida</b><span>Recibe el producto o te devolvemos tu dinero.</span></div>
                <div><b>Pago seguro</b><span>Procesado por Stripe con cifrado.</span></div>
                <div><b>Envío gratis</b><span>En todos tus pedidos.</span></div>
              </div>
            </>
          )}

          {/* ---------- PASO 1: DIRECCIÓN ---------- */}
          {step === 1 && (
            <section className="checkout-card">
              <div className="checkout-card-head">
                <h3>¿Dónde recibes tu compra?</h3>
                <p>Ingresa los datos de quien recibirá el pedido.</p>
              </div>

              <h4 className="group-title">Datos de contacto</h4>
              <div className="form-grid">
                <Field ctx={ctx} name="fullName" label="Nombre y apellido" placeholder="Ana Gómez" full autoComplete="name" />
                <Autocomplete
                  id="ship-docType"
                  label="Tipo de documento"
                  value={form.docType}
                  onChange={(v) => setForm({ ...form, docType: v || "CC" })}
                  options={DOC_TYPES}
                  placeholder="Tipo de documento"
                />
                <Field ctx={ctx} name="docNumber" label="Número de documento" placeholder="1020304050" inputMode="numeric" />
                <Field ctx={ctx} name="phone" label="Teléfono de contacto" placeholder="300 123 4567" autoComplete="tel" inputMode="tel" full />
              </div>

              <h4 className="group-title">Dirección</h4>
              <div className="form-grid">
                <Autocomplete
                  id="ship-department"
                  label="Departamento"
                  value={form.department}
                  onChange={selectDepartment}
                  options={departments.map((d) => d.name)}
                  placeholder="Busca tu departamento"
                  error={fieldErrors.department}
                />
                <Autocomplete
                  id="ship-city"
                  label="Municipio"
                  value={form.city}
                  onChange={selectCity}
                  options={municipalities.map((m) => m.name)}
                  disabled={!form.department || municipalities.length === 0}
                  loading={loadingCities}
                  placeholder={
                    !form.department
                      ? "Primero elige el departamento"
                      : loadingCities
                        ? "Cargando municipios…"
                        : "Busca tu municipio"
                  }
                  error={fieldErrors.city}
                />
                <Autocomplete
                  id="ship-neighborhood"
                  label="Barrio (opcional)"
                  value={form.neighborhood}
                  onChange={(v) => setForm((f) => ({ ...f, neighborhood: v }))}
                  options={neighborhoods}
                  allowCustom
                  minChars={3}
                  remoteSearch={(q, signal) =>
                    searchNeighborhoods(q, form.city, form.department, signal)
                  }
                  disabled={!form.city}
                  loading={loadingBarrios}
                  placeholder={
                    !form.city
                      ? "Elige un municipio primero"
                      : loadingBarrios
                        ? "Buscando barrios… ya puedes escribir el tuyo"
                        : neighborhoods.length
                          ? "Busca o escribe tu barrio"
                          : "Escribe tu barrio"
                  }
                />
                <Field ctx={ctx} name="address" label="Calle y número" placeholder="Calle 45 # 12-34" autoComplete="street-address" />
                <Field ctx={ctx} name="details" label="Apto, torre o casa (opcional)" placeholder="Apto 502" full />
                <div className="form-field full">
                  <label>Este domicilio es</label>
                  <div className="chip-row">
                    {["Casa", "Trabajo"].map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`chip${form.addressType === t ? " on" : ""}`}
                        onClick={() => setForm({ ...form, addressType: t })}
                      >
                        {t === "Casa" ? "🏠 Casa" : "🏢 Trabajo"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-field full">
                  <label htmlFor="ship-notes">Indicaciones adicionales (opcional)</label>
                  <textarea
                    id="ship-notes"
                    rows="3"
                    value={form.notes}
                    onChange={setField("notes")}
                    placeholder="Portería, horario de entrega, punto de referencia…"
                  />
                </div>
              </div>
            </section>
          )}

          {/* ---------- PASO 2: ENTREGA ---------- */}
          {step === 2 && (
            <section className="checkout-card">
              <div className="checkout-card-head">
                <h3>Elige la forma de entrega</h3>
                <p>Sin costo adicional en todos tus pedidos.</p>
              </div>
              <div className="option-list">
                {DELIVERY_OPTIONS.map((o) => (
                  <label key={o.id} className={`option${delivery === o.id ? " on" : ""}`}>
                    <input
                      type="radio"
                      name="delivery"
                      checked={delivery === o.id}
                      onChange={() => setDelivery(o.id)}
                    />
                    <span className="radio-dot" />
                    <span className="option-body">
                      <b>{o.title}</b>
                      <small>{o.desc}</small>
                    </span>
                    <span className="option-price">Gratis</span>
                  </label>
                ))}
              </div>
              <div className="address-recap">
                <div>
                  <small>Se envía a</small>
                  <b>{form.fullName}</b>
                  <span>
                    {form.address}
                    {form.details ? `, ${form.details}` : ""} · {form.city},{" "}
                    {form.department}
                  </span>
                </div>
                <button type="button" className="link-btn" onClick={() => goTo(1)}>
                  Editar
                </button>
              </div>
            </section>
          )}

          {/* ---------- PASO 3: PAGO ---------- */}
          {step === 3 && (
            <section className="checkout-card">
              <div className="checkout-card-head">
                <h3>Revisa y paga</h3>
                <p>Verifica tus datos antes de confirmar.</p>
              </div>

              <div className="review-grid">
                <div className="review-box">
                  <div className="review-head"><b>Datos de contacto</b><button type="button" className="link-btn" onClick={() => goTo(1)}>Editar</button></div>
                  <span>{form.fullName}</span>
                  <span>{form.docType} {form.docNumber}</span>
                  <span>{form.phone}</span>
                </div>
                <div className="review-box">
                  <div className="review-head"><b>Entrega</b><button type="button" className="link-btn" onClick={() => goTo(2)}>Editar</button></div>
                  <span>{deliveryOption.title} · Gratis</span>
                  {delivery === "domicilio" && (
                    <span>
                      {form.address}{form.details ? `, ${form.details}` : ""}, {form.city}, {form.department}
                    </span>
                  )}
                </div>
              </div>

              <h4 className="group-title">Medio de pago</h4>
              <div className="option-list">
                <label className="option on">
                  <input type="radio" name="pay" checked readOnly />
                  <span className="radio-dot" />
                  <span className="option-body">
                    <b>Tarjeta de crédito o débito</b>
                    <small>Pagas en la página segura de Stripe. No guardamos los datos de tu tarjeta.</small>
                  </span>
                  <span className="option-price">💳</span>
                </label>
              </div>

              <label className="terms">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                />
                <span>Acepto los términos y condiciones y la política de privacidad.</span>
              </label>
            </section>
          )}
        </div>

        {/* ---------- RESUMEN LATERAL ---------- */}
        <aside className="cart-summary">
          <h3>Resumen de compra</h3>

          {step > 0 && (
            <ul className="mini-items">
              {items.map((item) => (
                <li key={item.id}>
                  <img src={item.image} alt="" onError={handleImageError} />
                  <span className="mini-name">{item.name}</span>
                  <span className="mini-qty">x{item.quantity}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="summary-row">
            <span>Productos ({cartCount})</span>
            <span>{formatCOP(total)}</span>
          </div>
          <div className="summary-row">
            <span>Envío</span>
            <span className="free">Gratis</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatCOP(finalTotal)}</span>
          </div>

          {step < 3 ? (
            <button className="checkout-btn" onClick={next} disabled={isLoading}>
              Continuar
            </button>
          ) : (
            <button
              className="checkout-btn"
              onClick={handleCheckout}
              disabled={isLoading || success}
            >
              {isLoading ? "Procesando..." : "Confirmar y pagar"}
            </button>
          )}
          {step > 0 && (
            <button
              type="button"
              className="back-btn"
              onClick={() => goTo(step - 1)}
              disabled={isLoading}
            >
              ← Volver
            </button>
          )}
          <p className="secure-note">🔒 Compra protegida · Pago 100% seguro</p>
        </aside>
      </div>
    </main>
  );
}
