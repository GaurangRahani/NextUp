import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../context/AuthContext';

import AppShell from '../components/layout/AppShell';
import ProtectedRoute from './ProtectedRoute';

import Home from '../pages/Home';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import Dashboard from '../pages/Dashboard';
import BusinessProfilePage from '../pages/BusinessProfilePage';
import ServicesPage from '../pages/ServicesPage';
import StaffPage from '../pages/StaffPage';
import BookAppointmentPage from '../pages/BookAppointmentPage';
import AppointmentsPage from '../pages/AppointmentsPage';
import WalkInTokenPage from '../pages/WalkInTokenPage';
import QueueDashboardPage from '../pages/QueueDashboardPage';
import BusinessDashboardPage from '../pages/BusinessDashboardPage';
import NotFound from '../pages/NotFound';
import Forbidden from '../pages/Forbidden';

const AppRouter = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/403" element={<Forbidden />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/book"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointments"
            element={
              <ProtectedRoute>
                <AppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business/profile"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <BusinessProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/services"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ServicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <StaffPage />
              </ProtectedRoute>
            }
          />
          <Route path="/walk-in" element={<WalkInTokenPage />} />
          <Route path="/kiosk" element={<WalkInTokenPage />} />
          <Route
            path="/queue"
            element={
              <ProtectedRoute allowedRoles={['admin', 'staff']}>
                <QueueDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/business-dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <BusinessDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AppShell>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#EFE6D8',
            color: '#13294B',
            border: '1.5px solid #13294B',
            borderRadius: '18px',
            boxShadow: '4px 4px 0 #13294B',
            fontFamily: '"Outfit", sans-serif',
            fontSize: '14px',
            fontWeight: 500,
          },
          success: {
            style: {
              background: '#3B7A9E',
              color: '#FFFFFF',
              border: '1.5px solid #13294B',
              borderRadius: '18px',
              boxShadow: '4px 4px 0 #13294B',
            },
            iconTheme: {
              primary: '#FFFFFF',
              secondary: '#3B7A9E',
            },
          },
          error: {
            style: {
              background: '#F7D5BF',
              color: '#13294B',
              border: '1.5px solid #13294B',
              borderRadius: '18px',
              boxShadow: '4px 4px 0 #13294B',
            },
            iconTheme: {
              primary: '#13294B',
              secondary: '#F7D5BF',
            },
          },
        }}
      />
    </AuthProvider>
  </BrowserRouter>
);

export default AppRouter;
