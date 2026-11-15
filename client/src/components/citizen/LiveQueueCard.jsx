import React from 'react';
import { Monitor, TicketCheck, Hash, Clock, Megaphone, MonitorCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import CrowdAdvisoryGauge from './CrowdAdvisoryGauge.jsx';

export default function LiveQueueCard({
  service,
  activeDept,
  activeChecklist,
  pulseServing,
  noticeMessage
}) {
  const { t, L, tok, num, pick, isNe } = useLanguage();

  const servingToken = activeDept?.serving || (service === 'nid' ? 'N-042' : 'C-118');
  const latestToken = activeDept?.latest || (service === 'nid' ? 'N-050' : 'C-125');
  const waitingCount = activeDept?.waiting ?? 7;
  const waitMins = activeDept?.estimatedWaitMinutes ?? 14;
  const crowdLevel = activeDept?.crowdLevel || 'high';

  const titleText =
    service === 'nid'
      ? L('National Identity Card — Live Status', 'राष्ट्रिय परिचयपत्र — प्रत्यक्ष स्थिति')
      : `${L('Citizenship Service — ', 'नागरिकता सेवा — ')}${pick(activeChecklist?.categoryTitle) || t('By Descent')}${L(' — Live Status', ' — प्रत्यक्ष स्थिति')}`;

  const counters = activeDept?.counters || [];
  const activeCounter = counters.find((c) => c.status === 'OPEN') || counters[0];
  const counterLabel = activeCounter
    ? isNe
      ? `काउन्टर ${num(activeCounter.counterNumber)} · कोठा ${num(activeCounter.roomNumber)} (बोलाइँदै)`
      : `Counter ${activeCounter.counterNumber} · Room ${activeCounter.roomNumber} (Now Calling)`
    : L('Counter 1 · Room 102 (Now Calling)', 'काउन्टर १ · कोठा १०२ (बोलाइँदै)');

  return (
    <div className="space-y-6">
      {/* Main Live Queue Card */}
      <div id="queueCard" className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        {/* Card Section Bar */}
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <Monitor className="size-4 text-primary shrink-0" />
            <span id="queueTitle">{titleText}</span>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-base-200 border border-base-300 text-base-content/70 px-3 py-1 rounded-full">
            <span className="inline-grid *:[grid-area:1/1]">
              <span className="status status-success status-xs animate-ping"></span>
              <span className="status status-success status-xs"></span>
            </span>
            <span>{t('MIS Real-Time Feed')}</span>
          </div>
        </div>

        {/* 4-Column Telemetry Grid */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Now Serving */}
          <div className="flex flex-col justify-between p-5 rounded-2xl bg-primary/5 dark:bg-primary/15 border border-primary/25">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-primary">
                {t('CURRENTLY SERVING')}
              </span>
              <span className="size-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                <TicketCheck className="size-4" />
              </span>
            </div>
            <div
              id="servingNum"
              className={`text-3xl sm:text-4xl font-extrabold text-primary my-2.5 tabular-nums transition-transform ${
                pulseServing ? 'scale-105 text-secondary' : ''
              }`}
            >
              {tok(servingToken)}
            </div>
            <div className="text-xs text-base-content/70 font-medium">{counterLabel}</div>
          </div>

          {/* Latest Issued Token */}
          <div className="flex flex-col justify-between p-5 rounded-2xl bg-base-200/50 border border-base-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-base-content/60">
                {t('LATEST TOKEN')}
              </span>
              <span className="size-8 rounded-lg bg-base-300/70 text-base-content/70 flex items-center justify-center shrink-0">
                <Hash className="size-4" />
              </span>
            </div>
            <div id="latestNum" className="text-3xl sm:text-4xl font-extrabold text-base-content my-2.5 tabular-nums">
              {tok(latestToken)}
            </div>
            <div className="text-xs text-base-content/70 font-medium">
              {isNe ? `${num(waitingCount)} जना सेवाग्राही लाममा` : `${waitingCount} waiting in queue`}
            </div>
          </div>

          {/* Estimated Wait */}
          <div className="flex flex-col justify-between p-5 rounded-2xl bg-base-200/50 border border-base-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-base-content/60">
                {t('ESTIMATED WAIT')}
              </span>
              <span className="size-8 rounded-lg bg-base-300/70 text-base-content/70 flex items-center justify-center shrink-0">
                <Clock className="size-4" />
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold text-base-content my-2.5 tabular-nums">
              {isNe ? `${num(waitMins)} मि.` : `${waitMins}m`}
            </div>
            <div className="text-xs text-base-content/70 font-medium">
              {L('Approx. 12-15 mins per token', 'प्रति टोकन करिब १२-१५ मिनेट')}
            </div>
          </div>

          {/* Crowd Advisory Gauge */}
          <CrowdAdvisoryGauge crowdLevel={crowdLevel} />
        </div>

        {/* Active Counters Footer Strip */}
        <div className="px-5 py-3.5 bg-base-200/50 border-t border-base-300 flex flex-wrap items-center gap-2.5 text-xs">
          <div className="inline-flex items-center gap-1.5 font-bold text-base-content/70 mr-1">
            <MonitorCheck className="size-4 text-primary" />
            <span>{L('Active Counters:', 'सक्रिय काउन्टरहरू:')}</span>
          </div>
          {counters.map((c) => {
            const isOpen = c.status === 'OPEN';
            const isBreak = c.status === 'ON_BREAK' || c.status === 'BREAK';
            return (
              <span
                key={c.counterNumber}
                className="badge badge-md bg-base-100 border-base-300 text-base-content text-xs gap-2 py-3 px-3 rounded-lg font-medium shadow-2xs"
              >
                <span
                  className={`status status-sm ${
                    isOpen ? 'status-success' : isBreak ? 'status-warning' : 'status-neutral'
                  }`}
                ></span>
                <span>{isNe ? `काउन्टर ${num(c.counterNumber)}` : `Counter ${c.counterNumber}`}</span>
                <span className="opacity-40">·</span>
                <strong className="font-bold tabular-nums">
                  {isBreak
                    ? L('Break', 'विश्राम')
                    : !isOpen
                    ? L('Closed', 'बन्द')
                    : tok(c.currentToken || servingToken)}
                </strong>
              </span>
            );
          })}
        </div>
      </div>

      {/* Urgent Notice Alert Bar */}
      <div
        id="noticeBar"
        role="alert"
        className="alert bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800 text-amber-950 dark:text-amber-200 rounded-2xl shadow-2xs p-5 flex items-center gap-3.5"
      >
        <div className="size-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
          <Megaphone className="size-5" />
        </div>
        <div className="text-xs sm:text-sm space-y-0.5">
          <strong id="noticeText" className="block font-bold">
            {noticeMessage}
          </strong>
          <span className="text-xs opacity-80 block">
            {t('Queue information supports planning; actual waiting time may vary.')}
          </span>
        </div>
      </div>
    </div>
  );
}
