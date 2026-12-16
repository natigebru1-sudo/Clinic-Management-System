import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AuthProvider } from "./context/authContext.jsx";
import ProtectedRoute from "./components/protectedRoute.jsx";

import AboutUs from "./pages/aboutUs.jsx";
import ContactUs from "./pages/contactUs.jsx";
import LoginPage from "./pages/loginPage.jsx";
import DashboardPage from "./pages/dashboardPage.jsx";
import AdminPage from "./pages/adminPage.jsx";
import CreateAccountPage from "./pages/CreateAccountPage.jsx";
import DoctorsPage from "./pages/doctorsPage.jsx";
import NursesPage from "./pages/nursesPage.jsx";
import ReceptionistsPage from "./pages/receptionistsPage.jsx";
import AppointmentPage from "./pages/appointmentPage.jsx";
import ClinicalRecordsPage from "./pages/clinicalRecordsPage.jsx";
import BillinPage from "./pages/BillinPage.jsx";
import PatientPage from "./pages/patientPage.jsx";

import SpecialistDirectoryPage from "./pages/specialistDirectoryPage.jsx";
import LabOrdersPage from "./pages/labOrdersPage.jsx";
import PrescriptionsPage from "./pages/prescriptionsPage.jsx";
import LabTechnicianPage from "./pages/labTechnicianPage.jsx";
import PharmacistPage from "./pages/pharmacistPage.jsx";
import NurseAssignmentsPage from "./pages/NurseAssignmentsPage.jsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/create-account"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <CreateAccountPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/doctors"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "doctor", "nurse", "receptionist"]}
              >
                <DoctorsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/nurses"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "doctor", "nurse", "receptionist"]}
              >
                <NursesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/receptionists"
            element={
              <ProtectedRoute allowedRoles={["admin", "receptionist"]}>
                <ReceptionistsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/appointments"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "admin",
                  "doctor",
                  "nurse",
                  "receptionist",
                  "patient",
                ]}
              >
                <AppointmentPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/records"
            element={
              <ProtectedRoute allowedRoles={["admin", "doctor"]}>
                <ClinicalRecordsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/nurse-assignments"
            element={
              <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
                <NurseAssignmentsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/billing"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "receptionist", "patient"]}
              >
                <BillinPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/patients"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "doctor", "nurse", "receptionist"]}
              >
                <PatientPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/lab-technicians"
            element={
              <ProtectedRoute
                allowedRoles={["admin", "lab_technician"]}
              >
                <SpecialistDirectoryPage resourceName="labTechnicians" />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pharmacists"
            element={
              <ProtectedRoute allowedRoles={["admin", "pharmacist"]}>
                <SpecialistDirectoryPage resourceName="pharmacists" />
              </ProtectedRoute>
            }
          />

          <Route
            path="/lab-orders"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "admin",
                  "doctor",
                  "nurse",
                  "lab_technician",
                  "patient",
                ]}
              >
                <LabOrdersPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/lab-work"
            element={
              <ProtectedRoute allowedRoles={["lab_technician"]}>
                <LabTechnicianPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/prescriptions"
            element={
              <ProtectedRoute
                allowedRoles={[
                  "admin",
                  "doctor",
                  "nurse",
                  "pharmacist",
                  "patient",
                ]}
              >
                <PrescriptionsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pharmacy-work"
            element={
              <ProtectedRoute allowedRoles={["pharmacist"]}>
                <PharmacistPage />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
