import { z } from 'zod';

export const InvoiceLineItemSchema = z.object({
  itemType: z.string().default('Product'),
  itemId: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  quantity: z.coerce.number().min(1).default(1),
  unitPrice: z.coerce.number().min(0).default(0),
  total: z.coerce.number().min(0).default(0),
});

export type InvoiceLineItem = z.infer<typeof InvoiceLineItemSchema>;

export const InvoiceSchema = z.object({
  id: z.string().optional(),
  invoiceNo: z.string().optional(),
  customerId: z.string().min(1, 'Customer is required'),
  patientId: z.string().min(1, 'Patient is required'),
  appointmentId: z.string().optional(),
  prescriptionId: z.string().optional(),
  lineItems: z.array(InvoiceLineItemSchema).min(1, 'Add at least one invoice line'),
  subtotal: z.coerce.number().min(0).default(0),
  discount: z.coerce.number().min(0).default(0),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  total: z.coerce.number().min(0).default(0),
  paidAmount: z.coerce.number().min(0).default(0),
  dueAmount: z.coerce.number().min(0).default(0),
  paymentStatus: z.enum(['Paid', 'Due', 'Partial']).default('Due'),
  paymentMethod: z.string().default('Due'),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Invoice = z.infer<typeof InvoiceSchema>;
