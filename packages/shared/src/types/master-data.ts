import { z } from 'zod';
import { PrescriptionItemSchema } from './prescription';

export const CatalogCategorySchema = z.enum([
  'Consultation',
  'Medicine',
  'Vaccine',
  'Food',
  'Surgery',
  'Lab Test',
  'Grooming',
  'Accessory',
  'Service',
  'Package',
]);

export type CatalogCategory = z.infer<typeof CatalogCategorySchema>;

export const AppointmentTypeSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  defaultDurationMinutes: z.number().min(1).default(30),
  defaultFee: z.number().min(0).default(0),
  color: z.string().default('#2563eb'),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type AppointmentType = z.infer<typeof AppointmentTypeSchema>;

export const PrescriptionTemplateSchema = z.object({
  id: z.string().optional(),
  templateName: z.string().min(1, 'Template name is required'),
  diagnosis: z.string().optional(),
  medicineItems: z.array(PrescriptionItemSchema).default([]),
  generalInstructions: z.string().optional(),
  followUpDays: z.number().min(0).default(0),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type PrescriptionTemplate = z.infer<typeof PrescriptionTemplateSchema>;

export const SurgeryPackageSchema = z.object({
  id: z.string().optional(),
  surgeryName: z.string().min(1, 'Surgery name is required'),
  category: z.string().optional(),
  basePrice: z.number().min(0).default(0),
  requiredTests: z.array(z.string()).default([]),
  includedMedicines: z.array(z.string()).default([]),
  preSurgeryNotes: z.string().optional(),
  postSurgeryInstructions: z.string().optional(),
  estimatedDuration: z.string().optional(),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type SurgeryPackage = z.infer<typeof SurgeryPackageSchema>;

export const LabTestSchema = z.object({
  id: z.string().optional(),
  testName: z.string().min(1, 'Test name is required'),
  price: z.number().min(0).default(0),
  sampleType: z.string().optional(),
  description: z.string().optional(),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type LabTest = z.infer<typeof LabTestSchema>;

export const SpeciesBreedSchema = z.object({
  id: z.string().optional(),
  speciesName: z.string().min(1, 'Species is required'),
  breedName: z.string().min(1, 'Breed is required'),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type SpeciesBreed = z.infer<typeof SpeciesBreedSchema>;

export const PaymentMethodSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Payment method is required'),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const ClinicSettingsSchema = z.object({
  id: z.string().optional(),
  clinicName: z.string().min(1, 'Clinic name is required'),
  logoPlaceholder: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  openingHours: z.string().optional(),
  prescriptionFooterNote: z.string().optional(),
  invoiceFooterNote: z.string().optional(),
  currencySymbol: z.string().default('৳'),
  timezone: z.string().default('Asia/Dhaka'),
  active: z.boolean().default(true),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  deletedAt: z.date().nullable().optional(),
});

export type ClinicSettings = z.infer<typeof ClinicSettingsSchema>;
