# Graph Report - Tienda  (2026-12-09)

## Corpus Check
- 82 files · ~32,870 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .css 18, (none) 3, .example 2)

## Summary
- 430 nodes · 917 edges · 25 communities (17 shown, 8 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ba73a57d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App.jsx
- db_conection.js
- Tienda/src/controller/users.js
- dependencies
- dotenv
- frontend/package.json
- MyOrders.jsx
- Store.jsx
- Cart.jsx
- router/router.js
- SellerDashboard.jsx
- ShopHub — tienda en línea full-stack
- server.js
- .query
- expirePendingOrders.js
- colors
- Tienda/package.json
- frontend
- messengerData.js
- vercel.json
- cors
- express
- mongoose

## God Nodes (most connected - your core abstractions)
1. `useAuth()` - 27 edges
2. `react` - 25 edges
3. `Utils_DB` - 14 edges
4. `formatCOP()` - 14 edges
5. `MyOrders()` - 14 edges
6. `Store()` - 13 edges
7. `pool` - 12 edges
8. `OrderController` - 12 edges
9. `react-router-dom` - 12 edges
10. `Cart()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `AnimatedRoutes()` --calls--> `MyOrders()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/MyOrders.jsx
- `AnimatedRoutes()` --calls--> `Store()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/Store.jsx
- `Cart()` --calls--> `createCheckoutSession()`  [EXTRACTED]
  frontend/src/components/Cart.jsx → frontend/src/common/api/orders.js
- `AdminDashboard()` --calls--> `formatCOP()`  [EXTRACTED]
  frontend/src/components/AdminDashboard.jsx → frontend/src/common/formatCurrency.js
- `AdminOrders()` --calls--> `formatCOP()`  [EXTRACTED]
  frontend/src/components/AdminOrders.jsx → frontend/src/common/formatCurrency.js

## Import Cycles
- None detected.

## Communities (25 total, 8 thin omitted)

### Community 0 - "App.jsx"
Cohesion: 0.08
Nodes (35): AnimatedRoutes(), App(), login(), register(), validateToken(), verifyCode(), instance, API_URL (+27 more)

### Community 1 - "db_conection.js"
Cohesion: 0.07
Nodes (17): D, current, have, password, PRODUCTS, setup(), bd_consultas, access (+9 more)

### Community 2 - "Tienda/src/controller/users.js"
Cohesion: 0.14
Nodes (9): jsonwebtoken, jsonwebtoken@^9.0.3, UserController, escapeHtml(), verificationEmail(), sendVerificationCode(), transporter, generateToken() (+1 more)

### Community 3 - "dependencies"
Cohesion: 0.13
Nodes (15): bcryptjs, chalk, express-form-data, multer, nodemailer, nodemon, stripe, dependencies (+7 more)

### Community 4 - "dotenv"
Cohesion: 0.40
Nodes (4): cloudinary, dotenv, cloudinary@^2.10.0, dotenv@^17.3.1

### Community 5 - "frontend/package.json"
Cohesion: 0.07
Nodes (34): dependencies, axios@^1.15.0, framer-motion@^12.38.0, leaflet@^1.9.4, lucide-react@^1.14.0, nprogress@^0.2.0, react@^18.3.1, react-dom@^18.3.1 (+26 more)

### Community 6 - "MyOrders.jsx"
Cohesion: 0.13
Nodes (20): createCheckoutSession(), fetchSellerProfile(), getMyOrders(), sendMessageToSeller(), updateOrderStatus(), canReview(), getMyReviews(), getReviews() (+12 more)

### Community 7 - "Store.jsx"
Cohesion: 0.19
Nodes (11): getProducts(), addToCart(), clearCart(), getCart(), removeFromCart(), updateQuantity(), Header(), HeaderAdmin() (+3 more)

### Community 8 - "Cart.jsx"
Cohesion: 0.15
Nodes (21): byName(), cache, esc(), getDepartments(), getMunicipalities(), getNeighborhoods(), memo(), norm() (+13 more)

### Community 9 - "router/router.js"
Cohesion: 0.06
Nodes (26): zod, zod@^4.3.6, ChatController, PaymentController, ventasController, validateSchema(), validateToken(), Message (+18 more)

### Community 10 - "SellerDashboard.jsx"
Cohesion: 0.16
Nodes (14): getProductById(), copFormatter, formatCOP(), handleImageError(), PRODUCT_PLACEHOLDER, CardContent(), ProductCard(), cardVariants (+6 more)

### Community 11 - "ShopHub — tienda en línea full-stack"
Cohesion: 0.29
Nodes (6): Capturas, Cómo correrlo, Qué incluye, ShopHub — tienda en línea full-stack, Stack, Variables de entorno para publicar

### Community 12 - "server.js"
Cohesion: 0.15
Nodes (10): path, socket.io, path@^0.12.7, socket.io@^4.8.3, conectionDB(), router, allowedOrigins, app (+2 more)

### Community 13 - ".query"
Cohesion: 0.13
Nodes (4): OrderController, extractImageUrls(), ProductController, ReviewController

### Community 14 - "expirePendingOrders.js"
Cohesion: 0.38
Nodes (5): expirePendingOrders(), PENDING_ORDER_TTL_MIN, startPendingOrdersJob(), io, server

### Community 16 - "Tienda/package.json"
Cohesion: 0.12
Nodes (15): exceljs, mysql2, author, exceljs@^4.4.0, mysql2@^3.20.0, description, keywords, license (+7 more)

### Community 17 - "frontend"
Cohesion: 0.50
Nodes (3): frontend, Instalación de paquetes, Uso

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.jsx` to `frontend/package.json`, `MyOrders.jsx`, `Store.jsx`, `Cart.jsx`, `SellerDashboard.jsx`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08252853380158033 - nodes in this community are weakly interconnected._
- **Why does `OrderController` connect `.query` to `db_conection.js`, `router/router.js`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `db_conection.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06745098039215686 - nodes in this community are weakly interconnected._
- **Should `Tienda/src/controller/users.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1422924901185771 - nodes in this community are weakly interconnected._
- **Should `dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Should `frontend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._