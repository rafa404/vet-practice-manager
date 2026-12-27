import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { PrescriptionForm } from './PrescriptionForm';

vi.mock('../api', () => ({
  getList: vi.fn(() => Promise.resolve({ data: [], meta: { page: 1, limit: 25, total: 0, totalPages: 1 } })),
  getItem: vi.fn(),
  createItem: vi.fn(),
  updateItem: vi.fn(),
}));

test('prescription create form renders medicine workflow controls', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/prescriptions/new']}>
        <Routes>
          <Route path="/prescriptions/new" element={<PrescriptionForm />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText('Create Prescription')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /add medicine/i })).toBeInTheDocument();
});
