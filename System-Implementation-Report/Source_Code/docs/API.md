# SQMS API & Real-Time Contract

Base URL: `/api` (Vite proxies `/api` and `/socket.io` to `http://127.0.0.1:5000` in development).  
Officer endpoints require `Authorization: Bearer <jwt>` (handled automatically by `client/src/services/api.js`).

---

## Data Shapes

### Department (`server/models/Department.js` via `formatDepartment`)
```json
{
  "code": "citizenship",
  "name": { "en": "Citizenship Service", "ne": "नागरिकता सेवा" },
  "tokenPrefix": "C",
  "tokenPrefixNe": "च",
  "currentServingToken": 118,
  "latestIssuedToken": 125,
  "serving": "C-118",
  "latest": "C-125",
  "servingNe": "च-११८",
  "latestNe": "च-१२५",
  "waiting": 7,
  "openCounters": 3,
  "crowdLevel": "high",
  "isCrowdManualOverride": false,
  "estimatedWaitMinutesPerPerson": 4,
  "estimatedWaitMinutes": 10,
  "lastCalledCounter": 1,
  "lastCalledRoom": "102",
  "activeNotice": { "en": "...", "ne": "..." },
  "counters": [
    {
      "counterNumber": 1,
      "roomNumber": "102",
      "counterName": "Citizenship Service (New Applications)",
      "functionNe": "नागरिकता सेवा (नयाँ आवेदन)",
      "officerName": "Khimraj Bhusal (Section Officer)",
      "status": "OPEN",
      "isSeniorPriority": false,
      "currentToken": "C-118"
    }
  ],
  "updatedAt": "2026-11-23T12:00:00.000Z"
}
```
Note: `estimatedWaitMinutes` is `null` when `openCounters === 0`.

### Requirement (`server/models/Requirement.js`)
Category keys: `bydescent`, `naturalized`, `marriage`, `nrn`, `honorary`, `duplicate` (`citizenship`) and `nid` (`nid`).
```json
{
  "departmentCode": "citizenship",
  "categoryKey": "bydescent",
  "categoryTitle": { "en": "By Descent", "ne": "वंशजद्वारा" },
  "complianceNote": { "en": "...", "ne": "..." },
  "documents": [
    {
      "id": "doc-1",
      "en": "Original and copy of applicant's birth certificate",
      "ne": "आवेदकको जन्मदर्ता प्रमाणपत्रको मूल र प्रतिलिपि",
      "isMandatory": true,
      "originalRequired": true,
      "photocopiesRequired": 1
    }
  ],
  "feeNpr": 0,
  "turnaroundTimeSla": "Same Day",
  "updatedAt": "2026-11-23T12:00:00.000Z"
}
```

### Inquiry (`server/models/Inquiry.js`)
```json
{
  "ticketId": "DAO-1041",
  "citizenName": "Sita Sharma",
  "queryText": "...",
  "channel": "public_form",
  "departmentCode": "citizenship",
  "category": "bydescent",
  "status": "ANSWERED",
  "officerReply": {
    "replyText": "...",
    "repliedAt": "2026-11-23T12:00:00.000Z",
    "officerName": "Information Officer"
  },
  "createdAt": "2026-11-23T10:00:00.000Z"
}
```
`contactNumber` is omitted on public endpoints (`/api/queries/public`, `/api/queries/track/:ticketId`) and public socket broadcasts.

### Announcement (`server/models/Announcement.js`)
```json
{
  "_id": "...",
  "dispatchNo": "च.नं. २०८३/८४-१४२",
  "title": { "en": "...", "ne": "..." },
  "body": { "en": "...", "ne": "..." },
  "priority": "URGENT",
  "targetDepartment": "citizenship",
  "isActive": true,
  "publishedAt": "2026-11-23T12:00:00.000Z",
  "signatoryName": "K. Bhusal"
}
```

### AuditLog (`server/models/AuditLog.js`)
Actions enum: `CALL_NEXT`, `RECALL`, `ISSUE_TOKEN`, `COMPLETE_TOKEN`, `SKIP_TOKEN`, `TRANSFER_TOKEN`, `MANUAL_OVERRIDE`, `UPDATE_NOTICE`, `DELETE_NOTICE`, `COUNTER_UPDATE`, `REQUIREMENT_UPDATE`, `INQUIRY_REPLY`, `LOGIN`, `PASSWORD_RESET`.

---

## REST Endpoints

### Health & Authentication (`server/routes/authRoutes.js`)

| Method | Path | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns `{ ok: true }` |
| `GET` | `/api/auth/captcha` | Public | Returns `{ captchaId, code }` (one-time use, 5-minute TTL) |
| `POST` | `/api/auth/login` | Public | `{ username, password, department: "citizenship"\|"nid", captchaId, captchaCode }` → `{ token, user }`. Rejects missing/invalid/expired CAPTCHA (`400`), invalid credentials (`401`), or unauthorized division (`403`) |
| `POST` | `/api/auth/forgot-password` | Public | `{ username, department? }` → generates 6-digit recovery code (10-min TTL; `resetCode` returned only when `NODE_ENV !== 'production'`) |
| `POST` | `/api/auth/reset-password` | Public | `{ username, resetCode, newPassword, department? }` → verifies code and updates password |
| `GET` | `/api/auth/me` | JWT | Returns `{ user }` matching the login user payload (`id, username, name, role, employeeId, designation, department, departments, desk, room`) |

### Departments, Counters & Tokens (`departmentRoutes.js`, `tokenRoutes.js`)

| Method | Path | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/departments` | Public | Lists formatted departments (`Department[]`) |
| `GET` | `/api/departments/:code` | Public | Gets formatted telemetry for `citizenship` or `nid` |
| `PATCH` | `/api/departments/:code/counters/:number` | JWT (Division) | Updates counter `status` (`OPEN`, `ON_BREAK`, `CLOSED`) and/or `isSeniorPriority` |
| `PATCH` | `/api/departments/:code/settings` | JWT (Division) | Updates `estimatedWaitMinutesPerPerson`, `activeNotice: { en, ne }`, `deskStatus` + `counterNumber` |
| `POST` | `/api/tokens/issue` | Public | `{ departmentCode, category? }` → issues `WAITING` token and updates telemetry (`201`) |
| `POST` | `/api/tokens/call-next` | JWT (Division) | `{ departmentCode?, counterNumber? }` → completes prior `SERVING`/`RECALLED` token on counter, advances serving token, records `lastCalledCounter`/`lastCalledRoom` & `waitTimeSeconds` |
| `POST` | `/api/tokens/recall` | JWT (Division) | `{ departmentCode?, counterNumber? }` → marks token `RECALLED`, uses counter's `roomNumber`, broadcasts `queue:token_called` (`recall: true`) |
| `POST` | `/api/tokens/complete` | JWT (Division) | `{ departmentCode?, counterNumber? }` → marks current serving token `COMPLETED`, computes `waitTimeSeconds`, emits telemetry |
| `POST` | `/api/tokens/skip` | JWT (Division) | `{ departmentCode?, counterNumber? }` → marks current serving token `SKIPPED`, computes `waitTimeSeconds`, emits telemetry |
| `POST` | `/api/tokens/override` | JWT (Division) | `{ departmentCode?, serving?, latest?, crowdLevel?, isCrowdManualOverride? }`. Pass `crowdLevel: "auto"` or `isCrowdManualOverride: false` to restore automatic crowd calculation |

### Citizen Charter, Inquiries, Notices & Analytics

| Method | Path | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/requirements` | Public | Optional `?department=citizenship\|nid` |
| `GET` | `/api/requirements/:category` | Public | Single checklist by `categoryKey` |
| `PUT` | `/api/requirements/:category` | JWT (`SUPERVISOR`) | Updates `{ documents?, feeNpr?, turnaroundTimeSla? }` |
| `GET` | `/api/queries/public` | Public | Returns sanitized `public_form` inquiries only (omits `ai_chat` and `contactNumber`); supports `?department=` & `?status=` |
| `GET` | `/api/queries/track/:ticketId` | Public | Returns a single inquiry by `ticketId` (omits `contactNumber`) |
| `GET` | `/api/queries` | JWT | Officer inbox across all channels (`public_form` & `ai_chat`). Scoped to `req.user.department` unless `SUPERVISOR` |
| `POST` | `/api/queries` | Public | `{ citizenName?, contactNumber?, queryText, channel?: "public_form"\|"ai_chat", departmentCode?, category? }` |
| `PUT` | `/api/queries/:ticketId/reply` | JWT (Division) | `{ replyText }` → marks `ANSWERED` and saves officer reply |
| `GET` | `/api/announcements` | Public | Active announcements (optional `?department=citizenship\|nid`) |
| `POST` | `/api/announcements` | JWT | `{ dispatchNo?, title: { en, ne? }, body: { en, ne? }, priority: "ROUTINE"\|"URGENT"\|"CRITICAL", targetDepartment: "all"\|"citizenship"\|"nid" }` (`"all"` requires `SUPERVISOR`) |
| `DELETE` | `/api/announcements/:id` | JWT | Deletes announcement (`"all"` requires `SUPERVISOR`) |
| `GET` | `/api/statistics/analytics` | JWT (Division) | Live MongoDB daily aggregation (`totalServedToday`, `totalCompletedToday`, `totalSkippedToday`, `avgWaitMinutes`, `avgServiceMinutes`, `targetServiceMinutes`, `clearanceRate`, `peakHourLabel`, `hourlyVolume`, `counters`, `inquiries`) |
| `GET` | `/api/audit-logs` | JWT | Latest 35 audit logs (division-scoped unless `SUPERVISOR`) |

---

## Socket.io Real-Time Events (`server/server.js`, `client/src/services/socket.js`)

Clients pass `{ token }` via `socket.handshake.auth` and join rooms using `socket.emit('join:department', room)`:
- Public clients may join `'citizenship'` and `'nid'`.
- `'admin_global'` requires a valid officer JWT verified on handshake.

| Room(s) | Event | Payload |
|---|---|---|
| `departmentCode`, `admin_global` | `queue:telemetry_updated` | Formatted `Department` object |
| `departmentCode`, `admin_global` | `queue:token_called` | `{ department, tokenString, tokenStringNe, counterNumber, roomNumber, recall? }` |
| `departmentCode`, `admin_global` | `requirement:updated` | Updated `Requirement` document |
| `targetDepartment` (or `citizenship` & `nid`), `admin_global` | `announcement:new` | New `Announcement` document |
| `targetDepartment` (or `citizenship` & `nid`), `admin_global` | `announcement:deleted` | `{ id }` |
| `admin_global` (and `departmentCode` for `public_form` sanitized) | `inquiry:new` | New `Inquiry` document |
| `admin_global` (and `departmentCode` for `public_form` sanitized) | `inquiry:updated` | Updated `Inquiry` document |
| `admin_global` only | `audit:new` | New `AuditLog` document |

---

## Seeded Account (`server/seed/seedData.js`)

| Username | Role | Employee ID | Workstation | Password |
|---|---|---|---|---|
| `admin` | `SUPERVISOR` (`Khimraj Bhusal`) | `DAO-KTM-2081/042` | Citizenship: Desk 1 / Room 102 · NID: Desk 4 / Room 104 | `SEED_OFFICER_PASSWORD` env (default `admin`) |
