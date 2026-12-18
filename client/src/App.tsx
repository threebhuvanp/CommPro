import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { EditorialCursor } from "./components/EditorialCursor";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { AdminBlocksPage } from "./pages/AdminBlocksPage";
import { AdminBookingsPage } from "./pages/AdminBookingsPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { BookHallPage } from "./pages/BookHallPage";
import { HallDetailPage } from "./pages/HallDetailPage";
import { HallsPage } from "./pages/HallsPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { MemberDashboardPage } from "./pages/MemberDashboardPage";
import { MyBookingsPage } from "./pages/MyBookingsPage";
import { RegisterPage } from "./pages/RegisterPage";

export default function App() {
  return (
    <BrowserRouter>
      <EditorialCursor />
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated shared routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/halls" element={<HallsPage />} />
                <Route path="/halls/:id" element={<HallDetailPage />} />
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

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
