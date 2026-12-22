<p align="center">
  <img src="docs/assets/banner.svg" alt="Cohort LMS" width="100%" />
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-10b981.svg"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js">
  <img alt="Prisma 7" src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma">
  <img alt="Auth.js v5" src="https://img.shields.io/badge/Auth.js-v5-7c3aed">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-290%20passing-22c55e">
  <img alt="OpenAPI" src="https://img.shields.io/badge/API-OpenAPI%203%20%2B%20Swagger-85EA2D?logo=swagger&logoColor=black">
</p>

<h3 align="center">Run cohort-based programs the way the best academies do: live sessions, mentors, assignments, attendance and an AI assistant, in one multi-tenant platform.</h3>

<p align="center">
  Cohort LMS is a production-grade learning management system for bootcamps, academies, training companies and
  internal universities. One deployment hosts many organizations; each gets courses, cohorts, mentors and learners,
  Google Meet or Zoom live sessions with automatic attendance, assessments, certificates, a leaderboard, referrals and an
  AI assistant grounded in the organization's own knowledge base.
</p>

---

## See it in action

<p align="center">
  <img src="docs/assets/hero.png" alt="Cohort LMS hero" width="100%">
</p>

### Demo video

<p align="center">
  <a href="docs/assets/demo.mp4"><img src="docs/assets/demo.gif" alt="Cohort LMS demo: admin, mentor and learner views: dashboards, cohorts, courses, sessions and assignments" width="88%"></a>
  <br><sub>Screen recording (66 s). Click for the full-quality MP4. Signs in as an admin, a mentor and a learner in turn to show the role-specific dashboards, cohorts, courses, live sessions and assignments.</sub>
</p>

### Animated walkthrough

<p align="center">
  <a href="docs/assets/walkthrough.mp4"><img src="docs/assets/walkthrough.gif" alt="Cohort LMS animated walkthrough" width="88%"></a>
  <br><sub>Feature walkthrough. Click for the MP4.</sub>
</p>

### Screenshots

<table>
<tr><td width="50%"><a href="docs/assets/01-admin-dashboard.png"><img src="docs/assets/01-admin-dashboard.png" alt="Admin dashboard"></a><br><b>Admin dashboard</b><br><sub>Organization-wide view: users, courses, cohorts, attendance and feedback.</sub></td><td width="50%"><a href="docs/assets/02-admin-cohorts.png"><img src="docs/assets/02-admin-cohorts.png" alt="Cohorts"></a><br><b>Cohorts</b><br><sub>A cohort is a course plus dates, a mentor and learners.</sub></td></tr>
<tr><td width="50%"><a href="docs/assets/03-admin-courses.png"><img src="docs/assets/03-admin-courses.png" alt="Courses"></a><br><b>Courses</b><br><sub>Courses with enrollments and completion.</sub></td><td width="50%"><a href="docs/assets/04-admin-learners.png"><img src="docs/assets/04-admin-learners.png" alt="Learners"></a><br><b>Learners</b><br><sub>Progress, status and enrollment per learner.</sub></td></tr>
<tr><td width="50%"><a href="docs/assets/05-mentor-dashboard.png"><img src="docs/assets/05-mentor-dashboard.png" alt="Mentor dashboard"></a><br><b>Mentor dashboard</b><br><sub>Cohort performance, attendance and learner health.</sub></td><td width="50%"><a href="docs/assets/06-mentor-sessions.png"><img src="docs/assets/06-mentor-sessions.png" alt="Live sessions"></a><br><b>Live sessions</b><br><sub>A calendar of sessions with reminders and attendance.</sub></td></tr>
<tr><td width="50%"><a href="docs/assets/07-mentor-assignments.png"><img src="docs/assets/07-mentor-assignments.png" alt="Assignments"></a><br><b>Assignments</b><br><sub>Create, collect and grade submissions.</sub></td><td width="50%"><a href="docs/assets/08-learner-dashboard.png"><img src="docs/assets/08-learner-dashboard.png" alt="Learner dashboard"></a><br><b>Learner dashboard</b><br><sub>Progress, the next live session and pending tasks.</sub></td></tr>
<tr><td width="50%"><a href="docs/assets/09-learner-courses.png"><img src="docs/assets/09-learner-courses.png" alt="My courses"></a><br><b>My courses</b><br><sub>Progress through each enrolled course.</sub></td><td width="50%"><a href="docs/assets/10-learner-assignments.png"><img src="docs/assets/10-learner-assignments.png" alt="My assignments"></a><br><b>My assignments</b><br><sub>Pending, submitted, graded and overdue at a glance.</sub></td></tr>
</table>

### How it works

Everything revolves around the cohort: an admin sets up a course and a batch, a mentor runs the live sessions and grades work, and learners follow the plan while attendance and progress feed back into the dashboards.

```mermaid
flowchart LR
  A[Admin<br/>creates course + modules] --> B[Cohort<br/>course, dates, mentor, learners]
  B --> C[Mentor schedules live sessions<br/>Meet / Zoom / Zoho]
  C --> D[Reminders + attendance sync]
  B --> E[Assignments + assessments]
  E --> F[Mentor grades submissions]
  D --> G[Progress + analytics]
  F --> G
  G --> H[Learner dashboard<br/>certificates + referrals]
  H -- questions --> I[AI assistant<br/>escalates to mentor]
  I --> C
```

<sub>All media above was captured from a local run against seeded dummy data (fake names, `example.com` addresses). Live-session providers (Google Meet, Zoom, Zoho), the AI assistant, email and payments need external accounts, so they are not connected in these captures; the screens show the app with its seeded demo organization.</sub>

## Table of contents

- [See it in action](#see-it-in-action)
- [Why Cohort LMS](#why-cohort-lms)
- [Features by role](#features-by-role)
- [Architecture](#architecture)
- [Quick start (local)](#quick-start-local)
- [Configuration](#configuration)
- [Live sessions: Google Meet, Zoom, Zoho](#live-sessions-google-meet-zoom-zoho)
- [The AI assistant](#the-ai-assistant)
- [API and Swagger](#api-and-swagger)
- [Scheduled jobs](#scheduled-jobs)
- [Deployment](#deployment)
- [Security and tenancy](#security-and-tenancy)
- [Testing](#testing)
- [Project layout](#project-layout)
- [Documentation](#documentation)
- [Known limits](#known-limits)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License and credit](#license-and-credit)

---

## Why Cohort LMS

Self-paced course platforms are built for videos and quizzes. Cohort programs run on *people*: a mentor, a batch of
learners, a calendar of live sessions and a lot of follow-up. Cohort LMS is built around that loop.

| | Video-course platforms | Cohort LMS |
|---|---|---|
| Unit of delivery | A course | A **cohort**: course + dates + mentor + learners |
| Live sessions | Bring your own links | Google Meet, Zoom or Zoho created for you, reminders sent, attendance synced, recordings fetched |
| Mentors | Afterthought | First-class role with its own dashboard, queries inbox, teaching deck and analytics |
| Multi-tenancy | One school per install | Many organizations per install, slug routing, strict data isolation |
| Support | Ticket queue | AI assistant answering from your FAQ, escalating to humans when unsure |
| Cost | Per learner | Free, MIT licensed |

## Features by role

**Super admin** (platform owner)
- Create and manage organizations, see platform-wide usage, act across tenants.

**Admin** (an organization)
- Courses with modules and content (with audience control: everyone, mentors only, learners only).
- Cohorts, enrollments, mentor assignment, bulk session scheduling from a spreadsheet template.
- Learners and mentors (bulk import), attendance, assignments, assessments, placements and certificates.
- Billing with Razorpay, referral program management, feedback and NPS export, notifications and reports.
- The AI knowledge base, learner queries inbox and a teaching deck library.

**Mentor**
- Dashboard of cohorts and learners, session calendar, attendance, assignments and assessments with grading.
- Announcements, learner queries, notifications, analytics and the teaching deck.

**Learner**
- Dashboard with progress, upcoming sessions, pending work and a streak-driven leaderboard.
- Courses, cohorts, assignments (with file uploads), assessments, attendance, certificates and referrals.
- Session feedback, calendar and the AI assistant.

## Architecture

```mermaid
flowchart LR
  U[Super admin, admins,<br/>mentors, learners] --> N[Next.js 16 App Router<br/>UI + 188 API routes]
  N --> A[Auth.js v5<br/>credentials + Google]
  N --> P[(PostgreSQL<br/>Prisma 7, 49 models)]
  N --> S3[(S3 / CloudFront<br/>uploads)]
  N --> AI[OpenAI or Anthropic]
  N --> M[Google Meet, Zoom, Zoho<br/>sessions, attendance, recordings]
  N --> E[Resend, Mailchimp<br/>email]
  N --> R[Razorpay]
  C[Cron caller] -- Bearer CRON_SECRET --> N
```

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router), React, TypeScript, Tailwind CSS |
| Auth | Auth.js (NextAuth v5): credentials and Google OAuth, JWT sessions carrying role and organization |
| Data | PostgreSQL with Prisma 7 and the `pg` adapter (pooled connections) |
| Files | AWS S3 with presigned URLs, optional CloudFront |
| AI | OpenAI or Anthropic, with per-organization knowledge entries |
| Video | Google Meet (service account with domain-wide delegation), Zoom, Zoho Meeting |
| Email | Resend for transactional mail, Mailchimp for community mail |
| Payments | Razorpay |
| Docs | OpenAPI 3 spec with Swagger UI at `/api-docs` |
| Tests | Vitest (290 tests across API routes and libraries) |

## Quick start (local)

New to this? Follow the [step-by-step guide](docs/STEP_BY_STEP.md). It starts from an empty computer.

Needs Node.js 20+ and PostgreSQL 15+.

```bash
git clone https://github.com/Adnanali5454/cohort-lms.git
cd cohort-lms
npm install
cp .env.example .env          # set DATABASE_URL and NEXTAUTH_SECRET at minimum
npm run db:generate
npm run db:push
npm run db:seed               # demo organization, users and content
npm run dev                   # http://localhost:3000
```

Demo accounts created by the seed (all with the password `demo123!`; change or delete them before going live):

| Role | Email |
|---|---|
| Super admin | `superadmin@example.com` |
| Admin | `kavitha.rao@acme.example.com` |
| Mentor | `rahul.mehta@acme.example.com` |
| Learner | `priya.sharma@example.com` |

Prefer containers? `docker compose up -d` starts PostgreSQL and the app (see [docs/QUICK_DEPLOY.md](docs/QUICK_DEPLOY.md)).

## Configuration

Every variable is listed with a comment in [`.env.example`](.env.example). Only the core block is required; each
integration switches on when its keys are present.

| Group | Variables |
|---|---|
| Core | `DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `CRON_SECRET` |
| Sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| AI | `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`, model names, `SUPPORT_EMAIL`, `SUPPORT_WHATSAPP` |
| Storage | `AWS_*`, `AWS_S3_BUCKET`, `AWS_CLOUDFRONT_DOMAIN` |
| Email | `RESEND_API_KEY`, `FROM_EMAIL`, `MAILCHIMP_*` |
| Payments | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` |
| Live sessions | `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_CALENDAR_DELEGATED_EMAIL`, `ZOOM_*`, `ZOHO_*` |
| Referrals | `NEXT_PUBLIC_REFERRAL_REWARD_AMOUNT`, `REFERRAL_WEBHOOK_URL`, `REFERRAL_WEBHOOK_SECRET` |
| Features | `LEARNER_ASSESSMENTS_DISABLED` |

**Referral webhook.** When a learner refers a friend, the referral is saved in the LMS and, if `REFERRAL_WEBHOOK_URL`
is set, posted as JSON to your CRM or automation tool (`Authorization: Bearer <REFERRAL_WEBHOOK_SECRET>` when set). A
CRM outage never blocks the referral.

## Live sessions: Google Meet, Zoom, Zoho

- Sessions can belong to several cohorts at once and are created with a meeting link from the provider you choose.
- Bulk scheduling: download the spreadsheet template, fill it in, upload; every row is validated and created with its link.
- Reminders go out an hour before each session.
- **Attendance** is synced from Google Meet participant data and summarized per learner; recordings are fetched into the
  session record when available.
- Google Meet uses a service account with domain-wide delegation. The full setup, step by step, is in
  [docs/GOOGLE_MEET_SETUP.md](docs/GOOGLE_MEET_SETUP.md).

## The AI assistant

- Answers learners and staff in context: name, organization, course, cohort, current module, progress, pending work and
  the next session are part of the prompt.
- Grounded in the organization's own **knowledge base** (questions and answers managed in Admin > AI knowledge).
- When it is not confident, it marks the conversation **action required**, which puts it in the admin and mentor queries
  inbox for a human, and tells the learner how to reach support.
- Works with OpenAI or Anthropic; conversations are stored per user and organization.

## API and Swagger

- 188 route handlers under `app/api/`, grouped by role (`admin`, `mentor`, `learner`, `superadmin`) and shared resources
  (sessions, profile, notifications, AI, uploads).
- Interactive docs at **`/api-docs`**, JSON spec at `/api/docs/swagger.json`.
- Every handler uses the same helpers: `requireAuth`, `requireRole`, `requireOrganization` and `withApiHandler`, with
  consistent success, error and paginated responses.

See [docs/SWAGGER_API_DOCS.md](docs/SWAGGER_API_DOCS.md) and [docs/API_QUICK_REFERENCE.md](docs/API_QUICK_REFERENCE.md).

## Scheduled jobs

Call these from any scheduler (cron, EventBridge, GitHub Actions, a Vercel cron) with
`Authorization: Bearer $CRON_SECRET`:

| Route | Purpose |
|---|---|
| `/api/cron/session-reminders` | Email reminders an hour before each live session |
| `/api/cron/auto-complete-sessions` | Close sessions whose end time has passed |
| `/api/cron/sync-meet-attendance` | Pull participant data from Google Meet |
| `/api/cron/recompute-attendance-stats` | Refresh per-learner attendance summaries |
| `/api/cron/fetch-meet-recordings` | Attach recordings to finished sessions |

## Deployment

| Target | Guide |
|---|---|
| Docker Compose on any VM (with Caddy or Nginx in front) | [docs/QUICK_DEPLOY.md](docs/QUICK_DEPLOY.md), `deploy/setup.sh`, `Caddyfile`, `nginx.conf` |
| AWS (EC2 or containers, RDS, S3, CloudFront) | [docs/AWS_DEPLOYMENT_GUIDE.md](docs/AWS_DEPLOYMENT_GUIDE.md) |
| Pre-launch checks | [docs/DEPLOYMENT_CHECKLIST.md](docs/DEPLOYMENT_CHECKLIST.md) |

Use `prisma migrate deploy` (via `npm run db:migrate` in development) for production schema changes.

## Security and tenancy

- **Organization isolation.** Every tenant-scoped model carries `organizationId`, and every query filters by it; super
  admins have no organization and are handled explicitly.
- **Role checks twice.** The proxy layer routes each role to its own area; every API handler checks the role again.
- **Content audience.** Mentor-only teaching material is never downloadable by learners.
- **Audit log** of critical actions; passwords hashed with bcrypt; password reset by short-lived code.
- **Uploads** go to private S3 objects served through presigned URLs.
- Report vulnerabilities privately per [SECURITY.md](SECURITY.md).

## Testing

```bash
npm test                 # Vitest: 290 tests, no database needed (Prisma and Auth.js are mocked)
npx tsc --noEmit         # strict type check
npm run test:coverage
```

The suites cover the API routes of every role (including organization isolation and unauthorized access) and the core
libraries (analytics, CSV, session status, API helpers).

## Project layout

```
cohort-lms/
├── app/
│   ├── (dashboard)/   admin, mentor, learner, assistant, profile, settings
│   ├── (public)/      landing, contact, terms
│   ├── superadmin/    platform administration
│   ├── api/           188 route handlers
│   ├── components/    UI by role plus shell, modals and shared components
│   └── lib/           auth, prisma, api-utils, ai, google-meet, zoom, s3, email, razorpay, audit, notifications
├── prisma/            schema (49 models) and seed
├── __tests__/         Vitest suites
├── deploy/            setup script and environment template
└── docs/              guides and the original product plan
```

## Documentation

| Document | What it covers |
|---|---|
| [docs/GOOGLE_MEET_SETUP.md](docs/GOOGLE_MEET_SETUP.md) | Service account, delegation and scopes for Meet |
| [docs/GAMIFICATION_IMPLEMENTATION.md](docs/GAMIFICATION_IMPLEMENTATION.md) | Leaderboard, streaks and engagement mechanics |
| [docs/SWAGGER_API_DOCS.md](docs/SWAGGER_API_DOCS.md) | Documenting new endpoints |
| [docs/product-plan/](docs/product-plan) | The original product plan: data model, design system and section specs |

## Known limits

Being upfront saves you time:

- **Needs Node.js 20+ and PostgreSQL 15+.**
- **Not built yet:** SCORM and xAPI import, native video hosting with progress tracking, a learner mobile app, and a second payment provider (Stripe).
- **Live sessions need your own accounts** with Google Meet, Zoom or Zoho.

Found a gap? [Open an issue](https://github.com/Adnanali5454/cohort-lms/issues).

## Roadmap

- SCORM and xAPI content import.
- Native video hosting with progress tracking.
- A learner mobile app on top of the existing API.
- Stripe as a second payment provider.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; test every change with all four roles
in mind, and use invented people and `example.com` addresses in fixtures.

## License and credit

Released under the [MIT License](LICENSE).

**Copyright © 2026 Syed Ali Adnan.** You are free to use, modify and distribute this project, including commercially. The MIT
License requires that the copyright notice and license text stay with every copy or substantial portion. If you build on
Cohort LMS, please credit **Syed Ali Adnan** with a link to [github.com/Adnanali5454](https://github.com/Adnanali5454) in your README or about page.
