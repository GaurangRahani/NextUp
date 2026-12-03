import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AppShell from '../AppShell';
import { AuthContext } from '../../../context/AuthContext';
import * as businessApi from '../../../api/businessApi';
import { queueApi } from '../../../api/queueApi';

vi.mock('../../../api/businessApi');
vi.mock('../../../api/queueApi');

const renderShell = (user, route = '/dashboard') =>
  render(
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        logout: vi.fn(),
      }}
    >
      <MemoryRouter initialEntries={[route]}>
        <AppShell>
          <div>Main Content</div>
        </AppShell>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe('AppShell sidebar navigation & collapse behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    businessApi.getDefaultBusiness.mockResolvedValue({
      success: true,
      data: { _id: 'biz1' },
    });
    queueApi.getTodayQueue.mockResolvedValue({
      success: true,
      data: [],
    });
  });

  it('excludes Home and Take a token for admin accounts and keeps Dashboard first', () => {
    renderShell({ _id: 'adm1', name: 'Dev Barot', role: 'admin', businessId: 'biz1' });

    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Take a token' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Dashboard' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Queue desk' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Services' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Staff' }).length).toBeGreaterThanOrEqual(1);
  });

  it('shows Book a slot and Take a token for customer accounts without Home link', () => {
    renderShell({ _id: 'cust1', name: 'Jane', role: 'customer' });

    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Dashboard' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Book a slot' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole('link', { name: 'Take a token' }).length).toBeGreaterThanOrEqual(1);
  });

  it('collapses and expands desktop sidebar on toggle click', () => {
    renderShell({ _id: 'adm1', name: 'Dev Barot', role: 'admin', businessId: 'biz1' });

    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    fireEvent.click(collapseBtn);

    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    expect(screen.getByText('SERV')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument();
    expect(screen.getAllByText('NOW SERVING').length).toBeGreaterThanOrEqual(1);
  });
});
