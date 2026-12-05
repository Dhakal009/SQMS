import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { OFFICE_INFO } from '../../assets/officeInfo.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export const OFFICIAL_RECEIPT_STORAGE_KEY = 'sqms_official_receipt_v1';
const ACTIVE_TICKET_STORAGE_KEY = 'sqms_active_ticket_v1';
const RECEIPTS_STORAGE_KEY = 'sqms_checklist_receipts_v1';

export function openOfficialReceiptPage(payload) {
  try {
    localStorage.setItem(OFFICIAL_RECEIPT_STORAGE_KEY, JSON.stringify(payload || {}));
  } catch {
    // Ignore storage error
  }
  if (window.location.pathname !== '/receipt') {
    window.history.pushState({ page: 'receipt' }, '', '/receipt');
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen'
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function numberToWords(n) {
  const num = Math.floor(Number(n) || 0);
  if (num === 0) return 'Zero';
  const underThousand = (v) => {
    let out = '';
    if (v >= 100) {
      out += `${ONES[Math.floor(v / 100)]} Hundred `;
      v %= 100;
    }
    if (v >= 20) {
      out += `${TENS[Math.floor(v / 10)]} `;
      v %= 10;
    }
    if (v > 0) out += `${ONES[v]} `;
    return out.trim();
  };
  let rem = num;
  let result = '';
  if (rem >= 100000) {
    result += `${underThousand(Math.floor(rem / 100000))} Lakh `;
    rem %= 100000;
  }
  if (rem >= 1000) {
    result += `${underThousand(Math.floor(rem / 1000))} Thousand `;
    rem %= 1000;
  }
  if (rem > 0) result += underThousand(rem);
  return result.trim();
}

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

function formatTimeOnly(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const timeStr = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  const now = new Date();
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (isSameDay) return timeStr;
  const dateStr = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  return `${dateStr}, ${timeStr}`;
}

function getNepalFiscalYear(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const bsStart = m >= 7 ? y + 57 : y + 56;
  return `${bsStart}/${String((bsStart + 1) % 100).padStart(2, '0')}`;
}

function loadInitialReceiptPayload() {
  try {
    const saved = JSON.parse(localStorage.getItem(OFFICIAL_RECEIPT_STORAGE_KEY) || 'null');
    if (saved && (saved.ticket || saved.payment)) {
      return saved;
    }
  } catch {
    // Fallback below
  }

  try {
    const ticket = JSON.parse(localStorage.getItem(ACTIVE_TICKET_STORAGE_KEY) || 'null');
    const receipts = JSON.parse(localStorage.getItem(RECEIPTS_STORAGE_KEY) || '{}');
    const receiptList = Object.values(receipts || {});
    let payment = null;
    if (ticket) {
      payment =
        (ticket.category && receipts[ticket.category]) ||
        receiptList.find(
          (r) =>
            (r?.token?._id && r.token._id === ticket._id) ||
            (ticket.paymentRef && r?.receiptId === ticket.paymentRef)
        ) ||
        null;
    } else if (receiptList.length > 0) {
      payment = receiptList[receiptList.length - 1];
    }

    if (ticket || payment) {
      return {
        ticket: ticket || payment?.token || null,
        payment,
        departmentCode:
          ticket?.departmentCode ||
          (String(payment?.category || '').startsWith('nid') ? 'nid' : 'citizenship')
      };
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

export default function OfficialReceiptPage({ onBack, requirementsList = [] }) {
  const { L } = useLanguage();
  const [payload] = useState(() => loadInitialReceiptPayload());
  const [qrDataUrl, setQrDataUrl] = useState('');

  const ticket = payload?.ticket || null;
  const payment = payload?.payment || null;
  const departmentCode = payload?.departmentCode || ticket?.departmentCode || 'citizenship';

  const resolvedCategoryKey = payment?.category || ticket?.category || '';
  const matchedRequirement = useMemo(() => {
    if (!resolvedCategoryKey || !Array.isArray(requirementsList)) return null;
    return requirementsList.find((r) => r.categoryKey === resolvedCategoryKey) || null;
  }, [resolvedCategoryKey, requirementsList]);

  const categoryTitle = payload?.categoryTitle || matchedRequirement?.categoryTitle;
  const isNid = departmentCode === 'nid' || String(resolvedCategoryKey).startsWith('nid');

  const isPaid =
    Boolean(payment?.receiptId) ||
    ticket?.paymentStatus === 'PAID' ||
    Boolean(ticket?.paymentRef);

  const amountNpr = Number(payment?.amountNpr ?? ticket?.payableAmountNpr ?? 0);
  const receiptRef = payment?.receiptId || ticket?.paymentRef || '';
  const transactionUuid = payment?.transactionUuid || '';
  const providerLabel =
    payment?.provider ||
    (ticket?.paymentMethod === 'ESEWA'
      ? 'eSewa'
      : ticket?.paymentMethod === 'COUNTER'
      ? 'DAO Counter'
      : ticket?.paymentMethod === 'DEMO'
      ? 'eSewa (Sandbox)'
      : amountNpr > 0
      ? 'Pay at Counter'
      : 'Free');

  const verifiedAt = payment?.verifiedAt || ticket?.issuedAt || new Date().toISOString();
  const issuedAt = ticket?.issuedAt || verifiedAt;

  const voucherNo = useMemo(() => {
    const base = receiptRef || ticket?.bookingCode || ticket?.tokenString || 'DAO';
    const day = (ticket?.dayKey || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
    return `DAO-KTM-${day}-${String(base).replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase()}`;
  }, [receiptRef, ticket?.bookingCode, ticket?.tokenString, ticket?.dayKey]);

  const serviceTitleEn =
    (typeof categoryTitle === 'object' ? categoryTitle?.en : categoryTitle) ||
    resolvedCategoryKey ||
    (isNid ? 'National Identity Card Service' : 'Citizenship Service');

  const counterRoomEn = isNid ? OFFICE_INFO.rooms.nidEn : OFFICE_INFO.rooms.citizenshipEn;
  const paymentStatusLabel = isPaid ? 'PAID' : amountNpr > 0 ? 'UNPAID (Pay at Counter)' : 'FREE';

  const qrPayload = useMemo(() => {
    return JSON.stringify({
      office: 'DAO-KATHMANDU',
      receiptNo: voucherNo,
      token: ticket?.tokenString || 'N/A',
      bookingCode: ticket?.bookingCode || 'N/A',
      applicant: ticket?.citizenName || 'N/A',
      service: serviceTitleEn,
      paymentStatus: isPaid ? 'PAID' : amountNpr > 0 ? 'UNPAID' : 'FREE',
      amountNpr,
      ref: receiptRef || 'N/A',
      date: issuedAt
    });
  }, [
    voucherNo,
    ticket?.tokenString,
    ticket?.bookingCode,
    ticket?.citizenName,
    serviceTitleEn,
    isPaid,
    amountNpr,
    receiptRef,
    issuedAt
  ]);

  useEffect(() => {
    if (!payload) return;
    let active = true;
    QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 220,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payload, qrPayload]);

  const fiscalYear = getNepalFiscalYear(new Date(issuedAt));

  const buildPrintableHtml = () => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Receipt - ${voucherNo}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #ffffff;
      color: #111111;
      font-family: Arial, Helvetica, sans-serif;
      font-size: 12px;
      line-height: 1.45;
    }
    .sheet {
      max-width: 720px;
      margin: 0 auto;
      border: 1px solid #222222;
      padding: 24px 28px;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding-bottom: 12px;
      border-bottom: 1.5px solid #111111;
    }
    .emblem { width: 64px; height: auto; }
    .gov { text-align: center; flex: 1; }
    .gov div { margin: 1px 0; }
    .gov .l1 { font-size: 12px; font-weight: 700; }
    .gov .l2 { font-size: 12px; }
    .gov .l3 { font-size: 16px; font-weight: 700; margin-top: 2px; }
    .gov .l4 { font-size: 11px; color: #333333; }
    .meta { text-align: right; font-size: 11px; min-width: 155px; }
    .title {
      text-align: center;
      margin: 14px 0 16px;
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      text-decoration: underline;
      letter-spacing: 0.03em;
    }
    .sec-head {
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      margin: 14px 0 6px;
    }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th, td { border: 1px solid #444444; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f2f2f2; font-weight: 700; }
    td.label { width: 22%; background: #f9f9f9; font-weight: 700; }
    td.val { width: 28%; }
    .right { text-align: right; }
    .words { margin-top: 6px; font-size: 11px; }
    .footer {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px solid #999999;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
    }
    .note { font-size: 10.5px; color: #333333; max-width: 480px; }
    .qr { text-align: center; }
    .qr img { width: 104px; height: 104px; display: block; margin: 0 auto; }
    .qr div { font-size: 9.5px; margin-top: 3px; font-family: monospace; }
    @media print {
      body { padding: 0; }
      .sheet { border: 1px solid #222222; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <img class="emblem" src="${NEPAL_EMBLEM_URL}" alt="Nepal Emblem" />
      <div class="gov">
        <div class="l1">Government of Nepal</div>
        <div class="l2">Ministry of Home Affairs</div>
        <div class="l3">${OFFICE_INFO.officeName.en}</div>
        <div class="l4">${OFFICE_INFO.address.en}, ${OFFICE_INFO.address.provinceEn} | Tel: ${OFFICE_INFO.phones.displayEn}</div>
      </div>
      <div class="meta">
        <div><strong>Fiscal Year:</strong> ${fiscalYear} BS</div>
        <div><strong>Receipt No:</strong> ${voucherNo}</div>
        <div><strong>Date:</strong> ${formatDateTime(issuedAt)}</div>
      </div>
    </div>

    <div class="title">Online Queue Booking &amp; Payment Receipt</div>

    <div class="sec-head">Booking Details</div>
    <table>
      <tr>
        <td class="label">Token Number</td>
        <td class="val"><strong>${ticket?.tokenString || '—'}</strong> ${ticket?.tokenStringNe ? `(${ticket.tokenStringNe})` : ''}</td>
        <td class="label">Booking Code</td>
        <td class="val"><strong>${ticket?.bookingCode || '—'}</strong></td>
      </tr>
      <tr>
        <td class="label">Applicant Name</td>
        <td class="val">${ticket?.citizenName || '—'}</td>
        <td class="label">Mobile Number</td>
        <td class="val">${ticket?.citizenPhoneMasked || '—'}</td>
      </tr>
      <tr>
        <td class="label">Division</td>
        <td class="val">${isNid ? 'National Identity Card (NID)' : 'Citizenship'}</td>
        <td class="label">Service</td>
        <td class="val">${serviceTitleEn}</td>
      </tr>
      <tr>
        <td class="label">Counter / Room</td>
        <td class="val">${counterRoomEn}</td>
        <td class="label">Time Slot</td>
        <td class="val">${ticket?.preferredTimeSlot || 'Next Available'}</td>
      </tr>
      <tr>
        <td class="label">Booked Time</td>
        <td class="val">${formatDateTime(ticket?.bookedAt || ticket?.suggestedArrivalAt || ticket?.issuedAt)}</td>
        <td class="label">Suggested Arrival</td>
        <td class="val">${formatTimeOnly(ticket?.suggestedArrivalAt)}</td>
      </tr>
      ${ticket?.expiresAt ? `<tr>
        <td class="label">Booking Issued</td>
        <td class="val">${formatDateTime(ticket?.issuedAt)}</td>
        <td class="label">Expires At</td>
        <td class="val">${formatDateTime(ticket?.expiresAt)}</td>
      </tr>` : ''}
    </table>

    <div class="sec-head">Payment Details</div>
    <table>
      <thead>
        <tr>
          <th style="width:7%">S.N.</th>
          <th>Particulars</th>
          <th style="width:18%">Method</th>
          <th style="width:16%">Status</th>
          <th style="width:16%">Ref. No.</th>
          <th class="right" style="width:15%">Amount (NPR)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>${serviceTitleEn}</td>
          <td>${providerLabel}</td>
          <td><strong>${paymentStatusLabel}</strong></td>
          <td style="font-family:monospace">${receiptRef || '—'}</td>
          <td class="right">${amountNpr.toFixed(2)}</td>
        </tr>
        <tr>
          <td colspan="5" class="right"><strong>Total ${isPaid ? 'Paid' : 'Payable'}</strong></td>
          <td class="right"><strong>NPR ${amountNpr.toFixed(2)}</strong></td>
        </tr>
      </tbody>
    </table>
    <div class="words">
      <strong>In Words:</strong> Nepali Rupees ${numberToWords(amountNpr)} Only.
      ${transactionUuid ? ` &nbsp;|&nbsp; <strong>Transaction ID:</strong> ${transactionUuid}` : ''}
    </div>

    <div class="footer">
      <div class="note">
        <div>Please bring this receipt (printed or digital) along with original documents and 1 set of photocopies to <strong>${counterRoomEn}</strong>.</div>
        <div style="margin-top:4px">This is a computer-generated official receipt and does not require a physical signature.</div>
      </div>
      <div class="qr">
        ${qrDataUrl ? `<img src="${qrDataUrl}" alt="Verification QR" />` : ''}
        <div>${ticket?.bookingCode || voucherNo}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const handlePrintPdf = () => {
    const html = buildPrintableHtml();
    const win = window.open('', '_blank', 'width=860,height=900');
    if (!win) {
      window.print();
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 300);
  };

  const handleDownloadHtml = () => {
    const html = buildPrintableHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DAO_Receipt_${ticket?.tokenString || voucherNo}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!payload) {
    return (
      <div className="min-h-dvh bg-neutral-100 text-neutral-900 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white border border-neutral-300 p-6 text-center space-y-3">
          <h1 className="text-base font-bold">{L('No Receipt Found', 'कुनै रसिद भेटिएन')}</h1>
          <p className="text-xs text-neutral-600">
            {L(
              'Please book a ticket or complete a payment first to view your receipt.',
              'रसिद हेर्न कृपया पहिले टोकन बुक वा भुक्तानी गर्नुहोस्।'
            )}
          </p>
          <button
            type="button"
            onClick={() => onBack?.()}
            className="btn btn-sm h-9 px-4 bg-neutral-900 hover:bg-neutral-800 border-0 text-white rounded font-semibold text-xs gap-1.5"
          >
            <ArrowLeft className="size-3.5" />
            <span>{L('Back to Portal', 'पोर्टलमा फर्कनुहोस्')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-neutral-100 text-neutral-900 flex flex-col">
      {/* Plain Official Government Paper Receipt */}
      <main className="flex-1 py-6 sm:py-8 px-3 sm:px-6 print:p-0">
        {/* Action Bar aligned flush with the receipt edges (Hidden when printing) */}
        <div className="print:hidden max-w-[740px] mx-auto mb-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onBack?.()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-800 bg-white hover:bg-neutral-200/70 border border-neutral-300 rounded cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            <span>{L('Back', 'फर्कनुहोस्')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span>{L('Print / Save PDF', 'प्रिन्ट / PDF')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-800 bg-white hover:bg-neutral-200/70 border border-neutral-300 rounded cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>{L('Download', 'डाउनलोड')}</span>
            </button>
          </div>
        </div>

        <div className="max-w-[740px] mx-auto bg-white border border-neutral-800 p-5 sm:p-8 text-neutral-900 font-sans">
          {/* Letterhead */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-3.5 border-b-2 border-neutral-900">
            <img
              src={NEPAL_EMBLEM_URL}
              alt="Government of Nepal Emblem"
              className="w-14 sm:w-16 h-auto shrink-0"
            />

            <div className="text-center flex-1 leading-snug">
              <div className="text-xs font-bold">Government of Nepal</div>
              <div className="text-xs">Ministry of Home Affairs</div>
              <div className="text-base sm:text-lg font-bold mt-0.5">
                {OFFICE_INFO.officeName.en}
              </div>
              <div className="text-[11px] text-neutral-700 mt-0.5">
                {OFFICE_INFO.address.en}, {OFFICE_INFO.address.provinceEn} | Tel: {OFFICE_INFO.phones.displayEn}
              </div>
            </div>

            <div className="text-center sm:text-right text-[11px] leading-relaxed shrink-0">
              <div>
                <strong>Fiscal Year:</strong> {fiscalYear} BS
              </div>
              <div>
                <strong>Receipt No:</strong> <span className="font-mono">{voucherNo}</span>
              </div>
              <div>
                <strong>Date:</strong> {formatDateTime(issuedAt)}
              </div>
            </div>
          </div>

          {/* Document Title */}
          <h1 className="text-center text-xs sm:text-sm font-bold uppercase underline underline-offset-4 tracking-wide my-4">
            Online Queue Booking &amp; Payment Receipt
          </h1>

          {/* Booking Details Table */}
          <div className="text-[11.5px] font-bold uppercase mb-1.5">Booking Details</div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold w-[22%]">
                    Token Number
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5 w-[28%]">
                    <strong className="text-sm tabular-nums">{ticket?.tokenString || '—'}</strong>
                    {ticket?.tokenStringNe ? ` (${ticket.tokenStringNe})` : ''}
                  </td>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold w-[22%]">
                    Booking Code
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5 font-mono font-bold w-[28%]">
                    {ticket?.bookingCode || '—'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Applicant Name
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5">
                    {ticket?.citizenName || '—'}
                  </td>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Mobile Number
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5 font-mono">
                    {ticket?.citizenPhoneMasked || '—'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Division
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5">
                    {isNid ? 'National Identity Card (NID)' : 'Citizenship'}
                  </td>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Service
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5">{serviceTitleEn}</td>
                </tr>
                <tr>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Counter / Room
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5">{counterRoomEn}</td>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Time Slot
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5">
                    {ticket?.preferredTimeSlot || 'Next Available'}
                  </td>
                </tr>
                <tr>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Booked Time
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5 tabular-nums">
                    {formatDateTime(ticket?.bookedAt || ticket?.suggestedArrivalAt || ticket?.issuedAt)}
                  </td>
                  <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                    Suggested Arrival
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5 tabular-nums">
                    {formatTimeOnly(ticket?.suggestedArrivalAt)}
                  </td>
                </tr>
                {ticket?.expiresAt && (
                  <tr>
                    <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                      Booking Issued
                    </td>
                    <td className="border border-neutral-500 px-2.5 py-1.5 tabular-nums">
                      {formatDateTime(ticket?.issuedAt)}
                    </td>
                    <td className="border border-neutral-500 bg-neutral-50 px-2.5 py-1.5 font-bold">
                      Expires At
                    </td>
                    <td className="border border-neutral-500 px-2.5 py-1.5 tabular-nums">
                      {formatDateTime(ticket?.expiresAt)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Payment Details Table */}
          <div className="text-[11.5px] font-bold uppercase mt-5 mb-1.5">Payment Details</div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-100">
                  <th className="border border-neutral-500 px-2.5 py-1.5 text-left w-10">S.N.</th>
                  <th className="border border-neutral-500 px-2.5 py-1.5 text-left">Particulars</th>
                  <th className="border border-neutral-500 px-2.5 py-1.5 text-left">Method</th>
                  <th className="border border-neutral-500 px-2.5 py-1.5 text-left">Status</th>
                  <th className="border border-neutral-500 px-2.5 py-1.5 text-left">Ref. No.</th>
                  <th className="border border-neutral-500 px-2.5 py-1.5 text-right">Amount (NPR)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-neutral-500 px-2.5 py-2 tabular-nums">1</td>
                  <td className="border border-neutral-500 px-2.5 py-2">{serviceTitleEn}</td>
                  <td className="border border-neutral-500 px-2.5 py-2">{providerLabel}</td>
                  <td className="border border-neutral-500 px-2.5 py-2 font-bold">
                    {paymentStatusLabel}
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-2 font-mono text-[11px]">
                    {receiptRef || '—'}
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-2 text-right tabular-nums">
                    {amountNpr.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td
                    colSpan={5}
                    className="border border-neutral-500 px-2.5 py-1.5 text-right font-bold"
                  >
                    Total {isPaid ? 'Paid' : 'Payable'}
                  </td>
                  <td className="border border-neutral-500 px-2.5 py-1.5 text-right font-bold tabular-nums">
                    NPR {amountNpr.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-2 text-[11px] text-neutral-800 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>In Words:</strong> Nepali Rupees {numberToWords(amountNpr)} Only.
            </span>
            {transactionUuid && (
              <span className="font-mono text-[10.5px]">TXN: {transactionUuid}</span>
            )}
          </div>

          {/* Footer + QR Code */}
          <div className="mt-6 pt-4 border-t border-neutral-400 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="text-[11px] text-neutral-700 leading-relaxed max-w-md space-y-1">
              <p>
                Please present this receipt (printed or digital) along with original documents and
                1 set of photocopies at <strong>{counterRoomEn}</strong>.
              </p>
              <p>
                This is a computer-generated official receipt and does not require a physical
                signature.
              </p>
            </div>

            <div className="self-center sm:self-auto text-center shrink-0">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Verification QR Code"
                  className="size-28 mx-auto block"
                />
              ) : (
                <div className="size-28 border border-neutral-300 grid place-items-center text-[10px] text-neutral-400">
                  QR
                </div>
              )}
              <div className="text-[10px] font-mono text-neutral-700 mt-1">
                {ticket?.bookingCode || voucherNo}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
