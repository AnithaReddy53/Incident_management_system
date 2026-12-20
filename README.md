# Fixo Dot Com — Incident Management

A role-based incident reporting and resolution application built with MongoDB, Express, React, and Node.js.

## Features

- JWT sign-in and user registration with bcrypt password hashing.
- Role-aware workspaces for admins, users, and IT employees.
- Users can submit incidents and follow their status and work notes.
- Admins can view all incidents, create IT employee accounts, and assign incidents.
- IT employees can see assigned work, update progress, add notes, and resolve incidents.
- REST API validation, centralized error handling, and MongoDB persistence.

## Requirements

- Node.js 20.19+ or 22.12+
- MongoDB Atlas connection URI (or a local MongoDB instance)

## Setup

1. Install root and app dependencies:

   ```sh
   npm install
   npm install --prefix backend
   npm install --prefix frontend
   ```

2. Edit the local `backend/.env` file (or copy `backend/.env.example` to create it). Replace `REPLACE_WITH_URL_ENCODED_DB_PASSWORD` in `MONGODB_URI` with your Atlas database password, URL-encoding reserved characters if needed. Set `JWT_SECRET` to a strong random value of at least 32 characters. Keep this file private; it is ignored by Git.
3. Start both apps:

   ```sh
   npm run dev
   ```

   The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:5000`.

## First admin

Public registration creates employee (`user`) accounts only. The Admin seed script reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from the environment, stores the account with role `admin`, and hashes its password through the existing bcrypt model hook. It will not create another Admin if one already exists. The script reads database settings from `backend/.env`; it does not change that file.

In PowerShell, from the project root, enter the details as temporary environment variables and run the seed script. The password prompt is hidden:

```powershell
$env:ADMIN_NAME = Read-Host "Admin name"
$env:ADMIN_EMAIL = Read-Host "Admin email"
$securePassword = Read-Host "Admin password" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
  $env:ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  npm run seed:admin --prefix backend
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  Remove-Item Env:ADMIN_NAME, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
}
```

Set `MONGODB_URI` in your existing `backend/.env` and configure `JWT_SECRET` to a private random value of at least 32 characters before starting the API. Do not replace or commit your `.env`. Sign in as Admin at `/adminlogin`; the Admin workspace is `/admin/dashboard`. From **Manage team** (or **Add IT employee** in the sidebar), select **Add IT Team member** and provide their name, email, and temporary password. The API assigns the IT role and bcrypt-hashes the password. IT Team members sign in at `/itlogin` and are sent to `/it/dashboard`. Employees use `/login` and `/workspace`.

## API overview

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a user account |
| POST | `/api/auth/login` | Public | Employee sign in |
| POST | `/api/auth/admin-login` | Public | Admin sign in |
| POST | `/api/auth/it-login` | Public | IT Team sign in |
| GET | `/api/auth/me` | Signed in | Read current account |
| GET | `/api/incidents` | Signed in | List incidents visible to the caller |
| POST | `/api/incidents` | User | Report an incident |
| GET | `/api/incidents/:id` | Signed in | Read an incident |
| PATCH | `/api/incidents/:id/assign` | Admin | Assign an IT employee |
| PATCH | `/api/incidents/:id/status` | Admin / assigned IT | Update status and add a work note |
| GET | `/api/users` | Admin | List accounts |
| POST | `/api/users/it-employee` | Admin | Create an IT Team account |
| PATCH | `/api/users/:id/active` | Admin | Enable or disable a non-admin account |

Incident statuses move through `Open → Assigned → In Progress → Resolved → Closed`. Users can view their own incidents; IT employees can view their assigned incidents; admins can view all incidents. Only admins can close a resolved incident.

## Production deployment

The frontend reads the API base from `VITE_API_URL`; `frontend/.env.production` points it at the Render API under `/api`. This file is intentionally ignored by Git because it is a local environment file. Set the same `VITE_API_URL` in the build environment if building in CI.

Build and deploy Firebase Hosting from the project root:

```powershell
npm --prefix frontend run build
firebase deploy --only hosting --project incident-management-syst-56fe4
```

The root `firebase.json` serves `frontend/dist`, Vite’s build output, and rewrites app routes to `index.html`. The source `frontend/public` directory is not the Vite build output.

Configure Render with root directory `backend`, build command `npm install`, and start command `npm start`. Set `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and `CLIENT_URL` (the Firebase origin) in Render’s environment. Render supplies `PORT`; the server retains port 5000 as its local fallback. Do not copy secrets into frontend environment variables or commit `.env` files.
