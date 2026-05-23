import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import StudentList from './pages/students/StudentList';
import StudentForm from './pages/students/StudentForm';
import CoachList from './pages/coaches/CoachList';
import CoachForm from './pages/coaches/CoachForm';
import CoachSalary from './pages/coaches/CoachSalary';
import FeeManagement from './pages/fees/FeeManagement';
import PaymentPage from './pages/fees/PaymentPage';
import Subscriptions from './pages/fees/Subscriptions';
import SlotManagement from './pages/slots/SlotManagement';
import Attendance from './pages/attendance/Attendance';
import Reports from './pages/reports/Reports';
import LandingPage from './pages/LandingPage';
import EnrollmentForm from './pages/EnrollmentForm';
import TrackApplication from './pages/TrackApplication';
import EnrollmentManagement from './pages/EnrollmentManagement';
import PaymentApprovals from './pages/PaymentApprovals';
import CoachAssignment from './pages/CoachAssignment';
import ProgramsAdmin from './pages/programs/ProgramsAdmin';
import Profile from './pages/Profile';

function Spinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-surface-50 dark:bg-surface-950">
      <div className="relative">
        <div className="w-14 h-14 rounded-full border-2 border-primary-100 dark:border-primary-900/30" />
        <div className="absolute inset-0 w-14 h-14 rounded-full border-2 border-transparent border-t-primary-500 animate-spin" />
        <div className="absolute inset-2 w-10 h-10 rounded-full border-2 border-transparent border-t-violet-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
      </div>
    </div>
  );
}

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      {/* Public pages — no auth needed */}
      <Route path="/home" element={<LandingPage />} />
      <Route path="/enroll" element={<EnrollmentForm />} />
      <Route path="/track" element={<TrackApplication />} />

      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/students" element={<PrivateRoute roles={['super_admin', 'admin']}><StudentList /></PrivateRoute>} />
      <Route path="/students/new" element={<PrivateRoute roles={['super_admin', 'admin']}><StudentForm /></PrivateRoute>} />
      <Route path="/students/:id/edit" element={<PrivateRoute roles={['super_admin', 'admin']}><StudentForm /></PrivateRoute>} />
      <Route path="/coaches" element={<PrivateRoute roles={['super_admin', 'admin']}><CoachList /></PrivateRoute>} />
      <Route path="/coaches/new" element={<PrivateRoute roles={['super_admin', 'admin']}><CoachForm /></PrivateRoute>} />
      <Route path="/coaches/:id/edit" element={<PrivateRoute roles={['super_admin', 'admin']}><CoachForm /></PrivateRoute>} />
      <Route path="/coaches/:id/salary" element={<PrivateRoute roles={['super_admin', 'admin']}><CoachSalary /></PrivateRoute>} />
      <Route path="/fees" element={<PrivateRoute roles={['super_admin', 'admin']}><FeeManagement /></PrivateRoute>} />
      <Route path="/fees/pay" element={<PrivateRoute roles={['super_admin', 'admin']}><PaymentPage /></PrivateRoute>} />
      <Route path="/fees/subscriptions" element={<PrivateRoute roles={['super_admin', 'admin']}><Subscriptions /></PrivateRoute>} />
      <Route path="/slots" element={<PrivateRoute roles={['super_admin', 'admin']}><SlotManagement /></PrivateRoute>} />
      <Route path="/attendance" element={<PrivateRoute><Attendance /></PrivateRoute>} />
      <Route path="/reports" element={<PrivateRoute roles={['super_admin', 'admin']}><Reports /></PrivateRoute>} />
      {/* Enrollment admin */}
      <Route path="/enrollments" element={<PrivateRoute roles={['super_admin', 'admin']}><EnrollmentManagement /></PrivateRoute>} />
      <Route path="/enrollments/payments" element={<PrivateRoute roles={['super_admin', 'admin']}><PaymentApprovals /></PrivateRoute>} />
      <Route path="/enrollments/assign" element={<PrivateRoute roles={['super_admin', 'admin']}><CoachAssignment /></PrivateRoute>} />
      {/* Programs */}
      <Route path="/programs" element={<PrivateRoute roles={['super_admin', 'admin']}><ProgramsAdmin /></PrivateRoute>} />
      {/* Profile — all authenticated roles */}
      <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: '14px',
                fontSize: '13px',
                fontWeight: '500',
                maxWidth: '400px',
                padding: '12px 16px',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.15)',
                background: 'rgba(15, 20, 32, 0.95)',
                color: '#f1f5f9',
                boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
              },
              success: {
                iconTheme: { primary: '#10b981', secondary: '#fff' },
                style: { borderLeft: '3px solid #10b981' },
              },
              error: {
                iconTheme: { primary: '#ef4444', secondary: '#fff' },
                style: { borderLeft: '3px solid #ef4444' },
              },
            }}
          />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
