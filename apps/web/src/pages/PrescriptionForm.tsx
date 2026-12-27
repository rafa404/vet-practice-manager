import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Eye, Loader2, Plus, Save, Send, Trash2, Wand2 } from 'lucide-react';
import { z } from 'zod';
import { createItem, getItem, getList, updateItem } from '../api';
import type { Appointment, ClinicSettings, Customer, MedicalRecord, Patient, Prescription, PrescriptionTemplate, Product, User } from '../types';
import { entityId, formatTk } from '../types';

const itemSchema = z.object({
  productId: z.string().optional(),
  medicineName: z.string().min(1, 'Medicine is required'),
  strength: z.string().optional(),
  dosage: z.string().min(1, 'Dosage is required'),
  route: z.string().optional(),
  frequency: z.string().min(1, 'Frequency is required'),
  duration: z.string().min(1, 'Duration is required'),
  quantity: z.coerce.number<number>().min(0),
  instructions: z.string().optional(),
});

const prescriptionSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  patientId: z.string().min(1, 'Patient is required'),
  clinicianId: z.string().min(1, 'Clinician is required'),
  appointmentId: z.string().optional(),
  medicalRecordId: z.string().optional(),
  diagnosis: z.string().optional(),
  clinicalNotes: z.string().optional(),
  items: z.array(itemSchema).min(1),
  generalInstructions: z.string().optional(),
  followUpDate: z.string().optional(),
  status: z.enum(['Draft', 'Issued', 'Cancelled']),
});

type PrescriptionFormValues = z.infer<typeof prescriptionSchema>;

const emptyItem = {
  productId: '',
  medicineName: '',
  strength: '',
  dosage: '',
  route: 'Oral',
  frequency: '',
  duration: '',
  quantity: 1,
  instructions: '',
};

const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query);
    const updateMatches = () => setMatches(media.matches);
    updateMatches();
    media.addEventListener('change', updateMatches);
    return () => media.removeEventListener('change', updateMatches);
  }, [query]);

  return matches;
};

export function PrescriptionForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = Boolean(id);
  const isDesktopMedicineLayout = useMediaQuery('(min-width: 1280px)');
  const initialPatientId = searchParams.get('patientId') ?? '';
  const initialAppointmentId = searchParams.get('appointmentId') ?? '';
  const initialMedicalRecordId = searchParams.get('medicalRecordId') ?? '';

  const patientsQuery = useQuery({ queryKey: ['patients-prescription-options'], queryFn: () => getList<Patient>('/patients', { limit: 100 }) });
  const customersQuery = useQuery({ queryKey: ['customers-prescription-options'], queryFn: () => getList<Customer>('/customers', { limit: 100 }) });
  const usersQuery = useQuery({ queryKey: ['users-prescription-options'], queryFn: () => getList<User>('/users', { limit: 100 }) });
  const productsQuery = useQuery({ queryKey: ['products-prescription-options'], queryFn: () => getList<Product>('/products', { limit: 100 }) });
  const templatesQuery = useQuery({ queryKey: ['prescription-template-options'], queryFn: () => getList<PrescriptionTemplate>('/prescription-templates', { limit: 100, status: 'active' }) });
  const settingsQuery = useQuery({ queryKey: ['settings-profile'], queryFn: () => getItem<ClinicSettings>('/settings/profile') });
  const prescriptionQuery = useQuery({ queryKey: ['prescription', id], queryFn: () => getItem<Prescription>(`/prescriptions/${id}`), enabled: isEditing });
  const appointmentQuery = useQuery({ queryKey: ['prescription-source-appointment', initialAppointmentId], queryFn: () => getItem<Appointment>(`/appointments/${initialAppointmentId}`), enabled: Boolean(initialAppointmentId) && !isEditing });
  const medicalRecordQuery = useQuery({ queryKey: ['prescription-source-record', initialMedicalRecordId], queryFn: () => getItem<MedicalRecord>(`/medical-records/${initialMedicalRecordId}`), enabled: Boolean(initialMedicalRecordId) && !isEditing });

  const form = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      customerId: '',
      patientId: initialPatientId,
      clinicianId: '',
      appointmentId: initialAppointmentId,
      medicalRecordId: initialMedicalRecordId,
      diagnosis: '',
      clinicalNotes: '',
      items: [emptyItem],
      generalInstructions: '',
      followUpDate: '',
      status: 'Draft',
    },
  });

  const itemArray = useFieldArray({ control: form.control, name: 'items' });
  const selectedPatientId = useWatch({control:form.control,name:'patientId'});
  const watchedValues = useWatch({control:form.control});

  useEffect(() => {
    const patient = (patientsQuery.data?.data ?? []).find((candidate) => candidate._id === selectedPatientId);
    if (patient) {
      form.setValue('customerId', entityId(patient.customerId), { shouldValidate: true });
    }
  }, [form, patientsQuery.data?.data, selectedPatientId]);

  useEffect(() => {
    const appointment = appointmentQuery.data;
    if (!appointment) return;
    form.setValue('appointmentId', appointment._id);
    form.setValue('patientId', entityId(appointment.patientId), { shouldValidate: true });
    form.setValue('customerId', entityId(appointment.customerId), { shouldValidate: true });
    form.setValue('clinicianId', entityId(appointment.clinicianId), { shouldValidate: true });
  }, [appointmentQuery.data, form]);

  useEffect(() => {
    const record = medicalRecordQuery.data;
    if (!record) return;
    form.setValue('medicalRecordId', record._id);
    form.setValue('patientId', entityId(record.patientId), { shouldValidate: true });
    form.setValue('customerId', entityId(record.customerId), { shouldValidate: true });
    form.setValue('clinicianId', entityId(record.clinicianId), { shouldValidate: true });
    if (record.diagnosis) {
      form.setValue('diagnosis', record.diagnosis, { shouldValidate: true });
    }
    if (record.notes) {
      form.setValue('clinicalNotes', record.notes);
    }
  }, [form, medicalRecordQuery.data]);

  useEffect(() => {
    const prescription = prescriptionQuery.data;
    if (!prescription) return;
    form.reset({
      customerId: entityId(prescription.customerId),
      patientId: entityId(prescription.patientId),
      clinicianId: entityId(prescription.clinicianId),
      appointmentId: prescription.appointmentId ?? '',
      medicalRecordId: prescription.medicalRecordId ?? '',
      diagnosis: prescription.diagnosis ?? '',
      clinicalNotes: prescription.clinicalNotes ?? '',
      items: prescription.items.length ? prescription.items : [emptyItem],
      generalInstructions: prescription.generalInstructions ?? '',
      followUpDate: prescription.followUpDate ? prescription.followUpDate.slice(0, 10) : '',
      status: prescription.status,
    });
  }, [form, prescriptionQuery.data]);

  const normalizeValues = (values: PrescriptionFormValues) => ({
    ...values,
    appointmentId: values.appointmentId || undefined,
    medicalRecordId: values.medicalRecordId || undefined,
    followUpDate: values.followUpDate || undefined,
    items: values.items.map((item) => ({
      ...item,
      productId: item.productId || undefined,
      route: item.route || undefined,
      strength: item.strength || undefined,
      instructions: item.instructions || undefined,
    })),
  });

  const saveMutation = useMutation({
    mutationFn: (values: PrescriptionFormValues) => {
      const payload = normalizeValues(values);
      return isEditing ? updateItem<Prescription>(`/prescriptions/${id}`, payload) : createItem<Prescription>('/prescriptions', payload);
    },
    onSuccess: (prescription) => {
      toast.success(prescription.status === 'Issued' ? 'Prescription issued' : 'Prescription saved');
      void queryClient.invalidateQueries({ queryKey: ['prescriptions'] });
      navigate(`/prescriptions/${prescription._id}/print`);
    },
  });

  const submit = (status: 'Draft' | 'Issued') => {
    void form.handleSubmit((values) => saveMutation.mutate({ ...values, status }))();
  };

  const getProductPrice = (productId?: string) => {
    if (!productId) return 0;
    const product = (productsQuery.data?.data ?? []).find((p) => p._id === productId);
    if (!product) return 0;
    return product.fixedPrice || product.unitPrice || 0;
  };

  const onProductChange = (index: number, productId: string) => {
    const product = (productsQuery.data?.data ?? []).find((candidate) => candidate._id === productId);
    if (!product) return;
    const currentMedicineName = form.getValues(`items.${index}.medicineName`);
    if (!currentMedicineName) {
      form.setValue(`items.${index}.medicineName`, product.name, { shouldValidate: true });
    }
  };

  const applyTemplate = (templateId: string) => {
    const template = (templatesQuery.data?.data ?? []).find((candidate) => candidate._id === templateId);
    if (!template) return;
    form.setValue('diagnosis', template.diagnosis ?? '', { shouldValidate: true });
    form.setValue(
      'items',
      template.medicineItems.length
        ? template.medicineItems.map((item) => ({ ...emptyItem, ...item, productId: item.productId ?? '' }))
        : [emptyItem],
      { shouldValidate: true },
    );
    form.setValue('generalInstructions', template.generalInstructions ?? '');
    if (template.followUpDays > 0) {
      const followUp = new Date();
      followUp.setDate(followUp.getDate() + template.followUpDays);
      form.setValue('followUpDate', followUp.toISOString().slice(0, 10));
    }
    toast.success('Prescription template applied');
  };

  if (prescriptionQuery.isLoading) {
    return (
      <div className="flex h-full items-center justify-center gap-3 text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
        Loading prescription
      </div>
    );
  }

  const selectedPatient = (patientsQuery.data?.data ?? []).find((patient) => patient._id === watchedValues.patientId);
  const selectedCustomer = (customersQuery.data?.data ?? []).find((customer) => customer._id === watchedValues.customerId);
  const selectedClinician = (usersQuery.data?.data ?? []).find((user) => user._id === watchedValues.clinicianId);

  const subtotal = watchedValues.items?.reduce((acc, item) => {
    return acc + (getProductPrice(item.productId) * (item.quantity ?? 0));
  }, 0) ?? 0;

  return (
    <div className="flex w-full max-w-full flex-col overflow-x-hidden bg-gray-50">
      {/* Top Navbar */}
      <div className="border-b border-gray-200 bg-white px-4 py-4 sm:px-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:underline" to="/prescriptions">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to prescriptions
            </Link>
            <h1 className="text-xl font-bold text-gray-900">{isEditing ? 'Edit Prescription' : 'Create Prescription'}</h1>
            <p className="text-xs text-gray-500">Training form only. No medical advice or dispensing.</p>
          </div>
          <div className="hidden gap-2 sm:flex">
            {isEditing && (
              <Link
                to={`/prescriptions/${id}/print`}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
              >
                <Eye className="h-4 w-4 text-gray-500" />
                Print Rx
              </Link>
            )}
            <button
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
              onClick={() => submit('Draft')}
              type="button"
              disabled={saveMutation.isPending}
            >
              <Save className="h-4 w-4" />
              Save Draft
            </button>
            <button
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-sm"
              onClick={() => submit('Issued')}
              type="button"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Issue Rx
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <form onSubmit={(e) => e.preventDefault()} className="grid w-full max-w-full min-w-0 flex-1 gap-6 p-4 pb-28 sm:p-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6 min-w-0">

          {/* Patient/Owner and Clinic/Clinician Info cards */}
          <div className="grid gap-6 md:grid-cols-2">
            {selectedPatient && (
              <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4 shadow-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-800">Linked Patient Info</h3>
                <div className="mt-2 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-gray-500 block font-medium">Patient Name</span>
                    <span className="font-semibold text-gray-900">{selectedPatient.name}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block font-medium">Species & Breed</span>
                    <span className="font-semibold text-gray-900">{selectedPatient.species} · {selectedPatient.breed || 'Unknown'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block font-medium">Age & Weight</span>
                    <span className="font-semibold text-gray-900">{selectedPatient.age || 'N/A'} · {selectedPatient.weight ? `${selectedPatient.weight} kg` : 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block font-medium">Customer / Owner</span>
                    <span className="font-semibold text-gray-900">{selectedCustomer?.name || 'N/A'}</span>
                  </div>
                </div>
                {selectedPatient.alerts && selectedPatient.alerts.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-blue-100 pt-2">
                    {selectedPatient.alerts.map((alert, idx) => (
                      <span key={idx} className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
                        Alert: {alert}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-4 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800">Clinic & Clinician Info</h3>
              <div className="mt-2 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-gray-500 block font-medium">Clinic Name</span>
                  <span className="font-semibold text-gray-900">{settingsQuery.data?.clinicName || settingsQuery.data?.practiceName || 'Fern Paw Demo'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block font-medium">Clinic Phone</span>
                  <span className="font-semibold text-gray-900">{settingsQuery.data?.phone || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block font-medium">Duty Clinician</span>
                  <span className="font-semibold text-gray-900">{selectedClinician?.name || 'Not Selected'}</span>
                </div>
                <div>
                  <span className="text-gray-500 block font-medium">Clinic Address</span>
                  <span className="font-semibold text-gray-900 text-ellipsis overflow-hidden whitespace-nowrap block" title={settingsQuery.data?.address || 'N/A'}>
                    {settingsQuery.data?.address || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: Template & Clinician Selector */}
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-900 uppercase tracking-wider">Practice & Template</h2>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="md:col-span-3">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                  <Wand2 className="h-3.5 w-3.5 text-brand-blue" />
                  Prescription Template
                </span>
                <select className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" defaultValue="" onChange={(event) => applyTemplate(event.target.value)}>
                  <option value="">Select a template to auto-fill items and instructions</option>
                  {(templatesQuery.data?.data ?? []).map((template) => <option key={template._id} value={template._id}>{template.templateName}</option>)}
                </select>
              </label>

              <label>
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">Patient *</span>
                <select className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" {...form.register('patientId')}>
                  <option value="">Select patient</option>
                  {(patientsQuery.data?.data ?? []).map((patient) => <option key={patient._id} value={patient._id}>{patient.name}</option>)}
                </select>
                {form.formState.errors.patientId && <p className="mt-1 text-xs text-red-600">{form.formState.errors.patientId.message}</p>}
              </label>

              <label>
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">Customer *</span>
                <select className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" {...form.register('customerId')}>
                  <option value="">Select owner</option>
                  {(customersQuery.data?.data ?? []).map((customer) => <option key={customer._id} value={customer._id}>{customer.name}</option>)}
                </select>
                {form.formState.errors.customerId && <p className="mt-1 text-xs text-red-600">{form.formState.errors.customerId.message}</p>}
              </label>

              <label>
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">Clinician *</span>
                <select className="min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" {...form.register('clinicianId')}>
                  <option value="">Select clinician</option>
                  {(usersQuery.data?.data ?? []).filter((user) => user.role === 'Clinician' || user.role === 'Admin').map((user) => <option key={user._id} value={user._id}>{user.name}</option>)}
                </select>
                {form.formState.errors.clinicianId && <p className="mt-1 text-xs text-red-600">{form.formState.errors.clinicianId.message}</p>}
              </label>
            </div>
          </section>

          {/* Section 2: Diagnosis & Notes */}
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-900 uppercase tracking-wider">Diagnosis & Notes</h2>
            <div className="grid gap-4">
              <label>
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">Diagnosis</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 text-sm shadow-sm" placeholder="e.g. Acute Gastritis, Flea Infestation" {...form.register('diagnosis')} />
              </label>
              <label>
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">Clinical Notes</span>
                <textarea rows={3} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm" placeholder="Internal notes, vitals, examination findings..." {...form.register('clinicalNotes')} />
              </label>
            </div>
          </section>

          {/* Section 3: Medicine Items */}
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Medicine / Service Items</h2>
                <p className="text-xs text-gray-500">Provide medicine description, dosage rate, and link optional inventory catalog products.</p>
              </div>
              <button
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                type="button"
                onClick={() => itemArray.append(emptyItem)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Medicine
              </button>
            </div>

            {isDesktopMedicineLayout ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs font-bold uppercase tracking-wider text-gray-500">
                    <th className="pb-2 pr-2">Link Product</th>
                    <th className="pb-2 pr-2">Medicine *</th>
                    <th className="pb-2 pr-2">Strength</th>
                    <th className="pb-2 pr-2">Dosage *</th>
                    <th className="pb-2 pr-2">Route</th>
                    <th className="pb-2 pr-2">Frequency *</th>
                    <th className="pb-2 pr-2">Duration *</th>
                    <th className="pb-2 pr-2 w-16">Qty</th>
                    <th className="pb-2 pr-2">Instructions</th>
                    <th className="pb-2 pr-2 w-28 text-right">Price</th>
                    <th className="pb-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {itemArray.fields.map((field, index) => {
                    const productId = watchedValues.items?.[index]?.productId;
                    const qty = watchedValues.items?.[index]?.quantity ?? 0;
                    const unitPrice = getProductPrice(productId);
                    const totalPrice = unitPrice * qty;
                    return (
                      <tr key={field.id} className="align-top">
                        <td className="py-2 pr-2">
                          <select
                            className="min-h-10 w-full rounded-md border border-gray-300 bg-white px-2 text-xs"
                            {...form.register(`items.${index}.productId`, { onChange: (event) => onProductChange(index, event.target.value) })}
                          >
                            <option value="">Linked catalog product (Optional)</option>
                            {(productsQuery.data?.data ?? []).map((product) => (
                              <option key={product._id} value={product._id}>
                                {product.name} ({product.category} · ৳{product.fixedPrice || product.unitPrice})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Medicine" {...form.register(`items.${index}.medicineName`)} />
                          {form.formState.errors.items?.[index]?.medicineName && <p className="mt-0.5 text-[10px] text-red-600">{form.formState.errors.items[index]?.medicineName?.message}</p>}
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Strength" {...form.register(`items.${index}.strength`)} />
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Dosage" {...form.register(`items.${index}.dosage`)} />
                          {form.formState.errors.items?.[index]?.dosage && <p className="mt-0.5 text-[10px] text-red-600">{form.formState.errors.items[index]?.dosage?.message}</p>}
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Route" {...form.register(`items.${index}.route`)} />
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Frequency" {...form.register(`items.${index}.frequency`)} />
                          {form.formState.errors.items?.[index]?.frequency && <p className="mt-0.5 text-[10px] text-red-600">{form.formState.errors.items[index]?.frequency?.message}</p>}
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Duration" {...form.register(`items.${index}.duration`)} />
                          {form.formState.errors.items?.[index]?.duration && <p className="mt-0.5 text-[10px] text-red-600">{form.formState.errors.items[index]?.duration?.message}</p>}
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" type="number" {...form.register(`items.${index}.quantity`)} />
                        </td>
                        <td className="py-2 pr-2">
                          <input className="min-h-10 w-full rounded-md border border-gray-300 px-2 text-xs" placeholder="Instructions" {...form.register(`items.${index}.instructions`)} />
                        </td>
                        <td className="py-2 pr-2 text-right text-xs">
                          {productId ? (
                            <div className="flex flex-col justify-end">
                              <span className="font-medium text-gray-700">{formatTk(unitPrice)} ea</span>
                              <span className="text-[10px] text-gray-500 font-semibold">{formatTk(totalPrice)} total</span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">No cost</span>
                          )}
                        </td>
                        <td className="py-2 text-right">
                          <button className="rounded p-1.5 text-red-600 hover:bg-red-50" type="button" onClick={() => itemArray.remove(index)} aria-label="Remove item">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            ) : (
            <div className="space-y-4">
              {itemArray.fields.map((field, index) => {
                const productId = watchedValues.items?.[index]?.productId;
                const qty = watchedValues.items?.[index]?.quantity ?? 0;
                const unitPrice = getProductPrice(productId);
                const totalPrice = unitPrice * qty;
                return (
                  <div key={field.id} className="relative min-w-0 rounded-lg border border-gray-200 bg-gray-50 p-4 pt-10">
                    <div className="absolute right-2 top-2">
                      <button className="flex items-center gap-1 rounded bg-white border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 shadow-sm" type="button" onClick={() => itemArray.remove(index)}>
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Link Product</span>
                        <select
                          className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm"
                          {...form.register(`items.${index}.productId`, { onChange: (event) => onProductChange(index, event.target.value) })}
                        >
                          <option value="">Linked catalog product (Optional)</option>
                          {(productsQuery.data?.data ?? []).map((product) => (
                            <option key={product._id} value={product._id}>
                              {product.name} (৳{product.fixedPrice || product.unitPrice})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Medicine Name *</span>
                        <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="Sample item" {...form.register(`items.${index}.medicineName`)} />
                        {form.formState.errors.items?.[index]?.medicineName && <p className="mt-0.5 text-xs text-red-600">{form.formState.errors.items[index]?.medicineName?.message}</p>}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Strength</span>
                          <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="Sample strength" {...form.register(`items.${index}.strength`)} />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Dosage *</span>
                          <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="Demo only" {...form.register(`items.${index}.dosage`)} />
                          {form.formState.errors.items?.[index]?.dosage && <p className="mt-0.5 text-xs text-red-600">{form.formState.errors.items[index]?.dosage?.message}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Route</span>
                          <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="e.g. Oral" {...form.register(`items.${index}.route`)} />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Frequency *</span>
                          <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="Example only" {...form.register(`items.${index}.frequency`)} />
                          {form.formState.errors.items?.[index]?.frequency && <p className="mt-0.5 text-xs text-red-600">{form.formState.errors.items[index]?.frequency?.message}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Duration *</span>
                          <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="Example only" {...form.register(`items.${index}.duration`)} />
                          {form.formState.errors.items?.[index]?.duration && <p className="mt-0.5 text-xs text-red-600">{form.formState.errors.items[index]?.duration?.message}</p>}
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Quantity</span>
                          <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" type="number" {...form.register(`items.${index}.quantity`)} />
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Instructions</span>
                        <input className="mt-1 min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-sm shadow-sm" placeholder="e.g. Give after food" {...form.register(`items.${index}.instructions`)} />
                      </div>

                      {productId && (
                        <div className="rounded border border-gray-200 bg-white p-2.5 flex justify-between items-center text-xs shadow-sm">
                          <span className="text-gray-500 font-medium">Estimated Pricing:</span>
                          <span className="font-semibold text-gray-800">
                            {formatTk(unitPrice)} × {qty} = {formatTk(totalPrice)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            )}

            {form.formState.errors.items && !Array.isArray(form.formState.errors.items) && (
              <p className="mt-3 text-xs text-red-600 font-semibold">{form.formState.errors.items.message || 'At least one medicine item is required'}</p>
            )}
          </section>

          {/* Section 4: Follow-up & Instructions */}
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-900 uppercase tracking-wider">Follow-up & General Instructions</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label>
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">Follow-up Date</span>
                <input className="min-h-11 w-full rounded-md border border-gray-300 px-3 text-sm shadow-sm" type="date" {...form.register('followUpDate')} />
              </label>
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-gray-700">General Instructions</span>
                <textarea rows={3} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm" placeholder="e.g. Provide fresh water, rest, return if condition worsens..." {...form.register('generalInstructions')} />
              </label>
            </div>
          </section>
        </div>

        {/* Desktop Sticky Right Preview Column */}
        <aside className="hidden xl:block">
          <div className="sticky top-6 rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-150 bg-gray-50 px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <Eye className="h-4 w-4 text-gray-500" />
                Live Preview (A4 paper layout)
              </h3>
            </div>
            <div className="p-5 max-h-[calc(100vh-16rem)] overflow-y-auto bg-gray-100/50">
              <div className="bg-white p-6 shadow-sm border border-gray-200 text-xs space-y-4">
                {/* Header */}
                <div className="border-b border-gray-300 pb-3 text-center">
                  <h4 className="font-bold text-gray-900 text-sm">
                    {settingsQuery.data?.clinicName || settingsQuery.data?.practiceName || 'Fern Paw Demo'}
                  </h4>
                  <p className="text-[10px] text-gray-500">
                    {settingsQuery.data?.phone ? `Phone: ${settingsQuery.data.phone}` : 'Veterinary Prescription Draft'}
                  </p>
                </div>

                {/* Patient/Owner */}
                <div className="grid grid-cols-2 gap-2 text-[10px] border-b border-gray-150 pb-2">
                  <div>
                    <span className="text-gray-500 block">Patient</span>
                    <span className="font-semibold text-gray-800">{selectedPatient?.name || '-'}</span>
                    {selectedPatient && <span className="block text-gray-500">{selectedPatient.species} · {selectedPatient.breed || '-'}</span>}
                  </div>
                  <div>
                    <span className="text-gray-500 block">Owner</span>
                    <span className="font-semibold text-gray-800">{selectedCustomer?.name || '-'}</span>
                  </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-2 text-[10px] border-b border-gray-150 pb-2">
                  <div>
                    <span className="text-gray-500 block">Diagnosis</span>
                    <span className="font-semibold text-gray-800">{watchedValues.diagnosis || '-'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Clinician</span>
                    <span className="font-semibold text-gray-800">{selectedClinician?.name || '-'}</span>
                  </div>
                </div>

                {/* Medicines List */}
                <div>
                  <span className="text-gray-500 block text-[10px] font-bold uppercase mb-1">Medicines</span>
                  {watchedValues.items && watchedValues.items.length > 0 && watchedValues.items[0].medicineName ? (
                    <ul className="space-y-1.5 divide-y divide-gray-100">
                      {watchedValues.items.map((item, idx) => (
                        <li key={idx} className="pt-1.5 text-[10px]">
                          <div className="flex justify-between font-semibold text-gray-800">
                            <span>{idx + 1}. {item.medicineName} {item.strength ? `(${item.strength})` : ''}</span>
                            <span>Qty: {item.quantity}</span>
                          </div>
                          <div className="text-gray-500 mt-0.5">
                            {item.dosage} · {item.route || 'Oral'} · {item.frequency} · {item.duration}
                          </div>
                          {item.instructions && <div className="text-gray-400 italic">Instructions: {item.instructions}</div>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-gray-400 italic">No medicine items added yet.</span>
                  )}
                </div>

                {/* Instructions */}
                {watchedValues.generalInstructions && (
                  <div className="border-t border-gray-100 pt-2 text-[10px]">
                    <span className="text-gray-500 block font-bold">General Instructions</span>
                    <span className="text-gray-700">{watchedValues.generalInstructions}</span>
                  </div>
                )}

                {/* Follow up */}
                {watchedValues.followUpDate && (
                  <div className="border-t border-gray-100 pt-2 text-[10px]">
                    <span className="text-gray-500 block font-bold">Follow-up Date</span>
                    <span className="text-gray-700">{new Date(watchedValues.followUpDate).toLocaleDateString()}</span>
                  </div>
                )}

                {/* Estimated Cost Subtotal */}
                {subtotal > 0 && (
                  <div className="border-t border-gray-200 pt-3 text-[10px] flex justify-between items-center font-bold text-gray-850">
                    <span className="text-gray-600">Est. Medicines Cost:</span>
                    <span className="text-brand-blue font-bold">{formatTk(subtotal)}</span>
                  </div>
                )}

                <div className="border-t border-gray-250 pt-8 text-center text-[9px] text-gray-400 italic">
                  Draft prescription - issue to finalize and print.
                </div>
              </div>
            </div>
          </div>
        </aside>
      </form>

      {/* Sticky Bottom Actions on Mobile */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex flex-col gap-2 border-t border-gray-200 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-lg sm:hidden">
        <div className="flex gap-2">
          {isEditing && (
            <Link
              to={`/prescriptions/${id}/print`}
              className="flex-1 min-h-11 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Eye className="h-4 w-4 text-gray-500" />
              Print Rx
            </Link>
          )}
          <button
            className="flex-1 min-h-11 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
            onClick={() => submit('Draft')}
            type="button"
            disabled={saveMutation.isPending}
          >
            Save Draft
          </button>
        </div>
        <button
          className="w-full min-h-11 rounded-lg bg-brand-blue text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-1.5"
          onClick={() => submit('Issued')}
          type="button"
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Issue Prescription (Finalize & Print)
        </button>
      </div>
    </div>
  );
}
