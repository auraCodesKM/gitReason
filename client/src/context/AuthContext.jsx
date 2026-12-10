// Context API: shares the signed-in user with any component that needs it.
//
// Without context, `user` would have to travel as a prop through components that
// don't use it: DashboardPage -> DashboardLayout -> DashboardHeader -> AccountMenu.
// That is "props drilling". With context, AccountMenu simply calls useAuth().
//
// Three steps: 1. createContext  2. <Provider value={...}>  3. useContext
import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "../utils/api";

// Step 1: create the context (an empty "box").
const AuthContext = createContext(null);

// Step 2: the provider fills the box. main.jsx wraps the whole app in it.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = not signed in
  const [loading, setLoading] = useState(true); // true until the server has answered

  // Runs once, after the first render: ask the server who is signed in.
  useEffect(() => {
    apiFetch("/api/user/me")
      .then((res) => res.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // Merges changes into the user, e.g. updateUser({ hasGeminiKey: true }).
  function updateUser(changes) {
    setUser((current) => ({ ...current, ...changes }));
  }

  async function signOut() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    // A full page load (not a <Link>) so nothing from the old session stays in memory.
    window.location.href = "/";
  }

  return (
    <AuthContext.Provider value={{ user, loading, updateUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// Step 3: a custom hook, so components write useAuth() to read the box.
export function useAuth() {
  return useContext(AuthContext);
}
