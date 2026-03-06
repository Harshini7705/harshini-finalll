# Civic Connect

Enterprise-grade crowdsourced civic issue reporting and resolution system. A smart city governance platform enabling citizens to report local issues with geo-location, while authorities and admins monitor, analyze, and resolve them through structured workflows.

## Quick Start

### Option 1: One-Click Launcher (Windows)

```bash
start-project.bat
```

This script checks prerequisites, installs dependencies if needed, and starts both backend and frontend on ports 5000 and 8080.

### Option 2: Manual Setup

```bash
# Backend (port 5000)
cd backend && npm install && npm run dev

# Frontend (port 8080)
cd frontend && npm install && npm run dev
```

### Environment Variables

- **Backend**: `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_URL` (for images), `FRONTEND_URL`
- **Frontend**: `VITE_API_URL` (default: `http://localhost:5000/api/v1`)

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind, shadcn/ui, Framer Motion, Recharts, Leaflet
- **Backend**: Node.js, Express, MongoDB, Mongoose, Socket.io
- **Auth**: JWT, bcrypt, RBAC
- **Real-time**: WebSocket (Socket.io) for live issue updates

## Documentation

| Document | Description |
|----------|-------------|
| [DOCUMENTATION.md](./DOCUMENTATION.md) | Main project docs, features, roles, pages, dual-path routing |
| [frontend/README.md](./frontend/README.md) | Frontend quick start |
| [docs/FRONTEND.md](./docs/FRONTEND.md) | **Frontend** – structure, pages, routes, Share feature |
| [backend/README.md](./backend/README.md) | Backend API reference and setup |
| [docs/](./docs/) | Supplementary docs (audit, enterprise transformation) |

## License

ISC
