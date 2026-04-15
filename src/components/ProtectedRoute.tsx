import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children?: React.ReactNode;
  requiredRole?: "admin_global" | "admin_company" | "member";
  /** Accepts admin_company OR admin_global */
  adminOnly?: boolean;
}

const ProtectedRoute = ({ children, requiredRole, adminOnly }: ProtectedRouteProps) => {
  const { user, loading, profile } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRole === "admin_global" && profile.role !== "admin_global") {
    return <Navigate to="/dashboard" replace />;
  }

  if (adminOnly && profile.role !== "admin_company" && profile.role !== "admin_global") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children || <Outlet />}</>;
};

export default ProtectedRoute;
