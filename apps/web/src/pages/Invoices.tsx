import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { getList } from '../api';
import { canWrite, getStoredUser } from '../auth';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { Customer, Invoice, InvoiceLineItem, Patient, PaymentMethod } from '../types';
import { entityId, entityName, formatTk } from '../types';

const lineItemsToText = (items: InvoiceLineItem[] = []) =>
  items.map((item) => [item.description, item.quantity, item.unitPrice, item.itemType].join(' | ')).join('\n');

const textToLineItems = (value: unknown): InvoiceLineItem[] =>
  String(value ?? '')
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

const roundMoney = (value: number) => Number(value.toFixed(2));

const clampNumber = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const getInvoiceMath = (lineItems: InvoiceLineItem[], discount: number, discountPercent: number, paid: number) => {
  const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);
  let safeDiscountPercent = clampNumber(Number(discountPercent || 0), 0, 100);
  let safeDiscount = clampNumber(Number(discount || 0), 0, subtotal);

  if (safeDiscount === 0 && safeDiscountPercent > 0) {
    safeDiscount = roundMoney((subtotal * safeDiscountPercent) / 100);
  } else {
    safeDiscountPercent = subtotal > 0 ? roundMoney((safeDiscount / subtotal) * 100) : 0;
  }

  const total = Math.max(0, subtotal - safeDiscount);
  const paidAmount = clampNumber(Number(paid || 0), 0, total);
  const dueAmount = Math.max(0, total - paidAmount);
  const paymentStatus = dueAmount <= 0 ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Due';

  return {
    subtotal,
    discount: safeDiscount,
    discountPercent: safeDiscountPercent,
    total,
    paidAmount,
    dueAmount,
    paymentStatus,
  };
};

export function Invoices() {
  const user = getStoredUser();
  const customersQuery = useQuery({ queryKey: ['customers-invoice-options'], queryFn: () => getList<Customer>('/customers', { limit: 100 }) });
  const patientsQuery = useQuery({ queryKey: ['patients-invoice-options'], queryFn: () => getList<Patient>('/patients', { limit: 100 }) });
  const paymentMethodsQuery = useQuery({ queryKey: ['payment-method-options'], queryFn: () => getList<PaymentMethod>('/payment-methods', { limit: 100, status: 'active' }) });

  const fields: FieldConfig[] = [
    { name: 'customerId', label: 'Customer', type: 'select', required: true, options: (customersQuery.data?.data ?? []).map((customer) => ({ label: customer.name, value: customer._id })) },
    { name: 'patientId', label: 'Patient', type: 'select', required: true, options: (patientsQuery.data?.data ?? []).map((patient) => ({ label: patient.name, value: patient._id })) },
    { name: 'paymentMethod', label: 'Payment Method', type: 'select', options: (paymentMethodsQuery.data?.data ?? []).map((method) => ({ label: method.name, value: method.name })) },
    { name: 'discount', label: 'Discount Amount', type: 'number' },
    { name: 'discountPercent', label: 'Discount %', type: 'number' },
    { name: 'paidAmount', label: 'Paid Amount', type: 'number' },
    { name: 'lineItemsText', label: 'Line Items', type: 'textarea', required: true, fullWidth: true, placeholder: 'Description | Quantity | Unit Price | Type' },
  ];

  return (
    <CrudPage<Invoice>
      title="Invoices & Billing"
      subtitle="Simple invoice foundation connected to customers, patients, prescriptions, and catalog items."
      endpoint="/invoices"
      queryKey="invoices"
      fields={fields}
      canWrite={canWrite(user?.role, 'invoices')}
      getDefaults={(invoice) => ({
        customerId: entityId(invoice?.customerId),
        patientId: entityId(invoice?.patientId),
        paymentMethod: invoice?.paymentMethod ?? 'Due',
        discount: invoice?.discount ?? 0,
        discountPercent: invoice?.discountPercent ?? 0,
        paidAmount: invoice?.paidAmount ?? 0,
        lineItemsText: lineItemsToText(invoice?.lineItems),
      })}
      mapPayload={(values: Record<string, unknown>) =>
        z
          .object({
            customerId: z.string().min(1),
            patientId: z.string().min(1),
            paymentMethod: z.string().optional(),
            discount: z.coerce.number().min(0),
            discountPercent: z.coerce.number().min(0).max(100).optional(),
            paidAmount: z.coerce.number().min(0),
            lineItemsText: z.string().min(1),
          })
          .transform((parsed) => {
            const lineItems = textToLineItems(parsed.lineItemsText);
            const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);
            let discountPercent = clampNumber(Number(parsed.discountPercent ?? 0), 0, 100);
            let discountAmount = clampNumber(Number(parsed.discount ?? 0), 0, subtotal);

            if (discountAmount === 0 && discountPercent > 0) {
              discountAmount = roundMoney((subtotal * discountPercent) / 100);
            } else {
              discountPercent = subtotal > 0 ? roundMoney((discountAmount / subtotal) * 100) : 0;
            }

            const total = Math.max(0, subtotal - discountAmount);
            const paidAmount = clampNumber(Number(parsed.paidAmount ?? 0), 0, total);

            return {
              customerId: parsed.customerId,
              patientId: parsed.patientId,
              paymentMethod: parsed.paymentMethod || 'Due',
              discount: discountAmount,
              discountPercent,
              paidAmount,
              lineItems,
            };
          })
          .parse(values)
      }
      renderForm={(form, editing, onClose, saveMutation) => {
        void editing;
        const watchLineItemsText = String(form.watch('lineItemsText') || '');
        const watchDiscount = Number(form.watch('discount') || 0);
        const watchDiscountPercent = Number(form.watch('discountPercent') || 0);
        const watchPaidAmount = Number(form.watch('paidAmount') || 0);

        const parsedItems = textToLineItems(watchLineItemsText);
        const invoiceMath = getInvoiceMath(parsedItems, watchDiscount, watchDiscountPercent, watchPaidAmount);

        const onSubmit = form.handleSubmit((values: Record<string, unknown>) => saveMutation.mutate(values));

        return (
          <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="grid flex-1 gap-4 overflow-auto p-5 sm:grid-cols-2">
              <label>
                <span className="mb-1.5 block text-xs font-bold text-gray-700">Customer *</span>
                <select
                  className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  {...form.register('customerId')}
                >
                  <option value="">Select Customer</option>
                  {(customersQuery.data?.data ?? []).map((customer) => (
                    <option key={customer._id} value={customer._id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
                {form.formState.errors.customerId?.message && (
                  <span className="mt-1 block text-xs text-red-650 font-medium">
                    {String(form.formState.errors.customerId.message)}
                  </span>
                )}
              </label>

              <label>
                <span className="mb-1.5 block text-xs font-bold text-gray-700">Patient *</span>
                <select
                  className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  {...form.register('patientId')}
                >
                  <option value="">Select Patient</option>
                  {(patientsQuery.data?.data ?? []).map((patient) => (
                    <option key={patient._id} value={patient._id}>
                      {patient.name}
                    </option>
                  ))}
                </select>
                {form.formState.errors.patientId?.message && (
                  <span className="mt-1 block text-xs text-red-650 font-medium">
                    {String(form.formState.errors.patientId.message)}
                  </span>
                )}
              </label>

              <label>
                <span className="mb-1.5 block text-xs font-bold text-gray-700">Payment Method</span>
                <select
                  className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  {...form.register('paymentMethod')}
                >
                  <option value="Due">Due</option>
                  {(paymentMethodsQuery.data?.data ?? []).map((method) => (
                    <option key={method._id} value={method.name}>
                      {method.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-bold text-gray-700">Line Items *</span>
                <span className="mb-2 block text-[10px] text-gray-500 leading-normal">
                  Format: Description | Quantity | Unit Price | Type (Product/Service). Enter one item per line.
                </span>
                <textarea
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-mono"
                  placeholder="Consultation Fee | 1 | 500 | Service"
                  value={watchLineItemsText}
                  onChange={(e) => {
                    const text = e.target.value;
                    const nextItems = textToLineItems(text);
                    const nextSubtotal = nextItems.reduce((sum, item) => sum + item.total, 0);
                    const nextDiscount = nextSubtotal > 0 ? roundMoney((nextSubtotal * invoiceMath.discountPercent) / 100) : 0;
                    form.setValue('lineItemsText', text);
                    form.setValue('discount', Math.min(nextSubtotal, nextDiscount));
                    form.setValue('paidAmount', clampNumber(invoiceMath.paidAmount, 0, Math.max(0, nextSubtotal - nextDiscount)));
                  }}
                />
                {form.formState.errors.lineItemsText?.message && (
                  <span className="mt-1 block text-xs text-red-650 font-medium">
                    {String(form.formState.errors.lineItemsText.message)}
                  </span>
                )}
              </label>

              <div className="sm:col-span-2 rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
                <div className="flex justify-between items-center text-sm font-semibold text-gray-700">
                  <span>Subtotal:</span>
                  <span>৳{invoiceMath.subtotal.toFixed(2)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    <span className="mb-1 block text-xs font-semibold text-gray-500">Discount %</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white font-medium"
                      value={invoiceMath.discountPercent}
                      onChange={(e) => {
                        const pct = clampNumber(Number(e.target.value || 0), 0, 100);
                        const amt = invoiceMath.subtotal > 0 ? roundMoney((invoiceMath.subtotal * pct) / 100) : 0;
                        form.setValue('discountPercent', pct);
                        form.setValue('discount', amt);
                        form.setValue('paidAmount', clampNumber(invoiceMath.paidAmount, 0, Math.max(0, invoiceMath.subtotal - amt)));
                      }}
                    />
                  </label>
                  <label>
                    <span className="mb-1 block text-xs font-semibold text-gray-500">Discount Amount ৳</span>
                    <input
                      type="number"
                      min="0"
                      max={invoiceMath.subtotal}
                      step="any"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white font-medium"
                      value={invoiceMath.discount}
                      onChange={(e) => {
                        const amt = clampNumber(Number(e.target.value || 0), 0, invoiceMath.subtotal);
                        const pct = invoiceMath.subtotal > 0 ? roundMoney((amt / invoiceMath.subtotal) * 100) : 0;
                        form.setValue('discountPercent', pct);
                        form.setValue('discount', amt);
                        form.setValue('paidAmount', clampNumber(invoiceMath.paidAmount, 0, Math.max(0, invoiceMath.subtotal - amt)));
                      }}
                    />
                  </label>
                </div>
                <div className="flex justify-between items-center text-sm font-bold text-gray-900 border-t border-gray-200 pt-2">
                  <span>Total:</span>
                  <span>৳{invoiceMath.total.toFixed(2)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <label>
                    <span className="mb-1 block text-xs font-semibold text-gray-500">Paid Amount ৳</span>
                    <input
                      type="number"
                      min="0"
                      max={invoiceMath.total}
                      step="any"
                      className="min-h-10 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white font-medium"
                      value={invoiceMath.paidAmount}
                      onChange={(e) => form.setValue('paidAmount', clampNumber(Number(e.target.value || 0), 0, invoiceMath.total))}
                    />
                  </label>
                  <div>
                    <span className="mb-1 block text-xs font-semibold text-gray-500">Due Amount</span>
                    <div className="min-h-10 flex items-center justify-between rounded-lg border border-gray-300 bg-gray-150 px-3 py-1.5 text-sm font-bold text-red-650">
                      ৳{invoiceMath.dueAmount.toFixed(2)}
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold border-t border-gray-200 pt-2">
                  <span className="text-gray-500">Payment Status:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    invoiceMath.paymentStatus === 'Paid' ? 'bg-green-100 text-green-800' :
                    invoiceMath.paymentStatus === 'Partial' ? 'bg-amber-100 text-amber-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {invoiceMath.paymentStatus}
                  </span>
                </div>
              </div>
            </div>
            <div className="sticky bottom-0 flex gap-3 border-t border-gray-250 bg-white p-5">
              <button
                type="button"
                className="min-h-11 flex-1 rounded-lg border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="min-h-11 flex-1 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {saveMutation.isPending ? 'Saving...' : 'Save Record'}
              </button>
            </div>
          </form>
        );
      }}
      columns={[
        { header: 'Invoice', value: (invoice) => invoice.invoiceNo },
        { header: 'Customer', value: (invoice) => entityName(invoice.customerId) },
        { header: 'Patient', value: (invoice) => entityName(invoice.patientId) },
        { header: 'Total', value: (invoice) => formatTk(invoice.total) },
        { header: 'Paid', value: (invoice) => formatTk(invoice.paidAmount) },
        { header: 'Due', value: (invoice) => formatTk(invoice.dueAmount) },
        { header: 'Status', value: (invoice) => invoice.paymentStatus },
      ]}
    />
  );
}
