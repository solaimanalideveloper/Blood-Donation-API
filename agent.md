# Backend Agent Guide

এই ফাইলটি `Blood-Donation-API/`-তে কাজ করা coding agent-এর জন্য। পূর্ণ project ও cross-stack overview-এর জন্য `README.md` দেখুন; frontend-এর source sibling `Blood-Donation-WEB/`-এ।

## System context

- API: Express 5 + TypeScript, modular routes/controllers/services, MongoDB, Better Auth sessions, Zod, Stripe।
- Web: Next.js 15 App Router + React 19; `lib/api.ts` cookie credentials-সহ `/api/v1` call করে।
- Frontend Gemini feature Next.js `app/api/chat/route.ts`-এ থাকে; API-এর `/api/v1/chatbot/message` আলাদা rule-based FAQ।
- Roles: `admin`, `donor`, `recipient`, `hospital`, `volunteer`। Public signup শুধু `donor`, `recipient`, `hospital` গ্রহণ করে; privileged role client input থেকে বিশ্বাস করবেন না।

## Backend change rules

1. আগে সংশ্লিষ্ট module-এর route, validation, controller, service, model/interface এবং tests পড়ুন; একই pattern অনুসরণ করুন।
2. প্রতিটি input-এর জন্য Zod schema যোগ/পরিবর্তন করুন। Request body, query বা params সরাসরি বিশ্বাস করবেন না।
3. Protected endpoint-এ `authenticate` ব্যবহার করুন; দরকার হলে `rbac([...])` এবং service-level ownership check দুটোই রাখুন। Role/owner ID client payload থেকে নেবেন না।
4. Blocked user, ownership, allowed status transitions, pagination এবং public response projection server-side-এ enforce করুন।
5. API response/error envelope, `AppError`, existing error middleware এবং status-code conventions বজায় রাখুন।
6. MongoDB write একাধিক collection-এ atomic হতে হলে বিদ্যমান transaction pattern অনুসরণ করুন। `done` donation completion-এর inventory/payment integrity regression করবেন না।
7. Stripe payment state webhook signature verification ও idempotency ছাড়া update করবেন না। Raw webhook body handling ভাঙবেন না।
8. Hospital inventory-তে authenticated hospital-এর ownership enforce করুন। Public donor/hospital response-এ private field expose করবেন না।
9. API contract বদলালে sibling `Blood-Donation-WEB/` call site এবং তার docs/tests update করুন। Endpoint invent করে frontend-এ ব্যবহার করবেন না।
10. `.env`, `.env.local`, database content, passwords, API keys বা tokens পড়া, output করা বা commit করা যাবে না। Example docs-এ কেবল variable name বা placeholder দিন।

## Project documentation rules

- এই project-এ যেকোনো feature, bug fix, refactor, config/dependency বা documentation update শেষ করলে এই `agent.md`-এর **Project update log**-এ তারিখসহ সংক্ষিপ্ত entry যোগ করুন। কাজ শেষ করার আগে log update করাও task-এর অংশ।
- Entry-তে কী বদলেছে, সংশ্লিষ্ট module/file বা API behavior, এবং কোন test/typecheck/build চালানো হয়েছে ও ফল কী—এসব লিখুন। Secret, credential, ব্যক্তিগত তথ্য বা অপ্রয়োজনীয় implementation dump লিখবেন না।
- API behavior, endpoint, role/permission, setup, environment variable name, command, limitation বা deployment নির্দেশনা বদলালে বিস্তারিত `README.md`-ও একই সঙ্গে হালনাগাদ করুন। README হবে বর্তমান project-এর বিস্তারিত guide; প্রতিটি ছোট change-এর changelog নয়।
- Frontend ও backend—দুই project-এ প্রভাব ফেলা change হলে দুই folder-এর README এবং দুই `agent.md`-এর update log-ই মিলিয়ে হালনাগাদ করুন।

## Project update log

- 2026-12-30 — যেকোনো পরবর্তী project change-এর সংক্ষিপ্ত dated record রাখার নিয়ম যোগ করা হয়েছে; README-তে বিস্তারিত বর্তমান project documentation রাখার নির্দেশ স্পষ্ট করা হয়েছে।
- 2026-12-30 — Sign-up/sign-in থেকে ১৫ মিনিটের HS256 access token issue এবং protected API-তে Bearer verification যোগ; cookie session compatibility রাখা হয়েছে। `npm test` (44 pass), `npm run typecheck`, `npm run build` pass।
- 2026-12-30 — Rate-limited `POST /api/v1/uploads/avatar` ImageBB proxy যোগ; server-only key, MIME/5 MB validation এবং focused route tests। Backend tests (46), typecheck/build pass.

## Useful source locations

- `src/app.ts`, `src/server.ts`: middleware/startup
- `src/routes/index.ts`: resource mounting
- `src/config/`: validated environment, MongoDB, auth, indexes, Stripe
- `src/middlewares/`: session auth, optional auth, RBAC, validation, error handling
- `src/modules/<feature>/`: module-specific routes/controller/service/model/tests
- `src/scripts/`: admin seed ও hospital import

## Roles and business limits

- Admin: user/role/status, all request, hospital moderation, dashboard, contact inbox এবং payment review।
- Donor: own request create/edit/delete; অন্যের pending request accept; নিজের donor profile/availability ও funding।
- Volunteer: all request view এবং allowed status updates; create/edit/delete নয়; completion backend eligibility checks-এর অধীন।
- Hospital: inventory/appointment/hospital-related operations; hospital-specific inventory ownership অতিক্রম করা যাবে না।
- Recipient: permitted own request/funding/appointment workflows; self-service route-এ অন্য user-এর data পাওয়া যাবে না।

অন্য role বা request owner-এর workflow বাড়াতে হলে route-এ explicit permission এবং service-level policy test আবশ্যক।

## Commands and verification

```bash
npm run typecheck
npm test
npm run build
```

প্রাসঙ্গিক test file-এ focused regression test যোগ করুন; তারপর উপরের targeted command চালান। Database/Stripe/Gemini live service না থাকলে mock test-কে production verification বলে দাবি করবেন না।

## Authentication note

Private API Better Auth session cookie অথবা sign-up/sign-in-এ ফেরত দেওয়া স্বল্পমেয়াদি HS256 Bearer JWT দিয়ে authenticate করে। JWT-তে কেবল subject identity বিশ্বাস করা হয়; role ও account status প্রতিটি request-এ database থেকে যাচাই হয়। Frontend route guard কখনো API authorization-এর বিকল্প নয়।
