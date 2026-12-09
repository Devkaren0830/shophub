import "../styles/productCard.css";
import { handleImageError } from "../common/imagePlaceholder";
import { getProductById } from "../common/api/auth";
import { useState } from "react";
import { ProductInfoAlert } from "./SuccessAlert";
import { formatCOP } from "../common/formatCurrency";
import ProductReviews from "./ProductReviews";

// Sub-componente para reutilizar la estructura de la tarjeta
const CardContent = ({ product, onAddToCart, isAlert = false, onReviewsChange }) => {
  // Helper: devuelve true si el stock es un número positivo válido
  const hasStock = (stock) => {
    const num = parseFloat(stock);
    return !isNaN(num) && num > 0;
  };
  // Construir la lista de imágenes

  const imagesList =
    product.images && product.images.length > 0
      ? product.images.map((img) => img.url)
      : [product.image];

  const [currentIndex, setCurrentIndex] = useState(0);

  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % imagesList.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setCurrentIndex(
      (prev) => (prev - 1 + imagesList.length) % imagesList.length,
    );
  };

  return (
    <div className={`product-card ${isAlert ? "in-alert" : ""}`}>
      <div
        className={isAlert ? "product-visual-section" : undefined}
        style={isAlert ? undefined : { display: "contents" }}
      >
      <div className="product-image-container" style={{ position: "relative" }}>
        <div
          className="product-slider-wrapper"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {imagesList.map((imgUrl, idx) => (
            <img
              key={idx}
              src={imgUrl}
              alt={`${product.name} ${idx}`}
              className="product-image"
              onError={handleImageError}
            />
          ))}
        </div>

        {/* Mostrar controles del slider solo si es el modal y hay más de una imagen */}
        {isAlert && imagesList.length > 1 && (
          <>
            <button
              onClick={prevImage}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "rgba(0,0,0,0.5)",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "32px",
                height: "32px",
                cursor: "pointer",
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "16px",
              }}
            >
              ❮
            </button>
            <button
              onClick={nextImage}
              style={{
                position: "absolute",
                right: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "rgba(0,0,0,0.5)",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "32px",
                height: "32px",
                cursor: "pointer",
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "16px",
              }}
            >
              ❯
            </button>
            <div
              style={{
                position: "absolute",
                bottom: "15px",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                gap: "6px",
                zIndex: 10,
              }}
            >
              {imagesList.map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background:
                      idx === currentIndex ? "white" : "rgba(255,255,255,0.5)",
                    transition: "background 0.3s ease",
                  }}
                />
              ))}
            </div>
          </>
        )}

        <div className="product-badge">
          <span className="badge-text">{product.category}</span>
        </div>
      </div>

        {isAlert && (
          <div className="product-extra">
            {product.description && (
              <div className="product-description">
                <h4>Descripción</h4>
                <p>{product.description}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="product-card-info">
        <div className="product-card-header">
          <div className="product-main-details">
            <p className="product-category">
              {product.category || "Exclusive Collection"}
            </p>
            <h3 className="product-title">{product.name}</h3>
          </div>
          <span
            className={`stock-status ${hasStock(product.stock) ? "in-stock" : "out-of-stock"}`}
          >
            {hasStock(product.stock)
              ? `${parseFloat(product.stock)} unidades en Stock`
              : "Agotado"}
          </span>
        </div>

        <div className="product-rating">
          {product.reviews > 0 ? (
            <>
              <div className="stars-wrapper">
                {"★".repeat(Math.round(product.rating || 0))}
              </div>
              <span className="reviews-count">
                {product.rating} ({product.reviews}{" "}
                {product.reviews === 1 ? "reseña" : "reseñas"})
              </span>
            </>
          ) : (
            <span className="reviews-count">Sin reseñas</span>
          )}
          {product.sales > 0 && (
            <span className="sales-count">
              · {product.sales} {product.sales === 1 ? "vendido" : "vendidos"}
            </span>
          )}
        </div>

        <div className="product-price-row">
          <div className="price-container">
            <span className="product-price">
              {formatCOP(product.price)}
            </span>
          </div>
          <button
            className="add-to-cart-btn"
            onClick={(e) => {
              e.stopPropagation(); // Evita que se abra el modal al hacer clic en el botón
              onAddToCart(product);
            }}
            disabled={!hasStock(product.stock)}
            title={
              hasStock(product.stock) ? "Añadir al carrito" : "No disponible"
            }
          >
            {hasStock(product.stock) ? "＋" : "✕"}
          </button>
        </div>
        {isAlert && (
          <ProductReviews productId={product.id} onChange={onReviewsChange} />
        )}
      </div>
    </div>
  );
};

export default function ProductCard({ product, onAddToCart }) {
  const [alertInfo, setAlertInfo] = useState(false);
  const [productDetails, setProductDetails] = useState(null);

  const handleOpenDetails = async (id) => {
    try {
      const response = await getProductById(id);
      // Asumiendo que la API devuelve un objeto con la propiedad 'data' o el objeto directo
      console.log(response);

      if (response.data && response.data.success) {
        setProductDetails(response.data); // Los datos del producto vienen directamente en response.data
        setAlertInfo(true);
      }
    } catch (error) {
      console.error("Error al cargar detalles:", error);
    }
  };

  const handleCloseDetails = () => {
    setAlertInfo(false);
    setProductDetails(null);
  };

  return (
    <>
      {/* Modal de Información Detallada */}
      {alertInfo && productDetails && (
        <ProductInfoAlert onClose={handleCloseDetails}>
          <CardContent
            product={productDetails}
            onAddToCart={onAddToCart}
            isAlert={true}
            onReviewsChange={() => handleOpenDetails(product.id)}
          />
          <button
            className="alert-close-btn-corner"
            onClick={handleCloseDetails}
          >
          </button>
        </ProductInfoAlert>
      )}

      {/* Tarjeta de la Lista Principal */}
      <div
        className="product-card-wrapper"
        onClick={() => handleOpenDetails(product.id)}
        style={{ cursor: "pointer" }}
      >
        <CardContent product={product} onAddToCart={onAddToCart} />
      </div>
    </>
  );
}
