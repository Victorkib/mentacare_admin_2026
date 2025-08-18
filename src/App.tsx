'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Route, Routes } from 'react-router-dom';
import SignIn from './pages/Authentication/SignIn'; // Corrected path
import PageTitle from './components/PageTitle';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Calendar from './pages/Calendar';
import AdminSettings from './pages/Admin/AdminSettings';
import { useGetMeQuery } from './services/api'; // Import the new hook
import { setCredentials } from './features/auth/authSlice'; // Import setCredentials
import ProtectedRoute from './pages/Authentication/ProtectedRoute';
import ProfessionalPage from './pages/Professional/page';
import ProfessionalApplicationPage from './pages/Professional/[id]/page';
import ClientsPage from './pages/Clients/page';
import ClientProfile from './pages/Clients/[id]/page';
import PatientsPage from './pages/patients/Index';
import PatientHistory from './pages/patients/ViewHistory';
import TherapistAssignment from './pages/patients/AssignTherapist';
import PatientFlagging from './pages/patients/FlagPatient';
import PatientDocuments from './pages/patients/Documents';
import TherapistManagementPage from './pages/therapists';
import PatientAssignmentPage from './pages/therapists/assign-patients';
import TherapistPerformanceDashboard from './pages/therapists/performance';
import TherapistWeeklyCalendar from './pages/therapists/availability';
import SessionsDashboard from './pages/sessions/Index';
import SessionNotesDocumentsPage from './pages/sessions/notes';
import Loader from './common/Loader';
import DefaultLayout from './layout/DefaultLayout';
import Dashboard from './pages/Dashboard/ECommerce';

function App() {
  const dispatch = useDispatch();
  const {
    data: userInfo,
    isLoading: isMeLoading,
    isSuccess: isMeSuccess,
    isError: isMeError,
  } = useGetMeQuery(undefined, {
    // Skip fetching if already authenticated, or if we're on the sign-in page
    skip:
      useSelector((state: any) => state.auth.isAuthenticated) ||
      window.location.pathname.includes('/auth/signin'),
  });

  useEffect(() => {
    if (isMeSuccess && userInfo) {
      dispatch(setCredentials(userInfo));
    }
  }, [isMeSuccess, userInfo, dispatch]);

  // Determine overall loading state
  const isLoading = isMeLoading;

  return isLoading ? (
    <Loader />
  ) : (
    <DefaultLayout>
      <Routes>
        {/* Replace the /auth/signup route */}
        <Route
          path="/auth/signin"
          element={
            <>
              <PageTitle title="Signin | SerenityAI " />
              <SignIn />
            </>
          }
        />
        {/* Protected Admin Settings Route */}
        <Route
          path="/admin-settings"
          element={
            <ProtectedRoute allowedRoles={['super_admin']}>
              <>
                <PageTitle title="Admin Settings | SerenityAI" />
                <AdminSettings />
              </>
            </ProtectedRoute>
          }
        />
        {/* Make profile protected */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <>
                <PageTitle title="Profile | SerenityAI " />
                <Profile />
              </>
            </ProtectedRoute>
          }
        />
        {/* Add protection to other routes based on roles */}
        <Route
          path="/"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <>
                <PageTitle title="Serenity Care Dashboard" />
                <Dashboard />
              </>
            </ProtectedRoute>
          }
        />
        {/* Add protection to other routes */}
        <Route
          path="/professionals"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <ProfessionalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/professionals/:id"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <ProfessionalApplicationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/clients"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <ClientsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/clients/:id"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <ClientProfile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patients"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <PatientsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patients/:id/history"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <PatientHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patients/assign-therapist"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <TherapistAssignment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patients/flag"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <PatientFlagging />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patients/documents"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <PatientDocuments />
            </ProtectedRoute>
          }
        />

        <Route
          path="/therapists"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <TherapistManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/therapists/assign-patients"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <PatientAssignmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/therapists/performance"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <TherapistPerformanceDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/therapists/credentials"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <TherapistManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/therapists/credentials/:id"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <ProfessionalApplicationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/therapists/availability"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <TherapistWeeklyCalendar />
            </ProtectedRoute>
          }
        />

        <Route
          path="/sessions"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <SessionsDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sessions/notes"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <SessionNotesDocumentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/calendar"
          element={
            <ProtectedRoute
              allowedRoles={['super_admin', 'admin', 'therapist']}
            >
              <>
                <PageTitle title="Calendar | SerenityAI" />
                <Calendar />
              </>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRoles={['super_admin', 'admin']}>
              <>
                <PageTitle title="Settings | SerenityAI " />
                <Settings />
              </>
            </ProtectedRoute>
          }
        />
      </Routes>
    </DefaultLayout>
  );
}

export default App;
