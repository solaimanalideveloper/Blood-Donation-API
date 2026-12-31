# Blood Donation Application — Backend API

Blood Donation Application রক্তদাতা, রক্তের প্রয়োজন থাকা ব্যক্তি, হাসপাতাল ও volunteer-দের blood-donation coordination workflow-তে যুক্ত করে। এই folder-এ Express API, MongoDB persistence, authentication, authorization এবং payment integration আছে। Frontend-এর বিবরণও নিচে দেওয়া হয়েছে, কারণ দুই অংশ একসঙ্গে কাজ করে।

## Project map

| Folder | দায়িত্ব |
|---|---|
| `Blood-Donation-API/` | Express 5 + TypeScript REST API, Better Auth session, MongoDB, Stripe ও domain modules |
| `Blood-Donation-WEB/` | Next.js App Router UI, role dashboard, API client এবং Gemini chatbot server route |

Frontend-এর API client `NEXT_PUBLIC_API_URL` থেকে API origin নেয় এবং `/api/v1` prefix-এ cookie credentials-সহ request পাঠায়। API-ই user role, ownership, account status এবং business rules-এর final authority।

## Role ও permission

| Role | API-তে যা করতে পারে |
|---|---|
| **Admin** | User list/detail/role/status manage ও deactivate; সব request review/manage; hospital approve/reject/edit/delete; admin ও volunteer dashboard data দেখা; inventory, funding/payment এবং contact inbox manage। Admin-এর জন্য donor profile opt-in ও request/appointment flow-ও আছে। |
| **Donor** | নিজের profile ও donor availability manage; request create/edit/delete (ownership এবং status অনুযায়ী); public pending request দেখা এবং নিজের request ছাড়া অন্য pending request accept করা; donor search, funding ও appointment workflow ব্যবহার। |
| **Volunteer** | সব donation request দেখা এবং অনুমোদিত status transition করা; volunteer overview ও aggregate statistics দেখা। Request create/edit/delete করতে পারে না। `done` transition কেবল backend eligibility check পাস করলে সম্ভব। |
| **Recipient** | নিজের request এবং funding/appointment-সম্পর্কিত অনুমোদিত workflow ব্যবহার। |
| **Hospital** | অনুমোদিত hospital/inventory/appointment ও সংশ্লিষ্ট request workflow ব্যবহার; অন্য hospital-এর inventory পরিবর্তন করতে পারে না। |

Signup-এ `donor`, `recipient`, `hospital` role বেছে নেওয়া যায়; account status default `active`। `admin`/`volunteer` role public signup দিয়ে দেওয়া হয় না—privileged role admin-side setup দিয়ে assign করতে হয়। API-তে role check ছাড়াও ownership, blocked status এবং request state যাচাই হয়।

## Backend architecture

```text
src/
  app.ts                 Express middleware ও route mounting
  server.ts              MongoDB connect, indexes তৈরি, server start
  config/                environment, auth, database, indexes, Stripe setup
  middlewares/           authentication, optional auth, RBAC, validation, errors
  modules/               auth, user, donor, donation, hospital, inventory,
                         appointments, dashboard, funding, payment,
                         contact, chatbot, image-upload
  routes/index.ts        /api/v1 resource routers
  scripts/               admin seed ও hospital import utilities
```

প্রতিটি feature module-এ routes/controller/service/model/validation/interface আলাদা থাকে। Route middleware সাধারণত session authentication → RBAC → Zod validation → controller/service ক্রমে কাজ করে। `server.ts` startup-এ MongoDB connect ও database indexes নিশ্চিত করে, তারপর Express app চালু করে।

## API conventions

- Base URL (local): `http://localhost:5000`
- REST prefix: `/api/v1`
- Better Auth handler: `/api/auth/*`
- `POST /api/v1/auth/sign-up` and `/api/v1/auth/sign-in` return `data.accessToken` (HS256, expires in 15 minutes). Send it as `Authorization: Bearer <accessToken>` to authenticate REST API requests; Better Auth session cookies remain supported.
- `POST /api/v1/auth/refresh` issues a new access token from the active Better Auth session cookie. It requires the configured frontend `Origin`; refresh and sign-out can use the session cookie even if an Authorization token is expired.
- Health check: `GET /health`
- JSON success response সাধারণত `{ "data": ..., "meta": ... }`; list response-এ pagination metadata থাকে।
- Error response `{ "error": { "code": "...", "message": "...", "details": ... } }` আকারে হয়।
- Query/body/route params Zod schema দিয়ে validate হয়; required-auth route-এ `Authorization: Bearer <accessToken>` আবশ্যক। Optional-auth route-এ Better Auth session cookie অথবা Bearer token ব্যবহার করা যায়।
- Password, API key, card data বা secret কোনো log/documentation-এ রাখা যাবে না।

## Endpoint index

`*` দিয়ে চিহ্নিত route-গুলো authentication চায়। Role-specific restriction, ownership এবং input schema-ও server-side-এ প্রয়োগ হয়।

| Resource | Route | Access / কাজ |
|---|---|---|
| Auth | `POST /api/v1/auth/sign-up` | Public; donor/recipient/hospital account তৈরি |
| Auth | `POST /api/v1/auth/sign-in` | Public; Better Auth session তৈরি |
| Auth | `POST /api/v1/auth/sign-out`, `GET /api/v1/auth/me` | `*`; logout ও বর্তমান user |
| Auth | `POST /api/v1/auth/password-reset` | Public request; production email delivery configured নয় |
| Users | `GET/PATCH /api/v1/users/me` | `*`; নিজের profile দেখা/update |
| Users | `GET /api/v1/users/me/donor-profile`, `PATCH /api/v1/users/me/donor-profile` | Admin; admin donor availability |
| Users | `GET /api/v1/users`, `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id`, `DELETE /api/v1/users/:id` | Admin; user management/deactivation |
| Donors | `GET /api/v1/donors` | Public; active donor ও opted-in admin profile-এর সীমিত fields |
| Donors | `GET /api/v1/donors/search` | Public; blood group/location/availability filter; search projection-এ contact তথ্য নেই |
| Donation requests | `POST /api/v1/donation-requests` | `*`; donor/recipient/admin; request owner server session থেকে নির্ধারিত |
| Donation requests | `PATCH /api/v1/donation-requests/:id`, `DELETE /api/v1/donation-requests/:id` | `*`; donor/recipient/admin; ownership/admin ও request-state check |
| Donation requests | `GET /api/v1/donation-requests` | Optional auth; public-safe projection অথবা authenticated role-scoped list |
| Donation requests | `GET /api/v1/donation-requests/fundable` | Public; শুধু `pending` request-এর সীমিত fields |
| Donation requests | `GET /api/v1/donation-requests/:id` | `*`; private details; access policy server-side |
| Donation requests | `PATCH /api/v1/donation-requests/:id/status` | `*`; donor/recipient/hospital/volunteer/admin; role, ownership ও state-machine transition check |
| Donations | `GET /api/v1/donations`, `GET /api/v1/donations/:id` | `*`; authorized donation records |
| Hospitals | `GET /api/v1/hospitals`, `GET /api/v1/hospitals/:id` | Public/optional auth; approved public listing; admin pending records-ও দেখতে পারে |
| Hospitals | `POST /api/v1/hospitals` | `*`; hospital submission |
| Hospitals | `PATCH /api/v1/hospitals/:id/status`, `PATCH /api/v1/hospitals/:id`, `DELETE /api/v1/hospitals/:id` | Admin; moderation/edit/deactivate workflow |
| Hospitals | `GET /api/v1/hospitals/admin/reports`, `GET /api/v1/hospitals/admin/duplicates` | Admin; reports ও duplicate review |
| Hospitals | `POST /api/v1/hospitals/:id/reports` | `*`; hospital report submission |
| Inventory | `GET /api/v1/inventory`, `POST /api/v1/inventory`, `PATCH /api/v1/inventory/:id` | Hospital/Admin; service-level hospital ownership validation |
| Appointments | `GET/POST /api/v1/appointments`, `PATCH /api/v1/appointments/:id/status` | `*`; appointment list, book ও status update |
| Dashboard | `GET /api/v1/dashboard/stats` | `*`; role-scoped dashboard aggregates |
| Dashboard | `GET /api/v1/dashboard/inventory-summary` | Admin/Hospital |
| Dashboard | `GET /api/v1/dashboard/admin-overview` | Admin; users, funding, request activity |
| Dashboard | `GET /api/v1/dashboard/volunteer-overview` | Volunteer; aggregate overview ও trends |
| Funding | `POST/GET /api/v1/funding`, `GET /api/v1/funding/:id`, `PATCH /api/v1/funding/:id/status` | `*`; funding records, owner/role checks |
| Payments | `POST /api/v1/payments/checkout`, `GET /api/v1/payments/:sessionId` | `*`; checkout তৈরি ও payment status দেখা |
| Payments | `POST /api/v1/webhooks/stripe` | Stripe webhook; raw payload signature verification ও duplicate event protection |
| Contact | `POST /api/v1/contact` | Public/optional auth; rate-limited message submission |
| Contact | `GET /api/v1/contact`, `PATCH /api/v1/contact/:id/status` | Admin; inbox, filtering, status workflow |
| Avatar upload | `POST /api/v1/uploads/avatar` | Public, rate-limited; accepts a supported image up to 5 MB and returns an HTTPS ImageBB URL |
| Rule-based chatbot | `POST /api/v1/chatbot/message` | Public, rate-limited FAQ endpoint |

`GET /` API-এর basic greeting দেয়। এটি frontend landing page নয়; frontend landing page Next.js app-এ `/`।

## Donation, inventory ও payment lifecycle

- Request status: `pending → inprogress → done`; cancellation অনুমোদিত non-terminal status থেকে হতে পারে। `done`/`canceled` terminal।
- Donor-এর accept action `pending` request-এ; requester নিজে নিজের request accept করতে পারে না, blocked user-ও পারে না।
- Volunteer-এর completion action donor, donor profile, hospital এবং stock eligibility যাচাই করে।
- `done` completion-এর সময় inventory ও donation record update-এর জন্য backend transaction logic আছে; MongoDB deployment-এ transaction support (replica set) প্রয়োজন।
- Funding/payment status client-এর দেওয়া amount/status দিয়ে বিশ্বাস করা হয় না। Checkout amount funding record থেকে হিসাব হয়; Stripe webhook signature validate করে payment/funding update করে।
- Stripe keys/webhook secret শুধু API server environment-এ থাকবে।

## Frontend: routes ও user-facing কাজ

### Public/auth routes

`/` landing page, pending request preview, featured/how-it-works ও contact form; `/login`; `/register`; `/donation-requests` pending request list; `/donation-requests/[id]` login-protected details/donate confirmation; `/search-donors`; `/hospitals`, `/hospitals/[id]`, `/hospitals/add`; `/contact`; `/chatbot`.

### Dashboard routes

- Shared: `/dashboard`, `/dashboard/profile`, `/dashboard/funding`, `/dashboard/chatbot`
- Donor: `/dashboard/create-donation-request`, `/dashboard/my-donation-requests`, `/dashboard/my-donation-requests/[id]/edit`
- Volunteer: `/dashboard/all-blood-donation-request`
- Admin: `/dashboard/admin`, `/dashboard/admin/users`, `/dashboard/admin/users/[id]`, `/dashboard/admin/requests`, `/dashboard/admin/donation-requests`, `/dashboard/admin/funding`, `/dashboard/admin/hospitals`, `/dashboard/contacts`
- Payment: `/payment-checkout`, `/payment-status`

Frontend-এর `DashboardLayout` responsive sidebar, role navigation, profile menu এবং logout দেয়। UI route guard ব্যবহার করলেও আসল permission API middleware-এ enforce হয়।

## Chatbot integration

Frontend-এর `/chatbot`, `/dashboard/chatbot` UI `Blood-Donation-WEB/app/api/chat/route.ts`-এর `POST /api/chat` call করে। এই Next.js server route Gemini API key server-side-এ ব্যবহার করে, request/session checks ও rate limit প্রয়োগ করে এবং medical advice-এর জন্য healthcare professional-এর কাছে পাঠায়। এটি Express-এর `/api/v1/chatbot/message` rule-based FAQ endpoint থেকে আলাদা integration—দুটিকে এক endpoint ধরে নেওয়া যাবে না।

## Local setup

```bash
cd Blood-Donation-API
npm install
cp .env.example .env
# .env-এ local MongoDB এবং প্রয়োজনীয় local credentials নিজে configure করুন
npm run dev
```

Development API default port `5000`; frontend development port `3000`। Frontend-এর local setup ও route details sibling `Blood-Donation-WEB/README.md`-এ আছে।

### API environment variable names

`.env.example` অনুসারে: `PORT`, `NODE_ENV`, `API_URL`, `FRONTEND_URL`, `CORS_ORIGIN`, `MONGODB_URI`, `BETTER_AUTH_SECRET`, `JWT_SECRET` (optional; absent হলে `BETTER_AUTH_SECRET` ব্যবহার হয়), `BETTER_AUTH_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `IMAGEBB_API_KEY` (server-only, optional), `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`।

`.env` commit করবেন না। Secret values কেবল local secret store/deployment environment-এ রাখুন; README, chat বা logs-এ paste করবেন না।

## Commands

```bash
npm run dev
npm run typecheck
npm test
npm run build
npm start
npm run seed:admin
npm run import:hospitals:dry
npm run import:hospitals:actual
```

`npm run import:hospitals:actual` database-এ write করে—চালানোর আগে source, credentials ও target database যাচাই করুন।

## Vercel serverless deployment

Vercel যদি `src/app.ts`-কে Express entrypoint হিসেবে ব্যবহার করে, app-এর প্রথম request-এ MongoDB connect এবং collection index creation স্বয়ংক্রিয়ভাবে হয়। একই instance-এর concurrent/পরবর্তী request একই initialization reuse করে। Initialization ব্যর্থ হলে request error পায় এবং পরের request retry করতে পারে। প্রচলিত Node server-এর `src/server.ts` একই initialization ব্যবহার করে।

Vercel Express runtime `src/app.ts`-কে entrypoint হিসেবে চিনতে পারে; default Express app export-ই serverless handler হিসেবে ব্যবহৃত হয়। Request middleware প্রথম invocation-এ MongoDB connect ও indexes নিশ্চিত করে। `initializeDatabase()` process-local promise-টি এক instance-এর concurrent/পরবর্তী request-এ reuse করে এবং initialization failure হলে retry করতে পারে. Vercel project root হিসেবে `Blood-Donation-API/` দিন, প্রয়োজনীয় backend environment variables সেট করুন, এবং production MongoDB থেকে Vercel connection অনুমোদিত রাখুন। Deploy-এর পরে `GET /health` দিয়ে cold-start database initialization-সহ যাচাই করুন।

Production auth-এ frontend Vercel project-এ same-origin proxy ব্যবহার করতে পারেন: frontend `NEXT_PUBLIC_API_URL=/api-proxy` ও `API_PROXY_TARGET=<backend origin>` দিয়ে deploy হবে; backend-এ `CORS_ORIGIN`/`FRONTEND_URL` হবে exact frontend origin এবং `API_URL`/`BETTER_AUTH_URL` হবে backend origin। এতে browser-এর cookie frontend origin-এর same-origin request-এ যায়। বিকল্প হলো `app.example.com` ও `api.example.com`-এর মতো same-site custom subdomain; সে ক্ষেত্রে frontend `NEXT_PUBLIC_API_URL` সরাসরি API origin হবে এবং API-তে `credentials: "include"` ও exact CORS origin প্রয়োজন। আলাদা `*.vercel.app` origin-এ সরাসরি browser request cross-site cookie restrictions-এ পড়তে পারে।

## Test coverage

Backend tests-এ RBAC, donation validation/state/route authorization, volunteer completion rules, payment/webhook rules, funding access, contact validation/routes এবং chatbot FAQ আছে। সম্পূর্ণ deployed MongoDB/Stripe workflow এবং production smoke test আলাদা করে চালাতে হবে।

## পরিচিত সীমাবদ্ধতা ও সতর্কতা

- Sign-up/sign-in response-এ ১৫ মিনিট মেয়াদের HS256 JWT access token ফেরত আসে। `JWT_SECRET` সেট না থাকলে signing key হিসেবে `BETTER_AUTH_SECRET` ব্যবহৃত হয়; production-এ আলাদা random secret সেট করা উচিত। Required-auth route-এ Bearer token যাচাই হয় এবং প্রতিটি request-এ current user, role ও blocked status database থেকে পুনরায় পরীক্ষা করা হয়। Optional-auth route cookie compatibility বজায় রাখে; refresh ও sign-out-ও Better Auth session cookie ব্যবহার করে।
- Frontend-এ Next.js middleware নেই; client-side `ProtectedRoute` ব্যবহার হয়। API permission check অবশ্যই authoritative।
- Production deployment, live Stripe webhook/merchant configuration, production URLs এবং all-route reload/browser E2E verification এখনো আলাদা করে করতে হবে।
- Contact Us UI-তে বাস্তব public support phone number এখনো দেওয়া হয়নি।
- Gemini API call Next.js server route-এ; Express chatbot endpoint rule-based। Gemini live key/model/quota deployment environment-এ যাচাই করতে হবে।

## Deployment/submission placeholders

- API live URL: `[BACKEND_API_LIVE_URL]`
- Frontend live URL: `[FRONTEND_LIVE_URL]`
- Frontend repository: `[WEB_REPOSITORY_URL]`
- Backend repository: `[API_REPOSITORY_URL]`

কোনো URL বা demo credential তৈরি করে documentation-এ বসাবেন না; verified value পাওয়ার পর update করুন। Admin password public README-তে দেবেন না।
