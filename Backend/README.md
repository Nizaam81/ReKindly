# Rekindly backend

See the [product and technical brief](../docs/PRD.md) for Phase 1 scope,
architecture, KPI definitions, and the production checklist.

## Run locally

Install dependencies with `npm install`, configure `MONGODB_CONNECTION_STRING`
and a unique `JWT_SECRET` of at least 32 random bytes in `Backend/.env`, then
run `npm run dev` from this directory for watch mode, or `npm start` without
watch mode. Generate a secret with
`node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"`
and keep it out of source control. The API listens on port `5000` by default;
set `PORT` to override it.

The server connects to MongoDB before accepting requests and exits with a
startup error if the connection cannot be established.
Run `npm test` from this directory for the backend HTTP smoke tests.
Copy `.env.example` to `.env` for a local configuration template. Set
`ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) before running
`npm run seed` to provision an administrator. The admin account is stored in
the `User` collection with `role: "admin"` and `isAdmin: true`; its password is
stored as a scrypt `passwordHash`, never as plaintext. The seed command also
uses reserved `.test` email addresses for its sample donor and recipient and is
safe to rerun.

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
`CLOUDINARY_API_SECRET` in `Backend/.env` to enable private NGO verification
document uploads. Documents are limited to PDF, JPG, or PNG files up to 5 MB;
only administrators can request a short-lived download link.

## Structure

- `config/` contains external service configuration, including MongoDB.
- `controllers/` contains request handling and business logic.
- `middleware/` contains request validation, authorization, and error handling.
- `models/` contains Mongoose models.
- `routes/` maps HTTP endpoints to controllers.
- `validations/` contains request-body validation rules.
- `scripts/` contains local data seeding utilities.

Unhandled API errors use the JSON shape
`{ "success": false, "message": "..." }`. Internal errors are logged on the
server and returned without exposing implementation details.

## Initial API

- `POST /api/v1/auth/register` and `POST /api/v1/auth/login` for donor and
  recipient accounts; administrator sign-in uses
  `POST /api/v1/auth/admin/login`
- `GET /api/v1/auth/me`, `PATCH /api/v1/auth/profile`, and
  `POST /api/v1/auth/logout`; profile updates support name and phone while
  sign-in email remains unchanged
- `GET /api/v1/beneficiaries` lists verified recipients; recipients onboard at
  `POST /api/v1/beneficiaries/onboarding` and edit their details at
  `PATCH /api/v1/beneficiaries/me`; profile changes return the partner to
  pending verification
- Admins verify profiles with `PATCH /api/v1/beneficiaries/:id/verification`
- Admin-only workspace data is available at `GET /api/v1/admin/dashboard` and
  `GET /api/v1/admin/beneficiaries`
- Active donation categories and item types are listed at
  `GET /api/v1/categories`; admins manage them at `/api/v1/admin/categories`
  with `GET`, `POST`, and `PATCH /:id`. Categories are deactivated rather than
  deleted so past donation records remain intact. Run `npm run seed` to add the
  initial Clothing and Household categories without overwriting later edits.
- Authenticated users manage pickup locations at `/api/v1/locations`, mark a
  location as their default with `PATCH /:id/default`, and delete locations
  that are not referenced in donation history with `DELETE /:id`
- Donors create donations at `POST /api/v1/donations`; users view authorized
  donation history at `GET /api/v1/donations`. Donors can submit one 1–5 star
  review with an optional public comment for each completed donation at
  `POST /api/v1/donations/:id/review`.
- Public partner feedback is available at
  `GET /api/v1/beneficiaries/:id/reviews` for verified, active partners. The
  response includes an average and total rating count plus up to 50 recent
  reviews; reviewer identity is not included.
- Public impact counts are available at `GET /api/v1/impact`. They include
  active verified partners, completed handoffs, and quantities of items from
  completed donations only.
- `GET /api/v1/donations/collections` lists authorized collection requests;
  status transitions use `PATCH /api/v1/donations/collections/:id/status`.
  Donors may cancel a request before collection; recipients advance it through
  acceptance, scheduling, collection, receipt, and completion. Verified
  recipients may decline a new request with a reason, which is retained in
  tracking and included in the donor notification. A partner can also update a
  scheduled pickup's date or time slot; the donor receives the new schedule.
- Donors and registered recipients can submit donation-linked issue reports at
  `POST /api/v1/complaints` and view their latest 50 reports at
  `GET /api/v1/complaints`. Admins review the latest 100 at
  `GET /api/v1/admin/complaints` and update status/notes with
  `PATCH /api/v1/admin/complaints/:id`; closing a report requires a note shared
  with its reporter.
- `GET /api/v1/notifications` lists the latest 50 notifications and unread
  count; use `PATCH /api/v1/notifications/:id/read` or
  `PATCH /api/v1/notifications/read-all` to update read state

In-app notifications are created for new donation requests, collection status
changes, partner applications, verification decisions, and issue report
creation/review. Notifications are scoped to the signed-in user and retained as
individual records.

The admin dashboard reports registered donors and partners, donation and
collection totals, repeat-donor rate, average time from request creation to
collection, and average satisfaction from completed-donation reviews with the
number of rating responses.

Registration creates donor or recipient accounts only. Passwords are stored as
scrypt hashes. Login and registration return seven-day HS256 JWTs; their hashes
are stored in MongoDB sessions so logout revokes them, and each request loads
the current active user and role from MongoDB. Role checks remain enforced by
backend middleware. The admin role can only be provisioned by the seed script
or an authorized database operation.
