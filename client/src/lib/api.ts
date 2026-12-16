import axios from "axios";
import type {
  ApiErrorPayload,
  AuthResponse,
  AvailabilityResponse,
  Booking,
  BookingStatus,
  Hall,
  HallBlock,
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
};

export const hallsApi = {
  async list(active?: boolean): Promise<Hall[]> {
    const params = active === undefined ? undefined : { active: String(active) };
    const { data } = await apiClient.get<{ halls: Hall[] }>("/api/halls", { params });
    return data.halls;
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
