import { z } from "zod";

/** FORM-001 / TS-002 — client schemas; server enforcement is RLS + DB constraints */
export const guestBookingSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  phone: z.string().trim().min(7, "Phone number is required"),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
});

export const walkinSchema = z.object({
  name: z.string().trim().min(2, "Client name is required"),
  phone: z.string().trim().min(7, "Phone is required"),
  serviceId: z.string().min(1, "Select a service"),
  staffId: z.string().min(1, "Select a specialist"),
  startTime: z.string().min(1, "Start time is required"),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
});

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, "Service name is required"),
  description: z.string().trim().max(2000).optional().default(""),
  duration_minutes: z.coerce.number().int().positive("Duration must be > 0"),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  required_role: z.string().min(1),
  category: z.string().min(1),
  image_url: z.string().url().optional().or(z.literal("")).default(""),
  is_active: z.boolean().default(true),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional().default(""),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type WalkinInput = z.infer<typeof walkinSchema>;
