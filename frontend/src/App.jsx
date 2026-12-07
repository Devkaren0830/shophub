import { useEffect } from "react";
import Login from "./components/Login";
import Register from "./components/Register";
import MyOrders from "./components/MyOrders";
import Store from "./components/Store";
import AdminDashboard from "./components/AdminDashboard";
import "./style.css";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { VerifyEmail } from "./pages/VerifyEmail";
import NotFound from "./pages/NotFound";
import PageTransition from "./components/PageTransition";
import { AnimatePresence } from "framer-motion";
import nprogress from "nprogress";
import "nprogress/nprogress.css";
import ClientChatWidget from "./components/ClientChatWidget";
import Messenger from "./components/Messenger";

// Componente para manejar las animaciones y la barra de progreso
const AnimatedRoutes = () => {
  const location = useLocation();

  useEffect(() => {
    nprogress.start();
    const timer = setTimeout(() => {
      nprogress.done();
    }, 200);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <PageTransition>
              <Store />
            </PageTransition>
          }
        />
        <Route
          path="/login"
          element={
            <PageTransition>
              <Login />
            </PageTransition>
          }
        />
        <Route
          path="/register"
          element={
            <PageTransition>
              <Register />
            </PageTransition>
          }
        />
        <Route
          path="/verifyAccount"
          element={
            <PageTransition>
              <VerifyEmail />
            </PageTransition>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminDashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/myorders"
          element={
            <ProtectedRoute>
              <PageTransition>
                <MyOrders />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AnimatedRoutes />
          <ClientChatWidget />
          <Messenger />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
