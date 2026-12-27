import { z } from 'zod';

export enum UserRole {
  Admin = 'Admin',
  Clinician = 'Clinician',
  Receptionist = 'Receptionist',
  StockManager = 'Stock Manager',
  Accountant = 'Accountant',
  Viewer = 'Viewer'
}

export const UserSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  role: z.nativeEnum(UserRole),
  designation: z.string().optional(),
  locationId: z.string().optional(),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type User = z.infer<typeof UserSchema>;

export const RoleSchema = z.object({
  id: z.string().optional(),
  name: z.nativeEnum(UserRole),
  permissions: z.array(z.string()),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Role = z.infer<typeof RoleSchema>;

export const PracticeLocationSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  address: z.string().optional(),
  timezone: z.string().default('UTC'),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type PracticeLocation = z.infer<typeof PracticeLocationSchema>;
