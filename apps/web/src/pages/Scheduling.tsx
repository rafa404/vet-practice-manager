import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { getList } from '../api';
import { canWrite, getStoredUser } from '../auth';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { Appointment, Customer, Patient, User } from '../types';
import { entityId, entityName } from '../types';

const appointmentSchema = z.object({
  scheduleId: z.string().optional(),
  clinicianId: z.string().min(1),
  customerId: z.string().min(1),
  patientId: z.string().min(1),
  date: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  appointmentType: z.string().min(1),
  status: z.enum(['Pending', 'Confirmed', 'Arrived', 'In Progress', 'Completed', 'Cancelled']),
  reason: z.string().optional(),
  notes: z.string().optional(),
}).refine(a => a.startTime < a.endTime, {
  message: 'Choose an end later than the start on the same day.',
  path: ['endTime'],
});

export function Scheduling() {
  const user = getStoredUser();
  const customersQuery = useQuery({ queryKey: ['customers-appointment-options'], queryFn: () => getList<Customer>('/customers', { limit: 100 }) });
  const patientsQuery = useQuery({ queryKey: ['patients-appointment-options'], queryFn: () => getList<Patient>('/patients', { limit: 100 }) });
  const usersQuery = useQuery({ queryKey: ['users-appointment-options'], queryFn: () => getList<User>('/users', { limit: 100 }) });

  const fields: FieldConfig[] = [
    { name: 'scheduleId', label: 'Schedule ID', placeholder: 'SCH-001' },
    { name: 'clinicianId', label: 'Clinician', type: 'select', required: true, options: (usersQuery.data?.data ?? []).filter((clinician) => clinician.role === 'Clinician' || clinician.role === 'Admin').map((clinician) => ({ label: clinician.name, value: clinician._id })) },
    { name: 'customerId', label: 'Customer', type: 'select', required: true, options: (customersQuery.data?.data ?? []).map((customer) => ({ label: customer.name, value: customer._id })) },
    { name: 'patientId', label: 'Patient', type: 'select', required: true, options: (patientsQuery.data?.data ?? []).map((patient) => ({ label: patient.name, value: patient._id })) },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'startTime', label: 'Start Time', type: 'time', required: true },
    { name: 'endTime', label: 'End Time', type: 'time', required: true },
    { name: 'appointmentType', label: 'Appointment Type', type: 'select', required: true, options: [{ label: 'General Consultation', value: 'General Consultation' }, { label: 'Vaccination', value: 'Vaccination' }, { label: 'Follow-up', value: 'Follow-up' }] },
    { name: 'status', label: 'Status', type: 'select', required: true, options: ['Pending', 'Confirmed', 'Arrived', 'In Progress', 'Completed', 'Cancelled'].map((value) => ({ label: value, value })) },
    { name: 'reason', label: 'Reason', fullWidth: true },
    { name: 'notes', label: 'Notes', type: 'textarea', fullWidth: true },
  ];

  return (
    <CrudPage<Appointment>
      title="Workflow - Scheduling"
      subtitle="Appointment calendar data in list form for desktop and mobile workflows."
      endpoint="/appointments"
      queryKey="appointments"
      fields={fields}
      canWrite={canWrite(user?.role, 'appointments')}
      getDefaults={(appointment) => ({
        scheduleId: appointment?.scheduleId ?? '',
        clinicianId: entityId(appointment?.clinicianId),
        customerId: entityId(appointment?.customerId),
        patientId: entityId(appointment?.patientId),
        date: appointment?.date ? appointment.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
        startTime: appointment?.startTime ?? '10:00',
        endTime: appointment?.endTime ?? '10:30',
        appointmentType: appointment?.appointmentType ?? 'General Consultation',
        status: appointment?.status ?? 'Pending',
        reason: appointment?.reason ?? '',
        notes: appointment?.notes ?? '',
      })}
      mapPayload={(values) => appointmentSchema.parse(values)}
      columns={[
        { header: 'Date', value: (appointment) => new Date(appointment.date).toLocaleDateString() },
        { header: 'Time', value: (appointment) => `${appointment.startTime} - ${appointment.endTime}` },
        { header: 'Patient', value: (appointment) => entityName(appointment.patientId) },
        { header: 'Customer', value: (appointment) => entityName(appointment.customerId) },
        { header: 'Type', value: (appointment) => appointment.appointmentType },
        { header: 'Status', value: (appointment) => appointment.status },
      ]}
    />
  );
}
