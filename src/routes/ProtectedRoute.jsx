import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ requireRole = null }) {
  const { initializing, isAuthenticated, role } = useAuth();
  const loc = useLocation();

  if (initializing) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-sm text-gray-500">
        Cargando sesión…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: loc }} />;
  }

  // Si no usas roles todavía, deja pasar a cualquiera que esté autenticado:
  return <Outlet />;
}