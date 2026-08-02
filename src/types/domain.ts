/**
 * Domain types — replace widespread `any` (handbook §7).
 */

export type UserRole = "admin" | "customer" | string;

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  avatar_url?: string | null;
  email?: string | null;
  total_bookings_count?: number | null;
  no_show_count?: number | null;
  updated_at?: string | null;
}

export interface Service {
  id: string;
  name: string;
  description?: string | null;
  duration_minutes: number;
  buffer_minutes?: number | null;
  price: number;
  required_role: string;
  category: string;
  image_url?: string | null;
  is_active?: boolean | null;
}

export interface Personnel {
  id: string;
  full_name: string;
  role_type: string;
  work_start?: string | null;
  work_end?: string | null;
  working_days?: string[] | null;
  image_url?: string | null;
  is_active?: boolean | null;
}

export type BookingStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export interface Booking {
  id: string;
  customer_id?: string | null;
  customer_name?: string | null;
  customer_email?: string | null;
  customer_phone?: string | null;
  service_id: string;
  personnel_id: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  created_at?: string;
  services?: Pick<Service, "id" | "name" | "price" | "duration_minutes"> | null;
  personnel?: Pick<Personnel, "full_name" | "image_url"> | null;
  profiles?: Pick<Profile, "full_name" | "avatar_url"> | null;
  reviews?: { id: string }[] | null;
}

export interface Review {
  id: string;
  booking_id: string;
  customer_id: string;
  service_id: string;
  rating: number;
  comment?: string | null;
  created_at?: string;
  profiles?: Pick<Profile, "full_name"> | null;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entity_type: string;
  details?: unknown;
  created_at: string;
  performed_by_profile?: Pick<Profile, "full_name"> | null;
}

export interface SiteSetting {
  key: string;
  value: string;
  updated_at?: string;
}
