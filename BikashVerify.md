# BikashVerify — Re-Verification & Remaining Polish Items

> **Re-verified after commit `703aa37` ("enhance token management and department access controls")**  
> **Status:** All **22 / 22** major issues from the initial audit have been **FIXED** ✅  
> Below are the remaining small edge cases and polish items to check before final submission.

---

## Remaining Items to Fix (Minor / Polish)

### 1. Stale `department` Race on Admin Login
- **Where:** `client/src/App.jsx` (L597, L163–L171)
- **Problem:** `<AdminLoginModal onLoginSuccess={() => loadAdminData(department)} />` runs in the render closure before `setDepartment('nid')` commits. When logging into **NID**, it fires an extra `loadAdminData('citizenship')` call right before the `useEffect` fires `loadAdminData('nid')`, creating a race condition (and a `403` for non-supervisor NID officers).
- **Possible Fix:** Remove the `onLoginSuccess` callback prop (the `useEffect([isAuthenticated, department, loadAdminData])` at L163 already triggers automatically on login), or pass the returned `user.department` from `AdminLoginModal` (`onLoginSuccess={(u) => loadAdminData(u.department)}`).

### 2. NID Seeded Token Timestamps Exceed the 3:00 PM Cutoff
- **Where:** `server/seed/seedData.js` (L622, L653–L672)
- **Problem:** Sample NID tokens `N-041` (`15:08`), `N-042` (`15:10`), and `N-043`–`N-047` (`15:15`–`15:31`) are seeded with `issuedAt` times **after 3:00 PM**, contradicting the NID notice and chatbot statement that NID enrolment closes at `3:00 PM`.
- **Possible Fix:** Shift the `nidSchedule` and waiting NID token timestamps earlier (e.g., `10:00 AM`–`2:45 PM`) so they align with the `3:00 PM` enrolment cutoff.

### 3. Hardcoded `"By Descent & NID — Free (NPR 0)"` in Chatbot Fee Summary
- **Where:** `client/src/components/citizen/AIChatbotModal.jsx` (L171–L181)
- **Problem:** The fee handler reads live `feeNpr` from `checklists` for `duplicate`, `naturalized`, and `nrn`, but still hardcodes `"By Descent & NID — Free (NPR 0)"` in the summary line—so if a supervisor edits those fees in `RequirementEditor`, the chatbot summary will contradict the Charter.
- **Possible Fix:** Read `checklists.bydescent?.feeNpr ?? 0` and `checklists.nid?.feeNpr ?? 0` dynamically and format them with the same helper (`fee === 0 ? 'Free (NPR 0)' : 'NPR ' + fee`).

### 4. "Download Recommendation Form" Label Shown for NID
- **Where:** `client/src/components/citizen/DocumentChecklist.jsx` (L55–L71, L81, L196)
- **Problem:** Even when **National Identity Card (NID)** is selected, the button says `"Download Recommendation Form"` (`वडा सिफारिस फारम डाउनलोड गर्नुहोस्`), the toast says `"Ward Recommendation Template downloaded."`, and the `.txt` file includes `"Ward Chairperson Signature & Official Seal"`, even though NID only requires the pre-enrolment card and original citizenship (no ward recommendation).
- **Possible Fix:** When `activeChecklistKey === 'nid'`, label the button `"Download NID Checklist"` (`एनआईडी जाँचसूची डाउनलोड गर्नुहोस्`) and omit the Ward Chairperson signature lines from the generated `.txt`.

### 5. Analytics Efficiency Badge Always Green Even When `'—'`
- **Where:** `client/src/components/admin/AnalyticsCharts.jsx` (L151–L155)
- **Problem:** The counter efficiency badge always renders with `badge-success` (green), even when `c.efficiency` is `'—'` (no tokens handled yet today).
- **Possible Fix:** Use `badge-ghost` (neutral) when `!c.efficiency || c.efficiency === '—'`, and `badge-success` / `badge-warning` based on the percentage when data exists.

### 6. `TerminalsManager` Primary Counter Doesn't Read `user?.desk`
- **Where:** `client/src/components/admin/TerminalsManager.jsx` (L15)
- **Problem:** `const primaryCounter = isNid ? 4 : 1;` ignores `user?.desk`, unlike `CounterConsole.jsx` (L35–L41) which respects the logged-in officer's assigned desk.
- **Possible Fix:** Use `useAuth()` and mirror `CounterConsole.jsx`'s `primaryCounter` resolution (`user?.department === department && user?.desk ? user.desk : (isNid ? 4 : 1)`).

### 7. Minor Bilingual / Text Polish in `A11yDrawer` & `Header`
- **Where:** `client/src/components/common/A11yDrawer.jsx` (L479, L625, L784), `client/src/components/common/Header.jsx` (L127, L151)
- **Problem:**
  - `A11yDrawer.jsx` L479 has lowercase `"english language"` (should be `"English language"`).
  - `A11yDrawer.jsx` L625 (CVD short explanation) and L784 (Accessibility Note box) remain in English when Nepali mode is active.
  - `Header.jsx` L127 & L151 keep the small avatar indicator dot hardcoded green (`bg-emerald-400` / `bg-emerald-500`) even when `connected` is `false` (while the Status pill at L217 correctly switches to amber).
- **Possible Fix:** Capitalize `"English"`, add Nepali translations for L625 and L784, and tie the avatar dot color in `Header.jsx` to `connected`.

### 8. Input Validation & Role-Aware Button UX (Small Hardening)
- **Where:** `server/routes/queryRoutes.js` (L74), `client/src/components/admin/NoticePublisher.jsx` (L275–L282), `client/src/components/admin/RequirementEditor.jsx` (L106–L126)
- **Problem:**
  - `POST /api/queries` does not validate `departmentCode` against `['citizenship', 'nid']` (an arbitrary string could be stored).
  - If a non-supervisor `OFFICER` account is added later, `NoticePublisher.jsx` still renders the Delete icon on `targetDepartment === 'all'` notices and `RequirementEditor.jsx` still renders the Edit button (backend safely returns `403`, but hiding/disabling them in UI is cleaner).
- **Possible Fix:** Validate `const departmentCode = req.body.departmentCode === 'nid' || req.body.department === 'nid' ? 'nid' : 'citizenship';` in `queryRoutes.js`, and gate supervisor-only buttons in `NoticePublisher.jsx` / `RequirementEditor.jsx` using `user?.role === 'SUPERVISOR'`.

### 9. Clean Up Before Final Submission
- Delete `BikashVerify.md` once all checks are complete so internal audit notes aren't left in the final repository.

---

## Previously Reported Issues — All Verified Fixed in `703aa37` ✅

| # | Original Issue | Status |
|---|---|---|
| 1.1 | Hardcoded analytics, chart & counter efficiency | ✅ Fixed (`Token.aggregate` in `statsRoutes.js`, seeded daily tokens, live `AnalyticsCharts.jsx`) |
| 1.2 | Contradictory `SERVED TODAY` & clearance rate in `CounterConsole` | ✅ Fixed (reads live `statsData`) |
| 1.3 | Contradictory `"Approx. 12-15 mins per token"` in `LiveQueueCard` | ✅ Fixed (uses `estimatedWaitMinutesPerPerson` + open counters) |
| 1.4 | Static green "Live" badges & fake fallback tokens | ✅ Fixed (wired to `SocketContext.connected`, skeletons & `—` states) |
| 1.5 | Hardcoded checklist revision dates (`2082-04-20` / `2082-04-12`) | ✅ Fixed (formats `activeChecklist.updatedAt`) |
| 1.6 | Hardcoded officer profile metadata in `Header` | ✅ Fixed (reads `user` fields + bilingual `pick(user.name)`) |
| 2.1 | Published announcements hidden on Citizen Portal & unfiltered admin table | ✅ Fixed (dedicated Citizen circulars card + filtered `NoticePublisher`) |
| 2.2 | AI Chatbot chip regex misfires, ignored `activeDept` & missing ticket ID | ✅ Fixed (all 9 chips verified, live telemetry & fees, shows `DAO-XXXX`) |
| 2.3 | Misleading A11y descriptions (Low BW, CVD matrices, A11y mode) & dead code | ✅ Fixed (skips `<img>` in Low BW, Daltonization matrices, wired Dyslexia & Voice) |
| 2.4 | "Now Calling" always showed first open counter | ✅ Fixed (`lastCalledCounter` / `lastCalledRoom` tracked & displayed) |
| 2.5 | `PORTAL & CHATBOT` KPI mismatch & unfiltered public inquiries | ✅ Fixed (`AI CHAT ESCALATIONS` label + `/api/queries/public` filtering) |
| 2.6 | Manual crowd override couldn't return to automatic | ✅ Fixed (`Auto` button + `isCrowdManualOverride: false` support) |
| 2.7 | Desk settings didn't sync status & overwrote Nepali text | ✅ Fixed (syncs primary counter status + separate EN/NE inputs) |
| 3.1 | CAPTCHA bypassable & unbounded memory store | ✅ Fixed (strict server-side one-time validation + 5-min TTL purge) |
| 3.2 | Missing role/division authorization & `/auth/me` desk/room mismatch | ✅ Fixed (`requireRole`, `requireDepartmentAccess`, `resolveWorkstation`) |
| 3.3 | Socket.io rooms unused & leaked admin events | ✅ Fixed (JWT socket handshake + scoped `io.to(...)` room emits) |
| 3.4 | `GET /api/queries` public & exposed `contactNumber`/`ai_chat` | ✅ Fixed (split `/public`, `/track/:ticketId`, and protected `/`) |
| 3.5 | `CLIENT_ORIGIN` env var ignored | ✅ Fixed (parsed & applied to Express and Socket.io CORS) |
| 3.6 | Audit log misclassification, static dispatch no. & fallback time | ✅ Fixed (full 14-action enum, dynamic badges, auto `dispatchNo`, `—` fallback) |
| 3.7 | Token lifecycle edge cases (`RECALLED`, `waitTimeSeconds`, 0 counters, ticket collisions) | ✅ Fixed (all resolved in `tokenRoutes.js`, `departmentRoutes.js`, `queryRoutes.js`) |
| 4.1 | Conflicting office hours & helpline phone numbers | ✅ Fixed (centralized in `client/src/assets/officeInfo.js`) |
| 4.2–4.5 | Outdated `docs/API.md`, unwired `README.md` features, architecture drift & seed mismatch | ✅ Fixed (all UI controls wired, all docs updated, seed aligned) |
