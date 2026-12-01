import React from 'react';
import { BarChart3, Award } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { OFFICE_INFO } from '../../assets/officeInfo.js';
import AuditTrailTable from './AuditTrailTable.jsx';

export default function AnalyticsCharts({
  department,
  statsData,
  activeDeptData,
  auditLogs
}) {
  const { L, num } = useLanguage();

  const hourly = statsData?.hourlyVolume || [];
  const hasHourlyTraffic = hourly.some((bar) => bar.val > 0);
  const counters = statsData?.counters || activeDeptData?.counters || [];
  const targetServiceMins = statsData?.targetServiceMinutes ?? activeDeptData?.estimatedWaitMinutesPerPerson ?? 4;

  return (
    <div className="space-y-5">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('TOTAL SERVED TODAY', 'कुल आज सेवा पाएका')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-primary my-1.5 tabular-nums">
            {statsData?.totalServedToday != null ? num(statsData.totalServedToday) : '—'}
          </div>
          <div className="text-xs text-base-content/60">{L('Completed tokens today', 'आज सम्पन्न टोकन')}</div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('AVG QUEUE WAIT TIME', 'औसत पर्खने समय')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-base-content my-1.5 tabular-nums">
            {statsData?.avgWaitMinutes != null ? `${num(statsData.avgWaitMinutes)} m` : '—'}
          </div>
          <div className="text-xs text-base-content/60">
            {statsData?.avgWaitMinutes != null
              ? L("Today's queue average", 'आजको औसत प्रतीक्षा')
              : L('No call data yet today', 'आजको डेटा उपलब्ध छैन')}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('AVG SERVICE DURATION', 'औसत सेवा समय')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-base-content my-1.5 tabular-nums">
            {statsData?.avgServiceMinutes != null ? `${num(statsData.avgServiceMinutes)} m` : '—'}
          </div>
          <div className="text-xs text-base-content/60">
            {L(`Target: ${targetServiceMins} mins`, `लक्ष्य: ${num(targetServiceMins)} मिनेट`)}
          </div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('DAILY CLEARANCE RATE', 'दैनिक कार्य सम्पादन दर')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 my-1.5 tabular-nums">
            {statsData?.clearanceRate != null ? `${num(statsData.clearanceRate)}%` : '—'}
          </div>
          <div className="text-xs text-base-content/60">
            {statsData?.clearanceRate != null
              ? L(
                  `${statsData.totalCompletedToday ?? 0} completed · ${statsData.totalSkippedToday ?? 0} skipped`,
                  `${num(statsData.totalCompletedToday ?? 0)} सम्पन्न · ${num(statsData.totalSkippedToday ?? 0)} अनुपस्थित`
                )
              : L('No finalized tokens yet', 'आज सम्पन्न टोकन छैन')}
          </div>
        </div>
      </div>

      {/* Hybrid Online vs Walk-In & Payment Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card bg-base-100 border border-base-300 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-base-content/60">
            {L('ONLINE BOOKINGS TODAY', 'आजका अनलाइन बुकिङ')}
          </div>
          <div className="text-2xl font-extrabold text-sky-600 dark:text-sky-400 my-1 tabular-nums">
            {num(statsData?.onlineCount ?? 0)}
          </div>
          <div className="text-xs text-base-content/60">
            {L(
              `${statsData?.totalCancelledToday ?? 0} cancelled today`,
              `${num(statsData?.totalCancelledToday ?? 0)} रद्द`
            )}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-base-content/60">
            {L('WALK-IN OFFICE TOKENS', 'कार्यालय वाक-इन टोकन')}
          </div>
          <div className="text-2xl font-extrabold text-base-content my-1 tabular-nums">
            {num(statsData?.walkInCount ?? 0)}
          </div>
          <div className="text-xs text-base-content/60">
            {L('Issued at office counter', 'काउन्टरबाट जारी')}
          </div>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase text-base-content/60">
            {L('VERIFIED PAYMENTS TODAY', 'आज प्रमाणित भुक्तानी')}
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 my-1 tabular-nums">
            {L(`NPR ${statsData?.paidTotalNprToday ?? 0}`, `रु. ${num(statsData?.paidTotalNprToday ?? 0)}`)}
          </div>
          <div className="text-xs text-base-content/60">
            {L(
              `${statsData?.paidCountToday ?? 0} verified receipts`,
              `${num(statsData?.paidCountToday ?? 0)} प्रमाणित रसिद`
            )}
          </div>
        </div>
      </div>

      {/* Hourly Traffic Volume Bar Chart */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <BarChart3 className="size-4 text-primary" />
            <span>
              {L(
                `Hourly Citizen Traffic Volume (${OFFICE_INFO.hours.shortEn})`,
                `घण्टा अनुसार सेवाग्राही चाप (${OFFICE_INFO.hours.shortNe})`
              )}
            </span>
          </div>
          <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3">
            {statsData?.peakHourLabel
              ? L(`Peak: ${statsData.peakHourLabel}`, `उच्च चाप: ${num(statsData.peakHourLabel)}`)
              : L('No traffic yet today', 'आज हालसम्म चाप छैन')}
          </span>
        </div>

        <div className="p-5">
          {!hourly.length || !hasHourlyTraffic ? (
            <div className="h-44 flex items-center justify-center text-xs sm:text-sm text-base-content/55 border border-dashed border-base-300 rounded-xl">
              {L('No hourly token volume recorded for today yet.', 'आजको घण्टागत टोकन तथ्याङ्क उपलब्ध छैन।')}
            </div>
          ) : (
            <div className="h-44 flex items-end justify-between gap-3 pt-6 px-2 border-b border-base-300">
              {hourly.map((bar, idx) => (
                <div key={bar.label} className="flex-1 flex flex-col items-center h-full justify-end">
                  <div
                    style={{ height: bar.height, animationDelay: `${idx * 45}ms` }}
                    className={`animate-bar-grow w-full max-w-12 rounded-t-xl flex items-start justify-center pt-1.5 text-[11px] font-bold text-white tabular-nums transition-transform duration-200 hover:brightness-110 ${
                      bar.peak ? 'bg-secondary' : 'bg-primary'
                    }`}
                  >
                    {bar.val > 0 ? num(bar.val) : ''}
                  </div>
                  <span className="text-[11px] font-semibold text-base-content/70 mt-2">
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Counter Efficiency Table */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <Award className="size-4 text-primary" />
          <span>{L('Counter Station Clearance & Output', 'काउन्टर कार्य सम्पादन विवरण')}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-zebra text-xs sm:text-sm [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
            <thead>
              <tr className="bg-base-200 text-base-content/70">
                <th>{L('Counter', 'काउन्टर')}</th>
                <th>{L('Station Function', 'सेवा प्रकार')}</th>
                <th>{L('Officer in Charge', 'जिम्मेवार अधिकृत')}</th>
                <th>{L('Tokens Handled', 'सेवा दिइएको टोकन')}</th>
                <th>{L('Avg Processing', 'औसत समय')}</th>
                <th>{L('Efficiency', 'प्रभावकारिता')}</th>
              </tr>
            </thead>
            <tbody>
              {counters.map((c) => (
                <tr key={c.counterNumber}>
                  <td className="font-bold whitespace-nowrap">Counter {c.counterNumber}</td>
                  <td>{c.counterName}</td>
                  <td>{c.officerName || 'Section Officer'}</td>
                  <td className="font-bold tabular-nums">{num(c.tokensHandled ?? 0)}</td>
                  <td className="tabular-nums">{c.avgMins || '—'}</td>
                  <td>
                    <span className="badge badge-sm badge-success font-bold whitespace-nowrap py-2.5 px-2.5">
                      {c.efficiency || '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail Log */}
      <AuditTrailTable department={department} auditLogs={auditLogs} />
    </div>
  );
}
