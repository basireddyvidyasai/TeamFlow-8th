# TeamFlow

A full-stack collaborative platform for software engineering teams to plan, execute, and investigate work in one place.

## Features

- **Multi-view project visualization** — Kanban, calendar, and list views with per-user persisted preferences
- **Task management** — Status workflow, priorities, assignees, due dates, dependencies, attachments, and @mentions
- **Root Cause Analysis** — Structured investigations with mandatory reviewer sign-off
- **Notifications** — In-app bell alerts and email pipeline with duplicate suppression
- **Analytics dashboard** — Completion rates, workload, velocity, RCA volume, and project health
- **CSV export** — Scoped to active filter state
- **Theme customization** — Light/dark mode with instant switching
- **Responsive design** — Desktop, tablet, and mobile layouts

## Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, Vite, React Router        |
| Backend  | Node.js, Express                    |
| Database | MongoDB with Mongoose               |
| Auth     | JWT                                 |
| Email    | Nodemailer (optional SMTP)          |

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [MongoDB](https://www.mongodb.com/try/download/community) running locally on port 27017

## Quick Start

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Start MongoDB

Ensure MongoDB is running on `mongodb://localhost:27017`.

### 3. Seed demo data

```bash
npm run seed
```

### 4. Start the backend (port 5001)

```bash
npm run dev:backend
```

### 5. Start the frontend (port 3000)

In a second terminal:

```bash
npm run dev:frontend
```

Open [http://localhost:3000](http://localhost:3000)

### Demo credentials

| Email               | Password    |
|---------------------|-------------|
| alex@teamflow.dev   | password123 |
| jordan@teamflow.dev | password123 |

## Project Structure

```
teamflow/
├── backend/
│   ├── config/         # Database connection
│   ├── middleware/     # Auth, upload, access control
│   ├── models/         # Mongoose schemas
│   ├── routes/         # REST API endpoints
│   ├── services/       # Notifications, activity logging
│   ├── scripts/        # Database seed
│   └── server.js       # Entry point
├── frontend/
│   └── src/
│       ├── api.js          # API client
│       ├── components/     # Shared UI components
│       ├── context/        # Auth and theme providers
│       ├── pages/          # Route pages
│       └── styles/         # Global CSS
└── package.json
```

## API Endpoints

| Method | Endpoint                              | Description              |
|--------|---------------------------------------|--------------------------|
| POST   | `/api/auth/register`                  | Create account           |
| POST   | `/api/auth/login`                     | Sign in                  |
| GET    | `/api/projects`                       | List projects            |
| GET    | `/api/tasks/project/:id`              | List tasks               |
| GET    | `/api/tasks/project/:id/export`       | Export filtered CSV      |
| GET    | `/api/rca/project/:id`                | List RCA investigations  |
| GET    | `/api/analytics/project/:id`          | Dashboard analytics      |
| GET    | `/api/notifications`                  | In-app notifications     |

## Configuration

Copy `backend/.env.example` to `backend/.env` and adjust:

- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Secret for signing tokens
- `SMTP_*` — Optional email delivery (logs to console without SMTP)

## License

MIT
