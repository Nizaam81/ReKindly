import { lazy, Suspense, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import PageLoader from "../components/PageLoader.jsx";
import { loadCurrentUser } from "./authSlice.js";

const LandingPage = lazy(() => import("../pages/LandingPage.jsx"));
const AuthPage = lazy(() => import("../pages/AuthPage.jsx"));
const AdminLoginPage = lazy(() => import("../pages/AdminLoginPage.jsx"));
const DashboardPage = lazy(() => import("../pages/DashboardPage.jsx"));
const PartnerDirectoryPage = lazy(() => import("../pages/PartnerDirectoryPage.jsx"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage.jsx"));
const dashboardRoles = ["donor", "recipient", "admin"];

export default function AppRouter() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user) {
      dispatch(loadCurrentUser());
    }
  }, [dispatch, token, user]);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/partners" element={<PartnerDirectoryPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/ngo/register"
          element={<AuthPage partnerOnly initialMode="register" />}
        />
        <Route
          path="/ngo/login"
          element={<AuthPage partnerOnly initialMode="login" />}
        />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route element={<ProtectedRoute allowedRoles={dashboardRoles} />}>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>
        <Route path="/not-found" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/not-found" replace />} />
      </Routes>
    </Suspense>
  );
}
