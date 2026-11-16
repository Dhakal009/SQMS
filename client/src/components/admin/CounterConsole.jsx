import React, { useState } from 'react';
import {
  Monitor,
  BellRing,
  Megaphone,
  Plus,
  TicketCheck,
  Hash,
  CheckCircle2,
  Users,
  Loader2
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { playCallingChime } from '../common/AudioChime.jsx';
import CrowdOverride from './CrowdOverride.jsx';

export default function CounterConsole({
  department,
  activeDeptData,
  onQueueUpdated,
  showToast
}) {
  const { t, L, tok, num, isNe } = useLanguage();
  const isNid = department === 'nid';
  const primaryCounter = isNid ? 4 : 1;

  const servingToken = activeDeptData?.serving || (isNid ? 'N-042' : 'C-118');
  const latestToken = activeDeptData?.latest || (isNid ? 'N-050' : 'C-125');
  const waitingCount = activeDeptData?.waiting ?? 7;
  const crowdLevel = activeDeptData?.crowdLevel || 'high';

  const [busyAction, setBusyAction] = useState(null);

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
      await api.post('/tokens/recall', {
        departmentCode: department,
        counterNumber: primaryCounter
      });
      showToast(
        L(
          `Recalling Token ${servingToken} at Counter ${primaryCounter}`,
          `टोकन ${servingToken} पुनः बोलाइयो`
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

  return (
    <div className="space-y-3.5">
      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-3.5 sm:p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-base-content/60 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <TicketCheck className="size-3.5 text-primary" />
              <span>{t('CURRENTLY SERVING')}</span>
            </span>
            <span className="status status-success status-xs"></span>
          </div>
          <div key={servingToken} className="animate-token-pop text-xl sm:text-2xl font-extrabold text-primary my-1 tabular-nums">
            {tok(servingToken)}
          </div>
          <div className="text-xs text-base-content/60">
            {isNid ? L('Desk 4 · Biometrics', 'डेस्क ४ · बायोमेट्रिक') : L('Desk 1 · Citizenship', 'डेस्क १ · नागरिकता')}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-3.5 sm:p-4 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-base-content/60">
            <Hash className="size-3.5 text-primary" />
            <span>{t('LATEST ISSUED')}</span>
          </div>
          <div key={latestToken} className="animate-pop-in text-xl sm:text-2xl font-extrabold text-base-content my-1 tabular-nums">
            {tok(latestToken)}
          </div>
          <div className="text-xs text-base-content/60">
            {isNe ? `${num(waitingCount)} जना लाममा` : `${waitingCount} waiting in line`}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-3.5 sm:p-4 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-base-content/60">
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            <span>{t('SERVED TODAY')}</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-base-content my-1 tabular-nums">
            {num(isNid ? 96 : 142)}
          </div>
          <div className="text-xs text-base-content/60">
            {isNid ? L('79% clearance rate', '७९% सम्पन्न दर') : L('82% clearance rate', '८२% सम्पन्न दर')}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-3.5 sm:p-4 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase text-base-content/60">
            <Users className="size-3.5 text-amber-600" />
            <span>{t('CROWD ADVISORY')}</span>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 my-1 uppercase">
            {t(crowdLevel.toUpperCase())}
          </div>
          <div className="text-xs text-base-content/60">{L('Updated just now', 'भर्खरै अद्यावधिक')}</div>
        </div>
      </div>

      {/* Main Counter Calling Console Card */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <Monitor className="size-4 text-primary" />
            <span>
              {isNid
                ? L('National ID Calling Console — Counter 4 Terminal', 'राष्ट्रिय परिचयपत्र कन्सोल — काउन्टर ४')
                : L('Citizenship Calling Console — Counter 1 Terminal', 'नागरिकता सेवा कन्सोल — काउन्टर १')}
            </span>
          </div>
          <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2 px-2.5">
            {isNid ? L('Room 104', 'कोठा १०४') : L('Room 102', 'कोठा १०२')}
          </span>
        </div>

        <div className="p-3.5 sm:p-4">
          {/* Digital Token Display + Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch bg-base-200/50 p-3.5 sm:p-4 rounded-2xl border border-base-300/80">
            {/* Digital Token Box */}
            <div className="md:col-span-4 h-full bg-base-100 border border-base-300/90 rounded-2xl p-4 text-center flex flex-col items-center justify-between shadow-xs">
              <span className="text-[11px] uppercase tracking-wider text-base-content/55 font-bold">
                {isNid ? L('Biometric Desk 4', 'बायोमेट्रिक डेस्क ४') : L('Counter Desk 1', 'काउन्टर डेस्क १')}
              </span>

              <div className="my-2">
                <div key={servingToken} className="animate-token-pop text-4xl font-black tracking-tight text-primary tabular-nums">
                  {tok(servingToken)}
                </div>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] px-3 py-0.5 font-semibold">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{L('NOW SERVING', 'हाल सेवामा')}</span>
                </span>
              </div>

              <div className="w-full pt-2.5 border-t border-base-300/80 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-base-200/60 border border-base-300/60 py-1.5 px-2">
                  <div className="text-[10px] uppercase text-base-content/55 font-semibold">
                    {L('Waiting', 'प्रतीक्षा')}
                  </div>
                  <div className="font-bold text-base-content tabular-nums">{num(waitingCount)}</div>
                </div>
                <div className="rounded-xl bg-base-200/60 border border-base-300/60 py-1.5 px-2">
                  <div className="text-[10px] uppercase text-base-content/55 font-semibold">
                    {L('Latest', 'पछिल्लो')}
                  </div>
                  <div className="font-bold text-base-content tabular-nums">{tok(latestToken)}</div>
                </div>
              </div>
            </div>

            {/* 3 Counter Action Buttons */}
            <div className="md:col-span-8 flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleCallNext}
                  className="btn h-10 sm:h-11 px-3 bg-primary/10 hover:bg-primary/18 border border-primary/25 text-primary dark:text-sky-300 rounded-xl font-bold text-xs sm:text-[13px] whitespace-nowrap gap-1.5 shadow-2xs active:scale-[0.98] transition-all"
                >
                  {busyAction === 'call' ? (
                    <Loader2 className="size-4 animate-spin shrink-0" />
                  ) : (
                    <BellRing className="size-4 shrink-0" />
                  )}
                  <span>{t('Call Next Token')}</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleRecall}
                  className="btn h-10 sm:h-11 px-3 bg-base-100 hover:bg-base-200 border border-base-300 text-base-content rounded-xl font-bold text-xs sm:text-[13px] whitespace-nowrap gap-1.5 shadow-xs active:scale-[0.99] transition-all"
                >
                  {busyAction === 'recall' ? (
                    <Loader2 className="size-4 animate-spin shrink-0" />
                  ) : (
                    <Megaphone className="size-4 text-primary shrink-0" />
                  )}
                  <span>{t('Recall Token')}</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleIssueToken}
                  className="btn h-10 sm:h-11 px-3 bg-emerald-600 hover:bg-emerald-500 border-0 text-white rounded-xl font-bold text-xs sm:text-[13px] whitespace-nowrap gap-1.5 shadow-md shadow-emerald-600/20 hover:shadow-lg active:scale-[0.99] transition-all"
                >
                  {busyAction === 'issue' ? (
                    <Loader2 className="size-4 animate-spin shrink-0" />
                  ) : (
                    <Plus className="size-4 shrink-0" />
                  )}
                  <span>
                    {isNid
                      ? L('Issue NID Token', 'NID टोकन जारी गर्नुहोस्')
                      : L('Issue Token', 'टोकन जारी गर्नुहोस्')}
                  </span>
                </button>
              </div>

              {/* Crowd & Manual Status Override */}
              <CrowdOverride
                department={department}
                activeDeptData={activeDeptData}
                onQueueUpdated={onQueueUpdated}
                showToast={showToast}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
