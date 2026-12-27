import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import {
  AppointmentSchema,
  AppointmentTypeSchema,
  ClinicSettingsSchema,
  CustomerSchema,
  InvoiceLineItemSchema,
  InvoiceSchema,
  LabTestSchema,
  MedicalRecordSchema,
  PatientSchema,
  PracticeLocationSchema,
  PrescriptionItemSchema,
  PrescriptionSchema,
  PrescriptionTemplateSchema,
  ProductSchema,
  RoleSchema,
  SpeciesBreedSchema,
  SurgeryPackageSchema,
  UserRole,
  UserSchema,
  PaymentMethodSchema,
  VisitSchema,
} from "@vet-demo/shared";

const emptyStringToUndefined = (value: unknown) =>
  value === "" ? undefined : value;
const optionalId = z.preprocess(
  emptyStringToUndefined,
  z.string().min(1).optional(),
);
const requiredDate = z.union([
  z
    .string()
    .max(35)
    .refine((s) => Number.isFinite(Date.parse(s))),
  z.date(),
]);
const optionalDate = z.preprocess(
  emptyStringToUndefined,
  requiredDate.optional(),
);

const entityFields = {
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} as const;

export const LoginPayloadSchema = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(1)
    .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long"),
});

export const CustomerPayloadSchema = CustomerSchema.omit(entityFields).extend({
  name: z.string().trim().min(1).max(100),
});
export const PatientPayloadSchema = PatientSchema.omit(entityFields).extend({
  dateOfBirth: optionalDate,
  weight: z.coerce.number().min(0).optional(),
});
export const MedicalRecordPayloadSchema = MedicalRecordSchema.omit(
  entityFields,
).extend({
  visitDate: requiredDate,
});
export const AppointmentPayloadSchema = AppointmentSchema.omit(
  entityFields,
).extend({
  date: requiredDate,
  locationId: optionalId,
});
export const ProductPayloadSchema = ProductSchema.omit(entityFields).extend({
  fixedPrice: z.coerce.number().min(0).default(0),
  unitPrice: z.coerce.number().min(0).default(0),
  stockQuantity: z.coerce.number().min(0).default(0),
  lowStockThreshold: z.coerce.number().min(0).default(10),
});
export const UserPayloadSchema = UserSchema.omit(entityFields).extend({
  password: z
    .string()
    .min(12)
    .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long"),
});
export const RolePayloadSchema = RoleSchema.omit(entityFields);
export const LocationPayloadSchema = PracticeLocationSchema.omit(entityFields);

export const PrescriptionItemPayloadSchema = PrescriptionItemSchema.extend({
  productId: optionalId,
  quantity: z.coerce.number().min(0).default(0),
});

export const PrescriptionPayloadSchema = PrescriptionSchema.omit({
  ...entityFields,
  prescriptionNo: true,
  issuedAt: true,
}).extend({
  appointmentId: optionalId,
  medicalRecordId: optionalId,
  followUpDate: optionalDate,
  items: z
    .array(PrescriptionItemPayloadSchema)
    .min(1, "Add at least one medicine"),
});

export const SettingsProfilePayloadSchema = z.object({
  clinicName: z.string().min(1).optional(),
  practiceName: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  logoPlaceholder: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  openingHours: z.string().optional(),
  prescriptionFooterNote: z.string().optional(),
  invoiceFooterNote: z.string().optional(),
  currencySymbol: z.string().default("৳").optional(),
  timezone: z.string().min(1).optional(),
});

export const AppointmentTypePayloadSchema = AppointmentTypeSchema.omit(
  entityFields,
).extend({
  defaultDurationMinutes: z.coerce.number().min(1).default(30),
  defaultFee: z.coerce.number().min(0).default(0),
});
export const PrescriptionTemplatePayloadSchema =
  PrescriptionTemplateSchema.omit(entityFields).extend({
    medicineItems: z.array(PrescriptionItemPayloadSchema).default([]),
    followUpDays: z.coerce.number().min(0).default(0),
  });
export const SurgeryPackagePayloadSchema = SurgeryPackageSchema.omit(
  entityFields,
).extend({
  basePrice: z.coerce.number().min(0).default(0),
});
export const LabTestPayloadSchema = LabTestSchema.omit(entityFields).extend({
  price: z.coerce.number().min(0).default(0),
});
export const SpeciesBreedPayloadSchema = SpeciesBreedSchema.omit(entityFields);
export const PaymentMethodPayloadSchema =
  PaymentMethodSchema.omit(entityFields);
export const ClinicSettingsPayloadSchema =
  ClinicSettingsSchema.omit(entityFields);
export const InvoicePayloadSchema = InvoiceSchema.omit({
  ...entityFields,
  invoiceNo: true,
  subtotal: true,
  total: true,
  dueAmount: true,
  paymentStatus: true,
}).extend({
  appointmentId: optionalId,
  prescriptionId: optionalId,
  lineItems: z.array(InvoiceLineItemSchema).min(1),
  discount: z.coerce.number().min(0).default(0),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  paidAmount: z.coerce.number().min(0).default(0),
});

export const VisitPayloadSchema = VisitSchema.omit({
  ...entityFields,
  visitNo: true,
}).extend({
  visitDate: requiredDate,
  followUpDate: optionalDate,
  weightAtVisit: z.coerce.number().min(0).optional().nullable(),
  appointmentId: optionalId,
  clinicianId: optionalId,
  invoiceId: optionalId,
});

export class LoginDto extends createZodDto(LoginPayloadSchema) {}
export class CreateCustomerDto extends createZodDto(CustomerPayloadSchema) {}
export class UpdateCustomerDto extends createZodDto(
  CustomerPayloadSchema.partial(),
) {}
export class CreatePatientDto extends createZodDto(PatientPayloadSchema) {}
export class UpdatePatientDto extends createZodDto(
  PatientPayloadSchema.partial(),
) {}
export class CreateMedicalRecordDto extends createZodDto(
  MedicalRecordPayloadSchema,
) {}
export class UpdateMedicalRecordDto extends createZodDto(
  MedicalRecordPayloadSchema.partial(),
) {}
export class CreateAppointmentDto extends createZodDto(
  AppointmentPayloadSchema,
) {}
export class UpdateAppointmentDto extends createZodDto(
  AppointmentPayloadSchema.partial(),
) {}
export class CreateProductDto extends createZodDto(ProductPayloadSchema) {}
export class UpdateProductDto extends createZodDto(
  ProductPayloadSchema.partial(),
) {}
export class CreateUserDto extends createZodDto(UserPayloadSchema) {}
export class UpdateUserDto extends createZodDto(UserPayloadSchema.partial()) {}
export class CreateRoleDto extends createZodDto(RolePayloadSchema) {}
export class UpdateRoleDto extends createZodDto(RolePayloadSchema.partial()) {}
export class CreateLocationDto extends createZodDto(LocationPayloadSchema) {}
export class UpdateLocationDto extends createZodDto(
  LocationPayloadSchema.partial(),
) {}
export class CreatePrescriptionDto extends createZodDto(
  PrescriptionPayloadSchema,
) {}
export class UpdatePrescriptionDto extends createZodDto(
  PrescriptionPayloadSchema.partial(),
) {}
export class UpdateSettingsProfileDto extends createZodDto(
  SettingsProfilePayloadSchema,
) {}
export class UpdateSettingsLocationDto extends createZodDto(
  LocationPayloadSchema.partial(),
) {}
export class CreateAppointmentTypeDto extends createZodDto(
  AppointmentTypePayloadSchema,
) {}
export class UpdateAppointmentTypeDto extends createZodDto(
  AppointmentTypePayloadSchema.partial(),
) {}
export class CreatePrescriptionTemplateDto extends createZodDto(
  PrescriptionTemplatePayloadSchema,
) {}
export class UpdatePrescriptionTemplateDto extends createZodDto(
  PrescriptionTemplatePayloadSchema.partial(),
) {}
export class CreateSurgeryPackageDto extends createZodDto(
  SurgeryPackagePayloadSchema,
) {}
export class UpdateSurgeryPackageDto extends createZodDto(
  SurgeryPackagePayloadSchema.partial(),
) {}
export class CreateLabTestDto extends createZodDto(LabTestPayloadSchema) {}
export class UpdateLabTestDto extends createZodDto(
  LabTestPayloadSchema.partial(),
) {}
export class CreateSpeciesBreedDto extends createZodDto(
  SpeciesBreedPayloadSchema,
) {}
export class UpdateSpeciesBreedDto extends createZodDto(
  SpeciesBreedPayloadSchema.partial(),
) {}
export class CreatePaymentMethodDto extends createZodDto(
  PaymentMethodPayloadSchema,
) {}
export class UpdatePaymentMethodDto extends createZodDto(
  PaymentMethodPayloadSchema.partial(),
) {}
export class UpdateClinicSettingsDto extends createZodDto(
  ClinicSettingsPayloadSchema.partial(),
) {}
export class CreateInvoiceDto extends createZodDto(InvoicePayloadSchema) {}
export class UpdateInvoiceDto extends createZodDto(
  InvoicePayloadSchema.partial(),
) {}
export class CreateVisitDto extends createZodDto(VisitPayloadSchema) {}
export class UpdateVisitDto extends createZodDto(
  VisitPayloadSchema.partial(),
) {}

export const assignableRoles = Object.values(UserRole);
