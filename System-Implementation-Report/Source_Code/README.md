# Smart Queue Management System (SQMS) — District Administration Office, Kathmandu

A full-stack MERN + Socket.io real-time queue management, Citizen Charter, public grievance, and accessibility-compliant e-Governance application built for the **District Administration Office (DAO), Kathmandu** (Citizenship and National Identity Card divisions).

---

## Technology Stack

- **Frontend (`client/`)**: React 18.3.1, React DOM 18.3.1, Vite 5.4.10, Tailwind CSS 4.3.4 (`@tailwindcss/vite`), daisyUI 5.7.50, `lucide-react` 1.72.0, `socket.io-client` 4.8.1
- **Backend (`server/`)**: Node.js (v18+ recommended), Express 4.21.1, Socket.io 4.8.1, Mongoose 8.8.0, `jsonwebtoken` 9.0.2, `bcryptjs` 2.4.3, `cors` 2.8.5, `dotenv` 16.4.5
- **Database**: MongoDB (`sqms_dao`) via `MONGODB_URI` or automatic embedded `mongodb-memory-server` 10.1.2 (persisted to `server/.data/db` on port `27027` using WiredTiger)

---

## Project Folder Structure

```text
Source_Code/
├── package.json                  # Root orchestration scripts (install:all, dev, build, start, seed)
├── package-lock.json
├── .gitignore
├── .gitattributes
├── scripts/
│   └── wait-for-api.js           # Polls http://127.0.0.1:5000/api/health before launching Vite
├── docs/
│   ├── API.md                    # REST & Socket.io API contract reference
│   └── SQMS_MERN_System_Architecture.md
├── server/
│   ├── .env.example              # Environment variable template
│   ├── package.json
│   ├── server.js                 # Express + Socket.io server & static client/dist fallback
│   ├── config/db.js              # MongoDB / embedded mongodb-memory-server connector
│   ├── middleware/auth.js        # JWT protect, requireRole & requireDepartmentAccess
│   ├── models/                   # 7 Mongoose schemas (User, Department, Token, Requirement, Inquiry, Announcement, AuditLog)
│   ├── routes/                   # 7 Express route modules (/api/auth, departments, tokens, requirements, queries, announcements, stats/audit)
│   └── seed/seedData.js          # Idempotent database seeder
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js            # Vite proxy for /api and /socket.io -> http://127.0.0.1:5000
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── assets/               # emblem.js, officeInfo.js
        ├── context/              # AuthContext, LanguageContext, SocketContext, A11yContext
        ├── services/             # api.js, socket.js
        └── components/
            ├── common/           # Header, LanguageToggle, ThemeToggle, A11yDrawer, AudioChime, SelectDropdown
            ├── citizen/          # ServiceSelector, CategorySelector, LiveQueueCard, CrowdAdvisoryGauge, DocumentChecklist, PublicInquiryForm, AIChatbotModal
            └── admin/            # AdminLoginModal, CounterConsole, CrowdOverride, TerminalsManager, RequirementEditor, NoticePublisher, InquiriesInbox, AuditTrailTable, AnalyticsCharts
```

---

## Installation & Configuration

### 1. Install Dependencies

From the `Source_Code/` root directory:

```bash
npm run install:all
```

*(Also install root `concurrently` dev dependency if running `npm run dev`:)*

```bash
npm install
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGODB_URI=
JWT_SECRET=change-this-secret
CLIENT_ORIGIN=http://localhost:5173
SEED_OFFICER_PASSWORD=admin
```

- Leave `MONGODB_URI=` blank to run with the embedded local `mongodb-memory-server` persisted in `server/.data/db` on port `27027`, or specify an external MongoDB connection string.
- If running in production mode (`npm run build && npm start`) and serving `client/dist` directly from port `5000`, set `CLIENT_ORIGIN` to include the serving origin (e.g., `CLIENT_ORIGIN=http://localhost:5000,http://127.0.0.1:5000`) because Vite module `<script type="module" crossorigin>` requests send an `Origin` header verified by `cors()`.

---

## Running the Application

### Development Mode (Express `:5000` + Vite `:5173`)

```bash
npm run dev
```

- Citizen Portal: `http://localhost:5173/`
- Officer / Admin Workstation: `http://localhost:5173/admin`
- Backend API & Socket.io: `http://localhost:5000`

### Production Build & Single-Port Execution

```bash
npm run build
npm start
```

### Manual Database Seeding

```bash
npm run seed
```

### Default Officer Account

- **Username**: `admin`
- **Password**: `admin` (or `SEED_OFFICER_PASSWORD` from `server/.env`)
- **Role**: `SUPERVISOR` (authorized for both `citizenship` and `nid` divisions)
