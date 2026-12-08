# KrazyPulse QA Workbench

**KrazyPulse QA Workbench** is a full-stack Software Quality Assurance (QA) and Test Engineering showcase application built with React, TypeScript, Tailwind CSS, and an Express REST API.

It demonstrates end-to-end QA workflows across STLC test execution, boundary-value and negative input verification, live REST API inspection, defect lifecycle management, and automated UI/API testing.

---

## Architecture Overview

- **Frontend (`/src`)**: React 19 + TypeScript + Tailwind CSS dashboard featuring:
  - **Overview & Metrics**: Live KPIs for Total Test Cases, Pass Rate %, Open Bugs by Severity, Average API Latency (ms), STLC Module Coverage Matrix, and recent endpoint response telemetry.
  - **Interactive Test Case Runner**: 16 pre-loaded functional, boundary, and negative test cases across `User Registration`, `Form Validation`, `Order & Checkout Rules`, and `Record Lookup`. Supports module/type filtering, single or batch automated execution, manual status overrides (`Passed`, `Failed`, `Blocked`, `Untested`), and persistent execution notes.
  - **Boundary & Negative Input Sandbox**: Interactive form with one-click presets (`Valid`, `Boundary Min`, `Boundary Max`, `Invalid Format`, `Missing Required`, `Duplicate Submission`), exact validation rules reference, HTTP status inspection, and structured field error diagnostics.
  - **Live REST API & Endpoint Inspector**: Built-in API runner with endpoint presets, editable JSON request body, live response status/latency/size telemetry, copyable `curl` commands, and an active backend records table.
  - **Defect / Bug Tracker Board**: Pre-populated QA defects with severity/status/search filters, detail drawer, create/update/delete workflows, and CSV/JSON exports.
  - **QA Execution & Defect Report Export**: Download full reports in **Markdown** or **JSON**.
- **Backend (`/server.ts`, `/server/qaStore.ts`)**: Node.js + Express REST server with strict payload validation (`400`, `409`, `422`, `404`), rolling API latency measurement, and Vite middleware integration.
- **Automated QA Artifacts**:
  - `tests/e2e/workbench.spec.ts` — Playwright end-to-end UI tests
  - `tests/api/test_endpoints.py` — PyTest REST API & boundary test suite
  - `qa/KrazyPulse_API.postman_collection.json` — Postman v2.1 collection with embedded test assertions

---

## REST API Contract

| Endpoint | Method | Success | Error / Negative Statuses |
| --- | --- | --- | --- |
| `/api/health` | `GET` | `200 OK` | — |
| `/api/records` | `GET` | `200 OK` | — |
| `/api/records/validate` | `POST` | `200 OK` | `400 Bad Request` (`ERR_MISSING_REQUIRED`), `422 Unprocessable Entity` (`ERR_VALIDATION_FAILED`) |
| `/api/records` | `POST` | `201 Created` | `400 Bad Request`, `422 Unprocessable Entity`, `409 Conflict` (`ERR_DUPLICATE_RECORD`) |
| `/api/records/:id` | `GET` | `200 OK` | `404 Not Found` (`ERR_RECORD_NOT_FOUND`) |
| `/api/test-cases` | `GET` | `200 OK` | — |
| `/api/test-cases/:id/run` | `POST` | `200 OK` | `404 Not Found` |
| `/api/test-cases/run-batch` | `POST` | `200 OK` | — |
| `/api/defects` | `GET` / `POST` | `200 OK` / `201 Created` | `400 Bad Request`, `422 Unprocessable Entity` |
| `/api/defects/:id` | `PATCH` / `DELETE` | `200 OK` | `404 Not Found` |
| `/api/metrics` | `GET` | `200 OK` | — |

---

## Getting Started

### 1. Install Dependencies & Start the Application

```bash
npm install
npm run dev
```

The application and Express API will be available at `http://localhost:3000`.

For a production build:

```bash
npm run build
NODE_ENV=production npm start
```

### 2. Run Playwright E2E UI Tests

Install Playwright browser binaries once if not already installed:

```bash
npx playwright install chromium
```

Run the E2E suite against the app:

```bash
npm run test:e2e
```

### 3. Run PyTest API Suite

Ensure the server is running on port `3000`, then install Python dependencies and run PyTest:

```bash
pip install pytest requests
pytest tests/api/test_endpoints.py -v
```

### 4. Run Postman Collection (via Newman or Postman App)

Import `qa/KrazyPulse_API.postman_collection.json` into Postman or run headless with Newman:

```bash
npx newman run qa/KrazyPulse_API.postman_collection.json
```
