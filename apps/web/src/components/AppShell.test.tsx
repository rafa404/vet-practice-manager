import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './AppShell';
import { LanguageProvider } from '../context/LanguageContext';

afterEach(() => {
  sessionStorage.clear();
});

test('mobile navigation exposes core browser app routes', () => {
  sessionStorage.setItem('user', JSON.stringify({ name: 'Demo Admin', role: 'Admin' }));
  render(
    <LanguageProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/" element={<AppShell />}>
            <Route path="dashboard" element={<div>Dashboard content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
  expect(screen.getByText('Dashboard content')).toBeInTheDocument();
  expect(screen.getAllByText('Customers').length).toBeGreaterThan(0);
  expect(screen.getAllByText('Patients').length).toBeGreaterThan(0);
});
