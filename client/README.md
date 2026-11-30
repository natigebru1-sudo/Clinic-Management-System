# Clinic Management System Client

The client is a React single page application built with Vite. It provides role based screens for clinic staff and patients and communicates with the Express API in `../server`.

## Run locally

Requirements: Node.js and npm.

```powershell
cd client
npm install
npm run dev
```

By default, API requests go to `http://localhost:5000/api`. To use a different backend URL, create `client/.env.local` and set:

```env
VITE_API_URL=http://localhost:5000/api
```

Available scripts:

- `npm run dev` starts the Vite development server.
- `npm run build` creates the production bundle in `dist/`.
- `npm run preview` serves the production bundle locally.
- `npm run lint` runs ESLint.

## Client files

### Application entry and routing

- `index.html` — HTML document Vite uses to mount the React application.
- `src/main.jsx` — React entry point; imports global CSS and renders the app.
- `src/App.jsx` — Declares application routes, role restrictions, and the auth/router providers.
- `src/index.css` — Global styles and Tailwind CSS entry.

### API access

- `src/api/http.js` — Shared `fetch` wrapper. Builds API URLs and query strings, adds JSON and bearer-token headers, parses responses, and reports API errors.
- `src/api/authApi.js` — Login, current-user lookup, user lookup, and staff/patient account creation requests.
- `src/api/directoryApi.js` — API methods for doctor, nurse, receptionist, patient, lab technician, and pharmacist directories.
- `src/api/clinicalApi.js` — API methods for appointments, medical records, prescriptions, services, lab orders, and bills.
- `src/api/response.js` — Extracts record arrays from the backend's named collection responses.

### Session and reusable data hooks

- `src/context/authContext.jsx` — Stores the signed-in session and provides login, logout, current-user refresh, and role checks.
- `src/hooks/useDirectory.js` — Loads and filters directory data and applies profile updates.

### Shared layout components

- `src/components/layout/appShell.jsx` — Shared authenticated page frame with navigation and page content.
- `src/components/layout/header.jsx` — Application header.
- `src/components/layout/navbar.jsx` — Main navigation links, including role-aware navigation.
- `src/components/layout/footer.jsx` — Shared footer.

### Shared common components

- `src/components/common/editProfileModal.jsx` — Reusable modal for editing fields on a selected record.
- `src/components/common/recordTable.jsx` — Reusable table for displaying records and optional row actions.
- `src/components/common/registerPatientModal.jsx` — Patient registration form used from the patient directory.
- `src/components/common/searchFilterBar.jsx` — Search box and optional filter controls for list pages.

### Shared UI components

- `src/components/ui/confirmModal.jsx` — Confirmation dialog for actions that need user confirmation.
- `src/components/ui/emptyStage.jsx` — Empty-state display for screens without records.
- `src/components/ui/statusBadge.jsx` — Badge styling for statuses and role labels.
- `src/components/protectedRoute.jsx` — Redirects unauthenticated users and blocks users without an allowed role.

### Pages

- `src/pages/aboutUs.jsx` — Public clinic information page.
- `src/pages/contactUs.jsx` — Public contact information page.
- `src/pages/loginPage.jsx` — Sign-in form.
- `src/pages/dashboardPage.jsx` — Role-aware overview with clinic activity and summary counts.
- `src/pages/adminPage.jsx` — Admin service catalog and pricing management.
- `src/pages/CreateAccountPage.jsx` — Admin form for creating staff or patient accounts.
- `src/pages/doctorsPage.jsx` — Doctor directory and profile editing.
- `src/pages/nursesPage.jsx` — Nurse directory and profile editing.
- `src/pages/receptionistsPage.jsx` — Receptionist directory and profile editing.
- `src/pages/patientPage.jsx` — Patient directory, profile editing, and patient registration.
- `src/pages/specialistDirectoryPage.jsx` — Shared directory screen for lab technicians and pharmacists.
- `src/pages/appointmentPage.jsx` — Appointment listing, booking, filtering, and editing.
- `src/pages/clinicalRecordsPage.jsx` — Medical record listing, creation, and editing.
- `src/pages/BillinPage.jsx` — Bill listing, filtering, and payment status actions.
- `src/pages/labOrdersPage.jsx` — Lab order creation, review, and editing.
- `src/pages/labTechnicianPage.jsx` — Lab technician work queue for processing tests and recording results.
- `src/pages/prescriptionsPage.jsx` — Prescription listing, creation, and editing.
- `src/pages/pharmacistPage.jsx` — Pharmacist queue for reviewing and dispensing prescriptions.

### Static assets

- `public/favicon.svg` — Browser tab icon.
- `public/icons.svg` — Shared SVG icon sprite.

### Tooling and dependencies

- `package.json` — Client dependencies and npm scripts.
- `package-lock.json` — Locked dependency versions for repeatable npm installs.
- `vite.config.js` — Vite and React plugin configuration.
- `eslint.config.js` — ESLint rules and language environment configuration.
- `.gitignore` — Files and generated output excluded from Git within the client project.

### Client tests

- `tests/unit-tests.test.js` — Unit-level client behavior checks.
- `tests/integration-tests.test.js` — Checks interactions between client features and API behavior.
- `tests/end-to-end-tests.test.js` — End-to-end workflow checks.
- `tests/security-access-control-tests.test.js` — Checks client access behavior for authenticated roles.

## Backend relationship

The client sends requests to the API paths and payload shapes implemented by `../server`. The API modules centralize those paths; pages use the modules rather than building request URLs directly. The backend remains responsible for authentication, validation, authorization, and data ownership checks.
