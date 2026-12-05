import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Monitor,
  BellRing,
  Megaphone,
  Plus,
  TicketCheck,
  Hash,
  CheckCircle2,
  Users,
  Loader2,
  Check,
  SkipForward,
  SlidersHorizontal,
  ChevronDown
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocketContext } from '../../context/SocketContext.jsx';
import { playCallingChime } from '../common/AudioChime.jsx';
import CrowdOverride from './CrowdOverride.jsx';

export default function CounterConsole({
  department,
  activeDeptData,
  statsData,
  onStatsRefresh,
  onQueueUpdated,
  showToast
}) {
  const { t, L, tok, num, isNe, timeAgo } = useLanguage();
  const { user } = useAuth();
  const { connected } = useSocketContext();

  const isNid = department === 'nid';
  const primaryCounter = isNid
    ? user?.department === 'nid' && user?.desk
      ? user.desk
      : 4
    : user?.department === 'citizenship' && user?.desk
    ? user.desk
    : 1;
  const primaryRoom = isNid ? '104' : '102';

  const servingToken = activeDeptData?.serving || null;
  const latestToken = activeDeptData?.latest || null;
  const waitingCount = activeDeptData?.waiting ?? null;
  const crowdLevel = activeDeptData?.crowdLevel || null;

  const [busyAction, setBusyAction] = useState(null);
  const [showOverride, setShowOverride] = useState(false);
  const overrideMenuRef = useRef(null);

  useEffect(() => {
    if (!showOverride) return undefined;
    const handleClickOutside = (e) => {
      if (overrideMenuRef.current && !overrideMenuRef.current.contains(e.target)) {
        setShowOverride(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setShowOverride(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showOverride]);

  const handleCallNext = async () => {
    if (busyAction) return;
    setBusyAction('call');
    playCallingChime();
    try {
      const res = await api.post('/tokens/call-next', {
        departmentCode: department,
        counterNumber: primaryCounter
      });
      if (res?.queue) onQueueUpdated(res.queue);
      onStatsRefresh?.();
      showToast(
        L(
          `Now calling Token ${res?.queue?.serving || ''} to Counter ${primaryCounter}`,
          `टोकन ${res?.queue?.serving || ''} काउन्टर ${primaryCounter} मा बोलाइयो`
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRecall = async () => {
    if (busyAction) return;
    setBusyAction('recall');
    playCallingChime();
    try {
      const res = await api.post('/tokens/recall', {
        departmentCode: department,
        counterNumber: primaryCounter
      });
      if (res?.queue) onQueueUpdated(res.queue);
      showToast(
        L(
          `Recalling Token ${servingToken || ''} at Counter ${primaryCounter}`,
          `टोकन ${servingToken || ''} पुनः बोलाइयो`
        ),
        'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleIssueToken = async () => {
    if (busyAction) return;
    setBusyAction('issue');
    try {
      const res = await api.post('/tokens/issue', {
        departmentCode: department,
        category: isNid ? 'nid' : 'bydescent'
      });
      if (res?.queue) onQueueUpdated(res.queue);
      onStatsRefresh?.();
      showToast(
        L(
          `New Token ${res?.queue?.latest || ''} issued & added to queue`,
          `नयाँ टोकन ${res?.queue?.latest || ''} जारी गरियो`
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleComplete = async () => {
    if (busyAction) return;
    setBusyAction('complete');
    try {
      const res = await api.post('/tokens/complete', {
        departmentCode: department,
        counterNumber: primaryCounter
      });
      if (res?.queue) onQueueUpdated(res.queue);
      onStatsRefresh?.();
      showToast(
        L(
          `Marked Token ${servingToken || ''} as completed`,
          `टोकन ${servingToken || ''} सम्पन्न चिन्हित गरियो`
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSkip = async () => {
    if (busyAction) return;
    setBusyAction('skip');
    try {
      const res = await api.post('/tokens/skip', {
        departmentCode: department,
        counterNumber: primaryCounter
      });
      if (res?.queue) onQueueUpdated(res.queue);
      onStatsRefresh?.();
      showToast(
        L(
          `Marked Token ${servingToken || ''} as no-show (skipped)`,
          `टोकन ${servingToken || ''} अनुपस्थित चिन्हित गरियो`
        ),
        'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const crowdLabel = crowdLevel
    ? t(crowdLevel === 'veryhigh' ? 'VERY HIGH' : crowdLevel.toUpperCase())
    : '—';

  // Keyboard shortcuts for rapid counter operations (Alt+N: Call Next, Alt+R: Recall, Alt+I: Issue)
  const handleKeyDown = useCallback(
    (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        handleCallNext();
      } else if (key === 'r') {
        e.preventDefault();
        handleRecall();
      } else if (key === 'i') {
        e.preventDefault();
        handleIssueToken();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busyAction, department, primaryCounter, servingToken]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="space-y-4">
      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sqms-card-interactive card bg-base-100 border border-base-300/85 hover:border-primary/35 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {t('CURRENTLY SERVING')}
              </div>
              <div key={servingToken || 'empty-serving'} className="animate-token-pop text-2xl sm:text-[26px] font-extrabold text-primary mt-1.5 tabular-nums leading-none">
                {servingToken ? tok(servingToken) : '—'}
              </div>
            </div>
            <div className="size-9 rounded-xl bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
              <TicketCheck className="size-4.5" />
            </div>
          </div>
          <div className="text-xs text-base-content/60 mt-2.5 flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full shrink-0 ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            <span className="truncate">
              {isNid
                ? L(`Desk ${primaryCounter} · Biometrics`, `डेस्क ${num(primaryCounter)} · बायोमेट्रिक`)
                : L(`Desk ${primaryCounter} · Citizenship`, `डेस्क ${num(primaryCounter)} · नागरिकता`)}
            </span>
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300/85 hover:border-primary/35 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {t('LATEST ISSUED')}
              </div>
              <div key={latestToken || 'empty-latest'} className="animate-pop-in text-2xl sm:text-[26px] font-extrabold text-base-content mt-1.5 tabular-nums leading-none">
                {latestToken ? tok(latestToken) : '—'}
              </div>
            </div>
            <div className="size-9 rounded-xl bg-base-200/80 text-base-content/70 border border-base-300/80 grid place-items-center shrink-0">
              <Hash className="size-4.5" />
            </div>
          </div>
          <div className="text-xs text-base-content/60 mt-2.5 tabular-nums">
            {waitingCount === null
              ? '—'
              : isNe
              ? `${num(waitingCount)} जना लाममा`
              : `${waitingCount} waiting in line`}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300/85 hover:border-primary/35 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {t('SERVED TODAY')}
              </div>
              <div className="text-2xl sm:text-[26px] font-extrabold text-base-content mt-1.5 tabular-nums leading-none">
                {statsData?.totalServedToday != null ? num(statsData.totalServedToday) : '—'}
              </div>
            </div>
            <div className="size-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 grid place-items-center shrink-0">
              <CheckCircle2 className="size-4.5" />
            </div>
          </div>
          <div className="text-xs text-base-content/60 mt-2.5 tabular-nums">
            {statsData?.clearanceRate != null
              ? L(`${statsData.clearanceRate}% clearance rate`, `${num(statsData.clearanceRate)}% सम्पन्न दर`)
              : L('No completed tokens yet', 'आज सम्पन्न टोकन छैन')}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300/85 hover:border-primary/35 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {t('CROWD ADVISORY')}
              </div>
              <div className="text-2xl sm:text-[26px] font-extrabold text-amber-600 dark:text-amber-400 mt-1.5 uppercase leading-none">
                {crowdLabel}
              </div>
            </div>
            <div className="size-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 grid place-items-center shrink-0">
              <Users className="size-4.5" />
            </div>
          </div>
          <div className="text-xs text-base-content/60 mt-2.5 truncate">
            {activeDeptData?.updatedAt
              ? `${activeDeptData.isCrowdManualOverride ? L('Manual', 'म्यानुअल') : L('Auto', 'स्वचालित')} · ${timeAgo(activeDeptData.updatedAt)}`
              : '—'}
          </div>
        </div>
      </div>

      {/* Main Counter Calling Console Card */}
      <div className="relative z-20 card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-visible">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 rounded-t-2xl flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
              <Monitor className="size-4" />
            </div>
            <span>
              {isNid
                ? L(`National ID Calling Console — Counter ${primaryCounter} Terminal`, `राष्ट्रिय परिचयपत्र कन्सोल — काउन्टर ${num(primaryCounter)}`)
                : L(`Citizenship Calling Console — Counter ${primaryCounter} Terminal`, `नागरिकता सेवा कन्सोल — काउन्टर ${num(primaryCounter)}`)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="badge badge-sm bg-base-200 text-base-content/75 border border-base-300 py-2 px-2.5 font-semibold">
              {L(`Room ${primaryRoom}`, `कोठा ${num(primaryRoom)}`)}
            </span>

            {/* Top-Right Manual Override & Crowd Level Dropdown Menu */}
            <div ref={overrideMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowOverride((v) => !v)}
                aria-expanded={showOverride}
                aria-haspopup="true"
                className={`inline-flex items-center gap-2 h-8.5 px-3 rounded-xl border text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  showOverride
                    ? 'bg-primary/10 border-primary/35 text-primary dark:text-sky-300 ring-2 ring-primary/15'
                    : 'bg-base-100 hover:bg-base-200/70 border-base-300 text-base-content/85'
                }`}
              >
                <SlidersHorizontal className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">{L('Override & Crowd', 'नियन्त्रण र भीड')}</span>
                <span className="px-1.5 py-0.5 rounded-md text-[10.5px] bg-base-200/90 text-base-content/70 border border-base-300/80">
                  {crowdLabel}
                </span>
                <ChevronDown
                  className={`size-3.5 transition-transform duration-150 shrink-0 ${
                    showOverride ? 'rotate-180 text-primary' : 'text-base-content/50'
                  }`}
                />
              </button>

              {showOverride && (
                <div className="animate-dropdown-in absolute right-0 top-full mt-2 z-50 w-[min(92vw,440px)] bg-base-100 border border-base-300/90 ring-1 ring-base-content/5 rounded-2xl shadow-xl shadow-black/20 dark:shadow-black/50 p-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-1">
                    <span className="text-xs font-bold text-base-content">
                      {L('Manual Override & Crowd Advisory', 'म्यानुअल नियन्त्रण र भीड स्तर')}
                    </span>
                    <span className="text-[11px] text-base-content/55">
                      {activeDeptData?.isCrowdManualOverride ? L('Manual', 'म्यानुअल') : L('Auto', 'स्वचालित')}
                    </span>
                  </div>
                  <CrowdOverride
                    department={department}
                    activeDeptData={activeDeptData}
                    onQueueUpdated={onQueueUpdated}
                    showToast={showToast}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 md:divide-x divide-base-300/75 min-h-[248px]">
          {/* Left: Spacious Digital Token Display */}
          <div className="md:col-span-4 p-6 sm:p-7 flex flex-col items-center justify-center text-center gap-3 border-b md:border-b-0 border-base-300/75 bg-base-200/20 rounded-bl-2xl">
            <span className="text-[11px] uppercase text-base-content/55 font-semibold">
              {isNid
                ? L(`Biometric Desk ${primaryCounter}`, `बायोमेट्रिक डेस्क ${num(primaryCounter)}`)
                : L(`Counter Desk ${primaryCounter}`, `काउन्टर डेस्क ${num(primaryCounter)}`)}
            </span>

            <div key={servingToken || 'empty-box'} className="animate-token-pop text-5xl sm:text-6xl font-black text-primary tabular-nums leading-none">
              {servingToken ? tok(servingToken) : '—'}
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] px-3.5 py-1 font-semibold">
              <span className={`size-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              <span>{L('NOW SERVING', 'हाल सेवामा')}</span>
            </span>

            <div className="w-full max-w-[230px] pt-3.5 mt-1 border-t border-base-300/70 flex items-center justify-around text-xs">
              <div>
                <div className="text-[10px] uppercase text-base-content/50 font-semibold">
                  {L('Waiting', 'प्रतीक्षा')}
                </div>
                <div className="font-bold text-base-content text-base tabular-nums mt-0.5">
                  {waitingCount === null ? '—' : num(waitingCount)}
                </div>
              </div>
              <div className="h-8 w-px bg-base-300/75" />
              <div>
                <div className="text-[10px] uppercase text-base-content/50 font-semibold">
                  {L('Latest', 'पछिल्लो')}
                </div>
                <div className="font-bold text-base-content text-base tabular-nums mt-0.5">
                  {latestToken ? tok(latestToken) : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Clean Primary & Secondary Controls */}
          <div className="md:col-span-8 p-6 sm:p-7 grid grid-rows-2 gap-4">
            {/* Primary Call + Walk-In Issue */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleCallNext}
                className="sm:col-span-7 btn h-full min-h-[64px] px-5 btn-primary rounded-xl font-semibold text-sm sm:text-[15px] whitespace-nowrap gap-2 active:scale-[0.99] transition-all"
              >
                {busyAction === 'call' ? (
                  <Loader2 className="size-4.5 animate-spin shrink-0" />
                ) : (
                  <BellRing className="size-4.5 shrink-0" />
                )}
                <span>{t('Call Next Token')}</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleIssueToken}
                className="sm:col-span-5 btn h-full min-h-[64px] px-5 bg-base-200/60 hover:bg-base-200 border border-base-300 text-base-content rounded-xl font-semibold text-xs sm:text-sm whitespace-nowrap gap-2 active:scale-[0.99] transition-all"
              >
                {busyAction === 'issue' ? (
                  <Loader2 className="size-4 animate-spin shrink-0 text-emerald-500" />
                ) : (
                  <Plus className="size-4 shrink-0 text-emerald-500" />
                )}
                <span>
                  {isNid
                    ? L('Issue NID Token', 'NID टोकन जारी')
                    : L('Issue Walk-In Token', 'वाक-इन टोकन जारी')}
                </span>
              </button>
            </div>

            {/* Uniform Calm Desk Actions */}
            <div className="grid grid-cols-3 gap-3.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleRecall}
                className="btn h-full min-h-[56px] px-3 bg-base-100 hover:bg-base-200/75 border border-base-300/90 text-base-content/85 rounded-xl font-medium text-xs sm:text-sm whitespace-nowrap gap-2 active:scale-[0.99] transition-all"
              >
                {busyAction === 'recall' ? (
                  <Loader2 className="size-4 animate-spin shrink-0 text-primary" />
                ) : (
                  <Megaphone className="size-4 text-primary shrink-0" />
                )}
                <span>{L('Recall', 'पुनः बोलाउनुहोस्')}</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null || !servingToken}
                onClick={handleComplete}
                className="btn h-full min-h-[56px] px-3 bg-base-100 hover:bg-emerald-500/10 hover:border-emerald-500/30 border border-base-300/90 text-base-content/85 rounded-xl font-medium text-xs sm:text-sm whitespace-nowrap gap-2 active:scale-[0.99] transition-all"
              >
                {busyAction === 'complete' ? (
                  <Loader2 className="size-4 animate-spin shrink-0 text-emerald-500" />
                ) : (
                  <Check className="size-4 text-emerald-500 shrink-0" />
                )}
                <span>{L('Complete', 'सम्पन्न')}</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null || !servingToken}
                onClick={handleSkip}
                className="btn h-full min-h-[56px] px-3 bg-base-100 hover:bg-amber-500/10 hover:border-amber-500/30 border border-base-300/90 text-base-content/85 rounded-xl font-medium text-xs sm:text-sm whitespace-nowrap gap-2 active:scale-[0.99] transition-all"
              >
                {busyAction === 'skip' ? (
                  <Loader2 className="size-4 animate-spin shrink-0 text-amber-500" />
                ) : (
                  <SkipForward className="size-4 text-amber-500 shrink-0" />
                )}
                <span>{L('Skip', 'छोड्नुहोस्')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
