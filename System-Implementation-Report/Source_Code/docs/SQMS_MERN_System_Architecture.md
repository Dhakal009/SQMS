# Smart Queue Management System (SQMS) — MERN Stack Architecture & Design Specification

> **Project Reference**: District Administration Office (DAO), Kathmandu  
> **Source Analysis**: `Ui Design/citizen.html` & `Ui Design/admin.html` (along with `PPT/SQMS_DAO_Kathmandu.pptx.pptx`)

---

## 1. Deep UI & Data Analysis of Existing Interfaces

### 1.1 Citizen Portal (`citizen.html`)
The Citizen Portal is a public-facing, mobile-responsive portal designed to eliminate physical queue crowding and pre-screen citizen documentation before arriving at the DAO Kathmandu facility.

* **Masthead & Government Localization**:
  * Emblems: Government of Nepal (नेपाल सरकार) Coat of Arms, National Flag.
  * Bilingual Engine: Live dynamic translation between **English (EN)** and **Nepali (NE)** via text-tree walker and dictionary mapping (`NE`), including conversion of Arabic digits (`0-9`) to Devanagari numerals (`०-९`) and departmental token prefixes (`C` -> `च`, `N` -> `न`).
  * Dark / Light mode CSS variables with persistent state.
* **Comprehensive Accessibility (WCAG 2.1 AA compliant)**:
  * Floating Action Button (`#a11yFab`) opening drawer with text scaling (3 levels), High Contrast, Grayscale, Invert colors, High Saturation, Justify text, Text spacing, Custom large cursor, Hide images, and HTML5 Web Speech (`SpeechSynthesisUtterance`).
* **Service & Sub-Category Selection**:
  * **Citizenship Service (`citizenship`)**:
    1. *By Descent (`bydescent` · वंशजद्वारा)*
    2. *Naturalized (`naturalized` · अङ्गीकृत)*
    3. *Marriage-based (`marriage` · विवाहमा आधारित)*
    4. *Non-Resident Nepali (`nrn` · गैरआवासीय नेपाली)*
    5. *Honorary (`honorary` · मानार्थ)*
    6. *Duplicate / Pratilipi (`duplicate` · प्रतिलिपि)*
  * **National Identity Card (`nid`)**: Biometric enrolment and card status.
* **Live Telemetry & Queue Card (`#queueCard`)**:
  * **Now Serving Token**: Real-time display (e.g., `C-104`).
  * **Latest Issued Token**: Real-time display (e.g., `C-118`).
  * **Crowd Advisory Status**: Low (`कम`), Moderate (`मध्यम`), High (`उच्च`), Very High (`अति उच्च`).
  * **Dynamic Urgent Notice Bar**: Departmental ticker alerting citizens of deadlines, lunch pauses, or peak rushes.
* **Dynamic Document Checklist (`#checklistCard`)**:
  * Displays strict document requirements based on chosen service/category (e.g., birth certificate original + copy, parents' citizenship, ward recommendation letter, passport photos, marriage certificate, gazette notification).
  * Explicit notices regarding ward recommendation verification rules to eliminate document rejections.
* **Citizen Grievance & Query Form (`#queryForm`)**:
  * Citizen name, subject/query submission that generates a ticket, pushes to local storage (`eq_admin_inbox`), and notifies the administrative workstation.
* **24/7 AI Chatbot Assistant (`#aiChatPanel`)**:
  * Context-aware virtual assistant powered by a pre-loaded Nepali/English Knowledge Base (`KB`).
  * Interactive prompt chips (Office hours, Descent documents, NID timing, Counter locations).
  * Seamless human escalation: Automatically forwards unresolved or escalated questions into the officer inbox with a unique tracking code.

---

### 1.2 Administrative Workstation Portal (`admin.html`)
The Admin Portal is a secure, role-based counter terminal and management portal for DAO officers and system supervisors.

* **Access Control & Security**:
  * Captcha-protected login canvas (`#captchaCanvas`) with random noise curves, character rotation, audio playback (`#captchaSpeakBtn`), and validation.
  * Role & Division partition: Login requires selecting the operational division (**Citizenship Division** vs. **National ID Division**), routing officers strictly to their assigned counter and workstation.
* **Real-time Counter Terminal Console (`dashboard`)**:
  * Workstation info: Officer Desk number, Room number (e.g., Desk 04, Room 102), and active division badge.
  * Counter Controls:
    * **Call Next Token**: Increments serving token, triggers synchronized audio chime (Web Audio API dual-tone: 587.33 Hz to 880 Hz), and records an immutable audit entry.
    * **Recall Token**: Retriggers chime and visual pulse to recall no-show or distracted citizens in the waiting hall.
    * **+ Issue Token**: Manually increments total issued tokens for walk-in arrivals.
    * **Save Status Manually**: Allows officer override for specific token numbers and states.
    * **Crowd Density Override**: Manual or automated calculation based on `waiting = latest - serving`.
* **Counter Terminals Management (`queue`)**:
  * Counter terminal status (Open, Closed, Break), operator assignment, and fast-track priority counter toggles (Senior citizens, Persons with Disabilities).
* **Citizen Charter & Checklist Manager (`requirements`)**:
  * CRUD rules for required documents, processing fees, expected SLA turnaround times, and ward circular prerequisites.
* **Notice & Announcement Publisher (`announcements`)**:
  * Publishes urgent or routine public notices displayed on the citizen ticker and portal billboard.
* **Citizen Inquiries & Grievances Desk (`queries`)**:
  * Cross-tab synchronized inbox (`eq_admin_inbox`) capturing queries from both public forms and AI chatbot escalations.
  * Unread count badge, citizen context, ticket history, and officer reply textarea.
* **Analytics & Performance Statistics (`statistics`)**:
  * Metrics for total daily throughput, average wait times, peak hours, service completion rates, and counter abandonment rates.
* **Audit Trail (`#auditTableBody`)**:
  * Granular logging of every action: timestamp, counter/operator, action taken, and token affected.

---

## 2. End-to-End System Architecture (MERN Stack)

The MERN architecture replaces `localStorage` and client-only state with a centralized **MongoDB** database, **Express.js / Node.js** REST and WebSocket server, and a modular **React.js** frontend with real-time bi-directional synchronization.

```mermaid
flowchart TB
    subgraph Clients["Presentation Layer"]
        CP["Citizen Portal (React + Tailwind + DaisyUI)\n- Mobile Responsive\n- Bilingual EN/NE\n- A11y Toolbar\n- Socket.io Client"]
        AP["Admin Workstation (React + Tailwind)\n- Counter Console\n- Terminal Controls\n- Audio Chime Synthesizer\n- Socket.io Client"]
        Display["Public Display Board / TV Screen\n- Large Font Queue Ticker\n- Audio Announcement Listener"]
    end

    subgraph Gateway["API & Real-time Layer (Node.js + Express)"]
        WS["Socket.io Server\nRooms: 'citizenship', 'nid', 'admin_global'"]
        Router["Express REST API Router"]
        AuthMid["JWT & Role Auth Middleware"]
        CaptchaMid["Server-side Captcha Validator"]
    end

    subgraph Services["Application Services Layer"]
        QS["Queue Management Service\n(Issue, Call Next, Recall, Complete, Skip)"]
        CS["Chatbot & Query Escalation Service"]
        NS["Announcements & Notice Service"]
        AS["Audit Logging & Telemetry Service"]
        StatS["Analytics & Reporting Aggregator"]
    end

    subgraph DataLayer["Persistence Layer (MongoDB)"]
        M0[(Users & Officers)]
        M1[(Tokens & Queue State)]
        M2[(Departments & Counters)]
        M3[(Checklists & Requirements)]
        M4[(Announcements)]
        M5[(Citizen Inquiries)]
        M6[(Audit Logs)]
    end

    CP <-->|WebSocket Events| WS
    AP <-->|WebSocket Events| WS
    Display <-->|WebSocket Events| WS
    CP -->|HTTP REST| Router
    AP -->|HTTP REST + Bearer Token| Router

    Router --> CaptchaMid --> AuthMid
    Router --> QS & CS & NS & AS & StatS
    WS <--> QS & CS & NS

    QS --> M1 & M2
    CS --> M5
    NS --> M4
    AS --> M6
    StatS --> M1 & M6
    AuthMid --> M0
    QS --> M3
```

---

## 3. Data Flow Models

### 3.1 Token Calling & Live Synchronization Flow

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Counter Officer (Desk 1 / 4)
    participant AP as Admin Portal (React)
    participant API as Express API
    participant DB as MongoDB
    participant WS as Socket.io Server
    participant CP as Citizen Portal (React)

    Admin->>AP: Clicks "Call Next Token"
    AP->>API: POST /api/tokens/call-next (Bearer JWT)
    API->>DB: Mark previous SERVING/RECALLED completed & set next SERVING
    API->>DB: Insert AuditLog(Action: 'CALL_NEXT', Token: 'C-119')
    DB-->>API: Return updated queue state
    API-->>AP: 200 OK { queue, call }
    AP->>AP: Play dual-tone Web Audio Chime (587.33Hz -> 880Hz)
    
    par Real-time Room Broadcast
        API->>WS: io.to(dept).to('admin_global').emit("queue:telemetry_updated", queue)
        CP->>CP: Re-render Token Display (C-119 / च-११९)
    and
        API->>WS: io.to(dept).to('admin_global').emit("queue:token_called", call)
        CP->>CP: Play Chime + Pulse Animation + Toast
    end
```

### 3.2 Citizen Inquiry & AI Bot Escalation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Citizen as Citizen
    participant Chat as AI Chatbot (Citizen Portal)
    participant API as Express API
    participant DB as MongoDB
    participant WS as Socket.io Server
    participant Admin as Admin Inbox (Admin Portal)

    Citizen->>Chat: Asks complex case ("Naturalized citizenship after 15 years marriage?")
    Chat->>Chat: Check local Knowledge Base (KB)
    Note over Chat: Unmatched query or user clicks "Yes, Forward to Officer"
    Chat->>API: POST /api/queries { citizenName, queryText, channel: 'ai_chat', departmentCode: 'citizenship' }
    API->>DB: Save Inquiry(ticketId: "DAO-8821", status: "PENDING")
    DB-->>API: Saved query
    API->>WS: io.to('admin_global').emit("inquiry:new", queryRecord)
    WS-->>Admin: notify("inquiry:new") -> Increment Badge (+1)
    Admin->>Admin: Displays query card in Inquiries list
    
    actor Officer as Counter Officer
    Officer->>Admin: Types official clarification & clicks "Send Reply"
    Admin->>API: PUT /api/queries/:ticketId/reply { replyText }
    API->>DB: Update Inquiry(status: "ANSWERED", officerReply)
    API->>WS: io.to('admin_global').emit("inquiry:updated", queryRecord)
```

---

## 4. Database Schema Specifications (MongoDB / Mongoose)

### 4.1 Department & Queue Configuration (`Department.js`)
```javascript
const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, enum: ['citizenship', 'nid'] }, // 'citizenship' | 'nid'
  name: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  tokenPrefix: { type: String, required: true }, // 'C' or 'N'
  tokenPrefixNe: { type: String, required: true }, // 'च' or 'न'
  currentServingToken: { type: Number, default: 0 },
  latestIssuedToken: { type: Number, default: 0 },
  crowdLevel: { 
    type: String, 
    enum: ['low', 'moderate', 'high', 'veryhigh'], 
    default: 'low' 
  },
  isCrowdManualOverride: { type: Boolean, default: false },
  estimatedWaitMinutesPerPerson: { type: Number, default: 4 },
  lastCalledCounter: { type: Number, default: null },
  lastCalledRoom: { type: String, default: '' },
  activeNotice: {
    en: { type: String, default: '' },
    ne: { type: String, default: '' }
  },
  counters: [{
    counterNumber: { type: Number, required: true },
    roomNumber: { type: String, required: true },
    counterName: { type: String, required: true },
    assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['OPEN', 'ON_BREAK', 'CLOSED'], default: 'CLOSED' },
    isSeniorPriority: { type: Boolean, default: false }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);
```

### 4.2 Token Lifecycle Record (`Token.js`)
```javascript
const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
  departmentCode: { type: String, required: true, ref: 'Department' },
  tokenNumber: { type: Number, required: true },
  tokenString: { type: String, required: true }, // e.g., 'C-105'
  tokenStringNe: { type: String, required: true }, // e.g., 'च-१०५'
  category: { 
    type: String, 
    enum: ['bydescent', 'naturalized', 'bybirth', 'duplicate', 'marriage', 'nrn', 'honorary', 'nid', 'nid_general', 'priority_senior'],
    default: 'bydescent' 
  },
  status: { 
    type: String, 
    enum: ['WAITING', 'SERVING', 'COMPLETED', 'RECALLED', 'SKIPPED', 'CANCELLED'],
    default: 'WAITING' 
  },
  counterServedAt: { type: Number },
  officerServedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  issuedAt: { type: Date, default: Date.now },
  calledAt: { type: Date },
  completedAt: { type: Date },
  waitTimeSeconds: { type: Number }
}, { timestamps: true });

tokenSchema.index({ departmentCode: 1, tokenNumber: 1 });
tokenSchema.index({ status: 1, departmentCode: 1 });

module.exports = mongoose.model('Token', tokenSchema);
```

### 4.3 Checklist & Citizen Charter (`Requirement.js`)
```javascript
const mongoose = require('mongoose');

const requirementSchema = new mongoose.Schema({
  departmentCode: { type: String, required: true },
  categoryKey: { type: String, required: true, unique: true }, // 'bydescent', 'naturalized', etc.
  categoryTitle: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  complianceNote: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  documents: [{
    id: String,
    en: { type: String, required: true },
    ne: { type: String, required: true },
    isMandatory: { type: Boolean, default: true },
    originalRequired: { type: Boolean, default: true },
    photocopiesRequired: { type: Number, default: 1 }
  }],
  feeNpr: { type: Number, default: 0 },
  turnaroundTimeSla: { type: String, default: 'Same Day' }
}, { timestamps: true });

module.exports = mongoose.model('Requirement', requirementSchema);
```

### 4.4 Citizen Inquiries & Feedback (`Inquiry.js`)
```javascript
const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true }, // 'DAO-XXXX'
  citizenName: { type: String, default: 'Anonymous Citizen' },
  contactNumber: { type: String },
  queryText: { type: String, required: true },
  channel: { type: String, enum: ['public_form', 'ai_chat', 'counter_kiosk'], default: 'public_form' },
  departmentCode: { type: String, default: 'citizenship' },
  status: { type: String, enum: ['PENDING', 'ANSWERED', 'CLOSED'], default: 'PENDING' },
  officerReply: {
    replyText: String,
    repliedAt: Date,
    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }
}, { timestamps: true });

module.exports = mongoose.model('Inquiry', inquirySchema);
```

### 4.5 Announcements & Circulars (`Announcement.js`)
```javascript
const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  body: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  priority: { type: String, enum: ['ROUTINE', 'URGENT', 'CRITICAL'], default: 'ROUTINE' },
  targetDepartment: { type: String, default: 'all' }, // 'all', 'citizenship', 'nid'
  isActive: { type: Boolean, default: true },
  publishedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);
```

### 4.6 Audit Trail Log (`AuditLog.js`)
```javascript
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  departmentCode: { type: String, required: true },
  counterNumber: { type: Number },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { 
    type: String, 
    enum: [
      'CALL_NEXT', 'RECALL', 'ISSUE_TOKEN', 'COMPLETE_TOKEN', 'SKIP_TOKEN',
      'TRANSFER_TOKEN', 'MANUAL_OVERRIDE', 'UPDATE_NOTICE', 'DELETE_NOTICE',
      'COUNTER_UPDATE', 'REQUIREMENT_UPDATE', 'INQUIRY_REPLY', 'LOGIN', 'PASSWORD_RESET'
    ],
    required: true 
  },
  tokenString: { type: String },
  details: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);
```

---

## 5. API Contracts & WebSocket Event System

### 5.1 REST API Endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Officer sign-in with Captcha validation & JWT issuance |
| `GET` | `/api/auth/captcha` | Public | Generates dynamic Captcha code and SVG/Canvas parameters |
| `GET` | `/api/departments/:code` | Public | Fetches live queue telemetry, crowd levels, and ticker |
| `GET` | `/api/requirements/:category` | Public | Retrieves document checklist for selected service |
| `POST` | `/api/tokens/issue` | Public / Officer | Issues a new token (online ticket or walk-in) |
| `POST` | `/api/tokens/call-next` | Officer (Auth) | Calls next token, triggers chime broadcast, updates DB |
| `POST` | `/api/tokens/recall` | Officer (Auth) | Retriggers chime and announcement alert for current token |
| `POST` | `/api/tokens/complete` | Officer (Auth) | Marks token as served and measures waiting duration |
| `POST` | `/api/tokens/skip` | Officer (Auth) | Marks citizen as no-show/abandoned |
| `GET` | `/api/queries/public` | Public | Fetches sanitized `public_form` inquiries (omits `contactNumber`) |
| `GET` | `/api/queries/track/:ticketId` | Public | Looks up single ticket by ID (omits `contactNumber`) |
| `GET` | `/api/queries` | Officer (Auth) | Fetches citizen inquiries list across channels with division scoping |
| `POST` | `/api/queries` | Public | Submits a public query or chatbot escalation |
| `PUT` | `/api/queries/:ticketId/reply` | Officer (Auth) | Submits officer's reply to citizen inquiry |
| `GET` | `/api/announcements` | Public | Fetches currently active announcements |
| `POST` | `/api/announcements` | Officer / Supervisor (Auth) | Creates and publishes bilingual broadcast (`all` requires Supervisor) |
| `DELETE` | `/api/announcements/:id` | Officer / Supervisor (Auth) | Deletes an announcement |
| `GET` | `/api/statistics/analytics` | Officer (Auth) | Returns live MongoDB-aggregated daily throughput, wait times & hourly volume |
| `GET` | `/api/audit-logs` | Officer (Auth) | Retrieves timestamped activity records |

### 5.2 Real-time WebSocket (Socket.io) Events

* **Server Emitted**:
  * `queue:telemetry_updated`: Emitted to `departmentCode` and `admin_global` when serving token, latest token, counters, or crowd level changes.
  * `queue:token_called`: Emitted to `departmentCode` and `admin_global` with `{ department, tokenString, tokenStringNe, counterNumber, roomNumber, recall? }`.
  * `requirement:updated`: Emitted to `departmentCode` and `admin_global` when Citizen Charter checklists, fees, or SLAs change.
  * `announcement:new` / `announcement:deleted`: Emitted to target department room(s) and `admin_global` when circulars are published or removed.
  * `inquiry:new` / `inquiry:updated`: Emitted to `admin_global` (and sanitized to `departmentCode` for `public_form` threads).
  * `audit:new`: Emitted strictly to authenticated `admin_global` sockets.
* **Client Emitted**:
  * `join:department` / `leave:department`: Subscribes client to `'citizenship'`, `'nid'`, or (with JWT handshake auth) `'admin_global'`.

---

## 6. Frontend Component Architecture (React + Tailwind CSS)

```
client/
├── src/
│   ├── assets/                 # Emblem, Nepal flag, audio chimes
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.jsx      # Bilingual government masthead, Nepal flag, clock
│   │   │   ├── LanguageToggle.jsx # Devanagari translation context provider
│   │   │   ├── ThemeToggle.jsx # Dark/Light mode switcher
│   │   │   ├── A11yDrawer.jsx  # WCAG high-contrast, text scaling, speech tool
│   │   │   └── AudioChime.jsx  # Web Audio API dual-tone synthesized chime
│   │   ├── citizen/
│   │   │   ├── ServiceSelector.jsx  # Citizenship vs. NID toggle
│   │   │   ├── CategorySelector.jsx # Descent, naturalized, marriage, etc.
│   │   │   ├── LiveQueueCard.jsx    # Big numeral tokens (C-104 / च-१०४)
│   │   │   ├── CrowdAdvisoryGauge.jsx # Low/Med/High status badge
│   │   │   ├── DocumentChecklist.jsx# Interactive dynamic verification list
│   │   │   ├── PublicInquiryForm.jsx# Citizen question submission form
│   │   │   └── AIChatbotModal.jsx   # 24/7 Virtual Assistant with fast chips
│   │   └── admin/
│   │       ├── AdminLoginModal.jsx  # Captcha canvas & division selector
│   │       ├── CounterConsole.jsx   # Call Next, Recall, +Issue buttons
│   │       ├── CrowdOverride.jsx    # Manual/automatic density control
│   │       ├── TerminalsManager.jsx # Desks, rooms, and officer assignments
│   │       ├── RequirementEditor.jsx# Citizen charter & document rule editor
│   │       ├── NoticePublisher.jsx  # Urgent circular draft form & board
│   │       ├── InquiriesInbox.jsx   # Reply editor for citizen feedback
│   │       ├── AuditTrailTable.jsx  # Granular system activity log
│   │       └── AnalyticsCharts.jsx  # Daily volume, wait time graphs
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── LanguageContext.jsx # Dictionary & Devanagari numerals
│   │   ├── SocketContext.jsx   # Real-time WebSocket connection
│   │   └── A11yContext.jsx     # Font scale, contrast, speech synthesis
│   ├── services/
│   │   ├── api.js              # Fetch API wrapper with automatic Bearer JWT header
│   │   └── socket.js           # Socket.io connection instance with JWT handshake auth
│   └── App.jsx
```

---

## 7. Migration & Production Build Roadmap

1. **Step 1: Backend Foundation (Node.js/Express)**
   - Initialize `server/` with Express, Mongoose, Socket.io, and CORS.
   - Seed database with departments (`citizenship`, `nid`) and checklists extracted from `citizen.html`.
2. **Step 2: Real-time Queue Engine**
   - Implement `POST /api/tokens/call-next` with atomic MongoDB transitions (`findOneAndUpdate`).
   - Integrate Socket.io rooms to broadcast events (`queue:telemetry_updated`).
3. **Step 3: Frontend Scaffolding (Vite + React)**
   - Create React app with Tailwind CSS and DaisyUI.
   - Implement `LanguageContext` carrying the complete Nepali translation map (`NE`) and Devanagari digit converter from the HTML files.
4. **Step 4: Port Citizen Components**
   - Port `LiveQueueCard`, `DocumentChecklist`, `PublicInquiryForm`, `A11yDrawer`, and `AIChatbotModal`.
   - Wire Socket.io listener to dynamically update the serving token without page reloads.
5. **Step 5: Port Admin Console**
   - Port `AdminLoginModal` with dynamic server/client Captcha.
   - Port `CounterConsole` workstation with dual-tone audio chime synthesis.
   - Implement Inquiries Desk with cross-tab and cross-device live synchronization.
6. **Step 6: Production Hardening & Multi-District Readiness**
   - Add Docker containerization (`docker-compose.yml` for Mongo, Backend, Frontend).
   - Prepare hooks for SMS notifications and Nagarik App API integration as outlined in the DAO roadmap.
