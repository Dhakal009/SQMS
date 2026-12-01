import React, { useState, useEffect } from 'react';
import {
  FileText,
  Info,
  AlertTriangle,
  Download,
  CalendarClock,
  Banknote,
  Timer,
  ShieldAlert,
  Wallet,
  ShieldCheck,
  Loader2,
  DoorOpen,
  Lock,
  Ticket,
  ExternalLink
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { OFFICE_INFO } from '../../assets/officeInfo.js';
import { ESEWA_SANDBOX_STORAGE_KEY } from './EsewaSandboxPage.jsx';

const RECEIPTS_STORAGE_KEY = 'sqms_checklist_receipts_v1';
const NID_PRE_ENROLLMENT_URL = 'https://enrollment.donidcr.gov.np/PreEnrollment/';

// Split a long document line into a short headline + optional detail note
function splitDoc(text = '') {
  const clean = String(text).trim();
  const m = clean.match(/^(.{8,}?)(?:\s+[(\u2013\u2014-]\s*|:\s+|;\s+|,\s+(?=[a-z]))(.+)$/s);
  if (!m) return { title: clean, note: '' };
  let note = m[2].trim().replace(/\)$/, '');
  return { title: m[1].trim().replace(/[,:;]$/, ''), note };
}
function isConditionalDoc(text = '') {
  return /(where applicable|where relevant|if available|if migrated|if required|where required|if applying|special cases|लागू भएमा|उपलब्ध भएमा|आवश्यक परेमा|बसाइँ सरेको|विशेष अवस्था)/i.test(
    text
  );
}

function splitIntoPoints(text = '') {
  return String(text || '')
    .split(/(?<=[.।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function DocumentChecklist({
  service,
  activeChecklist,
  activeChecklistKey,
  onNavigateToBook,
  onDownloadToast
}) {
  const { t, L, num, pick, isNe, tok } = useLanguage();

  const [activeBookedTicket] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sqms_active_ticket_v1') || 'null');
      if (saved?._id && ['WAITING', 'SERVING', 'RECALLED'].includes(saved.status)) {
        return saved;
      }
      return null;
    } catch {
      return null;
    }
  });

  const [receiptsByCategory, setReceiptsByCategory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECEIPTS_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const [paying, setPaying] = useState(false);

  const saveReceipt = (catKey, receiptObj) => {
    setReceiptsByCategory((prev) => {
      const updated = { ...prev, [catKey]: receiptObj };
      try {
        localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage error
      }
      return updated;
    });
  };

  // Handle eSewa UAT / Local Sandbox redirect callback (?esewa_status=success&data=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('esewa_status');
    const data = params.get('data');
    const source = params.get('source') || undefined;
    if (status === 'success' && data) {
      (async () => {
        try {
          const res = await api.post('/payments/verify-esewa', { data, source });
          if (res?.verified && res?.category) {
            saveReceipt(res.category, {
              receiptId: res.receiptId,
              transactionUuid: res.transactionUuid,
              amountNpr: res.amountNpr,
              provider: res.provider || 'ESEWA_UAT',
              verifiedAt: res.verifiedAt || new Date().toISOString()
            });
            onDownloadToast?.(
              L(
                `eSewa payment verified! Receipt: ${res.receiptId}`,
                `इसेवा भुक्तानी प्रमाणित भयो! रसिद: ${res.receiptId}`
              )
            );
          }
        } catch (err) {
          onDownloadToast?.(err.message || 'eSewa verification failed', 'error');
        } finally {
          window.history.replaceState({}, '', window.location.pathname);
        }
      })();
    } else if (status === 'failed') {
      onDownloadToast?.(
        L('Online payment was cancelled or failed.', 'अनलाइन भुक्तानी रद्द वा असफल भयो।'),
        'info'
      );
      window.history.replaceState({}, '', window.location.pathname);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const documents = activeChecklist?.documents || [];

  const feeNpr = Number(activeChecklist?.feeNpr || 0);
  const feeType = activeChecklist?.feeType || (feeNpr === 0 ? 'FREE' : 'SERVICE_FEE');
  const feeNoteText = activeChecklist?.feeNote ? pick(activeChecklist.feeNote).trim() : '';
  const compliancePoints = splitIntoPoints(pick(activeChecklist?.complianceNote));
  const isBothLost = activeChecklistKey === 'both_lost';
  const isInfoOnly = Boolean(activeChecklist?.isInformationalOnly);
  const isFeeNeeded = !isInfoOnly && feeNpr > 0 && feeType !== 'FREE' && feeType !== 'VERIFY';
  const activeReceipt = receiptsByCategory[activeChecklistKey] || null;
  const matchingBookedTicket =
    activeBookedTicket && activeBookedTicket.departmentCode === service ? activeBookedTicket : null;

  const feeLabel =
    feeType === 'VERIFY'
      ? L('Verify at DAO', 'कार्यालयमा पुष्टि')
      : feeType === 'STAMP' && feeNpr > 0
      ? L(`NPR ${feeNpr}`, `रु. ${num(feeNpr)}`)
      : feeNpr === 0
      ? L('Free', 'निःशुल्क')
      : L(`NPR ${feeNpr}`, `रु. ${num(feeNpr)}`);

  const feeSubLabel =
    feeType === 'VERIFY'
      ? L('Confirmed after review', 'जाँचपछि यकिन हुने')
      : feeType === 'STAMP' && feeNpr > 0
      ? L('Revenue / postal stamp', 'हुलाक / राजस्व टिकट')
      : feeNpr === 0
      ? L('No government fee', 'कुनै शुल्क लाग्दैन')
      : L('Official service fee', 'आधिकारिक सेवा शुल्क');

  const slaLabel = activeChecklist?.turnaroundTimeSla || '—';
  const formattedRevisionDate = activeChecklist?.updatedAt
    ? new Date(activeChecklist.updatedAt).toLocaleDateString(isNe ? 'ne-NP' : 'en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : null;
  const sectionLabel = String(activeChecklistKey || '').startsWith('nid')
    ? L(OFFICE_INFO.rooms.nidEn, OFFICE_INFO.rooms.nidNe)
    : L(OFFICE_INFO.rooms.citizenshipEn, OFFICE_INFO.rooms.citizenshipNe);

  const submitLiveEsewaForm = (esewaData) => {
    if (!esewaData?.formUrl || !esewaData?.fields) return;
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = esewaData.formUrl;
    Object.entries(esewaData.fields).forEach(([k, v]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = k;
      input.value = String(v);
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit();
  };

  const handleInitiateChecklistPayment = async () => {
    if (paying || !isFeeNeeded) return;
    if (!matchingBookedTicket?._id) {
      onDownloadToast?.(
        L('Please book an online ticket first before making an online payment.', 'अनलाइन भुक्तानी गर्नुअघि कृपया टोकन बुक गर्नुहोस्।'),
        'info'
      );
      return;
    }
    setPaying(true);
    try {
      const res = await api.post('/payments/initiate', {
        departmentCode: service,
        category: activeChecklistKey,
        tokenId: matchingBookedTicket._id,
        bookingCode: matchingBookedTicket.bookingCode
      });

      if (res?.mode === 'ESEWA_UAT' && res?.esewa?.formUrl) {
        submitLiveEsewaForm(res.esewa);
        return;
      }

      if (res?.esewa?.fields) {
        sessionStorage.setItem(ESEWA_SANDBOX_STORAGE_KEY, JSON.stringify(res));
        window.location.href = '/esewa-sandbox';
        return;
      }
    } catch (err) {
      onDownloadToast?.(err.message || 'Payment initiation failed', 'error');
      setPaying(false);
    }
  };

  const handleDownloadPaymentReceipt = () => {
    if (!activeReceipt) return;
    const title = pick(activeChecklist?.categoryTitle) || activeChecklistKey;
    const lines = [
      'GOVERNMENT OF NEPAL — DISTRICT ADMINISTRATION OFFICE, KATHMANDU',
      '================================================================',
      'DIGITAL SERVICE FEE / STAMP PAYMENT RECEIPT',
      `Service Category: ${title}`,
      `Receipt Reference: ${activeReceipt.receiptId}`,
      `Transaction ID: ${activeReceipt.transactionUuid}`,
      `Amount Paid: NPR ${activeReceipt.amountNpr}`,
      `Payment Provider: ${activeReceipt.provider}`,
      `Verified At: ${new Date(activeReceipt.verifiedAt).toLocaleString()}`,
      '================================================================',
      'Show this receipt along with your original documents at the DAO counter.'
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DAO_Payment_Receipt_${activeReceipt.receiptId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadForm = (e) => {
    e.preventDefault();
    const title = pick(activeChecklist?.categoryTitle) || 'Citizenship Service';
    const lines = [
      'GOVERNMENT OF NEPAL',
      'MINISTRY OF HOME AFFAIRS',
      'DISTRICT ADMINISTRATION OFFICE, KATHMANDU',
      '============================================================',
      `REQUIRED DOCUMENTS & WARD RECOMMENDATION TEMPLATE — ${title.toUpperCase()}`,
      `Official Fee: ${feeNpr === 0 ? 'Free (NPR 0)' : `NPR ${feeNpr}`} | Expected Turnaround: ${slaLabel}`,
      '',
      `Important Note: ${pick(activeChecklist?.complianceNote)}`,
      '',
      'Required Documents (Bring Originals + 1 Photocopy Set):',
      ...documents.map((d, i) => `  ${i + 1}. ${isNe ? d.ne : d.en}`),
      '',
      'Applicant Full Name: _______________________________________',
      'Permanent Address (Municipality / Ward No.): _______________',
      'Ward Chairperson Signature & Official Seal: ________________'
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DAO_Kathmandu_Documents_${activeChecklistKey}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    if (onDownloadToast) {
      onDownloadToast(L('Ward Recommendation Template downloaded.', 'वडा सिफारिस फारम डाउनलोड गरियो।'));
    }
  };

  return (
    <div id="checklistCard" className="space-y-5">
      {/* 1. Service Title + At-a-Glance Summary Strip */}
      <div className="card bg-base-100 border border-base-300/90 rounded-2xl shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-[11px] font-bold uppercase text-primary">
              {String(activeChecklistKey || '').startsWith('nid')
                ? L('National Identity Card Service', 'राष्ट्रिय परिचयपत्र सेवा')
                : L('Citizenship Service Charter', 'नागरिकता सेवा बडापत्र')}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-base-content text-balance">
              {pick(activeChecklist?.categoryTitle) || L('Required Documents', 'आवश्यक कागजातहरू')}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleDownloadForm}
            className="group inline-flex items-center justify-center gap-2.5 h-10 px-4 rounded-xl bg-primary/12 hover:bg-primary text-primary hover:text-primary-content border border-primary/30 hover:border-primary font-bold text-xs sm:text-[13px] shadow-2xs hover:shadow-md hover:shadow-primary/20 transition-all duration-150 ease-out active:scale-[0.97] cursor-pointer"
          >
            <Download className="size-4 shrink-0 transition-transform duration-150 ease-out group-hover:translate-y-0.5" />
            <span>{t('Download Recommendation Form')}</span>
          </button>
        </div>

        {/* 3 Clear Scannable Summary Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-xl bg-base-200/45 border border-base-300/80 flex items-start gap-3">
            <span className="size-9 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Banknote className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase text-base-content/55">
                {L('Official Fee', 'आधिकारिक शुल्क')}
              </div>
              <div className="text-base font-extrabold text-base-content tabular-nums mt-0.5">
                {feeLabel}
              </div>
              <div className="text-[11px] text-base-content/60">{feeSubLabel}</div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-base-200/45 border border-base-300/80 flex items-start gap-3">
            <span className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Timer className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase text-base-content/55">
                {L('Processing Time', 'लाग्ने समय (SLA)')}
              </div>
              <div className="text-base font-extrabold text-base-content mt-0.5">
                {slaLabel}
              </div>
              <div className="text-[11px] text-base-content/60">
                {L('With complete documents', 'पूरा कागजात पेश भएमा')}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-base-200/45 border border-base-300/80 flex items-start gap-3">
            <span className="size-9 rounded-xl bg-base-100 border border-base-300 text-base-content/75 flex items-center justify-center shrink-0">
              <DoorOpen className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase text-base-content/55">
                {L('Service Counter', 'सेवा काउन्टर')}
              </div>
              <div className="text-sm font-bold text-base-content mt-0.5 leading-snug">
                {sectionLabel}
              </div>
              {formattedRevisionDate && (
                <div className="text-[11px] text-base-content/55 inline-flex items-center gap-1 mt-0.5">
                  <CalendarClock className="size-3" />
                  <span>{L(`Updated ${formattedRevisionDate}`, `अद्यावधिक ${num(formattedRevisionDate)}`)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main 2-Column Editorial Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Full Required Documents List with Clear Visual Rhythm */}
        <div className="lg:col-span-7 card bg-base-100 border border-base-300/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-base-300/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm text-base-content">
              <span className="size-7 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                <FileText className="size-4" />
              </span>
              <span>{L('Required Documents to Bring', 'ल्याउनुपर्ने आवश्यक कागजातहरू')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-base-content/55">
                {L('Originals + 1 photocopy', 'मूल + १ फोटोकपी')}
              </span>
              <span className="badge badge-sm bg-base-200 text-base-content/75 border border-base-300 py-2 px-2.5 font-bold tabular-nums">
                {isNe ? `${num(documents.length)}` : `${documents.length}`}
              </span>
            </div>
          </div>

          {(() => {
            const items = documents.map((doc, idx) => {
              const full = isNe ? doc.ne || doc.en : doc.en;
              const isPreEnroll =
                activeChecklistKey === 'nid' &&
                (Boolean(doc.url) || /pre-enrollment|पूर्व-दर्ता/i.test(full));
              const url = doc.url || (isPreEnroll ? NID_PRE_ENROLLMENT_URL : '');
              return {
                key: doc.id || idx,
                ...splitDoc(full),
                url,
                conditional: isPreEnroll ? false : isConditionalDoc(full)
              };
            });
            const required = items.filter((i) => !i.conditional);
            const optional = items.filter((i) => i.conditional);
            return (
              <div>
                <ol className="p-2 sm:p-3">
                  {required.map((d, i) => (
                    <li key={d.key} className="flex items-start gap-3 px-3 py-2.5 rounded-xl">
                      <span className="size-6 rounded-full bg-primary/10 text-primary text-xs font-bold grid place-items-center shrink-0 tabular-nums">
                        {num(i + 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-base-content leading-snug">{d.title}</p>
                        {d.note && <p className="text-xs text-base-content/60 leading-relaxed mt-0.5">{d.note}</p>}
                        {d.url && (
                          <a
                            href={d.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-primary-content border border-primary/25 text-xs font-semibold transition-colors"
                          >
                            <span>{L('Fill Online Pre-Enrollment Form', 'अनलाइन पूर्व-दर्ता फारम भर्नुहोस्')}</span>
                            <ExternalLink className="size-3.5 shrink-0" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>

                {optional.length > 0 && (
                  <div className="border-t border-base-300/70 p-2 sm:p-3 bg-base-200/30">
                    <div className="px-3 pt-1.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-base-content/50">
                      {L('If applicable', 'लागू भएमा')}
                    </div>
                    <ul>
                      {optional.map((d) => (
                        <li key={d.key} className="flex items-start gap-3 px-3 py-2.5">
                          <span className="size-6 grid place-items-center shrink-0">
                            <span className="size-1.5 rounded-full bg-base-content/35" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-base-content/90 leading-snug">{d.title}</p>
                            {d.note && <p className="text-xs text-base-content/55 leading-relaxed mt-0.5">{d.note}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })()}        </div>

        {/* Right Column: Guidelines First, Optional Online Payment Below */}
        <div className="lg:col-span-5 space-y-4">
          {/* Scannable Bulleted Guidelines Card */}
          <div
            className={`card rounded-2xl border p-4 sm:p-5 space-y-3 ${
              isBothLost
                ? 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                : 'bg-base-100 border-base-300/90 text-base-content'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-xs sm:text-sm">
              {isBothLost ? (
                <ShieldAlert className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <Info className="size-4 text-primary shrink-0" />
              )}
              <span>
                {isBothLost
                  ? L('Manual Verification Required', 'म्यानुअल रुजु आवश्यक')
                  : L('Key Guidelines', 'मुख्य जानकारी')}
              </span>
            </div>

            {isInfoOnly && (
              <span className="inline-block w-fit badge badge-xs bg-primary/12 text-primary border border-primary/25 font-bold py-2 px-2">
                {L('Informational / Staff-Managed Process', 'सूचना तथा कर्मचारीमार्फत प्रक्रिया')}
              </span>
            )}

            <ul className="space-y-2 text-xs leading-relaxed opacity-85">
              {compliancePoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2.5 text-pretty">
                  <span
                    className={`size-1.5 rounded-full shrink-0 mt-1.5 ${
                      isBothLost ? 'bg-amber-500' : 'bg-primary'
                    }`}
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Fee & Stamp Note */}
          {feeNoteText && (
            <div className="card bg-base-100 border border-base-300/90 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs leading-relaxed text-pretty">
                <div className="font-bold text-base-content">
                  {L('Fee & Stamp Note', 'शुल्क र टिकट नोट')}
                </div>
                <p className="text-base-content/75">{feeNoteText}</p>
              </div>
            </div>
          )}

          {/* Optional Online Fee Payment (Shown ONLY when a fee is needed) */}
          {isFeeNeeded && (
            <div className="card bg-base-100 border border-base-300/90 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-base-300/75 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-base-content">
                  <Wallet className="size-4 text-[#60bb46] shrink-0" />
                  <span>{L('Online Payment', 'अनलाइन भुक्तानी')}</span>
                </div>
                <span className="badge badge-xs bg-base-200 text-base-content/65 border border-base-300 font-semibold py-2 px-2.5">
                  {L('Optional', 'ऐच्छिक')}
                </span>
              </div>

              <div className="p-5 space-y-4">
                {activeReceipt ? (
                  <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800 space-y-3">
                    <div className="flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                      <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-sm">
                          {L(
                            `Paid NPR ${activeReceipt.amountNpr} · Receipt ${activeReceipt.receiptId}`,
                            `रु. ${num(activeReceipt.amountNpr)} भुक्तानी सम्पन्न · रसिद ${activeReceipt.receiptId}`
                          )}
                        </div>
                        <div className="text-[11px] opacity-85 mt-0.5">
                          {L('Show this digital receipt at the DAO counter along with your documents.', 'कागजातसँगै यो डिजिटल रसिद कार्यालय काउन्टरमा देखाउनुहोस्।')}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadPaymentReceipt}
                      className="btn btn-sm h-9.5 w-full bg-emerald-600 hover:bg-emerald-500 border-0 text-white rounded-xl font-semibold gap-2"
                    >
                      <Download className="size-3.5" />
                      <span>{L('Download Payment Receipt', 'भुक्तानी रसिद डाउनलोड')}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-base-200/50 border border-base-300/75">
                      <span className="text-xs font-medium text-base-content/70">{feeSubLabel}</span>
                      <span className="text-base font-extrabold text-base-content tabular-nums">{feeLabel}</span>
                    </div>

                    {matchingBookedTicket ? (
                      <>
                        <p className="text-xs text-base-content/65 leading-relaxed text-pretty">
                          {L(
                            `Pay in person at the DAO counter, or pay ahead with eSewa for Ticket ${matchingBookedTicket.tokenString}.`,
                            `कार्यालय काउन्टरमै तिर्न सक्नुहुन्छ, वा टोकन ${tok(matchingBookedTicket.tokenString)} को लागि इसेवा बाट अग्रिम भुक्तानी गर्न सक्नुहुन्छ।`
                          )}
                        </p>

                        <div className="flex justify-start">
                          <button
                            type="button"
                            disabled={paying}
                            onClick={handleInitiateChecklistPayment}
                            className="inline-flex items-center justify-center gap-2.5 h-10 px-5 rounded-xl bg-[#60bb46] hover:bg-[#52a53b] text-white ring-1 ring-inset ring-white/15 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] font-bold text-xs sm:text-sm transition-all duration-150 ease-out disabled:opacity-60 cursor-pointer"
                          >
                            {paying ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <span className="size-5 rounded-full bg-white text-[#60bb46] grid place-items-center text-xs font-black leading-none shrink-0">
                                e
                              </span>
                            )}
                            <span>{L(`Pay ${feeLabel} with eSewa`, `इसेवा बाट ${feeLabel} तिर्नुहोस्`)}</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-base-content/55">
                          <Lock className="size-3 shrink-0" />
                          <span>
                            {L(
                              `Linked to Ticket ${matchingBookedTicket.tokenString} (${matchingBookedTicket.bookingCode})`,
                              `टोकन ${tok(matchingBookedTicket.tokenString)} (${matchingBookedTicket.bookingCode}) सँग जोडिएको`
                            )}
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-base-content/65 leading-relaxed text-pretty">
                          {L(
                            'Ticket booking is required before making an online eSewa payment. You may also pay in person at the DAO counter.',
                            'अनलाइन इसेवा भुक्तानी गर्न पहिले टोकन बुक गर्नुपर्छ। तपाईं कार्यालय काउन्टरमै पनि तिर्न सक्नुहुन्छ।'
                          )}
                        </p>

                        {onNavigateToBook && (
                          <div className="flex justify-start">
                            <button
                              type="button"
                              onClick={onNavigateToBook}
                              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-primary/12 hover:bg-primary text-primary hover:text-primary-content border border-primary/30 hover:border-primary font-bold text-xs sm:text-sm transition-all duration-150 ease-out active:scale-[0.98] cursor-pointer"
                            >
                              <Ticket className="size-4 shrink-0" />
                              <span>{L('Book Ticket to Pay Online', 'अनलाइन भुक्तानीका लागि टोकन बुक गर्नुहोस्')}</span>
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
