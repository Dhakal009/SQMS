import React, { useState, useEffect } from 'react';
import { Server, Settings, Save, Loader2, ArrowLeftRight } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function TerminalsManager({
  department,
  activeDeptData,
  onQueueUpdated,
  showToast
}) {
  const { L, tok, isNe } = useLanguage();
  const isNid = department === 'nid';
  const primaryCounter = isNid ? 4 : 1;

  const [avgDuration, setAvgDuration] = useState(
    activeDeptData?.estimatedWaitMinutesPerPerson || 4
  );
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(
    activeDeptData?.onlineBookingEnabled !== false
  );
  const [dailyOnlineQuota, setDailyOnlineQuota] = useState(
    activeDeptData?.dailyOnlineQuota ?? 50
  );
  const [arrivalBufferMinutes, setArrivalBufferMinutes] = useState(
    activeDeptData?.arrivalBufferMinutes ?? 10
  );
  const [deskStatus, setDeskStatus] = useState('OPEN');
  const [deskNoticeEn, setDeskNoticeEn] = useState(activeDeptData?.activeNotice?.en || '');
  const [deskNoticeNe, setDeskNoticeNe] = useState(activeDeptData?.activeNotice?.ne || '');
  const [togglingCounter, setTogglingCounter] = useState(null);
  const [togglingPriority, setTogglingPriority] = useState(null);

  useEffect(() => {
    setAvgDuration(activeDeptData?.estimatedWaitMinutesPerPerson || 4);
    setOnlineBookingEnabled(activeDeptData?.onlineBookingEnabled !== false);
    setDailyOnlineQuota(activeDeptData?.dailyOnlineQuota ?? 50);
    setArrivalBufferMinutes(activeDeptData?.arrivalBufferMinutes ?? 10);
    setDeskNoticeEn(activeDeptData?.activeNotice?.en ?? '');
    setDeskNoticeNe(activeDeptData?.activeNotice?.ne ?? '');
    const primary = (activeDeptData?.counters || []).find(
      (c) => c.counterNumber === primaryCounter
    );
    if (primary?.status) {
      setDeskStatus(primary.status);
    }
  }, [
    department,
    primaryCounter,
    activeDeptData?.estimatedWaitMinutesPerPerson,
    activeDeptData?.onlineBookingEnabled,
    activeDeptData?.dailyOnlineQuota,
    activeDeptData?.arrivalBufferMinutes,
    activeDeptData?.activeNotice?.en,
    activeDeptData?.activeNotice?.ne,
    activeDeptData?.counters
  ]);

  const cycleCounterStatus = async (counterNum, currentStatus) => {
    if (togglingCounter !== null) return;
    const order = ['OPEN', 'ON_BREAK', 'CLOSED'];
    const nextStatus = order[(order.indexOf(currentStatus) + 1) % order.length];
    const statusLabels = {
      OPEN: L('Active', 'सक्रिय'),
      ON_BREAK: L('On Break', 'विश्राम'),
      CLOSED: L('Closed', 'बन्द')
    };
    setTogglingCounter(counterNum);
    try {
      const updated = await api.patch(`/departments/${department}/counters/${counterNum}`, {
        status: nextStatus
      });
      onQueueUpdated(updated);
      showToast(
        L(
          `Counter ${counterNum} status set to ${statusLabels[nextStatus]}`,
          `काउन्टर ${counterNum} स्थिति ${statusLabels[nextStatus]} मा अद्यावधिक गरियो`
        ),
        nextStatus === 'OPEN' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTogglingCounter(null);
    }
  };

  const toggleSeniorPriority = async (counterNum, currentPriority) => {
    if (togglingPriority !== null) return;
    const nextPriority = !currentPriority;
    setTogglingPriority(counterNum);
    try {
      const updated = await api.patch(`/departments/${department}/counters/${counterNum}`, {
        isSeniorPriority: nextPriority
      });
      onQueueUpdated(updated);
      showToast(
        L(
          `Counter ${counterNum} Senior/Priority mode ${nextPriority ? 'enabled' : 'disabled'}`,
          `काउन्टर ${counterNum} ज्येष्ठ नागरिक प्राथमिकता ${nextPriority ? 'सक्रिय' : 'बन्द'} गरियो`
        ),
        'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setTogglingPriority(null);
    }
  };

  const handleApplySettings = async (e) => {
    e.preventDefault();
    try {
      const updated = await api.patch(`/departments/${department}/settings`, {
        estimatedWaitMinutesPerPerson: Number(avgDuration) || 4,
        onlineBookingEnabled,
        dailyOnlineQuota: Math.max(0, Number(dailyOnlineQuota) || 0),
        arrivalBufferMinutes: Math.max(0, Math.min(60, Number(arrivalBufferMinutes) || 0)),
        deskStatus,
        counterNumber: primaryCounter,
        activeNotice: {
          en: deskNoticeEn.trim(),
          ne: deskNoticeNe.trim()
        }
      });
      onQueueUpdated(updated);
      showToast(
        deskNoticeEn.trim() || deskNoticeNe.trim()
          ? L('Counter settings applied & broadcast.', 'काउन्टर सेटिङ लागू गरियो।')
          : L('Notice cleared & desk settings applied.', 'सूचना हटाइयो र सेटिङ लागू गरियो।')
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const counters = activeDeptData?.counters || [];

  return (
    <div className="space-y-4">
      {/* Counter Roster Table */}
      <div className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2.5 font-bold text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
              <Server className="size-4" />
            </div>
            <span>
              {isNid
                ? L('Active Counter Roster — National ID (NID)', 'सक्रिय काउन्टर तालिका — राष्ट्रिय परिचयपत्र')
                : L('Active Counter Roster — Citizenship Division', 'सक्रिय काउन्टर तालिका — नागरिकता फाँट')}
            </span>
          </div>
          <span className="badge badge-sm bg-base-200 text-base-content/75 border border-base-300 py-2 px-2.5 font-semibold tabular-nums">
            {counters.length} {L('Terminals', 'टर्मिनल')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-sm text-xs sm:text-sm [&_:is(th,td):first-child]:pl-4 [&_:is(th,td):last-child]:pr-4 [&_th]:py-2.5 [&_td]:py-2.5">
            <thead>
              <tr className="border-b border-base-300/80 text-[11px] uppercase tracking-wider text-base-content/55">
                <th className="font-semibold">{L('Counter', 'काउन्टर')}</th>
                <th className="font-semibold">{L('Service Function', 'सेवा प्रकार')}</th>
                <th className="font-semibold">{L('Assigned Operator', 'काउन्टर अधिकृत')}</th>
                <th className="font-semibold">{L('Serving Token', 'सेवारत टोकन')}</th>
                <th className="font-semibold">{L('Priority Desk', 'प्राथमिकता डेस्क')}</th>
                <th className="font-semibold">{L('Status', 'स्थिति')}</th>
              </tr>
            </thead>
            <tbody>
              {counters.map((c) => {
                const isOpen = c.status === 'OPEN';
                const isBreak = c.status === 'ON_BREAK' || c.status === 'BREAK';
                return (
                  <tr key={c.counterNumber} className="hover:bg-base-200/40 transition-colors border-b border-base-300/50 last:border-b-0">
                    <td className="font-semibold whitespace-nowrap">Counter {c.counterNumber}</td>
                    <td className="text-base-content/80">{isNe ? c.functionNe || c.counterName : c.counterName}</td>
                    <td className="text-base-content/75">{c.officerName || 'Section Officer'}</td>
                    <td className="font-semibold tabular-nums">{tok(c.currentToken || activeDeptData?.serving)}</td>
                    <td>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          className="toggle toggle-xs toggle-primary"
                          checked={Boolean(c.isSeniorPriority)}
                          disabled={togglingPriority === c.counterNumber}
                          onChange={() => toggleSeniorPriority(c.counterNumber, c.isSeniorPriority)}
                          aria-label={`Toggle priority desk for Counter ${c.counterNumber}`}
                        />
                        <span className="text-[11px] font-medium text-base-content/70">
                          {c.isSeniorPriority ? L('Priority', 'प्राथमिकता') : L('Standard', 'सामान्य')}
                        </span>
                      </label>
                    </td>
                    <td>
                      <button
                        type="button"
                        disabled={togglingCounter === c.counterNumber}
                        onClick={() => cycleCounterStatus(c.counterNumber, c.status)}
                        title={L('Click to cycle counter status', 'स्थिति परिवर्तन गर्न क्लिक गर्नुहोस्')}
                        className="group inline-flex items-center gap-2 h-8 px-2.5 rounded-lg border border-base-300/80 bg-transparent hover:bg-base-200/60 text-xs font-medium text-base-content/85 whitespace-nowrap cursor-pointer active:scale-95 transition-all duration-150"
                      >
                        {togglingCounter === c.counterNumber ? (
                          <Loader2 className="size-3.5 animate-spin shrink-0 text-base-content/60" />
                        ) : (
                          <span
                            className={`size-2 rounded-full shrink-0 ${
                              isOpen
                                ? 'bg-emerald-500 animate-pulse'
                                : isBreak
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                          />
                        )}
                        <span>
                          {isOpen
                            ? L('Active', 'सक्रिय')
                            : isBreak
                            ? L('On Break', 'विश्राम')
                            : L('Closed', 'बन्द')}
                        </span>
                        <ArrowLeftRight className="size-3 opacity-40 group-hover:opacity-80 transition-opacity shrink-0" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Counter Terminal Settings Card */}
      <div className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-visible">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 flex items-center gap-2.5 font-bold text-xs sm:text-sm rounded-t-2xl">
          <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
            <Settings className="size-4" />
          </div>
          <span>{L('Counter Terminal Settings', 'काउन्टर टर्मिनल सेटिङ')}</span>
        </div>
        <form onSubmit={handleApplySettings} className="p-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Average Processing Duration (minutes)', 'औसत कार्य अवधि (मिनेट)')}
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={avgDuration}
                onChange={(e) => setAvgDuration(e.target.value)}
                className="input h-10 w-full bg-base-100 border-base-300 rounded-xl text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Desk Status', 'काउन्टर स्थिति')}
              </label>
              <SelectDropdown
                value={deskStatus}
                onChange={(e) => setDeskStatus(e.target.value)}
                options={[
                  { value: 'OPEN', label: L('Open — Accepting Citizens', 'खुला — सेवा सुचारु') },
                  { value: 'ON_BREAK', label: L('Short Break (विश्राम)', 'विश्राम') },
                  { value: 'CLOSED', label: L('Closed (बन्द)', 'बन्द') }
                ]}
              />
            </div>
          </div>

          {/* Online Booking & Daily Quota Controls */}
          <div className="p-3.5 rounded-xl bg-base-200/50 border border-base-300/80 grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
            <label className="flex items-center justify-between gap-3 h-10 px-3 rounded-xl bg-base-100 border border-base-300 cursor-pointer">
              <span className="text-xs font-semibold text-base-content">
                {L('Online Booking', 'अनलाइन बुकिङ')}
              </span>
              <input
                type="checkbox"
                checked={onlineBookingEnabled}
                onChange={(e) => setOnlineBookingEnabled(e.target.checked)}
                className="toggle toggle-sm toggle-primary"
              />
            </label>

            <div>
              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Daily Online Quota (0 = Unlimited)', 'दैनिक अनलाइन कोटा (० = असीमित)')}
              </label>
              <input
                type="number"
                min="0"
                max="500"
                value={dailyOnlineQuota}
                onChange={(e) => setDailyOnlineQuota(e.target.value)}
                className="input input-sm h-10 w-full bg-base-100 border-base-300 rounded-xl text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Arrival Buffer (minutes before turn)', 'आगमन बफर (पालो अघिको मिनेट)')}
              </label>
              <input
                type="number"
                min="0"
                max="60"
                value={arrivalBufferMinutes}
                onChange={(e) => setArrivalBufferMinutes(e.target.value)}
                className="input input-sm h-10 w-full bg-base-100 border-base-300 rounded-xl text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Department Ticker Notice — English', 'विभागीय सूचना — अङ्ग्रेजी')}
              </label>
              <textarea
                rows={2}
                value={deskNoticeEn}
                onChange={(e) => setDeskNoticeEn(e.target.value)}
                placeholder="e.g. Please bring original birth certificates for descent citizenship applications."
                className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Department Ticker Notice — Nepali', 'विभागीय सूचना — नेपाली')}
              </label>
              <textarea
                rows={2}
                value={deskNoticeNe}
                onChange={(e) => setDeskNoticeNe(e.target.value)}
                placeholder="उदा: वंशज नागरिकताको लागि जन्मदर्ताको मूल प्रमाणपत्र ल्याउनुहोस्।"
                className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
              />
            </div>
          </div>

          <div className="flex justify-end pt-0.5">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-xl border border-base-300 bg-base-200/50 hover:bg-base-200 text-base-content text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <Save className="size-3.5 text-base-content/70" />
              <span>{L('Apply Desk Settings', 'सेटिङ लागू गर्नुहोस्')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
