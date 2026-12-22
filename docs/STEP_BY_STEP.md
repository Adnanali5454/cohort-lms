# Set up Cohort LMS, step by step

Cohort LMS is live batches, assignments and progress for learners. It is free and open source. This guide is for people who have not done this before.

## 1. Install three free tools

| Tool | Why you need it | Check it works |
|---|---|---|
| [Git](https://git-scm.com/downloads) | Downloads the code | `git --version` |
| [Node.js](https://nodejs.org) 20 or newer | Runs the app | `node -v` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | Runs the database | `docker ps` |

Open Docker Desktop once and leave it running. Then open a terminal: **Terminal** on Mac or Linux, **Git Bash** on Windows (it comes with Git).

## 2. Download Cohort LMS

```bash
git clone https://github.com/Adnanali5454/cohort-lms.git
cd cohort-lms
```

## 3. Start a database

```bash
docker run -d --name cohort-db -e POSTGRES_USER=lms -e POSTGRES_PASSWORD=lms -e POSTGRES_DB=lms -p 127.0.0.1:5432:5432 postgres:16
```

## 4. Make your settings file

```bash
cp .env.example .env
```

Open `.env` in a text editor and set two lines:

| Line | What to put |
|---|---|
| `DATABASE_URL` | `postgresql://lms:lms@localhost:5432/lms` |
| `NEXTAUTH_SECRET` | A long random value. Run `openssl rand -hex 32` and copy the result. |

## 5. Start it

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

## 6. Open it

Go to http://localhost:3000 and sign in with a demo account. The password for all of them is `demo123!`.

| Role | Email |
|---|---|
| Admin | `kavitha.rao@acme.example.com` |
| Mentor | `rahul.mehta@acme.example.com` |
| Learner | `priya.sharma@example.com` |

## 7. Your first five minutes

1. Sign in as the admin and open **Cohorts**.
2. Press **Create Cohort** and make a test batch.
3. Sign in as the mentor in a private window and look at the dashboard.
4. Sign in as the learner and open the course.

## When you are ready for real people

Delete the demo accounts first, or change their passwords. Then follow [QUICK_DEPLOY.md](QUICK_DEPLOY.md). It covers the server, the https address and backups.

## If something goes wrong

| What you see | What to do |
|---|---|
| `Cannot connect to the Docker daemon` | Open Docker Desktop, wait until it says it is running, then try again. |
| `port is already allocated` (5432) | Another database is using that port. Use `5433:5432` in the step 3 command, and in `.env` change `localhost:5432` to `localhost:5433`. |
| `Port 3000 is in use` | Next.js picks the next free port and prints it. Use the address it prints, and set the same one in `.env`. |

## Good to know

- Live classes need your own Zoom, Google Meet or Zoho account.
- No SCORM import and no mobile app yet.

The steps up to opening the app were run on a clean copy on 22 December 2026, with a separate test database.

## Stuck?

- Open an [issue](https://github.com/Adnanali5454/cohort-lms/issues) and say which step you were on.
- Want it set up for you? Visit [landingease.com](https://landingease.com).
