# Civic Connect – Enterprise SaaS Platform

## What Is This Project?

**Civic Connect** is an enterprise-grade crowdsourced civic issue reporting and resolution system. It functions as a smart city governance platform, enabling citizens to report local issues with geo-location, while authorities and admins monitor, analyze, and resolve them through structured workflows. Built for production-ready municipal operations.

---

## Quick Start

### Windows (One-Click)

```bash
start-project.bat
```

Runs prerequisite checks, installs dependencies if needed, and starts backend (port 5000) and frontend (port 8080) in separate windows.

### Manual

```bash
# Backend (port 5000)
cd backend && npm install && npm run dev

# Frontend (port 8080)
cd frontend && npm install && npm run dev
```

**Environment:** Backend needs `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_URL`, `FRONTEND_URL`. Frontend uses `VITE_API_URL` (default: `http://localhost:5000/api/v1`).

---

## User Roles

| Role      | Description                                      |
|-----------|--------------------------------------------------|
| **Citizen**   | Reports issues, tracks status, upvotes, comments |
| **Authority** | Manages issues, assigns to departments, sets budget, requests approval |
| **Admin**     | Full oversight, approves high-budget issues, manages users and settings |

---

## Pages Overview

### Public (No Login)
| Page   | Path   | Description                    |
|--------|--------|--------------------------------|
| Home   | `/`    | Landing page, recent issues     |
| Terms  | `/terms` | Terms of Service             |
| Privacy| `/privacy` | Privacy Policy             |
| About  | `/about`  | About the platform          |
| FAQ    | `/faq`   | Frequently asked questions   |

### Citizen
| Page        | Path      | Description                          |
|-------------|-----------|--------------------------------------|
| Issues      | `/issues` | Browse, filter, search all issues    |
| Issue Detail| `/issues/:id` | View issue, upvote, comment     |
| Report Issue| `/report` | Submit a new issue                    |
| Track Issue | `/track`  | Track your reported issues            |

### Authority
| Page              | Path                         | Description                              |
|-------------------|------------------------------|------------------------------------------|
| Dashboard         | `/authority/dashboard`       | Overview stats and quick actions        |
| Issue Management  | `/authority/issue-management`| Assign, set priority, budget, status     |
| Issue Tracking    | `/authority/issue-tracking`  | Track assigned issues                    |
| Map View          | `/authority/map`             | Issues on map by location               |
| Department Issues | `/authority/departments/issues` | Issues for your department           |
| Comments          | `/authority/comments`        | Respond to citizen comments              |
| Notifications     | `/authority/notifications`   | Alerts and approval requests             |
| Reports           | `/authority/reports`         | Generate reports and export              |
| Profile           | `/authority/profile`        | Edit name, phone, location               |

### Admin
| Page              | Path                         | Description                              |
|-------------------|------------------------------|------------------------------------------|
| Dashboard         | `/admin/dashboard`           | System overview                          |
| Issue Oversight   | `/admin/issue-oversight`     | Approve/reject high-budget issues        |
| User Management   | `/admin/users`               | Manage users                             |
| Authority Mgmt    | `/admin/authorities`         | Manage authority accounts                |
| Role Management   | `/admin/roles`               | Assign roles                             |
| Analytics         | `/admin/analytics`            | Stats, trends, heatmaps, reports         |
| Reports           | `/admin/reports`             | System reports                           |
| Audit Logs        | `/admin/audit-logs`          | Activity history                         |
| Settings          | `/admin/settings/*`          | Categories, priorities, system config    |
| Profile           | `/admin/profile`             | Admin profile                            |

---

## How to Use

### 1. Run the Project

```bash
# Backend (port 5000)
cd backend && npm install && npm run dev

# Frontend (port 8080)
npm install && npm run dev
```

### 2. Environment Variables

- **Backend**: `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_URL` (for images), `FRONTEND_URL`
- **Frontend**: `VITE_API_URL` (default: `http://localhost:5000/api/v1`)

### 3. Typical Flow

1. **Citizen** registers → reports issue (with photos, location) → gets issue ID
2. **Authority** sees issue → assigns to department → sets budget (low/medium/high)
3. **If high budget** → Authority requests approval → **Admin** approves or rejects
4. **Authority** updates status (verified → in progress → resolved)
5. **Citizen** gets notifications and can track progress

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), Framer Motion, Recharts, Leaflet, react-leaflet |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose |
| **Auth** | JWT (jsonwebtoken), bcrypt, Role-Based Access Control (RBAC) |
| **Real-time** | Socket.io (WebSocket) |
| **State/Data** | TanStack React Query |
| **Forms** | React Hook Form, Zod |
| **File Upload** | Multer, Cloudinary |
| **Security** | Helmet, CORS, express-rate-limit, express-validator |

---

## Key Features

- **Report issues** – Title, description, category, location (with map), photos (up to 5)
- **Track issues** – Status updates (reported → verified → in progress → resolved)
- **Budget workflow** – Low/Medium: direct resolution; High: admin approval required
- **Dual-path routing** – Automatic routing (Admin Path vs Direct Path) based on budget, priority, location
- **Upvotes** – One upvote per user per issue
- **Comments** – Citizens and authorities can discuss issues
- **Notifications** – Real-time alerts for updates, comments, assignments, approvals
- **Map view** – Browse issues by location (Leaflet + OpenStreetMap)
- **Analytics & reports** – Stats, trends, heatmaps, resolution time
- **SLA tracking** – firstResponseAt, slaResponseHours, escalation logic
- **Status history** – Full audit trail per issue
- **Rejection & re-submit** – Admin can reject with reason; citizen can re-submit revised issues

---

## Previous Solution (Traditional Civic Issue Reporting)

Traditional municipal issue reporting typically relies on:

| Method | What They Miss (vs Civic Connect) |
|--------|----------------------------------|
| **Call centers / hotlines** | No geo-location, no photo evidence, manual logging, no real-time status tracking |
| **Physical forms / walk-in offices** | Limited accessibility, paper-based, no digital trail, slow routing |
| **Email / generic portals** | No structured workflow, no department routing, no SLA enforcement |
| **Scattered departmental systems** | No unified view, no cross-department analytics, citizens must know which department to contact |

**Civic Connect addresses these gaps** with a single platform: geo-tagged reports with photos, automatic routing, real-time notifications, SLA enforcement, full audit trail, and analytics for authorities and admins.

---

## Future Scope

- **Audit logs** – Full audit trail for admin actions (role change, delete, approve)
- **Role management** – Dedicated UI for role assignment
- **Notification settings** – User-configurable notification preferences
- **Pagination & sorting** – Server-side pagination and sort controls for large issue lists
- **Marker clustering** – Map clustering for 1000+ markers
- **SLA breach count** – Dashboard metric for escalated/overdue issues
- **Issues by department/location** – Aggregated views on dashboard
- **ML/AI integration** – Priority prediction, category auto-suggestion, duplicate detection (see ML Model section)
- **Mobile app** – Native iOS/Android for on-the-go reporting

---

## ML Model (Metrics)

**Current status:** No ML/AI models are implemented in the system.

**Potential future ML use cases:**

| Use Case | Description | Possible Metrics |
|----------|-------------|------------------|
| Priority prediction | Auto-suggest priority based on title, description, category | Accuracy, F1-score |
| Category auto-suggestion | Suggest category from text/photo | Top-k accuracy |
| Duplicate detection | Detect similar/duplicate issues | Precision, recall |
| Resolution time estimation | Predict time-to-resolution | MAE, RMSE |
| Hotspot prediction | Predict high-issue zones | Spatial accuracy |

*Metrics would be defined when models are implemented.*

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND (React + Vite)                        │
│  Pages: Index, Issues, Report, Track, Authority Dashboard, Admin Panel  │
│  Components: IssueMap, IssueCard, StatusTracker, shadcn/ui               │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │ REST API + WebSocket
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           BACKEND (Node.js + Express)                    │
│  Routes: /auth, /issues, /departments, /analytics, /users, /notifications│
│  Middleware: JWT auth, RBAC, rate limit, upload (Multer/Cloudinary)     │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           DATABASE (MongoDB)                             │
│  Models: User, Issue, Department, Comment, Notification                  │
└─────────────────────────────────────────────────────────────────────────┘
```

**Backend structure:**
```
backend/src/
├── config/          # Database, env
├── controllers/     # Issue, Auth, Analytics, Department, User, etc.
├── middleware/     # Auth, authorize, upload, errorHandler
├── models/         # User, Issue, Department, Comment, Notification
├── routes/         # API routes
├── utils/          # notificationService, logger, responseHelper
└── server.js       # Express app, Socket.io, CORS, rate limiting
```

**Frontend structure:**
```
frontend/src/
├── components/     # layout, issues, map, dashboard, ui
├── hooks/          # useAuth, useI18n, useSocketEvents
├── lib/            # api.ts, motion.ts, utils.ts
└── pages/          # Citizen, Authority, Admin pages
```

---

## Limitations

- **No ML/AI** – No automated priority/category suggestion or duplicate detection
- **Pagination** – Issues API can return all issues; may cause performance issues with 10,000+ records
- **Audit logs** – Admin audit trail (role change, delete, approve) not implemented
- **Admin self-deletion** – No guard against deleting the last admin account
- **Heatmap** – Uses address aggregation; geo heatmap API exists but not fully wired in all views
- **Marker clustering** – Map may lag with 1000+ markers; clustering not implemented
- **Role management** – Dedicated page is stub; role changes done via User Management
- **Notification settings** – User preferences for notifications not configurable
- **Offline support** – No PWA or offline capability for reporting

---

## Enterprise Features

- **Real-time updates** – Socket.io for instant issue creation/status updates
- **Issue lifecycle** – Reported → Assigned → Pending → In Progress → Under Review → Completed / Escalated
- **SLA tracking** – firstResponseAt, slaResponseHours, escalation logic
- **Status history** – Full audit trail per issue
- **Admin Command Center** – KPI cards, glassmorphism UI
- **Premium auth screens** – Split-screen layout, gradient mesh

---

## Dual-Path Routing Engine

The system uses an intelligent routing engine that automatically decides how each issue is processed. **Citizens do not choose the path**; the system decides based on business rules.

### Routing Rules

| Condition | Path | SLA |
|-----------|------|-----|
| High budget | Admin Path | 72 hours |
| High priority (critical) | Admin Path | 72h / 48h / 24h by budget |
| Location in high-risk zone | Admin Path | 72h / 48h / 24h by budget |
| Infrastructure category + estimated cost > 10,000 | Admin Path | 72h / 48h / 24h by budget |
| Medium/Low budget + non-critical + other | Direct Path | 48h / 24h |

**Infrastructure categories:** electricity, roads, water, drainage

**High-risk zones:** Configure via env `HIGH_RISK_ZONES` (JSON array of `{minLat, maxLat, minLng, maxLng}`). Use `[]` to disable. Example: `HIGH_RISK_ZONES=[{"minLat":12.9,"maxLat":13.1,"minLng":77.5,"maxLng":77.7}]`

### Path 1: Admin Path (High Budget / Critical)

1. Citizen submits issue → Routing engine → **Admin Approval Queue**
2. Admin reviews: Approve → assign to authority; Reject → mark rejected
3. Authority resolves after approval
4. If authority does not respond within SLA → Escalation

### Path 2: Direct Path (Low / Medium Budget)

1. Citizen submits issue → Routing engine → **Direct assignment to authority**
2. Authority updates status and resolves
3. Admin has monitoring visibility but no approval required

### SLA by Budget

- **High** → 72 hours
- **Medium** → 48 hours
- **Low** → 24 hours

A background job runs every 10 minutes to escalate overdue issues and notify admins.

### Route Visibility

- **Issue Detail** – Badge shows "Admin Path" or "Direct Path"
- **Admin Oversight** – Filter by route type; KPI cards show Admin Path vs Direct Path counts

---

## Additional Documentation

| Document | Location | Description |
|----------|----------|-------------|
| **Frontend** | [docs/FRONTEND.md](./docs/FRONTEND.md) | Frontend structure, tech stack, pages, routes, Share feature |
| Admin Panel Audit | [docs/ADMIN_PANEL_AUDIT_REPORT.md](./docs/ADMIN_PANEL_AUDIT_REPORT.md) | Historical audit, fixes applied, remaining recommendations |
| Enterprise Transformation | [docs/ENTERPRISE_TRANSFORMATION.md](./docs/ENTERPRISE_TRANSFORMATION.md) | Architecture, design system, workflow details |
| Backend API | [backend/README.md](./backend/README.md) | API endpoints, models, setup |
