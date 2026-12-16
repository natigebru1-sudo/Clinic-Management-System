# Clinic Management System

A clinic management application with a React/Vite client and an Express API backed by MySQL. It includes role based workflows for administrators, doctors, nurses, receptionists, lab technicians, pharmacists, and patients.

## Repository layout

- `client/` — React single page application. See [client/README.md](client/README.md) for a file by file guide to the client.
- `server/` — Express API, MySQL models, validation schemas, authentication, authorization, and backend tests.

The application supports account and profile management, appointments, clinical records, prescriptions, laboratory orders, billing, and role based dashboards. Nurses can manage their assigned patient care tasks through the nurse assignments screen.

## Requirements

- Node.js and npm.
- MySQL server and a database for the application.

## Configure the backend

Create `server/.env` with the settings below. Keep credentials and signing secrets private; do not commit the environment file.

```env
PORT=5000
DB_HOST=localhost
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=clinic_management
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

The database name must contain only letters, numbers, and underscores. The backend creates its tables and seeds default records when it starts, so the configured database user needs the required database permissions.

Start the API:

```powershell
cd server
npm install
npm run dev
```

The API listens on port `5000` by default. Its health endpoint is `http://localhost:5000/api/health`.

## Configure and run the client

The client uses `http://localhost:5000/api` by default. To override this, create `client/.env.local`:

```env
VITE_API_URL=http://localhost:5000/api
```

Then start the development server:

```powershell
cd client
npm install
npm run dev
```

Vite normally serves the client at `http://localhost:5173`, an origin allowed by the backend's default CORS configuration.

## Useful commands

Run these from the relevant project directory:

| Directory | Command | Purpose |
| --- | --- | --- |
| `client/` | `npm run dev` | Start the Vite development server. |
| `client/` | `npm run build` | Build the production client into `client/dist/`. |
| `client/` | `npm run preview` | Preview the production client locally. |
| `client/` | `npm run lint` | Run ESLint over the client. |
| `client/` | `npm test` | Run the client unit and component tests. |
| `client/` | `npm run test:e2e` | Run browser workflows with Playwright and Chromium. |
| `client/` | `npm run test:e2e:install` | Install the Chromium browser used by Playwright. |
| `server/` | `npm run dev` | Start the API with Nodemon. |
| `server/` | `npm start` | Start the API with Node.js. |
| `server/` | `npm test` | Run the backend Node test suite. |
| `server/` | `npm run test:unit` | Run backend unit tests. |
| `server/` | `npm run test:api` | Start an API configured for a separate `_test` database and run the API tests. |

Before running `test:api`, create the separate test database from the `server/` directory with `npm run db:test:create`. The command creates `clinic_management_test` if it does not exist, using the MySQL connection settings in `server/.env`; the configured MySQL user needs permission to create databases. It never drops or modifies an existing database. The API runner applies the schema and test seed data when it starts, overrides `DB_NAME`, refuses database names without the `_test` suffix, and uses the backend credentials from `server/.env`. Set `TEST_DB_NAME` to select another dedicated test database. Never point API tests at the clinic database.

The Playwright workflow also uses the dedicated test database and starts the API and client automatically. Set `TEST_DB_NAME` if you use a different `_test` database. The default test administrator credentials are local test values and should not be used outside the test environment.

## API notes

- API routes are mounted below `/api`.
- Nurse assignments are available below `/api/nurse-patient-assignments`; access is limited by role and assignment ownership.
- Login is `POST /api/auth/login`; the current authenticated user is `GET /api/auth/me`.
- Protected API requests use a bearer token in the `Authorization` header.
- The backend validates request payloads and enforces user roles and account status; client route guards are for navigation and do not replace backend authorization.
- CORS allows localhost development origins by default. Set `CLIENT_URL` to add the deployed client origin or a comma separated list of origins.

## Project details

- Client implementation and its files: [client/README.md](client/README.md).
- Backend routes, controllers, models, validators, and tests are organized in corresponding directories under `server/`.
- Patient profiles currently require a linked login account (`patient.user_id` is required); walk-in patients without portal accounts are not supported. Patient phone numbers are optional by design.
- Profile creation is handled with user creation in a single backend transaction, using the role to create the matching profile table row.
- Billing keeps `bill.total_amount` as a deliberate denormalized cached total for fast bill reads. Bill item changes recalculate it in the same transaction, and each item's `unit_price` snapshots the service price at the time the item is added.
- Database upgrades are recorded in `schema_migrations`; new schema changes should be added as versioned migrations. MySQL 8.0.16 or later is required for generated appointment slot keys and enforced CHECK constraints.
