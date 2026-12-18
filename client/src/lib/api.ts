import axios from "axios";
import type {
  ApiErrorPayload,
  AppNotification,
  AuthResponse,
  AvailabilityResponse,
  Booking,
  BookingStatus,
  BookingTimelineEvent,
  FavouritesResponse,
  Hall,
  HallBlock,
  HallsQueryFilters,
  MonthAvailabilityResponse,
  User,
} from "../types/api";

export const TOKEN_STORAGE_KEY = "hallbook_token";

const apiBaseUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const data = error.response?.data;
    if (data?.details && data.details.length > 0) {
      return data.details.map((d) => d.message).join(" • ");
    }
    if (data?.error) {
      return data.error;
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export const authApi = {
  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>("/api/auth/login", payload);
    return data;
  },
  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string | null;
  }): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>("/api/auth/register", payload);
    return data;
  },
  async me(): Promise<{ user: User }> {
    const { data } = await apiClient.get<{ user: User }>("/api/auth/me");
    return data;
  },
  async updateProfile(payload: {
    fullName?: string;
    phone?: string | null;
    notifyBookingUpdates?: boolean;
    notifyCancellationUpdates?: boolean;
  }): Promise<{ user: User }> {
    const { data } = await apiClient.patch<{ user: User }>("/api/auth/me", payload);
    return data;
  },
};

export const hallsApi = {
  async list(filters?: boolean | HallsQueryFilters): Promise<Hall[]> {
    const opts: HallsQueryFilters =
      typeof filters === "boolean" ? { active: filters } : (filters ?? {});

    const params: Record<string, string> = {};
    if (opts.active !== undefined) params.active = String(opts.active);
    if (opts.search && opts.search.trim().length > 0) params.search = opts.search.trim();
    if (opts.minCapacity && opts.minCapacity > 0) params.minCapacity = String(opts.minCapacity);
    if (opts.hallType && opts.hallType.trim().length > 0) params.hallType = opts.hallType.trim();
    if (opts.facilities && opts.facilities.length > 0) {
      params.facilities = opts.facilities.join(",");
    }
    if (opts.sort && opts.sort !== "id") params.sort = opts.sort;

    const { data } = await apiClient.get<{ halls: Hall[] }>("/api/halls", {
      params: Object.keys(params).length > 0 ? params : undefined,
    });
    return data.halls;
  },
  async getById(id: number): Promise<Hall> {
    const { data } = await apiClient.get<{ hall: Hall }>(`/api/halls/${id}`);
    return data.hall;
  },
  async listFavourites(): Promise<FavouritesResponse> {
    const { data } = await apiClient.get<FavouritesResponse>("/api/halls/favourites");
    return data;
  },
  async addFavourite(hallId: number): Promise<{ hallId: number; isFavourite: boolean }> {
    const { data } = await apiClient.post<{ hallId: number; isFavourite: boolean }>(
      `/api/halls/${hallId}/favourite`,
    );
    return data;
  },
  async removeFavourite(hallId: number): Promise<{ hallId: number; isFavourite: boolean }> {
    const { data } = await apiClient.delete<{ hallId: number; isFavourite: boolean }>(
      `/api/halls/${hallId}/favourite`,
    );
    return data;
  },
};

export const bookingsApi = {
  async create(payload: {
    hallId: number;
    eventName: string;
    eventDescription?: string | null;
    bookingDate: string;
    startTime: string;
    endTime: string;
    attendees: number;
  }): Promise<Booking> {
    const { data } = await apiClient.post<{ booking: Booking }>("/api/bookings", payload);
    return data.booking;
  },
  async myBookings(status?: BookingStatus): Promise<Booking[]> {
    const params = status ? { status } : undefined;
    const { data } = await apiClient.get<{ bookings: Booking[] }>("/api/bookings/my", {
      params,
    });
    return data.bookings;
  },
  async availability(hallId: number, date: string): Promise<AvailabilityResponse> {
    const { data } = await apiClient.get<AvailabilityResponse>(
      "/api/bookings/availability",
      {
        params: { hall_id: hallId, date },
      },
    );
    return data;
  },
  async monthAvailability(hallId: number, month: string): Promise<MonthAvailabilityResponse> {
    const { data } = await apiClient.get<MonthAvailabilityResponse>(
      "/api/bookings/availability/month",
      {
        params: { hall_id: hallId, month },
      },
    );
    return data;
  },
  async requestCancellation(id: number, reason: string): Promise<Booking> {
    const { data } = await apiClient.post<{ booking: Booking }>(
      `/api/bookings/${id}/cancel-request`,
      { reason },
    );
    return data.booking;
  },
  async timeline(id: number): Promise<{ bookingId: number; events: BookingTimelineEvent[] }> {
    const { data } = await apiClient.get<{
      bookingId: number;
      events: BookingTimelineEvent[];
    }>(`/api/bookings/${id}/timeline`);
    return data;
  },
};

export const notificationsApi = {
  async list(): Promise<{ notifications: AppNotification[]; unreadCount: number }> {
    const { data } = await apiClient.get<{
      notifications: AppNotification[];
      unreadCount: number;
    }>("/api/notifications");
    return data;
  },
  async markRead(id: number): Promise<AppNotification> {
    const { data } = await apiClient.patch<{ notification: AppNotification }>(
      `/api/notifications/${id}/read`,
    );
    return data.notification;
  },
  async markAllRead(): Promise<void> {
    await apiClient.post("/api/notifications/read-all");
  },
};

export const adminApi = {
  async listBookings(filters?: {
    status?: BookingStatus;
    hall_id?: number;
    date?: string;
  }): Promise<Booking[]> {
    const { data } = await apiClient.get<{ bookings: Booking[] }>("/api/admin/bookings", {
      params: filters,
    });
    return data.bookings;
  },
  async reviewBooking(
    id: number,
    payload: { status: "approved" | "rejected"; adminNotes?: string | null },
  ): Promise<Booking> {
    const { data } = await apiClient.patch<{ booking: Booking }>(
      `/api/admin/bookings/${id}`,
      payload,
    );
    return data.booking;
  },
  async reviewCancellation(
    id: number,
    payload: { decision: "approved" | "rejected"; adminNotes?: string | null },
  ): Promise<Booking> {
    const { data } = await apiClient.patch<{ booking: Booking }>(
      `/api/admin/bookings/${id}/cancellation`,
      payload,
    );
    return data.booking;
  },
  async deleteBooking(id: number): Promise<void> {
    await apiClient.delete(`/api/admin/bookings/${id}`);
  },
  async resetBookings(): Promise<{ deletedCount: number }> {
    const { data } = await apiClient.post<{ deletedCount: number }>(
      "/api/admin/bookings/reset",
      { confirmation: "RESET BOOKINGS" },
    );
    return data;
  },
  async listBlocks(filters?: { hall_id?: number; date?: string }): Promise<HallBlock[]> {
    const { data } = await apiClient.get<{ blocks: HallBlock[] }>("/api/admin/blocks", {
      params: filters,
    });
    return data.blocks;
  },
  async createBlock(payload: {
    hallId: number;
    blockDate: string;
    startTime: string;
    endTime: string;
    reason: string;
  }): Promise<HallBlock> {
    const { data } = await apiClient.post<{ block: HallBlock }>(
      "/api/admin/blocks",
      payload,
    );
    return data.block;
  },
};
