# Graph Report - frontend  (2026-12-06)

## Corpus Check
- 41 files · ~17,338 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 18 file(s) not represented in the graph (top: .css 17, (none) 1)

## Summary
- 196 nodes · 456 edges · 11 communities (8 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App.jsx
- package.json
- Store.jsx
- useAuth
- Cart.jsx
- ptr.json
- messengerData.js
- react
- MyOrders.jsx

## God Nodes (most connected - your core abstractions)
1. `useAuth()` - 25 edges
2. `react` - 23 edges
3. `formatCOP()` - 14 edges
4. `Store()` - 13 edges
5. `MyOrders()` - 12 edges
6. `Cart()` - 12 edges
7. `react-router-dom` - 12 edges
8. `AnimatedRoutes()` - 11 edges
9. `AdminDashboard()` - 10 edges
10. `useTheme()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `App()` --calls--> `ClientChatWidget()`  [EXTRACTED]
  src/App.jsx → src/components/ClientChatWidget.jsx
- `ClientChatWidget()` --calls--> `useAuth()`  [EXTRACTED]
  src/components/ClientChatWidget.jsx → src/context/AuthContext.jsx
- `AnimatedRoutes()` --calls--> `AdminDashboard()`  [EXTRACTED]
  src/App.jsx → src/components/AdminDashboard.jsx
- `AnimatedRoutes()` --calls--> `MyOrders()`  [EXTRACTED]
  src/App.jsx → src/components/MyOrders.jsx
- `AnimatedRoutes()` --calls--> `Store()`  [EXTRACTED]
  src/App.jsx → src/components/Store.jsx

## Import Cycles
- None detected.

## Communities (11 total, 3 thin omitted)

### Community 0 - "App.jsx"
Cohesion: 0.13
Nodes (22): framer-motion, react-router-dom, AnimatedRoutes(), App(), login(), register(), validateToken(), verifyCode() (+14 more)

### Community 1 - "package.json"
Cohesion: 0.08
Nodes (33): dependencies, axios@^1.15.0, framer-motion@^12.38.0, leaflet@^1.9.4, lucide-react@^1.14.0, nprogress@^0.2.0, react@^18.3.1, react-dom@^18.3.1 (+25 more)

### Community 2 - "Store.jsx"
Cohesion: 0.20
Nodes (11): getProducts(), addToCart(), clearCart(), getCart(), removeFromCart(), updateQuantity(), Header(), HeaderAdmin() (+3 more)

### Community 4 - "useAuth"
Cohesion: 0.13
Nodes (18): socket.io-client@^4.8.3, socket.io-client, copFormatter, formatCOP(), playNotifySound(), AdminChat(), AdminDashboard(), AdminOrders() (+10 more)

### Community 5 - "Cart.jsx"
Cohesion: 0.15
Nodes (21): byName(), cache, esc(), getDepartments(), getMunicipalities(), getNeighborhoods(), memo(), norm() (+13 more)

### Community 6 - "ptr.json"
Cohesion: 0.25
Nodes (7): author, dependencies, description, license, main, name, version

### Community 10 - "react"
Cohesion: 0.19
Nodes (7): react, getProductById(), handleImageError(), PRODUCT_PLACEHOLDER, CardContent(), ProductCard(), ProductInfoAlert()

### Community 11 - "MyOrders.jsx"
Cohesion: 0.15
Nodes (12): instance, createCheckoutSession(), fetchSellerProfile(), getMyOrders(), sendMessageToSeller(), updateOrderStatus(), MyOrders(), OrderTracker() (+4 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `App.jsx`, `package.json`, `Store.jsx`, `useAuth`, `Cart.jsx`, `MyOrders.jsx`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1337126600284495 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `App.jsx` to `Store.jsx`, `MyOrders.jsx`, `useAuth`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07563025210084033 - nodes in this community are weakly interconnected._
- **Why does `react-router-dom` connect `App.jsx` to `package.json`, `Store.jsx`, `MyOrders.jsx`, `useAuth`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `useAuth` be split into smaller, more focused modules?**
  _Cohesion score 0.13054187192118227 - nodes in this community are weakly interconnected._
- **Should `Cart.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14666666666666667 - nodes in this community are weakly interconnected._