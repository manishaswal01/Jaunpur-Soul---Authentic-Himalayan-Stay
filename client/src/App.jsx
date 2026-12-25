import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { LoadingSpinner } from './components/common/MotionPrimitives';

import PublicLayout from './layouts/PublicLayout';
import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';

import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import HomestayPage from './pages/public/HomestayPage';
import TrekkingPage from './pages/public/TrekkingPage';
import ExperiencesPage from './pages/public/ExperiencesPage';
import GalleryPage from './pages/public/GalleryPage';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from './pages/public/AuthPages';

import {
  CustomerOverview,
  CustomerHomestayBookings,
  CustomerTrekBookings,
  CustomerPayments,
  CustomerProfile,
} from './pages/customer/CustomerDashboardPages';

import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import { AdminBookingsPage, AdminRoomsPage } from './pages/admin/AdminBookingsRoomsPage';
import { AdminTreksPage, AdminCustomersPage, AdminStaffPage } from './pages/admin/AdminTreksCustomersStaffPage';
import { AdminFinancePage, AdminInquiriesReviewsPage, AdminSettingsPage } from './pages/admin/AdminFinanceSettingsPage';
import AdminMediaPage from './pages/admin/AdminMediaPage';

function ProtectedRoute({ children, staffOnly = false }) {
  const { user, loading, isStaff } = useAuth();
  if (loading) return <LoadingSpinner label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (staffOnly && !isStaff) return <Navigate to="/dashboard" replace />;
  return children;
}

function AdminIndexRedirect() {
  const { user } = useAuth();
  if (user?.role === 'TREK_GUIDE') return <Navigate to="/admin/treks" replace />;
  if (user?.role === 'HOUSEKEEPING') return <Navigate to="/admin/rooms" replace />;
  if (user?.role === 'KITCHEN') return <Navigate to="/admin/bookings" replace />;
  return <AdminDashboardPage />;
}

function PermissionRoute({ anyOf = [], children }) {
  const { user, hasPermission } = useAuth();
  if (user?.role === 'SUPER_ADMIN') return children;
  const allowed = anyOf.some((perm) => hasPermission(perm));
  if (!allowed) return <Navigate to="/admin" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Customer Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/homestay" element={<HomestayPage />} />
              <Route path="/trekking" element={<TrekkingPage />} />
              <Route path="/experiences" element={<ExperiencesPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            {/* Protected Customer Dashboard */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <CustomerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<CustomerOverview />} />
              <Route path="bookings" element={<CustomerHomestayBookings />} />
              <Route path="treks" element={<CustomerTrekBookings />} />
              <Route path="payments" element={<CustomerPayments />} />
              <Route path="profile" element={<CustomerProfile />} />
            </Route>

            {/* Protected Admin & Staff Hospitality Control Center */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute staffOnly>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminIndexRedirect />} />
              <Route path="bookings" element={<PermissionRoute anyOf={['bookings:read']}><AdminBookingsPage /></PermissionRoute>} />
              <Route path="rooms" element={<PermissionRoute anyOf={['rooms:read', 'housekeeping:manage']}><AdminRoomsPage /></PermissionRoute>} />
              <Route path="treks" element={<PermissionRoute anyOf={['treks:read', 'treks:guide']}><AdminTreksPage /></PermissionRoute>} />
              <Route path="customers" element={<PermissionRoute anyOf={['customers:manage']}><AdminCustomersPage /></PermissionRoute>} />
              <Route path="staff" element={<PermissionRoute anyOf={['staff:manage']}><AdminStaffPage /></PermissionRoute>} />
              <Route path="finance" element={<PermissionRoute anyOf={['finance:manage']}><AdminFinancePage /></PermissionRoute>} />
              <Route path="inquiries" element={<PermissionRoute anyOf={['bookings:manage', 'gallery:manage']}><AdminInquiriesReviewsPage /></PermissionRoute>} />
              <Route path="media" element={<PermissionRoute anyOf={['gallery:manage']}><AdminMediaPage /></PermissionRoute>} />
              <Route path="settings" element={<PermissionRoute anyOf={['settings:manage']}><AdminSettingsPage /></PermissionRoute>} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </SettingsProvider>
    </AuthProvider>
  );
}
