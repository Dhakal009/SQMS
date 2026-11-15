import React from 'react';
import {
  Monitor,
  BellRing,
  Megaphone,
  Plus,
  TicketCheck,
  Hash,
  CheckCircle2,
  Users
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

  const handleCallNext = async () => {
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
    }
  };

  const handleRecall = async () => {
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
    }
  };

  const handleIssueToken = async () => {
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
    }
  };

  return (
    <div className="space-y-5">
      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <TicketCheck className="size-3.5 text-primary" />
              <span>{t('CURRENTLY SERVING')}</span>
            </span>
            <span className="status status-success status-xs"></span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-primary my-1.5 tabular-nums">
            {tok(servingToken)}
          </div>
          <div className="text-xs text-base-content/60">
            {isNid ? L('Desk 4 · Biometrics', 'डेस्क ४ · बायोमेट्रिक') : L('Desk 1 · Citizenship', 'डेस्क १ · नागरिकता')}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-base-content/60">
            <Hash className="size-3.5 text-primary" />
            <span>{t('LATEST ISSUED')}</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-base-content my-1.5 tabular-nums">
            {tok(latestToken)}
          </div>
          <div className="text-xs text-base-content/60">
            {isNe ? `${num(waitingCount)} जना लाममा` : `${waitingCount} waiting in line`}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-base-content/60">
            <CheckCircle2 className="size-3.5 text-emerald-600" />
            <span>{t('SERVED TODAY')}</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-base-content my-1.5 tabular-nums">
            {num(isNid ? 96 : 142)}
          </div>
          <div className="text-xs text-base-content/60">
            {isNid ? L('79% clearance rate', '७९% सम्पन्न दर') : L('82% clearance rate', '८२% सम्पन्न दर')}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-base-content/60">
            <Users className="size-3.5 text-amber-600" />
            <span>{t('CROWD ADVISORY')}</span>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 my-1.5 uppercase">
            {t(crowdLevel.toUpperCase())}
          </div>
          <div className="text-xs text-base-content/60">{L('Updated just now', 'भर्खरै अद्यावधिक')}</div>
        </div>
      </div>

      {/* Main Counter Calling Console Card */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <Monitor className="size-4 text-primary" />
            <span>
              {isNid
                ? L('National ID Calling Console — Counter 4 Terminal', 'राष्ट्रिय परिचयपत्र कन्सोल — काउन्टर ४')
                : L('Citizenship Calling Console — Counter 1 Terminal', 'नागरिकता सेवा कन्सोल — काउन्टर १')}
            </span>
          </div>
          <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3">
            {isNid ? L('Room 104', 'कोठा १०४') : L('Room 102', 'कोठा १०२')}
          </span>
        </div>

        <div className="p-5 space-y-5">
          {/* Digital Token Display + Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch bg-base-200/60 p-5 rounded-2xl border border-base-300">
            {/* Digital Token Box */}
            <div className="md:col-span-4 h-full bg-primary text-primary-content rounded-2xl p-5 text-center flex flex-col items-center justify-center">
              <span className="text-xs uppercase text-primary-content/70 font-bold">
                {isNid ? L('Biometric Desk 4', 'बायोमेट्रिक डेस्क ४') : L('Counter Desk 1', 'काउन्टर डेस्क १')}
              </span>
              <div className="text-4xl font-extrabold my-2 tabular-nums">{tok(servingToken)}</div>
              <span className="badge badge-xs badge-success text-white gap-1.5 py-2.5 px-3 font-bold">
                <span className="status status-xs bg-white animate-pulse"></span>
                <span>{L('NOW SERVING', 'हाल सेवामा')}</span>
              </span>
            </div>

            {/* 3 Counter Action Buttons */}
            <div className="md:col-span-8 flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={handleCallNext}
                  className="btn btn-primary rounded-xl font-bold gap-2 shadow-2xs"
                >
                  <BellRing className="size-4" />
                  <span>{t('Call Next Token')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRecall}
                  className="btn btn-outline border-base-300 bg-base-100 hover:bg-base-200 rounded-xl font-bold gap-2"
                >
                  <Megaphone className="size-4" />
                  <span>{t('Recall Token')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleIssueToken}
                  className="btn btn-secondary rounded-xl font-bold gap-1.5 shadow-2xs"
                >
                  <Plus className="size-4" />
                  <span>{isNid ? t('Issue NID Token') : t('Issue Token')}</span>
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
