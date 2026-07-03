import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastStateProvider } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { ProtectedRoute, PublicRoute } from '@/components/auth/ProtectedRoute';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import LoginPage from '@/pages/Login';
import AdminDashboard from '@/pages/dashboards/AdminDashboard';
import DoctorDashboard from '@/pages/dashboards/DoctorDashboard';
import NurseDashboard from '@/pages/dashboards/NurseDashboard';
import ReceptionistDashboard from '@/pages/dashboards/ReceptionistDashboard';
import PatientDashboard from '@/pages/dashboards/PatientDashboard';
import { ROLES } from '@/lib/constants';

function App() {
  return (
    <ThemeProvider>
      <ToastStateProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginPage />
                  </PublicRoute>
                }
              />

              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                {/* Admin Dashboard & Sub-modules */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/*"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Doctor Dashboard & Sub-modules */}
                <Route
                  path="/doctor"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.DOCTOR]}>
                      <DoctorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/*"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.DOCTOR]}>
                      <DoctorDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Nurse Dashboard & Sub-modules */}
                <Route
                  path="/nurse"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.NURSE]}>
                      <NurseDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/nurse/*"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.NURSE]}>
                      <NurseDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Receptionist Dashboard & Sub-modules */}
                <Route
                  path="/receptionist"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]}>
                      <ReceptionistDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/receptionist/*"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]}>
                      <ReceptionistDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Patient Dashboard & Sub-modules */}
                <Route
                  path="/patient"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
                      <PatientDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/patient/*"
                  element={
                    <ProtectedRoute allowedRoles={[ROLES.PATIENT]}>
                      <PatientDashboard />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
            <Toaster />
          </BrowserRouter>
        </AuthProvider>
      </ToastStateProvider>
    </ThemeProvider>
  );
}

export default App;
