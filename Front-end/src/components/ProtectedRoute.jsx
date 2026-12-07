import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";
import PageLoader from "./PageLoader.jsx";

export default function ProtectedRoute() {
  const { token, user, status } = useSelector((state) => state.auth);

  if (token && ["hydrating", "loading"].includes(status) && !user) {
    return <PageLoader label="Checking your session" />;
  }
  if (!token || !user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  return <Outlet />;
}
