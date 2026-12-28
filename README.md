# Student Management System

A complete, responsive full-stack college administration dashboard built with **React**, **TypeScript**, **Tailwind CSS**, **Express.js**, and **SQLite**.

No paid APIs or external API keys are required. All student and course records persist locally in a SQLite database (`backend/data/student_management.db`).

## Project Structure

```text
.
├── backend/                  # Express.js REST API & SQLite database layer
│   ├── data/                 # Auto-created SQLite database file location
│   ├── routes/
│   │   ├── courses.ts        # Course CRUD API routes
│   │   ├── dashboard.ts      # Live summary & chart statistics endpoint
│   │   └── students.ts       # Student CRUD, search, filter, sort & pagination routes
│   ├── app.ts                # Express app setup, security headers, CORS & routing
│   ├── database.ts           # SQLite schema, WAL mode, foreign keys & initial seed
│   ├── package.json          # Standalone backend manifest
│   ├── server.ts             # Standalone backend entry point (port 5000)
│   ├── tsconfig.json         # Backend TypeScript config
│   └── validation.ts         # Zod validation schemas & helpers
├── src/                      # React + TypeScript frontend
│   ├── components/
│   │   ├── ConfirmDialog.tsx
│   │   ├── CourseModal.tsx
│   │   ├── CoursesView.tsx
│   │   ├── DashboardView.tsx
│   │   ├── Sidebar.tsx
│   │   ├── StudentDetailDrawer.tsx
│   │   ├── StudentModal.tsx
│   │   ├── StudentsView.tsx
│   │   └── Toast.tsx
│   ├── services/
│   │   └── api.ts            # Typed REST API client & CSV export helper
│   ├── types/
│   │   └── index.ts          # Shared TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts                 # Unified server serving API + Vite frontend on port 3000
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Quick Start (Unified Mode)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start both the Express + SQLite API and React frontend on port `3000`:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser.

On first launch, SQLite automatically creates `backend/data/student_management.db` and seeds 6 academic courses and 18 sample students once (only when the database is empty). Any changes you make are saved permanently.

## Running Frontend and Backend Separately

1. Install root dependencies:
   ```bash
   npm install
   ```
2. Start the standalone backend API (`http://localhost:5000`):
   ```bash
   npm run dev:backend
   ```
   *(Or inside `backend/`: `npm install && npm run dev`)*
3. In a second terminal, start the frontend (`http://localhost:3000`, proxying `/api` to port `5000`):
   ```bash
   npm run dev:frontend
   ```

## Production Build

```bash
npm run build
npm start
```

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check confirming SQLite backend is running |
| `GET` | `/api/dashboard` | Summary totals, recent admissions, and chart statistics |
| `GET` | `/api/students` | List students (`search`, `courseId`, `year`, `status`, `page`, `limit`, `sortBy`, `sortDir`) |
| `GET` | `/api/students/:id` | Retrieve a single student record |
| `POST` | `/api/students` | Create a new student record (validated) |
| `PUT` | `/api/students/:id` | Update an existing student record (validated) |
| `DELETE` | `/api/students/:id` | Delete a student record |
| `GET` | `/api/courses` | List all courses with live enrollment counts |
| `GET` | `/api/courses/:id` | Retrieve a single course |
| `POST` | `/api/courses` | Create a new course |
| `PUT` | `/api/courses/:id` | Update a course (syncs enrolled student records) |
| `DELETE` | `/api/courses/:id` | Delete a course (prevented if students are enrolled) |

## Optional Environment Variables

- `PORT` — Server port for unified mode (default: `3000`)
- `BACKEND_PORT` — Server port for standalone backend mode (default: `5000`)
- `SQLITE_DB_PATH` — Custom `.db` file path for SQLite storage
- `CORS_ORIGINS` — Comma-separated allowed origins for cross-origin local development
