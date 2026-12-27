import { z } from 'zod';

export const AppointmentSchema = z.object({
  id: z.string().optional(),
  scheduleId: z.string().optional(),
  clinicianId: z.string().min(1, 'Clinician ID is required'),
  customerId: z.string().min(1, 'Customer ID is required'),
  patientId: z.string().min(1, 'Patient ID is required'),
  locationId: z.string().optional(),
  date: z.date().or(z.string()),
  startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM'),
  endTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM'),
  appointmentType: z.string().min(1, 'Appointment Type is required'),
  status: z.enum(['Pending', 'Confirmed', 'Arrived', 'In Progress', 'Completed', 'Cancelled']).default('Pending'),
  reason: z.string().optional(),
  notes: z.string().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type Appointment = z.infer<typeof AppointmentSchema>;
