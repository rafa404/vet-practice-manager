import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Edit2, Filter, Loader2, Plus, Search, Trash2, X } from 'lucide-react';
import { createItem, deleteItem, getList, updateItem } from '../api';
import type { BaseEntity } from '../types';

export interface SelectOption {
  label: string;
  value: string;
}

export interface FieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'password' | 'email' | 'number' | 'date' | 'time' | 'textarea' | 'select' | 'checkbox' | 'multicheckbox' | 'color' | 'hidden';
  required?: boolean;
  placeholder?: string;
  options?: SelectOption[];
  fullWidth?: boolean;
}

export interface ColumnConfig<T> {
  header: string;
  value: (item: T) => ReactNode;
}

interface CrudPageProps<T extends BaseEntity> {
  title: string;
  subtitle?: string;
  endpoint: string;
  queryKey: string;
  fields: FieldConfig[];
  columns: ColumnConfig<T>[];
  getDefaults: (item?: T) => Record<string, unknown>;
  mapPayload?: (values: Record<string, unknown>) => Record<string, unknown>;
  canWrite?: boolean;
  primaryLink?: (item: T) => { label: string; to: string };
  addNewLink?: string;
  renderForm?: (
    form: import('react-hook-form').UseFormReturn<Record<string,unknown>>,
    editing: T | null,
    onClose: () => void,
    saveMutation: import('@tanstack/react-query').UseMutationResult<T,Error,Record<string,unknown>>
  ) => ReactNode;
}

const fieldSchema = (field: FieldConfig) => {
  if (field.type === 'checkbox') return z.boolean().optional();
  if (field.type === 'multicheckbox') return z.array(z.string()).optional();
  if (field.type === 'number') return field.required ? z.coerce.number() : z.coerce.number().optional();
  const base = z.coerce.string();
  return field.required ? base.min(1, `${field.label} is required`) : base.optional();
};

export function CrudPage<T extends BaseEntity>({
  title,
  subtitle,
  endpoint,
  queryKey,
  fields,
  columns,
  getDefaults,
  mapPayload,
  canWrite = true,
  primaryLink,
  addNewLink,
  renderForm,
}: CrudPageProps<T>) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<T | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const schema = useMemo(() => {
    const shape = Object.fromEntries(fields.map((field) => [field.name, fieldSchema(field)]));
    return z.object(shape);
  }, [fields]);

  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema),
    defaultValues: getDefaults(),
  });

  const listQuery = useQuery({
    queryKey: [queryKey, search, status],
    queryFn: () => getList<T>(endpoint, { search, status, sortBy: 'createdAt', sortOrder: 'desc' }),
  });

  const saveMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => {
      const payload = mapPayload ? mapPayload(values) : values;
      return editing ? updateItem<T>(`${endpoint}/${editing._id}`, payload) : createItem<T>(endpoint, payload);
    },
    onError: (error) => {
      if (error instanceof z.ZodError) {
        for (const issue of error.issues) {
          const key = issue.path[0]
          if (typeof key === 'string') form.setError(key, { message: issue.message })
        }
        toast.error(error.issues[0]?.message ?? 'Check the form fields.')
      }
    },
    onSuccess: () => {
      toast.success(editing ? 'Updated successfully' : 'Created successfully');
      setIsFormOpen(false);
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteItem<T>(`${endpoint}/${id}`),
    onSuccess: () => {
      toast.success('Deleted successfully');
      void queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(getDefaults());
    setIsFormOpen(true);
  };

  const openEdit = (item: T) => {
    setEditing(item);
    form.reset(getDefaults(item));
    setIsFormOpen(true);
  };

  const onSubmit = form.handleSubmit((values) => saveMutation.mutate(values));
  const rows = listQuery.data?.data ?? [];

  return (
    <div className="flex h-full flex-col bg-gray-50">
      {/* Page Header */}
      <div className="border-b border-gray-200 bg-white px-4 py-4 sm:px-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{title}</h1>
            {subtitle ? <p className="mt-1 text-xs text-gray-500">{subtitle}</p> : null}
          </div>
          {canWrite ? (
            addNewLink ? (
              <Link
                to={addNewLink}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add New
              </Link>
            ) : (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add New
              </button>
            )
          ) : null}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 space-y-4">

        {/* Search & Filters Card */}
        <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
              placeholder="Search records..."
            />
          </div>
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all appearance-none"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="Draft">Draft</option>
              <option value="Issued">Issued</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div className="flex items-center justify-center lg:justify-end text-xs font-semibold text-gray-400 bg-gray-50 px-4 py-2 lg:py-0 rounded-lg border border-gray-100">
            {listQuery.data?.meta ? `${listQuery.data.meta.total} records` : `${rows.length} records`}
          </div>
        </div>

        {/* Data List Container */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {listQuery.isLoading ? (
            <div className="flex min-h-48 items-center justify-center gap-3 text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
              Loading records
            </div>
          ) : rows.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center px-4 py-8 text-center text-gray-400">
              <p className="font-bold text-gray-700 text-sm">No records found</p>
              <p className="mt-1 text-xs max-w-xs leading-normal">
                Try modifying your search/filters or add a new record to get started.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden overflow-x-auto xl:block">
                <table className="min-w-full divide-y divide-gray-200 text-left">
                  <thead className="bg-gray-55 text-xs font-bold uppercase tracking-wider text-gray-400 border-b border-gray-200">
                    <tr>
                      {columns.map((column) => (
                        <th key={column.header} className="px-6 py-3.5 font-semibold">
                          {column.header}
                        </th>
                      ))}
                      <th className="px-6 py-3.5 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150 bg-white">
                    {rows.map((item) => (
                      <tr key={item._id} className="hover:bg-gray-50/50 transition-colors">
                        {columns.map((column) => (
                          <td key={column.header} className="px-6 py-4 text-xs font-medium text-gray-750">
                            {column.value(item)}
                          </td>
                        ))}
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {primaryLink ? (
                              <Link
                                className="rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 hover:border-blue-100 transition-colors shadow-sm"
                                to={primaryLink(item).to}
                              >
                                {primaryLink(item).label}
                              </Link>
                            ) : null}
                            {canWrite ? (
                              <>
                                <button
                                  className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                                  type="button"
                                  onClick={() => openEdit(item)}
                                  aria-label="Edit"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  className="rounded-lg border border-gray-200 p-2 text-red-700 hover:bg-red-50 hover:text-red-700 transition-colors"
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm('Are you sure you want to delete this record?')) deleteMutation.mutate(item._id);
                                  }}
                                  aria-label="Delete"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View */}
              <div className="divide-y divide-gray-150 bg-gray-50/50 xl:hidden">
                {rows.map((item) => (
                  <div key={item._id} className="p-4 bg-white hover:bg-gray-50/50 transition-colors my-2 mx-2 rounded-xl border border-gray-150 shadow-sm space-y-3">
                    <div className="space-y-2">
                      {columns.map((column) => (
                        <div key={column.header} className="flex min-w-0 justify-between gap-4 text-xs">
                          <span className="shrink-0 text-gray-400 font-semibold uppercase tracking-wider text-[10px]">{column.header}</span>
                          <span className="min-w-0 break-words text-right font-bold text-gray-900">{column.value(item)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 pt-2 border-t border-gray-100 flex gap-2">
                      {primaryLink ? (
                        <Link
                          className="flex-1 rounded-lg border border-gray-250 px-3 py-2 text-center text-xs font-bold text-blue-600 hover:bg-blue-50 shadow-sm"
                          to={primaryLink(item).to}
                        >
                          {primaryLink(item).label}
                        </Link>
                      ) : null}
                      {canWrite ? (
                        <button
                          className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-md"
                          type="button"
                          onClick={() => openEdit(item)}
                        >
                          Edit
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit/Create Glass Modal Dialog */}
      {isFormOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-3xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-250 px-5 py-4">
              <h2 className="text-base font-bold text-gray-900">{editing ? `Edit ${title}` : `New ${title}`}</h2>
              <button
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                type="button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Close form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderForm ? (
              renderForm(form, editing, () => setIsFormOpen(false), saveMutation)
            ) : (
              <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
                <div className="grid flex-1 gap-4 overflow-auto p-5 sm:grid-cols-2">
                  {fields.map((field) => {
                    if (field.type === 'hidden') {
                      return <input key={field.name} type="hidden" {...form.register(field.name)} />;
                    }
                    const error = form.formState.errors[field.name]?.message;
                    return (
                      <label key={field.name} className={field.fullWidth || field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                        <span className="mb-1.5 block text-xs font-bold text-gray-700">{field.label} {field.required && <span className="text-red-500">*</span>}</span>
                        {field.type === 'textarea' ? (
                          <textarea
                            rows={4}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                            placeholder={field.placeholder}
                            {...form.register(field.name)}
                          />
                        ) : field.type === 'select' ? (
                          <select
                            className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                            {...form.register(field.name)}
                          >
                            <option value="">Select {field.label}</option>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'checkbox' ? (
                          <div className="flex min-h-11 items-center gap-3">
                            <input
                              className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                              type="checkbox"
                              {...form.register(field.name)}
                            />
                            <span className="text-xs font-medium text-gray-500">Enable / Mark Active</span>
                          </div>
                        ) : field.type === 'multicheckbox' ? (
                          <div className="grid gap-2 rounded-lg border border-gray-250 p-3.5 bg-gray-50/50 sm:grid-cols-2">
                            {field.options?.map((option) => (
                              <label key={option.value} className="flex min-h-10 items-center gap-2.5 text-xs text-gray-700 cursor-pointer">
                                <input
                                  className="h-4.5 w-4.5 rounded border-gray-305 text-blue-600 focus:ring-blue-500"
                                  type="checkbox"
                                  value={option.value}
                                  {...form.register(field.name)}
                                />
                                {option.label}
                              </label>
                            ))}
                          </div>
                        ) : (
                          <input
                            className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                            type={field.type ?? 'text'}
                            placeholder={field.placeholder}
                            {...form.register(field.name)}
                          />
                        )}
                        {typeof error === 'string' ? <span className="mt-1 block text-xs text-red-700 font-medium">{error}</span> : null}
                      </label>
                    );
                  })}
                </div>
                <div className="sticky bottom-0 flex gap-3 border-t border-gray-200 bg-white p-5 shadow-lg">
                  <button
                    type="button"
                    className="min-h-11 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                    onClick={() => setIsFormOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveMutation.isPending}
                    className="min-h-11 flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-md disabled:opacity-60"
                  >
                    {saveMutation.isPending ? 'Saving...' : 'Save Record'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
