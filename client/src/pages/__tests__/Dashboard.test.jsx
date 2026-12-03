import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Dashboard from '../Dashboard';
import * as appointmentApi from '../../api/appointmentApi';
import * as businessApi from '../../api/businessApi';
import { queueApi } from '../../api/queueApi';
import { AuthContext } from '../../context/AuthContext';

vi.mock('../../api/appointmentApi');
vi.mock('../../api/businessApi');
vi.mock('../../api/queueApi');

const renderWithUser = (user) =>
  render(
    <AuthContext.Provider value={{ user, isAuthenticated: true }}>
      <BrowserRouter>
        <Dashboard />
      </BrowserRouter>
    </AuthContext.Provider>
  );

describe('Dashboard Page', () => {
  const futureDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  beforeEach(() => {
    vi.clearAllMocks();
    businessApi.getDefaultBusiness.mockResolvedValue({
      success: true,
      data: { _id: 'biz1', name: 'Apex Salon & Spa' },
    });
    businessApi.getCurrentBusiness.mockResolvedValue({
      success: true,
      data: { _id: 'biz1', name: 'Apex Salon & Spa' },
    });
    appointmentApi.getAppointments.mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'appt1',
          serviceId: { name: 'Haircut & Styling' },
          staffId: { name: 'Meera' },
          customerId: { name: 'Dev Barot' },
          date: `${futureDate}T00:00:00.000Z`,
          startTime: '10:45',
          status: 'scheduled',
          createdAt: new Date().toISOString(),
        },
      ],
    });
    queueApi.getTodayQueue.mockResolvedValue({
      success: true,
      data: [
        {
          _id: 'tok1',
          tokenNumber: 3,
          customerId: 'cust1',
          guestName: 'Dev Barot',
          status: 'waiting',
        },
      ],
    });
    queueApi.getQueuePosition.mockResolvedValue({
      success: true,
      data: { position: 3, estimatedWaitMinutes: 25 },
    });
  });

  it('renders customer greeting, Next Up ticket, queue donut, week strip, and toggles', async () => {
    renderWithUser({ _id: 'cust1', name: 'Dev Barot', role: 'customer' });

    expect(await screen.findByText('Hello, Dev')).toBeInTheDocument();
    expect(screen.getByText('NEXT UP')).toBeInTheDocument();
    expect(screen.getByText('Haircut & Styling')).toBeInTheDocument();
    expect(screen.getByText('Your place in line')).toBeInTheDocument();
    expect(screen.getByText('IN LINE')).toBeInTheDocument();
    expect(screen.getAllByText('03').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/About 25 min to go/i)).toBeInTheDocument();
    expect(screen.getByText('This week')).toBeInTheDocument();
    expect(screen.getByText('Recent activity')).toBeInTheDocument();
    expect(screen.getByText('Notifications')).toBeInTheDocument();

    const reminderSwitch = screen.getByRole('switch', { name: 'Reminder 24 hours before' });
    expect(reminderSwitch).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(reminderSwitch);
    expect(reminderSwitch).toHaveAttribute('aria-checked', 'true');
  });

  it('hides customer booking links for staff and shows Queue desk instead', async () => {
    renderWithUser({ _id: 'st1', name: 'Rahul Sharma', role: 'staff', businessId: 'biz1' });

    await waitFor(() => {
      expect(screen.getByText('Hello, Rahul')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: 'Book a slot' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open queue desk' })).toBeInTheDocument();
    expect(screen.getByText('Queue desk')).toBeInTheDocument();
  });

  it('shows 3-step business onboarding for unlinked admin and skips default salon fallback', async () => {
    renderWithUser({ _id: 'adm1', name: 'New Owner', role: 'admin', businessId: null });

    expect(
      await screen.findByText('Launch your own business in 3 steps')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create your business/i })).toBeInTheDocument();
    expect(businessApi.getDefaultBusiness).not.toHaveBeenCalled();
  });
});
