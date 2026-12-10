// Wraps pages that need a signed-in user (used in App.jsx).
// `children` is the page written between <ProtectedRoute> and </ProtectedRoute>.
import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { SquareSnake } from "./SquareSnake";

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  // Conditional rendering: three situations, three different results.
  if (loading) {
    return (
      <div className="dashboard-page dashboard-loading">
        <SquareSnake />
      </div>
    );
  }
  if (!user) return <Navigate to="/sign" replace />;
  return children;
}
