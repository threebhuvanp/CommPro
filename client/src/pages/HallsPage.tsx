import { Building2, Calendar, CalendarPlus, Clock, MapPin, Users, Wrench } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner, LoadingSpinner } from "../components/LoadingState";
import { useAuth } from "../context/AuthContext";
import { bookingsApi, getApiErrorMessage, hallsApi } from "../lib/api";
import { formatDate, formatTime, getTodayInputDate } from "../lib/format";
import type { AvailabilityResponse, Hall } from "../types/api";

export function HallsPage() {
  const { user } = useAuth();
  const [halls, setHalls] = useState<Hall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayInputDate());
  const [availabilityByHall, setAvailabilityByHall] = useState<
    Record<number, AvailabilityResponse>
  >({});
  const [loadingAvailabilityId, setLoadingAvailabilityId] = useState<number | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const loadHalls = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await hallsApi.list();
      setHalls(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load community halls"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHalls();
  }, [loadHalls]);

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
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Community Halls</h1>
          <p className="mt-1 text-sm text-slate-600">
            Explore facility details, capacity, and real-time slot availability.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xs">
          <Calendar className="h-4 w-4 text-slate-500" />
          <label htmlFor="avail-date" className="text-xs font-medium text-slate-600">
            Availability date:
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
            className="text-sm font-medium text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {availabilityError ? <ErrorBanner message={availabilityError} /> : null}
      {loading ? <LoadingSpinner label="Loading community halls..." /> : null}
      {error ? <ErrorBanner message={error} onRetry={loadHalls} /> : null}

      {!loading && !error ? (
        halls.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No community halls found.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {halls.map((hall) => {
              const availability = availabilityByHall[hall.id];
              const isChecking = loadingAvailabilityId === hall.id;

              return (
                <div
                  key={hall.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                          <h2 className="text-lg font-bold text-slate-900">{hall.name}</h2>
                          <p className="flex items-center gap-1 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{hall.location}</span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          hall.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {hall.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      {hall.description || "Multipurpose community hall."}
                    </p>

                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                      <Users className="h-3.5 w-3.5 text-slate-500" />
                      <span>Maximum capacity: {hall.capacity} guests</span>
                    </div>

                    {availability ? (
                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="text-xs font-semibold text-slate-700">
                          Unavailable slots on {formatDate(availability.date)}
                        </p>
                        {availability.unavailableSlots.length === 0 ? (
                          <p className="mt-1.5 text-xs font-medium text-emerald-700">
                            All time slots are currently open for booking requests.
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-1.5">
                            {availability.unavailableSlots.map((slot, idx) => (
                              <li
                                key={`${slot.type}-${slot.startTime}-${idx}`}
                                className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                              >
                                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                                  {slot.type === "maintenance" ? (
                                    <Wrench className="h-3.5 w-3.5 text-amber-600" />
                                  ) : (
                                    <Clock className="h-3.5 w-3.5 text-blue-600" />
                                  )}
                                  {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                                </span>
                                <span className="text-slate-500">
                                  {slot.type === "maintenance"
                                    ? `Maintenance: ${slot.reason}`
                                    : "Booked"}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => handleCheckAvailability(hall.id)}
                      disabled={isChecking}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{isChecking ? "Checking..." : "Check Availability"}</span>
                    </button>

                    {user?.role === "member" && hall.isActive ? (
                      <Link
                        to={`/book?hallId=${hall.id}&date=${selectedDate}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        <span>Book Hall</span>
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : null}
    </div>
  );
}
