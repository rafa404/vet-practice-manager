import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import ProtectedRoute from './components/ProtectedRoute';
import { LanguageProvider } from './context/LanguageContext';

const CustomersList = lazy(() => import('./pages/CustomersList').then((module) => ({ default: module.CustomersList })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((module) => ({ default: module.Dashboard })));
const PatientsList = lazy(() => import('./pages/PatientsList').then((module) => ({ default: module.PatientsList })));
const PatientDetail = lazy(() => import('./pages/PatientDetail').then((module) => ({ default: module.PatientDetail })));
const MedicalRecords = lazy(() => import('./pages/MedicalRecords').then((module) => ({ default: module.MedicalRecords })));
const PrescriptionsList = lazy(() => import('./pages/PrescriptionsList').then((module) => ({ default: module.PrescriptionsList })));
const PrescriptionForm = lazy(() => import('./pages/PrescriptionForm').then((module) => ({ default: module.PrescriptionForm })));
const PrescriptionPrint = lazy(() => import('./pages/PrescriptionPrint').then((module) => ({ default: module.PrescriptionPrint })));
const Scheduling = lazy(() => import('./pages/Scheduling').then((module) => ({ default: module.Scheduling })));
const ProductsList = lazy(() => import('./pages/ProductsList').then((module) => ({ default: module.ProductsList })));
const UsersRoles = lazy(() => import('./pages/UsersRoles').then((module) => ({ default: module.UsersRoles })));
const Settings = lazy(() => import('./pages/Settings').then((module) => ({ default: module.Settings })));
const AdminMasterData = lazy(() => import('./pages/AdminMasterData').then((module) => ({ default: module.AdminMasterData })));
const Invoices = lazy(() => import('./pages/Invoices').then((module) => ({ default: module.Invoices })));
const Login = lazy(() => import('./pages/Login').then((module) => ({ default: module.Login })));
const Reports = lazy(() => import('./pages/Reports').then((module) => ({ default: module.Reports })));
const AuditLogs = lazy(() => import('./pages/AuditLogs').then((module) => ({ default: module.AuditLogs })));

function RouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm font-medium text-gray-500">
      Loading
    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<AppShell />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />

              <Route path="customers">
                <Route index element={<CustomersList />} />
              </Route>

              <Route path="patients">
                <Route index element={<PatientsList />} />
                <Route path=":id" element={<PatientDetail />} />
              </Route>

              <Route path="medical-records" element={<MedicalRecords />} />

              <Route path="prescriptions">
                <Route index element={<PrescriptionsList />} />
                <Route path="new" element={<PrescriptionForm />} />
                <Route path=":id/edit" element={<PrescriptionForm />} />
                <Route path=":id/print" element={<PrescriptionPrint />} />
              </Route>

              <Route path="workflow">
                <Route index element={<Navigate to="scheduling" replace />} />
                <Route path="scheduling" element={<Scheduling />} />
              </Route>

              <Route path="products">
                <Route index element={<ProductsList />} />
              </Route>

              <Route path="users-roles" element={<UsersRoles />} />
              <Route path="settings" element={<Settings />} />
              <Route path="settings/master-data" element={<AdminMasterData />} />
              <Route path="invoices" element={<Invoices />} />
              <Route path="reports" element={<Reports />} />
              <Route path="audit" element={<AuditLogs />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;
