import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Login } from './Login';

const renderLogin = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

test('login page keeps credentials out of the sign-in form', () => {
  renderLogin();
  expect(screen.getByText(/Fern Paw/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/Email address/i)).toHaveValue('');
  expect(screen.getByLabelText(/Password/i)).toHaveValue('');
  expect(screen.getByText(/local demo account/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
});
