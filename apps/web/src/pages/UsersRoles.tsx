import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Shield, UserCog } from 'lucide-react';
import { getList } from '../api';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { Role, RoleName, User } from '../types';

const roleOptions: { label: RoleName; value: RoleName }[] = [
  { label: 'Admin', value: 'Admin' },
  { label: 'Clinician', value: 'Clinician' },
  { label: 'Receptionist', value: 'Receptionist' },
  { label: 'Stock Manager', value: 'Stock Manager' },
  { label: 'Accountant', value: 'Accountant' },
  { label: 'Viewer', value: 'Viewer' },
];

const permissionOptions = [
  'patients.view',
  'patients.create',
  'patients.edit',
  'prescriptions.create',
  'prescriptions.issue',
  'products.manage',
  'pricing.manage',
  'invoices.manage',
  'reports.view',
  'users.manage',
  'settings.manage',
].map((permission) => ({ label: permission, value: permission }));

export function UsersRoles() {
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const rolesQuery = useQuery({ queryKey: ['roles-for-users'], queryFn: () => getList<Role>('/roles', { limit: 100 }) });
  const userFields: FieldConfig[] = [
    { name: 'name', label: 'Name', required: true },
    { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'password', label: 'Password (at least 12 characters for new users)', type: 'password' },
    { name: 'role', label: 'Role', type: 'select', required: true, options: roleOptions },
    { name: 'designation', label: 'Designation' },
    { name: 'active', label: 'Active', type: 'checkbox' },
  ];
  const roleFields: FieldConfig[] = [
    { name: 'name', label: 'Role', type: 'select', required: true, options: roleOptions },
    { name: 'permissions', label: 'Permissions', type: 'multicheckbox', fullWidth: true, options: permissionOptions },
  ];

  return (
    <div className="flex h-full flex-col bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 pt-4 sm:px-6">
        <h1 className="text-xl font-semibold text-gray-950">Users & Roles</h1>
        <div className="mt-4 flex gap-6">
          <button className={`border-b-2 pb-3 text-sm font-semibold ${activeTab === 'users' ? 'border-brand-blue text-brand-blue' : 'border-transparent text-gray-500'}`} onClick={() => setActiveTab('users')} type="button">
            <span className="inline-flex items-center gap-2"><UserCog className="h-4 w-4" /> Users</span>
          </button>
          <button className={`border-b-2 pb-3 text-sm font-semibold ${activeTab === 'roles' ? 'border-brand-blue text-brand-blue' : 'border-transparent text-gray-500'}`} onClick={() => setActiveTab('roles')} type="button">
            <span className="inline-flex items-center gap-2"><Shield className="h-4 w-4" /> Roles</span>
          </button>
        </div>
      </div>

      {activeTab === 'users' ? (
        <CrudPage<User>
          title="System Users"
          endpoint="/users"
          queryKey="users"
          fields={userFields}
          canWrite
          getDefaults={(user) => ({
            name: user?.name ?? '',
            email: user?.email ?? '',
            password: '',
            role: user?.role ?? 'Viewer',
            designation: user?.designation ?? '',
            active: user?.active ?? true,
          })}
          mapPayload={(values) => {
            const payload = { ...values };
            if (!payload.password) delete payload.password;
            return payload;
          }}
          columns={[
            { header: 'Name', value: (user) => user.name },
            { header: 'Email', value: (user) => user.email },
            { header: 'Role', value: (user) => user.role },
            { header: 'Designation', value: (user) => user.designation || '-' },
            { header: 'Status', value: (user) => (user.active ? 'Active' : 'Inactive') },
          ]}
        />
      ) : (
        <CrudPage<Role>
          title="Roles & Permissions"
          endpoint="/roles"
          queryKey="roles"
          fields={roleFields}
          canWrite
          getDefaults={(role) => ({
            name: role?.name ?? 'Viewer',
            permissions: role?.permissions ?? [],
          })}
          mapPayload={(values) => ({
            name: values.name,
            permissions: Array.isArray(values.permissions) ? values.permissions : [],
          })}
          columns={[
            { header: 'Role', value: (role) => role.name },
            { header: 'Permissions', value: (role) => role.permissions.join(', ') || 'read' },
            { header: 'Seeded', value: () => (rolesQuery.isLoading ? 'Loading' : 'Available') },
          ]}
        />
      )}
    </div>
  );
}
