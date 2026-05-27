import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Auth
import Landing        from './pages/Landing';
import Login          from './pages/auth/Login';
import Register       from './pages/auth/Register';
import PhoneLogin     from './pages/auth/PhoneLogin';
import VerifyEmail    from './pages/auth/VerifyEmail';
import ResetPassword  from './pages/auth/ResetPassword';

// Customer
import Home              from './pages/customer/Home';
import SearchResults     from './pages/customer/SearchResults';
import ProviderProfile   from './pages/customer/ProviderProfile';
import BookingPage       from './pages/customer/BookingPage';
import MyBookings        from './pages/customer/MyBookings';
import Chat              from './pages/customer/Chat';
import ReviewPage        from './pages/customer/ReviewPage';
import UserProfile       from './pages/customer/UserProfile';

// Provider
import ProviderDashboard   from './pages/provider/Dashboard';
import ProviderBookings    from './pages/provider/Bookings';
import ProviderEarnings    from './pages/provider/Earnings';
import ProviderProfilePage from './pages/provider/Profile';

// Admin
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers     from './pages/admin/Users';
import AdminProviders from './pages/admin/Providers';

function PrivateRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Satoshi,sans-serif' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:48, marginBottom:12, animation:'float 2s ease-in-out infinite' }}>🔧</div>
        <div style={{ color:'#8A8A8A' }}>Loading FixIt...</div>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

// Smart dashboard redirect based on role
function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin')    return <Navigate to="/admin" replace />;
  if (user.role === 'provider') return <Navigate to="/provider/dashboard" replace />;
  return <Navigate to="/home" replace />;
}

import ContactUs      from './pages/ContactUs';
import LocateMap      from './pages/LocateMap';
import UserDetails    from './pages/admin/UserDetails';
import ProviderDetails from './pages/admin/ProviderDetails';

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"                      element={<Landing />} />
      <Route path="/login"                 element={<Login />} />
      <Route path="/register"              element={<Register />} />
      <Route path="/phone-login"           element={<PhoneLogin />} />
      <Route path="/verify-email/:token"   element={<VerifyEmail />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/contact"               element={<ContactUs />} />
      <Route path="/locate"                element={<LocateMap />} />
      <Route path="/dashboard"             element={<DashboardRedirect />} />

      {/* Shared */}
      <Route path="/chat/:bookingId" element={<PrivateRoute><Chat /></PrivateRoute>} />

      {/* Customer */}
      <Route path="/home"                  element={<PrivateRoute role="customer"><Home /></PrivateRoute>} />
      <Route path="/search"                element={<PrivateRoute role="customer"><SearchResults /></PrivateRoute>} />
      <Route path="/provider/:id"          element={<PrivateRoute role="customer"><ProviderProfile /></PrivateRoute>} />
      <Route path="/book/:id"              element={<PrivateRoute role="customer"><BookingPage /></PrivateRoute>} />
      <Route path="/my-bookings"           element={<PrivateRoute role="customer"><MyBookings /></PrivateRoute>} />
      <Route path="/review/:bookingId"     element={<PrivateRoute role="customer"><ReviewPage /></PrivateRoute>} />
      <Route path="/profile"               element={<PrivateRoute role="customer"><UserProfile /></PrivateRoute>} />

      {/* Provider */}
      <Route path="/provider/dashboard"   element={<PrivateRoute role="provider"><ProviderDashboard /></PrivateRoute>} />
      <Route path="/provider/bookings"    element={<PrivateRoute role="provider"><ProviderBookings /></PrivateRoute>} />
      <Route path="/provider/earnings"    element={<PrivateRoute role="provider"><ProviderEarnings /></PrivateRoute>} />
      <Route path="/provider/profile"     element={<PrivateRoute role="provider"><ProviderProfilePage /></PrivateRoute>} />

      {/* Admin */}
      <Route path="/admin"               element={<PrivateRoute role="admin"><AdminDashboard /></PrivateRoute>} />
      <Route path="/admin/users"         element={<PrivateRoute role="admin"><AdminUsers /></PrivateRoute>} />
      <Route path="/admin/users/:id"     element={<PrivateRoute role="admin"><UserDetails /></PrivateRoute>} />
      <Route path="/admin/providers"     element={<PrivateRoute role="admin"><AdminProviders /></PrivateRoute>} />
      <Route path="/admin/providers/:id" element={<PrivateRoute role="admin"><ProviderDetails /></PrivateRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-center" toastOptions={{
          style: { fontFamily:'Satoshi,sans-serif', fontWeight:600, borderRadius:12, fontSize:14 },
          success: { iconTheme: { primary:'#FF4500', secondary:'#fff' } },
        }} />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
