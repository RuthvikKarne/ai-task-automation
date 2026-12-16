import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

const decodeUser = (token) => {
  if (!token) return null;

  const payloadSegment = token.split(".")[1];
  if (!payloadSegment) throw new Error("Invalid authentication token");

  const base64 = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
  const paddedBase64 = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binaryPayload = atob(paddedBase64);
  const payloadBytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0));
  const payload = JSON.parse(new TextDecoder().decode(payloadBytes));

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
