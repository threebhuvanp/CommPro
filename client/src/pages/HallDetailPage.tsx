import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  Expand,
  Heart,
  MapPin,
  Users,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HallImage } from "../components/HallImage";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { MonthlyAvailabilityCalendar } from "../components/MonthlyAvailabilityCalendar";
import { ImageReveal, Reveal } from "../components/MotionPrimitives";
import { VenueLightbox } from "../components/VenueLightbox";
import { MagneticLink } from "../components/VenueInteractions";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { AvailabilityResponse, Hall } from "../types/api";

const ARCHITECTURAL_GALLERY_FALLBACKS = [
  "/images/halls/grand-celebration-hall.jpg",
  "/images/halls/community-main-hall.jpg",
  "/images/halls/cultural-auditorium.jpg",
  "/images/halls/conference-hall.jpg",
];

export function HallDetailPage() {
  const reducedMotion = useReducedMotion();
  const { id } = useParams();
  const hallId = Number(id);
  const { user } = useAuth();
  const { showToast } = useToast();

  const [hall, setHall] = useState<Hall | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isFavourite, setIsFavourite] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayInputDate());
  const [selectedSlot, setSelectedSlot] = useState<{
    startTime: string;
    endTime: string;
  } | null>(null);
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);

  const loadHall = useCallback(async () => {
    if (!Number.isInteger(hallId) || hallId <= 0) {
      setError("Invalid venue identifier.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await hallsApi.getById(hallId);
      setHall(data);
      setActiveImage(data.imageUrl);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load venue details"));
    } finally {
      setLoading(false);
    }
  }, [hallId]);

  useEffect(() => {
    void loadHall();
  }, [loadHall]);

  useEffect(() => {
    if (!user || !Number.isInteger(hallId) || hallId <= 0) return;
    let cancelled = false;
    hallsApi
      .listFavourites()
      .then((res) => {
        if (!cancelled) {
          setIsFavourite(res.hallIds.includes(hallId));
        }
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      cancelled = true;
    };
  }, [user, hallId]);

  useEffect(() => {
    if (!hallId || !selectedDate || !hall) return;
    let cancelled = false;
    setLoadingAvail(true);
    bookingsApi
      .availability(hallId, selectedDate)
      .then((res) => {
        if (!cancelled) setAvailability(res);
      })
      .catch(() => {
        if (!cancelled) setAvailability(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingAvail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hallId, selectedDate, hall]);

  const galleryImages = useMemo(() => {
    if (!hall) return [];
    const primary = hall.imageUrl || "/images/halls/fallback.svg";
    const secondary = ARCHITECTURAL_GALLERY_FALLBACKS.filter((img) => img !== primary).slice(
      0,
      3,
    );
    return [primary, ...secondary];
  }, [hall]);

  const handleToggleFavourite = async () => {
    if (!user || !hall) return;
    setTogglingFav(true);
    try {
      if (isFavourite) {
        await hallsApi.removeFavourite(hall.id);
        setIsFavourite(false);
        showToast(`Removed ${hall.name} from saved venues`, "info");
      } else {
        await hallsApi.addFavourite(hall.id);
        setIsFavourite(true);
        showToast(`Saved ${hall.name} to your favourites`, "success");
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to update favourites"), "error");
    } finally {
      setTogglingFav(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading venue details..." />;
  }

  if (error || !hall) {
    return (
      <div className="space-y-6">
        <Link
          to="/halls"
          className="link-underline inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5C5850] hover:text-[#242522] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Venue Catalogue</span>
        </Link>
        <ErrorBanner
          message={error ?? "Venue not found"}
          onRetry={() => void loadHall()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D9D2C5] pb-5 dark:border-[#2E2F29]">
        <Link
          to="/halls"
          className="link-underline inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[#5C5850] hover:text-[#242522] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Venue Catalogue</span>
        </Link>

        {user ? (
          <button
            type="button"
            disabled={togglingFav}
            onClick={() => void handleToggleFavourite()}
            aria-pressed={isFavourite}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
              isFavourite
                ? "border-[#A18B68] bg-[#A18B68] text-[#FAF8F4] dark:border-[#C5B08B] dark:bg-[#C5B08B] dark:text-[#151613]"
                : "border-[#D9D2C5] bg-[#FAF8F4] text-[#242522] hover:border-[#A18B68] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#F3F0E9]"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavourite ? "fill-current" : ""}`} />
            <span>{isFavourite ? "Saved Venue" : "Save Venue"}</span>
          </button>
        ) : null}
      </div>

      {/* Hero Photograph & Gallery */}
      <section className="space-y-4">
        <div
          data-cursor="VIEW"
          onClick={() => setLightboxOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setLightboxOpen(true);
            }
          }}
          aria-label={`Open full-screen gallery for ${hall.name}`}
          className="group relative cursor-pointer"
        >
          <ImageReveal className="aspect-[16/9] max-h-[540px] w-full rounded-xl bg-[#EAE4D8] dark:bg-[#1E1F1B]">
            <div className="relative h-full w-full overflow-hidden">
              <AnimatePresence initial={false} mode="sync">
                <motion.div
                  key={activeImage ?? hall.imageUrl}
                  initial={{ opacity: 0, scale: reducedMotion ? 1 : 1.015 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  <HallImage
                    src={activeImage ?? hall.imageUrl}
                    alt={`${hall.name} architectural view`}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </ImageReveal>
          <span className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full border border-[#F3F0E9]/35 bg-[#151613]/65 px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-[#F3F0E9] backdrop-blur-xs transition-opacity group-hover:bg-[#151613]/85">
            <Expand className="h-3 w-3" />
            <span>Full-Screen Gallery</span>
          </span>
        </div>

        <VenueLightbox
          open={lightboxOpen}
          images={galleryImages}
          activeIndex={Math.max(
            galleryImages.indexOf(activeImage ?? hall.imageUrl ?? ""),
            0,
          )}
          title={hall.name}
          onSelectIndex={(idx) => setActiveImage(galleryImages[idx] ?? null)}
          onClose={() => setLightboxOpen(false)}
        />

        {galleryImages.length > 1 ? (
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {galleryImages.map((imgSrc, idx) => {
              const selected = (activeImage ?? hall.imageUrl) === imgSrc;
              return (
                <button
                  key={`${imgSrc}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgSrc)}
                  aria-label={`View gallery photograph ${idx + 1}`}
                  className={`group overflow-hidden rounded-lg border transition-all ${
                    selected
                      ? "border-[#A18B68] ring-2 ring-[#A18B68]/30 dark:border-[#C5B08B] dark:ring-[#C5B08B]/30"
                      : "border-[#D9D2C5] opacity-75 hover:opacity-100 dark:border-[#2E2F29]"
                  }`}
                >
                  <HallImage
                    src={imgSrc}
                    alt={`${hall.name} gallery view ${idx + 1}`}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </button>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Main Details + Availability & Reservation Sidebar */}
      <section className="grid gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <Reveal>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
                {hall.hallType}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${
                  hall.isActive
                    ? "border-[#3E6B52]/35 bg-[#3E6B52]/10 text-[#2D523D] dark:border-[#7BB694]/35 dark:bg-[#7BB694]/10 dark:text-[#A8D5BA]"
                    : "border-[#D9D2C5] bg-[#EAE4D8]/60 text-[#6E6A61] dark:border-[#383932] dark:bg-[#262722] dark:text-[#9E998E]"
                }`}
              >
                {hall.isActive ? "Available for Requests" : "Currently Inactive"}
              </span>
            </div>

            <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[#242522] sm:text-5xl dark:text-[#F3F0E9]">
              {hall.name}
            </h1>

            <div className="mt-5 flex flex-wrap gap-6 border-y border-[#D9D2C5]/80 py-4 text-sm text-[#5C5850] dark:border-[#2E2F29] dark:text-[#B8B2A6]">
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                {hall.location}
              </span>
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
                Up to {hall.capacity} guests
              </span>
              {hall.hourlyRate !== null ? (
                <span className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                  {hall.hourlyRate.toLocaleString()} / hour
                </span>
              ) : null}
            </div>

            <div className="mt-6 space-y-3">
              <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                Architectural Overview
              </h2>
              <p className="text-sm leading-relaxed text-[#5C5850] sm:text-base dark:text-[#B8B2A6]">
                {hall.description ||
                  "Thoughtfully proportioned community hall suited for gatherings, conferences, and cultural celebrations."}
              </p>
            </div>
          </Reveal>

          {hall.facilities.length > 0 ? (
            <Reveal delayMs={80}>
              <div className="space-y-4 border-t border-[#D9D2C5] pt-8 dark:border-[#2E2F29]">
                <h2 className="font-serif text-2xl font-normal text-[#242522] dark:text-[#F3F0E9]">
                  Facilities &amp; Amenities
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {hall.facilities.map((facility) => (
                    <div
                      key={facility}
                      className="flex items-center gap-2.5 rounded-lg border border-[#D9D2C5]/80 bg-[#FAF8F4] px-4 py-3 text-sm text-[#242522] dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:text-[#F3F0E9]"
                    >
                      <Check className="h-4 w-4 shrink-0 text-[#A18B68] dark:text-[#C5B08B]" />
                      <span>{facility}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>

        {/* Reservation & Live Availability Card */}
        <aside className="lg:col-span-5">
          <div className="sticky top-8 space-y-5 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-6 sm:p-7 dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            <div className="flex items-baseline justify-between border-b border-[#D9D2C5]/70 pb-4 dark:border-[#2E2F29]">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#A18B68] dark:text-[#C5B08B]">
                  Reservation Inquiry
                </p>
                <p className="mt-1 font-serif text-2xl text-[#242522] dark:text-[#F3F0E9]">
                  {hall.hourlyRate !== null
                    ? `${hall.hourlyRate.toLocaleString()} / hr`
                    : "Standard Community Rate"}
                </p>
              </div>
              <span className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
                Max {hall.capacity}
              </span>
            </div>

            <div>
              <MonthlyAvailabilityCalendar
                hallId={hall.id}
                selectedDate={selectedDate}
                onSelectDate={(nextDate) => {
                  setSelectedDate(nextDate);
                  setSelectedSlot(null);
                }}
                dayAvailability={availability}
                selectedStartTime={selectedSlot?.startTime}
                selectedEndTime={selectedSlot?.endTime}
                onSelectTimeSlot={
                  user?.role === "member" && hall.isActive
                    ? (slotStart, slotEnd) =>
                        setSelectedSlot({ startTime: slotStart, endTime: slotEnd })
                    : undefined
                }
              />
            </div>

            <div className="rounded-lg border border-[#D9D2C5]/80 bg-[#F3F0E9]/60 p-4 dark:border-[#2E2F29] dark:bg-[#151613]">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]">
                Schedule · {formatDate(selectedDate)}
              </p>

              {loadingAvail ? (
                <p className="mt-2.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                  Checking schedule...
                </p>
              ) : availability && availability.unavailableSlots.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {availability.unavailableSlots.map((slot, idx) => (
                    <li
                      key={`${slot.type}-${slot.startTime}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-md border border-[#D9D2C5]/70 bg-[#FAF8F4] px-3 py-2 text-xs dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
                    >
                      <span className="flex items-center gap-1.5 font-medium text-[#242522] dark:text-[#F3F0E9]">
                        {slot.type === "maintenance" ? (
                          <Wrench className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                        )}
                        {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                      </span>
                      <span className="text-[#6E6A61] dark:text-[#9E998E]">
                        {slot.type === "maintenance"
                          ? `Maintenance: ${slot.reason}`
                          : "Reserved"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 text-xs font-medium text-[#2D523D] dark:text-[#A8D5BA]">
                  All time slots are currently open for booking requests.
                </p>
              )}
            </div>

            {user?.role === "member" && hall.isActive ? (
              <MagneticLink
                to={`/book?hallId=${hall.id}&date=${selectedDate}${
                  selectedSlot
                    ? `&startTime=${selectedSlot.startTime}&endTime=${selectedSlot.endTime}`
                    : ""
                }`}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242522] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A18B68] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>Reserve This Venue</span>
              </MagneticLink>
            ) : !hall.isActive ? (
              <p className="text-center text-xs text-[#6E6A61] dark:text-[#9E998E]">
                This venue is currently inactive and not accepting new reservations.
              </p>
            ) : (
              <Link
                to="/admin/bookings"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-[#242522] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#242522] transition-colors hover:bg-[#242522] hover:text-[#F3F0E9] dark:border-[#C5B08B] dark:text-[#F3F0E9] dark:hover:bg-[#C5B08B] dark:hover:text-[#151613]"
              >
                <span>Manage Bookings in Console</span>
              </Link>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
