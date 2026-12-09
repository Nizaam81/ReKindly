# Rekindly frontend

Responsive React application for community donations and reuse.

See the [product and technical brief](../docs/PRD.md) for product scope,
architecture, and deployment requirements.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` if the backend is
   not running at `http://localhost:5000/api/v1`.
3. Start the backend from `Backend/`, then run `npm run dev` from this folder.

Use `npm run build` to create the production bundle and `npm run lint` to check
the frontend source.

## Structure

- `src/app/` configures Redux Toolkit and route-level lazy loading.
- `src/pages/` contains the landing, authentication, and dashboard views.
- `src/components/` contains shared UI and loading/error boundaries.
- `src/services/` contains the fetch client and API functions.
- `src/validations/` contains React Hook Form rules.
- `src/utils/` contains formatting helpers.

The API client reads `VITE_API_BASE_URL` and sends the current tab's session
token as a bearer token. Tokens are stored in tab-scoped `sessionStorage`, so
signing into different roles in separate tabs does not overwrite the other
tab's session. Donor and recipient workflows use the `/api/v1` backend.
Administrators can sign in at `/admin/login`; the backend only accepts
accounts provisioned with the admin role and flag.
