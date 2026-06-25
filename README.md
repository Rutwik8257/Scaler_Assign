# AWS Route53 Clone

A functional clone of the AWS Route53 DNS management console built with Next.js, FastAPI, and SQLite.

## Features

- **Authentication** — Register / Login / Logout with JWT session persistence
- **Hosted Zones** — Full CRUD: create, view, search, edit, delete with pagination
- **DNS Records** — Full CRUD for A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA record types with search, type filter, and pagination
- **Route53 UI** — AWS-styled navigation, tables, modals, toast notifications, and pagination
- **Mocked sections** — Dashboard, Health Checks, Traffic Policies (Coming Soon pages)

---

## Setup Instructions

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm

---

### Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.  
Interactive API docs: `http://localhost:8000/docs`

---

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

---

## Architecture Overview

```
scaleraiAssign/
├── backend/
│   ├── main.py           # FastAPI app entry point
│   ├── database.py       # SQLAlchemy models + SQLite setup
│   ├── auth.py           # JWT auth helpers
│   ├── schemas.py        # Pydantic request/response schemas
│   ├── requirements.txt
│   └── routers/
│       ├── auth.py       # /api/auth/* endpoints
│       ├── zones.py      # /api/hosted-zones/* endpoints
│       └── records.py    # /api/hosted-zones/{id}/records/* endpoints
└── frontend/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx              # Redirects to /hosted-zones or /login
    │   ├── login/page.tsx
    │   ├── register/page.tsx
    │   ├── hosted-zones/page.tsx
    │   ├── hosted-zones/[id]/page.tsx
    │   ├── dashboard/page.tsx
    │   ├── health-checks/page.tsx
    │   └── traffic-policies/page.tsx
    ├── components/
    │   ├── Navbar.tsx
    │   ├── Modal.tsx
    │   ├── Pagination.tsx
    │   └── Toast.tsx
    ├── contexts/
    │   └── AuthContext.tsx
    └── lib/
        └── api.ts
```

---

## Database Schema

```sql
-- Users
CREATE TABLE users (
    id          TEXT PRIMARY KEY,
    username    TEXT UNIQUE NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Hosted Zones
CREATE TABLE hosted_zones (
    id           TEXT PRIMARY KEY,
    name         TEXT NOT NULL,
    type         TEXT DEFAULT 'Public',
    comment      TEXT DEFAULT '',
    record_count INTEGER DEFAULT 2,
    owner_id     TEXT NOT NULL REFERENCES users(id),
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- DNS Records
CREATE TABLE dns_records (
    id             TEXT PRIMARY KEY,
    hosted_zone_id TEXT NOT NULL REFERENCES hosted_zones(id),
    name           TEXT NOT NULL,
    type           TEXT NOT NULL,
    ttl            INTEGER,
    routing_policy TEXT DEFAULT 'Simple',
    alias          BOOLEAN DEFAULT FALSE,
    value          TEXT NOT NULL,   -- newline-separated for multi-value records
    created_at     DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## API Overview

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login (returns JWT) |
| GET | `/api/auth/me` | Get current user |

### Hosted Zones
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hosted-zones` | List zones (search, pagination) |
| POST | `/api/hosted-zones` | Create hosted zone |
| GET | `/api/hosted-zones/{id}` | Get zone by ID |
| PUT | `/api/hosted-zones/{id}` | Update zone |
| DELETE | `/api/hosted-zones/{id}` | Delete zone |

### DNS Records
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/hosted-zones/{id}/records` | List records (search, type filter, pagination) |
| POST | `/api/hosted-zones/{id}/records` | Create record |
| GET | `/api/hosted-zones/{id}/records/{rid}` | Get record |
| PUT | `/api/hosted-zones/{id}/records/{rid}` | Update record |
| DELETE | `/api/hosted-zones/{id}/records/{rid}` | Delete record |

---

## Usage

1. **Register**: Create a new account at `/register`
2. **Login**: Sign in at `/login`
3. **Hosted Zones**: Navigate to `/hosted-zones` to manage DNS zones
   - Click "Create hosted zone" to add a new zone
   - Search zones by domain name
   - Select zones to edit or delete
4. **DNS Records**: Click on any zone to manage its records
   - Create records (A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA)
   - Filter by record type
   - Edit or delete existing records

---

## Quick Start (Windows)

Run `start.bat` to launch both backend and frontend in separate terminals.

---

## Tech Stack Details

**Frontend**
- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Context API for state management

**Backend**
- FastAPI
- SQLAlchemy ORM
- JWT authentication (python-jose)
- Bcrypt password hashing

**Database**
- SQLite (route53.db)
- Auto-created on first run

---

## Key Features Implemented

✅ Mocked authentication with JWT
✅ Session persistence (localStorage)
✅ Full CRUD for Hosted Zones
✅ Full CRUD for DNS Records (9 types supported)
✅ Search & pagination
✅ Route53-style UI with AWS colors
✅ Modals for create/edit/delete
✅ Toast notifications
✅ Automatic NS & SOA records on zone creation
✅ Coming Soon pages for mocked features
