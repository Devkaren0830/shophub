# ShopHub — tienda en línea full-stack

Tienda con panel de vendedor, pago con tarjeta, chat en tiempo real y seguimiento de pedidos. Tema oscuro "Noche Premium" (negro + dorado) con modo claro.

## Qué incluye

- **Catálogo y carrito** con búsqueda, categorías y reseñas.
- **Checkout de varios pasos** (estilo Mercado Libre): dirección con departamento → municipio → barrio (autocompletados con datos de api-colombia y OpenStreetMap), resumen y pago con **Stripe**.
- **Seguimiento de pedidos** (estilo Shein): línea de tiempo por etapas; el vendedor publica dónde está el pedido, con frases sugeridas según la ciudad de destino.
- **Chat cliente ↔ vendedor en tiempo real** (Socket.IO): historial de conversaciones, contador de mensajes sin leer, confirmaciones de lectura ✓✓ y sonido de aviso.
- **Panel de vendedor**: productos, pedidos, estadísticas (gráficas) y mensajes.
- **Seguridad**: JWT, rutas de vendedor protegidas por rol, sockets autenticados, validación con Zod.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 18, Vite, React Router, Framer Motion, Recharts, Leaflet |
| Backend | Node.js, Express, Socket.IO |
| Datos | MySQL (pedidos, productos) y MongoDB (usuarios, mensajes) |
| Servicios | Stripe, Cloudinary, Brevo (correo) |

## Cómo correrlo

Requisitos: Node 18+, MySQL y MongoDB.

```bash
# Backend
cd Tienda
cp .env.example .env     # completa tus datos
npm install
npm run dev              # http://localhost:3000

# Frontend (otra terminal)
cd frontend
cp .env.example .env
npm install
npm run dev              # http://localhost:5173
```

Las tablas de MySQL se crean solas al iniciar el backend. Para usar el panel de vendedor, registra un usuario con rol `vendedor`.

## Variables de entorno para publicar

- Backend: `CORS_ORIGIN` = URL pública del frontend (también se usa para volver desde Stripe).
- Frontend: `VITE_SERVER_URL` = URL pública del backend (sin `/api`).

## Capturas

Pon aquí tus capturas (catálogo, checkout, seguimiento, chat, panel de vendedor).
