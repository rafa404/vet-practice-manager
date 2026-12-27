import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Printer } from 'lucide-react';
import { getItem } from '../api';
import type { Prescription } from '../types';
import { entityName } from '../types';

interface PrintPayload {
  practiceName: string;
  footerNote: string;
  clinic?: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    openingHours?: string;
    logoPlaceholder?: string;
    currencySymbol?: string;
    timezone?: string;
  };
  prescription: Prescription;
}

export function PrescriptionPrint() {
  const { id = '' } = useParams();
  const printQuery = useQuery({
    queryKey: ['prescription-print', id],
    queryFn: () => getItem<PrintPayload>(`/prescriptions/${id}/print`),
    enabled: Boolean(id)
  });

  if (printQuery.isLoading) {
    return (
      <div className="flex h-full items-center justify-center gap-3 text-gray-500">
        <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
        Loading print preview
      </div>
    );
  }

  const payload = printQuery.data;
  const prescription = payload?.prescription;

  // Safe type helpers for populated properties
  const patient = typeof prescription?.patientId === 'object' ? (prescription.patientId) : null;
  const customer = typeof prescription?.customerId === 'object' ? (prescription.customerId) : null;
  const clinician = typeof prescription?.clinicianId === 'object' ? (prescription.clinicianId) : null;

  return (
    <div className="min-h-full w-full max-w-full overflow-x-hidden bg-gray-100 p-4 sm:p-6 print:bg-white print:p-0">
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 10mm;
          }

          /* Hide non-print areas */
          nav, aside, button, .no-print, .mobile-bottom-nav, .app-sidebar, .app-header, .app-chrome, .print-hidden {
            display: none !important;
          }

          body, html, #root {
            background: white !important;
            color: black !important;
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            overflow: visible !important;
          }

          .prescription-page {
            width: 100% !important;
            min-height: auto !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            color: black !important;
          }

          /* Tighten spacing for print */
          header {
            padding-bottom: 6px !important;
            margin-bottom: 6px !important;
            border-bottom: 2px solid #000 !important;
          }

          section {
            margin-top: 7px !important;
            padding-bottom: 6px !important;
            border-bottom: 1px solid #e5e7eb !important;
          }

          section:last-of-type {
            border-bottom: none !important;
          }

          table {
            font-size: 10px !important;
            width: 100% !important;
            table-layout: fixed !important;
          }

          th, td {
            padding: 3px 4px !important;
            vertical-align: top !important;
          }

          footer {
            margin-top: 10px !important;
            padding-top: 6px !important;
          }

          /* Prevent page break inside table rows or sections */
          tr, section, footer {
            page-break-inside: avoid;
          }
        }
      `}</style>
      {/* Print Control Toolbar */}
      <div className="mx-auto mb-6 flex max-w-4xl flex-col gap-3 border-b border-gray-200 pb-4 print:hidden sm:flex-row sm:items-center sm:justify-between">
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
          to="/prescriptions"
        >
          <ArrowLeft className="h-4 w-4 text-gray-500" />
          Back to Prescriptions
        </Link>
        <button
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-md hover:shadow"
          onClick={() => window.print()}
          type="button"
        >
          <Printer className="h-4 w-4" />
          Print Prescription (A4)
        </button>
      </div>

      {/* Prescription Document Pad */}
      <article className="prescription-page mx-auto w-full max-w-4xl bg-white p-5 shadow-md print:shadow-none border border-gray-200 print:border-none rounded-xl print:rounded-none sm:p-8 md:p-10">

        {/* Clinic Info Header */}
        <header className="border-b border-gray-300 pb-5">
          <p className="mb-3 border-2 border-current p-2 text-center font-bold text-gray-950">Training example only. Not valid for treatment or dispensing.</p>
          <div className="flex flex-col md:flex-row print:flex-row justify-between print:justify-between items-start gap-4">
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold tracking-tight text-gray-900 print:text-lg print:text-black sm:text-2xl">
                {payload?.clinic?.name || payload?.practiceName || 'Fern Paw Demo'}
              </h1>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 print:text-gray-600 mt-1">
                Veterinary Prescription Pad
              </p>
              <div className="mt-2 space-y-1 text-xs text-gray-500 print:text-[10px] print:text-gray-600">
                {payload?.clinic?.address && <p>{payload.clinic.address}</p>}
                {(payload?.clinic?.phone || payload?.clinic?.email) && (
                  <p>
                    {payload.clinic.phone && <span>Phone: {payload.clinic.phone}</span>}
                    {payload.clinic.phone && payload.clinic.email && <span className="mx-2">·</span>}
                    {payload.clinic.email && <span>Email: {payload.clinic.email}</span>}
                  </p>
                )}
                {payload?.clinic?.openingHours && (
                  <p className="italic text-gray-400 print:text-gray-500">
                    Hours: {payload.clinic.openingHours}
                  </p>
                )}
              </div>
            </div>

            <div className="w-full md:w-auto print:w-auto text-left md:text-right print:text-right border-t border-gray-100 pt-4 md:border-none print:border-none md:pt-0 print:pt-0">
              <div className="inline-block rounded-lg bg-gray-50 px-4 py-3 text-xs text-gray-700 print:bg-white print:border print:border-gray-200">
                <p className="font-semibold text-gray-900 print:text-black">
                  Rx ID: <span className="font-mono text-blue-700 print:text-black">{prescription?.prescriptionNo || '-'}</span>
                </p>
                <p className="mt-1">
                  <strong>Date:</strong> {prescription?.issuedAt ? new Date(prescription.issuedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
                <p className="mt-1">
                  <strong>Status:</strong> <span className={`font-semibold ${prescription?.status === 'Issued' ? 'text-green-600' : 'text-amber-500'}`}>{prescription?.status || 'Draft'}</span>
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Patient / Owner Information Grid */}
        <section className="mt-5 border-b border-gray-200 pb-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 print:text-gray-500 mb-3">
            Patient & Owner Information
          </h2>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 md:grid-cols-4 print:grid-cols-4 print:gap-3 print:text-[10px]">
            <div>
              <p className="text-gray-500 font-medium">Owner / Customer</p>
              <p className="font-bold text-gray-900 mt-0.5 print:text-black">{customer?.name || entityName(prescription?.customerId)}</p>
              {customer?.phone && <p className="text-gray-400 mt-0.5">{customer.phone}</p>}
            </div>
            <div>
              <p className="text-gray-500 font-medium">Patient Name</p>
              <p className="font-bold text-gray-900 mt-0.5 print:text-black">{patient?.name || entityName(prescription?.patientId)}</p>
              <p className="text-gray-500 mt-0.5">
                {patient?.sex || 'Unknown'} · {patient?.color || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-gray-500 font-medium">Species & Breed</p>
              <p className="font-semibold text-gray-900 mt-0.5 print:text-black">
                {patient?.species || 'N/A'}
              </p>
              {patient?.breed && <p className="text-gray-500 mt-0.5">{patient.breed}</p>}
            </div>
            <div>
              <p className="text-gray-500 font-medium">Age & Weight</p>
              <p className="font-semibold text-gray-900 mt-0.5 print:text-black">
                {patient?.age || 'N/A'}
              </p>
              {patient?.weight && <p className="text-gray-500 mt-0.5">{patient.weight} kg</p>}
            </div>
          </div>
        </section>

        {/* Diagnosis & Notes */}
        <section className="mt-5 border-b border-gray-200 pb-5">
          <div className="grid md:grid-cols-2 print:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 print:text-gray-500">
                Diagnosis
              </h3>
              <p className="mt-2 text-sm font-semibold text-gray-900 print:text-xs print:text-black">
                {prescription?.diagnosis || 'No active diagnosis recorded'}
              </p>
            </div>
            {prescription?.clinicalNotes && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 print:text-gray-500">
                  Clinical Notes
                </h3>
                <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                  {prescription.clinicalNotes}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Prescription Medicines Section */}
        <section className="mt-5">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl font-extrabold text-blue-700 print:text-base print:text-black">Rx</span>
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 print:text-gray-500">
              Prescribed Medicines & Treatments
            </h3>
          </div>

          {/* Mobile medicine items (hidden in print and on large screens) */}
          <div className="space-y-3 md:hidden print:hidden">
            {(prescription?.items ?? []).map((item, index) => (
              <div key={`${item.medicineName}-card-${index}`} className="min-w-0 rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs space-y-2">
                <div className="flex justify-between items-start">
                  <p className="font-bold text-gray-900">{index + 1}. {item.medicineName}</p>
                  {item.strength && <span className="bg-blue-50 text-blue-700 font-medium px-2 py-0.5 rounded text-[10px]">{item.strength}</span>}
                </div>
                <div className="grid grid-cols-1 gap-y-1.5 text-gray-600 sm:grid-cols-2">
                  <p><strong>Dosage:</strong> {item.dosage}</p>
                  <p><strong>Route:</strong> {item.route || 'Oral'}</p>
                  <p><strong>Frequency:</strong> {item.frequency}</p>
                  <p><strong>Duration:</strong> {item.duration}</p>
                  <p className="col-span-2"><strong>Quantity:</strong> {item.quantity}</p>
                  {item.instructions && (
                    <p className="col-span-2 text-gray-500 italic bg-white p-2 border border-gray-100 rounded mt-1">
                      Note: {item.instructions}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop & Print Table */}
          <table className="hidden w-full table-fixed border-collapse text-left text-xs md:table print:table print:text-[10px]">
            <thead>
              <tr className="border-b border-gray-300 text-gray-400 print:text-gray-600 font-semibold uppercase tracking-wider">
                <th className="w-[22%] py-2 pr-2">Medicine / Strength</th>
                <th className="w-[14%] py-2 pr-2">Dosage</th>
                <th className="w-[10%] py-2 pr-2">Route</th>
                <th className="w-[14%] py-2 pr-2">Frequency</th>
                <th className="w-[12%] py-2 pr-2">Duration</th>
                <th className="w-[6%] py-2 pr-2 text-right">Qty</th>
                <th className="w-[22%] py-2 pl-3">Instructions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-150">
              {(prescription?.items ?? []).map((item, index) => (
                <tr key={`${item.medicineName}-${index}`} className="align-top">
                  <td className="py-2.5 pr-2">
                    <p className="font-bold text-gray-900 print:text-black">
                      {index + 1}. {item.medicineName}
                    </p>
                    {item.strength && (
                      <p className="text-[10px] text-gray-400 mt-0.5 print:text-gray-500">
                        {item.strength}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 pr-2 text-gray-700 print:text-black">{item.dosage}</td>
                  <td className="py-2.5 pr-2 text-gray-600 print:text-black">{item.route || 'Oral'}</td>
                  <td className="py-2.5 pr-2 text-gray-700 print:text-black">{item.frequency}</td>
                  <td className="py-2.5 pr-2 text-gray-600 print:text-black">{item.duration}</td>
                  <td className="py-2.5 pr-2 text-right font-semibold text-gray-900 print:text-black">{item.quantity}</td>
                  <td className="py-2.5 pl-3 text-gray-500 italic print:text-black">{item.instructions || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* General Instructions & Advice */}
        {prescription?.generalInstructions && (
          <section className="mt-6 border-t border-gray-200 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 print:text-gray-500">
              General Instructions / Advice
            </h3>
            <p className="mt-2 text-xs text-gray-700 leading-relaxed print:text-black">
              {prescription.generalInstructions}
            </p>
          </section>
        )}

        {/* Follow Up & Signatures Footer */}
        <footer className="mt-8 border-t border-gray-300 pt-5">
          <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-6 items-end">

            {/* Left: Follow Up & Settings Note */}
            <div className="space-y-4">
              {prescription?.followUpDate && (
                <div className="inline-block rounded bg-blue-50 px-2.5 py-1 text-[11px] text-blue-800 print:bg-white print:border print:border-gray-200 print:text-black font-semibold">
                  Follow-up Visit Date: {new Date(prescription.followUpDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
              )}
              <p className="text-[11px] text-gray-400 print:text-gray-500 leading-normal max-w-sm">
                {payload?.footerNote || 'Use medicines exactly as directed. In case of emergency or adverse reaction, contact clinic immediately.'}
              </p>
            </div>

            {/* Right: Signature Area */}
            <div className="text-right">
              <div className="inline-block w-48 text-center">
                <div className="h-10 border-b border-gray-400"></div>
                <p className="mt-2 text-xs font-bold text-gray-900 print:text-black">
                  {clinician?.name || entityName(prescription?.clinicianId)}
                </p>
                <p className="text-[10px] text-gray-400 print:text-gray-500">
                  {clinician?.designation || 'Prescribing Clinician'}
                </p>
              </div>
            </div>

          </div>
        </footer>

      </article>
    </div>
  );
}
