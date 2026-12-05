import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Globe,
  Building2,
  MapPinCheck,
  Wallet,
  XCircle,
  Loader2,
  RefreshCw,
  Clock,
  Search
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

function formatTime(iso, isNe) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const timeStr = d.toLocaleTimeString(isNe ? 'ne-NP' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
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
    month: 'short',
    day: 'numeric'
  });
  return `${dayStr}, ${timeStr}`;
}

export default function HybridQueuePanel({
  department,
  refreshSignal,
  onQueueUpdated,
  onStatsRefresh,
  showToast
}) {
  const { L, tok, num, isNe } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState('ALL'); // ALL | ONLINE | WALKIN | UNPAID
  const [searchQuery, setSearchQuery] = useState('');

  const loadQueue = useCallback(async () => {
    try {
      const res = await api.get(`/tokens/queue?department=${department}`);
      setData(res);
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [department]);

  useEffect(() => {
    setLoading(true);
    loadQueue();
  }, [loadQueue, refreshSignal]);

  const handleCheckIn = async (tokenObj) => {
    if (busyId) return;
    setBusyId(`ci-${tokenObj._id}`);
    try {
      await api.post(`/tokens/${tokenObj._id}/check-in`, {});
      await loadQueue();
      showToast?.(L(`Marked ${tokenObj.tokenString} as Arrived`, `${tokenObj.tokenStringNe} उपस्थित चिन्हित गरियो`));
    } catch (err) {
      showToast?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkPaid = async (tokenObj) => {
    if (busyId) return;
    setBusyId(`pay-${tokenObj._id}`);
    try {
      await api.post('/payments/mark-counter-paid', {
        tokenId: tokenObj._id,
        departmentCode: department
      });
      await loadQueue();
      onStatsRefresh?.();
      showToast?.(L(`Marked ${tokenObj.tokenString} as Paid at Counter`, `${tokenObj.tokenStringNe} काउन्टर भुक्तानी सम्पन्न`));
    } catch (err) {
      showToast?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (tokenObj) => {
    if (busyId) return;
    setBusyId(`cancel-${tokenObj._id}`);
    try {
      const res = await api.post(`/tokens/${tokenObj._id}/cancel`, {});
      if (res?.queue) onQueueUpdated?.(res.queue);
      await loadQueue();
      onStatsRefresh?.();
      showToast?.(L(`Cancelled token ${tokenObj.tokenString}`, `टोकन ${tokenObj.tokenStringNe} रद्द गरियो`), 'info');
    } catch (err) {
      showToast?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const waitingTokens = data?.waitingTokens || [];
  const servingToken = data?.servingToken || null;
  const onlineWaiting = waitingTokens.filter((t) => t.source === 'ONLINE').length;
  const walkInWaiting = waitingTokens.length - onlineWaiting;
  const unpaidWaiting = waitingTokens.filter(
    (t) => t.paymentStatus === 'UNPAID' || t.paymentStatus === 'PENDING'
  ).length;
  const quotaCap = data?.queue?.dailyOnlineQuota ?? 50;
  const onlineBookedToday = data?.queue?.onlineBookedToday ?? 0;

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return waitingTokens.filter((t) => {
      if (filter === 'ONLINE' && t.source !== 'ONLINE') return false;
      if (filter === 'WALKIN' && t.source === 'ONLINE') return false;
      if (filter === 'UNPAID' && t.paymentStatus !== 'UNPAID' && t.paymentStatus !== 'PENDING') {
        return false;
      }
      if (!q) return true;
      return (
        String(t.tokenString || '').toLowerCase().includes(q) ||
        String(t.bookingCode || '').toLowerCase().includes(q) ||
        String(t.citizenName || '').toLowerCase().includes(q) ||
        String(t.citizenPhone || '').toLowerCase().includes(q)
      );
    });
  }, [waitingTokens, filter, searchQuery]);

  const filterTabs = [
    { key: 'ALL', label: L('All', 'सबै'), count: waitingTokens.length },
    { key: 'ONLINE', label: L('Online', 'अनलाइन'), count: onlineWaiting },
    { key: 'WALKIN', label: L('Walk-In', 'वाक-इन'), count: walkInWaiting },
    ...(unpaidWaiting > 0
      ? [{ key: 'UNPAID', label: L('Unpaid', 'बाँकी शुल्क'), count: unpaidWaiting }]
      : [])
  ];

  const renderPaymentBadge = (t) => {
    if (t.paymentStatus === 'PAID') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 tabular-nums">
          {L(`Paid · NPR ${t.payableAmountNpr}`, `तिरेको · रु. ${num(t.payableAmountNpr)}`)}
        </span>
      );
    }
    if (t.paymentStatus === 'UNPAID' || t.paymentStatus === 'PENDING') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-500/30 tabular-nums">
          {L(`Unpaid · NPR ${t.payableAmountNpr}`, `बाँकी · रु. ${num(t.payableAmountNpr)}`)}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-base-200 text-base-content/65 border border-base-300/80">
        {L('Free', 'निःशुल्क')}
      </span>
    );
  };

  const renderActions = (t, compact = false) => {
    const needsCheckIn = !t.checkedIn;
    const needsPayment = t.paymentStatus === 'UNPAID' || t.paymentStatus === 'PENDING';
    return (
      <div className={`flex items-center gap-1.5 ${compact ? 'flex-wrap' : 'justify-end'}`}>
        {needsCheckIn && (
          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => handleCheckIn(t)}
            className="btn btn-xs h-8 px-2.5 bg-emerald-500/12 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-500/30 hover:border-emerald-600 rounded-lg font-semibold gap-1 transition-colors"
          >
            {busyId === `ci-${t._id}` ? <Loader2 className="size-3.5 animate-spin" /> : <MapPinCheck className="size-3.5" />}
            <span>{L('Arrived', 'उपस्थित')}</span>
          </button>
        )}
        {needsPayment && (
          <button
            type="button"
            disabled={busyId !== null}
            onClick={() => handleMarkPaid(t)}
            className="btn btn-xs h-8 px-2.5 bg-primary/10 hover:bg-primary text-primary hover:text-primary-content border border-primary/30 hover:border-primary rounded-lg font-semibold gap-1 transition-colors"
          >
            {busyId === `pay-${t._id}` ? <Loader2 className="size-3.5 animate-spin" /> : <Wallet className="size-3.5" />}
            <span>{L('Mark Paid', 'भुक्तानी')}</span>
          </button>
        )}
        <button
          type="button"
          disabled={busyId !== null}
          onClick={() => handleCancel(t)}
          className="btn btn-xs h-8 px-2.5 bg-red-500/10 hover:bg-red-600 text-red-700 dark:text-red-300 hover:text-white border border-red-500/25 hover:border-red-600 rounded-lg font-semibold gap-1 transition-colors"
        >
          {busyId === `cancel-${t._id}` ? <Loader2 className="size-3.5 animate-spin" /> : <XCircle className="size-3.5" />}
          <span>{L('Cancel', 'रद्द')}</span>
        </button>
      </div>
    );
  };

  return (
    <div className="card bg-base-100 border border-base-300/90 rounded-2xl shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 border-b border-base-300/80 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-primary/[0.04] via-base-100 to-base-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 rounded-xl bg-primary/12 text-primary grid place-items-center shrink-0">
            <Users className="size-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-[15px] text-base-content leading-tight">
              {L('Hybrid Queue — Online & Walk-In Tickets', 'हाइब्रिड लाम — अनलाइन र वाक-इन टोकन')}
            </h3>
            <p className="text-[11px] text-base-content/60 mt-0.5 tabular-nums">
              {L(
                `${waitingTokens.length} waiting in queue`,
                `लाममा ${num(waitingTokens.length)} जना प्रतीक्षारत`
              )}
              {quotaCap > 0 && (
                <>
                  {' · '}
                  {L(
                    `Online Quota: ${onlineBookedToday}/${quotaCap}`,
                    `अनलाइन कोटा: ${num(onlineBookedToday)}/${num(quotaCap)}`
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadQueue}
          className="btn btn-xs h-8 px-3 bg-base-100 hover:bg-base-200 border border-base-300 rounded-lg gap-1.5 text-xs font-semibold shrink-0"
          title={L('Refresh Queue', 'लाम ताजा गर्नुहोस्')}
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{L('Refresh', 'ताजा')}</span>
        </button>
      </div>

      {/* Currently Serving Spotlight Banner */}
      {servingToken && (
        <div className="px-4 sm:px-5 py-3.5 bg-primary/[0.05] dark:bg-primary/10 border-b border-primary/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold uppercase tracking-wide shrink-0">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{L('Now Serving', 'हाल सेवामा')}</span>
            </div>

            <span className="text-lg sm:text-xl font-black text-primary tabular-nums leading-none">
              {tok(servingToken.tokenString)}
            </span>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                  servingToken.source === 'ONLINE'
                    ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30'
                    : 'bg-base-100 text-base-content/75 border-base-300'
                }`}
              >
                {servingToken.source === 'ONLINE' ? <Globe className="size-3" /> : <Building2 className="size-3" />}
                <span>{servingToken.source === 'ONLINE' ? L('Online', 'अनलाइन') : L('Walk-In', 'वाक-इन')}</span>
              </span>

              {servingToken.citizenName && (
                <span className="font-semibold text-base-content">
                  {servingToken.citizenName}
                  {servingToken.citizenPhone ? (
                    <span className="text-base-content/55 font-normal tabular-nums"> · {servingToken.citizenPhone}</span>
                  ) : null}
                </span>
              )}

              {renderPaymentBadge(servingToken)}
            </div>
          </div>

          {(servingToken.paymentStatus === 'UNPAID' || servingToken.paymentStatus === 'PENDING') && (
            <button
              type="button"
              disabled={busyId !== null}
              onClick={() => handleMarkPaid(servingToken)}
              className="btn btn-xs h-8 px-3 bg-emerald-600 hover:bg-emerald-500 border-0 text-white rounded-lg gap-1.5 font-semibold shrink-0"
            >
              {busyId === `pay-${servingToken._id}` ? <Loader2 className="size-3.5 animate-spin" /> : <Wallet className="size-3.5" />}
              <span>{L('Mark Counter Paid', 'काउन्टर भुक्तानी चिन्हित')}</span>
            </button>
          )}
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="px-4 sm:px-5 py-3 border-b border-base-300/70 bg-base-200/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          {filterTabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? 'bg-primary text-primary-content border-primary shadow-xs'
                    : 'bg-base-100 text-base-content/75 border-base-300 hover:border-primary/40 hover:text-primary'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none ${
                    active ? 'bg-white/20 text-primary-content' : 'bg-base-200 text-base-content/70'
                  }`}
                >
                  {num(tab.count)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 h-8 px-2.5 w-full sm:w-64 bg-base-100 border border-base-300 rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition">
          <Search className="size-3.5 text-base-content/45 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={L('Search token, name or phone…', 'टोकन, नाम वा फोन खोज्नुहोस्…')}
            className="w-full min-w-0 bg-transparent text-xs placeholder:text-base-content/40 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={L('Clear search', 'खोज हटाउनुहोस्')}
              className="text-base-content/40 hover:text-base-content cursor-pointer"
            >
              <XCircle className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Queue List */}
      {waitingTokens.length === 0 ? (
        <div className="p-8 text-center text-xs sm:text-sm text-base-content/55">
          {L('No waiting online or walk-in tokens in queue right now.', 'हाल लाममा कुनै प्रतीक्षारत अनलाइन वा वाक-इन टोकन छैन।')}
        </div>
      ) : filteredTokens.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <p className="text-xs sm:text-sm text-base-content/60">
            {L('No matching tickets found for this filter.', 'यो छनोटमा कुनै टोकन भेटिएन।')}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('ALL');
              setSearchQuery('');
            }}
            className="btn btn-xs btn-ghost text-primary"
          >
            {L('Reset filters', 'फिल्टर हटाउनुहोस्')}
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Structured Table */}
          <div className="hidden md:block overflow-x-auto max-h-[30rem] overflow-y-auto">
            <table className="table table-sm text-xs [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
              <thead className="sticky top-0 z-10 bg-base-200/95 backdrop-blur border-b border-base-300/80">
                <tr className="text-[11px] uppercase tracking-wider text-base-content/60">
                  <th>{L('Token', 'टोकन')}</th>
                  <th>{L('Citizen', 'सेवाग्राही')}</th>
                  <th>{L('Schedule & Wait', 'समय र प्रतीक्षा')}</th>
                  <th>{L('Status & Payment', 'अवस्था र भुक्तानी')}</th>
                  <th className="text-right">{L('Actions', 'कार्य')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-300/60">
                {filteredTokens.map((t, idx) => {
                  const isOnline = t.source === 'ONLINE';
                  const isNextUp = filter === 'ALL' && !searchQuery && idx === 0;
                  const arrivalStr = formatTime(t.eta?.suggestedArrivalAt || t.suggestedArrivalAt, isNe);
                  return (
                    <tr
                      key={t._id}
                      className={`transition-colors ${
                        isNextUp ? 'bg-primary/[0.03] hover:bg-primary/[0.06]' : 'hover:bg-base-200/40'
                      }`}
                    >
                      <td className="py-3 whitespace-nowrap align-middle">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-primary tabular-nums">
                            {tok(t.tokenString)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              isOnline
                                ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30'
                                : 'bg-base-200 text-base-content/65 border-base-300'
                            }`}
                          >
                            {isOnline ? <Globe className="size-2.5" /> : <Building2 className="size-2.5" />}
                            <span>{isOnline ? L('Online', 'अनलाइन') : L('Walk-In', 'वाक-इन')}</span>
                          </span>
                          {isNextUp && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary text-primary-content">
                              {L('Next', 'अर्को')}
                            </span>
                          )}
                        </div>
                        {t.bookingCode && (
                          <div className="text-[10.5px] font-mono text-base-content/50 mt-0.5">{t.bookingCode}</div>
                        )}
                      </td>

                      <td className="py-3 align-middle">
                        <div className="font-semibold text-base-content">
                          {t.citizenName || L('Walk-In Counter', 'वाक-इन काउन्टर')}
                        </div>
                        {t.citizenPhone && (
                          <div className="text-[11px] text-base-content/55 tabular-nums mt-0.5">{t.citizenPhone}</div>
                        )}
                      </td>

                      <td className="py-3 whitespace-nowrap tabular-nums align-middle">
                        <div className="inline-flex items-center gap-1.5 font-semibold text-base-content">
                          <Clock className="size-3.5 text-base-content/45" />
                          <span>{arrivalStr}</span>
                          {t.eta?.estimatedWaitMinutes != null && (
                            <span className="text-[11px] font-medium text-base-content/55">
                              ({L(`~${t.eta.estimatedWaitMinutes}m`, `~${num(t.eta.estimatedWaitMinutes)} मि.`)})
                            </span>
                          )}
                        </div>
                        {t.preferredTimeSlot && (
                          <div className="text-[10.5px] text-primary font-semibold mt-0.5">{t.preferredTimeSlot}</div>
                        )}
                      </td>

                      <td className="py-3 whitespace-nowrap align-middle">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {t.checkedIn ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              <span>{L('Arrived', 'उपस्थित')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-base-200 text-base-content/65 border border-base-300">
                              <span className="size-1.5 rounded-full bg-base-content/40" />
                              <span>{L('En Route', 'आउँदै')}</span>
                            </span>
                          )}
                          {renderPaymentBadge(t)}
                        </div>
                      </td>

                      <td className="py-3 text-right whitespace-nowrap align-middle">
                        {renderActions(t)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-base-300/70 max-h-[30rem] overflow-y-auto">
            {filteredTokens.map((t, idx) => {
              const isOnline = t.source === 'ONLINE';
              const isNextUp = filter === 'ALL' && !searchQuery && idx === 0;
              const arrivalStr = formatTime(t.eta?.suggestedArrivalAt || t.suggestedArrivalAt, isNe);
              return (
                <div key={t._id} className={`p-3.5 space-y-2.5 ${isNextUp ? 'bg-primary/[0.03]' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-base font-black text-primary tabular-nums">{tok(t.tokenString)}</span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            isOnline
                              ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30'
                              : 'bg-base-200 text-base-content/65 border-base-300'
                          }`}
                        >
                          {isOnline ? L('Online', 'अनलाइन') : L('Walk-In', 'वाक-इन')}
                        </span>
                        {isNextUp && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary text-primary-content">
                            {L('Next', 'अर्को')}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-base-content mt-1">
                        {t.citizenName || L('Walk-In Counter', 'वाक-इन काउन्टर')}
                        {t.citizenPhone ? (
                          <span className="text-base-content/55 font-normal tabular-nums"> · {t.citizenPhone}</span>
                        ) : null}
                      </div>
                    </div>

                    <div className="text-right tabular-nums shrink-0">
                      <div className="inline-flex items-center gap-1 text-xs font-semibold text-base-content">
                        <Clock className="size-3 text-base-content/45" />
                        <span>{arrivalStr}</span>
                      </div>
                      {t.eta?.estimatedWaitMinutes != null && (
                        <div className="text-[10.5px] text-base-content/55">
                          {L(`~${t.eta.estimatedWaitMinutes}m wait`, `~${num(t.eta.estimatedWaitMinutes)} मि.`)}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {t.checkedIn ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          <span>{L('Arrived', 'उपस्थित')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-base-200 text-base-content/65 border border-base-300">
                          <span className="size-1.5 rounded-full bg-base-content/40" />
                          <span>{L('En Route', 'आउँदै')}</span>
                        </span>
                      )}
                      {renderPaymentBadge(t)}
                    </div>
                    {renderActions(t, true)}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
