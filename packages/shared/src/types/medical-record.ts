import { z } from 'zod';

export const MedicalRecordSchema = z.object({
  id: z.string().optional(),
  patientId: z.string().min(1, 'Patient ID is required'),
  customerId: z.string().min(1, 'Customer ID is required'),
  clinicianId: z.string().min(1, 'Clinician ID is required'),
  recordType: z.string().min(1, 'Record Type is required'),
  summary: z.string().min(1, 'Summary is required'),
  diagnosis: z.string().optional(),
  notes: z.string().optional(),
  attachments: z.array(z.string()).optional(),
  visitDate: z.date().or(z.string()),
  status: z.enum(['Draft', 'Final', 'Amended']).default('Draft'),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type MedicalRecord = z.infer<typeof MedicalRecordSchema>;
