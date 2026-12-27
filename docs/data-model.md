# How the local practice manager stores a case

The [local application](../README.md) starts an authenticated MongoDB process on loopback. Each run gets a fresh [training database](../apps/api/src/runtime.ts). The [seed](../apps/api/src/seed.ts) creates four staff accounts, one practice location, three households, three patients, three appointments and one product. Visits, medical records, prescriptions and invoices start empty. The [public tour](../apps/web/src/preview.tsx) uses separate examples in the browser.

## From appointment to invoice

Pip belongs to the first sample household. Pip's appointment stores the IDs of the patient, household and clinician. Completing the appointment changes its status. Staff create visits, medical records, prescriptions and invoices separately.

Each arrow points to the document that the named field references. Dashed arrows show optional links. The diagram omits repeated links to the same patient and customer.

```mermaid
flowchart TD
  A[Appointment] -->|patientId| P[Patient]
  P -->|customerId| C[Customer]
  A -->|clinicianId| U[User]
  V[Visit] -.->|appointmentId| A
  V -.->|invoiceId| I[Invoice]
  I -.->|prescriptionId| R[Prescription]
  R -.->|medicalRecordId| M[Medical record]
  R -.->|items.productId| B[Product]
```

Appointments, visits, medical records, prescriptions and invoices each store both `patientId` and `customerId` as BSON ObjectIds. A visit can also link several prescriptions through `prescriptionIds`. The API uses Mongoose `populate()` on selected reads, so an ID field can contain an object in the [web response](../apps/web/src/types.ts).

- The [patient page](../apps/web/src/pages/PatientDetail.tsx) requests visits, appointments, medical records and prescriptions by patient ID. It filters the first 100 invoices in the browser. For the full patient invoice history, `GET /patients/:id/summary` [queries by patient ID](../apps/api/src/patients/patients.service.ts).
- The [prescription service](../apps/api/src/prescriptions/prescriptions.service.ts) embeds medicine details in `items`. Setting the status to `Issued` stamps `issuedAt`. `GET /prescriptions/:id/print` combines the record with the earliest undeleted location's details. Issuing a prescription does not lock it against edits.
- The [invoice service](../apps/api/src/invoices/invoices.service.ts) recalculates line totals from quantity and unit price, applies the discount and caps the paid amount at the total. It derives `dueAmount` and `paymentStatus` (`Due`, `Partial` or `Paid`). No money changes hands. Neither workflow deducts stock.

## Collections and indexes

The tables list all 18 MongoDB collections with selected fields and indexes. Each document has an `_id` and `createdAt`. All except audit entries also have `updatedAt` and `deletedAt`. Deletes set `deletedAt` and leave the document in place. Unique indexes still reserve its values.

| Collection | Selected fields | Indexes and lookup keys |
| --- | --- | --- |
| `customerentities` | `customerCode`, `name`, `phone`, `email`, `active` | Unique sparse `customerCode`, compound `(active, deletedAt)` |
| `patiententities` | `patientCode`, `customerId`, `name`, `species`, `breed`, `alerts` | Unique sparse `patientCode`, compound `(customerId, deletedAt)` |
| `appointmententities` | `date`, `startTime`, `endTime`, `clinicianId`, `appointmentType`, `status` | `(date, startTime, deletedAt)`, `(patientId, date ↓, deletedAt)` |
| `visitentities` | `visitNo`, `visitDate`, `reason`, `status`, `followUpDate` | Unique `visitNo`, compound `(patientId, visitDate ↓, deletedAt)` |
| `medicalrecordentities` | `recordType`, `summary`, `diagnosis`, `visitDate`, `clinicianId`, `status` | `(patientId, visitDate ↓, deletedAt)` |
| `prescriptionentities` | `prescriptionNo`, `items`, `clinicianId`, `status`, `issuedAt` | Unique `prescriptionNo`, compound `(patientId, issuedAt ↓, deletedAt)` |
| `invoiceentities` | `invoiceNo`, `lineItems`, `discount`, `total`, `paidAmount`, `dueAmount`, `paymentStatus` | Unique `invoiceNo`, `(customerId, deletedAt)`, `(patientId, deletedAt)`, `(paymentStatus, deletedAt)` |
| `productentities` | `name`, `type`, `category`, `unitPrice`, `stockQuantity`, `lowStockThreshold` | `(active, deletedAt)` |
| `users` | `name`, `email`, `role`, `active`, `passwordHash`, `sessionVersion` | Unique `email`, compound `(role, active)` |
| `roleentities` | `name`, `permissions` | Unique `name` |
| `practicelocationentities` | `name`, `timezone`, `currencySymbol`, print footers | `name` |
| `auditlogentities` | `actorId`, `action`, `entity`, `entityId`, `metadata` | `createdAt ↓`, `(entity, action)` |

The arrow ↓ denotes descending order. Six [reference collections](../apps/api/src/master-data/schemas) each have a text index, an `(active, deletedAt)` index and the unique key below.

| Collection | Unique key | Other fields |
| --- | --- | --- |
| `appointmenttypeentities` | `name` | `defaultDurationMinutes`, `defaultFee`, `color` |
| `prescriptiontemplateentities` | `templateName` | `medicineItems`, `diagnosis`, `followUpDays` |
| `surgerypackageentities` | `surgeryName` | `basePrice`, `requiredTests`, `includedMedicines` |
| `labtestentities` | `testName` | `price`, `sampleType`, `description` |
| `speciesbreedentities` | `(speciesName, breedName)` | `active` |
| `paymentmethodentities` | `name` | `active` |

## What the API checks

The React client uses [Axios](../apps/web/src/api.ts) and TanStack Query. NestJS validates JSON bodies against [request schemas](../apps/api/src/common/api-dtos.ts) built from [shared Zod types](../packages/shared/src/types). The [validation pipe](../apps/api/src/bootstrap.ts) keeps omitted fields out of partial updates. The [record interceptor](../apps/api/src/common/record.guard.ts) rejects malformed route IDs, operator keys and protected fields.

For patient and case writes, the interceptor checks active, undeleted customers and matching patients, using existing IDs on partial edits. A supplied clinician must be an active, undeleted Clinician or Admin. Appointment times must use `HH:MM` with the end after the start on the same day. The API does not check for overlapping bookings.

Optional links such as `appointmentId`, `medicalRecordId` and `items.productId` lack equivalent ownership or existence checks. A Mongoose reference does not enforce referential integrity. Deleting a parent leaves its children in place. Fields such as `locationId`, `appointmentType`, `paymentMethod` and `lineItems.itemId` store strings.

### Sign-in and roles

`POST /auth/login` checks the password with bcrypt and issues a 30-minute bearer token. The browser keeps it in `sessionStorage`. The [JWT strategy](../apps/api/src/auth/jwt.strategy.ts) rechecks the account's active state, deletion flag, email, role and session version. Logout and updates to the password, email, role or active flag increment the account's session version, invalidating prior tokens.

The [role guard](../apps/api/src/auth/roles.guard.ts) uses the user's role and controller decorators. Editing `roleentities.permissions` does not grant access. The [sidebar](../apps/web/src/auth.ts) hides some routes that the API permits.

| Role | API writes |
| --- | --- |
| Admin | All available writes, including account registration, role records, locations, settings and reference data |
| Clinician | Patients, appointments, visits, medical records and prescriptions. Can also create and update prescription templates |
| Receptionist | Customers, patients and appointments. Can also create and update invoices |
| Accountant | Create, update and delete invoices |
| Stock Manager | Create, update and delete products |
| Viewer | No practice record writes |

Any signed-in account can read patient histories, invoices and the staff list at `GET /users`. Only Admin can read `/users/:id`, `/roles` and `/audit`. `GET /reports/basic` allows Admin, Accountant and Viewer.

The dashboard can show recent audit entries to any signed-in account. The [audit interceptor](../apps/api/src/audit/audit.interceptor.ts) logs successful creates, edits and deletes outside auth and audit routes. A log failure does not roll back the change. Use fictional data only.

## Reading the seed

The [list helper](../apps/api/src/common/list-query.ts) filters on `deletedAt: null`, defaults to 25 results ordered by newest creation time and caps pages at 100 results. It escapes search text and runs case-insensitive regular expressions over fields chosen by each service. The text indexes on fields such as patient name and species are separate from this search path. The [customer list](../apps/api/src/customers/customers.service.ts) calculates balances by grouping undeleted invoices by customer and summing `dueAmount`.

To try two reads, follow the [local prerequisites](../README.md), run `npm run build` at the repository root and start `node` there. Paste this block into the Node.js prompt. It starts its own isolated database, reads the synthetic records and closes it. It never starts an HTTP listener.

```js
async function inspectSeed() {
  const { createDemo } = require('./apps/api/dist/bootstrap')
  const { randomBytes } = require('node:crypto')
  const demo = await createDemo(randomBytes(24).toString('hex'))
  try {
    const db = demo.db.db
    const pip = await db.collection('patiententities').findOne(
      { patientCode: 'DEMO-P1', deletedAt: null },
      { projection: { _id: 1 } }
    )
    const appointments = db.collection('appointmententities')
    console.log(await appointments.find(
      { patientId: pip._id, deletedAt: null },
      { projection: { _id: 0, date: 1, startTime: 1, endTime: 1 } }
    ).sort({ date: -1, startTime: -1 }).toArray())

    console.log(await appointments.aggregate([
      { $match: { date: new Date('2030-04-12T00:00:00Z'), deletedAt: null } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]).toArray())
  } finally {
    await demo.close()
  }
}
await inspectSeed()
```

The first result is Pip's 10:00–10:30 appointment on 12 April 2030. The second groups all three appointments for that date under `Confirmed`. The [dashboard](../apps/api/src/dashboard/dashboard.service.ts) uses the server's current day, so its count can differ. See the [API integration tests](../apps/api/test/app.e2e-spec.ts) for examples of invalid appointment times, mismatched households, session revocation and invoice recalculation.
