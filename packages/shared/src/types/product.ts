import { z } from 'zod';

export const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  type: z.string().min(1, 'Type is required'),
  category: z.string().optional(),
  fixedPrice: z.number().min(0).default(0),
  unitPrice: z.number().min(0).default(0),
  stockQuantity: z.number().min(0).default(0),
  lowStockThreshold: z.number().min(0).default(10),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Product = z.infer<typeof ProductSchema>;
