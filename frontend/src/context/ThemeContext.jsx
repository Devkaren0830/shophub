import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("light");
  const [isLoaded, setIsLoaded] = useState(false);

  // Initialize theme on mount
  useEffect(() => {
    // Check localStorage first
    const savedTheme = localStorage.getItem("theme");

    if (savedTheme) {
      setTheme(savedTheme);
      applyTheme(savedTheme);
    } else {
      // Noche Premium es el tema por defecto
      const detectedTheme = "dark";
      setTheme(detectedTheme);
      applyTheme(detectedTheme);
      localStorage.setItem("theme", detectedTheme);
    }

    setIsLoaded(true);
  }, []);

  const applyTheme = (themeName) => {
    const root = document.documentElement;
    if (themeName === "dark") {
      root.setAttribute("data-theme", "dark");
      root.classList.add("dark");
      document.body.classList.add("dark");
    } else {
      root.removeAttribute("data-theme");
      root.classList.remove("dark");
      document.body.classList.remove("dark");
    }
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    applyTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, isLoaded }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
