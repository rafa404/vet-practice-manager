import { z } from 'zod';

export const PrescriptionItemSchema = z.object({
  productId: z.string().optional(),
  medicineName: z.string().min(1, 'Medicine name is required'),
  strength: z.string().optional(),
  dosage: z.string().min(1, 'Dosage is required'),
  route: z.string().optional(),
  frequency: z.string().min(1, 'Frequency is required'),
  duration: z.string().min(1, 'Duration is required'),
  quantity: z.coerce.number().min(0).default(0),
  instructions: z.string().optional(),
});

export type PrescriptionItem = z.infer<typeof PrescriptionItemSchema>;

export const PrescriptionSchema = z.object({
  id: z.string().optional(),
  prescriptionNo: z.string().optional(),
  customerId: z.string().min(1, 'Customer ID is required'),
  patientId: z.string().min(1, 'Patient ID is required'),
  clinicianId: z.string().min(1, 'Clinician ID is required'),
  appointmentId: z.string().optional(),
  medicalRecordId: z.string().optional(),
  diagnosis: z.string().optional(),
  clinicalNotes: z.string().optional(),
  items: z.array(PrescriptionItemSchema).min(1, 'Add at least one medicine'),
  generalInstructions: z.string().optional(),
  followUpDate: z.date().or(z.string()).optional(),
  status: z.enum(['Draft', 'Issued', 'Cancelled']).default('Draft'),
  issuedAt: z.date().or(z.string()).optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Prescription = z.infer<typeof PrescriptionSchema>;
