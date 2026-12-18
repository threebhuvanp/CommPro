import { ArrowRight, MapPin, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HallImage } from "../components/HallImage";
import { LoadingSpinner } from "../components/LoadingState";
import {
  EntranceReveal,
  ImageReveal,
  PageTransition,
  ParallaxHero,
  Reveal,
  useHeroScrollProgress,
  usePrefersReducedMotion,
} from "../components/MotionPrimitives";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";
import { hallsApi } from "../lib/api";
import type { Hall } from "../types/api";

export function LandingPage() {
  const { user } = useAuth();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [loading, setLoading] = useState(true);
  const [navScrolled, setNavScrolled] = useState(false);

  const heroScrollProgress = useHeroScrollProgress();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      setNavScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    hallsApi
      .list(true)
      .then((data) => {
        if (!cancelled) setHalls(data);
      })
      .catch(() => {
        if (!cancelled) setHalls([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showcaseHalls = useMemo(() => halls.slice(0, 6), [halls]);

  const portalPath = user ? (user.role === "admin" ? "/admin" : "/dashboard") : "/login";

  return (
    <PageTransition className="min-h-screen bg-[#F3F0E9] text-[#242522] dark:bg-[#151613] dark:text-[#F3F0E9]">
      {/* Minimal Transparent Navigation over Hero, transitioning on scroll */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${
          navScrolled
            ? "border-b border-[#D9D2C5]/80 bg-[#F3F0E9]/92 text-[#242522] backdrop-blur-md dark:border-[#2E2F29] dark:bg-[#151613]/92 dark:text-[#F3F0E9]"
            : "border-b border-transparent bg-transparent text-[#F3F0E9]"
        }`}
      >
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
          <EntranceReveal delayMs={60} yOffset={8}>
            <Link
              to="/"
              className="font-serif text-2xl font-medium tracking-tight transition-opacity hover:opacity-80"
            >
              HallBook
            </Link>
          </EntranceReveal>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
            <a
              href="#brand-intro"
              className="link-underline text-xs font-medium uppercase tracking-[0.18em] opacity-85 hover:opacity-100"
            >
              Philosophy
            </a>
            <a
              href="#showcase"
              className="link-underline text-xs font-medium uppercase tracking-[0.18em] opacity-85 hover:opacity-100"
            >
              Venues
            </a>
            <Link
              to={portalPath}
              className="link-underline text-xs font-medium uppercase tracking-[0.18em] opacity-85 hover:opacity-100"
            >
              {user ? "Portal" : "Sign In"}
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle variant="compact" />
            <Link
              to="/halls"
              className={`rounded-full px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                navScrolled
                  ? "bg-[#242522] text-[#F3F0E9] hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
                  : "border border-[#F3F0E9]/45 bg-[#F3F0E9]/10 text-[#F3F0E9] backdrop-blur-xs hover:bg-[#F3F0E9] hover:text-[#242522]"
              }`}
            >
              Explore Venues
            </Link>
          </div>
        </div>
      </header>

      {/* 1. Full-Screen Cinematic Hero (100svh) */}
      <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-[#151613]">
        <div className="absolute inset-0 overflow-hidden">
          <ParallaxHero className="h-full w-full">
            <img
              src="/images/halls/grand-celebration-hall.jpg"
              alt="Architectural interior of the Grand Celebration Hall"
              className="h-full w-full object-cover"
            />
          </ParallaxHero>
          <div className="absolute inset-0 bg-[#151613]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#151613]/85 via-[#151613]/25 to-[#151613]/50" />
        </div>

        <div
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `translate3d(0, ${-heroScrollProgress * 28}px, 0)`,
                  opacity: Math.max(1 - heroScrollProgress * 1.15, 0.1),
                }
          }
          className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-20 pt-32 sm:px-8 sm:pb-24 lg:px-12"
        >
          <EntranceReveal delayMs={120}>
            <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#D9C7A3]">
              HallBook Architectural Venues
            </p>
          </EntranceReveal>

          <EntranceReveal delayMs={240}>
            <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.02] font-normal tracking-tight text-[#F3F0E9] sm:text-6xl lg:text-7xl">
              Every occasion deserves a beautiful setting.
            </h1>
          </EntranceReveal>

          <EntranceReveal delayMs={380}>
            <p className="mt-5 max-w-xl text-sm leading-relaxed font-light text-[#E6E0D4] sm:text-base">
              Discover exceptional spaces for life&apos;s most meaningful gatherings.
            </p>
          </EntranceReveal>

          <EntranceReveal delayMs={500}>
            <div className="mt-9 flex flex-wrap items-center gap-4 sm:gap-6">
              <Link
                to="/halls"
                className="inline-flex items-center gap-3 rounded-full bg-[#F3F0E9] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#242522] transition-colors hover:bg-[#FAF8F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3F0E9]"
              >
                <span>Explore Venues</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#brand-intro"
                className="inline-flex items-center gap-2 rounded-full border border-[#F3F0E9]/40 px-6 py-3.5 text-xs font-medium uppercase tracking-[0.18em] text-[#F3F0E9] transition-colors hover:border-[#F3F0E9] hover:bg-[#F3F0E9]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3F0E9]"
              >
                <span>Discover HallBook</span>
              </a>
            </div>
          </EntranceReveal>
        </div>

        {/* Refined Animated Scroll Indicator */}
        <a
          href="#brand-intro"
          aria-label="Scroll to brand introduction"
          className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-[#F3F0E9]/75 transition-opacity hover:text-[#F3F0E9]"
        >
          <span className="text-[10px] font-medium uppercase tracking-[0.26em]">
            Scroll
          </span>
          <span className="relative h-8 w-px overflow-hidden bg-[#F3F0E9]/25">
            <span className="animate-scroll-hairline absolute inset-x-0 top-0 h-full w-full bg-[#D9C7A3]" />
          </span>
        </a>
      </section>

      {/* 5. Brand Introduction */}
      <section
        id="brand-intro"
        className="border-b border-[#D9D2C5] bg-[#F3F0E9] py-24 sm:py-32 dark:border-[#2E2F29] dark:bg-[#151613]"
      >
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#A18B68] dark:text-[#C5B08B]">
              The Philosophy
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.08] font-normal tracking-tight text-[#242522] sm:text-5xl lg:text-6xl dark:text-[#F3F0E9]">
              Spaces that bring people together.
            </h2>
            <div className="mx-auto my-8 h-px w-16 bg-[#A18B68]/60 dark:bg-[#C5B08B]/50" />
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#5C5850] sm:text-base dark:text-[#B8B2A6]">
              Designed with architectural restraint and quiet hospitality, each HallBook
              venue balances acoustic clarity, natural proportion, and effortless
              scheduling — so every milestone, symposium, and celebration unfolds with ease.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 4. Editorial Venue Showcase (Asymmetric Image-Led Composition) */}
      <section
        id="showcase"
        className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32 lg:px-12"
      >
        <Reveal>
          <div className="flex flex-col justify-between gap-6 border-b border-[#D9D2C5] pb-10 md:flex-row md:items-end dark:border-[#2E2F29]">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-[#A18B68] dark:text-[#C5B08B]">
                Curated Portfolio
              </p>
              <h2 className="mt-3 font-serif text-4xl font-normal tracking-tight text-[#242522] sm:text-5xl dark:text-[#F3F0E9]">
                Architectural Venues
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[#5C5850] dark:text-[#A39E93]">
              Live availability, transparent capacities, and tailored amenities across our
              collection of halls, auditoriums, and open-air gardens.
            </p>
          </div>
        </Reveal>

        {loading ? (
          <LoadingSpinner label="Curating venues..." />
        ) : showcaseHalls.length === 0 ? (
          <div className="py-20 text-center text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Venue showcase is currently loading. Sign in or visit the catalogue to browse
            available halls.
          </div>
        ) : (
          <div className="mt-16 space-y-24 sm:space-y-32">
            {showcaseHalls.map((hall, idx) => {
              const reverse = idx % 2 === 1;
              const venueActionPath = `/halls/${hall.id}`;

              return (
                <article
                  key={hall.id}
                  className="group grid items-center gap-10 lg:grid-cols-12 lg:gap-14"
                >
                  <div className={reverse ? "lg:order-2 lg:col-span-7" : "lg:col-span-7"}>
                    <ImageReveal className="aspect-[16/10] w-full rounded-xl bg-[#EAE4D8] dark:bg-[#1E1F1B]">
                      <HallImage
                        src={hall.imageUrl}
                        alt={`${hall.name} architectural view`}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                    </ImageReveal>
                  </div>

                  <Reveal
                    delayMs={120}
                    className={reverse ? "lg:order-1 lg:col-span-5" : "lg:col-span-5"}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
                        {String(idx + 1).padStart(2, "0")} · {hall.hallType}
                      </span>
                      {hall.hourlyRate !== null ? (
                        <span className="text-xs font-medium text-[#5C5850] dark:text-[#B8B2A6]">
                          {hall.hourlyRate.toLocaleString()} / hr
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
                      {hall.name}
                    </h3>

                    <p className="mt-4 text-sm leading-relaxed text-[#5C5850] dark:text-[#B8B2A6]">
                      {hall.description || "Multipurpose architectural community hall."}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-y border-[#D9D2C5]/80 py-3.5 text-xs text-[#6E6A61] dark:border-[#2E2F29] dark:text-[#9E998E]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        {hall.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        Capacity: {hall.capacity} guests
                      </span>
                    </div>

                    {hall.facilities.length > 0 ? (
                      <div className="mt-5 flex flex-wrap gap-1.5">
                        {hall.facilities.slice(0, 5).map((facility) => (
                          <span
                            key={facility}
                            className="rounded-full border border-[#D9D2C5]/90 bg-[#FAF8F4] px-3 py-1 text-[11px] text-[#5C5850] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#A39E93]"
                          >
                            {facility}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-7">
                      <Link
                        to={venueActionPath}
                        className="link-underline inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-[#242522] dark:text-[#F3F0E9]"
                      >
                        <span>
                          {user?.role === "member" ? "Reserve This Space" : "Explore Venue"}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </Reveal>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. Final Booking Invitation */}
      <section className="border-y border-[#D9D2C5] bg-[#FAF8F4] py-24 sm:py-32 dark:border-[#2E2F29] dark:bg-[#191A17]">
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#A18B68] dark:text-[#C5B08B]">
              Begin Your Reservation
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.08] font-normal tracking-tight text-[#242522] sm:text-5xl lg:text-6xl dark:text-[#F3F0E9]">
              Find the perfect space for your next occasion.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#5C5850] dark:text-[#A39E93]">
              Inspect real-time date availability, compare architectural specifications, and
              submit your booking request in moments.
            </p>
            <div className="mt-10">
              <Link
                to="/halls"
                className="inline-flex items-center gap-3 rounded-full bg-[#242522] px-8 py-4 text-xs font-medium uppercase tracking-[0.18em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
              >
                <span>Explore Available Halls</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Refined Editorial Footer */}
      <footer className="bg-[#F3F0E9] py-14 dark:bg-[#151613]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 sm:px-8 md:flex-row md:items-center lg:px-12">
          <div>
            <p className="font-serif text-2xl font-medium tracking-tight text-[#242522] dark:text-[#F3F0E9]">
              HallBook
            </p>
            <p className="mt-1 text-xs text-[#6E6A61] dark:text-[#9E998E]">
              Architectural Community Venues &amp; Reservation Stewardship
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-[0.16em] text-[#5C5850] dark:text-[#B8B2A6]">
            <Link to="/halls" className="link-underline hover:text-[#242522] dark:hover:text-[#F3F0E9]">
              Explore Venues
            </Link>
            <Link to="/login" className="link-underline hover:text-[#242522] dark:hover:text-[#F3F0E9]">
              Sign In
            </Link>
            <Link to="/register" className="link-underline hover:text-[#242522] dark:hover:text-[#F3F0E9]">
              Register
            </Link>
          </div>

          <div className="w-full max-w-[220px]">
            <ThemeToggle variant="segmented" />
          </div>
        </div>
      </footer>
    </PageTransition>
  );
}
