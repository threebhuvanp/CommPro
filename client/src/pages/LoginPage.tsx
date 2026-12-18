import { ArrowLeft, Loader2, Lock, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { PageTransition } from "../components/MotionPrimitives";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../lib/api";

export function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const loggedInUser = await login(email.trim(), password);
      showToast(`Welcome back, ${loggedInUser.fullName}`, "success");
      navigate(loggedInUser.role === "admin" ? "/admin" : "/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to sign in"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="flex min-h-screen flex-col justify-between bg-[#F3F0E9] px-5 py-8 text-[#242522] sm:px-8 dark:bg-[#151613] dark:text-[#F3F0E9]">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          to="/"
          className="link-underline inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#5C5850] hover:text-[#242522] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>HallBook</span>
        </Link>
        <ThemeToggle variant="compact" />
      </div>

      <div className="mx-auto my-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Member &amp; Steward Access
          </p>
          <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[#242522] dark:text-[#F3F0E9]">
            Sign in to HallBook
          </h1>
          <p className="mt-2 text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Community Hall Booking &amp; Facility Management
          </p>
        </div>

        <div className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-7 shadow-xs sm:p-9 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
          {error ? (
            <div className="mb-6 rounded-lg border border-[#8C3B3B]/30 bg-[#8C3B3B]/5 px-4 py-3 text-sm text-[#6E2626] dark:border-[#D98282]/30 dark:bg-[#D98282]/10 dark:text-[#F2C6C6]">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242522] px-5 py-3 text-xs font-medium uppercase tracking-[0.18em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in</span>
                </>
              ) : (
                <span>Sign in</span>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#6E6A61] dark:text-[#9E998E]">
            New community member?{" "}
            <Link
              to="/register"
              className="link-underline font-medium text-[#242522] dark:text-[#C5B08B]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>

      <div className="text-center text-xs text-[#6E6A61] dark:text-[#9E998E]">
        HallBook — Architectural Community Venues
      </div>
    </PageTransition>
  );
}
