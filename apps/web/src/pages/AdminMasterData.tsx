import { useState } from 'react';
import { ClipboardList, FlaskConical, PawPrint, Pill, Scissors, Settings2, WalletCards } from 'lucide-react';
import { z } from 'zod';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { AppointmentType, LabTest, PaymentMethod, PrescriptionItem, PrescriptionTemplate, SpeciesBreed, SurgeryPackage } from '../types';
import { formatTk } from '../types';

const tabs = [
  { id: 'appointment-types', label: 'Appointment Types', icon: ClipboardList },
  { id: 'prescription-templates', label: 'Prescription Templates', icon: Pill },
  { id: 'surgery-packages', label: 'Surgery Packages', icon: Scissors },
  { id: 'lab-tests', label: 'Lab Tests', icon: FlaskConical },
  { id: 'species-breeds', label: 'Species & Breeds', icon: PawPrint },
  { id: 'payment-methods', label: 'Payment Methods', icon: WalletCards },
] as const;

type MasterDataTab = (typeof tabs)[number]['id'];

const textToList = (value: unknown): string[] =>
  String(value ?? '')
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);

const itemsToText = (items: PrescriptionItem[] = []): string =>
  items.map((item) => [item.medicineName, item.dosage, item.route ?? '', item.frequency, item.duration, item.quantity, item.instructions ?? ''].join(' | ')).join('\n');

const textToMedicineItems = (value: unknown): PrescriptionItem[] =>
  String(value ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [medicineName = '', dosage = '', route = '', frequency = '', duration = '', quantity = '1', instructions = ''] = line.split('|').map((part) => part.trim());
      return { medicineName, dosage, route, frequency, duration, quantity: Number(quantity || 1), instructions };
    })
    .filter((item) => item.medicineName && item.dosage && item.frequency && item.duration);

const appointmentFields: FieldConfig[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'defaultDurationMinutes', label: 'Default Duration Minutes', type: 'number', required: true },
  { name: 'defaultFee', label: 'Default Fee', type: 'number' },
  { name: 'color', label: 'Color', type: 'color' },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const templateFields: FieldConfig[] = [
  { name: 'templateName', label: 'Template Name', required: true },
  { name: 'followUpDays', label: 'Follow-up Days', type: 'number' },
  { name: 'diagnosis', label: 'Diagnosis', fullWidth: true },
  {
    name: 'medicineItemsText',
    label: 'Medicine Items',
    type: 'textarea',
    fullWidth: true,
    placeholder: 'Medicine | Dosage | Route | Frequency | Duration | Quantity | Instructions',
  },
  { name: 'generalInstructions', label: 'General Instructions', type: 'textarea', fullWidth: true },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const surgeryFields: FieldConfig[] = [
  { name: 'surgeryName', label: 'Surgery Name', required: true },
  { name: 'category', label: 'Category' },
  { name: 'basePrice', label: 'Base Price', type: 'number' },
  { name: 'estimatedDuration', label: 'Estimated Duration' },
  { name: 'requiredTestsText', label: 'Required Tests', type: 'textarea', fullWidth: true },
  { name: 'includedMedicinesText', label: 'Included Medicines', type: 'textarea', fullWidth: true },
  { name: 'preSurgeryNotes', label: 'Pre-surgery Notes', type: 'textarea', fullWidth: true },
  { name: 'postSurgeryInstructions', label: 'Post-surgery Instructions', type: 'textarea', fullWidth: true },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const labTestFields: FieldConfig[] = [
  { name: 'testName', label: 'Test Name', required: true },
  { name: 'price', label: 'Price', type: 'number' },
  { name: 'sampleType', label: 'Sample Type' },
  { name: 'description', label: 'Description', type: 'textarea', fullWidth: true },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const speciesBreedFields: FieldConfig[] = [
  { name: 'speciesName', label: 'Species Name', required: true },
  { name: 'breedName', label: 'Breed Name', required: true },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const paymentMethodFields: FieldConfig[] = [
  { name: 'name', label: 'Payment Method', required: true },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

export function AdminMasterData() {
  const [activeTab, setActiveTab] = useState<MasterDataTab>('appointment-types');

  return (
    <div className="flex h-full flex-col bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 pt-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-brand-blue" />
          <h1 className="text-xl font-semibold text-gray-950">Admin Master Data</h1>
        </div>
        <div className="mt-4 grid gap-2 pb-3 min-[430px]:grid-cols-2 sm:flex sm:flex-wrap">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className={`inline-flex min-h-10 w-full items-center justify-start gap-2 rounded-md border px-3 text-left text-sm font-semibold sm:w-auto ${active ? 'border-brand-blue bg-blue-50 text-brand-blue' : 'border-gray-200 text-gray-600'}`}
                onClick={() => setActiveTab(tab.id)}
                type="button"
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'appointment-types' ? (
        <CrudPage<AppointmentType>
          title="Appointment Types"
          subtitle="Admin-managed appointment durations, fees, and colors."
          endpoint="/appointment-types"
          queryKey="appointment-types"
          fields={appointmentFields}
          getDefaults={(item) => ({
            name: item?.name ?? '',
            defaultDurationMinutes: item?.defaultDurationMinutes ?? 30,
            defaultFee: item?.defaultFee ?? 0,
            color: item?.color ?? '#2563eb',
            active: item?.active ?? true,
          })}
          mapPayload={(values) => z.object({ name: z.string().min(1), defaultDurationMinutes: z.coerce.number().min(1), defaultFee: z.coerce.number().min(0), color: z.string(), active: z.boolean().optional() }).parse(values)}
          columns={[
            { header: 'Name', value: (item) => <span className="font-bold text-gray-900">{item.name}</span> },
            { header: 'Duration', value: (item) => <span className="font-semibold text-gray-700">{item.defaultDurationMinutes} min</span> },
            { header: 'Fee', value: (item) => <span className="font-mono font-bold text-gray-800">{formatTk(item.defaultFee)}</span> },
            { header: 'Color', value: (item) => (
              <span className="inline-flex items-center gap-2 font-semibold">
                <span className="h-4 w-4 rounded-full border border-gray-200 shadow-sm" style={{ backgroundColor: item.color }} />
                <span className="font-mono text-xs text-gray-500">{item.color}</span>
              </span>
            ) },
            { header: 'Status', value: (item) => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
                {item.active ? 'Active' : 'Inactive'}
              </span>
            ) },
          ]}
        />
      ) : null}

      {activeTab === 'prescription-templates' ? (
        <CrudPage<PrescriptionTemplate>
          title="Prescription Templates"
          subtitle="Reusable medicine, instruction, and follow-up presets for clinicians."
          endpoint="/prescription-templates"
          queryKey="prescription-templates"
          fields={templateFields}
          getDefaults={(item) => ({
            templateName: item?.templateName ?? '',
            diagnosis: item?.diagnosis ?? '',
            medicineItemsText: itemsToText(item?.medicineItems),
            generalInstructions: item?.generalInstructions ?? '',
            followUpDays: item?.followUpDays ?? 0,
            active: item?.active ?? true,
          })}
          mapPayload={(values) => ({
            templateName: String(values.templateName ?? ''),
            diagnosis: String(values.diagnosis ?? ''),
            medicineItems: textToMedicineItems(values.medicineItemsText),
            generalInstructions: String(values.generalInstructions ?? ''),
            followUpDays: Number(values.followUpDays ?? 0),
            active: Boolean(values.active ?? true),
          })}
          columns={[
            { header: 'Template', value: (item) => <span className="font-bold text-gray-900">{item.templateName}</span> },
            { header: 'Diagnosis', value: (item) => <span className="font-semibold text-gray-700">{item.diagnosis || '-'}</span> },
            { header: 'Medicines', value: (item) => (
              <span className="inline-flex items-center rounded bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-blue border border-blue-100">
                {item.medicineItems.length} items
              </span>
            ) },
            { header: 'Follow-up', value: (item) => <span className="font-semibold text-gray-600">{item.followUpDays} days</span> },
            { header: 'Status', value: (item) => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
                {item.active ? 'Active' : 'Inactive'}
              </span>
            ) },
          ]}
        />
      ) : null}

      {activeTab === 'surgery-packages' ? (
        <CrudPage<SurgeryPackage>
          title="Surgery Packages"
          endpoint="/surgery-packages"
          queryKey="surgery-packages"
          fields={surgeryFields}
          getDefaults={(item) => ({
            surgeryName: item?.surgeryName ?? '',
            category: item?.category ?? '',
            basePrice: item?.basePrice ?? 0,
            requiredTestsText: item?.requiredTests?.join('\n') ?? '',
            includedMedicinesText: item?.includedMedicines?.join('\n') ?? '',
            preSurgeryNotes: item?.preSurgeryNotes ?? '',
            postSurgeryInstructions: item?.postSurgeryInstructions ?? '',
            estimatedDuration: item?.estimatedDuration ?? '',
            active: item?.active ?? true,
          })}
          mapPayload={(values) => ({
            surgeryName: values.surgeryName,
            category: values.category,
            basePrice: Number(values.basePrice ?? 0),
            requiredTests: textToList(values.requiredTestsText),
            includedMedicines: textToList(values.includedMedicinesText),
            preSurgeryNotes: values.preSurgeryNotes,
            postSurgeryInstructions: values.postSurgeryInstructions,
            estimatedDuration: values.estimatedDuration,
            active: values.active,
          })}
          columns={[
            { header: 'Surgery', value: (item) => <span className="font-bold text-gray-900">{item.surgeryName}</span> },
            { header: 'Category', value: (item) => item.category ? (
              <span className="inline-flex items-center rounded bg-gray-50 border border-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-600">
                {item.category}
              </span>
            ) : '-' },
            { header: 'Base Price', value: (item) => <span className="font-mono font-bold text-gray-800">{formatTk(item.basePrice)}</span> },
            { header: 'Duration', value: (item) => <span className="font-semibold text-gray-600">{item.estimatedDuration || '-'}</span> },
            { header: 'Status', value: (item) => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
                {item.active ? 'Active' : 'Inactive'}
              </span>
            ) },
          ]}
        />
      ) : null}

      {activeTab === 'lab-tests' ? (
        <CrudPage<LabTest>
          title="Lab Test Catalog"
          endpoint="/lab-tests"
          queryKey="lab-tests"
          fields={labTestFields}
          getDefaults={(item) => ({ testName: item?.testName ?? '', price: item?.price ?? 0, sampleType: item?.sampleType ?? '', description: item?.description ?? '', active: item?.active ?? true })}
          mapPayload={(values) => ({ ...values, price: Number(values.price ?? 0) })}
          columns={[
            { header: 'Test', value: (item) => <span className="font-bold text-gray-900">{item.testName}</span> },
            { header: 'Price', value: (item) => <span className="font-mono font-bold text-gray-800">{formatTk(item.price)}</span> },
            { header: 'Sample', value: (item) => item.sampleType ? (
              <span className="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-blue border border-blue-100">
                {item.sampleType}
              </span>
            ) : '-' },
            { header: 'Status', value: (item) => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
                {item.active ? 'Active' : 'Inactive'}
              </span>
            ) },
          ]}
        />
      ) : null}

      {activeTab === 'species-breeds' ? (
        <CrudPage<SpeciesBreed>
          title="Species & Breed Master Data"
          endpoint="/species-breeds"
          queryKey="species-breeds"
          fields={speciesBreedFields}
          getDefaults={(item) => ({ speciesName: item?.speciesName ?? '', breedName: item?.breedName ?? '', active: item?.active ?? true })}
          columns={[
            { header: 'Species', value: (item) => (
              <span className="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-blue border border-blue-100">
                {item.speciesName}
              </span>
            ) },
            { header: 'Breed', value: (item) => <span className="font-bold text-gray-900">{item.breedName}</span> },
            { header: 'Status', value: (item) => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
                {item.active ? 'Active' : 'Inactive'}
              </span>
            ) },
          ]}
        />
      ) : null}

      {activeTab === 'payment-methods' ? (
        <CrudPage<PaymentMethod>
          title="Payment Methods"
          endpoint="/payment-methods"
          queryKey="payment-methods"
          fields={paymentMethodFields}
          getDefaults={(item) => ({ name: item?.name ?? '', active: item?.active ?? true })}
          columns={[
            { header: 'Method', value: (item) => <span className="font-bold text-gray-900">{item.name}</span> },
            { header: 'Status', value: (item) => (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
                {item.active ? 'Active' : 'Inactive'}
              </span>
            ) },
          ]}
        />
      ) : null}
    </div>
  );
}
