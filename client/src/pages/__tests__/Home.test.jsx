import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Home from '../Home';
import * as businessApi from '../../api/businessApi';
import { queueApi } from '../../api/queueApi';
import { AuthContext } from '../../context/AuthContext';

vi.mock('../../api/businessApi');
vi.mock('../../api/queueApi');

const renderHome = (isAuthenticated = false, user = null) =>
  render(
    <AuthContext.Provider value={{ isAuthenticated, user }}>
      <BrowserRouter>
        <Home />
      </BrowserRouter>
    </AuthContext.Provider>
  );

describe('Landing Page (Home)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    businessApi.getDefaultBusiness.mockResolvedValue({
      success: true,
      data: { _id: 'biz1', name: 'Apex Salon & Spa' },
    });
    queueApi.getTodayQueue.mockResolvedValue({
      success: true,
      data: [
        { _id: 't1', tokenNumber: 4, status: 'in-service' },
        { _id: 't2', tokenNumber: 5, status: 'waiting' },
      ],
    });
  });

  it('renders hero copy, split Sign in / Sign up / Take a token buttons, and no top bar links', async () => {
    renderHome(false);

    expect(screen.getByText('NextUp')).toBeInTheDocument();
    expect(screen.getByText('Skip the wait.')).toBeInTheDocument();
    expect(screen.getByText('Keep your')).toBeInTheDocument();
    expect(screen.getByText('turn.')).toBeInTheDocument();

    // Separate Sign up (no arrow), Sign in, and highlighted Take a token (with arrow)
    expect(screen.getByRole('button', { name: 'Sign up' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take a token →' })).toBeInTheDocument();

    // Top bar nav links removed
    expect(screen.queryByText('About')).not.toBeInTheDocument();
    expect(screen.queryByText('Features')).not.toBeInTheDocument();
    expect(screen.queryByText('How it works')).not.toBeInTheDocument();
    expect(screen.queryByText('FAQ')).not.toBeInTheDocument();

    // Bottom 4-feature band
    expect(
      screen.getByText('Built for businesses. Designed for people.')
    ).toBeInTheDocument();
    expect(screen.getByText('Book Appointments')).toBeInTheDocument();
    expect(screen.getByText('Take a Token')).toBeInTheDocument();
    expect(screen.getByText('Live Queue Updates')).toBeInTheDocument();
    expect(screen.getByText('Less Waiting')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('04')).toBeInTheDocument();
    });
  });

  it('shows Go to Dashboard and Take a token buttons when already signed in', async () => {
    renderHome(true, { _id: 'u1', name: 'Deep', role: 'customer' });

    expect(screen.getByRole('button', { name: 'Go to Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Take a token →' })).toBeInTheDocument();
  });

  it('renders clean neutral board when no businesses exist', async () => {
    businessApi.getDefaultBusiness.mockRejectedValue(new Error('Not found'));

    renderHome(false);

    expect(await screen.findByText('Your Business')).toBeInTheDocument();
    expect(screen.queryByText('Apex Salon & Spa')).not.toBeInTheDocument();
    expect(screen.getAllByText('--').length).toBeGreaterThanOrEqual(1);
  });
});
