import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { getList } from '../api';
import { canWrite, getStoredUser } from '../auth';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { Customer, MedicalRecord, Patient, User } from '../types';
import { entityId, entityName } from '../types';

const recordSchema = z.object({
  patientId: z.string().min(1),
  customerId: z.string().min(1),
  clinicianId: z.string().min(1),
  recordType: z.string().min(1),
  summary: z.string().min(1),
  diagnosis: z.string().optional(),
  notes: z.string().optional(),
  visitDate: z.string().min(1),
  status: z.enum(['Draft', 'Final', 'Amended']),
});

export function MedicalRecords() {
  const user = getStoredUser();
  const customersQuery = useQuery({ queryKey: ['customers-record-options'], queryFn: () => getList<Customer>('/customers', { limit: 100 }) });
  const patientsQuery = useQuery({ queryKey: ['patients-record-options'], queryFn: () => getList<Patient>('/patients', { limit: 100 }) });
  const usersQuery = useQuery({ queryKey: ['users-record-options'], queryFn: () => getList<User>('/users', { limit: 100 }) });

  const fields: FieldConfig[] = [
    { name: 'patientId', label: 'Patient', type: 'select', required: true, options: (patientsQuery.data?.data ?? []).map((patient) => ({ label: patient.name, value: patient._id })) },
    { name: 'customerId', label: 'Customer', type: 'select', required: true, options: (customersQuery.data?.data ?? []).map((customer) => ({ label: customer.name, value: customer._id })) },
    { name: 'clinicianId', label: 'Clinician', type: 'select', required: true, options: (usersQuery.data?.data ?? []).filter((clinician) => clinician.role === 'Clinician' || clinician.role === 'Admin').map((clinician) => ({ label: clinician.name, value: clinician._id })) },
    { name: 'recordType', label: 'Record Type', type: 'select', required: true, options: [{ label: 'General Consultation', value: 'General Consultation' }, { label: 'Vaccination', value: 'Vaccination' }, { label: 'Follow-up', value: 'Follow-up' }] },
    { name: 'visitDate', label: 'Visit Date', type: 'date', required: true },
    { name: 'status', label: 'Status', type: 'select', required: true, options: [{ label: 'Draft', value: 'Draft' }, { label: 'Final', value: 'Final' }, { label: 'Amended', value: 'Amended' }] },
    { name: 'summary', label: 'Summary', required: true, fullWidth: true },
    { name: 'diagnosis', label: 'Diagnosis', fullWidth: true },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ];

  return (
    <CrudPage<MedicalRecord>
      title="Medical Records"
      subtitle="Clinical visit notes, diagnosis, and treatment history."
      endpoint="/medical-records"
      queryKey="medical-records"
      fields={fields}
      canWrite={canWrite(user?.role, 'medical-records')}
      getDefaults={(record) => ({
        patientId: entityId(record?.patientId),
        customerId: entityId(record?.customerId),
        clinicianId: entityId(record?.clinicianId),
        recordType: record?.recordType ?? 'General Consultation',
        summary: record?.summary ?? '',
        diagnosis: record?.diagnosis ?? '',
        notes: record?.notes ?? '',
        visitDate: record?.visitDate ? record.visitDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
        status: record?.status ?? 'Draft',
      })}
      mapPayload={(values) => recordSchema.parse(values)}
      columns={[
        { header: 'Patient', value: (record) => entityName(record.patientId) },
        { header: 'Customer', value: (record) => entityName(record.customerId) },
        { header: 'Clinician', value: (record) => entityName(record.clinicianId) },
        { header: 'Type', value: (record) => record.recordType },
        { header: 'Diagnosis', value: (record) => record.diagnosis || '-' },
        { header: 'Status', value: (record) => record.status },
      ]}
    />
  );
}
