import { z } from 'zod';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import { canWrite, getStoredUser } from '../auth';
import type { Customer } from '../types';
import { formatTk } from '../types';

const fields: FieldConfig[] = [
  { name: 'customerCode', label: 'Customer Code', placeholder: 'CUS-001' },
  { name: 'name', label: 'Name', required: true, placeholder: 'Demo Customer 001' },
  { name: 'type', label: 'Type', type: 'select', options: [{ label: 'Individual', value: 'Individual' }, { label: 'Organization', value: 'Organization' }] },
  { name: 'phone', label: 'Phone', placeholder: '000-000-0001' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'Optional demo detail' },
  { name: 'contact', label: 'Contact', placeholder: 'Demo Contact 001' },
  { name: 'address', label: 'Address', type: 'textarea', fullWidth: true, placeholder: 'Demo Address 001' },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const customerSchema = z.object({
  customerCode: z.string().optional(),
  name: z.string().min(1),
  type: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  contact: z.string().optional(),
  address: z.string().optional(),
  active: z.boolean().optional(),
});

export function CustomersList() {
  const user = getStoredUser();

  return (
    <CrudPage<Customer>
      title="Customers - Information"
      subtitle="Owner and account records for the practice."
      endpoint="/customers"
      queryKey="customers"
      fields={fields}
      canWrite={canWrite(user?.role, 'customers')}
      getDefaults={(customer) => ({
        customerCode: customer?.customerCode ?? '',
        name: customer?.name ?? '',
        type: customer?.type ?? 'Individual',
        phone: customer?.phone ?? '',
        email: customer?.email ?? '',
        contact: customer?.contact ?? '',
        address: customer?.address ?? '',
        active: customer?.active ?? true,
      })}
      mapPayload={(values) => customerSchema.parse(values)}
      columns={[
        { header: 'Code', value: (customer) => <span className="font-mono text-gray-500 font-semibold">{customer.customerCode || '-'}</span> },
        { header: 'Name', value: (customer) => <span className="font-bold text-gray-900">{customer.name}</span> },
        { header: 'Contact', value: (customer) => (
          <div className="space-y-0.5">
            {customer.phone && <p className="font-medium text-gray-800">{customer.phone}</p>}
            {customer.email && <p className="text-gray-400 text-[10px]">{customer.email}</p>}
          </div>
        ) },
        { header: 'Outstanding Due', value: (customer) => (
          <span className={`font-mono font-bold ${customer.balance && customer.balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {formatTk(customer.balance)}
          </span>
        ) },
        { header: 'Status', value: (customer) => (
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${customer.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
            {customer.active ? 'Active' : 'Inactive'}
          </span>
        ) },
      ]}
    />
  );
}
