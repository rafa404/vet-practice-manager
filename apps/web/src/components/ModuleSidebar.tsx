import { NavLink } from 'react-router-dom'
import { canNavigate, getStoredUser } from '../auth'

const modules = [
  ['Dashboard','/dashboard','dashboard'],
  ['Customers','/customers','customers'],
  ['Patients','/patients','patients'],
  ['Medical records','/medical-records','medical-records'],
  ['Prescriptions','/prescriptions','prescriptions'],
  ['Workflow','/workflow/scheduling','appointments'],
  ['Products','/products','products'],
  ['Invoices','/invoices','invoices'],
  ['Reports','/reports','reports'],
  ['Audit logs','/audit','audit'],
  ['Users and roles','/users-roles','users'],
  ['Clinic settings','/settings','settings'],
  ['Master data','/settings/master-data','master-data'],
] as const

export function ModuleSidebar({onItemClick}: {onItemClick?:()=>void}) {
  const user = getStoredUser()
  return <nav className="flex h-full flex-col gap-1 overflow-auto bg-white p-3" aria-label="Practice modules">
    <p className="px-3 py-2 text-sm font-semibold text-gray-600">Practice modules</p>
    {modules.filter(([, ,module]) => canNavigate(user?.role,module)).map(([label,path])=>
      <NavLink key={path} to={path} end={path==='/settings'} onClick={onItemClick}
        className={({isActive})=>'rounded-lg px-3 py-2.5 text-sm font-medium '+(isActive?'bg-blue-50 text-blue-800':'text-gray-700 hover:bg-gray-100')}>
        {label}
      </NavLink>
    )}
  </nav>
}
