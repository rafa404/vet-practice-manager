import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Loader2, Save } from 'lucide-react';
import { getItem, updateItem } from '../api';
import type { ClinicSettings } from '../types';

export function Settings() {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: ['settings-profile'], queryFn: () => getItem<ClinicSettings>('/settings/profile') });
  const form = useForm<ClinicSettings>({
    defaultValues: {
      clinicName: 'Fern Paw Demo',
      practiceName: 'Fern Paw Demo',
      logoPlaceholder: '',
      address: '',
      phone: '',
      email: '',
      openingHours: 'Sat-Thu 10:00 AM - 8:00 PM',
      prescriptionFooterNote: '',
      invoiceFooterNote: '',
      currencySymbol: '৳',
      timezone: 'Asia/Dhaka',
      active: true,
    },
  });

  useEffect(() => {
    if (settingsQuery.data) form.reset(settingsQuery.data);
  }, [form, settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (values: ClinicSettings) => updateItem<ClinicSettings>('/settings/profile', values as unknown as Record<string, unknown>),
    onSuccess: () => {
      toast.success('Settings saved');
      void queryClient.invalidateQueries({ queryKey: ['settings-profile'] });
    },
  });

  return (
    <div className="flex h-full flex-col bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 py-4 sm:px-6">
        <h1 className="text-xl font-semibold text-gray-950">System Settings</h1>
        <p className="mt-1 text-sm text-gray-500">Clinic profile, prescription footer, invoice footer, and currency settings.</p>
      </div>

      {settingsQuery.isLoading ? (
        <div className="flex flex-1 items-center justify-center gap-3 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
          Loading settings
        </div>
      ) : (
        <form onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))} className="mx-auto w-full max-w-3xl flex-1 space-y-6 overflow-auto p-4 sm:p-6">
          <section className="rounded-md border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-950">Practice Information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className="mb-1 block text-sm font-medium text-gray-700">Clinic Name</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('clinicName', { required: true })} />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium text-gray-700">Timezone</span>
                <select className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('timezone')}>
                  <option value="Asia/Dhaka">Asia/Dhaka</option>
                  <option value="UTC">UTC</option>
                </select>
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium text-gray-700">Phone</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('phone')} />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium text-gray-700">Email</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" type="email" {...form.register('email')} />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium text-gray-700">Currency Symbol</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('currencySymbol')} />
              </label>
              <label>
                <span className="mb-1 block text-sm font-medium text-gray-700">Opening Hours</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('openingHours')} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-gray-700">Logo Placeholder</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" placeholder="Text shown until a logo upload is added" {...form.register('logoPlaceholder')} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-gray-700">Address</span>
                <textarea rows={4} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('address')} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-gray-700">Prescription Footer Note</span>
                <textarea rows={3} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('prescriptionFooterNote')} />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-gray-700">Invoice Footer Note</span>
                <textarea rows={3} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-blue-100" {...form.register('invoiceFooterNote')} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-950">Deployment Readiness</h2>
            <div className="grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
              <div className="rounded-md bg-gray-50 p-3">MongoDB URI is read from API environment variables.</div>
              <div className="rounded-md bg-gray-50 p-3">Frontend API URL is read from Vite environment variables.</div>
              <div className="rounded-md bg-gray-50 p-3">JWT tokens protect all private routes.</div>
              <div className="rounded-md bg-gray-50 p-3">Print styles are enabled for prescriptions.</div>
            </div>
          </section>

          <div className="sticky bottom-0 flex justify-end border-t border-gray-200 bg-gray-50 py-4">
            <button disabled={saveMutation.isPending} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" type="submit">
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
