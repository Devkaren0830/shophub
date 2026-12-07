import { createContext, useState, useContext, useEffect } from "react";
import { validateToken } from "../common/api/auth";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userData, setUserData] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [isLoading, setIsLoading] = useState(true);
  const [verificationEmail, setVerificationEmail] = useState({
    email: "",
    status: false,
  });

  useEffect(() => {
    // Verificar token al cargar la aplicación
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (storedToken && storedUser) {
      try {
        const response = await validateToken(storedToken);
        console.log(response);
        
        if (response.status === 200) {
          setToken(storedToken);
          const freshUser = response.data.user_ || JSON.parse(storedUser);
          setUserData(freshUser);
          localStorage.setItem("user", JSON.stringify(freshUser));
          setIsAuthenticated(true);
        } else {
          logout();
        }
      } catch (error) {
        console.error("Error parsing stored user data:", error);
        logout();
      }
    }
    setIsLoading(false);
  }

  const login = (data, userToken) => {
    setIsAuthenticated(true);
    setUserData(data);
    setToken(userToken);
    localStorage.setItem("token", userToken);
    localStorage.setItem("user", JSON.stringify(data));
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUserData(null);
    setToken(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  };

  const requestVerificationEmail = (data) => {
    setVerificationEmail(data);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        login,
        logout,
        userData,
        token,
        isLoading,
        verificationEmail,
        requestVerificationEmail,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

