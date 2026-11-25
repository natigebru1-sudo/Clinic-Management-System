import { Navigate, useLocation } from "react-router";
import { useAuth } from "../context/authContext.jsx";

export default function ProtectedRoute({
  allowedRoles = [],
  redirectTo = "/dashboard",
  children,
}) {
  const { isAuthenticated, role, hasRole, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6">
        <p className="text-sm font-medium text-slate-600">
          Verifying session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!hasRole(allowedRoles)) {
    if (redirectTo) {
      return (
        <Navigate
          to={redirectTo}
          replace
          state={{
            accessDenied: true,
            requiredRoles: allowedRoles,
            currentRole: role,
          }}
        />
      );
    }

    return (
      <div className="mx-auto my-12 max-w-md rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
        <h2 className="text-base font-semibold">Access Restricted</h2>
        <p className="mt-1 text-sm text-rose-700">
          Your current role ({role || "unassigned"}) does not have permission to
          view this section.
        </p>
      </div>
    );
  }

  return children;
}
