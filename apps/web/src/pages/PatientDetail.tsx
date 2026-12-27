import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Activity,
  AlertCircle,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Pill,
  Plus,
  Printer,
  ShieldAlert,
  Phone,
  User,
  X
} from 'lucide-react';
import { getItem, createItem, getList } from '../api';
import { getStoredUser, canWrite } from '../auth';
import type { Appointment, MedicalRecord, Patient, Prescription, Invoice, User as AppUser, Visit, AppointmentType, PaymentMethod } from '../types';
import { entityId, entityName, formatTk } from '../types';

export function PatientDetail() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const currentUser = getStoredUser();

  const [activeTab, setActiveTab] = useState<'timeline' | 'records' | 'prescriptions' | 'appointments' | 'invoices'>('timeline');

  // Modals state
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);

  // Queries
  const patientQuery = useQuery({
    queryKey: ['patient', id],
    queryFn: () => getItem<Patient>(`/patients/${id}`),
    enabled: Boolean(id)
  });

  const recordsQuery = useQuery({
    queryKey: ['patient-records', id],
    queryFn: () => getItem<MedicalRecord[]>(`/patients/${id}/medical-records`),
    enabled: Boolean(id)
  });

  const prescriptionsQuery = useQuery({
    queryKey: ['patient-prescriptions', id],
    queryFn: () => getItem<Prescription[]>(`/patients/${id}/prescriptions`),
    enabled: Boolean(id)
  });

  const appointmentsQuery = useQuery({
    queryKey: ['patient-appointments', id],
    queryFn: () => getItem<Appointment[]>(`/patients/${id}/appointments`),
    enabled: Boolean(id)
  });

  const visitsQuery = useQuery({
    queryKey: ['patient-visits', id],
    queryFn: () => getItem<Visit[]>(`/patients/${id}/visits`),
    enabled: Boolean(id)
  });

  const invoicesQuery = useQuery({
    queryKey: ['invoices'],
    queryFn: () => getList<Invoice>('/invoices', { limit: 100 })
  });

  const appointmentTypesQuery = useQuery({
    queryKey: ['appointment-types'],
    queryFn: () => getList<AppointmentType>('/appointment-types', { limit: 100 })
  });

  const paymentMethodsQuery = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => getList<PaymentMethod>('/payment-methods', { limit: 100 })
  });

  const usersQuery = useQuery({
    queryKey: ['clinicians-options'],
    queryFn: () => getList<AppUser>('/users', { limit: 100 }),
    enabled: isAppointmentModalOpen || isRecordModalOpen || isVisitModalOpen
  });

  // Filter invoices for this patient on the client side
  const patientInvoices = (invoicesQuery.data?.data ?? []).filter(
    (inv) => entityId(inv.patientId) === id
  );

  // Mutations
  const createRecordMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<MedicalRecord>('/medical-records', values),
    onSuccess: () => {
      toast.success('Medical record added successfully');
      setIsRecordModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patient-records', id] });
    }
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<Invoice>('/invoices', values),
    onSuccess: () => {
      toast.success('Invoice created successfully');
      setIsInvoiceModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['invoices'] });
    }
  });

  const createAppointmentMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<Appointment>('/appointments', values),
    onSuccess: () => {
      toast.success('Appointment booked successfully');
      setIsAppointmentModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patient-appointments', id] });
    }
  });

  const createVisitMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => createItem<Visit>('/visits', values),
    onSuccess: () => {
      toast.success('Patient visit saved successfully');
      setIsVisitModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['patient-visits', id] });
    }
  });

  // Visit Form States
  const [visitForm, setVisitForm] = useState({
    visitDate: new Date().toISOString().slice(0, 10),
    reason: '',
    symptoms: '',
    diagnosis: '',
    weightAtVisit: '',
    temperature: '',
    treatmentSummary: '',
    notes: '',
    status: 'Open' as 'Open' | 'Completed' | 'Follow-up Needed',
    followUpDate: '',
    clinicianId: currentUser?._id ?? ''
  });

  const openVisitModal = () => {
    setIsVisitModalOpen(true);
      setVisitForm({
        visitDate: new Date().toISOString().slice(0, 10),
        reason: '',
        symptoms: '',
        diagnosis: '',
        weightAtVisit: patientQuery.data?.weight?.toString() || '',
        temperature: '',
        treatmentSummary: '',
        notes: '',
        status: 'Open',
        followUpDate: '',
        clinicianId: currentUser?._id ?? ''
      });
  };

  // Record Form States
  const [recordForm, setRecordForm] = useState({
    recordType: 'General Consultation',
    summary: '',
    diagnosis: '',
    notes: '',
    visitDate: new Date().toISOString().slice(0, 10),
    status: 'Final' as 'Draft' | 'Final',
    clinicianId: currentUser?._id ?? ''
  });

  // Invoice Form States
  const [invoiceForm, setInvoiceForm] = useState({
    paymentMethod: 'Due',
    discount: 0,
    discountPercent: 0,
    paidAmount: 0,
    lineItemsText: 'Consultation Fee | 1 | 500 | Service'
  });

  // Appointment Form States
  const [appointmentForm, setAppointmentForm] = useState({
    clinicianId: currentUser?._id ?? '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '10:30',
    appointmentType: 'General Consultation',
    status: 'Pending' as 'Pending' | 'Confirmed',
    reason: '',
    notes: ''
  });

  if (patientQuery.isLoading) {
    return (
      <div className="flex h-screen items-center justify-center gap-3 text-gray-500 bg-gray-50">
        <Loader2 className="h-6 w-6 animate-spin text-brand-blue" />
        <span className="text-sm font-semibold tracking-wide">Loading patient profile...</span>
      </div>
    );
  }

  const patient = patientQuery.data;
  if (!patient) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 bg-gray-50 text-gray-500">
        <AlertCircle className="h-8 w-8 text-red-500" />
        <span className="font-semibold text-gray-900">Patient Not Found</span>
        <Link className="text-sm text-brand-blue underline" to="/patients">Back to Patients</Link>
      </div>
    );
  }

  const owner = patient.customerId && typeof patient.customerId === 'object'
    ? patient.customerId
    : null;

  // Species Emoji Picker for beautiful personality
  const getSpeciesEmoji = (species: string) => {
    const s = species.toLowerCase();
    if (s.includes('dog') || s.includes('canine')) return '🐶';
    if (s.includes('cat') || s.includes('feline')) return '🐱';
    if (s.includes('rabbit') || s.includes('bunny')) return '🐰';
    if (s.includes('bird') || s.includes('parrot')) return '🐦';
    if (s.includes('hamster') || s.includes('guinea')) return '🐹';
    if (s.includes('cow') || s.includes('cattle')) return '🐮';
    if (s.includes('horse') || s.includes('equine')) return '🐴';
    return '🐾';
  };

  // Age generator/parser helper
  const formatAge = (age: string, dob?: string) => {
    if (age) return age;
    if (dob) {
      const birth = new Date(dob);
      const now = new Date();
      let years = now.getFullYear() - birth.getFullYear();
      let months = now.getMonth() - birth.getMonth();
      if (months < 0) {
        years--;
        months += 12;
      }
      if (years > 0) return `${years} yr ${months} mo`;
      return `${months} months`;
    }
    return 'Unknown Age';
  };

  // Submit handlers
  const handleRecordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordForm.summary) {
      toast.error('Summary is required');
      return;
    }
    createRecordMutation.mutate({
      ...recordForm,
      patientId: patient._id,
      customerId: entityId(patient.customerId)
    });
  };

  const handleInvoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.lineItemsText.trim()) {
      toast.error('At least one line item is required');
      return;
    }

    // Parse line items text
    const lineItems = invoiceForm.lineItemsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [description = '', quantity = '1', unitPrice = '0', itemType = 'Product'] = line
          .split('|')
          .map((part) => part.trim());
        const qty = Number(quantity || 1);
        const price = Number(unitPrice || 0);
        return { description, quantity: qty, unitPrice: price, total: qty * price, itemType };
      })
      .filter((item) => item.description);

    createInvoiceMutation.mutate({
      customerId: entityId(patient.customerId),
      patientId: patient._id,
      paymentMethod: invoiceForm.paymentMethod,
      discount: Number(invoiceForm.discount || 0),
      discountPercent: Number(invoiceForm.discountPercent || 0),
      paidAmount: Number(invoiceForm.paidAmount || 0),
      lineItems
    });
  };

  const handleAppointmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAppointmentMutation.mutate({
      ...appointmentForm,
      patientId: patient._id,
      customerId: entityId(patient.customerId)
    });
  };

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitForm.reason) {
      toast.error('Reason for visit is required');
      return;
    }
    createVisitMutation.mutate({
      ...visitForm,
      weightAtVisit: visitForm.weightAtVisit ? Number(visitForm.weightAtVisit) : null,
      patientId: patient._id,
      customerId: entityId(patient.customerId),
      followUpDate: visitForm.status === 'Follow-up Needed' && visitForm.followUpDate ? visitForm.followUpDate : null
    });
  };

  const parsedLineItems = (invoiceForm.lineItemsText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [description = '', quantity = '1', unitPrice = '0', itemType = 'Product'] = line
        .split('|')
        .map((part) => part.trim());
      const qty = Number(quantity || 1);
      const price = Number(unitPrice || 0);
      return { description, quantity: qty, unitPrice: price, total: qty * price, itemType };
    })
    .filter((item) => item.description);

  const invoiceSubtotal = parsedLineItems.reduce((sum, item) => sum + item.total, 0);
  const invoiceTotal = Math.max(0, invoiceSubtotal - invoiceForm.discount);
  const invoiceDueAmount = Math.max(0, invoiceTotal - invoiceForm.paidAmount);
  const invoicePaymentStatus = invoiceDueAmount <= 0 ? 'Paid' : invoiceForm.paidAmount > 0 ? 'Partial' : 'Due';

  const handlePrintSummary = () => {
    window.print();
  };

  const clinicians = (usersQuery.data?.data ?? []).filter(
    (u) => u.role === 'Clinician' || u.role === 'Admin'
  );

  const timelineItems = [
    ...(visitsQuery.data ?? []).map((v) => ({
      id: v._id,
      date: v.visitDate,
      type: 'Visit' as const,
      title: `Visit ${v.visitNo || ''}`,
      summary: v.reason + (v.diagnosis ? ` (Diagnosis: ${v.diagnosis})` : ''),
      clinician: entityName(v.clinicianId),
      status: v.status,
      original: v
    })),
    ...(recordsQuery.data ?? []).map((r) => ({
      id: r._id,
      date: r.visitDate,
      type: 'MedicalRecord' as const,
      title: `Medical Record (${r.recordType})`,
      summary: r.summary + (r.diagnosis ? ` (Diagnosis: ${r.diagnosis})` : ''),
      clinician: entityName(r.clinicianId),
      status: r.status,
      original: r
    })),
    ...(prescriptionsQuery.data ?? []).map((p) => ({
      id: p._id,
      date: p.issuedAt || p.createdAt || '',
      type: 'Prescription' as const,
      title: `Prescription ${p.prescriptionNo || '(Draft)'}`,
      summary: p.diagnosis || 'Prescribed Medicines',
      clinician: entityName(p.clinicianId),
      status: p.status,
      original: p
    })),
    ...(appointmentsQuery.data ?? []).map((a) => ({
      id: a._id,
      date: a.date,
      type: 'Appointment' as const,
      title: `Appointment (${a.appointmentType})`,
      summary: `${a.startTime} - ${a.endTime}${a.reason ? ` · ${a.reason}` : ''}`,
      clinician: entityName(a.clinicianId),
      status: a.status,
      original: a
    })),
    ...patientInvoices.map((i) => ({
      id: i._id,
      date: i.createdAt || '',
      type: 'Invoice' as const,
      title: `Invoice ${i.invoiceNo}`,
      summary: `Total: ৳${i.total.toFixed(2)} · Due: ৳${i.dueAmount.toFixed(2)}`,
      clinician: '-',
      status: i.paymentStatus,
      original: i
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="min-h-full bg-gray-50 pb-12 print:bg-white print:pb-0">
      {/* Top Banner / Header Breadcrumb */}
      <div className="border-b border-gray-200 bg-white px-4 py-4 shadow-sm sm:px-6 print:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Link className="hover:text-brand-blue font-semibold" to="/patients">Patients</Link>
            <span>/</span>
            <span className="text-gray-900 font-semibold">{patient.name}</span>
          </div>
          <button
            onClick={handlePrintSummary}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Summary
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 print:p-0">
        <div className="grid gap-6 lg:grid-cols-[380px_1fr] print:grid-cols-1">

          {/* Left Column - Patient Card, Info, Alerts & Quick Actions */}
          <div className="space-y-6">

            {/* Patient Identity Profile Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm relative overflow-hidden">
              {/* Highlight bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 to-indigo-600" />

              <div className="flex flex-col items-center text-center mt-3">
                {/* Species Initial Avatar */}
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-tr from-blue-50 to-indigo-50 border border-blue-100 shadow-inner text-4xl mb-4">
                  {getSpeciesEmoji(patient.species)}
                </div>

                <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">
                  {patient.patientCode || 'PAT-TEMP'}
                </p>
                <h1 className="text-2xl font-extrabold text-gray-950 mt-1">{patient.name}</h1>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 border border-blue-100">
                    {patient.species}
                  </span>
                  {patient.breed && (
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 border border-indigo-100">
                      {patient.breed}
                    </span>
                  )}
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    patient.active
                      ? 'bg-green-50 text-green-700 border-green-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}>
                    {patient.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Patient Core Attributes */}
              <div className="mt-6 grid grid-cols-3 gap-2 border-t border-gray-100 pt-4 text-center">
                <div className="rounded-lg bg-gray-50/70 p-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Sex</span>
                  <span className="text-xs font-extrabold text-gray-800">{patient.sex || 'Unknown'}</span>
                </div>
                <div className="rounded-lg bg-gray-50/70 p-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Age</span>
                  <span className="text-xs font-extrabold text-gray-800">{formatAge(patient.age || '', patient.dateOfBirth)}</span>
                </div>
                <div className="rounded-lg bg-gray-50/70 p-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">Weight</span>
                  <span className="text-xs font-extrabold text-gray-800">{patient.weight ? `${patient.weight} kg` : '-'}</span>
                </div>
              </div>
            </div>

            {/* Clinical Alerts Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                  Clinical Alerts
                </h3>
              </div>

              {patient.alerts && patient.alerts.length > 0 ? (
                <div className="space-y-2">
                  {patient.alerts.map((alert, index) => (
                    <div key={index} className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs font-semibold text-amber-800 leading-normal">
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                      <div>{alert}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-gray-200 p-4 text-center text-xs text-gray-400">
                  No active clinical alerts or allergies recorded.
                </div>
              )}
            </div>

            {/* Owner Details Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5 mb-4">
                <User className="h-4 w-4 text-gray-400" />
                Owner Information
              </h3>

              {owner ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600 font-bold text-sm">
                      {owner.name?.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 leading-tight">{owner.name}</h4>
                      <p className="text-[10px] font-bold text-gray-400 mt-0.5">{owner.customerCode || 'CUS-TEMP'}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5 border-t border-gray-100 pt-3 text-xs text-gray-600">
                    {owner.phone && (
                      <div className="flex items-center gap-2.5 hover:text-brand-blue">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span>{owner.phone}</span>
                      </div>
                    )}
                    {owner.email && (
                      <div className="flex items-center gap-2.5 hover:text-brand-blue">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span className="truncate">{owner.email}</span>
                      </div>
                    )}
                    {owner.address && (
                      <div className="flex items-start gap-2.5">
                        <MapPin className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{owner.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-gray-500 italic">No owner assigned to this patient.</div>
              )}
            </div>

            {/* Quick Actions Panel */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm print:hidden">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5 mb-4">
                <Activity className="h-4 w-4 text-gray-400" />
                Quick Actions
              </h3>

              <div className="grid gap-2">
                {canWrite(currentUser?.role, 'medical-records') && (
                  <button
                    onClick={openVisitModal}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <span>Add Clinic Visit</span>
                    <Plus className="h-4 w-4 text-gray-400" />
                  </button>
                )}

                {canWrite(currentUser?.role, 'medical-records') && (
                  <button
                    onClick={() => setIsRecordModalOpen(true)}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <span>Add Medical Record</span>
                    <Plus className="h-4 w-4 text-gray-400" />
                  </button>
                )}

                {canWrite(currentUser?.role, 'prescriptions') && (
                  <Link
                    to={`/prescriptions/new?patientId=${patient._id}`}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <span>Create Prescription</span>
                    <Plus className="h-4 w-4 text-gray-400" />
                  </Link>
                )}

                {canWrite(currentUser?.role, 'appointments') && (
                  <button
                    onClick={() => setIsAppointmentModalOpen(true)}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <span>Book Appointment</span>
                    <Plus className="h-4 w-4 text-gray-400" />
                  </button>
                )}

                {canWrite(currentUser?.role, 'invoices') && (
                  <button
                    onClick={() => setIsInvoiceModalOpen(true)}
                    className="flex min-h-11 items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2 text-left text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                  >
                    <span>Create Invoice</span>
                    <Plus className="h-4 w-4 text-gray-400" />
                  </button>
                )}
              </div>
            </div>

          </div>

          {/* Right Column - Tabs and Lists */}
          <div className="space-y-6">

            {/* Custom Tab Selector */}
            <div className="rounded-2xl border border-gray-200 bg-white p-2 shadow-sm flex gap-1 overflow-x-auto print:hidden">
              <button
                onClick={() => setActiveTab('timeline')}
                className={`flex-1 min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'timeline'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                Timeline ({timelineItems.length})
              </button>
              <button
                onClick={() => setActiveTab('records')}
                className={`flex-1 min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'records'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                Medical Records ({(recordsQuery.data ?? []).length})
              </button>
              <button
                onClick={() => setActiveTab('prescriptions')}
                className={`flex-1 min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'prescriptions'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                Prescriptions ({(prescriptionsQuery.data ?? []).length})
              </button>
              <button
                onClick={() => setActiveTab('appointments')}
                className={`flex-1 min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'appointments'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                Appointments ({(appointmentsQuery.data ?? []).length})
              </button>
              <button
                onClick={() => setActiveTab('invoices')}
                className={`flex-1 min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'invoices'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                Invoices ({patientInvoices.length})
              </button>
            </div>

            {/* TAB CONTENTS */}

            {/* Timeline Tab */}
            {activeTab === 'timeline' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between print:block">
                  <h2 className="text-base font-bold text-gray-950 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-gray-400" />
                    Visit & Clinical Timeline
                  </h2>
                  {canWrite(currentUser?.role, 'medical-records') && (
                    <button
                      onClick={openVisitModal}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Visit
                    </button>
                  )}
                </div>

                <div className="relative border-l-2 border-gray-200 ml-4 pl-6 space-y-6 py-2">
                  {timelineItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-xs text-gray-400 shadow-sm ml-[-26px]">
                      No visits or clinical interactions found on timeline.
                    </div>
                  ) : (
                    timelineItems.map((item) => {
                      // Color and icon helper based on type
                      let badgeColor = 'bg-gray-100 text-gray-800 border-gray-200';
                      let iconLabel = '📝';
                      if (item.type === 'Visit') {
                        badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-100';
                        iconLabel = '🩺';
                      } else if (item.type === 'MedicalRecord') {
                        badgeColor = 'bg-blue-50 text-blue-700 border-blue-100';
                        iconLabel = '📋';
                      } else if (item.type === 'Prescription') {
                        badgeColor = 'bg-purple-50 text-purple-700 border-purple-100';
                        iconLabel = '💊';
                      } else if (item.type === 'Appointment') {
                        badgeColor = 'bg-amber-50 text-amber-700 border-amber-100';
                        iconLabel = '📅';
                      } else if (item.type === 'Invoice') {
                        badgeColor = 'bg-rose-50 text-rose-700 border-rose-100';
                        iconLabel = '৳';
                      }

                      return (
                        <div key={`${item.type}-${item.id}`} className="relative group">
                          {/* Timeline dot/icon */}
                          <span className="absolute left-[-37px] top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white border-2 border-gray-200 shadow-sm text-xs group-hover:border-blue-500 transition-colors">
                            {iconLabel}
                          </span>

                          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:border-gray-300 hover:shadow-md">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="flex-1 min-w-[200px]">
                                <div className="flex items-center gap-2">
                                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border ${badgeColor}`}>
                                    {item.type}
                                  </span>
                                  <h4 className="text-sm font-extrabold text-gray-900">{item.title}</h4>
                                </div>
                                <p className="mt-2 text-xs font-semibold text-gray-700 leading-relaxed whitespace-pre-wrap">{item.summary}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-[11px] font-bold text-gray-400">
                                  {new Date(item.date).toLocaleDateString()}
                                </span>
                                <div className="mt-1">
                                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase border ${
                                    item.status === 'Completed' || item.status === 'Paid' || item.status === 'Final' || item.status === 'Issued'
                                      ? 'bg-green-50 text-green-700 border-green-200'
                                      : item.status === 'Cancelled' || item.status === 'Due'
                                      ? 'bg-red-50 text-red-700 border-red-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}>
                                    {item.status}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                              <span>Clinician: {item.clinician}</span>
                              <div className="flex gap-2 print:hidden">
                                {item.type === 'Visit' && (
                                  <button
                                    onClick={() => setSelectedVisit(item.original as Visit)}
                                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-brand-blue hover:bg-blue-50 transition-colors shadow-sm"
                                  >
                                    View Visit
                                  </button>
                                )}
                                {item.type === 'MedicalRecord' && (
                                  <Link
                                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-brand-blue hover:bg-blue-50 transition-colors shadow-sm"
                                    to={`/prescriptions/new?patientId=${patient._id}&medicalRecordId=${item.id}`}
                                  >
                                    Create Rx
                                  </Link>
                                )}
                                {item.type === 'Prescription' && (
                                  <>
                                    <Link
                                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                                      to={`/prescriptions/${item.id}/print`}
                                    >
                                      Print Pad
                                    </Link>
                                    {item.status === 'Draft' && canWrite(currentUser?.role, 'prescriptions') && (
                                      <Link
                                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 transition-colors shadow-sm"
                                        to={`/prescriptions/${item.id}/edit`}
                                      >
                                        Edit
                                      </Link>
                                    )}
                                  </>
                                )}
                                {item.type === 'Appointment' && (
                                  <Link
                                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-brand-blue hover:bg-blue-50 transition-colors shadow-sm"
                                    to={`/prescriptions/new?patientId=${patient._id}&appointmentId=${item.id}`}
                                  >
                                    Create Rx
                                  </Link>
                                )}
                                {item.type === 'Invoice' && (
                                  <Link
                                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                                    to={`/billing`}
                                  >
                                    Go to Billing
                                  </Link>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Medical Records Tab */}
            {activeTab === 'records' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between print:block">
                  <h2 className="text-base font-bold text-gray-950 flex items-center gap-2">
                    <FileText className="h-5 w-5 text-gray-400" />
                    Medical History
                  </h2>
                  {canWrite(currentUser?.role, 'medical-records') && (
                    <button
                      onClick={() => setIsRecordModalOpen(true)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Record
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {recordsQuery.isLoading ? (
                    <div className="flex justify-center p-8 text-gray-450"><Loader2 className="animate-spin" /></div>
                  ) : (recordsQuery.data ?? []).length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-xs text-gray-400 shadow-sm">
                      No clinical notes or medical records found.
                    </div>
                  ) : (
                    (recordsQuery.data ?? []).map((record) => (
                      <div key={record._id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:border-gray-300">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-100">
                              {record.recordType}
                            </span>
                            <h4 className="text-sm font-bold text-gray-900 mt-2">{record.summary}</h4>
                          </div>
                          <span className="text-[11px] font-bold text-gray-400 shrink-0">
                            {new Date(record.visitDate).toLocaleDateString()}
                          </span>
                        </div>
                        {record.diagnosis && (
                          <div className="mt-3 text-xs bg-gray-50 border border-gray-100 rounded-lg p-2.5">
                            <span className="font-bold text-gray-500 block uppercase text-[9px] tracking-wider">Diagnosis</span>
                            <span className="text-gray-800 font-semibold">{record.diagnosis}</span>
                          </div>
                        )}
                        {record.notes && (
                          <p className="mt-3 text-xs text-gray-600 leading-relaxed font-medium whitespace-pre-wrap">{record.notes}</p>
                        )}
                        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                          <span>Clinician: {entityName(record.clinicianId)}</span>
                          <div className="flex gap-2 print:hidden">
                            <Link
                              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-brand-blue hover:bg-blue-50 transition-colors shadow-sm"
                              to={`/prescriptions/new?patientId=${patient._id}&medicalRecordId=${record._id}`}
                            >
                              Create Rx
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Prescriptions Tab */}
            {activeTab === 'prescriptions' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between print:block">
                  <h2 className="text-base font-bold text-gray-950 flex items-center gap-2">
                    <Pill className="h-5 w-5 text-gray-400" />
                    Prescription Log
                  </h2>
                  {canWrite(currentUser?.role, 'prescriptions') && (
                    <Link
                      to={`/prescriptions/new?patientId=${patient._id}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New Prescription
                    </Link>
                  )}
                </div>

                <div className="space-y-3">
                  {prescriptionsQuery.isLoading ? (
                    <div className="flex justify-center p-8 text-gray-450"><Loader2 className="animate-spin" /></div>
                  ) : (prescriptionsQuery.data ?? []).length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-xs text-gray-400 shadow-sm">
                      No prescriptions written yet.
                    </div>
                  ) : (
                    (prescriptionsQuery.data ?? []).map((rx) => (
                      <div key={rx._id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm hover:border-gray-300 transition-all">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="text-xs font-bold text-brand-blue">{rx.prescriptionNo}</span>
                            <p className="text-[10px] font-bold text-gray-400 mt-0.5">
                              {rx.issuedAt ? new Date(rx.issuedAt).toLocaleDateString() : 'Draft'}
                            </p>
                          </div>
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                            rx.status === 'Issued'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : rx.status === 'Draft'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}>
                            {rx.status}
                          </span>
                        </div>
                        {rx.diagnosis && (
                          <p className="mt-2 text-xs font-semibold text-gray-700">Diagnosis: {rx.diagnosis}</p>
                        )}

                        {/* Medicines summary list */}
                        <div className="mt-3 border-t border-gray-100 pt-3">
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Medicines ({rx.items.length})</span>
                          <div className="space-y-1">
                            {rx.items.map((item, index) => (
                              <div key={index} className="text-xs font-medium text-gray-800 flex justify-between">
                                <span>{item.medicineName} ({item.dosage})</span>
                                <span className="text-gray-400">{item.duration} · Qty: {item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                          <span>Clinician: {entityName(rx.clinicianId)}</span>
                          <div className="flex gap-2 print:hidden">
                            <Link
                              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                              to={`/prescriptions/${rx._id}/print`}
                            >
                              Print Pad
                            </Link>
                            {rx.status === 'Draft' && canWrite(currentUser?.role, 'prescriptions') && (
                              <Link
                                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-50 transition-colors shadow-sm"
                                to={`/prescriptions/${rx._id}/edit`}
                              >
                                Edit
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Appointments Tab */}
            {activeTab === 'appointments' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between print:block">
                  <h2 className="text-base font-bold text-gray-950 flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-gray-400" />
                    Appointment Log
                  </h2>
                  {canWrite(currentUser?.role, 'appointments') && (
                    <button
                      onClick={() => setIsAppointmentModalOpen(true)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Book Visit
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {appointmentsQuery.isLoading ? (
                    <div className="flex justify-center p-8 text-gray-450"><Loader2 className="animate-spin" /></div>
                  ) : (appointmentsQuery.data ?? []).length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-xs text-gray-400 shadow-sm">
                      No appointments booked yet.
                    </div>
                  ) : (
                    (appointmentsQuery.data ?? []).map((appt) => (
                      <div key={appt._id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm hover:border-gray-300 transition-all">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-100">
                              {appt.appointmentType}
                            </span>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900 mt-2">
                              <Clock className="h-3.5 w-3.5 text-gray-400" />
                              <span>{new Date(appt.date).toLocaleDateString()} · {appt.startTime} - {appt.endTime}</span>
                            </div>
                          </div>
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                            appt.status === 'Completed'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : appt.status === 'Cancelled'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {appt.status}
                          </span>
                        </div>
                        {appt.reason && (
                          <p className="mt-2 text-xs font-medium text-gray-650">Reason: {appt.reason}</p>
                        )}
                        {appt.notes && (
                          <p className="mt-2 text-xs text-gray-500 italic">Notes: {appt.notes}</p>
                        )}
                        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                          <span>Clinician: {entityName(appt.clinicianId)}</span>
                          <div className="flex gap-2 print:hidden">
                            <Link
                              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-brand-blue hover:bg-blue-50 transition-colors shadow-sm"
                              to={`/prescriptions/new?patientId=${patient._id}&appointmentId=${appt._id}`}
                            >
                              Create Rx
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Invoices Tab */}
            {activeTab === 'invoices' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between print:block">
                  <h2 className="text-base font-bold text-gray-950 flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-gray-400" />
                    Billing & Invoices
                  </h2>
                  {canWrite(currentUser?.role, 'invoices') && (
                    <button
                      onClick={() => setIsInvoiceModalOpen(true)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors print:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Invoice
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {invoicesQuery.isLoading ? (
                    <div className="flex justify-center p-8 text-gray-450"><Loader2 className="animate-spin" /></div>
                  ) : patientInvoices.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-xs text-gray-400 shadow-sm">
                      No invoices recorded.
                    </div>
                  ) : (
                    patientInvoices.map((inv) => (
                      <div key={inv._id} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm hover:border-gray-300 transition-all">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="text-xs font-bold text-gray-900">{inv.invoiceNo}</span>
                            <div className="text-[10px] font-bold text-gray-400 mt-0.5">
                              Method: {inv.paymentMethod}
                            </div>
                          </div>
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                            inv.paymentStatus === 'Paid'
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : inv.paymentStatus === 'Partial'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}>
                            {inv.paymentStatus}
                          </span>
                        </div>

                        {/* Invoice Summary */}
                        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-b border-gray-100 py-2.5 text-xs my-2.5">
                          <div>
                            <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Total</span>
                            <span className="font-extrabold text-gray-800">{formatTk(inv.total)}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Paid</span>
                            <span className="font-extrabold text-green-700">{formatTk(inv.paidAmount)}</span>
                          </div>
                          <div>
                            <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Due</span>
                            <span className={`font-extrabold ${inv.dueAmount > 0 ? 'text-red-650' : 'text-gray-850'}`}>
                              {formatTk(inv.dueAmount)}
                            </span>
                          </div>
                        </div>

                        {/* Line Items info */}
                        <div className="text-xs font-medium text-gray-500">
                          {inv.lineItems.length} item{inv.lineItems.length !== 1 ? 's' : ''}Row
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* PRINT-ONLY SECTION (Patient Summary Sheet) */}
      <div className="hidden print:block p-8 text-black text-sm bg-white">
        <div className="border-b-2 border-black pb-4 flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold uppercase">Fern Paw DBMS Summary</h1>
            <p className="text-xs mt-1">Fern Paw Demo · Patient Clinical Summary Sheet</p>
          </div>
          <div className="text-right text-xs">
            <p>Date: {new Date().toLocaleDateString()}</p>
            <p>Operator: {currentUser?.name || 'Veterinary Practitioner'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 mt-6 border-b border-gray-300 pb-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Patient Details</h2>
            <table className="w-full text-xs">
              <tbody>
                <tr><td className="font-bold pr-4 py-1">Name:</td><td>{patient.name}</td></tr>
                <tr><td className="font-bold pr-4 py-1">Species / Breed:</td><td>{patient.species} / {patient.breed || 'Unknown'}</td></tr>
                <tr><td className="font-bold pr-4 py-1">Sex:</td><td>{patient.sex}</td></tr>
                <tr><td className="font-bold pr-4 py-1">Age:</td><td>{formatAge(patient.age || '', patient.dateOfBirth)}</td></tr>
                <tr><td className="font-bold pr-4 py-1">Weight:</td><td>{patient.weight ? `${patient.weight} kg` : '-'}</td></tr>
                <tr><td className="font-bold pr-4 py-1">Code:</td><td>{patient.patientCode}</td></tr>
              </tbody>
            </table>
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Owner Details</h2>
            {owner ? (
              <table className="w-full text-xs">
                <tbody>
                  <tr><td className="font-bold pr-4 py-1">Owner Name:</td><td>{owner.name}</td></tr>
                  <tr><td className="font-bold pr-4 py-1">Phone:</td><td>{owner.phone || '-'}</td></tr>
                  <tr><td className="font-bold pr-4 py-1">Email:</td><td>{owner.email || '-'}</td></tr>
                  <tr><td className="font-bold pr-4 py-1">Address:</td><td>{owner.address || '-'}</td></tr>
                </tbody>
              </table>
            ) : (
              <p className="text-xs italic text-gray-400">No owner assigned.</p>
            )}
          </div>
        </div>

        {patient.alerts && patient.alerts.length > 0 && (
          <div className="mt-4 border border-black p-3 bg-gray-50 rounded">
            <span className="font-extrabold text-red-700 text-xs block uppercase mb-1">⚠️ Clinical Alerts / Contraindications:</span>
            <ul className="list-disc pl-5 text-xs text-red-800 font-bold">
              {patient.alerts.map((al, idx) => (
                <li key={idx}>{al}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6">
          <h2 className="text-sm font-bold uppercase border-b border-black pb-1 mb-2">Medical History & Consultations</h2>
          {recordsQuery.isLoading ? (
            <p className="text-xs">Loading records...</p>
          ) : (recordsQuery.data ?? []).length === 0 ? (
            <p className="text-xs italic text-gray-500">No medical records found.</p>
          ) : (
            <div className="space-y-4">
              {(recordsQuery.data ?? []).map((rec) => (
                <div key={rec._id} className="text-xs">
                  <div className="flex justify-between font-bold border-b border-gray-200 pb-0.5">
                    <span>{new Date(rec.visitDate).toLocaleDateString()} · {rec.recordType}</span>
                    <span>Clinician: {entityName(rec.clinicianId)}</span>
                  </div>
                  <p className="mt-1 font-bold text-gray-800">Summary: {rec.summary}</p>
                  {rec.diagnosis && <p className="font-semibold">Diagnosis: {rec.diagnosis}</p>}
                  {rec.notes && <p className="mt-1 text-gray-600 whitespace-pre-wrap">{rec.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 pt-8 border-t border-black flex justify-between items-center text-xs">
          <p>Fern Paw DBMS Summary Printout · End of Document</p>
          <div className="w-48 border-t border-black text-center pt-1 font-bold mt-4">
            Authorized Signature
          </div>
        </div>
      </div>

      {/* ================= MODALS ================= */}

      {/* 1. Add Medical Record Modal */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="text-base font-bold text-gray-900">Add Medical Record</h2>
              <button
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRecordSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5">
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Record Type *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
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
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Visit Date *</span>
                    <input
                      type="date"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={recordForm.visitDate}
                      onChange={(e) => setRecordForm({ ...recordForm, visitDate: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Clinician *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={recordForm.clinicianId}
                      onChange={(e) => setRecordForm({ ...recordForm, clinicianId: e.target.value })}
                      required
                    >
                      <option value="">Select Clinician</option>
                      {clinicians.map((clin) => (
                        <option key={clin._id} value={clin._id}>{clin.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Status *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={recordForm.status}
                      onChange={(e) => setRecordForm({ ...recordForm, status: e.target.value as typeof recordForm.status })}
                    >
                      <option value="Draft">Draft</option>
                      <option value="Final">Final</option>
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Summary (Brief title) *</span>
                  <input
                    type="text"
                    className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="e.g. Annual vaccination booster or ear infection check"
                    value={recordForm.summary}
                    onChange={(e) => setRecordForm({ ...recordForm, summary: e.target.value })}
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Diagnosis</span>
                  <input
                    type="text"
                    className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="e.g. Otitis externa or Healthy canine"
                    value={recordForm.diagnosis}
                    onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Clinical Notes</span>
                  <textarea
                    rows={4}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Detailed symptoms, clinical observations, recommendations..."
                    value={recordForm.notes}
                    onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                  />
                </label>
              </div>

              <div className="sticky bottom-0 flex gap-3 border-t border-gray-250 bg-white p-5">
                <button
                  type="button"
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  onClick={() => setIsRecordModalOpen(false)}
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

      {/* 2. Create Invoice Modal */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="text-base font-bold text-gray-900">Create Invoice</h2>
              <button
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                type="button"
                onClick={() => setIsInvoiceModalOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleInvoiceSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Payment Method *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={invoiceForm.paymentMethod}
                      onChange={(e) => setInvoiceForm({ ...invoiceForm, paymentMethod: e.target.value })}
                    >
                      {paymentMethodsQuery.data?.data && paymentMethodsQuery.data.data.length > 0 ? (
                        paymentMethodsQuery.data.data.map((pm) => (
                          <option key={pm._id} value={pm.name}>{pm.name}</option>
                        ))
                      ) : (
                        <>
                          <option value="Due">Due</option>
                          <option value="Cash">Cash</option>
                          <option value="bKash">bKash</option>
                          <option value="Nagad">Nagad</option>
                          <option value="Rocket">Rocket</option>
                          <option value="Card">Card</option>
                          <option value="Bank Transfer">Bank Transfer</option>
                        </>
                      )}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Line Items *</span>
                  <span className="mb-2 block text-[10px] text-gray-500 leading-normal">
                    Format: Description | Quantity | Unit Price | Type (Product/Service). Enter one item per line.
                  </span>
                  <textarea
                    rows={4}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-mono"
                    value={invoiceForm.lineItemsText}
                    onChange={(e) => {
                      const text = e.target.value;
                      const parsed = text
                        .split(/\r?\n/)
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .map((line) => {
                          const parts = line.split('|').map((part) => part.trim());
                          const qty = Number(parts[1] || 1);
                          const price = Number(parts[2] || 0);
                          return qty * price;
                        });
                      const newSubtotal = parsed.reduce((sum, item) => sum + item, 0);
                      const newDiscount = newSubtotal > 0 ? Number(((newSubtotal * invoiceForm.discountPercent) / 100).toFixed(2)) : 0;
                      setInvoiceForm({ ...invoiceForm, lineItemsText: text, discount: Math.min(newSubtotal, newDiscount) });
                    }}
                    required
                  />
                </label>

                {/* Calculations Details Card */}
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
                  <div className="flex justify-between items-center text-sm font-semibold text-gray-700">
                    <span>Subtotal:</span>
                    <span>৳{invoiceSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label>
                      <span className="mb-1 block text-xs font-semibold text-gray-500">Discount %</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white"
                        value={invoiceForm.discountPercent}
                        onChange={(e) => {
                          const pct = Math.max(0, Math.min(100, Number(e.target.value || 0)));
                          const amt = invoiceSubtotal > 0 ? Number(((invoiceSubtotal * pct) / 100).toFixed(2)) : 0;
                          setInvoiceForm({ ...invoiceForm, discountPercent: pct, discount: amt });
                        }}
                      />
                    </label>
                    <label>
                      <span className="mb-1 block text-xs font-semibold text-gray-500">Discount Amount (৳)</span>
                      <input
                        type="number"
                        min="0"
                        max={invoiceSubtotal}
                        step="any"
                        className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white"
                        value={invoiceForm.discount}
                        onChange={(e) => {
                          const amt = Math.max(0, Math.min(invoiceSubtotal, Number(e.target.value || 0)));
                          const pct = invoiceSubtotal > 0 ? Number(((amt / invoiceSubtotal) * 100).toFixed(2)) : 0;
                          setInvoiceForm({ ...invoiceForm, discountPercent: pct, discount: amt });
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex justify-between items-center text-sm font-bold text-gray-900 border-t border-gray-200 pt-2">
                    <span>Total:</span>
                    <span>৳{invoiceTotal.toFixed(2)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label>
                      <span className="mb-1 block text-xs font-semibold text-gray-500">Paid Amount (৳)</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white"
                        value={invoiceForm.paidAmount}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, paidAmount: Number(e.target.value || 0) })}
                      />
                    </label>
                    <div>
                      <span className="mb-1 block text-xs font-semibold text-gray-500">Due Amount</span>
                      <div className="min-h-10 flex items-center justify-between rounded-lg border border-gray-300 bg-gray-150 px-3 py-1.5 text-sm font-bold text-red-650">
                        ৳{invoiceDueAmount.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-xs font-semibold border-t border-gray-200 pt-2">
                    <span className="text-gray-500">Payment Status:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      invoicePaymentStatus === 'Paid' ? 'bg-green-100 text-green-800' :
                      invoicePaymentStatus === 'Partial' ? 'bg-amber-100 text-amber-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {invoicePaymentStatus}
                    </span>
                  </div>
                </div>
              </div>

              <div className="sticky bottom-0 flex gap-3 border-t border-gray-250 bg-white p-5">
                <button
                  type="button"
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  onClick={() => setIsInvoiceModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createInvoiceMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createInvoiceMutation.isPending ? 'Creating...' : 'Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Book Appointment Modal */}
      {isAppointmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="text-base font-bold text-gray-900">Book Appointment</h2>
              <button
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                type="button"
                onClick={() => setIsAppointmentModalOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAppointmentSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5">
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Date *</span>
                    <input
                      type="date"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={appointmentForm.date}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, date: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Appointment Type *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={appointmentForm.appointmentType}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, appointmentType: e.target.value })}
                    >
                      {appointmentTypesQuery.data?.data && appointmentTypesQuery.data.data.length > 0 ? (
                        appointmentTypesQuery.data.data.map((type) => (
                          <option key={type._id} value={type.name}>{type.name}</option>
                        ))
                      ) : (
                        <>
                          <option value="General Consultation">General Consultation</option>
                          <option value="Vaccination">Vaccination</option>
                          <option value="Follow-up">Follow-up</option>
                          <option value="Surgery">Surgery</option>
                        </>
                      )}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Start Time *</span>
                    <input
                      type="time"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={appointmentForm.startTime}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, startTime: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">End Time *</span>
                    <input
                      type="time"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={appointmentForm.endTime}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, endTime: e.target.value })}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Clinician *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={appointmentForm.clinicianId}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, clinicianId: e.target.value })}
                      required
                    >
                      <option value="">Select Clinician</option>
                      {clinicians.map((clin) => (
                        <option key={clin._id} value={clin._id}>{clin.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Status *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={appointmentForm.status}
                      onChange={(e) => setAppointmentForm({ ...appointmentForm, status: e.target.value as typeof appointmentForm.status })}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Reason</span>
                  <input
                    type="text"
                    className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="e.g. Periodic vaccination or checkup"
                    value={appointmentForm.reason}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, reason: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Notes</span>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Additional details..."
                    value={appointmentForm.notes}
                    onChange={(e) => setAppointmentForm({ ...appointmentForm, notes: e.target.value })}
                  />
                </label>
              </div>

              <div className="sticky bottom-0 flex gap-3 border-t border-gray-250 bg-white p-5">
                <button
                  type="button"
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  onClick={() => setIsAppointmentModalOpen(false)}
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

      {/* 4. Add Clinic Visit Modal */}
      {isVisitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h2 className="text-base font-bold text-gray-900">Add Clinic Visit</h2>
              <button
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                type="button"
                onClick={() => setIsVisitModalOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleVisitSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="space-y-4 overflow-auto p-5">
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Visit Date *</span>
                    <input
                      type="date"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={visitForm.visitDate}
                      onChange={(e) => setVisitForm({ ...visitForm, visitDate: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Clinician *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={visitForm.clinicianId}
                      onChange={(e) => setVisitForm({ ...visitForm, clinicianId: e.target.value })}
                      required
                    >
                      <option value="">Select Clinician</option>
                      {clinicians.map((clin) => (
                        <option key={clin._id} value={clin._id}>{clin.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Status *</span>
                    <select
                      className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                      value={visitForm.status}
                      onChange={(e) => setVisitForm({ ...visitForm, status: e.target.value as typeof visitForm.status })}
                    >
                      <option value="Open">Open</option>
                      <option value="Completed">Completed</option>
                      <option value="Follow-up Needed">Follow-up Needed</option>
                    </select>
                  </label>
                  {visitForm.status === 'Follow-up Needed' && (
                    <label>
                      <span className="mb-1.5 block text-xs font-bold text-gray-700">Follow-up Date *</span>
                      <input
                        type="date"
                        className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                        value={visitForm.followUpDate}
                        onChange={(e) => setVisitForm({ ...visitForm, followUpDate: e.target.value })}
                        required
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Weight (kg)</span>
                    <input
                      type="number"
                      step="any"
                      placeholder="e.g. 10.5"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={visitForm.weightAtVisit}
                      onChange={(e) => setVisitForm({ ...visitForm, weightAtVisit: e.target.value })}
                    />
                  </label>
                  <label>
                    <span className="mb-1.5 block text-xs font-bold text-gray-700">Temperature (°F)</span>
                    <input
                      type="text"
                      placeholder="e.g. 101.5"
                      className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                      value={visitForm.temperature}
                      onChange={(e) => setVisitForm({ ...visitForm, temperature: e.target.value })}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Reason for Visit *</span>
                  <input
                    type="text"
                    className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="e.g. Vomiting, skin allergy, routine checkup"
                    value={visitForm.reason}
                    onChange={(e) => setVisitForm({ ...visitForm, reason: e.target.value })}
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Symptoms</span>
                  <textarea
                    rows={2}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Describe symptoms observed by owner or clinician..."
                    value={visitForm.symptoms}
                    onChange={(e) => setVisitForm({ ...visitForm, symptoms: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Diagnosis</span>
                  <input
                    type="text"
                    className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Clinical diagnosis..."
                    value={visitForm.diagnosis}
                    onChange={(e) => setVisitForm({ ...visitForm, diagnosis: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Treatment Summary</span>
                  <textarea
                    rows={2}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Summary of treatments administered..."
                    value={visitForm.treatmentSummary}
                    onChange={(e) => setVisitForm({ ...visitForm, treatmentSummary: e.target.value })}
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-gray-700">Clinical Notes</span>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    placeholder="Additional clinical notes..."
                    value={visitForm.notes}
                    onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                  />
                </label>
              </div>

              <div className="sticky bottom-0 flex gap-3 border-t border-gray-250 bg-white p-5">
                <button
                  type="button"
                  className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  onClick={() => setIsVisitModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createVisitMutation.isPending}
                  className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {createVisitMutation.isPending ? 'Saving...' : 'Save Visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Visit Details Viewer Modal */}
      {selectedVisit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-950/50 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
          <div className="flex h-[92vh] w-full flex-col bg-white shadow-2xl rounded-t-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl overflow-hidden border border-gray-100">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Visit Details: {selectedVisit.visitNo}
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-0.5">
                  Date: {new Date(selectedVisit.visitDate).toLocaleDateString()}
                </p>
              </div>
              <button
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                type="button"
                onClick={() => setSelectedVisit(null)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-auto p-5">
              <div className="flex justify-between items-center bg-gray-50 rounded-xl p-3 border border-gray-150 text-xs">
                <div>
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Status</span>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase mt-1 border ${
                    selectedVisit.status === 'Completed'
                      ? 'bg-green-50 text-green-700 border-green-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {selectedVisit.status}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Clinician</span>
                  <span className="font-bold text-gray-800 text-xs mt-1 block">
                    {entityName(selectedVisit.clinicianId)}
                  </span>
                </div>
                {(selectedVisit.weightAtVisit !== undefined && selectedVisit.weightAtVisit !== null) && (
                  <div>
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Weight</span>
                    <span className="font-bold text-gray-800 text-xs mt-1 block">
                      {selectedVisit.weightAtVisit} kg
                    </span>
                  </div>
                )}
                {selectedVisit.temperature && (
                  <div>
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">Temperature</span>
                    <span className="font-bold text-gray-800 text-xs mt-1 block">
                      {selectedVisit.temperature}
                    </span>
                  </div>
                )}
              </div>

              {selectedVisit.status === 'Follow-up Needed' && selectedVisit.followUpDate && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 font-semibold">
                  ⚠️ Follow-up scheduled for: {new Date(selectedVisit.followUpDate).toLocaleDateString()}
                </div>
              )}

              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Reason for Visit</span>
                <div className="text-sm font-semibold text-gray-900 bg-gray-50 p-3 rounded-lg border border-gray-100">
                  {selectedVisit.reason}
                </div>
              </div>

              {selectedVisit.symptoms && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Symptoms</span>
                  <div className="text-xs text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100 whitespace-pre-wrap leading-relaxed">
                    {selectedVisit.symptoms}
                  </div>
                </div>
              )}

              {selectedVisit.diagnosis && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Diagnosis</span>
                  <div className="text-xs text-gray-800 bg-blue-50/50 p-3 rounded-lg border border-blue-100/50 font-semibold">
                    {selectedVisit.diagnosis}
                  </div>
                </div>
              )}

              {selectedVisit.treatmentSummary && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Treatment Summary</span>
                  <div className="text-xs text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100 whitespace-pre-wrap leading-relaxed">
                    {selectedVisit.treatmentSummary}
                  </div>
                </div>
              )}

              {selectedVisit.notes && (
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Clinical Notes</span>
                  <div className="text-xs text-gray-650 bg-gray-50 p-3 rounded-lg border border-gray-100 whitespace-pre-wrap leading-relaxed">
                    {selectedVisit.notes}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 flex gap-3 border-t border-gray-250 bg-white p-5">
              <button
                type="button"
                className="min-h-11 flex-1 bg-gray-100 text-sm font-semibold text-gray-700 hover:bg-gray-250 border border-gray-300 rounded-lg"
                onClick={() => setSelectedVisit(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
