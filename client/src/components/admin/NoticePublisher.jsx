import React, { useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function NoticePublisher({
  department,
  announcements,
  setAnnouncements,
  showToast
}) {
  const { L, pick } = useLanguage();
  const [dispatchNo, setDispatchNo] = useState('च.नं. २०८३/८४-१४२');
  const [headline, setHeadline] = useState(
    'Special service counters arranged for festive season rush'
  );
  const [content, setContent] = useState(
    'Citizens are notified that additional verification stations are operational from 10:00 AM to 5:00 PM.'
  );

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!headline.trim() || !content.trim()) return;
    try {
      const created = await api.post('/announcements', {
        dispatchNo: dispatchNo.trim() || 'च.नं. २०८३/८४-१४२',
        title: { en: headline.trim(), ne: headline.trim() },
        body: { en: content.trim(), ne: content.trim() },
        targetDepartment: department,
        priority: 'URGENT'
      });
      setAnnouncements((prev) => [created, ...prev]);
      showToast(L('Official circular notice published.', 'आधिकारिक परिपत्र सूचना प्रकाशित गरियो।'));
    } catch (err) {
      showToast(err.message, 'error');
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

  return (
    <div className="space-y-5">
      {/* Publish Notice Form Card */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <Megaphone className="size-4 text-primary" />
          <span>{L('Publish Circular Notice', 'सूचना तथा परिपत्र प्रकाशन')}</span>
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Dispatch No. (चलानी नं.)', 'चलानी नं.')}
              </label>
              <input
                type="text"
                value={dispatchNo}
                onChange={(e) => setDispatchNo(e.target.value)}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Headline', 'सूचना शीर्षक')}
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">
              {L('Circular Content', 'व्यहोरा')}
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-sm"
              required
            />
          </div>

          <button type="submit" className="btn btn-md btn-primary rounded-xl font-bold">
            <span>{L('Publish Notice', 'सूचना प्रकाशित गर्नुहोस्')}</span>
          </button>
        </form>
      </div>

      {/* Active Notices Table */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          {department === 'nid'
            ? L('Active Notices — NID Division', 'सक्रिय सूचनाहरू — राष्ट्रिय परिचयपत्र फाँट')
            : L('Active Notices — Citizenship Division', 'सक्रिय सूचनाहरू — नागरिकता फाँट')}
        </div>

        <div className="overflow-x-auto">
          <table className="table table-zebra text-xs sm:text-sm [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
            <thead>
              <tr className="bg-base-200 text-base-content/70">
                <th>{L('Dispatch No.', 'चलानी नं.')}</th>
                <th>{L('Headline', 'सूचना शीर्षक')}</th>
                <th>{L('Signatory', 'हस्ताक्षरकर्ता')}</th>
                <th>{L('Status', 'स्थिति')}</th>
              </tr>
            </thead>
            <tbody>
              {announcements.map((ann) => (
                <tr key={ann._id} className="animate-msg-in">
                  <td className="font-mono whitespace-nowrap">{ann.dispatchNo || 'च.नं. २०८३-१४२'}</td>
                  <td>
                    <div className="font-bold">{pick(ann.title)}</div>
                    <div className="text-xs text-base-content/70 mt-0.5">{pick(ann.body)}</div>
                  </td>
                  <td>{ann.signatoryName || 'K. Bhusal'}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="badge badge-sm badge-success font-bold py-2.5 px-2.5">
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
