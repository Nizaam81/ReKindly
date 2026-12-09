# Rekindly — Product and Technical Brief

## Product summary

Rekindly is a responsive web platform that helps donors pass useful clothes
and household items to verified NGOs, orphanages, and individual beneficiaries.
The platform coordinates doorstep pickup, status updates, and transparent
handoffs. It does not process payments or arrange resale.

**Phase 1 status:** Core donor, partner, and admin workflows are implemented.
The production checklist at the end of this document remains to be completed
for each deployment environment.

## Goals

- Make it straightforward for donors to list usable items and request pickup.
- Let verified community partners manage requests and collection progress.
- Give donors clear status history, notifications, and public partner feedback.
- Give admins tools to verify partners, manage categories, resolve reports, and
  monitor platform activity.
- Show transparent, privacy-conscious public partner and impact information.

## Roles

| Role | Capabilities |
| --- | --- |
| Donor | Manage profile and pickup addresses; create and track donations; cancel a request before collection; report an issue; rate a completed handoff; export personal donation history. |
| Recipient / partner | Apply for onboarding and verification; manage a partner profile; accept or decline new requests; schedule or reschedule pickup; advance collection status; report an issue. |
| Admin | Verify or reject partner applications; manage donation categories; review issue reports; view platform KPIs and donation reports. |
| Public visitor | Browse active verified partners and public reviews; view aggregate community impact; register or sign in. |

Admin access is provisioned through the backend seed script or an authorized
database operation. Admin records use the shared User model with
`role: "admin"` and `isAdmin: true`; passwords remain scrypt hashes. Public
registration cannot create or promote an admin account.

## Primary workflows

### Donor

1. Register or sign in and maintain a profile and pickup addresses.
2. Browse verified partners, then create a donation with item category, type,
   quantity, condition, pickup address, preferred date, and time slot.
3. Follow collection status and notifications in the dashboard.
4. Cancel before collection if needed; after completion, optionally leave one
   1–5 star review with a public comment.
5. Search and filter donation history or export the complete history as CSV.

### Partner

1. Register as a recipient, submit an organization or beneficiary profile, and
   wait for admin verification.
2. Once verified, review incoming requests. Accept a request or decline it
   with a reason visible to the donor.
3. Schedule or reschedule a pickup, then advance it through collection,
   receipt, and completion.

### Admin

1. Review partner applications and verify or reject them with a note.
2. Maintain categories and item types, review issue reports, and monitor
   donation activity.
3. View KPIs and export donation reports as CSV.

## Collection status lifecycle

```text
requested → accepted → scheduled → collected → received → completed
     ├──────────────→ declined
     └──────────────→ cancelled
accepted ───────────→ cancelled
scheduled ──────────→ cancelled
scheduled ──────────→ scheduled (partner/admin reschedule)
```

Donors can cancel before collection. Verified partners can decline a new
request with a required reason. Only authorized partners or admins can advance
collection status or change a scheduled pickup. Status updates are stored and
shown in donation tracking; this is not a WebSocket-based real-time feed.

## Functional requirements and acceptance

- Only active, verified partners can receive new donation requests.
- A donor can only view and manage their own donations and pickup locations.
- A partner can only manage requests assigned to its verified profile.
- Collection transitions and review eligibility are checked by the backend.
- A donor can submit at most one rating per completed donation.
- Public partner reviews do not expose reviewer identity.
- Public impact counts include active verified partners, completed handoffs,
  and item quantities attached to completed donations only.
- Issue reports are linked to donations; admins can review them and provide a
  resolution note to the reporter.
- CSV output is escaped against spreadsheet formula injection. The admin
  report avoids donor email and street address; donor exports contain only
  that donor's authorized history.
- API failures return a consistent JSON error response; user-facing forms and
  dashboards provide validation, loading, empty, and error states.

## Out of scope

- Native iOS or Android applications.
- Monetary donations, payments, fundraising, or financial transactions.
- Auctions, resale, or marketplace listings.
- Email or SMS delivery. Notifications are in-app in the current release.

## KPIs

| Metric | Definition |
| --- | --- |
| Registered donors | Active user accounts with the donor role. |
| Community partners | Active partner profiles; the public impact endpoint counts only verified active profiles. |
| Donations collected | Donations in collected, received, or completed status. |
| Donations distributed | Donations in completed status. |
| Repeat donor rate | Donors with more than one non-cancelled, non-declined donation divided by donors with at least one such donation. |
| Average collection time | Mean time from collection request creation to `collectedAt`, for requests with a valid collection timestamp. |
| User satisfaction | Mean 1–5 rating for completed donations that have a donor review, with response count. |
| Public items reused | Sum of item quantities linked to completed donations. |

## Technical overview

### Frontend

- React and Vite application under `Front-end/`.
- Redux Toolkit for shared authentication state.
- React Router routes are lazy-loaded; the dashboard is protected by
  authentication.
- React Hook Form handles user forms and field validation.
- `src/services/` contains the API client and endpoint functions.
- `src/components/`, `src/pages/`, and `src/utils/` hold reusable UI, route
  views, and helpers.
- API base URL is configured with `VITE_API_BASE_URL` at build time.

### Backend

- Node.js, Express, and Mongoose API under `Backend/`.
- REST endpoints use the `/api/v1` prefix and JSON request/response bodies.
- MVC layout separates `config/`, `models/`, `controllers/`, `routes/`, and
  `middleware/`.
- MongoDB connection configuration is in `Backend/config/`.
- Passwords are stored as scrypt hashes. Login and registration issue
  seven-day HS256 JWTs; MongoDB stores their hashes in revocable sessions.
  Requests load the current user and role from MongoDB rather than trusting a
  role claim in the token. Admin sign-in uses a separate login endpoint and
  requires both the admin role and `isAdmin` flag. The frontend persists each
  tab's bearer token in `sessionStorage` and sends it in the `Authorization`
  header.
- A success response has the form `{ "success": true, "data": ... }`.
  Errors use `{ "success": false, "message": "..." }`, with validation details
  where applicable.

### Main API groups

| Prefix | Purpose |
| --- | --- |
| `/api/v1/auth` | Registration, donor/recipient login, admin login, current account, profile, logout. |
| `/api/v1/beneficiaries` | Verified partner directory, onboarding, profile, public reviews, admin verification. |
| `/api/v1/donations` | Donation history, creation, collection requests, status changes, donor reviews. |
| `/api/v1/locations` | Authenticated pickup-address management. |
| `/api/v1/categories` and `/api/v1/admin/categories` | Public active categories and admin category management. |
| `/api/v1/complaints` and `/api/v1/admin/complaints` | Issue reports and admin review. |
| `/api/v1/notifications` | In-app notifications and read state. |
| `/api/v1/admin` | Admin dashboard summary and partner list. |
| `/api/v1/impact` | Public aggregate impact counts. |

See the [backend API notes](../Backend/README.md) for endpoint details and the
[frontend setup notes](../Front-end/README.md) for local development.

## Local development and validation

1. Install dependencies in `Backend/` and `Front-end/`.
2. Configure `Backend/.env` from `.env.example`, including
   `MONGODB_CONNECTION_STRING` and a unique `JWT_SECRET` of at least 32 random
   bytes; configure `Front-end/.env` with
   `VITE_API_BASE_URL` if the API is not at its default local address.
3. Start the backend with `npm run dev` in `Backend/`; start the frontend with
   `npm run dev` in `Front-end/`.
4. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) before
   `npm run seed` when provisioning the initial administrator.
5. Run `npm test` in `Backend/`, then `npm run lint` and `npm run build` in
   `Front-end/`.

## Production deployment checklist

- [ ] Provision production MongoDB with a least-privilege application user,
  backups, and a tested restore procedure.
- [ ] Set production `MONGODB_CONNECTION_STRING`, `JWT_SECRET`, `PORT`, and
  the frontend build-time `VITE_API_BASE_URL`; keep secrets out of source
  control.
- [ ] Restrict backend CORS to the deployed frontend origin. The current local
  Express setup uses permissive CORS and should not be exposed unchanged.
- [ ] Serve the frontend over HTTPS and deploy the API behind HTTPS.
- [ ] Provision the first admin securely and verify admin access.
- [ ] Run backend tests, frontend lint/build, and end-to-end donor, partner, and
  admin smoke tests against the deployment.
- [ ] Verify registration, login/logout, partner verification, donation
  creation, cancellation/decline/rescheduling, completion, review submission,
  issue reporting, notifications, and CSV downloads.
- [ ] Configure production logging, monitoring, and an operational process for
  database or API outages.
- [ ] If email or SMS notifications are required, select and configure a
  provider; neither is integrated in the current release.
