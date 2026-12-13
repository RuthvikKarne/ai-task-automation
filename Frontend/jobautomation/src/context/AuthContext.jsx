import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

const decodeUser = (token) => {
  if (!token) return null;
  const payload = JSON.parse(atob(token.split(".")[1]));
  return { username: payload.sub, role: payload.role };
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    try { return decodeUser(localStorage.getItem("token")); }
    catch { localStorage.removeItem("token"); return null; }
  });

  const login = (newToken) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
    setUser(decodeUser(newToken));
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token, loading: false }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
