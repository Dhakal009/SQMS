import React from 'react';
import { BarChart3, Award } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import AuditTrailTable from './AuditTrailTable.jsx';

export default function AnalyticsCharts({
  department,
  statsData,
  activeDeptData,
  auditLogs
}) {
  const { L, num } = useLanguage();
  const isNid = department === 'nid';

  const hourly = statsData?.hourlyVolume || [
    { label: '10 AM', val: 18, height: '45%' },
    { label: '11 AM', val: 32, height: '80%', peak: true },
    { label: '12 PM', val: 28, height: '70%' },
    { label: '1 PM', val: 22, height: '55%' },
    { label: '2 PM', val: 19, height: '48%' },
    { label: '3 PM', val: 14, height: '35%' },
    { label: '4 PM', val: 9, height: '22%' }
  ];

  const counters = activeDeptData?.counters || [];

  return (
    <div className="space-y-5">
      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('TOTAL SERVED TODAY', 'कुल आज सेवा पाएका')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-primary my-1.5 tabular-nums">
            {num(statsData?.totalServedToday || (isNid ? 96 : 142))}
          </div>
          <div className="text-xs text-base-content/60">{L('Citizens processed', 'सेवाग्राही')}</div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('AVG QUEUE WAIT TIME', 'औसत पर्खने समय')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-base-content my-1.5 tabular-nums">
            {statsData?.avgWaitMinutes || 14.2} m
          </div>
          <div className="text-xs text-base-content/60">{L('-2.3m from yesterday', 'हिजो भन्दा कम')}</div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('AVG SERVICE DURATION', 'औसत सेवा समय')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-base-content my-1.5 tabular-nums">
            {statsData?.avgServiceMinutes || 6.4} m
          </div>
          <div className="text-xs text-base-content/60">{L('Standard: 7.0 mins', 'मानक: ७ मिनेट')}</div>
        </div>

        <div className="sqms-card-interactive card bg-base-100 border border-base-300 hover:border-primary/35 hover:shadow-md rounded-2xl p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-base-content/60">
            {L('DAILY CLEARANCE RATE', 'दैनिक कार्य सम्पादन दर')}
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 my-1.5 tabular-nums">94.8%</div>
          <div className="text-xs text-base-content/60">{L('High clearance', 'उच्च कार्य सम्पादन')}</div>
        </div>
      </div>

      {/* Hourly Traffic Volume Bar Chart */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <BarChart3 className="size-4 text-primary" />
            <span>
              {L(
                'Hourly Citizen Traffic Volume (10:00 AM – 5:00 PM)',
                'घण्टा अनुसार सेवाग्राही चाप (बिहान १०:०० – साँझ ५:००)'
              )}
            </span>
          </div>
          <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3">
            {L('Peak: 11 AM - 1 PM', 'उच्च चाप: ११–१ बजे')}
          </span>
        </div>

        <div className="p-5">
          <div className="h-44 flex items-end justify-between gap-3 pt-6 px-2 border-b border-base-300">
            {hourly.map((bar, idx) => (
              <div key={bar.label} className="flex-1 flex flex-col items-center h-full justify-end">
                <div
                  style={{ height: bar.height, animationDelay: `${idx * 45}ms` }}
                  className={`animate-bar-grow w-full max-w-12 rounded-t-xl flex items-start justify-center pt-1.5 text-[11px] font-bold text-white tabular-nums transition-transform duration-200 hover:brightness-110 ${
                    bar.peak ? 'bg-secondary' : 'bg-primary'
                  }`}
                >
                  {num(bar.val)}
                </div>
                <span className="text-[11px] font-semibold text-base-content/70 mt-2">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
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
                  <td className="font-bold tabular-nums">{num(c.tokensHandled || 48)}</td>
                  <td className="tabular-nums">{c.avgMins || '6.2 mins'}</td>
                  <td>
                    <span className="badge badge-sm badge-success font-bold whitespace-nowrap py-2.5 px-2.5">
                      {c.efficiency || '95% Efficient'}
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
