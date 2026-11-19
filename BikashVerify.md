# BikashVerify — Codebase Audit: Misleading Information, Bugs & Possible Fixes

This document lists verified discrepancies, hardcoded/fake data, misleading UI claims, security/auth gaps, and documentation mismatches found across the **SQMS (DAO Kathmandu)** codebase, along with recommended fixes.

---

## 1. Fake / Hardcoded Data Presented as Live Telemetry

### 1.1 Hardcoded Analytics & Chart Values
- **Where:** `server/routes/statsRoutes.js` (L23–L39), `client/src/components/admin/AnalyticsCharts.jsx` (L15–L85), `server/models/Department.js` (L35–L37), `server/seed/seedData.js` (L40–L110)
- **Problem:**
  - `avgWaitMinutes` (`12.4` / `14.2`), `clearanceRate` (`92.5` / `94.8`), and the entire `hourlyVolume` chart (`10 AM`–`4 PM`) are static hardcoded values.
  - `totalServedToday` adds a fake baseline (`96` or `142`) to `Token.countDocuments({ departmentCode })`, which counts *all* tokens in the DB across all dates and statuses (including `WAITING` and `SKIPPED`), not tokens served today.
  - `AnalyticsCharts.jsx` ignores `statsData.clearanceRate` and hardcodes `94.8%` (L65), `"-2.3m from yesterday"` (L48), `"Standard: 7.0 mins"` (L58), and `"Peak: 11 AM - 1 PM"` (L83).
  - Counter `avgMins` and `efficiency` are static strings (`"5.8 mins"`, `"98% Efficient"`) that never recalculate.
- **Possible Fixes:**
  - Aggregate real daily metrics in `statsRoutes.js` using `Token.aggregate(...)` filtered to today's date (`createdAt >= startOfToday`): count `COMPLETED` tokens for `totalServedToday`, compute `clearanceRate = completed / (completed + skipped)`, compute `avgWaitMinutes` and `avgServiceMinutes` from `issuedAt` / `calledAt` / `completedAt`, and group tokens by hour (`$hour`) for `hourlyVolume`.
  - Render `statsData?.clearanceRate` dynamically in `AnalyticsCharts.jsx` and remove hardcoded deltas/peak labels (or calculate peak hour dynamically from `hourlyVolume`).
  - If demo/sample data is intentionally wanted when the DB is fresh, seed realistic `Token` records with timestamps instead of hardcoding numbers in route handlers, or clearly label sample data.

### 1.2 Contradictory "Served Today" & "Clearance Rate" in Admin Dashboard
- **Where:** `client/src/components/admin/CounterConsole.jsx` (L139–L146)
- **Problem:**
  - `SERVED TODAY` is hardcoded to `96` (NID) / `142` (Citizenship) and never updates when tokens are served.
  - Clearance rate is hardcoded to `79%` (NID) / `82%` (Citizenship), directly contradicting `94.8%` shown in `AnalyticsCharts.jsx`.
- **Possible Fixes:**
  - Pass `statsData` from `App.jsx` into `CounterConsole.jsx` and display `statsData.totalServedToday` and `statsData.clearanceRate` so both tabs show identical, live numbers.
  - Re-fetch `/api/statistics/analytics` (or update counts via Socket.io) after `call-next`, `complete`, and `skip`.

### 1.3 Contradictory Wait-Time Subtext on Citizen Portal
- **Where:** `client/src/components/citizen/LiveQueueCard.jsx` (L107–L112)
- **Problem:**
  - Displays `estimatedWaitMinutes` calculated from `estimatedWaitMinutesPerPerson` (seeded as `4` mins for Citizenship and `3` mins for NID), yet directly below hardcodes `"Approx. 12-15 mins per token"`. A 7-person queue can show `10m` total wait while claiming `12-15 mins per token`.
- **Possible Fixes:**
  - Replace the hardcoded string with the actual department rate from `activeDept?.estimatedWaitMinutesPerPerson` (e.g., `Approx. ${activeDept.estimatedWaitMinutesPerPerson} mins per token · ${openCount} counter(s) open`).

### 1.4 Static "Live / Connected" Badges & Silent Fake Fallbacks
- **Where:** `client/src/App.jsx` (L347–L350), `client/src/components/common/Header.jsx` (L68–L75), `client/src/components/citizen/LiveQueueCard.jsx` (L15–L19, L46–L52), `client/src/components/admin/CounterConsole.jsx` (L28–L31)
- **Problem:**
  - `"Live Sync Active"`, `"e-Queue MIS · Active"`, and `"MIS Real-Time Feed"` always display a green indicator without checking `connected` from `SocketContext`. Even when the server is offline, the UI claims live sync is active.
  - If API calls fail or haven't resolved yet, `LiveQueueCard.jsx` and `CounterConsole.jsx` silently show hardcoded fallback tokens (`C-118`, `C-125`, `7 waiting`, `14m`) as if they were live.
- **Possible Fixes:**
  - Read `const { connected } = useSocketContext()` in `App.jsx`, `Header.jsx`, and `LiveQueueCard.jsx`, and switch the indicator between green (`Live Sync Active`) and amber/red (`Reconnecting…` / `Offline`).
  - Show a loading skeleton or `"—"` / error state when `activeDept` is `undefined` instead of fake fallback queue numbers.

### 1.5 Hardcoded Checklist Revision Dates
- **Where:** `client/src/components/citizen/DocumentChecklist.jsx` (L148–L157)
- **Problem:**
  - Always displays `"List last revised: 2082-04-20"` (NID) or `"2082-04-12"` (Citizenship) even after an admin updates a checklist via `RequirementEditor`.
- **Possible Fixes:**
  - Format and display `activeChecklist?.updatedAt` dynamically (with an appropriate fallback only if `updatedAt` is absent).

### 1.6 Hardcoded Officer Profile Details in Header
- **Where:** `client/src/components/common/Header.jsx` (L138–L167)
- **Problem:**
  - Hardcodes `Information Officer · Section Officer`, `Emp ID: DAO-KTM-2081/042`, `Room 104 · Counter 4` / `Room 102 · Counter 1`, and always renders `user?.name?.en` even when Nepali language mode (`isNe`) is active.
- **Possible Fixes:**
  - Use `pick(user?.name)` for bilingual display, render `user?.role`, `user?.desk`, and `user?.room` dynamically, and add an `employeeId` field to the `User` schema (or remove the hardcoded `Emp ID` row).

---

## 2. Misleading UI Behavior & Broken Features

### 2.1 Published Announcements Are Hidden From Citizens & Unfiltered in Admin
- **Where:** `client/src/App.jsx` (L229–L241), `client/src/components/admin/NoticePublisher.jsx` (L106–L148)
- **Problem:**
  - On the Citizen Portal, `activeNoticeMessage` checks `activeCitizenDept.activeNotice` first and only falls back to `announcements` if `activeNotice` is blank. Because `seedData.js` seeds a non-empty `activeNotice` on both departments, notices published in `NoticePublisher` (marked `Live`) **never appear** on the Citizen Portal unless an admin manually clears the ticker notice in `TerminalsManager`.
  - In `NoticePublisher.jsx`, the table header says `"Active Notices — Citizenship/NID Division"` (L107–L109), but L123 renders `announcements` for *all* departments without filtering.
- **Possible Fixes:**
  - Add a dedicated **Official Notices & Circulars** section on the Citizen Portal that renders active `announcements` filtered by `targetDepartment === service || targetDepartment === 'all'` (with `URGENT`/`ROUTINE` badges), separate from the short department ticker `activeNotice`.
  - Filter the `NoticePublisher.jsx` table by `targetDepartment === department || targetDepartment === 'all'` (or show a Department column + target selector).

### 2.2 AI Chatbot Chips Return Wrong Answers & Ignore Live Data
- **Where:** `client/src/components/citizen/AIChatbotModal.jsx` (L43–L49, L101–L272, L321–L341, L372–L382)
- **Problem:**
  - Regex ordering bugs cause built-in suggestion chips to give wrong answers:
    - **"Counter rooms"** (`"Where are the citizenship and NID counters located?"`) matches `/nid/i` first (L159) and returns the **NID document checklist** (and there is no handler for counter rooms at all).
    - **"Processing time"** (`"How long does citizenship or NID processing take?"`) also matches `/nid/i` first and returns the **NID document checklist**.
    - **"Marriage-based"** (`"What documents are needed for marriage-based citizenship?"`) matches `/document/i` first (L125) and returns whatever category is currently selected in the page dropdown (`activeChecklistKey`) instead of marriage-based documents.
  - **"Fees"** (L216) tells users to call `015971880` instead of returning the actual `feeNpr` from `checklists` (where By Descent and NID are free / NPR 0).
  - Escalated queries show internal admin navigation (`"Sent to Admin Portal → Citizen Queries"`) and do not display the generated `created.ticketId` (`DAO-XXXX`).
  - `activeDept` is passed from `App.jsx` (L460) and never used, so asking about tokens/queue does not show current serving/latest token numbers.
- **Possible Fixes:**
  - Match specific category/intent rules (`marriage`, `duplicate`, `bydescent`, `naturalized`, `nrn`, `honorary`, `counter/room`, `how long/processing`) **before** generic `/document/` and `/nid/` fallbacks.
  - Add a dedicated counter-rooms handler (`Citizenship: Room 102, Counters 1–3; NID: Room 104, Counters 4–5`).
  - Read `feeNpr` and `turnaroundTimeSla` from `checklists[activeChecklistKey]` for fee/duration queries, and read `activeDept.serving`, `activeDept.latest`, and `activeDept.estimatedWaitMinutes` for queue queries.
  - Include `created.ticketId` in the forwarded confirmation message and replace `"Admin Portal → Citizen Queries"` with citizen-friendly text (e.g., `"Forwarded to the Information Officer · Ticket DAO-XXXX"`).

### 2.3 Misleading Accessibility Drawer Descriptions & Dead Controls
- **Where:** `client/src/components/common/A11yDrawer.jsx` (L66, L287–L314, L629–L719), `client/src/index.css` (L75–L103), `client/src/context/A11yContext.jsx` (L6–L108), `client/src/App.jsx` (L748)
- **Problem:**
  - **Low Bandwidth Mode** claims *"images and files will not load making website faster and consumes less data"*, but `.a11y-lowbandwidth` only hides them with CSS `display: none !important`—the browser still fetches images over the network.
  - **Protanopia / Deuteranopia / Tritanopia** filters claim to adjust channels so *"color-coded queue statuses remain distinguishable"*, but the SVG `feColorMatrix` matrices are **CVD simulation matrices** (they remove red/green/blue distinction rather than Daltonizing/enhancing contrast for colorblind users).
  - **Accessibility Mode** claims *"Dedicated accessibility mode focuses on the content than on appearance, menu flatens, sliders unfold"* (including typo `"flatens"`), whereas `.a11y-mode` only removes shadows, underlines links, and enhances focus outlines.
  - `App.jsx` passes `onVoiceQuery` to `A11yDrawer`, and `A11yContext.jsx` implements `voice`, `dyslexia`, `spacing`, `lineheight`, `align`, `font`, `saturate`, and `hideimages`—none of which are exposed in `A11yDrawer.jsx`.
- **Possible Fixes:**
  - For Low Bandwidth mode: either conditionally skip rendering `<img>` tags/animations in React via `a11ySelected.lowbandwidth` (and persist in `localStorage`) so images genuinely aren't requested, or update the description to accurately say it hides media and disables visual effects.
  - Replace simulation `feColorMatrix` filters with Daltonization/high-contrast color-safe palettes (or re-label them clearly as CVD preview filters, or replace with color-blind-safe semantic patterns/icons).
  - Fix the Accessibility Mode copy (and typo `"flatens"`) to accurately describe what `.a11y-mode` does (simplified surfaces, underlined links, strong focus outlines).
  - Either wire the missing controls (`Voice Input`, `Dyslexia` mode, etc.) into `A11yDrawer.jsx` or remove the dead code from `A11yContext.jsx` and `README.md`.

### 2.4 "Now Calling" Counter Label Always Shows First Open Counter
- **Where:** `client/src/components/citizen/LiveQueueCard.jsx` (L27–L32)
- **Problem:**
  - `const activeCounter = counters.find((c) => c.status === 'OPEN') || counters[0]` always labels the first open counter as `(Now Calling)` even if Counter 2 or 3 called the current serving token.
- **Possible Fixes:**
  - Track `lastCalledCounter` / `lastCalledRoom` on `Department` (or from the latest `queue:token_called` event / matching `c.currentToken === servingToken`) and display that counter.

### 2.5 Inquiries Inbox "PORTAL & CHATBOT" Stat & Public Inquiry Filtering
- **Where:** `client/src/components/admin/InquiriesInbox.jsx` (L20, L62–L66), `client/src/components/citizen/PublicInquiryForm.jsx` (L141)
- **Problem:**
  - In `InquiriesInbox.jsx`, the third KPI card is titled `PORTAL & CHATBOT`, but displays `chatbotCount` which only counts `q.channel === 'ai_chat'`.
  - `PublicInquiryForm.jsx` shows all inquiries across both departments (and AI-chat escalations) without filtering by `service` or `channel === 'public_form'`.
- **Possible Fixes:**
  - Rename the KPI card to `AI CHAT ESCALATIONS` (or display `inquiries.length` for total digital intake).
  - Filter `PublicInquiryForm.jsx` by `q.departmentCode === service && q.channel === 'public_form'` (or show a service badge on each thread and keep `ai_chat` escalations private/trackable by ticket ID).

### 2.6 Manual Crowd Override Cannot Be Reset to Automatic
- **Where:** `client/src/components/admin/CrowdOverride.jsx` (L46–L51), `server/routes/tokenRoutes.js` (L297–L300)
- **Problem:**
  - Saving a manual override sets `isCrowdManualOverride = true` permanently; there is no UI button or API handler to restore automatic crowd-level calculation.
- **Possible Fixes:**
  - Accept `isCrowdManualOverride: false` (or `crowdLevel: 'auto'`) in `POST /api/tokens/override` to recalculate `crowdLevel` via `getAutoCrowdLevel()` and reset `isCrowdManualOverride = false`. Add an **Auto** option/toggle in `CrowdOverride.jsx`.

### 2.7 Desk Settings Form State & Bilingual Overwrite Bug
- **Where:** `client/src/components/admin/TerminalsManager.jsx` (L20, L65–L68), `client/src/components/admin/NoticePublisher.jsx` (L27–L28)
- **Problem:**
  - `deskStatus` always initializes to `'OPEN'` instead of syncing with the primary counter's actual `status`, so clicking "Apply Desk Settings" can unintentionally reopen a closed or on-break desk.
  - Saving `activeNotice` or publishing a notice writes the exact same text to both `en` and `ne`, overwriting Nepali translations.
- **Possible Fixes:**
  - Initialize and sync `deskStatus` from the primary counter in `activeDeptData.counters`.
  - Provide separate English and Nepali inputs (or only overwrite the currently edited language field and preserve the other).

---

## 3. Security, Authentication & Real-Time Architecture Issues

### 3.1 CAPTCHA Can Be Bypassed Completely & Leaks Memory
- **Where:** `server/routes/authRoutes.js` (L11, L18–L40)
- **Problem:**
  - `if (captchaId && captchaId !== 'local' && captchaStore.has(captchaId))` silently skips CAPTCHA verification whenever `captchaId` is missing, `'local'`, or unrecognized.
  - `captchaStore` entries never expire if unused, allowing unbounded memory growth.
- **Possible Fixes:**
  - Require a valid, unexpired `captchaId` present in `captchaStore` on every `POST /api/auth/login` request; reject missing/unknown/expired IDs with `400`.
  - Store `{ code, expiresAt: Date.now() + 5 * 60 * 1000 }` and periodically purge expired entries. Remove the `'local'` fallback in `AdminLoginModal.jsx` (show a server-unavailable error instead).

### 3.2 No Role / Department Authorization & `/api/auth/me` Mismatch
- **Where:** `server/routes/authRoutes.js` (L43–L71, L160–L162), `server/middleware/auth.js` (L6–L37)
- **Problem:**
  - Docs claim role-based access (`SUPERVISOR` vs `OFFICER`) and division restriction, but `authRoutes.js` never validates `user.departments.includes(department)`, and `protect` never enforces `req.user.role` (any logged-in user can mutate any department, charter, or announcement).
  - `generateToken(user, department)` embeds `user.desk` (`1`) and `user.room` (`'102'`) even when `department === 'nid'`. As a result, `POST /api/auth/login` returns `desk: 4, room: '104'`, while refreshing the page (`GET /api/auth/me`) returns `desk: 1, room: '102'`.
- **Possible Fixes:**
  - Validate `if (!user.departments.includes(department)) return res.status(403)...` on login.
  - Add a `requireRole('SUPERVISOR')` middleware where appropriate and verify department access on mutating routes (unless `SUPERVISOR`).
  - Compute the effective `desk` and `room` once and store them in the JWT payload so `/auth/login` and `/auth/me` match.

### 3.3 Socket.io Rooms Are Unused & Leak Admin Events to Public Clients
- **Where:** `server/server.js` (L59–L66), `server/routes/tokenRoutes.js`, `server/routes/departmentRoutes.js`, `server/routes/queryRoutes.js`, `server/routes/announcementRoutes.js`, `server/routes/requirementRoutes.js`, `client/src/context/SocketContext.jsx` (L12–L14)
- **Problem:**
  - Clients emit `join:department` for `'citizenship'`, `'nid'`, and `'admin_global'` (and every public client currently joins `'admin_global'` too!), yet every route broadcasts globally with `io.emit(...)` instead of `io.to(room).emit(...)`.
  - Admin-only `audit:new` logs and `inquiry:new` payloads (which can contain `contactNumber`) are broadcast to every connected public browser.
- **Possible Fixes:**
  - Authenticate socket connections (e.g., via `socket.handshake.auth.token`) before allowing a client to join `'admin_global'`.
  - Emit `audit:new` and `inquiry:new` (especially `ai_chat`) only with `io.to('admin_global').emit(...)`, and emit department updates to `io.to(departmentCode).to('admin_global').emit(...)`.

### 3.4 `GET /api/queries` Is Public & Unfiltered
- **Where:** `server/routes/queryRoutes.js` (L9–L20)
- **Problem:**
  - Anyone can call `GET /api/queries` without authentication and read all inquiries across all channels (including `ai_chat` escalations and `contactNumber`).
- **Possible Fixes:**
  - Split into a public endpoint returning only sanitized `public_form` inquiries (omitting `contactNumber`), and protect the full officer inbox endpoint with `protect`.

### 3.5 `CLIENT_ORIGIN` Environment Variable Is Ignored
- **Where:** `server/.env.example` (L12), `server/server.js` (L25, L52)
- **Problem:**
  - `.env.example` defines `CLIENT_ORIGIN=http://localhost:5173`, but `server.js` uses `app.use(cors())` and `cors: { origin: '*' }`.
- **Possible Fixes:**
  - Configure both Express CORS and Socket.io CORS using `process.env.CLIENT_ORIGIN` (supporting a comma-separated list in production and defaulting to `http://localhost:5173` in dev).

### 3.6 Audit Log Action Misclassification & Static Metadata
- **Where:** `server/models/AuditLog.js` (L12–L21), `server/routes/authRoutes.js` (L55, L102, L148), `server/routes/departmentRoutes.js` (L87), `server/routes/requirementRoutes.js` (L55), `server/routes/queryRoutes.js` (L82), `server/routes/announcementRoutes.js` (L32), `client/src/components/admin/AuditTrailTable.jsx` (L10, L36, L69–L73)
- **Problem:**
  - Logins, password resets, counter updates, charter updates, and inquiry replies are all logged as `action: 'MANUAL_OVERRIDE'`.
  - `AuditTrailTable.jsx` labels every action except `ISSUE_TOKEN` and `RECALL` (including `SKIP_TOKEN` and `MANUAL_OVERRIDE`) with a green `Verified` badge, hardcodes `"DAO-KTM-2083"` in the header, and falls back to `"12:18 PM"` on invalid timestamps.
  - `Announcement.js` / `NoticePublisher.jsx` default every notice to the same static dispatch number `'च.नं. २०८३/८४-१४२'`.
- **Possible Fixes:**
  - Add proper enum values to `AuditLog.js` (`LOGIN`, `PASSWORD_RESET`, `COUNTER_UPDATE`, `REQUIREMENT_UPDATE`, `INQUIRY_REPLY`, `DELETE_NOTICE`) and map each to an accurate badge label/color in `AuditTrailTable.jsx`.
  - Replace hardcoded `"12:18 PM"` fallback with `"—"` and generate or clear the default dispatch number per notice.

### 3.7 Token Lifecycle & Queue Math Edge Cases
- **Where:** `server/routes/tokenRoutes.js` (L105–L108, L167–L193, L208–L273), `server/routes/departmentRoutes.js` (L24–L25), `server/routes/queryRoutes.js` (L31)
- **Problem:**
  - `POST /api/tokens/recall` sets the token status to `'RECALLED'` and hardcodes `roomNumber: departmentCode === 'nid' ? '104' : '102'` instead of using the counter's `roomNumber`. Because `call-next` only runs `Token.updateMany({ ..., status: 'SERVING' })`, a recalled token never transitions to `'COMPLETED'` on the next `call-next`.
  - `POST /api/tokens/complete` and `/skip` do not compute `waitTimeSeconds` or emit `queue:telemetry_updated`.
  - `formatDepartment` computes `openCounters = ...length || 1`, so when **0 counters are open** (all closed/on break), it still computes a normal wait time as if 1 counter were open.
  - `ticketId = 'DAO-' + Math.floor(1000 + Math.random() * 9000)` has a unique index with no collision retry.
- **Possible Fixes:**
  - In `call-next`, match `status: { $in: ['SERVING', 'RECALLED'] }` when marking previous tokens `COMPLETED`. Look up `activeCounter?.roomNumber` in `recall`.
  - Calculate `waitTimeSeconds` when calling/completing tokens and emit `queue:telemetry_updated` on complete/skip.
  - Return `openCounters: 0` and `estimatedWaitMinutes: null` (or display `"Counters Closed"`) when no counters are `OPEN`.
  - Retry or use a sequential counter/longer random ID for `ticketId`.

---

## 4. Contradictory Office Info & Documentation Drift

### 4.1 Conflicting Office Hours & Helpline Phone Numbers
- **Where:** `client/src/App.jsx` (L424, L437, L661), `client/src/components/citizen/AIChatbotModal.jsx` (L192, L210), `client/src/context/LanguageContext.jsx` (L34), `client/src/components/admin/NoticePublisher.jsx` (L18), `client/src/components/admin/AnalyticsCharts.jsx` (L77)
- **Problem:**
  - Office hours are listed as **`09:00 AM – 5:00 PM`** in `App.jsx` and `AIChatbotModal.jsx` (chatbot omits Friday 3 PM), but **`10:00 AM – 5:00 PM`** in `LanguageContext.jsx`, `NoticePublisher.jsx`, and `AnalyticsCharts.jsx`.
  - Phone numbers differ across places: `01-5971880 / 4262447` (office info card), `+977-1-4262447, 4262448` (footer), and `015971880` (chatbot).
- **Possible Fixes:**
  - Define a single shared constants module (e.g., `client/src/assets/officeInfo.js`) for official DAO Kathmandu hours (standard Nepal govt hours: `10:00 AM – 5:00 PM`, Sun–Thu; `10:00 AM – 3:00 PM`, Fri), phone numbers, rooms, and address, and reference it everywhere.

### 4.2 `docs/API.md` Does Not Match the Implemented Codebase
- **Where:** `docs/API.md` (entire file)
- **Problem:**
  - Documents different REST paths (`/departments/:code/tokens`, `/departments/:code/call-next`, `/inquiries/public`, `/stats`, `PATCH /announcements/:id`) instead of actual routes (`/api/tokens/*`, `/api/queries`, `/api/statistics/analytics`).
  - Documents different Socket.io event names (`join`, `queue:update`, `token:called`, `announcements:update`, `requirements:update`) instead of actual events (`join:department`, `queue:telemetry_updated`, `queue:token_called`, `announcement:new`, `requirement:updated`).
  - References nonexistent paths (`client/src/shared/api.js`, `shared/socket.js`) and 3 seeded accounts (`admin`, `citizen.officer`, `nid.officer` at Room 201), whereas `seedData.js` only seeds `admin` (and NID is Room 104).
- **Possible Fixes:**
  - Rewrite `docs/API.md` directly from the current `server/routes/*.js`, `server/server.js`, and `server/seed/seedData.js` implementations (or consolidate it with the README API table so there is only one source of truth).

### 4.3 `README.md` Claims Features Not Wired in the UI
- **Where:** `README.md` (L28–L31, L59, L73–L86)
- **Problem:**
  - **Citizen Audio Chime & Test Bell:** `AudioChime.jsx` is never rendered anywhere, and `App.jsx`'s `onTokenCalled` does not call `playCallingChime()` (only Admin `CounterConsole` plays it locally on click).
  - **Complete / Skip Controls:** Backend endpoints exist, but `CounterConsole.jsx` only has `Call Next`, `Recall`, and `Issue Token` buttons.
  - **Senior/Priority Desk Toggle:** Backend supports `isSeniorPriority`, but `TerminalsManager.jsx` has no UI control to toggle it.
  - **Citizen Charter NPR Fees & SLAs:** Stored in MongoDB, but neither `DocumentChecklist.jsx` nor `RequirementEditor.jsx` displays or edits `feeNpr` or `turnaroundTimeSla`.
  - **Notice Target & Priority:** `NoticePublisher.jsx` hardcodes `priority: 'URGENT'` and `targetDepartment: department` without selectors for `ROUTINE`/`URGENT` or `all`/`citizenship`/`nid`.
  - **Voice Input & Dyslexia Mode:** Implemented in `A11yContext.jsx` as dead code but missing from `A11yDrawer.jsx`.
- **Possible Fixes:**
  - Either implement/wire the missing UI controls (most already have backend/context support: `AudioChime`, `Complete`/`Skip`, `isSeniorPriority`, `feeNpr`/`turnaroundTimeSla`, notice priority/target selectors, voice/dyslexia buttons) **or** trim `README.md` so it only documents features currently active in the UI.

### 4.4 `docs/SQMS_MERN_System_Architecture.md` Minor Drift
- **Where:** `docs/SQMS_MERN_System_Architecture.md` (L20–L25, L147–L189, L382–L440)
- **Problem:**
  - Lists `By Birth` instead of `Non-Resident Nepali` and `Honorary`, states `services/api.js` uses `Axios` (it uses native `fetch`), and uses Socket.io event names (`token:call_next`, `admin:new_query`, `query:resolved`) that differ from the server.
- **Possible Fixes:**
  - Update the architecture doc to reflect the final implemented categories, `fetch` API wrapper, and actual Socket.io events (or clearly label it as the initial design specification).

### 4.5 Minor Seed Data Inconsistencies
- **Where:** `server/seed/seedData.js` (L76–L79, L362)
- **Problem:**
  - NID is seeded with `currentServingToken: 42`, `latestIssuedToken: 50` (8 waiting), and `crowdLevel: 'moderate'` with `isCrowdManualOverride: false`, even though `getAutoCrowdLevel(8)` in `tokenRoutes.js` classifies 6–9 waiting as `'high'`.
  - Line 362 always logs `(username: admin, password: admin)` even if `SEED_OFFICER_PASSWORD` is customized in `.env`.
- **Possible Fixes:**
  - Align NID's initial `crowdLevel` with `getAutoCrowdLevel(50 - 42)` (`'high'`) or adjust initial token numbers (`42` / `47`) to match `'moderate'`.
  - Avoid printing the plaintext password in the seed console log (e.g., log `Created default officer account (username: admin)`).
