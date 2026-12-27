import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import type { AuditLog, ClinicSettings } from '../types'
import { getItem } from '../api'
import { DashboardView, type DashboardSummary } from '../components/DashboardView'

export function Dashboard() {
  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => getItem<DashboardSummary>('/dashboard/summary')
  });
  const activityQuery = useQuery({
    queryKey: ['dashboard-activity'],
    queryFn: () => getItem<AuditLog[]>('/dashboard/recent-activity')
  });
  const settingsQuery = useQuery({
    queryKey: ['settings-profile'],
    queryFn: () => getItem<ClinicSettings>('/settings/profile')
  });

  if (summaryQuery.isLoading) {
    return (
      <div className="flex h-full items-center justify-center gap-3 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin text-brand-blue" />
        Loading dashboard
      </div>
    );
  }


  if (!summaryQuery.data) return <p role="alert" className="p-6">Dashboard unavailable. Check the local API and try again.</p>
  return <DashboardView summary={summaryQuery.data} activity={activityQuery.data ?? []}
    clinicName={settingsQuery.data?.clinicName || settingsQuery.data?.practiceName || 'Fern Paw Demo'}/>
}
