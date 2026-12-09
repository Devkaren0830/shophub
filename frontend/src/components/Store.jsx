import { useState, useEffect, useRef } from "react";
import Header from "./Header";
import ProductCard from "./ProductCard";
import Cart from "./Cart";
import "../styles/store.css";
import { useAuth } from "../context/AuthContext";
import { getProducts } from "../common/api/auth";
import {
  addToCart,
  removeFromCart as removeFromCartAPI,
  updateQuantity as updateQuantityAPI,
  clearCart as clearCartAPI,
  getCart,
} from "../common/api/cart";

export default function Store() {
  const { userData: user, token, logout: onLogout } = useAuth();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const productsRef = useRef(null);

  const scrollToProducts = () => {
    productsRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Categorías según los productos que existen en la tienda
  const categories = [
    "Todos",
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (user && token) {
      fetchCart();
    } else {
      const saved = localStorage.getItem("cart");
      if (saved) setCart(JSON.parse(saved));
    }
  }, [user, token]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem("cart", JSON.stringify(cart));
    }
  }, [cart, user]);

  const fetchCart = async () => {
    try {
      const response = await getCart();
      if (response.data.success) {
        const mappedCart = response.data.data.map((item) => ({
          cartId: item.id,
          id: item.product_id,
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: item.quantity,
          stock: item.available_stock,
        }));
        setCart(mappedCart);
      }
    } catch (error) {
      console.error("Error fetching cart:", error);
    }
  };

  const fetchProducts = async () => {
    try {
      setIsLoading(true);

      const response = await getProducts();

      if (response.status !== 200) {
        throw new Error("Failed to fetch products");
      }

      if (Array.isArray(response.data)) {
        const mappedProducts = response.data.map((p) => ({
          ...p,
          price: p.price || 0,
          rating: p.rating || 0,
          reviews: p.reviews || 0,
          category: p.category || "General",
        }));
        setProducts(mappedProducts);
      } else {
        console.error("Data is not an array:", data);
        setProducts([]);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchCategory =
      selectedCategory === "Todos" || product.category === selectedCategory;
    // Búsqueda sin distinguir mayúsculas ni tildes ("audifonos" encuentra "Audífonos")
    const normalizar = (t) =>
      String(t)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    const matchSearch = normalizar(product.name).includes(
      normalizar(searchTerm.trim()),
    );
    return matchCategory && matchSearch;
  });

  const addToCartHandler = async (product) => {
    const prod = products.find((p) => p.id === product.id);
    if (!prod || prod.stock <= 0) return;
    console.log("HoL");

    if (user && token) {
      try {
        const response = await addToCart(product.id, 1, product.price);
        console.log(response);

        if (response.data.success) {
          fetchCart();
          setProducts(
            products.map((p) =>
              p.id === product.id ? { ...p, stock: p.stock - 1 } : p,
            ),
          );
        }
      } catch (error) {
        console.error("Error adding to cart:", error);
      }
    } else {
      const existingItem = cart.find((item) => item.id === product.id);
      if (existingItem) {
        if (existingItem.quantity < prod.stock) {
          setCart(
            cart.map((item) =>
              item.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item,
            ),
          );
          setProducts(
            products.map((p) =>
              p.id === product.id ? { ...p, stock: p.stock - 1 } : p,
            ),
          );
        }
      } else {
        setCart([...cart, { ...product, quantity: 1 }]);
        setProducts(
          products.map((p) =>
            p.id === product.id ? { ...p, stock: p.stock - 1 } : p,
          ),
        );
      }
    }
  };

  const removeFromCart = async (productId) => {
    const item = cart.find((i) => i.id === productId);

    if (user && token && item?.cartId) {
      try {
        const response = await removeFromCartAPI(item.cartId);
        if (response.data.success) {
          if (item) {
            setProducts(
              products.map((p) =>
                p.id === productId
                  ? { ...p, stock: p.stock + item.quantity }
                  : p,
              ),
            );
          }
          setCart(cart.filter((item) => item.id !== productId));
        }
      } catch (error) {
        console.error("Error removing from cart:", error);
      }
    } else {
      if (item) {
        setProducts(
          products.map((p) =>
            p.id === productId ? { ...p, stock: p.stock + item.quantity } : p,
          ),
        );
      }
      setCart(cart.filter((item) => item.id !== productId));
    }
  };

  const updateQuantity = async (productId, quantity) => {
    const item = cart.find((i) => i.id === productId);
    const prod = products.find((p) => p.id === productId);
    if (!item || !prod) return;

    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    if (user && token && item.cartId) {
      try {
        const response = await updateQuantityAPI(item.cartId, quantity);
        if (response.data.success) {
          const diff = quantity - item.quantity;
          setCart(
            cart.map((i) => (i.id === productId ? { ...i, quantity } : i)),
          );
          setProducts(
            products.map((p) =>
              p.id === productId ? { ...p, stock: p.stock - diff } : p,
            ),
          );
        }
      } catch (error) {
        console.error("Error updating quantity:", error);
      }
    } else {
      if (quantity > item.quantity) {
        if (prod.stock > 0) {
          setCart(
            cart.map((i) => (i.id === productId ? { ...i, quantity } : i)),
          );
          setProducts(
            products.map((p) =>
              p.id === productId ? { ...p, stock: p.stock - 1 } : p,
            ),
          );
        }
      } else if (quantity < item.quantity) {
        setCart(cart.map((i) => (i.id === productId ? { ...i, quantity } : i)));
        setProducts(
          products.map((p) =>
            p.id === productId ? { ...p, stock: p.stock + 1 } : p,
          ),
        );
      }
    }
  };

  const handleOrderComplete = async () => {
    if (user && token) {
      try {
        await clearCartAPI();
      } catch (error) {
        console.error("Error clearing cart:", error);
      }
    }
    setCart([]);
    setShowCart(false);
    setTimeout(() => {
      fetchProducts();
    }, 500);
  };

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="store-container">
      <Header
        user={user}
        onLogout={onLogout}
        cartCount={cart.length}
        onCartClick={() => setShowCart(true)}
        onHomeClick={() => setShowCart(false)}
        isMobileMenuOpen={isMobileMenuOpen}
        setIsMobileMenuOpen={setIsMobileMenuOpen}
      />

      {showCart ? (
        <Cart
          items={cart}
          onRemove={removeFromCart}
          onUpdateQuantity={updateQuantity}
          onOrderComplete={handleOrderComplete}
        />
      ) : (
        <main className={`store-main ${isMobileMenuOpen ? "menu-open" : ""}`}>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow">Colección 2026</span>
              <h1>
                Objetos para <em>vivir</em> mejor.
              </h1>
              <p>
                Una selección cuidada de productos de uso diario, elegidos por
                su diseño y durabilidad. Directo a tu puerta.
              </p>
              <div className="hero-cta">
                <button className="btn-premium" onClick={scrollToProducts}>
                  Comprar ahora →
                </button>
              </div>
              <div className="hero-stats">
                <div>
                  <b>{products.length || "—"}</b>
                  <span>Productos</span>
                </div>
                <div>
                  <b>{Math.max(categories.length - 1, 0) || "—"}</b>
                  <span>Categorías</span>
                </div>
                <div>
                  <b>48 h</b>
                  <span>Entrega estándar</span>
                </div>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-arch"></div>
              <div className="hero-tag">
                Envío gratis<b>desde $50</b>
              </div>
            </div>
          </section>

          {categories.length > 1 && (
            <section className="cat-tiles">
              {categories.slice(1, 5).map((category, i) => (
                <button
                  key={category}
                  className={`cat-tile tone-${i % 4}`}
                  onClick={() => {
                    setSelectedCategory(category);
                    scrollToProducts();
                  }}
                >
                  <span>{category}</span>
                  <small>
                    {products.filter((p) => p.category === category).length}{" "}
                    productos
                  </small>
                </button>
              ))}
            </section>
          )}

          <section className="filters-section">
            <div className="section-head">
              <div>
                <span className="eyebrow">Selección</span>
                <h2>Lo más pedido</h2>
              </div>
              <div className="search-bar">
                <input
                  type="text"
                  placeholder="Buscar productos…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="categories-wrapper">
              <div className="categories">
                {categories.map((category) => (
                  <button
                    key={category}
                    className={`category-btn ${selectedCategory === category ? "active" : ""}`}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="products-grid" ref={productsRef}>
            {isLoading ? (
              <div className="loading-products">
                <p>Cargando productos premium...</p>
              </div>
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={addToCartHandler}
                />
              ))
            ) : (
              <div className="no-products">
                <p>No se encontraron productos</p>
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}
