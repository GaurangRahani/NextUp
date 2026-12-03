import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import RegisterPage from '../RegisterPage';
import { AuthContext } from '../../context/AuthContext';

const renderWithContext = (registerFn = vi.fn()) => {
  const mockAuthContext = {
    user: null,
    token: null,
    isLoading: false,
    isAuthenticated: false,
    register: registerFn,
    logout: vi.fn(),
  };

  return render(
    <AuthContext.Provider value={mockAuthContext}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
          <Route
            path="/business/profile"
            element={<div>Business Onboarding</div>}
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
};

describe('RegisterPage', () => {
  it('renders slate registration ticket and hero copy', () => {
    renderWithContext();

    expect(screen.getByText('NEW HERE')).toBeInTheDocument();
    expect(screen.getByText('Skip the wait.')).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/account role/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /create account/i })
    ).toBeInTheDocument();
  });

  it('redirects new business admin to onboarding profile setup', async () => {
    const mockRegister = vi.fn().mockResolvedValue({
      success: true,
      user: { name: 'Dev', role: 'admin' },
    });

    renderWithContext(mockRegister);

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Dev Barot' },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'dev@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByLabelText(/account role/i), {
      target: { value: 'admin' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: 'Dev Barot',
        email: 'dev@example.com',
        password: 'password123',
        role: 'admin',
      });
    });

    expect(await screen.findByText('Business Onboarding')).toBeInTheDocument();
  });

  it('shows inline alert banner on registration error', async () => {
    const mockRegister = vi.fn().mockResolvedValue({
      success: false,
      message: 'User already exists with this email',
    });

    renderWithContext(mockRegister);

    fireEvent.change(screen.getByLabelText(/full name/i), {
      target: { value: 'Jane Doe' },
    });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'jane@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: 'password123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'User already exists with this email'
    );
  });
});
