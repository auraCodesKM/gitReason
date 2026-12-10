// Routing table: which page component to show for which URL (React Router DOM).
import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { Agentation } from "agentation";
import HomePage from "./pages/HomePage";
import SignInPage from "./pages/SignInPage";
import AnalyzePage from "./pages/AnalyzePage";
import DashboardPage from "./pages/DashboardPage";
import SettingsPage from "./pages/SettingsPage";
import { ProtectedRoute } from "./components/common/ProtectedRoute";

export default function App() {
  const { pathname, hash } = useLocation();

  // <Link> changes the page without a reload, so the browser keeps the old
  // scroll position. Go back to the top whenever the path changes.
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // <> ... </> is a Fragment: it groups elements without adding an extra <div> to the page.
  return (
    <>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/sign" element={<SignInPage />} />
        <Route path="/analyze" element={<AnalyzePage />} />

        {/* Signed-in pages: ProtectedRoute redirects visitors to /sign */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

        {/* Any other URL */}
        <Route path="*" element={<HomePage />} />
      </Routes>

      {/* Design feedback toolbar, only while developing. */}
      {import.meta.env.DEV && <Agentation endpoint="http://localhost:4747" />}
    </>
  );
}
