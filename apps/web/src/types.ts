export type RoleName = 'Admin' | 'Clinician' | 'Receptionist' | 'Stock Manager' | 'Accountant' | 'Viewer';

export interface BaseEntity {
  _id: string;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface User extends BaseEntity {
  name: string;
  email: string;
  role: RoleName;
  designation?: string;
  locationId?: string;
  active: boolean;
}

export interface Role extends BaseEntity {
  name: RoleName;
  permissions: string[];
}

export interface Customer extends BaseEntity {
  customerCode?: string;
  name: string;
  type?: string;
  phone?: string;
  email?: string;
  address?: string;
  contact?: string;
  identities?: string[];
  active: boolean;
  locationId?: string;
  balance?: number;
}

export interface Patient extends BaseEntity {
  patientCode?: string;
  customerId: string | Customer;
  name: string;
  species: string;
  breed?: string;
  sex: 'Male' | 'Female' | 'Unknown';
  color?: string;
  age?: string;
  dateOfBirth?: string;
  weight?: number;
  active: boolean;
  alerts?: string[];
}

export interface MedicalRecord extends BaseEntity {
  patientId: string | Patient;
  customerId: string | Customer;
  clinicianId: string | User;
  recordType: string;
  summary: string;
  diagnosis?: string;
  notes?: string;
  attachments?: string[];
  visitDate: string;
  status: 'Draft' | 'Final' | 'Amended';
}

export interface PrescriptionItem {
  productId?: string;
  medicineName: string;
  strength?: string;
  dosage: string;
  route?: string;
  frequency: string;
  duration: string;
  quantity: number;
  instructions?: string;
}

export interface Prescription extends BaseEntity {
  prescriptionNo?: string;
  customerId: string | Customer;
  patientId: string | Patient;
  clinicianId: string | User;
  appointmentId?: string;
  medicalRecordId?: string;
  diagnosis?: string;
  clinicalNotes?: string;
  items: PrescriptionItem[];
  generalInstructions?: string;
  followUpDate?: string;
  status: 'Draft' | 'Issued' | 'Cancelled';
  issuedAt?: string;
}

export interface Appointment extends BaseEntity {
  scheduleId?: string;
  clinicianId: string | User;
  customerId: string | Customer;
  patientId: string | Patient;
  locationId?: string;
  date: string;
  startTime: string;
  endTime: string;
  appointmentType: string;
  status: 'Pending' | 'Confirmed' | 'Arrived' | 'In Progress' | 'Completed' | 'Cancelled';
  reason?: string;
  notes?: string;
}

export interface Product extends BaseEntity {
  name: string;
  description?: string;
  type: string;
  category?: string;
  fixedPrice: number;
  unitPrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  active: boolean;
}

export interface AuditLog extends BaseEntity {
  actorId?: string;
  actorName?: string;
  action: string;
  entity: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

export const entityId = (value: string | BaseEntity | undefined): string => {
  if (!value) return '';
  return typeof value === 'string' ? value : value._id;
};

export const entityName = (value: string | { name?: string; email?: string; prescriptionNo?: string } | undefined): string => {
  if (!value) return '-';
  if (typeof value === 'string') return value;
  return value.name || value.email || value.prescriptionNo || '-';
};

export interface AppointmentType extends BaseEntity {
  name: string;
  defaultDurationMinutes: number;
  defaultFee: number;
  color: string;
  active: boolean;
}

export interface PrescriptionTemplate extends BaseEntity {
  templateName: string;
  diagnosis?: string;
  medicineItems: PrescriptionItem[];
  generalInstructions?: string;
  followUpDays: number;
  active: boolean;
}

export interface SurgeryPackage extends BaseEntity {
  surgeryName: string;
  category?: string;
  basePrice: number;
  requiredTests: string[];
  includedMedicines: string[];
  preSurgeryNotes?: string;
  postSurgeryInstructions?: string;
  estimatedDuration?: string;
  active: boolean;
}

export interface LabTest extends BaseEntity {
  testName: string;
  price: number;
  sampleType?: string;
  description?: string;
  active: boolean;
}

export interface SpeciesBreed extends BaseEntity {
  speciesName: string;
  breedName: string;
  active: boolean;
}

export interface PaymentMethod extends BaseEntity {
  name: string;
  active: boolean;
}

export interface InvoiceLineItem {
  itemType: string;
  itemId?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice extends BaseEntity {
  invoiceNo: string;
  customerId: string | Customer;
  patientId: string | Patient;
  appointmentId?: string | Appointment;
  prescriptionId?: string | Prescription;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  discount: number;
  discountPercent: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: 'Paid' | 'Due' | 'Partial';
  paymentMethod: string;
}

export interface ClinicSettings {
  clinicName: string;
  practiceName: string;
  logoPlaceholder?: string;
  address?: string;
  phone?: string;
  email?: string;
  openingHours?: string;
  prescriptionFooterNote?: string;
  invoiceFooterNote?: string;
  currencySymbol: string;
  timezone: string;
  active: boolean;
}

export const formatTk = (value: number | string | undefined): string => `৳${Number(value || 0).toLocaleString('en-BD')}`;

export interface Visit extends BaseEntity {
  visitNo?: string;
  patientId: string | Patient;
  customerId: string | Customer;
  appointmentId?: string | Appointment;
  clinicianId?: string | User;
  visitDate: string;
  reason: string;
  symptoms?: string;
  diagnosis?: string;
  weightAtVisit?: number;
  temperature?: string;
  notes?: string;
  treatmentSummary?: string;
  prescriptionIds?: string[];
  invoiceId?: string | Invoice;
  status: 'Open' | 'Completed' | 'Follow-up Needed';
  followUpDate?: string;
}
