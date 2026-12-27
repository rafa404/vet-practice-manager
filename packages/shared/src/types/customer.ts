import { z } from 'zod';

export const CustomerSchema = z.object({
  id: z.string().optional(),
  customerCode: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  type: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  address: z.string().optional(),
  contact: z.string().optional(),
  identities: z.array(z.string()).optional(),
  active: z.boolean().default(true),
  locationId: z.string().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Customer = z.infer<typeof CustomerSchema>;
