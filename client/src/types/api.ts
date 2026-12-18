export type UserRole = "member" | "admin";

export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface User {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  notifyBookingUpdates?: boolean;
  notifyCancellationUpdates?: boolean;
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
  hallType: string;
  facilities: string[];
  imageUrl: string | null;
  hourlyRate: number | null;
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
  cancellationRequestedAt?: string | null;
  cancellationReason?: string | null;
  cancellationStatus?: "pending" | "approved" | "rejected" | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingTimelineEvent {
  event: string;
  label: string;
  detail: string | null;
  timestamp: string;
}

export interface AppNotification {
  id: number;
  userId: number;
  bookingId: number | null;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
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

export type HallSortOption =
  | "id"
  | "name_asc"
  | "name_desc"
  | "capacity_asc"
  | "capacity_desc"
  | "price_asc"
  | "price_desc";

export interface HallsQueryFilters {
  active?: boolean;
  search?: string;
  minCapacity?: number;
  hallType?: string;
  facilities?: string[];
  sort?: HallSortOption;
}

export interface FavouritesResponse {
  hallIds: number[];
  halls: Hall[];
}

export type DayAvailabilityStatus =
  | "available"
  | "partially_occupied"
  | "fully_booked"
  | "maintenance";

export interface MonthlyDayAvailability {
  date: string;
  status: DayAvailabilityStatus;
  bookingCount: number;
  maintenanceCount: number;
  availableSlotCount: number;
}

export interface MonthAvailabilityResponse {
  hallId: number;
  hallName: string;
  capacity: number;
  isActive: boolean;
  month: string;
  days: MonthlyDayAvailability[];
}
