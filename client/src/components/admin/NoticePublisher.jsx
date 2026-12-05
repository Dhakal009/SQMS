import React, { useState, useEffect } from 'react';
import { Megaphone, Trash2, Send } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function NoticePublisher({
  department,
  announcements,
  setAnnouncements,
  showToast
}) {
  const { L, pick } = useLanguage();
  const { user } = useAuth();
  const isSupervisor = user?.role === 'SUPERVISOR';

  const [dispatchNo, setDispatchNo] = useState('');
  const [priority, setPriority] = useState('URGENT');
  const [targetDepartment, setTargetDepartment] = useState(department);
  const [headlineEn, setHeadlineEn] = useState('');
  const [headlineNe, setHeadlineNe] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentNe, setContentNe] = useState('');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    setTargetDepartment(department);
  }, [department]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!headlineEn.trim() || !contentEn.trim() || publishing) return;
    setPublishing(true);
    try {
      const created = await api.post('/announcements', {
        dispatchNo: dispatchNo.trim(),
        title: {
          en: headlineEn.trim(),
          ne: headlineNe.trim() || headlineEn.trim()
        },
        body: {
          en: contentEn.trim(),
          ne: contentNe.trim() || contentEn.trim()
        },
        targetDepartment,
        priority
      });
      setAnnouncements((prev) => {
        if (prev.some((a) => a._id === created._id)) return prev;
        return [created, ...prev];
      });
      setDispatchNo('');
      setHeadlineEn('');
      setHeadlineNe('');
      setContentEn('');
      setContentNe('');
      showToast(L('Official circular notice published.', 'आधिकारिक परिपत्र सूचना प्रकाशित गरियो।'));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/announcements/${id}`);
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
      showToast(L('Circular notice removed.', 'सूचना हटाइयो।'), 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const visibleAnnouncements = announcements.filter(
    (a) => a.targetDepartment === department || a.targetDepartment === 'all'
  );

  const targetOptions = isSupervisor
    ? [
        { value: 'all', label: L('All Divisions', 'सबै शाखा') },
        { value: 'citizenship', label: L('Citizenship Service', 'नागरिकता सेवा') },
        { value: 'nid', label: L('National Identity Card (NID)', 'राष्ट्रिय परिचयपत्र (NID)') }
      ]
    : [
        {
          value: department,
          label:
            department === 'nid'
              ? L('National Identity Card (NID)', 'राष्ट्रिय परिचयपत्र (NID)')
              : L('Citizenship Service', 'नागरिकता सेवा')
        }
      ];

  const priorityOptions = [
    { value: 'ROUTINE', label: L('ROUTINE', 'सामान्य') },
    { value: 'URGENT', label: L('URGENT', 'अत्यावश्यक') },
    { value: 'CRITICAL', label: L('CRITICAL', 'अति जरुरी') }
  ];

  return (
    <div className="space-y-5">
      {/* Publish Notice Form Card */}
      <div className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-visible">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 flex items-center gap-2.5 font-bold text-xs sm:text-sm rounded-t-2xl">
          <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
            <Megaphone className="size-4" />
          </div>
          <span>{L('Publish Circular Notice', 'सूचना तथा परिपत्र प्रकाशन')}</span>
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Dispatch No. (optional)', 'चलानी नं. (वैकल्पिक)')}
              </label>
              <input
                type="text"
                value={dispatchNo}
                onChange={(e) => setDispatchNo(e.target.value)}
                placeholder={L('Auto-generated if blank', 'खाली राखेमा स्वतः बन्ने')}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Target Division', 'लक्षित शाखा')}
              </label>
              <SelectDropdown
                value={targetDepartment}
                onChange={(e) => setTargetDepartment(e.target.value)}
                options={targetOptions}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Priority', 'प्राथमिकता')}
              </label>
              <SelectDropdown
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                options={priorityOptions}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Headline (English)', 'सूचना शीर्षक (अङ्ग्रेजी)')}
              </label>
              <input
                type="text"
                value={headlineEn}
                onChange={(e) => setHeadlineEn(e.target.value)}
                placeholder={L('Enter notice headline in English…', 'सूचनाको अङ्ग्रेजी शीर्षक लेख्नुहोस्…')}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Headline (Nepali — optional)', 'सूचना शीर्षक (नेपाली — वैकल्पिक)')}
              </label>
              <input
                type="text"
                value={headlineNe}
                onChange={(e) => setHeadlineNe(e.target.value)}
                placeholder={L('Enter Nepali headline…', 'नेपाली शीर्षक लेख्नुहोस्…')}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Circular Content (English)', 'व्यहोरा (अङ्ग्रेजी)')}
              </label>
              <textarea
                rows={3}
                value={contentEn}
                onChange={(e) => setContentEn(e.target.value)}
                placeholder={L('Enter official circular details in English…', 'परिपत्रको अङ्ग्रेजी व्यहोरा लेख्नुहोस्…')}
                className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Circular Content (Nepali — optional)', 'व्यहोरा (नेपाली — वैकल्पिक)')}
              </label>
              <textarea
                rows={3}
                value={contentNe}
                onChange={(e) => setContentNe(e.target.value)}
                placeholder={L('Enter official circular details in Nepali…', 'नेपाली व्यहोरा लेख्नुहोस्…')}
                className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={publishing}
              className="btn btn-sm h-10 px-5 btn-primary rounded-xl font-semibold gap-2"
            >
              <Send className="size-3.5" />
              <span>{L('Publish Notice', 'सूचना प्रकाशित गर्नुहोस्')}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Active Notices Table */}
      <div className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2.5 font-bold text-xs sm:text-sm">
          <span>
            {department === 'nid'
              ? L('Active Notices — NID Division', 'सक्रिय सूचनाहरू — राष्ट्रिय परिचयपत्र फाँट')
              : L('Active Notices — Citizenship Division', 'सक्रिय सूचनाहरू — नागरिकता फाँट')}
          </span>
          <span className="badge badge-sm bg-base-200 text-base-content/75 border border-base-300 py-2 px-2.5 tabular-nums font-semibold">
            {visibleAnnouncements.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-zebra text-xs sm:text-sm [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
            <thead>
              <tr className="bg-base-200 text-base-content/70">
                <th>{L('Dispatch No.', 'चलानी नं.')}</th>
                <th>{L('Division / Priority', 'शाखा / प्राथमिकता')}</th>
                <th>{L('Headline', 'सूचना शीर्षक')}</th>
                <th>{L('Signatory', 'हस्ताक्षरकर्ता')}</th>
                <th>{L('Status', 'स्थिति')}</th>
              </tr>
            </thead>
            <tbody>
              {visibleAnnouncements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-base-content/55">
                    {L('No active circulars for this division.', 'यस शाखाका लागि सक्रिय सूचना छैन।')}
                  </td>
                </tr>
              ) : (
                visibleAnnouncements.map((ann) => {
                  const priorityCls =
                    ann.priority === 'CRITICAL'
                      ? 'badge-soft badge-error border-error/25'
                      : ann.priority === 'URGENT'
                      ? 'badge-soft badge-warning border-warning/25'
                      : 'badge-soft badge-info border-info/25';
                  return (
                    <tr key={ann._id} className="animate-msg-in">
                      <td className="font-mono whitespace-nowrap">{ann.dispatchNo || '—'}</td>
                      <td className="whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`badge badge-xs border font-semibold py-2 px-2 ${priorityCls}`}>
                            {ann.priority || 'ROUTINE'}
                          </span>
                          <span className="text-[11px] font-medium text-base-content/60 uppercase">
                            {ann.targetDepartment || 'all'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="font-bold">{pick(ann.title)}</div>
                        <div className="text-xs text-base-content/70 mt-0.5">{pick(ann.body)}</div>
                      </td>
                      <td>{ann.signatoryName || '—'}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="badge badge-sm badge-soft badge-success border border-success/25 font-semibold py-2.5 px-2.5">
                            {L('Live', 'प्रत्यक्ष')}
                          </span>
                          <button
                            type="button"
                            aria-label="Delete notice"
                            onClick={() => handleDelete(ann._id)}
                            className="btn btn-xs btn-square btn-ghost text-error active:scale-95 transition-transform"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
