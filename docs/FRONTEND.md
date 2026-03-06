# Civic Connect – Frontend Documentation

All frontend-related information in one place.

---

## Project Structure

The frontend lives in the **`frontend/`** folder:

```
civic-connect-main/
├── frontend/
│   ├── src/               # Frontend source
│   │   ├── components/   # Reusable UI components
│   │   │   ├── layout/    # Header, Footer, PageTransition, AnimatedSection
│   │   │   ├── issues/   # IssueCard, StatusTracker, IssueKanban
│   │   │   ├── map/      # IssueMap
│   │   │   ├── dashboard/# StatCard, etc.
│   │   │   └── ui/       # shadcn/ui components
│   │   ├── hooks/        # useAuth, useI18n, useSocketEvents
│   │   ├── lib/          # api.ts, motion.ts, utils.ts
│   │   └── pages/        # All page components
│   ├── public/            # Static assets
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── tsconfig.json
│   └── package.json      # Frontend dependencies
├── backend/
└── docs/
```

---

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React 18 |
| Language | TypeScript |
| Build | Vite |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui (Radix) |
| Animation | Framer Motion |
| Charts | Recharts |
| Maps | Leaflet, react-leaflet |
| State/Data | TanStack React Query |
| Real-time | Socket.io Client |
| Forms | React Hook Form, Zod |
| Routing | React Router v6 |

---

## How to Run Frontend

```bash
# From project root
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:8080** (or 8081 if 8080 is in use).

**Environment:** Set `VITE_API_URL` if backend is not at `http://localhost:5000/api/v1`.

---

## Pages & Routes

### Public (no login)
| Route | Page | Description |
|-------|------|-------------|
| `/` | Index | Landing page |
| `/platform` | Platform | Product overview |
| `/features` | Features | Core features |
| `/live` | LiveDashboard | Live stats + map |
| `/usecases` | UseCases | Use cases |
| `/workflow` | Workflow | Budget workflow |
| `/trust` | Trust | Trust & reliability |
| `/contact` | Contact | Contact form |
| `/terms` | Terms | Terms of Service |
| `/privacy` | Privacy | Privacy Policy |
| `/about` | About | About |
| `/faq` | Faq | FAQ |

### Auth
| Route | Page |
|-------|------|
| `/login` | Login (login + register) |
| `/forgot-password` | ForgotPassword |

### Citizen
| Route | Page |
|-------|------|
| `/issues` | Issues (browse, filter, search) |
| `/issues/:id` | IssueDetail (view, upvote, **Share**, comment) |
| `/report` | ReportIssue |
| `/track` | TrackIssue |
| `/dashboard` | Dashboard |

### Authority
| Route | Page |
|-------|------|
| `/authority/dashboard` | AuthorityDashboard |
| `/authority/issue-management` | AuthorityIssueManagement |
| `/authority/issue-tracking` | AuthorityIssueTracking |
| `/authority/map` | AuthorityMap |
| `/authority/departments/issues` | AuthorityDepartmentIssues |
| `/authority/comments` | AuthorityComments |
| `/authority/notifications` | AuthorityNotifications |
| `/authority/reports` | AuthorityReports |
| `/authority/profile` | AuthorityProfile |

### Admin
| Route | Page |
|-------|------|
| `/admin/dashboard` | AdminDashboard |
| `/admin/issue-oversight` | AdminIssueOversight |
| `/admin/users` | AdminUserManagement |
| `/admin/authorities` | AdminAuthorityManagement |
| `/admin/roles` | AdminRoleManagement |
| `/admin/analytics` | AdminAnalytics (with sub-routes) |
| `/admin/reports` | AdminReports |
| `/admin/audit-logs` | AdminAuditLogs |
| `/admin/notification-settings` | AdminNotificationSettings |
| `/admin/settings/categories` | AdminCategoryPrioritySettings |
| `/admin/settings/system` | AdminSystemConfiguration |
| `/admin/system-monitoring` | AdminSystemMonitoring |
| `/admin/profile` | AdminProfile |

---

## Key Frontend Features

- **Share** – On Issue Detail (`/issues/:id`), sidebar has a Share button that copies the issue URL to clipboard.
- **Upvote** – Support an issue (one per user).
- **Comments** – Discuss issues; nested replies supported.
- **Map view** – Leaflet map with issue markers.
- **Real-time** – Socket.io for live issue updates.
- **i18n** – `useI18n` hook for translations.

---

## Config Files

| File | Purpose |
|------|---------|
| `vite.config.ts` | Vite build config, aliases (`@/`) |
| `tailwind.config.ts` | Tailwind theme, content paths |
| `tsconfig.json` | TypeScript config |
| `postcss.config.js` | PostCSS (Tailwind) |

---

## Related Docs

- [DOCUMENTATION.md](../DOCUMENTATION.md) – Main project docs
- [backend/README.md](../backend/README.md) – API reference
