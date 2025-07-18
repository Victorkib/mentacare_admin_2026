import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';

import Loader from './common/Loader';
import PageTitle from './components/PageTitle';
import SignIn from './pages/Authentication/SignIn';
import SignUp from './pages/Authentication/SignUp';
import Calendar from './pages/Calendar';
import Chart from './pages/Chart';
import ECommerce from './pages/Dashboard/ECommerce';
import FormElements from './pages/Form/FormElements';
import FormLayout from './pages/Form/FormLayout';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Tables from './pages/Tables';
import Alerts from './pages/UiElements/Alerts';
import Buttons from './pages/UiElements/Buttons';
import DefaultLayout from './layout/DefaultLayout';
import ClientsPage from './pages/Clients/page';
import ClientProfile from './pages/Clients/[id]/page';
import ProfessionalPage from './pages/Professional/page';
import ProfessionalApplicationPage from './pages/Professional/[id]/page';
import PatientsPage from './pages/patients/Index';
import PatientHistory from './pages/patients/ViewHistory';
import TherapistAssignment from './pages/patients/AssignTherapist';
import PatientFlagging from './pages/patients/FlagPatient';
import PatientDocuments from './pages/patients/Documents';
import TherapistManagementPage from './pages/therapists';
import PatientAssignmentPage from './pages/therapists/assign-patients';
import TherapistPerformanceDashboard from './pages/therapists/performance';
import TherapistWeeklyCalendar from './pages/therapists/availability';
import SessionsDashboard from '@/pages/sessions';
import SessionNotesDocumentsPage from '@/pages/sessions/notes.tsx';

function App() {
  const [loading, setLoading] = useState<boolean>(true);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    setTimeout(() => setLoading(false), 1000);
  }, []);

  return loading ? (
    <Loader />
  ) : (
    <DefaultLayout>
      <Routes>
        <Route
          index
          element={
            <>
              <PageTitle title="Serenity Care Dashboard" />
              <ECommerce />
            </>
          }
        />
        {/* Add new Professional route */}
        <Route
          path="/professionals"
          element={<ProfessionalPage />}
        />
        {/* Add new Professional route */}
        <Route
          path="/professionals/:id"
          element={<ProfessionalApplicationPage />}
        />
        {/* Add new Clients route */}
        <Route
          path="/clients"
          element={<ClientsPage />}
        />
        <Route path="/clients/:id"
          element={<ClientProfile />}
        />
        <Route path="/patients" element={<PatientsPage />} />
        <Route path="/patients/:id/history" element={<PatientHistory />} />
        <Route path="/patients/assign-therapist" element={<TherapistAssignment />} />
        <Route path="/patients/flag" element={<PatientFlagging />} />
        <Route path="/patients/documents" element={<PatientDocuments />} />

        <Route path="/therapists" element={<TherapistManagementPage />} />
        <Route path="/therapists/assign-patients" element={<PatientAssignmentPage />} />
        <Route path="/therapists/performance" element={<TherapistPerformanceDashboard />} />
        <Route path="/therapists/credentials" element={<TherapistManagementPage />} />
        <Route path="/therapists/credentials/:id" element={<ProfessionalApplicationPage />} />
        <Route path="/therapists/availability" element={<TherapistWeeklyCalendar />} />

        <Route path="/sessions" element={<SessionsDashboard />} />
        <Route path="/sessions/notes" element={<SessionNotesDocumentsPage />} />

        <Route
          path="/calendar"
          element={
            <>
              <PageTitle title="Calendar | SerenityAI" />
              <Calendar />
            </>
          }
        />
        <Route
          path="/profile"
          element={
            <>
              <PageTitle title="Profile | SerenityAI " />
              <Profile />
            </>
          }
        />
        {/*<Route*/}
        {/*  path="/forms/form-elements"*/}
        {/*  element={*/}
        {/*    <>*/}
        {/*      <PageTitle title="Form Elements | SerenityAI " />*/}
        {/*      <FormElements />*/}
        {/*    </>*/}
        {/*  }*/}
        {/*/>*/}
        {/*<Route*/}
        {/*  path="/forms/form-layout"*/}
        {/*  element={*/}
        {/*    <>*/}
        {/*      <PageTitle title="Form Layout | SerenityAI " />*/}
        {/*      <FormLayout />*/}
        {/*    </>*/}
        {/*  }*/}
        {/*/>*/}
        {/*<Route*/}
        {/*  path="/tables"*/}
        {/*  element={*/}
        {/*    <>*/}
        {/*      <PageTitle title="Tables | SerenityAI " />*/}
        {/*      <Tables />*/}
        {/*    </>*/}
        {/*  }*/}
        {/*/>*/}
        <Route
          path="/settings"
          element={
            <>
              <PageTitle title="Settings | SerenityAI " />
              <Settings />
            </>
          }
        />
        {/*<Route*/}
        {/*  path="/chart"*/}
        {/*  element={*/}
        {/*    <>*/}
        {/*      <PageTitle title="Basic Chart | SerenityAI " />*/}
        {/*      <Chart />*/}
        {/*    </>*/}
        {/*  }*/}
        {/*/>*/}
        {/*<Route*/}
        {/*  path="/ui/alerts"*/}
        {/*  element={*/}
        {/*    <>*/}
        {/*      <PageTitle title="Alerts | SerenityAI " />*/}
        {/*      <Alerts />*/}
        {/*    </>*/}
        {/*  }*/}
        {/*/>*/}
        {/*<Route*/}
        {/*  path="/ui/buttons"*/}
        {/*  element={*/}
        {/*    <>*/}
        {/*      <PageTitle title="Buttons | SerenityAI " />*/}
        {/*      <Buttons />*/}
        {/*    </>*/}
        {/*  }*/}
        {/*/>*/}
        <Route
          path="/auth/signin"
          element={
            <>
              <PageTitle title="Signin | SerenityAI " />
              <SignIn />
            </>
          }
        />
        <Route
          path="/auth/signup"
          element={
            <>
              <PageTitle title="Signup | SerenityAI " />
              <SignUp />
            </>
          }
        />
      </Routes>
    </DefaultLayout>
  );
}

export default App;
