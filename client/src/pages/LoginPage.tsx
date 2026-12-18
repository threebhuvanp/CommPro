import { ArrowLeft, Loader2, Lock, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { EntranceReveal, PageTransition } from "../components/MotionPrimitives";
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
    <PageTransition className="grid min-h-screen bg-[#F3F0E9] text-[#242522] lg:grid-cols-12 dark:bg-[#151613] dark:text-[#F3F0E9]">
      {/* Architectural Visual Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden bg-[#151613] lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src="/images/halls/cultural-auditorium.jpg"
          alt="Cultural Auditorium architectural interior"
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#151613]/90 via-[#151613]/35 to-[#151613]/60" />

        <div className="relative z-10">
          <Link
            to="/"
            className="font-serif text-2xl font-medium tracking-tight text-[#F3F0E9]"
          >
            HallBook
          </Link>
        </div>

        <div className="relative z-10 space-y-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#D9C7A3]">
            Member &amp; Steward Portal
          </p>
          <h2 className="font-serif text-4xl leading-[1.1] font-normal text-[#F3F0E9]">
            Curated venues, reserved with quiet precision.
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-[#E6E0D4]/85">
            Access live calendar availability, manage your saved venues, and track
            reservation approvals.
          </p>
        </div>
      </aside>

      {/* Form Panel */}
      <div className="bg-editorial-grain flex flex-col justify-between px-5 py-8 sm:px-10 lg:col-span-7 lg:px-16">
        <div className="mx-auto flex w-full max-w-md items-center justify-between lg:max-w-lg">
          <Link
            to="/"
            className="link-underline inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#5C5850] hover:text-[#242522] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <ThemeToggle variant="compact" />
        </div>

        <EntranceReveal className="mx-auto my-10 w-full max-w-md">
          <div className="mb-8">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
              Welcome Back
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
        </EntranceReveal>

        <div className="text-center text-xs text-[#6E6A61] dark:text-[#9E998E]">
          HallBook — Architectural Community Venues
        </div>
      </div>
    </PageTransition>
  );
}
