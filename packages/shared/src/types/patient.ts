import { z } from 'zod';

export const PatientSchema = z.object({
  id: z.string().optional(),
  patientCode: z.string().optional(),
  customerId: z.string().min(1, 'Customer ID is required'),
  name: z.string().min(1, 'Name is required'),
  species: z.string().min(1, 'Species is required'),
  breed: z.string().optional(),
  sex: z.enum(['Male', 'Female', 'Unknown']),
  color: z.string().optional(),
  age: z.string().optional(),
  dateOfBirth: z.date().or(z.string()).optional(),
  weight: z.number().optional(),
  active: z.boolean().default(true),
  alerts: z.array(z.string()).optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Patient = z.infer<typeof PatientSchema>;
