import { useQuery } from '@tanstack/react-query';
import { BarChart3, Loader2, Users, PawPrint, ClipboardList, Calendar, Package, AlertTriangle, TrendingUp, CheckCircle, HelpCircle } from 'lucide-react';
import { getItem } from '../api';

interface BasicReport {
  totals: Record<string, number>;
  financial: {
    charges: number;
    payments: number;
    balance: number;
    note: string;
  };
}

const formatTk = (amount: number) => {
  return `৳${amount.toLocaleString('en-BD')}`;
};

export function Reports() {
  const reportQuery = useQuery({
    queryKey: ['basic-reports'],
    queryFn: () => getItem<BasicReport>('/reports/basic')
  });

  if (reportQuery.isLoading) {
    return (
      <div className="flex h-full items-center justify-center gap-3 text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
        Loading reports
      </div>
    );
  }

  const totals = reportQuery.data?.totals ?? {};
  const financial = reportQuery.data?.financial ?? { charges: 0, payments: 0, balance: 0, note: '' };

  const collectionRate = financial.charges > 0 ? Math.round((financial.payments / financial.charges) * 100) : 0;

  // Icon mapping helper
  const getIcon = (key: string) => {
    switch (key.toLowerCase()) {
      case 'customers': return Users;
      case 'patients': return PawPrint;
      case 'records': return ClipboardList;
      case 'appointments': return Calendar;
      case 'products': return Package;
      case 'lowstock': return AlertTriangle;
      default: return BarChart3;
    }
  };

  const getTone = (key: string) => {
    switch (key.toLowerCase()) {
      case 'customers': return 'bg-blue-50 text-blue-600 border border-blue-100';
      case 'patients': return 'bg-emerald-50 text-emerald-600 border border-emerald-100';
      case 'records': return 'bg-violet-50 text-violet-600 border border-violet-100';
      case 'appointments': return 'bg-purple-50 text-purple-600 border border-purple-100';
      case 'products': return 'bg-cyan-50 text-cyan-600 border border-cyan-100';
      case 'lowstock': return 'bg-amber-50 text-amber-600 border border-amber-100';
      default: return 'bg-gray-50 text-gray-600 border border-gray-150';
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-950">Practice Reports</h1>
        <p className="text-sm text-gray-500">
          Core statistics, metrics, and billing health summaries for Fern Paw.
        </p>
      </div>

      {/* Grid: Financial Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg p-2.5 bg-blue-50 text-blue-600 border border-blue-100">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Billed / Charges</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{formatTk(financial.charges)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg p-2.5 bg-green-50 text-green-600 border border-green-100">
              <CheckCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Collected / Payments</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{formatTk(financial.payments)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg p-2.5 bg-red-50 text-red-600 border border-red-100">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Outstanding Due Balance</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{formatTk(financial.balance)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Collection Rate progress */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">Collection Health Rate</h2>
        <div className="mt-4 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-blue-100 bg-blue-50 text-xl font-black text-blue-700">
            {collectionRate}%
          </div>
          <div className="flex-1 space-y-2">
            <p className="text-xs text-gray-500 max-w-xl">
              {financial.note || 'Collection rate metrics represent total invoice payments divided by total billing charges.'}
            </p>
            <div className="h-3 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${collectionRate}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Grid: Totals Stats */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">Operations Metrics</h2>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-3">
          {Object.entries(totals).map(([label, value]) => {
            const Icon = getIcon(label);
            const tone = getTone(label);
            return (
              <div key={label} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md">
                <div className="flex items-center gap-4">
                  <div className={`rounded-lg p-3 ${tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      {label.replace(/([A-Z])/g, ' $1')}
                    </p>
                    <p className="text-2xl font-extrabold text-gray-900 mt-1">{value.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
