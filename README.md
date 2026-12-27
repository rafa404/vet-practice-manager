# Fern Paw · Veterinary practice manager

A veterinary records application with two ways to explore it. Run the **local application** to work with example cases, schedules and invoices. Build the **read-only tour** to explore a fictional dashboard and search three sample pets without an account or database.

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

Wait for [the health check](http://127.0.0.1:3000/health) to show a connected database. Then open [the web app](http://127.0.0.1:5173/) and sign in as `admin@example.invalid` with the passphrase you just chose. Use Ctrl+C to stop the servers. The API and database run on loopback. Every start creates a fresh training database, four synthetic staff accounts, three households with pets and scheduled visits, and a sample inventory item. Only the local administrator has a known password.

### Things to try

- Look up Pip in **Patients** and open the patient profile.
- In **Workflow**, edit an appointment. A same-day appointment must end after it starts.
- In **Prescriptions**, create a fictional draft, edit it, issue the example and open the watermarked print view.
- Inspect the invoice calculations, activity log and role settings. Signing out invalidates the active account’s sessions on this server.

## Architecture

```mermaid
flowchart LR
  UI["React · apps/web"] -->|HTTP on loopback| API["NestJS · apps/api"]
  API -->|Mongoose| DB[("Temporary MongoDB")]
  Contracts["TypeScript and Zod · packages/shared"] --> UI
  Contracts --> API
  Sample["Fictional data in preview.tsx"] --> Tour["Static tour · dist-preview"]
```

The application uses React Query and Axios with a NestJS API. The server checks JWTs, account state, write permissions and record references. It hashes passwords with bcrypt and generates database credentials and a signing key at startup. The browser keeps the session in the current tab. There is no external database setting or server secret to configure. The web client assumes port 5173 and the API assumes port 3000.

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
