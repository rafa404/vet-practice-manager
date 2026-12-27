import { z } from 'zod';
import { canWrite, getStoredUser } from '../auth';
import { CrudPage, type FieldConfig } from '../components/CrudPage';
import type { Product } from '../types';
import { formatTk } from '../types';

const catalogCategories = ['Consultation', 'Medicine', 'Vaccine', 'Food', 'Surgery', 'Lab Test', 'Grooming', 'Accessory', 'Service', 'Package'];

const fields: FieldConfig[] = [
  { name: 'name', label: 'Name', required: true, placeholder: 'General Consultation' },
  { name: 'type', label: 'Type', type: 'select', required: true, options: [{ label: 'Product', value: 'Product' }, { label: 'Service', value: 'Service' }, { label: 'Package', value: 'Package' }] },
  { name: 'category', label: 'Category', type: 'select', required: true, options: catalogCategories.map((category) => ({ label: category, value: category })) },
  { name: 'fixedPrice', label: 'Fixed Price', type: 'number' },
  { name: 'unitPrice', label: 'Unit Price', type: 'number' },
  { name: 'stockQuantity', label: 'Stock Quantity', type: 'number' },
  { name: 'lowStockThreshold', label: 'Low Stock Threshold', type: 'number' },
  { name: 'description', label: 'Description', type: 'textarea', fullWidth: true },
  { name: 'active', label: 'Active', type: 'checkbox' },
];

const productSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.string().min(1),
  category: z.string().optional(),
  fixedPrice: z.coerce.number().min(0),
  unitPrice: z.coerce.number().min(0),
  stockQuantity: z.coerce.number().min(0),
  lowStockThreshold: z.coerce.number().min(0),
  active: z.boolean().optional(),
});

export function ProductsList() {
  const user = getStoredUser();

  return (
    <CrudPage<Product>
      title="Products - Information"
      subtitle="Admin-managed product and service catalog with Bangladeshi Taka pricing."
      endpoint="/products"
      queryKey="products"
      fields={fields}
      canWrite={canWrite(user?.role, 'products')}
      getDefaults={(product) => ({
        name: product?.name ?? '',
        description: product?.description ?? '',
        type: product?.type ?? 'Service',
        category: product?.category ?? 'Consultation',
        fixedPrice: product?.fixedPrice ?? 0,
        unitPrice: product?.unitPrice ?? 0,
        stockQuantity: product?.stockQuantity ?? 0,
        lowStockThreshold: product?.lowStockThreshold ?? 10,
        active: product?.active ?? true,
      })}
      mapPayload={(values) => productSchema.parse(values)}
      columns={[
        { header: 'Name', value: (product) => (
          <div className="space-y-0.5">
            <p className="font-bold text-gray-900">{product.name}</p>
            {product.description && <p className="text-gray-450 text-[10px] truncate max-w-xs">{product.description}</p>}
          </div>
        ) },
        { header: 'Type / Category', value: (product) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              product.type === 'Product'
                ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-700/10'
                : product.type === 'Service'
                ? 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-700/10'
                : 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-700/10'
            }`}>
              {product.type}
            </span>
            {product.category && (
              <span className="inline-flex items-center rounded bg-gray-50 border border-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-600">
                {product.category}
              </span>
            )}
          </div>
        ) },
        { header: 'Price', value: (product) => (
          <div className="space-y-0.5 text-xs">
            {product.fixedPrice > 0 && <p className="font-mono font-bold text-gray-800">Fixed: {formatTk(product.fixedPrice)}</p>}
            {product.unitPrice > 0 && <p className="font-mono text-gray-500">Unit: {formatTk(product.unitPrice)}</p>}
            {product.fixedPrice === 0 && product.unitPrice === 0 && <span className="text-gray-400 font-semibold italic text-[11px]">Free / Variable</span>}
          </div>
        ) },
        { header: 'Inventory / Stock', value: (product) => {
          if (product.type === 'Service') return <span className="text-gray-405 italic text-[11px]">Service (N/A)</span>;
          const isLowStock = product.stockQuantity <= product.lowStockThreshold;
          return (
            <div className="flex items-center gap-2">
              <span className={`font-mono font-bold ${isLowStock ? 'text-amber-600' : 'text-gray-700'}`}>
                {product.stockQuantity} pcs
              </span>
              {isLowStock && (
                <span className="inline-flex items-center rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 animate-pulse">
                  Low Stock
                </span>
              )}
            </div>
          );
        } },
        { header: 'Status', value: (product) => (
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${product.active ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20' : 'bg-gray-50 text-gray-400 ring-1 ring-inset ring-gray-500/10'}`}>
            {product.active ? 'Active' : 'Inactive'}
          </span>
        ) },
      ]}
    />
  );
}
