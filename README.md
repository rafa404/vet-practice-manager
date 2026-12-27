# Fern Paw · Veterinary practice manager

[**Open the read-only tour**](https://rafa404.github.io/vet-practice-manager/) · [Mobile schedule](docs/schedule.png) · [Local patient list](docs/patients-local.png)

Explore a fictional dashboard and search three sample pets without an account. To edit cases, schedules and invoices, run the full application locally. The portfolio version pairs a fresh training database with a separate static tour.

![Read-only tour showing an example practice dashboard](docs/tour.png)

The records, activity and amounts are fictional. Use this for software demonstrations only. Never enter personal data or use the printouts for treatment, prescribing or billing.

## Local application

Use Node.js 24.15 or later in the 24.x line and npm. Run all commands from this repository root. The API needs the official MongoDB Community 8.3.16 binary. On a supported host, `mongodb-memory-server` can download it on the first run. To use a verified local binary, set `MONGOMS_SYSTEM_BINARY` to its absolute path and `MONGOMS_RUNTIME_DOWNLOAD` to `false`.

In PowerShell 7, install dependencies and choose a unique, disposable passphrase of at least 12 characters and at most 72 UTF-8 bytes.

```powershell
npm ci --ignore-scripts
$env:DEMO_PASSWORD = Read-Host "Choose a new local demo passphrase" -MaskInput
try { npm run dev } finally { Remove-Item Env:DEMO_PASSWORD -ErrorAction SilentlyContinue }
```

Wait for [the health check](http://127.0.0.1:3000/health) to show a connected database. Then open [the web app](http://127.0.0.1:5173/) and sign in as `admin@example.invalid` with the passphrase you just chose. Use Ctrl+C to stop the servers. The API and database run on loopback. Every start creates a fresh training database, four synthetic staff accounts, three households, three pets, three appointments, and a sample inventory item. Only the local administrator has a known password.

### Things to try

- Look up Pip in **Patients** and open the patient profile.
- In **Workflow**, edit an appointment. A same-day appointment must end after it starts.
- In **Prescriptions**, create a fictional draft, edit it, issue the example and open the print view marked “Training example only”.
- Inspect the invoice calculations, activity log and role settings. Signing out invalidates the active account’s sessions on this server.

## Architecture

```mermaid
flowchart LR
  UI["React · apps/web"] -->|HTTP on loopback| API["NestJS · apps/api"]
  API -->|Mongoose| DB[("Temporary MongoDB")]
  Contracts["Zod schemas · packages/shared"] -->|Request validation| API
  Sample["Fictional data in preview.tsx"] --> Tour["Static tour · dist-preview"]
```

The React client uses [local TypeScript models](apps/web/src/types.ts), TanStack Query and Axios. The NestJS API validates request bodies with shared Zod schemas. The local launcher generates database credentials and a signing key at startup. The web client uses port 5173 and the API uses port 3000.

- `POST /auth/login` compares the password with a bcrypt hash and issues a 30-minute JWT. The browser stores it in the current tab. `POST /auth/logout` invalidates earlier sessions for that account.
- The server checks the current account and role on protected routes. For example, only Admin can read `GET /audit`. Any signed-in user can list patients. Some optional record links lack consistency checks.
- `GET /patients/:id/summary` retrieves a patient’s history. The [data model and API guide](docs/data-model.md) follows a case from appointment to invoice, maps the 18 collections, lists permissions for six roles and includes two runnable MongoDB queries.

## Verification and static tour

| Command | What it does |
| --- | --- |
| `npm run build` | Build the shared contracts, API and full web client, in order |
| `npm run lint` | Check the API and web source |
| `npm test` | Run Jest, Vitest and Node contract tests |
| `npm run test:e2e` | Start a separate temporary database and run API integration tests with generated credentials |
| `npm run build:preview` | Build only the read-only entry in `apps/web/dist-preview/` |
| `npm run preview --workspace=web -- --host 127.0.0.1 --outDir dist-preview` | Serve the tour at the local URL Vite prints |

The tour has a fixed example date and no login, API client, database, payment or write access. Its counts and illustrative charts are sample values. The [workflow](.github/workflows/portfolio.yml) builds and tests the project. Only a manual dispatch on the designated public main branch can publish the tour. Database integration tests run separately on a machine with MongoDB available.

## Maintenance and limits

This is a single-machine teaching application. Records disappear on restart. It has no production storage, health-data compliance guarantees, email service or real payment processing. The local session model is unsuitable for a shared service.

The lockfile pins the tooling tree. The root overrides address development-only glob matching dependencies. npm 11 can label these overrides invalid in `npm ls`. npm 12.2.3 recognizes them. Use a clean install with lifecycle scripts disabled.

Lucide provides icons and Recharts draws the charts. Vite writes front-end dependency credits to `THIRD-PARTY.txt` in each output. MongoDB is a separate dependency governed by its own terms. No MongoDB binary, dataset or general reuse license for the application is included.
