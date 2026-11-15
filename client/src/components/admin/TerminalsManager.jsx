import React, { useState } from 'react';
import { Server, Settings, Save } from 'lucide-react';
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
  const [deskStatus, setDeskStatus] = useState('OPEN');
  const [deskNotice, setDeskNotice] = useState(activeDeptData?.activeNotice?.en || '');

  const cycleCounterStatus = async (counterNum, currentStatus) => {
    const order = ['OPEN', 'ON_BREAK', 'CLOSED'];
    const nextStatus = order[(order.indexOf(currentStatus) + 1) % order.length];
    try {
      const updated = await api.patch(`/departments/${department}/counters/${counterNum}`, {
        status: nextStatus
      });
      onQueueUpdated(updated);
      showToast(
        L(
          `Counter ${counterNum} status set to ${nextStatus}`,
          `काउन्टर ${counterNum} स्थिति ${nextStatus} मा बदल्न सफल`
        ),
        'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleApplySettings = async (e) => {
    e.preventDefault();
    try {
      const updated = await api.patch(`/departments/${department}/settings`, {
        estimatedWaitMinutesPerPerson: Number(avgDuration) || 4,
        deskStatus,
        counterNumber: primaryCounter,
        activeNotice: deskNotice.trim()
          ? { en: deskNotice.trim(), ne: deskNotice.trim() }
          : undefined
      });
      onQueueUpdated(updated);
      showToast(L('Counter settings applied & broadcast.', 'काउन्टर सेटिङ लागू गरियो।'));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const counters = activeDeptData?.counters || [];

  return (
    <div className="space-y-5">
      {/* Counter Roster Table */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <Server className="size-4 text-primary" />
          <span>
            {isNid
              ? L('Active Counter Roster — National ID (NID)', 'सक्रिय काउन्टर तालिका — राष्ट्रिय परिचयपत्र')
              : L('Active Counter Roster — Citizenship Division', 'सक्रिय काउन्टर तालिका — नागरिकता फाँट')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-zebra text-xs sm:text-sm [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
            <thead>
              <tr className="bg-base-200 text-base-content/70">
                <th>{L('Counter', 'काउन्टर')}</th>
                <th>{L('Service Function', 'सेवा प्रकार')}</th>
                <th>{L('Assigned Operator', 'काउन्टर अधिकृत')}</th>
                <th>{L('Serving Token', 'सेवारत टोकन')}</th>
                <th>{L('Status (Click to Toggle)', 'स्थिति')}</th>
              </tr>
            </thead>
            <tbody>
              {counters.map((c) => {
                const isOpen = c.status === 'OPEN';
                const isBreak = c.status === 'ON_BREAK' || c.status === 'BREAK';
                return (
                  <tr key={c.counterNumber}>
                    <td className="font-bold whitespace-nowrap">Counter {c.counterNumber}</td>
                    <td>{isNe ? c.functionNe || c.counterName : c.counterName}</td>
                    <td>{c.officerName || 'Section Officer'}</td>
                    <td className="font-bold tabular-nums">{tok(c.currentToken || activeDeptData?.serving)}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => cycleCounterStatus(c.counterNumber, c.status)}
                        className={`badge badge-md font-bold cursor-pointer whitespace-nowrap gap-1.5 py-2.5 px-3 rounded-lg ${
                          isOpen
                            ? 'badge-success text-white'
                            : isBreak
                            ? 'badge-warning text-amber-950'
                            : 'badge-error text-white'
                        }`}
                      >
                        <span className="status status-xs bg-current"></span>
                        <span>
                          {isOpen
                            ? L('Active (सक्रिय)', 'सक्रिय')
                            : isBreak
                            ? L('Break (विश्राम)', 'विश्राम')
                            : L('Closed (बन्द)', 'बन्द')}
                        </span>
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
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <Settings className="size-4 text-primary" />
          <span>{L('Counter Terminal Settings', 'काउन्टर टर्मिनल सेटिङ')}</span>
        </div>
        <form onSubmit={handleApplySettings} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Average Processing Duration (minutes)', 'औसत कार्य अवधि (मिनेट)')}
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={avgDuration}
                onChange={(e) => setAvgDuration(e.target.value)}
                className="input h-11 w-full bg-base-100 border-base-300 rounded-xl text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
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

          <div>
            <label className="block text-xs font-bold mb-1.5">
              {L('Department Ticker Notice (Visible on Citizen Portal)', 'विभागीय सूचना (नागरिक पोर्टलमा देखिने)')}
            </label>
            <textarea
              rows={2}
              value={deskNotice}
              onChange={(e) => setDeskNotice(e.target.value)}
              placeholder="e.g. Please bring original birth certificates for descent citizenship applications."
              className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-sm"
            />
          </div>

          <button type="submit" className="btn btn-md btn-primary rounded-xl font-bold gap-2">
            <Save className="size-4" />
            <span>{L('Apply Desk Settings', 'सेटिङ लागू गर्नुहोस्')}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
