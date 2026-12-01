# Online Ticketing, Hybrid Queue Management & Optional Payment — Design Specification

## 1. Understanding Summary
- **Citizen Portal (`/`)**: Citizens can book a same-day queue token online with **Name + 10-digit Phone** (no login), view live **estimated waiting time**, **estimated turn time**, and **suggested arrival time** (with a configurable 10-minute early buffer), tap **"I've Arrived"** (optional check-in), look up/re-open their ticket, or **self-cancel**.
- **Unified Hybrid Queue (Online + Offline Walk-In)**: Online tickets (`source: 'ONLINE'`) and office walk-in tickets (`source: 'WALK_IN'`) share one same-day FIFO sequence per department (`C-` / `च-` for Citizenship, `N-` / `न-` for NID).
- **Anti-Spam & Capacity Controls**: Max **1 active ticket per phone/day**; officers can **pause/resume online booking** and configure a **Daily Online Quota Cap** per department (e.g., 50/day) so walk-in capacity is protected.
- **Optional Payment (eSewa UAT + Demo Fallback)**: Displayed directly in the **Document Checklist** section alongside the fee/stamp note and integrated into online booking. Free (`FREE`) and office-verified (`VERIFY`) services bypass payment. Payable services allow **Pay Online** (real eSewa ePay v2 UAT with server-side HMAC-SHA256 verification when configured, or built-in Demo checkout fallback) or **Pay at Counter** (`UNPAID`).
- **Officer Workstation (`/admin`)**: Upcoming Hybrid Queue Panel (`ONLINE` / `WALK_IN` badges, check-in status, payment status, Check-In / Mark Paid / Cancel actions), Online Booking Toggle + Daily Quota Cap + Arrival Buffer settings, and Online vs. Walk-In analytics.

## 2. Assumptions & Non-Functional Requirements
- **Privacy**: Citizen phone numbers are never emitted on public Socket.io rooms or public queue telemetry; public ticket lookups mask the phone number (`98******12`).
- **Security**: Payment verification is strictly server-side (HMAC-SHA256 for eSewa UAT) and idempotent (`unique transactionUuid`).
- **Real-Time Scale**: Designed for 100–500 tokens/day per department; personal waiting/arrival times recalculate live in the browser via Socket.io `queue:telemetry_updated` events.
- **Accurate FIFO**: `call-next` automatically skips `CANCELLED` tokens, and live waiting counts reflect active `WAITING` tokens.
- **Informational Services**: `Honorary Citizenship` (`isInformationalOnly: true`) routes citizens to staff inquiry rather than routine self-service booking.

## 3. Decision Log

| Decision | Chosen Option | Alternatives Considered | Why |
|---|---|---|---|
| Queue Model | Unified same-day FIFO (`ONLINE` + `WALK_IN`) | Time-slot calendar; separate token pools | Fair, simple, backward-compatible with existing DAO counters |
| Check-In & No-Show | Optional check-in + Officer Recall/Skip | Mandatory kiosk check-in; no check-in | Gives officers arrival visibility without blocking citizens |
| Citizen Identity | Name + Phone (no login), 1 active ticket/phone/day | Anonymous localStorage; CAPTCHA-gated | Low friction while preventing duplicate/spam bookings |
| Capacity Control | Online Booking Toggle + Daily Online Quota Cap | Toggle only | Protects walk-in office capacity during peak days |
| Payment Integration | Optional (Pay Online or Counter), eSewa UAT + Demo fallback, shown in Document Checklist | Required payment; mock-only; skip | Works out-of-the-box locally while supporting real Nepal eSewa sandbox |
| Architecture | Extended `Token` + Atomic Queue Engine + Separate `Payment` model | Separate `OnlineBooking` collection; token-only inline mock | Single source of truth with clean, idempotent payment ledger |

## 4. Final Architecture
- **Models**: Extended `Department` (`onlineBookingEnabled`, `dailyOnlineQuota`, `arrivalBufferMinutes`), extended `Token` (`source`, `dayKey`, `bookingCode`, `citizenName`, `citizenPhone`, `checkedIn`, `checkedInAt`, `estimatedWaitMinutesAtBooking`, `suggestedArrivalAt`, `paymentStatus`, `payableAmountNpr`, `paymentMethod`, `paymentRef`), new `Payment` model.
- **APIs**:
  - `POST /api/tokens/book-online`, `GET /api/tokens/lookup`, `POST /api/tokens/:id/check-in`, `POST /api/tokens/:id/cancel`, `GET /api/tokens/queue`
  - `POST /api/payments/initiate`, `POST /api/payments/verify-esewa`, `POST /api/payments/demo-complete`, `POST /api/payments/mark-counter-paid`
- **UI**: `DocumentChecklist.jsx` (Payment Methods strip + quick book CTA), `OnlineTicketCard.jsx` (booking form, live pass, lookup, eSewa/Demo modal), `HybridQueuePanel.jsx`, `CounterConsole.jsx`, `TerminalsManager.jsx`, `AnalyticsCharts.jsx`.
