import React, { useMemo, useState } from 'react';
import {
  Download,
  QrCode,
  Search,
  Ticket,
  FileText,
  Loader2,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  OFFICIAL_RECEIPT_STORAGE_KEY,
  openOfficialReceiptPage
} from './OfficialReceiptPage.jsx';

const ACTIVE_TICKET_STORAGE_KEY = 'sqms_active_ticket_v1';
const RECEIPTS_STORAGE_KEY = 'sqms_checklist_receipts_v1';

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function loadSavedEntries() {
  const entries = [];
  const seen = new Set();

  const addEntry = (ticket, payment, departmentCode, categoryTitle) => {
    if (!ticket && !payment) return;
    const key =
      ticket?._id ||
      payment?.receiptId ||
      ticket?.bookingCode ||
      ticket?.tokenString ||
      `${payment?.category || 'cat'}-${payment?.verifiedAt || ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({
      id: key,
      ticket: ticket || null,
      payment: payment || null,
      departmentCode:
        departmentCode ||
        ticket?.departmentCode ||
        (String(payment?.category || '').startsWith('nid') ? 'nid' : 'citizenship'),
      categoryTitle: categoryTitle || null
    });
  };

  let activeTicket = null;
  let receiptsMap = {};
  let lastReceipt = null;

  try {
    activeTicket = JSON.parse(localStorage.getItem(ACTIVE_TICKET_STORAGE_KEY) || 'null');
  } catch {
    activeTicket = null;
  }
  try {
    receiptsMap = JSON.parse(localStorage.getItem(RECEIPTS_STORAGE_KEY) || '{}') || {};
  } catch {
    receiptsMap = {};
  }
  try {
    lastReceipt = JSON.parse(localStorage.getItem(OFFICIAL_RECEIPT_STORAGE_KEY) || 'null');
  } catch {
    lastReceipt = null;
  }

  if (activeTicket) {
    const receiptValues = Object.values(receiptsMap);
    const matchedPayment =
      (activeTicket.category && receiptsMap[activeTicket.category]) ||
      receiptValues.find(
        (r) =>
          (r?.token?._id && r.token._id === activeTicket._id) ||
          (activeTicket.paymentRef && r?.receiptId === activeTicket.paymentRef)
      ) ||
      null;
    addEntry(activeTicket, matchedPayment, activeTicket.departmentCode, null);
  }

  if (lastReceipt && (lastReceipt.ticket || lastReceipt.payment)) {
    addEntry(
      lastReceipt.ticket,
      lastReceipt.payment,
      lastReceipt.departmentCode,
      lastReceipt.categoryTitle
    );
  }

  Object.entries(receiptsMap).forEach(([catKey, rec]) => {
    if (!rec) return;
    addEntry(
      rec.token || null,
      { ...rec, category: rec.category || catKey },
      rec.token?.departmentCode || (String(catKey).startsWith('nid') ? 'nid' : 'citizenship'),
      null
    );
  });

  return entries;
}

export default function DownloadsPage({
  requirementsList = [],
  onNavigateCitizen,
  showToast
}) {
  const { L, pick, num, tok, isNe } = useLanguage();
  const [entries, setEntries] = useState(() => loadSavedEntries());
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [formFilter, setFormFilter] = useState('all'); // 'all' | 'citizenship' | 'nid'

  const reqByKey = useMemo(() => {
    const map = {};
    requirementsList.forEach((r) => {
      map[r.categoryKey] = r;
    });
    return map;
  }, [requirementsList]);

  const filteredForms = useMemo(() => {
    if (formFilter === 'all') return requirementsList;
    return requirementsList.filter((r) =>
      formFilter === 'nid'
        ? r.departmentCode === 'nid' || String(r.categoryKey).startsWith('nid')
        : r.departmentCode !== 'nid' && !String(r.categoryKey).startsWith('nid')
    );
  }, [requirementsList, formFilter]);

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!query.trim() || searching) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await api.get(`/tokens/lookup?query=${encodeURIComponent(query.trim())}`);
      if (res?.token) {
        const tk = res.token;
        const newEntry = {
          id: tk._id || tk.bookingCode || tk.tokenString,
          ticket: tk,
          payment:
            tk.paymentStatus === 'PAID'
              ? {
                  receiptId: tk.paymentRef || '',
                  amountNpr: tk.payableAmountNpr || 0,
                  provider:
                    tk.paymentMethod === 'ESEWA'
                      ? 'eSewa'
                      : tk.paymentMethod === 'COUNTER'
                      ? 'DAO Counter'
                      : 'Online Payment',
                  verifiedAt: tk.issuedAt,
                  category: tk.category
                }
              : null,
          departmentCode: tk.departmentCode || 'citizenship',
          categoryTitle: reqByKey[tk.category]?.categoryTitle || null
        };

        setEntries((prev) => {
          const filtered = prev.filter((item) => item.id !== newEntry.id);
          return [newEntry, ...filtered];
        });
        setQuery('');
        showToast?.(
          L(`Found ticket ${tk.tokenString}`, `टोकन ${tk.tokenStringNe || tk.tokenString} भेटियो`),
          'success'
        );
      }
    } catch (err) {
      setSearchError(err.message || L('Ticket not found.', 'टोकन भेटिएन।'));
    } finally {
      setSearching(false);
    }
  };

  const handleDownloadForm = (reqItem) => {
    const title = pick(reqItem.categoryTitle) || reqItem.categoryKey;
    const feeNpr = Number(reqItem.feeNpr || 0);
    const docs = reqItem.documents || [];
    const lines = [
      'GOVERNMENT OF NEPAL',
      'MINISTRY OF HOME AFFAIRS',
      'DISTRICT ADMINISTRATION OFFICE, KATHMANDU',
      '============================================================',
      `REQUIRED DOCUMENTS & WARD RECOMMENDATION TEMPLATE — ${title.toUpperCase()}`,
      `Official Fee: ${feeNpr === 0 ? 'Free (NPR 0)' : `NPR ${feeNpr}`} | Expected Turnaround: ${reqItem.turnaroundTimeSla || '—'}`,
      '',
      'Required Documents (Bring Originals + 1 Photocopy Set):',
      ...docs.map((d, i) => `  ${i + 1}. ${isNe ? d.ne || d.en : d.en}`),
      '',
      'Applicant Full Name: _______________________________________',
      'Permanent Address (Municipality / Ward No.): _______________',
      'Ward Chairperson Signature & Official Seal: ________________'
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DAO_Kathmandu_Form_${reqItem.categoryKey}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast?.(
      L('Recommendation form template downloaded.', 'सिफारिस फारम टेम्प्लेट डाउनलोड गरियो।')
    );
  };

  return (
    <div className="animate-fade-up space-y-5">
      {/* Top Bar: Title Left + Compact Receipt Lookup Right */}
      <div className="card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-primary/12 text-primary grid place-items-center shrink-0">
              <Download className="size-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-base-content leading-tight">
                {L('Downloads', 'डाउनलोड')}
              </h2>
              <p className="text-xs text-base-content/60 mt-0.5">
                {L(
                  'Access your official booking & payment receipts with QR code and recommendation forms.',
                  'आधिकारिक टोकन र भुक्तानीको QR रसिद तथा सिफारिस फारमहरू डाउनलोड गर्नुहोस्।'
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto lg:min-w-[420px]">
            <div className="flex items-center gap-2 h-10 px-3 flex-1 bg-base-200/50 border border-base-300 rounded-xl focus-within:border-primary focus-within:bg-base-100 transition">
              <Search className="size-4 text-base-content/45 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={L('Booking code, token or mobile', 'बुकिङ कोड, टोकन वा मोबाइल')}
                className="w-full min-w-0 bg-transparent text-xs sm:text-sm placeholder:text-base-content/40 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="btn h-10 px-4 btn-primary rounded-xl font-bold text-xs gap-1.5 shrink-0"
            >
              {searching ? <Loader2 className="size-3.5 animate-spin" /> : <Search className="size-3.5" />}
              <span>{L('Find Receipt', 'खोज्नुहोस्')}</span>
            </button>
          </form>
        </div>

        {searchError && (
          <div className="alert alert-error alert-soft rounded-xl py-2 px-3 text-xs flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}
      </div>

      {/* Main 2-Column Balanced Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols): My Tickets & Payment Receipts */}
        <div className="lg:col-span-7 card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-base-300/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-base-content">
              <Ticket className="size-4 text-primary shrink-0" />
              <span>{L('My Tickets & Payment Receipts', 'मेरा टोकन र भुक्तानी रसिदहरू')}</span>
            </div>
            <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 font-bold tabular-nums">
              {isNe ? num(entries.length) : entries.length}
            </span>
          </div>

          <div className="p-4 sm:p-5">
            {entries.length === 0 ? (
              <div className="text-center py-10 px-4 border border-dashed border-base-300 rounded-xl space-y-3">
                <div className="text-sm font-bold text-base-content/80">
                  {L('No tickets or receipts saved yet', 'हालसम्म कुनै टोकन वा रसिद छैन')}
                </div>
                <p className="text-xs text-base-content/55 max-w-sm mx-auto leading-relaxed">
                  {L(
                    'Book an online ticket or search using your booking code above to open and print your official receipt.',
                    'आधिकारिक सरकारी रसिद हेर्न र प्रिन्ट गर्न अनलाइन टोकन बुक गर्नुहोस् वा माथि बुकिङ कोडबाट खोज्नुहोस्।'
                  )}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigateCitizen?.('book')}
                    className="btn btn-sm h-9 px-4 btn-primary rounded-xl text-xs font-bold gap-1.5"
                  >
                    <Ticket className="size-3.5" />
                    <span>{L('Book Online Ticket', 'अनलाइन टोकन बुक गर्नुहोस्')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {entries.map((item) => {
                  const tk = item.ticket;
                  const pay = item.payment;
                  const catKey = pay?.category || tk?.category || '';
                  const reqDoc = reqByKey[catKey];
                  const titleObj = item.categoryTitle || reqDoc?.categoryTitle;
                  const serviceLabel =
                    (titleObj ? pick(titleObj) : '') ||
                    catKey ||
                    (item.departmentCode === 'nid'
                      ? L('National Identity Card (NID)', 'राष्ट्रिय परिचयपत्र (एनआईडी)')
                      : L('Citizenship Service', 'नागरिकता सेवा'));

                  const isPaid =
                    Boolean(pay?.receiptId) ||
                    tk?.paymentStatus === 'PAID' ||
                    Boolean(tk?.paymentRef);
                  const amountNpr = Number(pay?.amountNpr ?? tk?.payableAmountNpr ?? 0);
                  const refId = pay?.receiptId || tk?.paymentRef || '';

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-base-200/35 border border-base-300/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {tk?.tokenString && (
                            <span className="text-lg font-black text-primary tabular-nums leading-none">
                              {tok(tk.tokenString)}
                            </span>
                          )}
                          {tk?.bookingCode && (
                            <span className="font-mono text-[11px] font-bold text-base-content/75 bg-base-100 border border-base-300 px-2 py-0.5 rounded">
                              {tk.bookingCode}
                            </span>
                          )}
                          <span
                            className={`badge badge-xs font-bold py-2 px-2 ${
                              isPaid
                                ? 'bg-emerald-600 text-white border-0'
                                : amountNpr > 0
                                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                                : 'bg-base-100 text-base-content/70 border border-base-300'
                            }`}
                          >
                            {isPaid
                              ? L('PAID', 'भुक्तानी सम्पन्न')
                              : amountNpr > 0
                              ? L(`NPR ${amountNpr} · Counter`, `रु. ${num(amountNpr)} · काउन्टर`)
                              : L('FREE', 'निःशुल्क')}
                          </span>
                        </div>

                        <div className="text-xs sm:text-sm font-bold text-base-content truncate">
                          {serviceLabel}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-base-content/60">
                          {tk?.citizenName && <span>{tk.citizenName}</span>}
                          {refId && (
                            <span className="font-mono">
                              {L('Ref:', 'रसिद नं:')} {refId}
                            </span>
                          )}
                          <span>{formatDateTime(pay?.verifiedAt || tk?.issuedAt)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          openOfficialReceiptPage({
                            ticket: tk,
                            payment: pay,
                            categoryTitle: titleObj,
                            departmentCode: item.departmentCode
                          })
                        }
                        className="btn btn-sm h-9 px-3.5 btn-primary rounded-xl font-bold text-xs gap-1.5 shrink-0 w-full sm:w-auto"
                      >
                        <QrCode className="size-3.5" />
                        <span>{L('View Receipt', 'रसिद हेर्नुहोस्')}</span>
                        <ExternalLink className="size-3 opacity-80" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Official Forms & Checklists */}
        {requirementsList.length > 0 && (
          <div className="lg:col-span-5 card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-base-300/80 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-base-content">
                <FileText className="size-4 text-primary shrink-0" />
                <span>{L('Forms & Checklists', 'फारम र कागजात सूची')}</span>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-base-200 border border-base-300 text-[11px] font-semibold">
                {[
                  { key: 'all', label: L('All', 'सबै') },
                  { key: 'citizenship', label: L('Citizenship', 'नागरिकता') },
                  { key: 'nid', label: L('NID', 'एनआईडी') }
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFormFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      formFilter === tab.key
                        ? 'bg-base-100 text-base-content shadow-2xs font-bold'
                        : 'text-base-content/60 hover:text-base-content'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-base-300/60">
              {filteredForms.map((reqItem) => {
                const feeNpr = Number(reqItem.feeNpr || 0);
                return (
                  <div
                    key={reqItem.categoryKey}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-base-200/35 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-semibold text-base-content truncate">
                        {pick(reqItem.categoryTitle) || reqItem.categoryKey}
                      </div>
                      <div className="text-[11px] text-base-content/55 mt-0.5">
                        {reqItem.departmentCode === 'nid'
                          ? L('NID Division', 'एनआईडी शाखा')
                          : L('Citizenship Division', 'नागरिकता शाखा')}{' '}
                        ·{' '}
                        {feeNpr > 0
                          ? L(`Fee: NPR ${feeNpr}`, `शुल्क: रु. ${num(feeNpr)}`)
                          : L('Free', 'निःशुल्क')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadForm(reqItem)}
                      className="btn btn-xs h-8 px-2.5 bg-base-100 hover:bg-base-200 border border-base-300 rounded-lg font-semibold text-[11px] gap-1 shrink-0"
                    >
                      <Download className="size-3" />
                      <span>{L('Download', 'डाउनलोड')}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
