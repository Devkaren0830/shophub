# Graph Report - Tienda  (2026-12-07)

## Corpus Check
- 84 files · ~28,749 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 17, (none) 2, .example 2)

## Summary
- 414 nodes · 862 edges · 23 communities (17 shown, 6 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App.jsx
- Utils_DB
- Tienda/src/controller/users.js
- Tienda/package.json
- mongoose
- frontend/package.json
- .query
- MyOrders.jsx
- Cart.jsx
- router/router.js
- auth.js
- ShopHub — tienda en línea full-stack
- server.js
- ChatController
- user.js
- ptr.json
- ref_zod
- frontend
- messengerData.js
- CartController
- ventasController

## God Nodes (most connected - your core abstractions)
1. `useAuth()` - 25 edges
2. `react` - 23 edges
3. `Utils_DB` - 14 edges
4. `formatCOP()` - 14 edges
5. `Store()` - 13 edges
6. `bd_consultas` - 12 edges
7. `react-router-dom` - 12 edges
8. `Cart()` - 12 edges
9. `MyOrders()` - 12 edges
10. `dotenv` - 11 edges

## Surprising Connections (you probably didn't know these)
- `AnimatedRoutes()` --calls--> `MyOrders()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/MyOrders.jsx
- `AnimatedRoutes()` --calls--> `Store()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/Store.jsx
- `Login()` --calls--> `login()`  [EXTRACTED]
  frontend/src/components/Login.jsx → frontend/src/common/api/auth.js
- `AuthProvider()` --calls--> `validateToken()`  [EXTRACTED]
  frontend/src/context/AuthContext.jsx → frontend/src/common/api/auth.js
- `MyOrders()` --calls--> `createCheckoutSession()`  [EXTRACTED]
  frontend/src/components/MyOrders.jsx → frontend/src/common/api/orders.js

## Import Cycles
- None detected.

## Communities (23 total, 6 thin omitted)

### Community 0 - "App.jsx"
Cohesion: 0.09
Nodes (38): AnimatedRoutes(), App(), register(), API_URL, SERVER_URL, copFormatter, formatCOP(), playNotifySound() (+30 more)

### Community 1 - "Utils_DB"
Cohesion: 0.09
Nodes (11): dotenv, mysql2, mysql2@^3.20.0, setup(), bd_consultas, access, pool, Utils_DB (+3 more)

### Community 2 - "Tienda/src/controller/users.js"
Cohesion: 0.16
Nodes (7): UserController, escapeHtml(), verificationEmail(), sendVerificationCode(), transporter, generateToken(), object_()

### Community 3 - "Tienda/package.json"
Cohesion: 0.06
Nodes (41): bcryptjs, chalk, cloudinary, colors, cors, exceljs, express, express-form-data (+33 more)

### Community 5 - "frontend/package.json"
Cohesion: 0.07
Nodes (34): dependencies, axios@^1.15.0, framer-motion@^12.38.0, leaflet@^1.9.4, lucide-react@^1.14.0, nprogress@^0.2.0, react@^18.3.1, react-dom@^18.3.1 (+26 more)

### Community 6 - ".query"
Cohesion: 0.15
Nodes (4): OrderController, PaymentController, extractImageUrls(), ProductController

### Community 7 - "MyOrders.jsx"
Cohesion: 0.09
Nodes (23): getProducts(), instance, addToCart(), clearCart(), getCart(), removeFromCart(), updateQuantity(), fetchSellerProfile() (+15 more)

### Community 8 - "Cart.jsx"
Cohesion: 0.14
Nodes (22): byName(), cache, esc(), getDepartments(), getMunicipalities(), getNeighborhoods(), memo(), norm() (+14 more)

### Community 9 - "router/router.js"
Cohesion: 0.13
Nodes (15): validateSchema(), validateToken(), cart_controller, chat_controller, __dirname, order_controller, payment_controller, produc_controller (+7 more)

### Community 10 - "auth.js"
Cohesion: 0.16
Nodes (9): getProductById(), login(), validateToken(), verifyCode(), CardContent(), ProductCard(), ProductInfoAlert(), SuccessAlert() (+1 more)

### Community 11 - "ShopHub — tienda en línea full-stack"
Cohesion: 0.29
Nodes (6): Capturas, Cómo correrlo, Qué incluye, ShopHub — tienda en línea full-stack, Stack, Variables de entorno para publicar

### Community 12 - "server.js"
Cohesion: 0.21
Nodes (7): conectionDB(), router, app, __dirname, io, server, uploadsDir

### Community 13 - "ChatController"
Cohesion: 0.24
Nodes (3): ChatController, Message, messageSchema

### Community 14 - "user.js"
Cohesion: 0.32
Nodes (5): path, path@^0.12.7, requireSeller(), User, userShema

### Community 15 - "ptr.json"
Cohesion: 0.25
Nodes (7): author, dependencies, description, license, main, name, version

### Community 16 - "ref_zod"
Cohesion: 0.25
Nodes (5): zod, zod@^4.3.6, productSchema, validatorRegister, validatorVerifyEmail

### Community 17 - "frontend"
Cohesion: 0.50
Nodes (3): frontend, Instalación de paquetes, Uso

## Knowledge Gaps
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.jsx` to `Cart.jsx`, `auth.js`, `frontend/package.json`, `MyOrders.jsx`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08671328671328671 - nodes in this community are weakly interconnected._
- **Why does `dotenv` connect `Utils_DB` to `Tienda/package.json`, `mongoose`, `server.js`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Utils_DB` be split into smaller, more focused modules?**
  _Cohesion score 0.08536585365853659 - nodes in this community are weakly interconnected._
- **Why does `OrderController` connect `.query` to `router/router.js`, `user.js`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `Tienda/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05858585858585859 - nodes in this community are weakly interconnected._
- **Should `frontend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._