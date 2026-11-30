# Clinic Management System

A clinic management application with a React/Vite client and an Express API backed by MySQL. It includes role based workflows for administrators, doctors, nurses, receptionists, lab technicians, pharmacists, and patients.

## Repository layout

- `client/` — React single page application. See [client/README.md](client/README.md) for a file by file guide to the client.
- `server/` — Express API, MySQL models, validation schemas, authentication, authorization, and backend tests.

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
| `server/` | `npm run dev` | Start the API with Nodemon. |
| `server/` | `npm start` | Start the API with Node.js. |
| `server/` | `npm test` | Run the backend Node test suite. |

## API notes

- API routes are mounted below `/api`.
- Login is `POST /api/auth/login`; the current authenticated user is `GET /api/auth/me`.
- Protected API requests use a bearer token in the `Authorization` header.
- The backend validates request payloads and enforces user roles and account status; client route guards are for navigation and do not replace backend authorization.
- CORS allows localhost development origins by default. Set `CLIENT_URL` to add the deployed client origin or a comma separated list of origins.

## Project details

- Client implementation and its files: [client/README.md](client/README.md).
- Backend routes, controllers, models, validators, and tests are organized in corresponding directories under `server/`.
