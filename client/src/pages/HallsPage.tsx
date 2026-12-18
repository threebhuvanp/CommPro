import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Clock,
  Heart,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { HallImage } from "../components/HallImage";
import { CatalogueSkeleton, ErrorBanner } from "../components/LoadingState";
import { ImageReveal, Reveal } from "../components/MotionPrimitives";
import { VenueTiltCard } from "../components/VenueInteractions";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { AvailabilityResponse, Hall, HallSortOption } from "../types/api";

const CAPACITY_OPTIONS: { label: string; value: number }[] = [
  { label: "Any capacity", value: 0 },
  { label: "50+ guests", value: 50 },
  { label: "100+ guests", value: 100 },
  { label: "250+ guests", value: 250 },
  { label: "400+ guests", value: 400 },
];

const SORT_OPTIONS: { label: string; value: HallSortOption }[] = [
  { label: "Curated Order", value: "id" },
  { label: "Name (A–Z)", value: "name_asc" },
  { label: "Name (Z–A)", value: "name_desc" },
  { label: "Capacity (Low to High)", value: "capacity_asc" },
  { label: "Capacity (High to Low)", value: "capacity_desc" },
  { label: "Rate (Low to High)", value: "price_asc" },
  { label: "Rate (High to Low)", value: "price_desc" },
];

export function HallsPage() {
  const reducedMotion = useReducedMotion();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [halls, setHalls] = useState<Hall[]>([]);
  const [allHallTypes, setAllHallTypes] = useState<string[]>([]);
  const [allFacilities, setAllFacilities] = useState<string[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<Set<number>>(new Set());
  const [togglingFavId, setTogglingFavId] = useState<number | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [hallType, setHallType] = useState<string>("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<HallSortOption>("id");
  const [onlyFavourites, setOnlyFavourites] = useState(false);
  const [showFacilitiesFilter, setShowFacilitiesFilter] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayInputDate());
  const [availabilityByHall, setAvailabilityByHall] = useState<
    Record<number, AvailabilityResponse>
  >({});
  const [loadingAvailabilityId, setLoadingAvailabilityId] = useState<number | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Load baseline metadata (types, facilities) and user's persistent favourites
  useEffect(() => {
    let cancelled = false;
    hallsApi
      .list()
      .then((allHalls) => {
        if (cancelled) return;
        const types = Array.from(new Set(allHalls.map((h) => h.hallType))).sort();
        const facs = Array.from(
          new Set(allHalls.flatMap((h) => h.facilities)),
        ).sort();
        setAllHallTypes(types);
        setAllFacilities(facs);
      })
      .catch(() => {
        // Metadata load failure handled by main list
      });

    if (user) {
      hallsApi
        .listFavourites()
        .then((res) => {
          if (!cancelled) {
            setFavouriteIds(new Set(res.hallIds));
          }
        })
        .catch(() => {
          // Ignore favourite load error on initial mount
        });
    }

    return () => {
      cancelled = true;
    };
  }, [user]);

  const loadHalls = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await hallsApi.list({
        search: debouncedSearch || undefined,
        minCapacity: minCapacity > 0 ? minCapacity : undefined,
        hallType: hallType || undefined,
        facilities: selectedFacilities.length > 0 ? selectedFacilities : undefined,
        sort: sortBy,
      });
      setHalls(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load community halls"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, minCapacity, hallType, selectedFacilities, sortBy]);

  useEffect(() => {
    void loadHalls();
  }, [loadHalls]);

  const visibleHalls = useMemo(() => {
    if (!onlyFavourites) return halls;
    return halls.filter((h) => favouriteIds.has(h.id));
  }, [halls, onlyFavourites, favouriteIds]);

  const hasActiveFilters =
    debouncedSearch.length > 0 ||
    minCapacity > 0 ||
    hallType !== "" ||
    selectedFacilities.length > 0 ||
    onlyFavourites ||
    sortBy !== "id";

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setMinCapacity(0);
    setHallType("");
    setSelectedFacilities([]);
    setOnlyFavourites(false);
    setSortBy("id");
  };

  const toggleFacility = (facility: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(facility)
        ? prev.filter((item) => item !== facility)
        : [...prev, facility],
    );
  };

  const handleToggleFavourite = async (hall: Hall) => {
    if (!user) return;
    const isFav = favouriteIds.has(hall.id);
    setTogglingFavId(hall.id);

    try {
      if (isFav) {
        await hallsApi.removeFavourite(hall.id);
        setFavouriteIds((prev) => {
          const next = new Set(prev);
          next.delete(hall.id);
          return next;
        });
        showToast(`Removed ${hall.name} from saved venues`, "info");
      } else {
        await hallsApi.addFavourite(hall.id);
        setFavouriteIds((prev) => new Set(prev).add(hall.id));
        showToast(`Saved ${hall.name} to your favourites`, "success");
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, "Failed to update favourites"), "error");
    } finally {
      setTogglingFavId(null);
    }
  };

  const handleCheckAvailability = async (hallId: number) => {
    setLoadingAvailabilityId(hallId);
    setAvailabilityError(null);
    try {
      const res = await bookingsApi.availability(hallId, selectedDate);
      setAvailabilityByHall((prev) => ({ ...prev, [hallId]: res }));
    } catch (err) {
      setAvailabilityError(getApiErrorMessage(err, "Failed to check availability"));
    } finally {
      setLoadingAvailabilityId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#D9D2C5] pb-6 sm:flex-row sm:items-end dark:border-[#2E2F29]">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#A18B68] dark:text-[#C5B08B]">
            Venue Catalogue
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-normal tracking-tight text-[#242522] sm:text-4xl dark:text-[#F3F0E9]">
            Community Halls
          </h1>
          <p className="mt-1.5 text-sm text-[#6E6A61] dark:text-[#9E998E]">
            Search architectural venues, filter by capacity and amenities, and check live availability.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start rounded-full border border-[#D9D2C5] bg-[#FAF8F4] px-4 py-2 sm:self-auto dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
          <Calendar className="h-4 w-4 text-[#A18B68] dark:text-[#C5B08B]" />
          <label
            htmlFor="avail-date"
            className="text-xs font-medium uppercase tracking-[0.12em] text-[#6E6A61] dark:text-[#9E998E]"
          >
            Date:
          </label>
          <input
            id="avail-date"
            type="date"
            value={selectedDate}
            min={getTodayInputDate()}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setAvailabilityByHall({});
            }}
            className="bg-transparent text-xs font-medium text-[#242522] focus:outline-none dark:text-[#F3F0E9]"
          />
        </div>
      </div>

      {/* Search, Filters & Sort Bar */}
      <section
        aria-label="Search and filter venues"
        className="space-y-4 rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] p-5 dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
      >
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A18B68] dark:text-[#C5B08B]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by hall name, location, or feature..."
              aria-label="Search halls"
              className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#242522] placeholder:text-[#9E998E] transition-[border-color,box-shadow] duration-200 focus:border-[#A18B68] focus:outline-none focus:ring-2 focus:ring-[#A18B68]/15 dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9] dark:focus:border-[#C5B08B]"
            />
          </div>

          {/* Capacity Filter */}
          <div className="md:col-span-2">
            <select
              value={minCapacity}
              onChange={(e) => setMinCapacity(Number(e.target.value))}
              aria-label="Filter by minimum capacity"
              className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2.5 text-xs font-medium text-[#242522] transition-[border-color,box-shadow] duration-200 focus:border-[#A18B68] focus:outline-none focus:ring-2 focus:ring-[#A18B68]/15 dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
            >
              {CAPACITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Type Filter */}
          <div className="md:col-span-2">
            <select
              value={hallType}
              onChange={(e) => setHallType(e.target.value)}
              aria-label="Filter by venue type"
              className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2.5 text-xs font-medium text-[#242522] transition-[border-color,box-shadow] duration-200 focus:border-[#A18B68] focus:outline-none focus:ring-2 focus:ring-[#A18B68]/15 dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
            >
              <option value="">All venue types</option>
              {allHallTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as HallSortOption)}
              aria-label="Sort venues"
              className="w-full rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/60 px-3 py-2.5 text-xs font-medium text-[#242522] transition-[border-color,box-shadow] duration-200 focus:border-[#A18B68] focus:outline-none focus:ring-2 focus:ring-[#A18B68]/15 dark:border-[#383932] dark:bg-[#151613] dark:text-[#F3F0E9]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Secondary Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D2C5]/70 pt-3.5 dark:border-[#2E2F29]">
          <div className="flex flex-wrap items-center gap-2.5">
            {allFacilities.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowFacilitiesFilter((prev) => !prev)}
                aria-expanded={showFacilitiesFilter}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                  showFacilitiesFilter || selectedFacilities.length > 0
                    ? "border-[#242522] bg-[#242522] text-[#F3F0E9] dark:border-[#C5B08B] dark:bg-[#C5B08B] dark:text-[#151613]"
                    : "border-[#D9D2C5] bg-transparent text-[#5C5850] hover:border-[#A18B68] dark:border-[#383932] dark:text-[#B8B2A6]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>
                  Facilities
                  {selectedFacilities.length > 0 ? ` (${selectedFacilities.length})` : ""}
                </span>
              </button>
            ) : null}

            {user ? (
              <button
                type="button"
                onClick={() => setOnlyFavourites((prev) => !prev)}
                aria-pressed={onlyFavourites}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                  onlyFavourites
                    ? "border-[#A18B68] bg-[#A18B68] text-[#FAF8F4] dark:border-[#C5B08B] dark:bg-[#C5B08B] dark:text-[#151613]"
                    : "border-[#D9D2C5] bg-transparent text-[#5C5850] hover:border-[#A18B68] dark:border-[#383932] dark:text-[#B8B2A6]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${onlyFavourites ? "fill-current" : ""}`}
                />
                <span>Saved ({favouriteIds.size})</span>
              </button>
            ) : null}

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.12em] text-[#A18B68] hover:text-[#242522] dark:text-[#C5B08B] dark:hover:text-[#F3F0E9]"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>

          <p className="text-xs text-[#6E6A61] dark:text-[#9E998E]">
            Showing {visibleHalls.length} {visibleHalls.length === 1 ? "venue" : "venues"}
          </p>
        </div>

        {/* Facilities Filter Pills */}
        <AnimatePresence initial={false}>
        {showFacilitiesFilter && allFacilities.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: "easeOut" }}
            className="flex flex-wrap gap-2 overflow-hidden border-t border-[#D9D2C5]/70 pt-3.5 dark:border-[#2E2F29]"
          >
            {allFacilities.map((facility) => {
              const active = selectedFacilities.includes(facility);
              return (
                <button
                  key={facility}
                  type="button"
                  onClick={() => toggleFacility(facility)}
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "border-[#242522] bg-[#242522] text-[#F3F0E9] dark:border-[#C5B08B] dark:bg-[#C5B08B] dark:text-[#151613]"
                      : "border-[#D9D2C5] bg-[#F3F0E9]/70 text-[#5C5850] hover:border-[#A18B68] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#A39E93]"
                  }`}
                >
                  {facility}
                </button>
              );
            })}
          </motion.div>
        ) : null}
        </AnimatePresence>
      </section>

      {availabilityError ? <ErrorBanner message={availabilityError} /> : null}
      {loading ? <CatalogueSkeleton /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadHalls} /> : null}

      {!loading && !error ? (
        visibleHalls.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D9D2C5] bg-[#FAF8F4] p-12 text-center dark:border-[#2E2F29] dark:bg-[#1E1F1B]">
            <p className="text-sm text-[#6E6A61] dark:text-[#9E998E]">
              No community halls match your current search or filter criteria.
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="link-underline mt-3 text-xs font-medium uppercase tracking-[0.16em] text-[#242522] dark:text-[#C5B08B]"
              >
                Clear all filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {visibleHalls.map((hall, idx) => {
              const availability = availabilityByHall[hall.id];
              const isChecking = loadingAvailabilityId === hall.id;
              const isFav = favouriteIds.has(hall.id);
              const isTogglingFav = togglingFavId === hall.id;

              return (
                <Reveal key={hall.id} delayMs={idx * 50}>
                  <VenueTiltCard className="h-full [transform-style:preserve-3d]">
                  <article className="group flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#D9D2C5]/80 bg-[#FAF8F4] transition-colors hover:border-[#A18B68]/60 dark:border-[#2E2F29] dark:bg-[#1E1F1B] dark:hover:border-[#C5B08B]/40">
                    <div>
                      <div className="relative">
                        <Link
                          to={`/halls/${hall.id}`}
                          data-cursor="EXPLORE"
                          className="relative block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A18B68]"
                        >
                          <ImageReveal className="aspect-[16/10] w-full bg-[#EAE4D8] dark:bg-[#151613]">
                            <HallImage
                              src={hall.imageUrl}
                              alt={`${hall.name} venue`}
                              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                          </ImageReveal>
                          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-[#F3F0E9]/30 bg-[#151613]/65 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#F3F0E9] opacity-0 backdrop-blur-xs transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
                            View venue · Up to {hall.capacity} guests
                          </span>
                        </Link>

                        {user ? (
                          <button
                            type="button"
                            disabled={isTogglingFav}
                            onClick={() => void handleToggleFavourite(hall)}
                            aria-label={
                              isFav
                                ? `Remove ${hall.name} from favourites`
                                : `Save ${hall.name} to favourites`
                            }
                            aria-pressed={isFav}
                            className={`absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-xs transition-colors ${
                              isFav
                                ? "border-[#A18B68] bg-[#242522]/85 text-[#D9C7A3]"
                                : "border-[#F3F0E9]/40 bg-[#151613]/45 text-[#F3F0E9] hover:bg-[#151613]/75"
                            }`}
                          >
                            <Heart
                              className={`h-4 w-4 ${isFav ? "fill-current" : ""}`}
                            />
                          </button>
                        ) : null}
                      </div>

                      <div className="p-6 sm:p-7">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#A18B68] dark:text-[#C5B08B]">
                              {hall.hallType}
                            </p>
                            <Link to={`/halls/${hall.id}`}>
                              <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-tight text-[#242522] transition-colors hover:text-[#A18B68] sm:text-3xl dark:text-[#F3F0E9] dark:hover:text-[#C5B08B]">
                                {hall.name}
                              </h2>
                            </Link>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6E6A61] dark:text-[#9E998E]">
                              <MapPin className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                              <span>{hall.location}</span>
                            </p>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${
                              hall.isActive
                                ? "border-[#3E6B52]/35 bg-[#3E6B52]/10 text-[#2D523D] dark:border-[#7BB694]/35 dark:bg-[#7BB694]/10 dark:text-[#A8D5BA]"
                                : "border-[#D9D2C5] bg-[#EAE4D8]/60 text-[#6E6A61] dark:border-[#383932] dark:bg-[#262722] dark:text-[#9E998E]"
                            }`}
                          >
                            {hall.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-[#5C5850] dark:text-[#B8B2A6]">
                          {hall.description || "Multipurpose community hall."}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center gap-4 border-y border-[#D9D2C5]/70 py-3 text-xs text-[#5C5850] dark:border-[#2E2F29] dark:text-[#B8B2A6]">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Users className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                            Up to {hall.capacity} guests
                          </span>
                          {hall.hourlyRate !== null ? (
                            <span className="font-medium text-[#242522] dark:text-[#F3F0E9]">
                              {hall.hourlyRate.toLocaleString()} / hour
                            </span>
                          ) : null}
                        </div>

                        {hall.facilities.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {hall.facilities.slice(0, 5).map((facility) => (
                              <span
                                key={facility}
                                className="rounded-full border border-[#D9D2C5]/80 bg-[#F3F0E9]/70 px-2.5 py-1 text-[11px] text-[#5C5850] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#A39E93]"
                              >
                                {facility}
                              </span>
                            ))}
                            {hall.facilities.length > 5 ? (
                              <span className="rounded-full border border-[#D9D2C5]/80 bg-[#F3F0E9]/70 px-2.5 py-1 text-[11px] text-[#6E6A61] dark:border-[#2E2F29] dark:bg-[#151613] dark:text-[#9E998E]">
                                +{hall.facilities.length - 5} more
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        {availability ? (
                          <div className="mt-5 rounded-lg border border-[#D9D2C5] bg-[#F3F0E9]/70 p-4 dark:border-[#2E2F29] dark:bg-[#151613]">
                            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#5C5850] dark:text-[#B8B2A6]">
                              Unavailable slots · {formatDate(availability.date)}
                            </p>
                            {availability.unavailableSlots.length === 0 ? (
                              <p className="mt-2 text-xs font-medium text-[#2D523D] dark:text-[#A8D5BA]">
                                All time slots are currently open for booking requests.
                              </p>
                            ) : (
                              <ul className="mt-2.5 space-y-1.5">
                                {availability.unavailableSlots.map((slot, slotIdx) => (
                                  <li
                                    key={`${slot.type}-${slot.startTime}-${slotIdx}`}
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
                            )}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D2C5]/70 px-6 py-4 sm:px-7 dark:border-[#2E2F29]">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleCheckAvailability(hall.id)}
                          disabled={isChecking}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D2C5] bg-transparent px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-[#242522] transition-colors hover:border-[#242522] disabled:opacity-60 dark:border-[#383932] dark:text-[#F3F0E9] dark:hover:border-[#C5B08B]"
                        >
                          <Clock className="h-3.5 w-3.5 text-[#A18B68] dark:text-[#C5B08B]" />
                          <span>{isChecking ? "Checking..." : "Availability"}</span>
                        </button>

                        <Link
                          to={`/halls/${hall.id}`}
                          className="link-underline inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.12em] text-[#5C5850] hover:text-[#242522] dark:text-[#B8B2A6] dark:hover:text-[#F3F0E9]"
                        >
                          <span>Details</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      {user?.role === "member" && hall.isActive ? (
                        <Link
                          to={`/book?hallId=${hall.id}&date=${selectedDate}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#242522] px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#F3F0E9] transition-colors hover:bg-[#3A3B36] dark:bg-[#C5B08B] dark:text-[#151613] dark:hover:bg-[#D4C2A1]"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          <span>Reserve</span>
                        </Link>
                      ) : null}
                    </div>
                  </article>
                  </VenueTiltCard>
                </Reveal>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}
