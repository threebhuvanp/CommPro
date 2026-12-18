import { lazy, Suspense } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { EditorialCursor } from "./components/EditorialCursor";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";

const AdminBlocksPage = lazy(() => import("./pages/AdminBlocksPage").then((m) => ({ default: m.AdminBlocksPage })));
const AdminBookingsPage = lazy(() => import("./pages/AdminBookingsPage").then((m) => ({ default: m.AdminBookingsPage })));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage })));
const BookHallPage = lazy(() => import("./pages/BookHallPage").then((m) => ({ default: m.BookHallPage })));
const HallDetailPage = lazy(() => import("./pages/HallDetailPage").then((m) => ({ default: m.HallDetailPage })));
const HallsPage = lazy(() => import("./pages/HallsPage").then((m) => ({ default: m.HallsPage })));
const LandingPage = lazy(() => import("./pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const MemberDashboardPage = lazy(() => import("./pages/MemberDashboardPage").then((m) => ({ default: m.MemberDashboardPage })));
const MyBookingsPage = lazy(() => import("./pages/MyBookingsPage").then((m) => ({ default: m.MyBookingsPage })));
const RegisterPage = lazy(() => import("./pages/RegisterPage").then((m) => ({ default: m.RegisterPage })));

export default function App() {
  return (
    <BrowserRouter>
      <EditorialCursor />
      <ToastProvider>
        <AuthProvider>
          <AnimatedRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  return (
    <div className="grid min-w-0 [&>*]:col-start-1 [&>*]:row-start-1">
    <AnimatePresence initial={false} mode="sync">
      <motion.div
        key={location.pathname}
        initial={reducedMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reducedMotion ? 0 : -3, pointerEvents: "none" }}
        transition={{ duration: reducedMotion ? 0 : 0.17, ease: [0.22, 1, 0.36, 1] }}
        className="min-w-0"
      >
        <Suspense fallback={<div className="min-h-[50vh]" aria-busy="true" />}>
          <Routes location={location}>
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
        </Suspense>
      </motion.div>
    </AnimatePresence>
    </div>
  );
}
