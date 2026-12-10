# ClaimGuard

**Insurance Claim Pre-Screening Tool for Small Clinics**

An M.Sc. IT capstone project that helps small clinics and diagnostic labs catch insurance claim errors *before* submission — reducing claim denials, saving billing staff time, and protecting clinic revenue.

---

## Problem Statement

Small clinics and diagnostic labs lose significant revenue every year due to insurance claim denials caused by coding errors, missing documentation, or incomplete pre-authorizations. Most small practices can't afford full-time medical billing specialists or expensive enterprise claim-scrubbing suites (e.g., Athenahealth, Optum, Waystar), which are built for large hospital networks with dedicated IT teams.

**ClaimGuard** is a lightweight, standalone pre-screening tool purpose-built for small clinics — catching common denial-causing errors using a transparent, configurable rules engine, without requiring a big billing-suite subscription.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (`create-react-app`) |
| Backend | Java, Spring Boot (Spring Web, Spring Data JPA, Spring Security) |
| Database | MySQL |
| Auth | JWT-based authentication, role-based access control |
| Build Tools | Maven (backend), npm (frontend) |

---

## Project Structure

```
claimguard/
├── claimguard-backend/     # Spring Boot REST API
├── claimguard-client/      # React frontend
├── docs/                   # ER diagrams, API docs, screenshots, project report assets
├── .gitignore
├── LICENSE
└── README.md
```

---

## Roles

| Role | Responsibilities |
|---|---|
| **Admin** | Manage staff and patients, configure denial rules, view analytics |
| **Doctor** | Register and update patients, review and confirm claims assigned to them |
| **Billing Staff** | Enter claims (select existing patients), run risk checks, fix flagged issues |

---

## Core Workflow

1. Admin or doctor registers patients; billing staff enters a new claim (patient, diagnosis codes, procedure codes, insurer)
2. The Rules Engine evaluates the claim against configurable denial-risk rules
3. System returns a risk score with plain-English explanations for any flags
4. Staff fixes flagged issues and re-checks until the claim is clean
5. Admin dashboard tracks how many claims were caught before submission (= revenue saved)

---

## Status

🚧 **In development** — M.Sc. IT capstone project (academic MVP in progress)

---

## Getting Started

### Backend

Create `claimguard-backend/src/main/resources/application-local.properties` from `application-local.properties.example` and set your MySQL password and a JWT secret, then run:

```bash
cd claimguard-backend
./mvnw spring-boot:run
```

The API runs at `http://localhost:8080`.

### Frontend

```bash
cd claimguard-client
npm install
npm start
```

The app runs at `http://localhost:3000` by default (the backend CORS configuration also allows `http://localhost:3001`).

### Demo logins

On first startup against an empty database, `DataSeeder` creates a demo clinic with sample
patients, insurers, diagnosis/procedure codes, denial rules and claims.

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `password123` |
| Doctor | `doctor` | `password123` |
| Billing Staff | `billing` | `password123` |

Demo claims cover a flagged claim, a clean claim ready to submit, and a submitted claim awaiting
an admin outcome. The seeder skips itself if any user already exists, so existing data is never
overwritten.

---

## License

MIT