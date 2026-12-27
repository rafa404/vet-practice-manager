import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { PatientsList } from './PatientsList';

vi.mock('../api', () => ({
  getList: vi.fn(() => Promise.resolve({ data: [], meta: { page: 1, limit: 25, total: 0, totalPages: 1 } })),
  createItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
}));

test('patient page renders search and empty state', async () => {
  sessionStorage.setItem('user', JSON.stringify({ name: 'Demo Admin', role: 'Admin' }));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <PatientsList />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByPlaceholderText(/Search by name/i)).toBeInTheDocument();
  expect(await screen.findByText('No patients found')).toBeInTheDocument();
});
