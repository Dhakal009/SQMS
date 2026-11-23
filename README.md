<div align="center">

<img src="docs/assets/hero-banner.svg" alt="Smart Queue Management System — DAO Kathmandu" width="100%" />

<br />

![MERN Stack](https://img.shields.io/badge/Stack-MERN-0f172a?style=for-the-badge&logo=mongodb&logoColor=10b981)
![React 18](https://img.shields.io/badge/React-18-0f172a?style=for-the-badge&logo=react&logoColor=38bdf8)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_v4-daisyUI_5-0f172a?style=for-the-badge&logo=tailwindcss&logoColor=38bdf8)
![Socket.io 4](https://img.shields.io/badge/Socket.io-4_Real--Time-0f172a?style=for-the-badge&logo=socketdotio&logoColor=ffffff)
![WCAG 2.1 AA](https://img.shields.io/badge/Accessibility-WCAG_2.1_AA-0f172a?style=for-the-badge)
![Bilingual](https://img.shields.io/badge/Language-ENG_%2F_नेपाली-dc143c?style=for-the-badge)

**A full-stack, real-time Smart Queue Management System (SQMS) built for the District Administration Office (DAO), Kathmandu.**

[Quick Start](#-quick-start) · [How It Works](#-how-it-works) · [Architecture](#-architecture--real-time-flow) · [Folder Structure](#-project-folder-structure) · [API Reference](#-rest-api-reference) · [Socket Events](#-socketio-real-time-events)

</div>

---

## ✨ At a Glance

SQMS connects a **bilingual (English / Nepali)** public **Citizen Portal** (`/`) with a role-authenticated **Officer Workstation** (`/admin`) over live WebSockets—eliminating blind waiting, manual status boards, and static paper checklists.

| 👥 Citizen Portal (`/`) | 🛡️ Officer Workstation (`/admin`) | 🌐 Bilingual & WCAG 2.1 AA |
|---|---|---|
| **Live Queue Telemetry**: Serving token, latest issued, waiting count, open counters & dynamic ETA | **Counter Console**: Call Next, Recall, Issue Walk-In Token, Complete, or Skip (no-show) | **Instant Language Switch**: Full `ENG` / `NEP` UI + automatic Devanagari digits (`०–९`) |
| **Crowd Advisory Gauge**: Auto-calculated `low` / `moderate` / `high` / `veryhigh` density | **Manual & Terminal Controls**: Override tokens/crowd level; toggle `OPEN`, `ON_BREAK`, `CLOSED` & Priority desks | **Web Audio & Speech**: Dual-tone chime (`587.33 Hz → 880 Hz`), Screen Reader & Voice Input |
| **Interactive Citizen Charter**: 6 Citizenship categories + NID with checkboxes, NPR fees & SLAs | **Charter & Notice Editors**: Live-push document checklists, fees, SLAs & `URGENT`/`ROUTINE` circulars | **Visual & Reading Filters**: High contrast, Protanopia/Deuteranopia/Tritanopia, Dyslexia mode |
| **Public Q&A & 24/7 AI Assistant**: Live ticketed inquiries (`DAO-XXXX`) + AI escalation to officers | **Analytics & Audit Trail**: Daily throughput, hourly volume charts, counter efficiency & live logs | **Theme & Bandwidth**: Persistent Light/Dark mode (`sqms_theme`), large cursor & low-bandwidth mode |

---

## 🏗️ Architecture & Real-Time Flow

<div align="center">
  <img src="docs/assets/realtime-flow.svg" alt="SQMS Real-Time Architecture and Socket.io Flow" width="100%" />
</div>

### Live Call-Next Sequence

When an officer clicks **Call Next** in `/admin`, all connected Citizen Portals and Admin consoles update instantaneously without polling:

```mermaid
sequenceDiagram
    autonumber
    actor Officer as Officer (/admin)
    participant API as Express API (:5000)
    participant DB as MongoDB (sqms_dao)
    participant IO as Socket.io Server
    actor Citizen as Citizen Portal (/)

    Officer->>API: POST /api/tokens/call-next (JWT)
    API->>DB: Mark previous SERVING → COMPLETED<br/>Set next token → SERVING + AuditLog
    DB-->>API: Updated Department & Token
    API->>IO: Emit queue:token_called & queue:telemetry_updated
    IO-->>Citizen: Push live token + counter + room
    Citizen->>Citizen: Play 587Hz→880Hz Chime + Visual Pulse + Toast
```

---

## 🔄 How It Works

<div align="center">
  <img src="docs/assets/token-lifecycle.svg" alt="SQMS Token Lifecycle State Machine" width="100%" />
</div>

### 1. Citizen Portal (`http://localhost:5173/`)

- **Service Division Selection (`ServiceSelector`)**: Switch between **Citizenship Service** (`C-` / `च-` token series) and **National Identity Card / NID** (`N-` / `न-` token series).
- **Live Queue Telemetry (`LiveQueueCard` & `CrowdAdvisoryGauge`)**: Displays Currently Serving Token, Latest Issued Token, People Waiting, Open Counters, and dynamically computed Estimated Wait Time. Plays a visual pulse, toast alert, and **Test Bell** (`AudioChime`) chime whenever a token is called.
- **Interactive Document Checklist (`CategorySelector` & `DocumentChecklist`)**: Covers 6 Citizenship categories (`bydescent`, `naturalized`, `marriage`, `nrn`, `honorary`, `duplicate`) plus `nid` with interactive checkboxes, compliance notes, official fee (NPR), and turnaround SLA.
- **Official Notices & Public Inquiry (`PublicInquiryForm`)**: Live-filtered `URGENT` and `ROUTINE` circulars, plus a Q&A form that issues a tracking ticket (`DAO-XXXX`) and streams officer replies in real time.
- **24/7 Bilingual AI Assistant (`AIChatbotModal`)**: Quick-prompt chips for documents, tokens, office hours, fees, and NID enrolment—plus voice input and one-click **Escalate to Information Officer** (`channel: "ai_chat"`).

### 2. Officer / Admin Workstation (`http://localhost:5173/admin`)

> [!TIP]
> **Demo Credentials**: `username: admin` · `password: admin` (Role: `SUPERVISOR`, Khimraj Bhusal, Desk 1 / Room 102). Includes a server-issued 5-character **Canvas CAPTCHA** (with audio readback) and a 6-digit, 10-minute **Forgot Password** recovery flow.

- **Dashboard & Queue Control (`CounterConsole`, `CrowdOverride`, `TerminalsManager`)**: Call Next, Recall (`recall: true`), Issue Walk-In Token, Complete, Skip, override `serving`/`latest`/`crowdLevel`, toggle counter status (`OPEN`, `ON_BREAK`, `CLOSED`) and Senior/Priority desks, or update service time & banner notices.
- **Citizen Charter Editor (`RequirementEditor`)**: Edit bilingual required documents, NPR fees, and turnaround SLAs; updates push live to citizens.
- **Notice Publisher (`NoticePublisher`) & Inquiries Inbox (`InquiriesInbox`)**: Publish/delete circulars targeting `all`, `citizenship`, or `nid`, and reply to citizen or AI-escalated tickets.
- **Analytics & Audit Trail (`AnalyticsCharts` & `AuditTrailTable`)**: Daily served volume, average wait/service minutes, clearance rate, hourly volume bar chart, counter efficiency, and a live timestamped audit trail.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 5, Tailwind CSS v4 (`@tailwindcss/vite`), daisyUI 5, `lucide-react` |
| **Backend** | Node.js, Express.js 4, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs` |
| **Real-Time** | Socket.io 4 (bidirectional WebSocket rooms: `citizenship`, `nid`, `admin_global`) |
| **Database** | MongoDB (external `MONGODB_URI` or automatic embedded `mongodb-memory-server` persisted to `server/.data/db`) |
| **Accessibility & Audio** | Web Audio API dual-tone chime (`587.33 Hz` → `880 Hz`), Web Speech API (Screen Reader & Voice Input), CSS/DOM filters |

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** `v18+` (uses native `fetch` in `scripts/wait-for-api.js` and `node --watch-path`)
- **npm** `v9+`
- **MongoDB**: **Optional** — if `MONGODB_URI` is empty, the server automatically starts an embedded local MongoDB (`mongodb-memory-server`) persisted under `server/.data/db`.

### 1. Configure Environment (`server/.env`)

Copy `server/.env.example` to `server/.env` if it doesn't exist yet:

```env
PORT=5000
MONGODB_URI=
JWT_SECRET=change-this-secret
CLIENT_ORIGIN=http://localhost:5173
SEED_OFFICER_PASSWORD=admin
```

### 2. Install & Run in Development

From the root `SQMS/` directory:

```bash
npm run install:all
npm run dev
```

What `npm run dev` does automatically:
1. Starts the Express + Socket.io backend (`server/server.js`) on port `5000`.
2. Connects to MongoDB (or launches embedded MongoDB on port `27027`) and auto-seeds missing collections.
3. `scripts/wait-for-api.js` polls `http://127.0.0.1:5000/api/health` until `{ ok: true }`.
4. Starts the Vite React dev server on port `5173`, proxying `/api` and `/socket.io` to `http://127.0.0.1:5000`.

| Surface | URL |
|---|---|
| **Citizen Portal** | `http://localhost:5173/` |
| **Officer / Admin Workstation** | `http://localhost:5173/admin` |
| **Backend API & Socket.io** | `http://localhost:5000` |

### 3. Production Build & Manual Seeding

```bash
# Build client/dist and serve everything from Express on :5000
npm run build
npm start

# Manually run the database seeder
npm run seed
```

---

## 🗄️ Database & Auto-Seeding

- **Connection (`server/config/db.js`)**: Connects to `MONGODB_URI` if set; otherwise checks port `27027` or launches `mongodb-memory-server` with WiredTiger storage in `server/.data/db` (database: `sqms_dao`).
- **Auto-Seeding (`server/seed/seedData.js`)**: Populates missing collections on startup:
  - **Departments**: `citizenship` (Counters 1–3, Room 102) and `nid` (Counters 4–5, Room 104).
  - **Requirements**: 7 bilingual checklists (`bydescent`, `naturalized`, `marriage`, `nrn`, `honorary`, `duplicate`, `nid`).
  - **User**: Default `SUPERVISOR` (`username: admin`, password from `SEED_OFFICER_PASSWORD` or `admin`).
  - **Tokens, Announcements, Inquiries & Audit Logs**: Initial sample daily `Token` records (for live analytics), announcements, inquiries, and audit log entries for immediate testing.

---

## 📁 Project Folder Structure

<details>
<summary><strong>Click to expand full repository tree</strong></summary>

```text
SQMS/
├── package.json                          # Root scripts (install:all, dev, build, start, seed)
├── scripts/
│   └── wait-for-api.js                   # Polls /api/health before starting Vite in dev mode
├── docs/
│   ├── assets/                           # Animated SVG figures used in README
│   ├── API.md                            # API & architecture reference notes
│   ├── SQMS_MERN_System_Architecture.md  # System architecture documentation
│   └── ...                               # PDFs, slides, and static UI design prototypes
├── server/
│   ├── .env.example                      # Environment variable template
│   ├── package.json
│   ├── server.js                         # Express + Socket.io entry point (serves client/dist in prod)
│   ├── config/
│   │   └── db.js                         # MongoDB connector (external URI or embedded MongoMemoryServer)
│   ├── middleware/
│   │   └── auth.js                       # JWT Bearer verification middleware (protect)
│   ├── models/
│   │   ├── Department.js                 # Department queue state, counters & notices
│   │   ├── Token.js                      # Token lifecycle (WAITING, SERVING, RECALLED, COMPLETED, SKIPPED)
│   │   ├── Requirement.js                # Citizen Charter checklists, fees & SLAs
│   │   ├── Inquiry.js                    # Citizen queries & officer replies
│   │   ├── Announcement.js               # Bilingual notices & circulars
│   │   ├── AuditLog.js                   # Timestamped officer & system audit trail
│   │   └── User.js                       # Officer / Supervisor accounts
│   ├── routes/
│   │   ├── authRoutes.js                 # /api/auth/* (captcha, login, forgot/reset-password, me)
│   │   ├── departmentRoutes.js           # /api/departments/* (queue telemetry, counters, settings)
│   │   ├── tokenRoutes.js                # /api/tokens/* (issue, call-next, recall, complete, skip, override)
│   │   ├── requirementRoutes.js          # /api/requirements/* (list, get, update charter)
│   │   ├── queryRoutes.js                # /api/queries/* (list, submit, reply)
│   │   ├── announcementRoutes.js         # /api/announcements/* (list, publish, delete)
│   │   └── statsRoutes.js                # /api/statistics/analytics & /api/audit-logs
│   └── seed/
│       └── seedData.js                   # Seeds departments, 7 checklists, admin user & sample data
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js                    # Proxies /api and /socket.io to http://127.0.0.1:5000
    └── src/
        ├── App.jsx                       # Main app shell, Citizen/Admin view switcher & Socket listeners
        ├── main.jsx                      # React DOM entry point with Context providers
        ├── index.css                     # Tailwind CSS v4 + daisyUI + accessibility CSS classes
        ├── assets/
        │   ├── emblem.js                 # Government of Nepal emblem & service category metadata
        │   └── officeInfo.js             # Shared DAO Kathmandu office hours, helpline & rooms
        ├── context/
        │   ├── AuthContext.jsx           # JWT token, officer profile & active division state
        │   ├── LanguageContext.jsx       # EN/NE dictionary & Devanagari numeral helpers
        │   ├── SocketContext.jsx         # Socket.io connection & department room joining
        │   └── A11yContext.jsx           # Theme & WCAG 2.1 AA accessibility state
        ├── services/
        │   ├── api.js                    # Fetch wrapper with automatic Bearer JWT header
        │   └── socket.js                 # Socket.io client instance
        └── components/
            ├── common/                   # Header, LanguageToggle, ThemeToggle, A11yDrawer, AudioChime, SelectDropdown
            ├── citizen/                  # ServiceSelector, CategorySelector, LiveQueueCard, CrowdAdvisoryGauge, DocumentChecklist, PublicInquiryForm, AIChatbotModal
            └── admin/                    # AdminLoginModal, CounterConsole, CrowdOverride, TerminalsManager, RequirementEditor, NoticePublisher, InquiriesInbox, AuditTrailTable, AnalyticsCharts
```

</details>

---

## 🔌 REST API Reference

Base URL: `/api` · Protected routes require `Authorization: Bearer <token>`.

<details>
<summary><strong>Health &amp; Authentication (6 endpoints)</strong></summary>

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check (`{ ok: true }`) |
| `GET` | `/api/auth/captcha` | Public | Generates a 5-character CAPTCHA (`{ captchaId, code }`) |
| `POST` | `/api/auth/login` | Public | Verifies CAPTCHA, username, password & department; returns `{ token, user }` |
| `POST` | `/api/auth/forgot-password` | Public | Generates a 6-digit recovery code (10-min TTL; returned in non-production for testing) |
| `POST` | `/api/auth/reset-password` | Public | Validates recovery code and updates password |
| `GET` | `/api/auth/me` | JWT | Returns current authenticated officer profile |

</details>

<details>
<summary><strong>Departments, Counters &amp; Tokens (10 endpoints)</strong></summary>

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/departments` | Public | Lists all departments with formatted token strings & wait estimates |
| `GET` | `/api/departments/:code` | Public | Gets queue telemetry for `citizenship` or `nid` |
| `PATCH` | `/api/departments/:code/counters/:number` | JWT | Updates counter `status` (`OPEN`, `ON_BREAK`, `CLOSED`) or `isSeniorPriority` |
| `PATCH` | `/api/departments/:code/settings` | JWT | Updates `estimatedWaitMinutesPerPerson`, `activeNotice`, or desk status |
| `POST` | `/api/tokens/issue` | Public | Issues a new token (`{ departmentCode, category }`) and updates waiting count |
| `POST` | `/api/tokens/call-next` | JWT | Increments `currentServingToken`, updates counter & emits `queue:token_called` |
| `POST` | `/api/tokens/recall` | JWT | Re-emits `queue:token_called` (`recall: true`) for the current serving token |
| `POST` | `/api/tokens/complete` | JWT | Marks current serving token as `COMPLETED` |
| `POST` | `/api/tokens/skip` | JWT | Marks current serving token as `SKIPPED` (no-show) |
| `POST` | `/api/tokens/override` | JWT | Manually overrides `serving`, `latest`, and `crowdLevel` (supports `crowdLevel: "auto"` to restore automatic mode) |

</details>

<details>
<summary><strong>Citizen Charter, Inquiries, Notices &amp; Analytics (13 endpoints)</strong></summary>

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/requirements` | Public | Lists all document checklists (optional `?department=citizenship\|nid`) |
| `GET` | `/api/requirements/:category` | Public | Gets checklist for a specific `categoryKey` |
| `PUT` | `/api/requirements/:category` | JWT (`SUPERVISOR`) | Updates `documents`, `feeNpr`, and `turnaroundTimeSla` |
| `GET` | `/api/queries/public` | Public | Lists sanitized `public_form` inquiries (omits `ai_chat` and `contactNumber`) |
| `GET` | `/api/queries/track/:ticketId` | Public | Looks up an inquiry ticket by ID (omits `contactNumber`) |
| `GET` | `/api/queries` | JWT | Officer inbox across all channels (`public_form` & `ai_chat`, division-scoped for non-supervisors) |
| `POST` | `/api/queries` | Public | Creates a citizen inquiry or AI chatbot escalation (`DAO-XXXX` ticket ID) |
| `PUT` | `/api/queries/:ticketId/reply` | JWT | Saves officer reply and marks inquiry `ANSWERED` |
| `GET` | `/api/announcements` | Public | Lists active announcements (optional `?department=`) |
| `POST` | `/api/announcements` | JWT | Publishes a new bilingual announcement (`targetDepartment: "all"` requires `SUPERVISOR`) |
| `DELETE` | `/api/announcements/:id` | JWT | Deletes an announcement |
| `GET` | `/api/statistics/analytics` | JWT | Returns live MongoDB-aggregated daily throughput, wait/service times, hourly volume & counter efficiency |
| `GET` | `/api/audit-logs` | JWT | Returns the latest 35 timestamped audit log entries |

</details>

---

## ⚡ Socket.io Real-Time Events

On connection, public clients emit `join:department` for `'citizenship'` and `'nid'`. Authenticated officers pass their JWT in `socket.handshake.auth.token` and join `'admin_global'` for privileged events (`audit:new`, `ai_chat` inquiries).

<details>
<summary><strong>Click to expand all 8 broadcast events</strong></summary>

| Event | Target Rooms | Payload |
|---|---|---|
| `queue:telemetry_updated` | `departmentCode`, `admin_global` | Formatted `Department` object |
| `queue:token_called` | `departmentCode`, `admin_global` | `{ department, tokenString, tokenStringNe, counterNumber, roomNumber, recall? }` |
| `requirement:updated` | `departmentCode`, `admin_global` | Updated `Requirement` document |
| `announcement:new` | `targetDepartment` (or both depts), `admin_global` | New `Announcement` document |
| `announcement:deleted` | `targetDepartment` (or both depts), `admin_global` | `{ id }` |
| `inquiry:new` | `admin_global` (+ `departmentCode` sanitized for `public_form`) | New `Inquiry` document |
| `inquiry:updated` | `admin_global` (+ `departmentCode` sanitized for `public_form`) | Updated `Inquiry` document |
| `audit:new` | `admin_global` only | New `AuditLog` document |

</details>

---

## 🔧 Troubleshooting & Production Notes

> [!IMPORTANT]
> **Production Security**: Always set a strong `JWT_SECRET`, configure a managed `MONGODB_URI`, and set `NODE_ENV=production` (which hides the `resetCode` from the `/api/auth/forgot-password` JSON response).

- **Port Already in Use (`5000`, `5173`, or `27027`)**: Ensure no previous `node` or `mongod` process is still bound to those ports before running `npm run dev`.
- **Resetting Local Sample Data**: Stop the server, delete `server/.data/db/`, and restart `npm run dev` (or run `npm run seed`) to re-initialize fresh seed data.
