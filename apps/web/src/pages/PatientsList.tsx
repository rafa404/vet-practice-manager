import { useState, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useForm,useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import {
  Search,
  Filter,
  Plus,
  Loader2,
  Edit2,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Activity,
  PlusCircle,
  FileText,
  Calendar,
  DollarSign,
  Pill,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { getList, getItem, createItem, updateItem } from '../api';
import { canWrite, getStoredUser } from '../auth';
import type { Customer, Patient, SpeciesBreed, User as AppUser, AppointmentType, PaymentMethod, Visit, MedicalRecord, Invoice } from '../types';
import { entityId, entityName, formatTk } from '../types';

const patientSchema = z.object({
  patientCode: z.string().optional(),
  customerId: z.string().min(1, 'Owner is required'),
  name: z.string().min(1, 'Patient Name is required'),
  species: z.string().min(1, 'Species is required'),
  breed: z.string().optional(),
  sex: z.enum(['Male', 'Female', 'Unknown']),
  color: z.string().optional(),
  age: z.string().optional(),
  dateOfBirth: z.string().optional(),
  weight: z.coerce.number().optional().nullable(),
  active: z.boolean().optional().default(true),
});

export function PatientsList() {
  const queryClient = useQueryClient();
  const currentUser = getStoredUser();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Modal visibility states
  const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  // Queries
  const patientsQuery = useQuery({
    queryKey: ['patients', search, status],
    queryFn: () => getList<Patient>('/patients', { search, status, limit: 1000 }),
  });

  const customersQuery = useQuery({
    queryKey: ['customers-options'],
    queryFn: () => getList<Customer>('/customers', { limit: 1000 }),
  });

  const speciesBreedsQuery = useQuery({
    queryKey: ['species-breed-options'],
    queryFn: () => getList<SpeciesBreed>('/species-breeds', { limit: 200, status: 'active' }),
  });

  const usersQuery = useQuery({
    queryKey: ['clinicians-options'],
    queryFn: () => getList<AppUser>('/users', { limit: 100 }),
  });

  const appointmentTypesQuery = useQuery({
    queryKey: ['appointment-types-options'],
    queryFn: () => getList<AppointmentType>('/appointment-types', { limit: 100, active: 'true' }),
  });

  const paymentMethodsQuery = useQuery({
    queryKey: ['payment-methods-options'],
    queryFn: () => getList<PaymentMethod>('/payment-methods', { limit: 100, active: 'true' }),
  });

  // Selected Patient Details
  const selectedPatient = useMemo(() => {
    return (patientsQuery.data?.data ?? []).find((p) => p._id === selectedId) || null;
  }, [patientsQuery.data?.data, selectedId]);

  const customerId = selectedPatient ? entityId(selectedPatient.customerId) : '';

  // Customer/Owner summary details query (financial aggregates)
  const customerSummaryQuery = useQuery({
    queryKey: ['customer-summary', customerId],
    queryFn: () => getItem<{owner:Customer; patients:Patient[]; patientsCount:number; latestInvoiceStatus:string; lastVisitDate?:string; totalPaid:number; totalSpent:number; totalDue:number}>(`/customers/${customerId}/summary`),
    enabled: Boolean(customerId),
  });

  const summary = customerSummaryQuery.data;

  // Options parsing
  const customerOptions = (customersQuery.data?.data ?? []).map((c) => ({ label: `${c.name} (${c.phone || 'No phone'})`, value: c._id }));
  const speciesOptions = Array.from(new Set((speciesBreedsQuery.data?.data ?? []).map((item) => item.speciesName))).map((s) => ({ label: s, value: s }));

  const clinicians = (usersQuery.data?.data ?? []).filter((u) => u.role === 'Clinician' || u.role === 'Admin');
  const appointmentTypeOptions = (appointmentTypesQuery.data?.data ?? []).map((t) => ({ label: t.name, value: t.name }));
  const paymentMethodOptions = (paymentMethodsQuery.data?.data ?? []).map((p) => ({ label: p.name, value: p.name }));

  // Patient Form Setup
  const {
    register: registerPatient,
    handleSubmit: handlePatientSubmitForm,
    reset: resetPatientForm,
    control: patientControl,
    formState: { errors: patientErrors },
  } = useForm<z.input<typeof patientSchema>, unknown, z.output<typeof patientSchema>>({
    resolver: zodResolver(patientSchema),
  });

  const selectedSpecies = useWatch({control: patientControl, name: 'species'}) || 'Dog';
  const breedOptions = (speciesBreedsQuery.data?.data ?? [])
    .filter((item) => item.speciesName === selectedSpecies)
    .map((item) => ({ label: item.breedName, value: item.breedName }));

  // Patient Actions
  const savePatientMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => {
      const payload = {
        ...values,
        weight: values.weight ? Number(values.weight) : null,
      };
      return editingPatient
        ? updateItem<Patient>(`/patients/${editingPatient._id}`, payload)
        : createItem<Patient>('/patients', payload);
    },
    onSuccess: () => {
      toast.success(editingPatient ? 'Patient updated successfully' : 'Patient created successfully');
      setIsPatientModalOpen(false);
      setEditingPatient(null);
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
  });

  const handlePatientSubmit = handlePatientSubmitForm((values) => {
    savePatientMutation.mutate(values);
  });

  const openCreatePatient = () => {
    setEditingPatient(null);
    resetPatientForm({
      patientCode: '',
      customerId: '',
      name: '',
      species: 'Dog',
      breed: '',
      sex: 'Unknown',
      color: '',
      age: '',
      dateOfBirth: '',
      weight: '',
      active: true,
    });
    setIsPatientModalOpen(true);
  };

  const openEditPatient = (p: Patient) => {
    setEditingPatient(p);
    resetPatientForm({
      patientCode: p.patientCode ?? '',
      customerId: entityId(p.customerId),
      name: p.name,
      species: p.species,
      breed: p.breed ?? '',
      sex: p.sex,
      color: p.color ?? '',
      age: p.age ?? '',
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
      weight: p.weight ?? '',
      active: p.active ?? true,
    });
    setIsPatientModalOpen(true);
  };

  // Visit Form Setup
  const [visitForm, setVisitForm] = useState({
    visitDate: new Date().toISOString().slice(0, 10),
    reason: '',
    symptoms: '',
    diagnosis: '',
    weightAtVisit: '',
    temperature: '',
    notes: '',
    treatmentSummary: '',
    clinicianId: currentUser?._id ?? '',
    status: 'Open' as 'Open' | 'Completed' | 'Follow-up Needed',
    followUpDate: '',
  });

  const createVisitMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<Visit>('/visits', values),
    onSuccess: () => {
      toast.success('Visit record added successfully');
      setIsVisitModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      if (selectedId) {
        void queryClient.invalidateQueries({ queryKey: ['customer-summary'] });
      }
    },
  });

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    if (!visitForm.reason) {
      toast.error('Reason is required');
      return;
    }
    createVisitMutation.mutate({
      ...visitForm,
      patientId: selectedPatient._id,
      customerId: entityId(selectedPatient.customerId),
      weightAtVisit: visitForm.weightAtVisit ? Number(visitForm.weightAtVisit) : null,
      followUpDate: visitForm.followUpDate || null,
    });
  };

  // Medical Record Form Setup
  const [recordForm, setRecordForm] = useState({
    recordType: 'General Consultation',
    summary: '',
    diagnosis: '',
    notes: '',
    visitDate: new Date().toISOString().slice(0, 10),
    status: 'Final' as 'Draft' | 'Final',
    clinicianId: currentUser?._id ?? '',
  });

  const createRecordMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<MedicalRecord>('/medical-records', values),
    onSuccess: () => {
      toast.success('Medical record added successfully');
      setIsRecordModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
  });

  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    if (!recordForm.summary) {
      toast.error('Summary is required');
      return;
    }
    createRecordMutation.mutate({
      ...recordForm,
      patientId: selectedPatient._id,
      customerId: entityId(selectedPatient.customerId),
    });
  };

  // Appointment Form Setup
  const [appointmentForm, setAppointmentForm] = useState({
    clinicianId: currentUser?._id ?? '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '10:30',
    appointmentType: 'General Consultation',
    status: 'Pending' as 'Pending' | 'Confirmed',
    reason: '',
    notes: '',
  });

  const createAppointmentMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<import('../types').Appointment>('/appointments', values),
    onSuccess: () => {
      toast.success('Appointment booked successfully');
      setIsAppointmentModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
    },
  });

  const handleAppointmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    createAppointmentMutation.mutate({
      ...appointmentForm,
      patientId: selectedPatient._id,
      customerId: entityId(selectedPatient.customerId),
    });
  };

  // Invoice Form Setup
  const [invoiceForm, setInvoiceForm] = useState({
    paymentMethod: 'Cash',
    discount: 0,
    discountPercent: 0,
    paidAmount: 0,
    lineItemsText: 'Consultation Fee | 1 | 500 | Service',
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<Invoice>('/invoices', values),
    onSuccess: () => {
      toast.success('Invoice created successfully');
      setIsInvoiceModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patients'] });
      if (selectedId) {
        void queryClient.invalidateQueries({ queryKey: ['customer-summary'] });
      }
    },
  });

  const handleInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    if (!invoiceForm.lineItemsText.trim()) {
      toast.error('At least one line item is required');
      return;
    }

    const lineItems = invoiceForm.lineItemsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [description = '', quantity = '1', unitPrice = '0', itemType = 'Product'] = line.split('|').map((part) => part.trim());
        const qty = Number(quantity || 1);
        const price = Number(unitPrice || 0);
        return { description, quantity: qty, unitPrice: price, total: qty * price, itemType };
      })
      .filter((item) => item.description);

    createInvoiceMutation.mutate({
      customerId: entityId(selectedPatient.customerId),
      patientId: selectedPatient._id,
      paymentMethod: invoiceForm.paymentMethod,
      discount: Number(invoiceForm.discount || 0),
      discountPercent: Number(invoiceForm.discountPercent || 0),
      paidAmount: Number(invoiceForm.paidAmount || 0),
      lineItems,
    });
  };

  // Invoice Calculations
  const parsedLineItems = (invoiceForm.lineItemsText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [description = '', quantity = '1', unitPrice = '0', itemType = 'Product'] = line.split('|').map((part) => part.trim());
      const qty = Number(quantity || 1);
      const price = Number(unitPrice || 0);
      return { description, quantity: qty, unitPrice: price, total: qty * price, itemType };
    })
    .filter((item) => item.description);

  const invoiceSubtotal = parsedLineItems.reduce((sum, item) => sum + item.total, 0);
  const discountFromPercent = invoiceForm.discountPercent > 0 ? (invoiceSubtotal * invoiceForm.discountPercent) / 100 : 0;
  const totalDiscount = Number(invoiceForm.discount) + discountFromPercent;
  const invoiceTotal = Math.max(0, invoiceSubtotal - totalDiscount);
  const invoiceDueAmount = Math.max(0, invoiceTotal - invoiceForm.paidAmount);

  // Emojis for Species
  const getSpeciesEmoji = (species: string) => {
    const s = species.toLowerCase();
    if (s.includes('dog') || s.includes('canine')) return '🐶';
    if (s.includes('cat') || s.includes('feline')) return '🐱';
    if (s.includes('rabbit') || s.includes('bunny')) return '🐰';
    if (s.includes('bird') || s.includes('parrot')) return '🐦';
    if (s.includes('cow') || s.includes('cattle')) return '🐮';
    return '🐾';
  };

  const rows = patientsQuery.data?.data ?? [];

  return (
    <div className="flex h-[calc(100vh-64px)] flex-col bg-gray-50">
      {/* Top Page Header */}
      <div className="border-b border-gray-200 bg-white px-4 py-4 sm:px-6 shadow-sm z-10 shrink-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Patients & Owners Panel</h1>
            <p className="mt-1 text-xs text-gray-500">Manage patient profiles, owner summaries, and trigger clinical workflows.</p>
          </div>
          {canWrite(currentUser?.role, 'patients') && (
            <button
              onClick={openCreatePatient}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Patient
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area: Split layout */}
      <div className="flex-1 overflow-hidden p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full overflow-hidden">

          {/* Left Pane: Search/Filters & Patient List */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col h-full bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Search and status controls */}
            <div className="p-4 border-b border-gray-150 bg-gray-50/50 space-y-3 shrink-0">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all bg-white"
                  placeholder="Search by name, owner, code..."
                />
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Filter className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="min-h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-xs outline-none focus:border-blue-500 appearance-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="inline-flex items-center text-xs font-bold text-gray-500 px-3 bg-white border border-gray-200 rounded-lg">
                  {patientsQuery.isLoading ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : rows.length} pets
                </div>
              </div>
            </div>

            {/* Patients Scrollable list */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {patientsQuery.isLoading ? (
                <div className="flex min-h-48 items-center justify-center gap-3 text-gray-450">
                  <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
                  Loading patient list
                </div>
              ) : rows.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center px-4 py-8 text-center text-gray-400">
                  <p className="font-bold text-gray-700 text-sm">No patients found</p>
                  <p className="mt-1 text-xs max-w-xs leading-normal">Modify filters or click Add Patient to get started.</p>
                </div>
              ) : (
                rows.map((patient) => {
                  const isSelected = selectedId === patient._id;
                  const isExpanded = expandedId === patient._id;
                  return (
                    <div
                      key={patient._id}
                      onClick={() => {
                        setSelectedId(patient._id);
                        setExpandedId(isExpanded ? null : patient._id);
                      }}
                      className={`p-4 cursor-pointer transition-all hover:bg-gray-50/75 select-none ${
                        isSelected ? 'bg-blue-50/50 border-l-4 border-blue-600 pl-3' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-50 text-2xl border border-gray-150 shadow-inner">
                            {getSpeciesEmoji(patient.species)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-gray-900 text-sm leading-snug">{patient.name}</span>
                              <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                patient.sex === 'Male' ? 'bg-blue-50 text-blue-700' : patient.sex === 'Female' ? 'bg-pink-50 text-pink-700' : 'bg-gray-100 text-gray-500'
                              }`}>
                                {patient.sex}
                              </span>
                            </div>
                            <p className="text-[10px] font-semibold text-gray-400 leading-tight mt-0.5">{patient.patientCode || 'PAT-TEMP'}</p>
                            <p className="text-xs font-semibold text-gray-600 mt-1">Owner: {entityName(patient.customerId)}</p>
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1.5">
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            patient.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/10' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'
                          }`}>
                            {patient.active ? 'Active' : 'Inactive'}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500 font-semibold">{patient.weight ? `${patient.weight} kg` : ''}</span>
                        </div>
                      </div>

                      {/* Mobile Expandable owner info panel */}
                      {isExpanded && (
                        <div className="lg:hidden mt-4 pt-4 border-t border-gray-200/80 space-y-4 cursor-default" onClick={(e) => e.stopPropagation()}>
                          <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200 text-xs">
                            <h4 className="font-bold text-gray-800 uppercase text-[10px] tracking-wider mb-2.5 flex items-center gap-1">
                              <User className="h-3.5 w-3.5 text-gray-400" />
                              Owner Details (Mobile Mode)
                            </h4>
                            {summary ? (
                              <div className="space-y-2">
                                <p className="font-bold text-gray-900 text-sm">{summary.owner?.name}</p>
                                <p className="text-gray-500 font-semibold text-[10px]">{summary.owner?.customerCode || 'CUS-TEMP'}</p>
                                <div className="space-y-1 mt-2 text-gray-700">
                                  {summary.owner?.phone && <p className="flex items-center gap-1.5">📞 {summary.owner.phone}</p>}
                                  {summary.owner?.email && <p className="flex items-center gap-1.5">✉️ {summary.owner.email}</p>}
                                  {summary.owner?.address && <p className="flex items-center gap-1.5">📍 {summary.owner.address}</p>}
                                </div>
                                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-gray-200">
                                  <div className="bg-white rounded-lg p-2 border border-gray-150">
                                    <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Total Spent</span>
                                    <span className="font-extrabold text-gray-900 text-xs">{formatTk(summary.totalSpent)}</span>
                                  </div>
                                  <div className="bg-white rounded-lg p-2 border border-gray-150">
                                    <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Paid / Due</span>
                                    <span className="font-extrabold text-xs">
                                      <span className="text-green-700">{formatTk(summary.totalPaid)}</span>
                                      {' / '}
                                      <span className="text-red-650">{formatTk(summary.totalDue)}</span>
                                    </span>
                                  </div>
                                  <div className="bg-white rounded-lg p-2 border border-gray-150">
                                    <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Pets Count</span>
                                    <span className="font-bold text-gray-800 text-xs">{summary.patientsCount} pets</span>
                                  </div>
                                  <div className="bg-white rounded-lg p-2 border border-gray-150">
                                    <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Last Invoice</span>
                                    <span className="font-bold text-gray-800 text-xs">{summary.latestInvoiceStatus}</span>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-gray-400" /></div>
                            )}
                          </div>
                          {/* Mobile Quick actions */}
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => { setIsVisitModalOpen(true); }}
                              className="rounded-lg bg-blue-600 text-white p-2.5 text-center font-bold text-xs shadow-sm hover:bg-blue-700"
                            >
                              Add Visit
                            </button>
                            <button
                              onClick={() => { setIsRecordModalOpen(true); }}
                              className="rounded-lg bg-gray-100 text-gray-800 border border-gray-250 p-2.5 text-center font-bold text-xs hover:bg-gray-150"
                            >
                              Add Medical Record
                            </button>
                            <Link
                              to={`/prescriptions/new?patientId=${patient._id}`}
                              className="rounded-lg bg-gray-100 text-gray-800 border border-gray-250 p-2.5 text-center font-bold text-xs hover:bg-gray-150 block"
                            >
                              Create Rx
                            </Link>
                            <button
                              onClick={() => { setIsInvoiceModalOpen(true); }}
                              className="rounded-lg bg-gray-100 text-gray-800 border border-gray-250 p-2.5 text-center font-bold text-xs hover:bg-gray-150"
                            >
                              Create Invoice
                            </button>
                            <button
                              onClick={() => { setIsAppointmentModalOpen(true); }}
                              className="rounded-lg bg-gray-100 text-gray-800 border border-gray-250 p-2.5 text-center font-bold text-xs hover:bg-gray-150 col-span-2"
                            >
                              Book Appointment
                            </button>
                            <Link
                              to={`/patients/${patient._id}`}
                              className="rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 p-2.5 text-center font-bold text-xs hover:bg-indigo-100 block col-span-2"
                            >
                              Open Full Patient Profile
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Pane: Selected Patient Info / Owner Info & Actions (Desktop View) */}
          <div className="hidden lg:col-span-7 xl:col-span-8 lg:flex flex-col h-full overflow-y-auto">
            {selectedPatient ? (
              <div className="space-y-6 pb-8 pr-1">

                {/* Patient Summary Header Card */}
                <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 to-indigo-600" />
                  <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-4 mt-3">
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-4 text-center md:text-left">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-50 to-indigo-50 border border-blue-100 shadow-inner text-3xl">
                        {getSpeciesEmoji(selectedPatient.species)}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                          <h2 className="text-xl font-bold text-gray-900">{selectedPatient.name}</h2>
                          <span className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            selectedPatient.sex === 'Male' ? 'bg-blue-50 text-blue-700 border border-blue-100' : selectedPatient.sex === 'Female' ? 'bg-pink-50 text-pink-700 border border-pink-100' : 'bg-gray-100 text-gray-500 border border-gray-200'
                          }`}>
                            {selectedPatient.sex}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mt-1">{selectedPatient.patientCode || 'PAT-TEMP'}</p>
                        <div className="flex flex-wrap gap-1.5 mt-2 justify-center md:justify-start">
                          <span className="inline-flex items-center rounded bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-650">
                            {selectedPatient.species}
                          </span>
                          {selectedPatient.breed && (
                            <span className="inline-flex items-center rounded bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-650">
                              {selectedPatient.breed}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditPatient(selectedPatient)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit Profile
                      </button>
                      <Link
                        to={`/patients/${selectedPatient._id}`}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700 transition-colors"
                      >
                        Open Details
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-gray-100 pt-4 text-center">
                    <div className="bg-gray-55/70 rounded-xl p-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Weight</span>
                      <span className="text-sm font-extrabold text-gray-800">{selectedPatient.weight ? `${selectedPatient.weight} kg` : '-'}</span>
                    </div>
                    <div className="bg-gray-55/70 rounded-xl p-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Age</span>
                      <span className="text-sm font-extrabold text-gray-800">{selectedPatient.age || 'N/A'}</span>
                    </div>
                    <div className="bg-gray-55/70 rounded-xl p-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Color</span>
                      <span className="text-sm font-extrabold text-gray-800 truncate max-w-xs">{selectedPatient.color || '-'}</span>
                    </div>
                    <div className="bg-gray-55/70 rounded-xl p-3">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Status</span>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                        selectedPatient.active ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-400'
                      }`}>
                        {selectedPatient.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Grid layout for Owner Info panel & Quick Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* Owner Info Panel (Mongoose aggregated summary query loaded dynamically) */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                        <User className="h-4 w-4 text-gray-400" />
                        Owner Information
                      </h3>
                      {summary?.owner && (
                        <span className="text-[10px] font-bold text-gray-400 font-mono">{summary.owner.customerCode || 'CUS-TEMP'}</span>
                      )}
                    </div>

                    {customerSummaryQuery.isLoading ? (
                      <div className="flex justify-center p-8"><Loader2 className="animate-spin text-gray-450" /></div>
                    ) : summary ? (
                      <div className="space-y-4 text-xs font-medium text-gray-650">
                        <div>
                          <h4 className="text-sm font-bold text-gray-900">{summary.owner?.name}</h4>
                          <span className="inline-flex items-center rounded bg-blue-50 text-blue-700 px-2 py-0.5 text-[9px] font-bold mt-1 uppercase">
                            {summary.owner?.type || 'Standard Customer'}
                          </span>
                        </div>

                        <div className="space-y-2 border-t border-b border-gray-100 py-3">
                          {summary.owner?.phone && (
                            <p className="flex items-center gap-2.5">
                              <Phone className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                              <span className="text-gray-700 font-semibold">{summary.owner.phone}</span>
                            </p>
                          )}
                          {summary.owner?.email && (
                            <p className="flex items-center gap-2.5">
                              <Mail className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                              <span className="text-gray-700 font-semibold truncate">{summary.owner.email}</span>
                            </p>
                          )}
                          {summary.owner?.address && (
                            <div className="flex items-start gap-2.5">
                              <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0 mt-0.5" />
                              <span className="text-gray-650 leading-relaxed font-medium">{summary.owner.address}</span>
                            </div>
                          )}
                        </div>

                        <div className="space-y-2.5">
                          <div className="flex justify-between items-center bg-gray-50 rounded-lg p-2.5 border border-gray-150">
                            <div>
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Total Spent</span>
                              <span className="font-extrabold text-gray-900 text-sm">{formatTk(summary.totalSpent)}</span>
                            </div>
                            <div className="text-right">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Paid / Due</span>
                              <span className="font-extrabold text-xs">
                                <span className="text-green-700">{formatTk(summary.totalPaid)}</span>
                                {' / '}
                                <span className="text-red-650">{formatTk(summary.totalDue)}</span>
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-gray-50/50 rounded-lg p-2 border border-gray-150">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Linked Pets</span>
                              <span className="font-extrabold text-gray-800 text-xs">{summary.patientsCount} pet(s)</span>
                            </div>
                            <div className="bg-gray-55/50 rounded-lg p-2 border border-gray-150">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Last Invoice</span>
                              <span className="font-extrabold text-gray-800 text-xs">{summary.latestInvoiceStatus}</span>
                            </div>
                          </div>

                          {/* Pets list */}
                          {summary.patients && summary.patients.length > 0 && (
                            <div className="mt-1 pt-2 border-t border-gray-100">
                              <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Owner's Other Pets</span>
                              <div className="flex flex-wrap gap-1.5">
                                {summary.patients.map((pet: Patient) => (
                                  <Link
                                    key={pet._id}
                                    to={`/patients/${pet._id}`}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold border transition-colors ${
                                      pet._id === selectedPatient._id
                                        ? 'bg-blue-100 text-blue-800 border-blue-200'
                                        : 'bg-white text-gray-700 border-gray-250 hover:bg-gray-50'
                                    }`}
                                  >
                                    <span>{getSpeciesEmoji(pet.species)}</span>
                                    <span>{pet.name}</span>
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )}

                          {summary.lastVisitDate && (
                            <p className="text-[10px] font-semibold text-gray-400 italic">
                              Last Visit: {new Date(summary.lastVisitDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-450">Select a patient to see owner aggregates.</p>
                    )}
                  </div>

                  {/* Desktop Quick Actions Panel */}
                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col h-full justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5 border-b border-gray-100 pb-3 mb-4">
                        <Activity className="h-4 w-4 text-gray-400" />
                        Quick Actions
                      </h3>

                      <div className="grid gap-2">
                        {canWrite(currentUser?.role, 'medical-records') && (
                          <>
                            <button
                              onClick={() => setIsVisitModalOpen(true)}
                              className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                            >
                              <span className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-blue-500" />
                                Add Clinic Visit
                              </span>
                              <PlusCircle className="h-4 w-4 text-gray-400" />
                            </button>

                            <button
                              onClick={() => setIsRecordModalOpen(true)}
                              className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                            >
                              <span className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-green-500" />
                                Add Medical Record
                              </span>
                              <PlusCircle className="h-4 w-4 text-gray-400" />
                            </button>
                          </>
                        )}

                        {canWrite(currentUser?.role, 'prescriptions') && (
                          <Link
                            to={`/prescriptions/new?patientId=${selectedPatient._id}`}
                            className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                          >
                            <span className="flex items-center gap-2">
                              <Pill className="h-4 w-4 text-purple-500" />
                              Create Prescription
                            </span>
                            <PlusCircle className="h-4 w-4 text-gray-400" />
                          </Link>
                        )}

                        {canWrite(currentUser?.role, 'invoices') && (
                          <button
                            onClick={() => setIsInvoiceModalOpen(true)}
                            className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                          >
                            <span className="flex items-center gap-2">
                              <DollarSign className="h-4 w-4 text-emerald-500" />
                              Create Invoice
                            </span>
                            <PlusCircle className="h-4 w-4 text-gray-400" />
                          </button>
                        )}

                        {canWrite(currentUser?.role, 'appointments') && (
                          <button
                            onClick={() => setIsAppointmentModalOpen(true)}
                            className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                          >
                            <span className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-amber-500" />
                              Book Appointment
                            </span>
                            <PlusCircle className="h-4 w-4 text-gray-400" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <p className="text-[10px] text-gray-400 leading-normal">
                        Select a patient visit or trigger invoices/prescriptions to automatically link them.
                      </p>
                    </div>
                  </div>

                </div>

              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-400 shadow-inner">
                <Sparkles className="h-10 w-10 text-gray-300 mb-3 animate-pulse" />
                <p className="font-bold text-gray-700 text-sm">No Patient Selected</p>
                <p className="mt-1 text-xs max-w-xs leading-normal">Select a patient from the list on the left to view their detailed profile, owner finances, and perform quick actions.</p>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* ================================== MODALS ================================== */}

      {/* 1. Patient Create/Edit Modal */}
      {isPatientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 shrink-0">
              <h2 className="text-base font-bold text-gray-900">{editingPatient ? 'Edit Patient' : 'Add New Patient'}</h2>
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100" type="button" onClick={() => setIsPatientModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePatientSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5 text-sm leading-normal">

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Patient Name *</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. Bella"
                      {...registerPatient('name')}
                    />
                    {patientErrors.name && <p className="text-[10px] text-red-500 font-bold mt-0.5">{patientErrors.name.message as string}</p>}
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Patient Code (optional)</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-mono"
                      placeholder="e.g. PAT-0001 (auto if blank)"
                      {...registerPatient('patientCode')}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Owner / Customer *</span>
                  <select
                    className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                    {...registerPatient('customerId')}
                  >
                    <option value="">Select Owner</option>
                    {customerOptions.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  {patientErrors.customerId && <p className="text-[10px] text-red-500 font-bold mt-0.5">{patientErrors.customerId.message as string}</p>}
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Species *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      {...registerPatient('species')}
                    >
                      <option value="">Select Species</option>
                      {speciesOptions.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                      {speciesOptions.length === 0 && (
                        <>
                          <option value="Dog">Dog</option>
                          <option value="Cat">Cat</option>
                          <option value="Bird">Bird</option>
                          <option value="Other">Other</option>
                        </>
                      )}
                    </select>
                    {patientErrors.species && <p className="text-[10px] text-red-500 font-bold mt-0.5">{patientErrors.species.message as string}</p>}
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Breed</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      {...registerPatient('breed')}
                    >
                      <option value="">Select Breed</option>
                      {breedOptions.map((b) => (
                        <option key={b.value} value={b.value}>{b.label}</option>
                      ))}
                      {breedOptions.length === 0 && (
                        <option value="Local Breed">Local Breed</option>
                      )}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Sex *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      {...registerPatient('sex')}
                    >
                      <option value="Unknown">Unknown</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    {patientErrors.sex && <p className="text-[10px] text-red-500 font-bold mt-0.5">{patientErrors.sex.message as string}</p>}
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Weight (kg)</span>
                    <input
                      type="number"
                      step="any"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. 5.4"
                      {...registerPatient('weight')}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Age Description</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. 2 years 3 months"
                      {...registerPatient('age')}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Date of Birth</span>
                    <input
                      type="date"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      {...registerPatient('dateOfBirth')}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Color / Markings</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. Golden, black patch"
                      {...registerPatient('color')}
                    />
                  </label>

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="active"
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      {...registerPatient('active')}
                    />
                    <label htmlFor="active" className="text-xs font-bold text-gray-700 cursor-pointer">
                      Patient is Active
                    </label>
                  </div>
                </div>

              </div>

              <div className="sticky bottom-0 border-t border-gray-250 bg-white p-5 flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPatientModalOpen(false)}
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savePatientMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {savePatientMutation.isPending ? 'Saving...' : 'Save Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Add Visit Modal */}
      {isVisitModalOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-900">Add Clinic Visit</h2>
                <p className="text-[10px] font-semibold text-gray-400 mt-0.5">Recording new clinic visit history for {selectedPatient.name}</p>
              </div>
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100" type="button" onClick={() => setIsVisitModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleVisitSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5 text-sm">

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Visit Date *</span>
                    <input
                      type="date"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={visitForm.visitDate}
                      onChange={(e) => setVisitForm({ ...visitForm, visitDate: e.target.value })}
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Reason / Complaint *</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. Skin scratching, vomiting"
                      value={visitForm.reason}
                      onChange={(e) => setVisitForm({ ...visitForm, reason: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Symptoms Observed</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. Red skin, itchy ears"
                      value={visitForm.symptoms}
                      onChange={(e) => setVisitForm({ ...visitForm, symptoms: e.target.value })}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Diagnosis</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. Flea allergy dermatitis"
                      value={visitForm.diagnosis}
                      onChange={(e) => setVisitForm({ ...visitForm, diagnosis: e.target.value })}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Weight at Visit (kg)</span>
                    <input
                      type="number"
                      step="any"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder={selectedPatient.weight ? `Current: ${selectedPatient.weight}` : 'e.g. 6.2'}
                      value={visitForm.weightAtVisit}
                      onChange={(e) => setVisitForm({ ...visitForm, weightAtVisit: e.target.value })}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Temperature (°F)</span>
                    <input
                      type="text"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      placeholder="e.g. 101.5"
                      value={visitForm.temperature}
                      onChange={(e) => setVisitForm({ ...visitForm, temperature: e.target.value })}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Clinician *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={visitForm.clinicianId}
                      onChange={(e) => setVisitForm({ ...visitForm, clinicianId: e.target.value })}
                      required
                    >
                      <option value="">Select Clinician</option>
                      {clinicians.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Visit Status *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={visitForm.status}
                      onChange={(e) => setVisitForm({ ...visitForm, status: e.target.value as typeof visitForm.status })}
                    >
                      <option value="Open">Open</option>
                      <option value="Completed">Completed</option>
                      <option value="Follow-up Needed">Follow-up Needed</option>
                    </select>
                  </label>
                </div>

                {visitForm.status === 'Follow-up Needed' && (
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Follow-up Date</span>
                    <input
                      type="date"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={visitForm.followUpDate}
                      onChange={(e) => setVisitForm({ ...visitForm, followUpDate: e.target.value })}
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Treatment Summary / Procedures Done</span>
                  <input
                    type="text"
                    className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="e.g. Skin scraping test, cleaned ears, applied spot-on treatment"
                    value={visitForm.treatmentSummary}
                    onChange={(e) => setVisitForm({ ...visitForm, treatmentSummary: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Internal Clinical Notes</span>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="Provide additional details regarding the patient visit here..."
                    value={visitForm.notes}
                    onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                  />
                </label>

              </div>

              <div className="sticky bottom-0 border-t border-gray-250 bg-white p-5 flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsVisitModalOpen(false)}
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createVisitMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createVisitMutation.isPending ? 'Saving...' : 'Add Visit Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Add Medical Record Modal */}
      {isRecordModalOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 shrink-0">
              <h2 className="text-base font-bold text-gray-900">Add Medical Record</h2>
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100" type="button" onClick={() => setIsRecordModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5 text-sm">

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Record Type *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={recordForm.recordType}
                      onChange={(e) => setRecordForm({ ...recordForm, recordType: e.target.value })}
                    >
                      <option value="General Consultation">General Consultation</option>
                      <option value="Vaccination">Vaccination</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Surgery">Surgery</option>
                      <option value="Lab Test">Lab Test</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Visit Date *</span>
                    <input
                      type="date"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={recordForm.visitDate}
                      onChange={(e) => setRecordForm({ ...recordForm, visitDate: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Clinician *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={recordForm.clinicianId}
                      onChange={(e) => setRecordForm({ ...recordForm, clinicianId: e.target.value })}
                      required
                    >
                      <option value="">Select Clinician</option>
                      {clinicians.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Status *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={recordForm.status}
                      onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value as typeof recordForm.status })}
                    >
                      <option value="Draft">Draft</option>
                      <option value="Final">Final</option>
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Summary (Title) *</span>
                  <input
                    type="text"
                    className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="Brief description of the consultation..."
                    value={recordForm.summary}
                    onChange={(e) => setRecordForm({ ...recordForm, summary: e.target.value })}
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Diagnosis</span>
                  <input
                    type="text"
                    className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="Diagnosis if any..."
                    value={recordForm.diagnosis}
                    onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Clinical Notes</span>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="Enter full symptoms, diagnosis details, medication plans..."
                    value={recordForm.notes}
                    onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                  />
                </label>

              </div>

              <div className="sticky bottom-0 border-t border-gray-250 bg-white p-5 flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createRecordMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createRecordMutation.isPending ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Book Appointment Modal */}
      {isAppointmentModalOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 shrink-0">
              <h2 className="text-base font-bold text-gray-900">Book Appointment</h2>
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100" type="button" onClick={() => setIsAppointmentModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAppointmentSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5 text-sm">

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Date *</span>
                    <input
                      type="date"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={appointmentForm.date}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, date: e.target.value })}
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Appointment Type *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={appointmentForm.appointmentType}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, appointmentType: e.target.value })}
                      required
                    >
                      <option value="General Consultation">General Consultation</option>
                      {appointmentTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Start Time *</span>
                    <input
                      type="time"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={appointmentForm.startTime}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, startTime: e.target.value })}
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">End Time *</span>
                    <input
                      type="time"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={appointmentForm.endTime}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, endTime: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Clinician *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={appointmentForm.clinicianId}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, clinicianId: e.target.value })}
                      required
                    >
                      <option value="">Select Clinician</option>
                      {clinicians.map((c) => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Status *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={appointmentForm.status}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, status: e.target.value as typeof appointmentForm.status })}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Reason</span>
                  <input
                    type="text"
                    className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="e.g. Annual vaccination booster"
                    value={appointmentForm.reason}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, reason: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-gray-700">Notes / Comments</span>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                    placeholder="Extra comments..."
                    value={appointmentForm.notes}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, notes: e.target.value })}
                  />
                </label>

              </div>

              <div className="sticky bottom-0 border-t border-gray-250 bg-white p-5 flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAppointmentModalOpen(false)}
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createAppointmentMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createAppointmentMutation.isPending ? 'Booking...' : 'Book Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Create Invoice Modal */}
      {isInvoiceModalOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 shrink-0">
              <h2 className="text-base font-bold text-gray-900">Create Invoice</h2>
              <button className="rounded-lg p-2 text-gray-400 hover:bg-gray-100" type="button" onClick={() => setIsInvoiceModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleInvoiceSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5 text-sm">

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Payment Method *</span>
                    <select
                      className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      value={invoiceForm.paymentMethod}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, paymentMethod: e.target.value })}
                    >
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Mobile Banking">Mobile Banking</option>
                      <option value="Due">Due</option>
                      {paymentMethodOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Paid Amount (৳) *</span>
                    <input
                      type="number"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={invoiceForm.paidAmount}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, paidAmount: Number(e.target.value) })}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Discount (৳)</span>
                    <input
                      type="number"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={invoiceForm.discount}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, discount: Number(e.target.value) })}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-gray-700">Discount Percent (%)</span>
                    <input
                      type="number"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                      value={invoiceForm.discountPercent}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, discountPercent: Number(e.target.value) })}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Line Items * (Description | Qty | Price | Type)</span>
                  <textarea
                    rows={4}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono"
                    placeholder="Consultation Fee | 1 | 500 | Service&#10;Flea Treatment | 1 | 1200 | Product"
                    value={invoiceForm.lineItemsText}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, lineItemsText: e.target.value })}
                    required
                  />
                  <span className="text-[10px] text-gray-400 mt-1 block">One item per line. Format: Description | Qty | UnitPrice | ItemType</span>
                </label>

                {/* Calculation summary info */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 space-y-2 mt-2">
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Subtotal:</span>
                    <span className="font-semibold">{formatTk(invoiceSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Discounts:</span>
                    <span className="font-semibold text-red-600">-{formatTk(totalDiscount)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-extrabold text-gray-900 border-t border-gray-200 pt-2">
                    <span>Total:</span>
                    <span>{formatTk(invoiceTotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold border-t border-dashed border-gray-200 pt-2">
                    <span className="text-gray-500">Paid / Due:</span>
                    <span>
                      <span className="text-green-700">{formatTk(invoiceForm.paidAmount)}</span>
                      {' / '}
                      <span className={invoiceDueAmount > 0 ? 'text-red-600' : 'text-gray-700'}>{formatTk(invoiceDueAmount)}</span>
                    </span>
                  </div>
                </div>

              </div>

              <div className="sticky bottom-0 border-t border-gray-250 bg-white p-5 flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createInvoiceMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createInvoiceMutation.isPending ? 'Generating...' : 'Generate Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
