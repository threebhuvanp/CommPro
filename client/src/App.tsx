import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { LoadingSpinner } from "./components/LoadingState";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { AdminBlocksPage } from "./pages/AdminBlocksPage";
import { AdminBookingsPage } from "./pages/AdminBookingsPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { BookHallPage } from "./pages/BookHallPage";
import { HallsPage } from "./pages/HallsPage";
import { LoginPage } from "./pages/LoginPage";
import { MemberDashboardPage } from "./pages/MemberDashboardPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { RegisterPage } from "./pages/RegisterPage";

function HomeRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <LoadingSpinner label="Loading HallBook..." />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated shared routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/halls" element={<HallsPage />} />
              </Route>
            </Route>

            {/* Member routes */}
            <Route element={<ProtectedRoute allowedRoles={["member"]} />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<MemberDashboardPage />} />
                <Route path="/book" element={<BookHallPage />} />
                <Route path="/bookings" element={<MyBookingsPage />} />
              </Route>
            </Route>

            {/* Admin routes */}
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route element={<AppLayout />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/bookings" element={<AdminBookingsPage />} />
                <Route path="/admin/blocks" element={<AdminBlocksPage />} />
              </Route>
            </Route>

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
