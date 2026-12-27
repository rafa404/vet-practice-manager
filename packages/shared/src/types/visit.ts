import { z } from 'zod';

export const VisitSchema = z.object({
  id: z.string().optional(),
  visitNo: z.string().optional(),
  patientId: z.string().min(1, 'Patient ID is required'),
  customerId: z.string().min(1, 'Customer ID is required'),
  appointmentId: z.string().optional().nullable(),
  clinicianId: z.string().optional().nullable(),
  visitDate: z.union([z.date(), z.string()]),
  reason: z.string().min(1, 'Reason is required'),
  symptoms: z.string().optional().default(''),
  diagnosis: z.string().optional().default(''),
  weightAtVisit: z.number().optional().nullable(),
  temperature: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  treatmentSummary: z.string().optional().default(''),
  prescriptionIds: z.array(z.string()).optional().default([]),
  invoiceId: z.string().optional().nullable(),
  status: z.enum(['Open', 'Completed', 'Follow-up Needed']).default('Open'),
  followUpDate: z.union([z.date(), z.string()]).optional().nullable(),
  createdAt: z.union([z.date(), z.string()]).optional(),
  updatedAt: z.union([z.date(), z.string()]).optional(),
  deletedAt: z.union([z.date(), z.string()]).nullable().optional(),
});

export type Visit = z.infer<typeof VisitSchema>;
