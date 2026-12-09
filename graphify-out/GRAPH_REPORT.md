# Graph Report - Tienda  (2026-12-09)

## Corpus Check
- 82 files · ~33,456 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 23 file(s) not represented in the graph (top: .css 18, (none) 3, .example 2)

## Summary
- 432 nodes · 889 edges · 22 communities (17 shown, 5 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 33 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7eba4637`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App.jsx
- db_conection.js
- Tienda/src/controller/users.js
- Tienda/package.json
- dotenv
- frontend/package.json
- MyOrders.jsx
- Store.jsx
- Cart.jsx
- router/router.js
- useAuth
- ShopHub — tienda en línea full-stack
- server.js
- seed-demo.js
- path
- scripts
- frontend
- messengerData.js
- vercel.json
- user.js

## God Nodes (most connected - your core abstractions)
1. `useAuth()` - 27 edges
2. `react` - 25 edges
3. `formatCOP()` - 14 edges
4. `MyOrders()` - 14 edges
5. `Store()` - 13 edges
6. `OrderController` - 12 edges
7. `Utils_DB` - 12 edges
8. `react-router-dom` - 12 edges
9. `bd_consultas` - 11 edges
10. `AnimatedRoutes()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `CardContent()` --calls--> `formatCOP()`  [EXTRACTED]
  frontend/src/components/ProductCard.jsx → frontend/src/common/formatCurrency.js
- `CardContent()` --calls--> `ProductReviews()`  [EXTRACTED]
  frontend/src/components/ProductCard.jsx → frontend/src/components/ProductReviews.jsx
- `AnimatedRoutes()` --calls--> `AdminDashboard()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/AdminDashboard.jsx
- `AnimatedRoutes()` --calls--> `MyOrders()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/MyOrders.jsx
- `AnimatedRoutes()` --calls--> `Store()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/Store.jsx

## Import Cycles
- None detected.

## Communities (22 total, 5 thin omitted)

### Community 0 - "App.jsx"
Cohesion: 0.11
Nodes (21): AnimatedRoutes(), App(), login(), register(), validateToken(), verifyCode(), Login(), Messenger() (+13 more)

### Community 1 - "db_conection.js"
Cohesion: 0.05
Nodes (16): args, D, dryRun, setup(), bd_consultas, access, pool, Utils_DB (+8 more)

### Community 2 - "Tienda/src/controller/users.js"
Cohesion: 0.15
Nodes (7): UserController, escapeHtml(), verificationEmail(), sendVerificationCode(), transporter, generateToken(), object_()

### Community 3 - "Tienda/package.json"
Cohesion: 0.08
Nodes (33): chalk, colors, cors, express, express-form-data, jsonwebtoken, multer, mysql2 (+25 more)

### Community 4 - "dotenv"
Cohesion: 0.40
Nodes (4): cloudinary, dotenv, cloudinary@^2.10.0, dotenv@^17.3.1

### Community 5 - "frontend/package.json"
Cohesion: 0.07
Nodes (33): dependencies, axios@^1.15.0, framer-motion@^12.38.0, leaflet@^1.9.4, lucide-react@^1.14.0, nprogress@^0.2.0, react@^18.3.1, react-dom@^18.3.1 (+25 more)

### Community 6 - "MyOrders.jsx"
Cohesion: 0.13
Nodes (19): instance, createCheckoutSession(), fetchSellerProfile(), getMyOrders(), sendMessageToSeller(), updateOrderStatus(), canReview(), getMyReviews() (+11 more)

### Community 7 - "Store.jsx"
Cohesion: 0.20
Nodes (13): getProductById(), getProducts(), addToCart(), clearCart(), getCart(), removeFromCart(), updateQuantity(), handleImageError() (+5 more)

### Community 8 - "Cart.jsx"
Cohesion: 0.15
Nodes (21): byName(), cache, esc(), getDepartments(), getMunicipalities(), getNeighborhoods(), memo(), norm() (+13 more)

### Community 9 - "router/router.js"
Cohesion: 0.07
Nodes (26): exceljs, zod, exceljs@^4.4.0, zod@^4.3.6, ventasController, requireProductOwner(), requireSeller(), validateSchema() (+18 more)

### Community 10 - "useAuth"
Cohesion: 0.10
Nodes (28): API_URL, SERVER_URL, copFormatter, formatCOP(), playNotifySound(), AdminChat(), AdminDashboard(), AdminOrders() (+20 more)

### Community 11 - "ShopHub — tienda en línea full-stack"
Cohesion: 0.29
Nodes (6): Capturas, Cómo correrlo, Qué incluye, ShopHub — tienda en línea full-stack, Stack, Variables de entorno para publicar

### Community 12 - "server.js"
Cohesion: 0.15
Nodes (11): conectionDB(), expirePendingOrders(), PENDING_ORDER_TTL_MIN, startPendingOrdersJob(), router, allowedOrigins, app, __dirname (+3 more)

### Community 13 - "seed-demo.js"
Cohesion: 0.18
Nodes (6): bcryptjs, bcryptjs@^3.0.3, current, have, password, PRODUCTS

### Community 16 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, dev, test

### Community 17 - "frontend"
Cohesion: 0.50
Nodes (3): frontend, Instalación de paquetes, Uso

### Community 24 - "user.js"
Cohesion: 0.17
Nodes (7): mongoose, mongoose@^9.1.0, ChatController, Message, messageSchema, User, userShema

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `useAuth` to `App.jsx`, `frontend/package.json`, `MyOrders.jsx`, `Store.jsx`, `Cart.jsx`?**
  _High betweenness centrality (0.062) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10569105691056911 - nodes in this community are weakly interconnected._
- **Why does `OrderController` connect `db_conection.js` to `router/router.js`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `db_conection.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05115089514066496 - nodes in this community are weakly interconnected._
- **Why does `UserController` connect `Tienda/src/controller/users.js` to `router/router.js`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `Tienda/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08021390374331551 - nodes in this community are weakly interconnected._
- **Should `frontend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07394957983193277 - nodes in this community are weakly interconnected._