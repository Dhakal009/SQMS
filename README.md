# Smart Queue Management System (SQMS) — DAO Kathmandu (MERN Stack)

A clean, beginner-friendly **MERN Stack** (MongoDB, Express.js, React.js, Node.js) + **Socket.io** + **Tailwind CSS & daisyUI** application for the **District Administration Office (DAO), Kathmandu**.

---

## 1. Simple Folder Structure (Following `SQMS_MERN_System_Architecture.pdf`)

### Backend (`server/`)
```text
server/
├── config/
│   └── db.js                 # Connects to MongoDB (or starts embedded MongoDB automatically)
├── middleware/
│   └── auth.js               # Simple JWT authentication middleware
├── models/
│   ├── Department.js         # 4.1 Department & Queue Configuration
│   ├── Token.js              # 4.2 Token Lifecycle Record
│   ├── Requirement.js        # 4.3 Checklist & Citizen Charter
│   ├── Inquiry.js            # 4.4 Citizen Inquiries & Feedback
│   ├── Announcement.js       # 4.5 Announcements & Circulars
│   ├── AuditLog.js           # 4.6 Audit Trail Log
│   └── User.js               # Officer & Supervisor accounts
├── routes/
│   ├── authRoutes.js         # POST /api/auth/login, GET /api/auth/captcha
│   ├── departmentRoutes.js   # GET /api/departments/:code, counter updates
│   ├── tokenRoutes.js        # POST /api/tokens/issue, /call-next, /recall, /complete, /skip, /override
│   ├── requirementRoutes.js  # GET /api/requirements/:category, PUT /api/requirements/:category
│   ├── queryRoutes.js        # GET & POST /api/queries, PUT /api/queries/:ticketId/reply
│   ├── announcementRoutes.js # GET & POST /api/announcements
│   └── statsRoutes.js        # GET /api/statistics/analytics, GET /api/audit-logs
├── seed/
│   └── seedData.js           # Seeds initial departments, checklists, officer account & sample data
└── server.js                 # Main Express + Socket.io server entry point
```

### Frontend (`client/`)
```text
client/
├── index.html
├── vite.config.js
└── src/
    ├── assets/
    │   └── emblem.js                 # Official Government of Nepal Emblem & category keys
    ├── components/
    │   ├── common/
    │   │   ├── Header.jsx            # Bilingual government masthead & navigation
    │   │   ├── LanguageToggle.jsx    # English (ENG) / Nepali (NEP) switcher
    │   │   ├── ThemeToggle.jsx       # Dark / Light mode switcher
    │   │   ├── A11yDrawer.jsx        # WCAG 2.1 AA accessibility drawer
    │   │   └── AudioChime.jsx        # Web Audio API dual-tone chime synthesizer
    │   ├── citizen/
    │   │   ├── ServiceSelector.jsx   # Citizenship vs. NID selector
    │   │   ├── CategorySelector.jsx  # Descent, Naturalized, Marriage, Duplicate, etc.
    │   │   ├── LiveQueueCard.jsx     # Real-time serving & latest token display
    │   │   ├── CrowdAdvisoryGauge.jsx# Low / Moderate / High / Very High badge
    │   │   ├── DocumentChecklist.jsx # Interactive document checklist & form download
    │   │   ├── PublicInquiryForm.jsx # Citizen question form & live Q&A list
    │   │   └── AIChatbotModal.jsx    # 24/7 AI Assistant with prompt chips & escalation
    │   └── admin/
    │       ├── AdminLoginModal.jsx   # Captcha canvas login & division selector
    │       ├── CounterConsole.jsx    # Call Next, Recall, +Issue Token buttons
    │       ├── CrowdOverride.jsx     # Manual token & crowd density control
    │       ├── TerminalsManager.jsx  # Counter status toggle & desk settings
    │       ├── RequirementEditor.jsx # Citizen charter & document rule editor
    │       ├── NoticePublisher.jsx   # Urgent circular publisher
    │       ├── InquiriesInbox.jsx    # Citizen inquiries inbox & officer reply form
    │       ├── AuditTrailTable.jsx   # Real-time activity audit trail table
    │       └── AnalyticsCharts.jsx   # Daily volume bar chart & counter efficiency
    ├── context/
    │   ├── AuthContext.jsx           # Officer login state & JWT management
    │   ├── LanguageContext.jsx       # Bilingual dictionary & Devanagari numeral converter
    │   ├── SocketContext.jsx         # Real-time Socket.io connection
    │   └── A11yContext.jsx           # Theme & accessibility state
    ├── services/
    │   ├── api.js                    # Simple fetch helper with JWT header
    │   └── socket.js                 # Socket.io client instance
    ├── App.jsx                       # Main application component
    ├── main.jsx                      # React DOM entry point
    └── index.css                     # Tailwind CSS + daisyUI theme configuration
```

---

## 2. How to Run the Project

1. **Install dependencies** (from the root `SQMS` folder):
   ```bash
   npm run install:all
   ```
2. **Start both Backend and Frontend in development mode**:
   ```bash
   npm run dev
   ```
   - **Citizen Portal**: `http://localhost:5173/`
   - **Admin Workstation**: `http://localhost:5173/admin` (Demo login: `admin` / `admin`)
   - **Backend API & Socket.io**: `http://localhost:5000`
