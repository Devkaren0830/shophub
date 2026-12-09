import { server, io } from "./server.js";
import { startPendingOrdersJob } from "./jobs/expirePendingOrders.js";

// Make io global so controllers can use it
global.io = io;

// Evitar que el proceso se detenga por excepciones no capturadas
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});

// Evitar que el proceso se detenga por promesas rechazadas no manejadas
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});

server.listen(process.env.PORT, () => {
  console.log(`server is run in port ${process.env.PORT}`);
  startPendingOrdersJob();
});
