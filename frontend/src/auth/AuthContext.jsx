import { useCallback, useEffect, useState } from "react";
import * as api from "../api.js";
import { AuthContext } from "./useAuth.js";

// Holds the authenticated user and exposes login, register, and logout across the app
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [verificare, setVerificare] = useState(Boolean(api.getToken()));

  const logout = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  // On app load: if a saved token exists, verify it against /auth/me
  useEffect(() => {
    api.setUnauthorizedHandler(logout);
    if (!api.getToken()) return;

    api
      .fetchMe()
      .then(setUser)
      .catch(logout)
      .finally(() => setVerificare(false));
  }, [logout]);

  async function login(email, password) {
    const { token, user: loggedUser } = await api.login(email, password);
    api.setToken(token);
    setUser(loggedUser);
  }

  async function register(name, email, password) {
    const { token, user: createdUser } = await api.register(name, email, password);
    api.setToken(token);
    setUser(createdUser);
  }

  return (
    <AuthContext.Provider value={{ user, verificare, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
