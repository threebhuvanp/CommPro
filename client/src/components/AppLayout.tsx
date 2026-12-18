import {
  Building2,
  CalendarCheck,
  CalendarPlus,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageTransition } from "./MotionPrimitives";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const memberNav: NavItem[] = [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/halls", label: "Venue Catalogue", icon: Building2 },
    { to: "/book", label: "Reserve a Hall", icon: CalendarPlus },
    { to: "/bookings", label: "My Reservations", icon: CalendarCheck },
  ];

  const adminNav: NavItem[] = [
    { to: "/admin", label: "Overview", icon: ShieldCheck, end: true },
    { to: "/admin/bookings", label: "Booking Requests", icon: ClipboardList },
    { to: "/admin/blocks", label: "Maintenance", icon: Wrench },
    { to: "/halls", label: "Venue Catalogue", icon: Building2 },
  ];

  const navItems = user?.role === "admin" ? adminNav : memberNav;

  const handleLogout = () => {
    logout();
    showToast("Signed out successfully", "info");
    navigate("/login", { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full min-h-[100dvh] flex-col border-r border-[#D9D2C5] bg-[#FAF8F4] text-[#242522] dark:border-[#2E2F29] dark:bg-[#191A17] dark:text-[#F3F0E9]">
      <div className="flex shrink-0 items-center justify-between border-b border-[#D9D2C5]/80 px-6 py-6 dark:border-[#2E2F29]">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="group flex flex-col"
        >
          <span className="font-serif text-2xl font-medium tracking-tight text-[#242522] transition-opacity group-hover:opacity-80 dark:text-[#F3F0E9]">
            HallBook
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Community Venues
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-full p-1.5 text-[#6E6A61] hover:bg-[#EAE4D8] hover:text-[#242522] lg:hidden dark:text-[#9E998E] dark:hover:bg-[#262722] dark:hover:text-[#F3F0E9]"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-6"
        aria-label="Portal navigation"
      >
        <p className="px-3 pb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#A18B68] dark:text-[#C5B08B]">
          {user?.role === "admin" ? "Administration" : "Member Portal"}
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-[#242522] font-medium text-[#F3F0E9] dark:bg-[#C5B08B] dark:text-[#151613]"
                    : "font-normal text-[#5C5850] hover:bg-[#EAE4D8]/70 hover:text-[#242522] dark:text-[#B8B2A6] dark:hover:bg-[#262722] dark:hover:text-[#F3F0E9]"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto shrink-0 border-t border-[#D9D2C5]/80 p-5 dark:border-[#2E2F29]">
        <div className="mb-3 rounded-lg border border-[#D9D2C5]/70 bg-[#F3F0E9]/70 px-3.5 py-3 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
          <p className="truncate text-sm font-medium text-[#242522] dark:text-[#F3F0E9]">
            {user?.fullName}
          </p>
          <p className="truncate text-xs text-[#6E6A61] dark:text-[#9E998E]">
            {user?.email}
          </p>
          <span className="mt-2 inline-block border border-[#A18B68]/40 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#A18B68] dark:border-[#C5B08B]/40 dark:text-[#C5B08B]">
            {user?.role}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D9D2C5] bg-transparent px-3 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#242522] transition-colors hover:border-[#242522] hover:bg-[#242522] hover:text-[#F3F0E9] dark:border-[#2E2F29] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B] dark:hover:bg-[#C5B08B] dark:hover:text-[#151613]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] bg-[#F3F0E9] text-[#242522] dark:bg-[#151613] dark:text-[#F3F0E9]">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#151613]/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 h-full w-64 max-w-[82vw] shrink-0">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#D9D2C5] bg-[#FAF8F4]/95 px-4 backdrop-blur-xs sm:px-6 lg:hidden dark:border-[#2E2F29] dark:bg-[#191A17]/95">
          <Link to="/" className="font-serif text-xl font-medium tracking-tight text-[#242522] dark:text-[#F3F0E9]">
            HallBook
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeToggle variant="compact" />
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#D9D2C5] p-2 text-[#242522] hover:bg-[#EAE4D8] dark:border-[#2E2F29] dark:text-[#F3F0E9] dark:hover:bg-[#262722]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 lg:px-10 lg:py-9">
          <div className="mb-6 hidden items-center justify-between border-b border-[#D9D2C5]/70 pb-4 lg:flex dark:border-[#2E2F29]">
            <Link
              to="/"
              className="link-underline text-xs font-medium uppercase tracking-[0.18em] text-[#6E6A61] hover:text-[#242522] dark:text-[#9E998E] dark:hover:text-[#F3F0E9]"
            >
              Return to Editorial Home
            </Link>
            <ThemeToggle variant="compact" />
          </div>
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
