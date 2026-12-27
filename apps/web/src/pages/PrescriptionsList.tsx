import { Link } from 'react-router-dom';
import { Edit2, Printer } from 'lucide-react';
import { canWrite, getStoredUser } from '../auth';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { Prescription } from '../types';
import { entityName } from '../types';

const fields: FieldConfig[] = [
  { name: 'prescriptionNo', label: 'Prescription Number' },
  { name: 'status', label: 'Status', type: 'select', options: [{ label: 'Draft', value: 'Draft' }, { label: 'Issued', value: 'Issued' }, { label: 'Cancelled', value: 'Cancelled' }] },
];

export function PrescriptionsList() {
  const user = getStoredUser();

  return (
    <CrudPage<Prescription>
      title="Prescriptions"
      subtitle="Draft, issue, and print prescriptions."
      endpoint="/prescriptions"
      queryKey="prescriptions"
      fields={fields}
      addNewLink="/prescriptions/new"
      canWrite={canWrite(user?.role, 'prescriptions')}
        getDefaults={(prescription) => ({
          prescriptionNo: prescription?.prescriptionNo ?? '',
          status: prescription?.status ?? 'Draft',
        })}
        primaryLink={(prescription) => ({ label: 'Print', to: `/prescriptions/${prescription._id}/print` })}
        columns={[
          { header: 'Number', value: (prescription) => prescription.prescriptionNo || '-' },
          { header: 'Patient', value: (prescription) => entityName(prescription.patientId) },
          { header: 'Customer', value: (prescription) => entityName(prescription.customerId) },
          { header: 'Clinician', value: (prescription) => entityName(prescription.clinicianId) },
          { header: 'Medicines', value: (prescription) => prescription.items.length },
          { header: 'Status', value: (prescription) => prescription.status },
          {
            header: 'Action',
            value: (prescription) => (
              <div className="flex flex-wrap gap-3">
                {canWrite(user?.role, 'prescriptions') ? (
                  <Link className="inline-flex items-center gap-1 text-brand-blue" to={`/prescriptions/${prescription._id}/edit`}>
                    <Edit2 className="h-4 w-4" /> Edit/Issue
                  </Link>
                ) : null}
                <Link className="inline-flex items-center gap-1 text-brand-blue" to={`/prescriptions/${prescription._id}/print`}>
                  <Printer className="h-4 w-4" /> Print
                </Link>
              </div>
            ),
          },
        ]}
      />
    );
}
