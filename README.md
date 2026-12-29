# Blood Donation API

## Project Overview

This is the REST API for the Blood Donation Management System. It provides session authentication, role-based authorization, donation and donor management, hospitals, inventory, appointments, funding, Stripe payments, contact messages, dashboard statistics, and chatbot support.

## API Architecture

- Express 5 application in `src/app.ts`
- MongoDB/Mongoose persistence
- Better Auth sessions
- Zod request validation
- Middleware for CORS, Helmet, rate limiting, authentication, RBAC, and errors
- Module-based routes under `src/modules`
- REST API base path: `/api/v1`
- Health endpoint: `/health`

## Technology Stack

- Node.js
- TypeScript
- Express.js
- MongoDB and Mongoose
- Better Auth
- Zod
- Stripe
- Helmet
- CORS
- express-rate-limit

## Main API Modules

| Module | Responsibility |
|---|---|
| Auth/User | Registration, session login/logout, profile, admin user management |
| Donor/Donor Search | Public and filtered donor discovery |
| Donation | Donation requests, responses, status lifecycle, donation records |
| Hospital | Hospital records and approval workflow |
| Inventory | Hospital blood inventory and stock adjustments |
| Appointments | Appointment creation and status management |
| Dashboard | Statistics and inventory summaries |
| Funding/Payment | Funding records, Stripe Checkout, webhook handling |
| Contact | Public submissions and admin inbox/status workflow |
| Chatbot | Rule-based chatbot endpoint |

## Installation

```bash
cd Blood-Donation-API
npm install
```

## API ব্যবহার বিধি

- **Base URL (development):** `http://localhost:5000`
- **API prefix:** `/api/v1`
- **Content-Type:** `application/json`
- **সফল response:**
  ```json
  {
    "data": {},
    "meta": {
      "page": 1,
      "limit": 10,
      "total": 10
    }
  }
  ```
- **Error response:**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Invalid request body",
      "details": []
    }
  }
  ```
- Authentication-protected endpoint-এ browser session cookie বা Better Auth session header পাঠাতে হবে।
- `admin`, `donor`, `recipient`, `hospital` role অনুযায়ী কিছু endpoint সীমিত।

---

## সব API-এর সম্পূর্ণ URL

নিচের URL-গুলো local server-এর জন্য। `:id` এবং `:sessionId`-এর জায়গায় প্রকৃত ID বা session ID বসান। Request body ও permission-এর বিস্তারিত পরের API বিভাগগুলোতে দেওয়া আছে।

### Authentication

- `POST http://localhost:5000/api/v1/auth/sign-up`
- `POST http://localhost:5000/api/v1/auth/sign-in`
- `POST http://localhost:5000/api/v1/auth/sign-out`
- `POST http://localhost:5000/api/v1/auth/password-reset`
- `GET http://localhost:5000/api/v1/auth/me`

### Users

- `GET http://localhost:5000/api/v1/users/me`
- `PATCH http://localhost:5000/api/v1/users/me`
- `GET http://localhost:5000/api/v1/users`
- `PATCH http://localhost:5000/api/v1/users/:id`
- `DELETE http://localhost:5000/api/v1/users/:id`

### Donors

- `GET http://localhost:5000/api/v1/donors`
- `GET http://localhost:5000/api/v1/donors/search`

### Donation requests

- `POST http://localhost:5000/api/v1/donation-requests`
- `GET http://localhost:5000/api/v1/donation-requests`
- `GET http://localhost:5000/api/v1/donation-requests/:id`
- `PATCH http://localhost:5000/api/v1/donation-requests/:id/status`

### Donations

- `GET http://localhost:5000/api/v1/donations`
- `GET http://localhost:5000/api/v1/donations/:id`

### Hospitals

- `GET http://localhost:5000/api/v1/hospitals`
- `POST http://localhost:5000/api/v1/hospitals`
- `PATCH http://localhost:5000/api/v1/hospitals/:id/status`

### Dashboard

- `GET http://localhost:5000/api/v1/dashboard/stats`
- `GET http://localhost:5000/api/v1/dashboard/inventory-summary`

### Funding

- `POST http://localhost:5000/api/v1/funding`
- `GET http://localhost:5000/api/v1/funding`
- `GET http://localhost:5000/api/v1/funding/:id`
- `PATCH http://localhost:5000/api/v1/funding/:id/status`

### Payments এবং Stripe webhook

- `POST http://localhost:5000/api/v1/payments/checkout`
- `GET http://localhost:5000/api/v1/payments/:sessionId`
- `POST http://localhost:5000/api/v1/webhooks/stripe`

### Contact

- `POST http://localhost:5000/api/v1/contact`
- `GET http://localhost:5000/api/v1/contact`
- `PATCH http://localhost:5000/api/v1/contact/:id/status`

### Chatbot

- `POST http://localhost:5000/api/v1/chatbot/message`

### Inventory

- `GET http://localhost:5000/api/v1/inventory`
- `POST http://localhost:5000/api/v1/inventory`
- `PATCH http://localhost:5000/api/v1/inventory/:id`

### Appointments

- `GET http://localhost:5000/api/v1/appointments`
- `POST http://localhost:5000/api/v1/appointments`
- `PATCH http://localhost:5000/api/v1/appointments/:id/status`

---

## ১. Authentication API

### ১.১ Sign up

```http
POST /api/v1/auth/sign-up
```

```json
{
  "email": "donor@example.com",
  "name": "Blood Donor",
  "role": "donor"
}
```

Send the account password through the normal secure request field. Do not include passwords in documentation or logs.

`role`-এর allowed value: `donor`, `recipient`, `hospital`। এটি public endpoint।

### ১.২ Sign in

```http
POST /api/v1/auth/sign-in
```

```json
{
  "email": "donor@example.com"
}
```

সফল হলে Better Auth session cookie তৈরি হবে।

### ১.৩ Signed-in user দেখুন

```http
GET /api/v1/auth/me
```

Authentication প্রয়োজন।

### ১.৪ Sign out

```http
POST /api/v1/auth/sign-out
```

Authentication প্রয়োজন।

### ১.৫ Password reset request

```http
POST /api/v1/auth/password-reset
```

```json
{
  "email": "donor@example.com"
}
```

---

## ২. User API

### ২.১ নিজের profile দেখুন

```http
GET /api/v1/users/me
```

Authentication প্রয়োজন।

### ২.২ নিজের profile update করুন

```http
PATCH /api/v1/users/me
```

```json
{
  "bloodGroup": "A+",
  "district": "Dhaka",
  "upazila": "Dhanmondi",
  "availability": true,
  "eligibility": true,
  "lastDonationDate": "2026-01-15",
  "contact": "01700000000"
}
```

একই endpoint দিয়ে `hospitalName`, `licenseNumber` ও অন্যান্য allowed profile field update করা যাবে।

### ২.৩ সব user দেখুন

```http
GET /api/v1/users?page=1&limit=10&role=donor&status=active&sortBy=createdAt&sortOrder=desc
```

শুধু `admin`।

### ২.৪ Admin দিয়ে কোনো user update করুন

```http
PATCH /api/v1/users/:id
```

```json
{
  "role": "donor",
  "status": "blocked"
}
```

`role` এবং `status`-এর মধ্যে অন্তত একটি field পাঠাতে হবে। শুধু `admin`।

### ২.৫ User deactivate করুন

```http
DELETE /api/v1/users/:id
```

শুধু `admin`।

---

## ৩. Donor API

### ৩.১ Donor search

```http
GET /api/v1/donors/search?bloodGroup=A%2B&district=Dhaka&upazila=Dhanmondi&availability=true&page=1&limit=10&sortOrder=desc
```

Allowed filter: `bloodGroup`, `district`, `upazila`, `availability`, `page`, `limit`, `sortBy`, `sortOrder`।

### ৩.২ সব donor দেখুন

```http
GET /api/v1/donors
```

---

## ৪. Donation Request API

### ৪.১ Blood donation request তৈরি করুন

```http
POST /api/v1/donation-requests
```

Authentication প্রয়োজন। Allowed role: `donor`, `recipient`।

```json
{
  "bloodGroup": "A+",
  "district": "Dhaka",
  "upazila": "Dhanmondi",
  "units": 2,
  "hospitalId": "507f1f77bcf86cd799439011",
  "appointmentId": "507f1f77bcf86cd799439012"
}
```

`hospitalId` ও `appointmentId` optional।

### ৪.২ Donation request list

```http
GET /api/v1/donation-requests?page=1&limit=10&status=pending&bloodGroup=A%2B&district=Dhaka&upazila=Dhanmondi
```

Authentication প্রয়োজন।

### ৪.৩ Funding-এর জন্য active request list

```http
GET /api/v1/donation-requests/fundable?page=1&limit=50&sortOrder=desc
```

Authentication প্রয়োজন নেই। শুধু `pending` ও `inprogress` request এবং সীমিত public fields ফেরত দেয়। `bloodGroup`, `district`, ও `upazila` দিয়েও filter করা যায়।

### ৪.৪ নির্দিষ্ট donation request

```http
GET /api/v1/donation-requests/:id
```

Authentication প্রয়োজন।

### ৪.৫ Request status update

```http
PATCH /api/v1/donation-requests/:id/status
```

```json
{
  "status": "inprogress"
}
```

Allowed status: `pending`, `inprogress`, `done`, `canceled`। Allowed role: `donor`, `recipient`, `hospital`, `admin`।

---

## ৫. Donation API

### ৫.১ Donation list

```http
GET /api/v1/donations?page=1&limit=10&bloodGroup=A%2B&donorId=507f1f77bcf86cd799439011&hospitalId=507f1f77bcf86cd799439012
```

Authentication প্রয়োজন।

### ৫.২ নির্দিষ্ট donation

```http
GET /api/v1/donations/:id
```

Authentication প্রয়োজন।

---

## ৬. Hospital API

### ৬.১ Hospital list

```http
GET /api/v1/hospitals?divisionId=dhaka&districtId=dhaka&upazilaId=dhanmondi&status=approved&page=1&limit=10
```

Public endpoint। `status`-এর allowed value: `approved`, `pending`, `rejected`, `all`।

### ৬.২ Hospital তৈরি

```http
POST /api/v1/hospitals
```

```json
{
  "name": "City General Hospital",
  "divisionId": "dhaka",
  "districtId": "dhaka",
  "upazilaId": "dhanmondi"
}
```

Authentication প্রয়োজন। Allowed role: `donor`, `recipient`, `hospital`, `admin`।

### ৬.৩ Hospital approval status update

```http
PATCH /api/v1/hospitals/:id/status
```

```json
{
  "status": "approved"
}
```

Allowed status: `approved`, `rejected`। শুধু `admin`।

---

## ৭. Dashboard API

### ৭.১ Dashboard statistics

```http
GET /api/v1/dashboard/stats?startDate=2026-01-01&endDate=2026-12-31&hospitalId=507f1f77bcf86cd799439011
```

Authentication প্রয়োজন।

### ৭.২ Inventory summary

```http
GET /api/v1/dashboard/inventory-summary?hospitalId=507f1f77bcf86cd799439011&bloodGroup=A%2B
```

Authentication প্রয়োজন।

---

## ৮. Funding API

### ৮.১ Funding তৈরি

```http
POST /api/v1/funding
```

```json
{
  "requestId": "507f1f77bcf86cd799439011",
  "amount": 1000,
  "currency": "BDT",
  "purpose": "Emergency blood request"
}
```

Authentication প্রয়োজন। Allowed role: `donor`, `recipient`, `hospital`, `admin`।

### ৮.২ Funding list

```http
GET /api/v1/funding?page=1&limit=10&status=paid&sortBy=createdAt&sortOrder=desc
```

Authentication প্রয়োজন।

### ৮.৩ নির্দিষ্ট funding

```http
GET /api/v1/funding/:id
```

Authentication প্রয়োজন।

### ৮.৪ Funding status update

```http
PATCH /api/v1/funding/:id/status
```

```json
{
  "status": "paid"
}
```

Allowed status: `pledged`, `paid`, `partially_refunded`, `refunded`, `failed`।

---

## ৯. Payment API

### ৯.১ Stripe checkout session তৈরি

```http
POST /api/v1/payments/checkout
```

```json
{
  "fundingId": "507f1f77bcf86cd799439011"
}
```

Authentication প্রয়োজন। Allowed role: `donor`, `recipient`, `hospital`, `admin`। মূল্য ও currency সার্ভার funding record থেকে নেয়; client-supplied amount গ্রহণ করা হয় না। সফল response-এ Checkout URL ও session ID থাকে।

### ৯.২ Payment/session দেখুন

```http
GET /api/v1/payments/:sessionId
```

Authentication প্রয়োজন।

### ৯.৩ Stripe webhook

```http
POST /api/v1/webhooks/stripe
```

এটি সরাসরি Stripe webhook থেকে Stripe signature সহ কল হবে। এটি public server route হলেও webhook secret দ্বারা যাচাই করতে হবে।

---

## ১০. Contact API

### ১০.১ Contact message পাঠান

```http
POST /api/v1/contact
```

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "subject": "Need information",
  "message": "Please provide donation process details."
}
```

Public endpoint হলেও optional authentication middleware আছে।

### ১০.২ Contact message list

```http
GET /api/v1/contact?page=1&limit=10&status=new
```

Authentication প্রয়োজন। শুধু `admin`।

ফলাফলে sender-এর `name`, `email`, `subject`, পূর্ণ `message`, `status` এবং `createdAt` থাকে। `page`, `limit` ও `status` দিয়ে তালিকা সীমিত করা যায়।

### ১০.৩ Contact status update

```http
PATCH /api/v1/contact/:id/status
```

```json
{
  "status": "resolved"
}
```

Allowed status: `new`, `read`, `resolved`। শুধু `admin`; status কেবল `new` থেকে `read` এবং `read` থেকে `resolved` করা যায়।

---

## ১১. Chatbot API

```http
POST /api/v1/chatbot/message
```

```json
{
  "message": "How can I donate blood?"
}
```

এটি public endpoint। মেসেজ সর্বোচ্চ ১০০০ character।

---

## ১২. Inventory API

### ১২.১ Blood inventory দেখুন

```http
GET /api/v1/inventory
```

Authentication প্রয়োজন। Allowed role: `hospital`, `admin`।

### ১২.২ Inventory তৈরি করুন

```http
POST /api/v1/inventory
```

```json
{
  "hospitalId": "507f1f77bcf86cd799439011",
  "bloodGroup": "A+",
  "units": 10,
  "expiryDate": "2027-01-15T00:00:00.000Z",
  "lowStockThreshold": 5
}
```

Authentication ও `hospital`/`admin` role প্রয়োজন। `hospitalId` optional।

### ১২.৩ Inventory adjust করুন

```http
PATCH /api/v1/inventory/:id
```

```json
{
  "unitsChange": -2,
  "expiryDate": "2027-01-15T00:00:00.000Z",
  "lowStockThreshold": 5
}
```

`unitsChange` শূন্য হতে পারবে না। Authentication ও `hospital`/`admin` role প্রয়োজন।

---

## ১৩. Appointment API

### ১৩.১ Appointment list

```http
GET /api/v1/appointments
```

Authentication প্রয়োজন।

### ১৩.২ Appointment তৈরি

```http
POST /api/v1/appointments
```

```json
{
  "hospitalId": "507f1f77bcf86cd799439011",
  "requestId": "507f1f77bcf86cd799439012",
  "slotTime": "2027-01-15T10:30:00.000Z"
}
```

`requestId` optional। Authentication প্রয়োজন। slot time অবশ্যই ভবিষ্যতের datetime হতে হবে।

### ১৩.৩ Appointment status update

```http
PATCH /api/v1/appointments/:id/status
```

```json
{
  "status": "completed"
}
```

Allowed status: `completed`, `canceled`, `no-show`।

---

## Server API

নিচের route দুইটি `/api/v1` prefix-এর বাইরে।

### Health check

```http
GET /health
```

Response:

```json
{
  "status": "ok"
}
```

### Root route

```http
GET /
```

Response:

```text
Hello World! for Blood Donation API
```

### Better Auth route

```http
/api/auth/*
```

Better Auth এই prefix-এ session এবং authentication সংক্রান্ত route পরিচালনা করে।

---

# Server সম্পর্কে

## প্রযুক্তি

- Node.js এবং TypeScript
- Express.js
- MongoDB + Mongoose/MongoDB driver
- Better Auth
- Zod validation
- Stripe payment
- Helmet ও CORS security
- express-rate-limit

## মূল ফাইল

- `src/server.ts` - MongoDB connect করে server শুরু করে
- `src/app.ts` - Express middleware এবং route mount করে
- `src/routes/index.ts` - `/api/v1`-এর সব module route সংযুক্ত করে
- `src/config/env.ts` - environment variable validation
- `src/middlewares/auth.ts` - Better Auth session যাচাই
- `src/middlewares/rbac.ts` - role permission যাচাই
- `src/middlewares/error.ts` - standardized error response

## Environment variable

Configure `.env` using variable names only. Never commit secret values.

```env
PORT=5000
NODE_ENV=development
API_URL=http://localhost:5000
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
MONGODB_URI=mongodb://127.0.0.1:27017/blood-donation
BETTER_AUTH_SECRET=[SECRET_VALUE]
BETTER_AUTH_URL=http://localhost:5000
STRIPE_SECRET_KEY=[SECRET_VALUE]
STRIPE_WEBHOOK_SECRET=[SECRET_VALUE]
SEED_ADMIN_EMAIL=[ADMIN_EMAIL]
SEED_ADMIN_PASSWORD=[SECRET_VALUE]
SEED_ADMIN_NAME=Development Admin
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100
```

MongoDB Atlas ব্যবহার করলে `MONGODB_USER_NAME` এবং `MONGODB_PASSWORD` দিয়েও URI তৈরি করা যাবে।

## Dependency install

```bash
npm install
```

## Development server

```bash
npm run dev
```

Server ডিফল্টভাবে `http://localhost:5000` এ চলবে।

## Admin seed

```bash
npm run seed:admin
```

`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` এবং প্রয়োজন হলে `SEED_ADMIN_NAME` environment variable ব্যবহার করুন।

## Build

```bash
npm run build
npm start
```

Build output `dist` directory-তে তৈরি হবে।

## Test এবং typecheck

```bash
npm run typecheck
npm test
```

## Error code

| HTTP status | Code | অর্থ |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Request body/query validation ব্যর্থ |
| 401 | `UNAUTHORIZED` | Authentication session নেই বা অবৈধ |
| 403 | `FORBIDDEN` | Role বা account permission নেই |
| 404 | `NOT_FOUND` | Resource পাওয়া যায়নি |
| 409 | `CONFLICT` | Duplicate বা অবৈধ state/stock conflict |
| 429 | `TOO_MANY_REQUESTS` | Rate limit অতিক্রম |
| 500 | `INTERNAL_SERVER_ERROR` | Server-এর অভ্যন্তরীণ error |

## Security

- সব `/api/v1` route-এর ওপর Helmet এবং CORS middleware প্রয়োগ করা হয়েছে।
- Body ও query Zod দিয়ে validate করা হয়।
- Blocked user authentication middleware দিয়ে reject হবে।
- সাধারণ `/api/v1` route-এর default rate limit ৬০ সেকেন্ডে সর্বোচ্চ ১০০ request।
- Authentication attempt-এর আলাদা ও কঠোর rate limit আছে।

## Deployment Guidance

- Set `NODE_ENV=production`, MongoDB, Better Auth, CORS, Stripe, and seed variables through the deployment platform.
- Set `CORS_ORIGIN` exactly to the deployed frontend origin.
- Set `BETTER_AUTH_URL` and `API_URL` to the deployed API origin.
- Configure the Stripe webhook endpoint with the deployed `/api/v1/webhooks/stripe` URL.
- Use HTTPS and a secret-backed Stripe webhook configuration.
- Keep MongoDB credentials, session secrets, Stripe keys, and admin seed credentials out of Git.
- Run `npm run build` and start `dist/server.js` with `npm start`.

## API Documentation Reference

- API endpoint details and request/response examples are documented in this README.
- Live API URL: `[BACKEND_API_LIVE_URL]`
- Production deployment status: **Pending / Needs Verification**
