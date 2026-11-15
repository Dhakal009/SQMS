# SQMS API & Real-time Contract

Base URL: `/api` (Vite proxies `/api` and `/socket.io` to `http://localhost:5000` in development).
Officer endpoints require `Authorization: Bearer <jwt>` (handled automatically by `client/src/shared/api.js`).

## Data shapes

**Department (public queue view)**
```json
{
  "code": "citizenship",               // or "nid"
  "name": { "en": "Citizenship Service", "ne": "नागरिकता सेवा" },
  "prefix": "C-", "digits": 3,
  "servingNumber": 118, "latestNumber": 125,
  "serving": "C-118", "latest": "C-125",
  "servingNe": "च-११८", "latestNe": "च-१२५",
  "waiting": 7,
  "crowdLevel": "low | moderate | high | veryhigh",
  "crowdManual": false,
  "avgServiceMinutes": 6,
  "estimatedWaitMinutes": 14,
  "notice": { "en": "...", "ne": "..." },
  "counters": [{ "number": 1, "room": "102", "label": "Citizenship Desk 1", "officerName": "Khimraj Bhusal", "status": "OPEN | BREAK | CLOSED", "priority": false }],
  "updatedAt": "ISO date"
}
```

**Requirement (citizen charter / checklist)** — keys: `bydescent, naturalized, marriage, nrn, honorary, duplicate` (department `citizenship`) and `nid` (department `nid`)
```json
{ "key": "bydescent", "department": "citizenship", "order": 0,
  "title": {"en","ne"}, "note": {"en","ne"}, "docs": { "en": ["..."], "ne": ["..."] },
  "feeNpr": 0, "sla": "Same day" }
```

**Inquiry** `{ ticketId, author, text, channel: "public_form|ai_chat", department, category, status: "PENDING|ANSWERED", reply, repliedBy, repliedAt, createdAt }`

**Announcement** `{ _id, title:{en,ne}, body:{en,ne}, priority: "ROUTINE|URGENT", department: "all|citizenship|nid", active, publishedBy, createdAt }`

**AuditLog** `{ _id, department, action, token, message, messageNe, officer, counter, createdAt }`
Actions: `CALL_NEXT, RECALL, ISSUE, COMPLETE, SKIP, MANUAL_SAVE, COUNTER_UPDATE, NOTICE, REQUIREMENT_UPDATE, INQUIRY_REPLY, LOGIN`

## REST endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | – | |
| GET | `/auth/captcha` | – | → `{ captchaId, code }` (draw `code` on canvas; one-time use, 5 min TTL) |
| POST | `/auth/login` | – | `{ username, password, department: "citizenship"\|"nid", captchaId, captchaCode }` → `{ token, user }`. Errors: 400 `{error, field:"captcha"}`, 401, 403 |
| GET | `/auth/me` | ✔ | → `{ user: { username, name:{en,ne}, role, department, desk, room } }` |
| GET | `/departments` | – | → `Department[]` |
| GET | `/departments/:code` | – | → `Department` |
| POST | `/departments/:code/tokens` | – | Citizen online token `{ category? }` → `{ token, tokenNe, queue }` |
| POST | `/departments/:code/call-next` | ✔ | `{ counter? }` → `{ queue, call }` |
| POST | `/departments/:code/recall` | ✔ | → `{ queue, call }` |
| POST | `/departments/:code/issue` | ✔ | walk-in slip → `{ queue, token }` |
| POST | `/departments/:code/complete` | ✔ | mark current token complete |
| POST | `/departments/:code/skip` | ✔ | mark current token no-show |
| PATCH | `/departments/:code` | ✔ | Save status manually `{ serving?: "C-118"\|118, latest?, crowdLevel?, crowdManual?, notice?: {en,ne}, avgServiceMinutes? }` → `{ queue }`. Sending `crowdManual:false` returns to automatic crowd level |
| PATCH | `/departments/:code/counters/:number` | ✔ | `{ status?, officerName?, room?, label?, priority? }` → `{ queue }` |
| GET | `/requirements?department=` | – | → `Requirement[]` sorted by `order` |
| GET | `/requirements/:key` | – | |
| PUT | `/requirements/:key` | ✔ | `{ title?, note?, docs?: {en:[],ne:[]}, feeNpr?, sla? }` |
| GET | `/announcements?department=&all=1` | – | active only unless `all=1` |
| POST | `/announcements` | ✔ | `{ title:{en,ne?}, body:{en,ne?}, priority, department }` |
| PATCH | `/announcements/:id` | ✔ | `{ active }` |
| DELETE | `/announcements/:id` | ✔ | |
| GET | `/inquiries/public` | – | latest 20 public-form inquiries (with replies) |
| GET | `/inquiries/track/:ticketId` | – | |
| POST | `/inquiries` | – | `{ text, author?, channel?: "public_form"\|"ai_chat", department?, category? }` (5/min/IP) |
| GET | `/inquiries?status=PENDING` | ✔ | all inquiries for officers |
| PUT | `/inquiries/:ticketId/reply` | ✔ | `{ reply }` |
| GET | `/audit-logs?department=&limit=50` | ✔ | |
| GET | `/stats?department=` | ✔ | `{ issued, completed, skipped, serving, waiting, avgWaitMinutes, avgServiceMinutes, completionRate, hourly:[{hour,count}], counters, inquiries:{pending,answered} }` |

## Socket.io

Client joins rooms with `socket.emit('join', room)` (helper: `useSocket(handlers, rooms)` in `shared/socket.js`).
Every socket is automatically in the `public` room.

| Room | Event | Payload |
|---|---|---|
| `dept:<code>`, `admin`, `public` | `queue:update` | `Department` |
| `dept:<code>`, `admin` | `token:called` | `{ department, token, tokenNe, counter, room, recall }` |
| `public` | `announcements:update` | `Announcement[]` (active) |
| `public` | `requirements:update` | `Requirement` |
| `public` | `inquiry:public` | new public inquiry |
| `public` | `inquiry:updated` | inquiry with reply |
| `admin` | `inquiry:new` | `Inquiry` |
| `admin` | `inquiry:updated` | `Inquiry` |
| `admin` | `audit:new` | `AuditLog` |

## Seeded accounts (password `admin`, see `server/.env`)

| Username | Role | Divisions |
|---|---|---|
| `admin` | SUPERVISOR (Khimraj Bhusal, Desk 1 / Room 102) | citizenship, nid |
| `citizen.officer` | OFFICER (Desk 2) | citizenship |
| `nid.officer` | OFFICER (Desk 5 / Room 201) | nid |
