import React, { useState, useEffect, useCallback } from 'react';
import {
  Ticket,
  Clock,
  CalendarClock,
  Users,
  CheckCircle2,
  Search,
  XCircle,
  Loader2,
  QrCode,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  User,
  Phone,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { openOfficialReceiptPage } from './OfficialReceiptPage.jsx';

const STORAGE_KEY = 'sqms_active_ticket_v1';
const RECEIPTS_STORAGE_KEY = 'sqms_checklist_receipts_v1';
const NID_PRE_ENROLLMENT_URL = 'https://enrollment.donidcr.gov.np/PreEnrollment/';

function formatLocalTime(iso, isNe) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(isNe ? 'ne-NP' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function formatArrivalTime(iso, isNe) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const timeStr = formatLocalTime(iso, isNe);
  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isSameDay) return timeStr;

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();

  if (isTomorrow) {
    return isNe ? `भोलि, ${timeStr}` : `Tomorrow, ${timeStr}`;
  }
  const dayStr = d.toLocaleDateString(isNe ? 'ne-NP' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
  return `${dayStr}, ${timeStr}`;
}

export default function OnlineTicketCard({
  selectors,
  service,
  category,
  activeDept,
  activeChecklist,
  onQueueUpdated,
  showToast
}) {
  const { L, tok, num, pick, isNe } = useLanguage();

  const [citizenName, setCitizenName] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [preferredTimeSlot, setPreferredTimeSlot] = useState('Next Available (Live Queue)');
  const [lookupInput, setLookupInput] = useState('');
  const [showLookup, setShowLookup] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Office hours: 9:00 AM – 4:00 PM
  const timeSlotOptions = [
    { value: 'Next Available (Live Queue)', label: L('Next Available (Live Queue)', 'तत्काल उपलब्ध (प्रत्यक्ष लाम)') },
    { value: '9:00 AM - 10:00 AM', label: L('9:00 AM – 10:00 AM', 'बिहान ९:०० – १०:००') },
    { value: '10:00 AM - 11:00 AM', label: L('10:00 AM – 11:00 AM', 'बिहान १०:०० – ११:००') },
    { value: '11:00 AM - 12:00 PM', label: L('11:00 AM – 12:00 PM', 'बिहान ११:०० – दिउँसो १२:००') },
    { value: '12:00 PM - 1:00 PM', label: L('12:00 PM – 1:00 PM', 'दिउँसो १२:०० – १:००') },
    { value: '1:00 PM - 2:00 PM', label: L('1:00 PM – 2:00 PM', 'दिउँसो १:०० – २:००') },
    { value: '2:00 PM - 3:00 PM', label: L('2:00 PM – 3:00 PM', 'दिउँसो २:०० – ३:००') },
    { value: '3:00 PM - 4:00 PM', label: L('3:00 PM – 4:00 PM', 'दिउँसो ३:०० – ४:००') }
  ];

  const [activeTicket, setActiveTicket] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return saved || null;
    } catch {
      return null;
    }
  });

  const [busy, setBusy] = useState(null);
  const [formError, setFormError] = useState('');

  const matchingPayment = (() => {
    if (!activeTicket) return null;
    try {
      const receipts = JSON.parse(localStorage.getItem(RECEIPTS_STORAGE_KEY) || '{}');
      const byCat = activeTicket.category ? receipts[activeTicket.category] : null;
      if (byCat && (!byCat.token?._id || byCat.token._id === activeTicket._id)) {
        return byCat;
      }
      const matched = Object.values(receipts).find(
        (r) =>
          (r?.token?._id && r.token._id === activeTicket._id) ||
          (activeTicket.paymentRef && r?.receiptId === activeTicket.paymentRef)
      );
      return matched || null;
    } catch {
      return null;
    }
  })();

  const persistTicket = useCallback((tk) => {
    setActiveTicket(tk);
    try {
      if (tk) localStorage.setItem(STORAGE_KEY, JSON.stringify(tk));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const refreshActiveTicket = useCallback(
    async (silent = true) => {
      if (!activeTicket?.bookingCode && !activeTicket?.tokenString) return;
      try {
        const q = activeTicket.bookingCode || activeTicket.tokenString;
        const res = await api.get(`/tokens/lookup?query=${encodeURIComponent(q)}`);
        if (res?.token) {
          persistTicket(res.token);
        }
      } catch (err) {
        if (!silent) showToast?.(err.message, 'error');
      }
    },
    [activeTicket?.bookingCode, activeTicket?.tokenString, persistTicket, showToast]
  );

  useEffect(() => {
    if (!activeTicket) return;
    if (activeDept?.code === activeTicket.departmentCode) {
      refreshActiveTicket(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDept?.serving, activeDept?.latest, activeDept?.openCounters, activeDept?.estimatedWaitMinutesPerPerson]);

  // Auto-refresh when an unchecked-in online ticket reaches its 2-hour expiration time
  useEffect(() => {
    if (
      !activeTicket ||
      activeTicket.status !== 'WAITING' ||
      activeTicket.checkedIn ||
      !activeTicket.expiresAt
    ) {
      return undefined;
    }
    const expiresMs = new Date(activeTicket.expiresAt).getTime();
    if (Number.isNaN(expiresMs)) return undefined;
    const delayMs = expiresMs - Date.now();
    if (delayMs <= 0) {
      refreshActiveTicket(true);
      return undefined;
    }
    const timer = setTimeout(() => {
      refreshActiveTicket(true);
    }, Math.min(delayMs + 1000, 2147483647));
    return () => clearTimeout(timer);
  }, [activeTicket, refreshActiveTicket]);

  const isInfoOnly = Boolean(activeChecklist?.isInformationalOnly);
  const isFirstNid = service === 'nid' && category === 'nid';
  const bookingOpen = activeDept?.onlineBookingEnabled !== false;
  const quotaCap = activeDept?.dailyOnlineQuota ?? 50;
  const quotaRemaining = activeDept?.onlineQuotaRemaining;
  const quotaExhausted = quotaCap > 0 && quotaRemaining === 0;

  const handleBookOnline = async (e) => {
    e.preventDefault();
    if (busy) return;
    setFormError('');
    setBusy('book');
    try {
      const res = await api.post('/tokens/book-online', {
        departmentCode: service,
        category,
        citizenName: citizenName.trim(),
        citizenPhone: citizenPhone.trim(),
        preferredTimeSlot
      });

      if (res?.queue) onQueueUpdated?.(res.queue);
      if (res?.token) {
        persistTicket(res.token);
        showToast?.(
          L(
            `Online Ticket ${res.token.tokenString} booked! Booking code: ${res.token.bookingCode}`,
            `अनलाइन टोकन ${res.token.tokenStringNe} बुक भयो! कोड: ${res.token.bookingCode}`
          )
        );
      }
    } catch (err) {
      if (err?.data?.existingToken) {
        persistTicket(err.data.existingToken);
        showToast?.(err.message, 'info');
      } else {
        setFormError(err.message || 'Booking failed');
      }
    } finally {
      setBusy(null);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupInput.trim() || busy) return;
    setBusy('lookup');
    setFormError('');
    try {
      const res = await api.get(`/tokens/lookup?query=${encodeURIComponent(lookupInput.trim())}`);
      if (res?.token) {
        persistTicket(res.token);
        setShowLookup(false);
        setLookupInput('');
        showToast?.(L(`Loaded Ticket ${res.token.tokenString}`, `टोकन ${res.token.tokenStringNe} लोड भयो`), 'info');
      }
    } catch (err) {
      setFormError(err.message || 'Ticket not found');
    } finally {
      setBusy(null);
    }
  };

  const handleCancelTicket = async () => {
    if (!activeTicket?._id || busy) return;
    setBusy('cancel');
    try {
      const res = await api.post(`/tokens/${activeTicket._id}/cancel`, {
        bookingCode: activeTicket.bookingCode
      });
      if (res?.queue) onQueueUpdated?.(res.queue);
      if (res?.token) persistTicket(res.token);
      showToast?.(L('Your online ticket has been cancelled.', 'तपाईंको अनलाइन टोकन रद्द गरियो।'), 'info');
    } catch (err) {
      showToast?.(err.message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleCopyCode = () => {
    if (!activeTicket?.bookingCode) return;
    navigator.clipboard?.writeText(activeTicket.bookingCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const isTerminalTicket =
    activeTicket && ['COMPLETED', 'SKIPPED', 'CANCELLED', 'EXPIRED'].includes(activeTicket.status);

  return (
    <div id="onlineBookingCard" className="card bg-base-100 border border-base-300/80 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)] overflow-visible">
      {/* Header */}
      <div className="relative px-4 sm:px-7 py-4 sm:py-5 rounded-t-2xl sm:rounded-t-3xl border-b border-base-300/70 bg-gradient-to-br from-primary/[0.07] via-base-100 to-base-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3.5 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <div className="size-10 sm:size-11 rounded-xl sm:rounded-2xl bg-primary text-primary-content grid place-items-center shadow-md shadow-primary/30 shrink-0">
            <Ticket className="size-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-[15px] sm:text-lg leading-tight text-base-content">
              {activeTicket
                ? L('Your Booked Ticket', 'तपाईंको बुक गरिएको टोकन')
                : L('Reserve Your Ticket Online', 'अनलाइन टोकन बुक गर्नुहोस्')}
            </h3>
            <p className="text-xs text-base-content/60 mt-0.5 leading-snug">
              {activeTicket
                ? L('Live queue status and suggested arrival time.', 'प्रत्यक्ष लाम स्थिति र कार्यालय पुग्ने समय।')
                : L('Skip the queue — arrive just in time for your turn.', 'लाइनमा नबसी आफ्नो पालोमा मात्र आउनुहोस्।')}
            </p>
          </div>
        </div>

        <div className="flex w-full sm:w-auto items-stretch gap-2 sm:gap-2.5">
          {!activeTicket && quotaCap > 0 && (
            <div
              className={`flex flex-1 sm:flex-none items-center gap-2.5 sm:gap-3 h-11 sm:h-12 rounded-xl border px-2.5 sm:px-3.5 sm:min-w-[190px] min-w-0 backdrop-blur ${
                quotaExhausted
                  ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-300'
                  : 'bg-base-200/60 border-base-300 text-base-content'
              }`}
            >
              <div className={`size-7 sm:size-8 rounded-lg grid place-items-center shrink-0 ${quotaExhausted ? 'bg-red-500/15' : 'bg-primary/15 text-primary'}`}>
                <Users className="size-3.5 sm:size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2 leading-none">
                  <span className="text-[10px] font-semibold uppercase tracking-wider opacity-60 truncate">
                    {L('Today’s slots', 'आजको कोटा')}
                  </span>
                  <span className="text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap shrink-0">
                    {isNe ? num(quotaRemaining ?? quotaCap) : (quotaRemaining ?? quotaCap)}
                    <span className="text-[10px] sm:text-[11px] font-medium opacity-50"> / {isNe ? num(quotaCap) : quotaCap}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-base-content/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${quotaExhausted ? 'bg-red-500' : 'bg-gradient-to-r from-primary to-primary/60'}`}
                    style={{ width: `${Math.max(0, Math.min(100, ((quotaRemaining ?? quotaCap) / quotaCap) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowLookup((v) => !v)}
            aria-expanded={showLookup}
            className={`btn h-11 sm:h-12 px-3 sm:px-4 rounded-xl text-xs font-semibold gap-1.5 sm:gap-2 border transition-all shrink-0 ${
              showLookup
                ? 'bg-primary/10 border-primary/40 text-primary'
                : 'bg-base-200/60 hover:bg-primary/10 hover:border-primary/40 hover:text-primary border-base-300'
            }`}
          >
            <Search className="size-4 shrink-0" />
            <span>
              <span className="sm:hidden">{L('Track', 'खोज्नुहोस्')}</span>
              <span className="hidden sm:inline">{L('Track Existing Ticket', 'टोकन खोज्नुहोस्')}</span>
            </span>
          </button>
        </div>
      </div>

      {/* Office / Service / Category selectors merged into the booking card (hidden once booked) */}
      {selectors && !activeTicket && (
        <div className="relative z-20 px-4 sm:px-7 py-3.5 sm:py-5 border-b border-base-300/70 bg-base-200/40">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 items-end">{selectors}</div>
        </div>
      )}

      <div className="p-4 sm:p-7 space-y-4">
        {/* Ticket Lookup Drawer */}
        {showLookup && (
          <form
            onSubmit={handleLookup}
            className="animate-dropdown-in relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-base-200/40 to-base-100 p-3.5 sm:p-5 space-y-3.5"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="size-9 sm:size-10 rounded-xl bg-primary/15 text-primary grid place-items-center shrink-0">
                  <Search className="size-4 sm:size-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-base-content leading-tight">
                    {L('Find your ticket', 'आफ्नो टोकन खोज्नुहोस्')}
                  </h4>
                  <p className="text-[11px] text-base-content/60 mt-0.5 leading-snug">
                    {L('Check live status, wait time and arrival time.', 'प्रत्यक्ष अवस्था, प्रतीक्षा र आउने समय हेर्नुहोस्।')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLookup(false)}
                aria-label={L('Close', 'बन्द गर्नुहोस्')}
                className="btn btn-ghost btn-sm btn-circle text-base-content/60 shrink-0"
              >
                <XCircle className="size-5" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex items-center gap-2.5 h-12 px-3.5 flex-1 bg-base-100 border border-base-300 rounded-xl focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 transition">
                <Ticket className="size-4 text-base-content/45 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder={L('Booking code, token or mobile number', 'बुकिङ कोड, टोकन वा मोबाइल नम्बर')}
                  className="w-full min-w-0 bg-transparent text-base sm:text-sm placeholder:text-base-content/35 focus:outline-none"
                />
                {lookupInput && (
                  <button
                    type="button"
                    onClick={() => setLookupInput('')}
                    aria-label={L('Clear', 'हटाउनुहोस्')}
                    className="p-1 -mr-1 text-base-content/40 hover:text-base-content cursor-pointer shrink-0"
                  >
                    <XCircle className="size-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={busy === 'lookup' || !lookupInput.trim()}
                className="btn h-12 px-6 btn-primary rounded-xl font-bold text-sm gap-2 shadow-lg shadow-primary/25 active:scale-[0.98] transition-all w-full sm:w-auto"
              >
                {busy === 'lookup' ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                <span>{L('Find My Ticket', 'खोज्नुहोस्')}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] text-base-content/60">
              <span className="font-semibold">{L('Try:', 'उदाहरण:')}</span>
              {['SQM-1234', 'C-048', '98XXXXXXXX'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setLookupInput(ex)}
                  className="px-2.5 py-1.5 rounded-lg border border-base-300 bg-base-100 font-mono hover:border-primary/50 hover:text-primary transition cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </form>
        )}
        {formError && (
          <div className="alert alert-error alert-soft rounded-xl py-2.5 px-3.5 text-xs flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Active Ticket Pass View */}
        {activeTicket ? (
          <div className="rounded-2xl border border-primary/25 bg-primary/[0.03] dark:bg-primary/10 p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-xs bg-primary text-primary-content font-bold py-2 px-2">
                    {L('ONLINE PASS', 'अनलाइन पास')}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 font-mono text-xs font-bold text-base-content/75 hover:text-primary cursor-pointer"
                  >
                    <span>{activeTicket.bookingCode}</span>
                    {copiedCode ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3 opacity-55" />}
                  </button>
                  <span
                    className={`badge badge-xs font-bold py-2 px-2 ${
                      activeTicket.status === 'SERVING' || activeTicket.status === 'RECALLED'
                        ? 'badge-success text-white'
                        : activeTicket.status === 'CANCELLED' || activeTicket.status === 'SKIPPED'
                        ? 'badge-error text-white'
                        : activeTicket.status === 'EXPIRED'
                        ? 'badge-warning text-warning-content'
                        : activeTicket.status === 'COMPLETED'
                        ? 'badge-neutral'
                        : 'badge-info text-white'
                    }`}
                  >
                    {activeTicket.status}
                  </span>
                  {activeTicket.checkedIn && (
                    <span className="badge badge-xs bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-semibold py-2 px-2">
                      {L('Arrived at Office', 'कार्यालयमा उपस्थित')}
                    </span>
                  )}
                  {(activeTicket.paymentStatus === 'PAID' || matchingPayment?.receiptId) && (
                    <span className="badge badge-xs bg-emerald-600 text-white border-0 font-bold py-2 px-2">
                      {L('PAID', 'भुक्तानी सम्पन्न')}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl sm:text-4xl font-black text-primary tabular-nums">
                    {tok(activeTicket.tokenString)}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-base-content/75">
                    {activeTicket.citizenName} {activeTicket.citizenPhoneMasked ? `· ${activeTicket.citizenPhoneMasked}` : ''}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-base-content/65 font-medium">
                  <span>
                    {L('Booked for:', 'बुक समय:')}{' '}
                    <strong className="text-base-content/90 tabular-nums">
                      {formatArrivalTime(activeTicket.bookedAt || activeTicket.suggestedArrivalAt || activeTicket.issuedAt, isNe)}
                    </strong>
                  </span>
                  {activeTicket.issuedAt && (
                    <>
                      <span>·</span>
                      <span>
                        {L('Booked at:', 'बुक गरिएको समय:')}{' '}
                        <strong className="text-base-content/80 tabular-nums">{formatLocalTime(activeTicket.issuedAt, isNe)}</strong>
                      </span>
                    </>
                  )}
                  {activeTicket.status === 'WAITING' && !activeTicket.checkedIn && activeTicket.expiresAt && (
                    <>
                      <span>·</span>
                      <span className="text-amber-700 dark:text-amber-300">
                        {L('Expires at:', 'म्याद समाप्ति:')}{' '}
                        <strong className="tabular-nums">{formatArrivalTime(activeTicket.expiresAt, isNe)}</strong>
                      </span>
                    </>
                  )}
                  {activeTicket.preferredTimeSlot && (
                    <>
                      <span>·</span>
                      <span>
                        {L('Preferred Slot:', 'छनोट समय:')}{' '}
                        <strong className="text-primary">{activeTicket.preferredTimeSlot}</strong>
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => refreshActiveTicket(false)}
                  title={L('Refresh ETA', 'समय ताजा गर्नुहोस्')}
                  className="btn btn-xs h-9 sm:h-8 px-3 bg-base-100 border border-base-300 rounded-lg gap-1.5 text-xs flex-1 sm:flex-none"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{L('Refresh', 'ताजा')}</span>
                </button>
                {isTerminalTicket && (
                  <button
                    type="button"
                    onClick={() => persistTicket(null)}
                    className="btn btn-xs h-9 sm:h-8 px-3 btn-primary rounded-lg text-xs font-semibold flex-1 sm:flex-none"
                  >
                    {L('Book New Ticket', 'नयाँ टोकन बुक')}
                  </button>
                )}
              </div>
            </div>

            {/* Expired Ticket Notice */}
            {activeTicket.status === 'EXPIRED' && (
              <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-700/70 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  {L(
                    'This online ticket expired 2 hours after the booked time because it was not checked in at the office. Please book a new ticket.',
                    'कार्यालयमा उपस्थिति दर्ता नभएकोले यो अनलाइन टोकन बुक समयको २ घण्टापछि म्याद समाप्त भयो। कृपया नयाँ टोकन बुक गर्नुहोस्।'
                  )}
                </span>
              </div>
            )}

            {/* Live Waiting & Arrival Time Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <div className="p-3 sm:p-3.5 rounded-xl bg-base-100 border border-base-300/80">
                <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold uppercase text-base-content/60">
                  <Users className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{L('People Ahead', 'तपाईं अगाडि')}</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-base-content mt-1 tabular-nums">
                  {activeTicket.status === 'SERVING' || activeTicket.status === 'RECALLED'
                    ? L('Your Turn Now!', 'तपाईंको पालो!')
                    : activeTicket.peopleAhead != null
                    ? isNe
                      ? `${num(activeTicket.peopleAhead)} जना`
                      : `${activeTicket.peopleAhead}`
                    : '—'}
                </div>
              </div>

              <div className="p-3 sm:p-3.5 rounded-xl bg-base-100 border border-base-300/80">
                <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold uppercase text-base-content/60">
                  <Clock className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{L('Est. Waiting Time', 'अनुमानित प्रतीक्षा')}</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-base-content mt-1 tabular-nums">
                  {activeTicket.estimatedWaitMinutes == null
                    ? L('Paused', 'स्थगित')
                    : activeTicket.estimatedWaitMinutes === 0
                    ? L('Now', 'अहिले')
                    : isNe
                    ? `${num(activeTicket.estimatedWaitMinutes)} मिनेट`
                    : `${activeTicket.estimatedWaitMinutes} mins`}
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 p-3 sm:p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-300/70 dark:border-emerald-800">
                <div className="flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  <CalendarClock className="size-3.5 shrink-0" />
                  <span>{L('Suggested Arrival Time', 'कार्यालय पुग्ने समय')}</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-emerald-900 dark:text-emerald-200 mt-1 tabular-nums">
                  {formatArrivalTime(activeTicket.suggestedArrivalAt, isNe)}
                </div>
                {activeTicket.estimatedTurnAt && (
                  <div className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                    {L(
                      `Est. turn: ${formatArrivalTime(activeTicket.estimatedTurnAt, false)} (${activeTicket.arrivalBufferMinutes ?? 10}m buffer)`,
                      `अनुमानित पालो: ${formatArrivalTime(activeTicket.estimatedTurnAt, true)}`
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Ticket Actions */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  openOfficialReceiptPage({
                    ticket: activeTicket,
                    payment: matchingPayment,
                    categoryTitle:
                      activeTicket?.category === category ? activeChecklist?.categoryTitle : undefined,
                    departmentCode: activeTicket?.departmentCode || service
                  })
                }
                className="btn btn-sm h-11 sm:h-9 px-3.5 bg-base-100 hover:bg-base-200 border border-base-300 rounded-xl font-semibold text-xs gap-1.5 w-full sm:w-auto"
              >
                <QrCode className="size-3.5" />
                <span>
                  {activeTicket.paymentStatus === 'PAID' || matchingPayment?.receiptId
                    ? L('View Official Receipt (QR)', 'आधिकारिक रसिद (QR)')
                    : L('Official Pass & Receipt (QR)', 'आधिकारिक पास र रसिद (QR)')}
                </span>
              </button>

              {activeTicket.status === 'WAITING' && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleCancelTicket}
                  className="btn btn-sm h-11 sm:h-9 px-3.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-700 dark:text-red-300 rounded-xl font-semibold text-xs gap-1.5 w-full sm:w-auto sm:ml-auto"
                >
                  {busy === 'cancel' ? <Loader2 className="size-3.5 animate-spin" /> : <XCircle className="size-3.5" />}
                  <span>{L('Cancel Ticket', 'टोकन रद्द')}</span>
                </button>
              )}
            </div>
          </div>
        ) : isInfoOnly ? (
          <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-950 dark:text-blue-200">
            {L(
              'Honorary citizenship is a special government-level process and is not booked through the routine counter queue. Please submit a Public Inquiry under Support & Notices.',
              'मानार्थ नागरिकता विशेष सरकारी प्रक्रिया हो र नियमित काउन्टर टोकनबाट बुक हुँदैन। कृपया सूचना र सोधपुछ पृष्ठ प्रयोग गर्नुहोस्।'
            )}
          </div>
        ) : isFirstNid ? (
          <div className="rounded-2xl border border-primary/25 bg-primary/[0.04] dark:bg-primary/10 p-4 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-primary/15 text-primary grid place-items-center shrink-0">
                <CalendarClock className="size-5" />
              </div>
              <div className="min-w-0 space-y-1">
                <h4 className="font-bold text-sm sm:text-base text-base-content leading-snug">
                  {L(
                    'Pre-Enrollment Required via Official DONIDCR Portal',
                    'आधिकारिक DONIDCR पोर्टलमार्फत पूर्व-दर्ता अनिवार्य'
                  )}
                </h4>
                <p className="text-xs sm:text-sm text-base-content/75 leading-relaxed">
                  {L(
                    'Applicants for First-Time National Identity Card (NID) Enrollment are required to complete the official DONIDCR Pre-Enrollment application prior to visiting the District Administration Office. As the appointment date and time are scheduled directly within the pre-enrollment form, separate online token reservation through this portal is not required.',
                    'पहिलो पटक राष्ट्रिय परिचयपत्र (NID) दर्ताका लागि आवेदकहरूले जिल्ला प्रशासन कार्यालयमा उपस्थित हुनुअगावै आधिकारिक DONIDCR पूर्व-दर्ता फारम भर्नुपर्नेछ। उक्त फारममार्फत नै कार्यालय उपस्थित हुने मिति र समय तय हुने भएकाले यस पोर्टलबाट छुट्टै अनलाइन टोकन बुकिङ आवश्यक पर्दैन।'
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-primary/15">
              <span className="text-[11px] sm:text-xs text-base-content/60">
                {L(
                  'Please present the printed pre-enrollment confirmation slip together with your original Nepali citizenship certificate at the counter.',
                  'कृपया काउन्टरमा प्रिन्ट गरिएको पूर्व-दर्ता स्लिप तथा मूल नेपाली नागरिकता प्रमाणपत्र पेश गर्नुहोला।'
                )}
              </span>
              <a
                href={NID_PRE_ENROLLMENT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn h-11 sm:h-12 px-5 btn-primary rounded-xl font-bold text-xs sm:text-sm gap-2 shadow-md shadow-primary/25 w-full sm:w-auto shrink-0"
              >
                <span>{L('Proceed to DONIDCR Pre-Enrollment', 'DONIDCR पूर्व-दर्ता पोर्टलमा जानुहोस्')}</span>
                <ExternalLink className="size-4 shrink-0" />
              </a>
            </div>
          </div>
        ) : !bookingOpen ? (
          <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800 text-xs sm:text-sm text-amber-950 dark:text-amber-200">
            {L(
              'Online ticket booking is temporarily paused by DAO officers for this division. Walk-in tokens are still being issued at the office counter.',
              'यस शाखाको अनलाइन टोकन बुकिङ अस्थायी रूपमा स्थगित छ। कार्यालय काउन्टरबाट वाक-इन टोकन अझै जारी भइरहेको छ।'
            )}
          </div>
        ) : quotaExhausted ? (
          <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/70 dark:border-amber-800 text-xs sm:text-sm text-amber-950 dark:text-amber-200">
            {L(
              `Today's online booking quota (${quotaCap} tickets) is full. Please visit the office counter for a walk-in token.`,
              `आजको अनलाइन बुकिङ कोटा (${num(quotaCap)} टोकन) पूरा भइसकेको छ। कृपया कार्यालय काउन्टरबाट वाक-इन टोकन लिनुहोस्।`
            )}
          </div>
        ) : (
          /* Clean Single-Card Booking Form */
          <form onSubmit={handleBookOnline} className="space-y-5 sm:space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label htmlFor="ot-name" className="flex items-center gap-2 text-xs font-semibold text-base-content/80 mb-2">
                  <span className="size-5 rounded-full bg-primary/10 text-primary grid place-items-center text-[10px] font-bold">1</span>
                  {L('Full Name', 'पूरा नाम')}
                </label>
                <div className="flex items-center gap-2.5 h-12 px-3.5 bg-base-100 border border-base-300 rounded-xl focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 transition">
                  <User className="size-4 text-base-content/45 shrink-0" />
                  <input
                    id="ot-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={citizenName}
                    onChange={(e) => setCitizenName(e.target.value)}
                    placeholder={L('e.g. Sita Gurung', 'उदा. सीता गुरुङ')}
                    className="w-full min-w-0 bg-transparent text-base sm:text-sm placeholder:text-base-content/35 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ot-phone" className="flex items-center gap-2 text-xs font-semibold text-base-content/80 mb-2">
                  <span className="size-5 rounded-full bg-primary/10 text-primary grid place-items-center text-[10px] font-bold">2</span>
                  {L('Nepal Mobile Number', 'नेपाल मोबाइल नम्बर')}
                </label>
                <div className="flex items-center gap-2.5 h-12 px-3.5 bg-base-100 border border-base-300 rounded-xl focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15 transition">
                  <Phone className="size-4 text-base-content/45 shrink-0" />
                  <span className="text-sm font-semibold text-base-content/65 pr-2.5 border-r border-base-300 shrink-0 select-none">+977</span>
                  <input
                    id="ot-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    required
                    maxLength={10}
                    value={citizenPhone}
                    onChange={(e) => setCitizenPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="98XXXXXXXX"
                    className="w-full min-w-0 bg-transparent text-base sm:text-sm tabular-nums tracking-wide placeholder:text-base-content/35 focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-base-content/50 mt-1.5">
                  {L('We’ll use this to find your ticket later.', 'टोकन खोज्न यो नम्बर प्रयोग हुन्छ।')}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-base-content/80 mb-2">
                <span className="size-5 rounded-full bg-primary/10 text-primary grid place-items-center text-[10px] font-bold">3</span>
                {L('Preferred Time', 'मनपर्ने समय')}
              </div>
              <div role="radiogroup" aria-label={L('Preferred Booking Time', 'मनपर्ने बुकिङ समय')} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-2.5">
                {timeSlotOptions.map((opt, i) => {
                  const selected = preferredTimeSlot === opt.value;
                  const isLive = i === 0;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPreferredTimeSlot(opt.value)}
                      className={`relative text-left rounded-xl border px-3 sm:px-3.5 py-2.5 min-h-12 text-[11.5px] sm:text-xs font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isLive ? 'col-span-2 sm:col-span-1' : ''
                      } ${
                        selected
                          ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/20 shadow-sm'
                          : 'border-base-300 bg-base-100 text-base-content/75 hover:border-primary/50 hover:bg-base-200/60'
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          {isLive ? <Clock className="size-3.5 shrink-0" /> : null}
                          <span className="leading-snug">{opt.label}</span>
                        </span>
                        {isLive && <span className="block text-[10px] font-medium opacity-60 mt-0.5">{L('Recommended', 'सिफारिस गरिएको')}</span>}
                      </span>
                      {selected && <CheckCircle2 className="size-4 text-primary shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl bg-base-200/50 border border-base-300/70 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2 text-xs text-base-content/70 min-w-0">
                <div className="flex items-start sm:items-center gap-2">
                  <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                  <span className="break-words">
                    {L('Service:', 'सेवा:')}{' '}
                    <strong className="text-base-content">{pick(activeChecklist?.categoryTitle) || category}</strong>
                  </span>
                </div>
                <div className="flex items-start sm:items-center gap-2">
                  <Clock className="size-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                  <span className="leading-snug">
                    {activeDept?.estimatedWaitMinutes != null
                      ? L(
                          `Est. wait ~${activeDept.estimatedWaitMinutes} mins · arrive ${activeDept.arrivalBufferMinutes ?? 10} mins early`,
                          `अनुमानित प्रतीक्षा ~${num(activeDept.estimatedWaitMinutes)} मिनेट`
                        )
                      : L('Counters currently paused', 'काउन्टर हाल बन्द')}
                  </span>
                </div>
                <div className="flex items-start sm:items-center gap-2 text-[11px] text-amber-700 dark:text-amber-300">
                  <AlertCircle className="size-3.5 shrink-0 mt-0.5 sm:mt-0" />
                  <span className="leading-snug">
                    {L(
                      'Online tickets expire 2 hours after the booked time if not checked in at the office. Office hours: 9:00 AM – 4:00 PM.',
                      'कार्यालयमा उपस्थिति दर्ता नभएमा अनलाइन टोकन बुक समयको २ घण्टापछि स्वतः म्याद समाप्त हुन्छ। कार्यालय समय: बिहान ९:०० – दिउँसो ४:००।'
                    )}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy !== null}
                className="btn h-12 px-7 btn-primary rounded-xl font-bold text-sm gap-2 shadow-lg shadow-primary/30 hover:shadow-xl hover:-translate-y-0.5 active:scale-[0.98] transition-all w-full sm:w-auto shrink-0"
              >
                {busy === 'book' ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                <span>{L('Reserve Online Ticket', 'अनलाइन टोकन बुक गर्नुहोस्')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}