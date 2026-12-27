# Bangladesh Hospital Management System

## Implementation plan completed

1. Inspected the existing MongoDB/Express/Next.js architecture and reused its auth, RBAC, validation, route, toast, and dashboard patterns.
2. Extended the existing `hospitals` collection with complete hospital fields without changing Bangladesh division, district, or upazila IDs.
3. Added backend location validation against the existing Frontend geocode JSON files.
4. Added idempotent backend import, pending verification, duplicate detection, public search/details, authenticated submission, and admin workflows.
5. Added frontend directory, cascading add form, details page, Google Maps link, and admin hospital management.

## Database changes

MongoDB is schemaless. The existing `hospitals` collection is extended in place. Startup creates:

- Unique `{ upazilaId, nameNormalized }` index
- Unique sparse `{ sourceRecordId }` index
- `{ verificationStatus, createdAt }` index
- `{ status }` index for legacy records
- `hospitalReports` status/createdAt index

No location collections or migrations are created. Existing geocode IDs remain unchanged.

## Import

Run a read-only dry run first from `Blood-Donation-API`:

```bash
npm run import:hospitals:dry
```

The default `npm run import:hospitals` command is also dry-run and will not insert records.

Actual import requires an explicit command and approval:

```bash
npm run import:hospitals:actual
```

The script downloads the GitHub JSON inside the backend, matches district/upazila names to existing Frontend geocode IDs, stores unmatched records with `unmatchedLocation: true`, preserves the original record in `sourceData`, and creates only `pending` hospitals. It is idempotent using `sourceRecordId` and normalized name/location.

## API

All paths are prefixed with `/api/v1`.

- `GET /hospitals` - public approved directory with `search`, `divisionId`, `districtId`, `upazilaId`, `hospitalType`, `page`, and `limit`
- `GET /hospitals/:id` - approved public details; admin can view pending/rejected
- `POST /hospitals` - authenticated submission, rate limited
- `PATCH /hospitals/:id/status` - admin approve/reject
- `PATCH /hospitals/:id` - admin edit
- `DELETE /hospitals/:id` - admin delete
- `GET /hospitals/admin/duplicates` - admin duplicate groups
- `POST /hospitals/:id/reports` - authenticated hospital report
- `GET /hospitals/admin/reports` - admin report review

## Frontend routes

- `/hospitals`
- `/hospitals/:id`
- `/hospitals/add`
- `/dashboard/admin/hospitals`
