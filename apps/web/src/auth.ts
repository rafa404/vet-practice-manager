import type { RoleName, User } from './types';

export const getStoredUser = (): User | null => {
  const raw = sessionStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
};

export const canWrite = (role: RoleName | undefined, module: string): boolean => {
  if (!role) return false;
  if (role === 'Admin') return true;
  if (role === 'Viewer') return false;
  if (module === 'customers') return role === 'Receptionist';
  if (module === 'patients') return role === 'Receptionist' || role === 'Clinician';
  if (module === 'medical-records' || module === 'prescriptions') return role === 'Clinician';
  if (module === 'appointments') return role === 'Receptionist' || role === 'Clinician';
  if (module === 'products') return role === 'Stock Manager';
  if (module === 'reports') return role === 'Accountant';
  if (module === 'invoices') return role === 'Accountant' || role === 'Receptionist';
  if (module === 'master-data') return false;
  return false;
};

export const canNavigate = (role: RoleName | undefined, module: string): boolean => {
  if (!role) return false;
  if (role === 'Admin') return true;
  if (['users', 'audit', 'master-data'].includes(module)) return false;
  if (role === 'Viewer') return true;
  if (module === 'dashboard' || module === 'settings') return true;
  if (module === 'customers') return role === 'Receptionist';
  if (module === 'patients') return role === 'Receptionist' || role === 'Clinician';
  if (module === 'medical-records' || module === 'prescriptions') return role === 'Clinician';
  if (module === 'appointments') return role === 'Receptionist' || role === 'Clinician';
  if (module === 'products') return role === 'Stock Manager';
  if (module === 'reports') return role === 'Accountant';
  if (module === 'invoices') return role === 'Accountant' || role === 'Receptionist';
  if (module === 'master-data') return false;
  return false;
};
