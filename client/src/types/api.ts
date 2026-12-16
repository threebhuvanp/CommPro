export type UserRole = "member" | "admin";

export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Hall {
  id: number;
  name: string;
  location: string;
  capacity: number;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Booking {
  id: number;
  userId: number;
  hallId: number;
  hallName?: string;
  hallLocation?: string;
  memberName?: string;
  memberEmail?: string;
  eventName: string;
  eventDescription: string | null;
  bookingDate: string;
  startTime: string;
  endTime: string;
  attendees: number;
  status: BookingStatus;
  adminNotes: string | null;
  reviewedBy: number | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type UnavailableSlot =
  | {
      type: "booking";
      startTime: string;
      endTime: string;
    }
  | {
      type: "maintenance";
      startTime: string;
      endTime: string;
      reason: string;
    };

export interface AvailabilityResponse {
  hallId: number;
  hallName: string;
  capacity: number;
  isActive: boolean;
  date: string;
  unavailableSlots: UnavailableSlot[];
}

export interface HallBlock {
  id: number;
  hallId: number;
  hallName?: string;
  blockDate: string;
  startTime: string;
  endTime: string;
  reason: string;
  createdBy: number | null;
  createdAt: string;
}

export interface ApiErrorPayload {
  error: string;
  details?: { path: string; message: string }[];
}
