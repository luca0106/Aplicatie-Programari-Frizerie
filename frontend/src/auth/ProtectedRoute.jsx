import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth.js";

// Wraps private routes: redirects unauthenticated visitors to /login and preserves target URL
export default function ProtectedRoute() {
  const { user, verificare } = useAuth();
  const location = useLocation();

  if (verificare) {
    return <p className="info">Verifying session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
