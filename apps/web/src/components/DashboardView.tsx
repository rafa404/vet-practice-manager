import { Activity, Calendar, Clock, Package, PawPrint, Users, TrendingUp, DollarSign, AlertCircle, ShoppingCart } from 'lucide-react';
import { lazy, Suspense } from 'react';
import type { Appointment, AuditLog } from '../types';
import { entityName, formatTk } from '../types';

export interface DashboardSummary {
  totalCustomers: number;
  totalPatients: number;
  todaysAppointments: number;
  lowStockProducts: number;
  upcomingAppointments: Appointment[];
  todayRevenue?: number;
  monthlySales?: number;
  pendingDue?: number;
  salesByType?: Record<string, number>;
}

const VisitChart = lazy(() => import('./VisitChart'));

const MetricCard = ({
  label,
  value,
  icon: Icon,
  tone,
  isCurrency = false
}: {
  label: string;
  value: number;
  icon: typeof Users;
  tone: string;
  isCurrency?: boolean;
}) => (
  <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5">
    <div className="flex flex-wrap items-center gap-3">
      <div className={`rounded-lg p-3 ${tone} shadow-sm`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">{label}</p>
        <p className="text-2xl font-extrabold text-gray-950 mt-1">
          {isCurrency ? formatTk(value) : value.toLocaleString()}
        </p>
      </div>
    </div>
  </div>
);
export function DashboardView({summary, activity, clinicName}:{
  summary: DashboardSummary
  activity: AuditLog[]
  clinicName: string
}) {
  const salesByType = summary?.salesByType ?? {};
  const sortedSales = Object.entries(salesByType)
    .filter(([, val]) => val > 0)
    .sort((a, b) => b[1] - a[1]);

  const maxSale = sortedSales.length > 0 ? sortedSales[0][1] : 1;

  return (
    <div className="max-w-full space-y-6 overflow-x-hidden p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-950">Dashboard</h1>
          <p className="text-sm text-gray-600">Synthetic data for a practice session.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-brand-blue shadow-sm">
          <span className="h-2 w-2 rounded-full bg-blue-600 "></span>
          {clinicName}
        </div>
      </div>

      {/* Row 1: General Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Customers" value={summary?.totalCustomers ?? 0} icon={Users} tone="bg-blue-50 text-blue-600 border border-blue-100" />
        <MetricCard label="Patients" value={summary?.totalPatients ?? 0} icon={PawPrint} tone="bg-emerald-50 text-emerald-600 border border-emerald-100" />
        <MetricCard label="Appointments today" value={summary?.todaysAppointments ?? 0} icon={Calendar} tone="bg-violet-50 text-violet-600 border border-violet-100" />
        <MetricCard label="Low Stock Items" value={summary?.lowStockProducts ?? 0} icon={Package} tone="bg-amber-50 text-amber-600 border border-amber-100" />
      </div>

      {/* Row 2: Financial Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Today's Revenue" value={summary?.todayRevenue ?? 0} icon={TrendingUp} tone="bg-green-50 text-green-600 border border-green-100" isCurrency={true} />
        <MetricCard label="Monthly Sales" value={summary?.monthlySales ?? 0} icon={DollarSign} tone="bg-blue-50 text-blue-600 border border-blue-100" isCurrency={true} />
        <MetricCard
          label="Pending Due"
          value={summary?.pendingDue ?? 0}
          icon={AlertCircle}
          tone={summary?.pendingDue && summary.pendingDue > 0 ? "bg-red-50 text-red-600 border border-red-100" : "bg-gray-50 text-gray-600 border border-gray-150"}
          isCurrency={true}
        />
      </div>

      {/* Charts & Lists Grid */}
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {/* Main Chart */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-950">
              <Activity className="h-5 w-5 text-gray-600" />
              Sample visit trend
            </h2>
            <div className="h-72">
              <Suspense fallback={<p role="status">Loading the sample chart…</p>}>
                <VisitChart />
              </Suspense>
            </div>
          </section>

          {/* Revenue Breakdown List */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-950">
              <ShoppingCart className="h-5 w-5 text-gray-600" />
              Revenue by Item Category
            </h2>
            {sortedSales.length > 0 ? (
              <div className="space-y-3.5">
                {sortedSales.map(([category, amount]) => {
                  const percent = Math.round((amount / maxSale) * 100);
                  return (
                    <div key={category} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold text-gray-700">
                        <span className="capitalize">{category.replace(/([A-Z])/g, ' $1')}</span>
                        <span className="font-mono text-gray-900">{formatTk(amount)}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-600 italic">No sales or invoice item charges recorded yet.</p>
            )}
          </section>
        </div>

        {/* Right Sidebar Lists */}
        <div className="min-w-0 space-y-6">
          {/* Appointments Today */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-gray-950">
              <Clock className="h-5 w-5 text-gray-600" />
              Scheduled visits
            </h2>
            <div className="space-y-3">
              {(summary?.upcomingAppointments ?? []).length > 0 ? (
                summary?.upcomingAppointments.map((appointment) => (
                  <div key={appointment._id} className="border-l-3 border-blue-500 bg-gray-50/50 p-3 rounded-r-lg transition-colors hover:bg-gray-50">
                    <p className="text-xs font-bold text-gray-900">{entityName(appointment.patientId)}</p>
                    <p className="text-[11px] text-gray-600 mt-1">
                      {appointment.startTime} · {appointment.appointmentType}
                    </p>
                    {appointment.reason && <p className="text-[10px] text-gray-600 mt-0.5 truncate">Reason: {appointment.reason}</p>}
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-600 italic">No appointments to show.</p>
              )}
            </div>
          </section>

          {/* Audit Logs */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-gray-950">Recent Logs</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {(activity ?? []).map((log) => (
                <div key={log._id} className="rounded-lg bg-gray-50 p-3 text-xs">
                  <p className="font-semibold text-gray-900">{log.action} {log.entity}</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    By {log.actorName ?? 'System'} · {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                  </p>
                </div>
              ))}
              {(activity ?? []).length === 0 ? (
                <p className="text-xs text-gray-600 italic">No recent log entries.</p>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
