# Graph Report - Tienda  (2026-12-08)

## Corpus Check
- 74 files · ~28,412 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .css 17, (none) 2, .example 2)

## Summary
- 415 nodes · 859 edges · 25 communities (15 shown, 10 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `01660c31`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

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
- jsonwebtoken
- dependencies
- ptr.json
- cloudinary
- frontend
- messengerData.js
- colors
- multer
- nodemon
- socket.io

## God Nodes (most connected - your core abstractions)
1. `useAuth()` - 25 edges
2. `react` - 23 edges
3. `Utils_DB` - 14 edges
4. `formatCOP()` - 14 edges
5. `Store()` - 13 edges
6. `MyOrders()` - 12 edges
7. `Cart()` - 12 edges
8. `react-router-dom` - 12 edges
9. `OrderController` - 11 edges
10. `bd_consultas` - 11 edges

## Surprising Connections (you probably didn't know these)
- `AnimatedRoutes()` --calls--> `MyOrders()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/MyOrders.jsx
- `AnimatedRoutes()` --calls--> `Store()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/components/Store.jsx
- `Cart()` --calls--> `formatCOP()`  [EXTRACTED]
  frontend/src/components/Cart.jsx → frontend/src/common/formatCurrency.js
- `MyOrders()` --calls--> `formatCOP()`  [EXTRACTED]
  frontend/src/components/MyOrders.jsx → frontend/src/common/formatCurrency.js
- `CardContent()` --calls--> `formatCOP()`  [EXTRACTED]
  frontend/src/components/ProductCard.jsx → frontend/src/common/formatCurrency.js

## Import Cycles
- None detected.

## Communities (25 total, 10 thin omitted)

### Community 0 - "App.jsx"
Cohesion: 0.09
Nodes (38): AnimatedRoutes(), App(), register(), API_URL, SERVER_URL, copFormatter, formatCOP(), playNotifySound() (+30 more)

### Community 1 - "Utils_DB"
Cohesion: 0.08
Nodes (11): dotenv, mysql2, mysql2@^3.20.0, setup(), bd_consultas, access, pool, Utils_DB (+3 more)

### Community 2 - "Tienda/src/controller/users.js"
Cohesion: 0.09
Nodes (13): ChatController, UserController, escapeHtml(), verificationEmail(), sendVerificationCode(), transporter, generateToken(), requireSeller() (+5 more)

### Community 3 - "Tienda/package.json"
Cohesion: 0.12
Nodes (15): express-form-data, stripe, author, express-form-data@^3.0.1, stripe@^22.2.0, description, keywords, license (+7 more)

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
Cohesion: 0.07
Nodes (23): zod, zod@^4.3.6, CartController, ventasController, validateSchema(), validateToken(), cart_controller, chat_controller (+15 more)

### Community 10 - "auth.js"
Cohesion: 0.16
Nodes (9): getProductById(), login(), validateToken(), verifyCode(), CardContent(), ProductCard(), ProductInfoAlert(), SuccessAlert() (+1 more)

### Community 11 - "ShopHub — tienda en línea full-stack"
Cohesion: 0.29
Nodes (6): Capturas, Cómo correrlo, Qué incluye, ShopHub — tienda en línea full-stack, Stack, Variables de entorno para publicar

### Community 12 - "server.js"
Cohesion: 0.18
Nodes (9): cors, cors@^2.8.6, conectionDB(), allowedOrigins, app, __dirname, io, server (+1 more)

### Community 14 - "dependencies"
Cohesion: 0.14
Nodes (14): bcryptjs, chalk, exceljs, express, nodemailer, path, dependencies, bcryptjs@^3.0.3 (+6 more)

### Community 15 - "ptr.json"
Cohesion: 0.25
Nodes (7): author, dependencies, description, license, main, name, version

### Community 17 - "frontend"
Cohesion: 0.50
Nodes (3): frontend, Instalación de paquetes, Uso

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App.jsx` to `Cart.jsx`, `auth.js`, `frontend/package.json`, `MyOrders.jsx`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08671328671328671 - nodes in this community are weakly interconnected._
- **Why does `dotenv` connect `Utils_DB` to `Tienda/package.json`, `mongoose`, `server.js`, `jsonwebtoken`, `dependencies`, `cloudinary`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `Utils_DB` be split into smaller, more focused modules?**
  _Cohesion score 0.08478513356562137 - nodes in this community are weakly interconnected._
- **Should `Tienda/src/controller/users.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08571428571428572 - nodes in this community are weakly interconnected._
- **Should `Tienda/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `frontend/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._