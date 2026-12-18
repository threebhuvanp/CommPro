import { ArrowLeft, Loader2, Lock, Mail, Phone, User } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { EntranceReveal, PageTransition } from "../components/MotionPrimitives";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getApiErrorMessage } from "../lib/api";

export function RegisterPage() {
  const { user, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const createdUser = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() ? phone.trim() : null,
      });
      showToast(`Welcome to HallBook, ${createdUser.fullName}!`, "success");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="grid min-h-screen bg-[#F3F0E9] text-[#242522] lg:grid-cols-12 dark:bg-[#151613] dark:text-[#F3F0E9]">
      {/* Architectural Visual Panel (Desktop) */}
      <aside className="relative hidden overflow-hidden bg-[#151613] lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <img
          src="/images/halls/open-air-amphitheatre.jpg"
          alt="Open-Air Amphitheatre architectural courtyard"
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
            Community Membership
          </p>
          <h2 className="font-serif text-4xl leading-[1.1] font-normal text-[#F3F0E9]">
            Begin your next gathering in an inspiring setting.
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-[#E6E0D4]/85">
            Create an account to save favourite venues, inspect real-time date
            availability, and submit booking requests.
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

        <EntranceReveal className="mx-auto my-8 w-full max-w-md">
          <div className="mb-7">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
              Membership
            </p>
            <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[#242522] dark:text-[#F3F0E9]">
              Create an account
            </h1>
            <p className="mt-2 text-sm text-[#6E6A61] dark:text-[#9E998E]">
              Register to request community hall reservations
            </p>
          </div>

          <div className="rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-7 shadow-xs sm:p-9 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            {error ? (
              <div className="mb-6 rounded-lg border border-[#8C3B3B]/30 bg-[#8C3B3B]/5 px-4 py-3 text-sm text-[#6E2626] dark:border-[#D98282]/30 dark:bg-[#D98282]/10 dark:text-[#F2C6C6]">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="fullName"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
                >
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
                  <input
                    id="fullName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
                  />
                </div>
              </div>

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
                  htmlFor="phone"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
                >
                  Phone number{" "}
                  <span className="normal-case tracking-normal text-[#9E998E]">(optional)</span>
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
                  <input
                    id="phone"
                    type="tel"
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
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
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]"
                >
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
                  <input
                    id="confirmPassword"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] placeholder:text-[#9E998E] focus:border-[#A18B68] focus:outline-none dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#242522] px-5 py-3 text-xs font-medium uppercase tracking-[0.18em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Creating account</span>
                  </>
                ) : (
                  <span>Create member account</span>
                )}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-[#6E6A61] dark:text-[#9E998E]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="link-underline font-medium text-[#242522] dark:text-[#C5B08B]"
              >
                Sign in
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
