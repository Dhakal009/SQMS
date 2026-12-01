import React from 'react';
import { Monitor, TicketCheck, Hash, Clock, Megaphone, MonitorCheck, AlertCircle, Users, DoorOpen, User } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import CrowdAdvisoryGauge from './CrowdAdvisoryGauge.jsx';

export default function LiveQueueCard({
  service,
  activeDept,
  activeChecklist,
  pulseServing,
  noticeMessage,
  loading = false,
  error = ''
}) {
  const { t, L, tok, num, pick, isNe } = useLanguage();

  const servingToken = activeDept?.serving || null;
  const latestToken = activeDept?.latest || null;
  const waitingCount = activeDept?.waiting ?? null;
  const waitMins = activeDept ? activeDept.estimatedWaitMinutes : undefined;
  const crowdLevel = activeDept?.crowdLevel || null;
  const rate = activeDept?.estimatedWaitMinutesPerPerson || 4;

  const titleText =
    service === 'nid'
      ? `${L('National Identity Card — ', 'राष्ट्रिय परिचयपत्र — ')}${pick(activeChecklist?.categoryTitle) || L('First-Time Enrollment', 'पहिलो पटक दर्ता')}${L(' — Live Status', ' — प्रत्यक्ष स्थिति')}`
      : `${L('Citizenship Service — ', 'नागरिकता सेवा — ')}${pick(activeChecklist?.categoryTitle) || t('By Descent')}${L(' — Live Status', ' — प्रत्यक्ष स्थिति')}`;

  const counters = activeDept?.counters || [];
  const openCount = activeDept?.openCounters ?? counters.filter((c) => c.status === 'OPEN').length;
  const activeCounter =
    counters.find((c) => c.counterNumber === activeDept?.lastCalledCounter) ||
    counters.find((c) => c.currentToken && servingToken && c.currentToken === servingToken) ||
    counters.find((c) => c.status === 'OPEN') ||
    counters[0];

  const counterLabel = !activeDept
    ? loading
      ? L('Syncing counter telemetry…', 'काउन्टर विवरण लोड हुँदैछ…')
      : '—'
    : openCount === 0
    ? L('All counters currently paused / closed', 'सबै काउन्टर हाल बन्द वा विश्राममा')
    : activeCounter
    ? isNe
      ? `काउन्टर ${num(activeCounter.counterNumber)} · कोठा ${num(activeCounter.roomNumber)} (बोलाइँदै)`
      : `Counter ${activeCounter.counterNumber} · Room ${activeCounter.roomNumber} (Now Calling)`
    : '—';

  return (
    <div className="space-y-5">
      {/* Main Live Queue Card */}
      <div id="queueCard" className="card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden">
        {/* Card Section Bar */}
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <Monitor className="size-4 text-primary shrink-0" />
            <span id="queueTitle">{titleText}</span>
          </div>
        </div>

        {!activeDept && !loading && error && (
          <div className="mx-5 mt-4 alert alert-warning alert-soft rounded-xl text-xs font-medium py-2.5 px-3.5 flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{L(`Live queue data unavailable: ${error}`, `प्रत्यक्ष लाइन विवरण उपलब्ध छैन: ${error}`)}</span>
          </div>
        )}

        {/* 4-Column Telemetry Grid */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Now Serving */}
          <div className="sqms-card-interactive flex flex-col justify-between p-5 rounded-2xl bg-primary/[0.04] dark:bg-primary/10 border border-primary/25 hover:border-primary/45 hover:shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-primary">
                {t('CURRENTLY SERVING')}
              </span>
              <span className="size-8 rounded-lg bg-primary/12 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                <TicketCheck className="size-4" />
              </span>
            </div>
            {!activeDept ? (
              loading ? (
                <div className="skeleton h-9 w-24 rounded-lg my-2.5" />
              ) : (
                <div id="servingNum" className="text-3xl sm:text-4xl font-extrabold text-primary my-2.5 tabular-nums">
                  —
                </div>
              )
            ) : (
              <div
                id="servingNum"
                key={servingToken}
                className={`text-3xl sm:text-4xl font-extrabold text-primary my-2.5 tabular-nums transition-transform duration-200 ${
                  pulseServing ? 'animate-token-pop text-secondary' : 'animate-pop-in'
                }`}
              >
                {tok(servingToken)}
              </div>
            )}
            <div className="text-xs text-base-content/70 font-medium">{counterLabel}</div>
          </div>

          {/* Latest Issued Token */}
          <div className="sqms-card-interactive flex flex-col justify-between p-5 rounded-2xl bg-base-200/35 border border-base-300/80 hover:border-primary/30 hover:shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-base-content/60">
                {t('LATEST TOKEN')}
              </span>
              <span className="size-8 rounded-lg bg-base-100 border border-base-300/80 text-base-content/65 flex items-center justify-center shrink-0">
                <Hash className="size-4" />
              </span>
            </div>
            {!activeDept ? (
              loading ? (
                <div className="skeleton h-9 w-24 rounded-lg my-2.5" />
              ) : (
                <div id="latestNum" className="text-3xl sm:text-4xl font-extrabold text-base-content my-2.5 tabular-nums">
                  —
                </div>
              )
            ) : (
              <div id="latestNum" key={latestToken} className="animate-pop-in text-3xl sm:text-4xl font-extrabold text-base-content my-2.5 tabular-nums">
                {tok(latestToken)}
              </div>
            )}
            <div className="text-xs text-base-content/70 font-medium">
              {waitingCount === null
                ? '—'
                : isNe
                ? `${num(waitingCount)} जना सेवाग्राही लाममा`
                : `${waitingCount} waiting in queue`}
            </div>
          </div>

          {/* Estimated Wait */}
          <div className="sqms-card-interactive flex flex-col justify-between p-5 rounded-2xl bg-base-200/35 border border-base-300/80 hover:border-primary/30 hover:shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-base-content/60">
                {t('ESTIMATED WAIT')}
              </span>
              <span className="size-8 rounded-lg bg-base-100 border border-base-300/80 text-base-content/65 flex items-center justify-center shrink-0">
                <Clock className="size-4" />
              </span>
            </div>
            {!activeDept ? (
              loading ? (
                <div className="skeleton h-9 w-24 rounded-lg my-2.5" />
              ) : (
                <div className="text-3xl sm:text-4xl font-extrabold text-base-content my-2.5 tabular-nums">
                  —
                </div>
              )
            ) : waitMins === null ? (
              <div className="text-2xl sm:text-3xl font-extrabold text-base-content/75 my-2.5">
                {L('Paused', 'स्थगित')}
              </div>
            ) : (
              <div className="text-3xl sm:text-4xl font-extrabold text-base-content my-2.5 tabular-nums">
                {isNe ? `${num(waitMins)} मि.` : `${waitMins}m`}
              </div>
            )}
            <div className="text-xs text-base-content/70 font-medium">
              {!activeDept
                ? '—'
                : waitMins === null
                ? L('No open counters at the moment', 'हाल कुनै काउन्टर खुला छैन')
                : L(
                    `Approx. ${rate} mins per token · ${openCount} ${openCount === 1 ? 'counter' : 'counters'} open`,
                    `प्रति टोकन करिब ${num(rate)} मिनेट · ${num(openCount)} काउन्टर खुला`
                  )}
            </div>
          </div>

          {/* Crowd Advisory Gauge */}
          {crowdLevel ? (
            <CrowdAdvisoryGauge crowdLevel={crowdLevel} />
          ) : (
            <div className="sqms-card-interactive flex flex-col justify-between p-5 rounded-2xl bg-base-200/35 border border-base-300/80">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-base-content/60">
                  {t('Crowd Level')}
                </span>
                <span className="size-8 rounded-lg bg-base-100 border border-base-300/80 text-base-content/65 flex items-center justify-center shrink-0">
                  <Users className="size-4" />
                </span>
              </div>
              {loading ? (
                <div className="skeleton h-8 w-24 rounded-lg my-3" />
              ) : (
                <div className="my-3 text-2xl font-extrabold text-base-content/50">—</div>
              )}
              <div className="text-xs text-base-content/70 font-medium">
                {loading ? L('Loading advisory…', 'विवरण लोड हुँदैछ…') : '—'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dedicated Active Counters Section */}
      {counters.length > 0 && (
        <div className="card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-base-300/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="size-9 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                <MonitorCheck className="size-4.5" />
              </span>
              <div>
                <div className="font-bold text-xs sm:text-sm text-base-content leading-tight">
                  {L('Active Counters', 'सक्रिय काउन्टरहरू')}
                </div>
                <div className="text-[11px] text-base-content/55 mt-0.5">
                  {L('Live desk status & currently serving token per counter', 'प्रत्येक काउन्टरको प्रत्यक्ष स्थिति र हाल सेवा भइरहेको टोकन')}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 rounded-full tabular-nums">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {isNe
                  ? `${num(openCount)} / ${num(counters.length)} खुला`
                  : `${openCount} / ${counters.length} Open`}
              </span>
            </span>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {counters.map((c) => {
              const isOpen = c.status === 'OPEN';
              const isBreak = c.status === 'ON_BREAK' || c.status === 'BREAK';
              const isNowCalling = isOpen && activeDept?.lastCalledCounter === c.counterNumber;
              const displayToken = isOpen ? c.currentToken || servingToken || null : null;

              return (
                <div
                  key={c.counterNumber}
                  className={`sqms-card-interactive flex flex-col justify-between gap-3.5 p-4 rounded-2xl border transition-all duration-200 ${
                    isNowCalling
                      ? 'bg-primary/[0.04] dark:bg-primary/10 border-primary/40 shadow-xs'
                      : isOpen
                      ? 'bg-base-200/35 border-base-300/85 hover:border-primary/35 hover:shadow-sm'
                      : 'bg-base-200/25 border-base-300/70 opacity-85'
                  }`}
                >
                  {/* Top Row: Counter Identity + Status Pill */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-base-content">
                        {isNe ? `काउन्टर ${num(c.counterNumber)}` : `Counter ${c.counterNumber}`}
                      </span>
                      {c.roomNumber && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-base-content/60 bg-base-100 border border-base-300/80 px-2 py-0.5 rounded-md">
                          <DoorOpen className="size-3 shrink-0" />
                          <span>{isNe ? `कोठा ${num(c.roomNumber)}` : `Room ${c.roomNumber}`}</span>
                        </span>
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold shrink-0 ${
                        isOpen
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                          : isBreak
                          ? 'bg-amber-500/12 border-amber-500/30 text-amber-800 dark:text-amber-300'
                          : 'bg-base-200 border-base-300 text-base-content/55'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          isOpen
                            ? 'bg-emerald-500 animate-pulse'
                            : isBreak
                            ? 'bg-amber-500'
                            : 'bg-base-content/35'
                        }`}
                      />
                      <span>
                        {isOpen
                          ? L('Open', 'खुला')
                          : isBreak
                          ? L('On Break', 'विश्राम')
                          : L('Closed', 'बन्द')}
                      </span>
                    </span>
                  </div>

                  {/* Middle: Desk Function, Officer & Priority Tag */}
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-base-content/75 leading-relaxed line-clamp-2">
                      {isNe ? c.functionNe || c.counterName : c.counterName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-base-content/55">
                      {c.officerName && (
                        <span className="inline-flex items-center gap-1">
                          <User className="size-3 shrink-0" />
                          <span>{c.officerName}</span>
                        </span>
                      )}
                      {c.isSeniorPriority && (
                        <span className="badge badge-xs bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-bold py-1.5 px-2">
                          {L('Senior / Priority', 'ज्येष्ठ / प्राथमिकता')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bottom Strip: Currently Serving Token */}
                  <div className="pt-3 border-t border-base-300/75 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-base-content/55">
                      {isNowCalling
                        ? L('Now Calling', 'हाल बोलाउँदै')
                        : L('Serving Token', 'सेवा टोकन')}
                    </span>
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-sm font-black tabular-nums ${
                        isNowCalling
                          ? 'bg-primary text-primary-content border-primary shadow-2xs'
                          : isOpen
                          ? 'bg-base-100 border-primary/25 text-primary'
                          : 'bg-base-200/70 border-base-300 text-base-content/45'
                      }`}
                    >
                      {displayToken ? tok(displayToken) : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Urgent Notice Alert Bar */}
      {noticeMessage && (
        <div
          id="noticeBar"
          role="alert"
          className="alert bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300/60 dark:border-amber-800/60 text-amber-950 dark:text-amber-200 rounded-2xl shadow-2xs p-4 sm:p-5 flex items-center gap-3.5"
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
      )}
    </div>
  );
}
