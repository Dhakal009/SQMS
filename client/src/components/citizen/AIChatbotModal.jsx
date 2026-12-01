import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { OFFICE_INFO } from '../../assets/officeInfo.js';

function HeadsetBotIcon() {
  return (
    <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <path
        d="M6 15 A 10 10 0 0 1 26 15"
        stroke="currentColor"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="3" y="13" width="6" height="8" rx="2" fill="currentColor" />
      <rect x="23" y="13" width="6" height="8" rx="2" fill="currentColor" />
      <path
        d="M26 21 Q 26 28 17 28"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="16" cy="28" r="2.5" fill="currentColor" />
      <circle cx="17" cy="14" r="8.5" fill="#e74c3c" />
      <path d="M23 15 L 28 20 L 21 20 Z" fill="#e74c3c" />
      <circle cx="14" cy="14" r="1.4" fill="#ffffff" />
      <circle cx="17" cy="14" r="1.4" fill="#ffffff" />
      <circle cx="20" cy="14" r="1.4" fill="#ffffff" />
    </svg>
  );
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function AIChatbotModal({
  service,
  activeDept,
  checklists,
  activeChecklistKey,
  externalVoiceMessage,
  openSignal
}) {
  const { t, L, isNe, num, tok, pick } = useLanguage();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPingHidden, setChatPingHidden] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatTyping, setChatTyping] = useState(false);
  const [forwardingId, setForwardingId] = useState(null);
  const [messages, setMessages] = useState([]);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (openSignal) {
      setChatOpen(true);
      setChatPingHidden(true);
    }
  }, [openSignal]);

  const getGreeting = () =>
    L(
      'Namaste! I can help with <strong>documents</strong>, <strong>tokens &amp; queue</strong>, ' +
        '<strong>office hours</strong>, <strong>fees</strong>, and <strong>NID enrolment</strong>. ' +
        'What would you like to know?',
      'नमस्ते! म <strong>कागजात</strong>, <strong>टोकन र लाइन</strong>, ' +
        '<strong>कार्यालय समय</strong>, <strong>शुल्क</strong> र <strong>एनआईडी दर्ता</strong>मा सहयोग गर्न सक्छु। ' +
        'तपाईं के जान्न चाहनुहुन्छ?'
    );

  useEffect(() => {
    setMessages([{ id: 'welcome', who: 'bot', html: getGreeting() }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNe]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, chatTyping, chatOpen]);

  useEffect(() => {
    if (externalVoiceMessage) {
      setChatOpen(true);
      setChatPingHidden(true);
      handleSend(externalVoiceMessage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalVoiceMessage]);

  const docsHtmlFor = (key) => {
    const item = checklists[key];
    if (!item) return getGreeting();
    const title = isNe ? item.categoryTitle?.ne || item.categoryTitle?.en : item.categoryTitle?.en;
    const docs = item.documents || [];
    const fee = Number(item.feeNpr || 0);
    const feeStr = fee === 0 ? L('Free (NPR 0)', 'निःशुल्क (रु. ०)') : L(`NPR ${fee}`, `रु. ${num(fee)}`);
    const slaStr = item.turnaroundTimeSla || '—';
    const listItems = docs
      .map((d) => `<li class="mb-0.5 text-[12.5px]">${escapeHtml(isNe ? d.ne || d.en : d.en)}</li>`)
      .join('');
    return `<strong>${L('Documents for ', 'कागजात — ')}${escapeHtml(title)}:</strong><ul class="list-disc pl-4 mt-1 mb-1">${listItems}</ul><div class="text-[11.5px] opacity-80">${L('Fee:', 'शुल्क:')} <strong>${escapeHtml(feeStr)}</strong> · ${L('SLA:', 'समय:')} <strong>${escapeHtml(slaStr)}</strong></div>`;
  };

  const getForwardedReply = (ticketId) =>
    L(
      `I've forwarded your question to the Information Officer. Your tracking ticket is <strong>${escapeHtml(ticketId)}</strong> — an officer will respond shortly.` +
        `<span class="block mt-1.5 pt-1.5 border-t border-dashed border-slate-300 dark:border-slate-700 text-[11.5px] text-slate-500">↪ Forwarded to the Information Officer · Ticket <strong>${escapeHtml(ticketId)}</strong></span>`,
      `मैले तपाईंको प्रश्न सूचना अधिकृतकहाँ पठाएको छु। तपाईंको ट्र्याकिङ टिकट <strong>${escapeHtml(ticketId)}</strong> हो — छिट्टै जवाफ प्राप्त हुनेछ।` +
        `<span class="block mt-1.5 pt-1.5 border-t border-dashed border-slate-300 dark:border-slate-700 text-[11.5px] text-slate-500">↪ सूचना अधिकृतकहाँ पठाइयो · टिकट <strong>${escapeHtml(ticketId)}</strong></span>`
    );

  const getBotReply = (text) => {
    if (/\b(hi|hello|hey|namaste|namaskar|good (morning|evening|afternoon)|नमस्ते|नमस्कार)\b/i.test(text)) {
      return { html: getGreeting(), matched: true };
    }
    if (/(thank|thanks|dhanyabad|धन्यवाद)/i.test(text)) {
      return {
        html: L("You're welcome. Anything else I can help with?", 'स्वागत छ। अरू केही सहयोग चाहिन्छ?'),
        matched: true
      };
    }
    if (/\b(bye|goodbye|see you|exit|बिदा)\b/i.test(text)) {
      return {
        html: L('Goodbye! Come back any time.', 'बिदा! फेरि आउनुहोस्।'),
        matched: true
      };
    }

    // 1. Specific counter room / desk location queries (must precede generic /nid/ and /where/)
    if (/(counter|room|desk|floor|काउन्टर|कोठा|डेस्क)/i.test(text) || /where.*(citizenship|nid|counter)/i.test(text)) {
      const openCounters = activeDept?.openCounters ?? (activeDept?.counters || []).filter((c) => c.status === 'OPEN').length;
      const serviceLabel = service === 'nid' ? L('NID', 'एनआईडी') : L('Citizenship', 'नागरिकता');
      const liveNote = activeDept
        ? L(
            `<br>Currently <strong>${openCounters}</strong> ${serviceLabel} counter(s) are open.`,
            `<br>हाल <strong>${num(openCounters)}</strong> ${serviceLabel} काउन्टर खुला छन्।`
          )
        : '';
      return {
        html: L(
          `<strong>Service Counter Locations:</strong><br>• ${OFFICE_INFO.rooms.citizenshipEn}<br>• ${OFFICE_INFO.rooms.nidEn}${liveNote}`,
          `<strong>सेवा काउन्टर स्थानहरू:</strong><br>• ${OFFICE_INFO.rooms.citizenshipNe}<br>• ${OFFICE_INFO.rooms.nidNe}${liveNote}`
        ),
        matched: true
      };
    }

    // 2. Processing duration / SLA queries (must precede generic /nid/)
    if (/(how long|processing|duration|turnaround|sla|कति दिन|समय लाग्छ|लाग्ने समय)/i.test(text)) {
      const activeItem = checklists[activeChecklistKey];
      const activeTitle = pick(activeItem?.categoryTitle) || activeChecklistKey;
      const activeSla = activeItem?.turnaroundTimeSla || 'Same Day';
      const nidSla = checklists.nid?.turnaroundTimeSla || 'Biometrics: 15 mins';
      return {
        html: L(
          `Expected turnaround for <strong>${escapeHtml(activeTitle)}</strong>: <strong>${escapeHtml(activeSla)}</strong>.<br>NID biometric enrolment typically takes <strong>${escapeHtml(nidSla)}</strong> once documents are verified.`,
          `<strong>${escapeHtml(activeTitle)}</strong> को अनुमानित सेवा अवधि: <strong>${escapeHtml(activeSla)}</strong>।<br>कागजात रुजु भएपछि एनआईडी बायोमेट्रिक दर्तामा करिब <strong>${escapeHtml(nidSla)}</strong> लाग्छ।`
        ),
        matched: true
      };
    }

    // 3. Fee queries using live charter feeNpr & feeType
    if (/(fee|cost|price|charge|npr|rs\.?|शुल्क|खर्च|दस्तुर)/i.test(text)) {
      const activeItem = checklists[activeChecklistKey];
      const activeTitle = pick(activeItem?.categoryTitle) || activeChecklistKey;
      const feeNpr = Number(activeItem?.feeNpr ?? 0);
      const feeType = activeItem?.feeType || (feeNpr === 0 ? 'FREE' : 'SERVICE_FEE');
      const activeFeeText =
        feeType === 'VERIFY'
          ? L('Verify at DAO', 'कार्यालयमा पुष्टि')
          : feeType === 'STAMP' && feeNpr > 0
          ? L(`NPR ${feeNpr} (Stamp)`, `रु. ${num(feeNpr)} (टिकट)`)
          : feeNpr === 0
          ? L('Free (NPR 0)', 'निःशुल्क (रु. ०)')
          : L(`NPR ${feeNpr}`, `रु. ${num(feeNpr)}`);
      const descentFee = checklists.bydescent?.feeNpr ?? 10;
      const marriageFee = checklists.marriage?.feeNpr ?? 10;
      const dupFee = checklists.duplicate?.feeNpr ?? 13;
      const nidDupFee = checklists.nid_duplicate?.feeNpr ?? 500;

      return {
        html: L(
          `Indicative fee for <strong>${escapeHtml(activeTitle)}</strong>: <strong>${escapeHtml(activeFeeText)}</strong>.<br>` +
            `<span class="text-[11.5px] opacity-85">Reference rates: By Descent &amp; Marriage-Based — NPR ${descentFee}/${marriageFee} stamp · Duplicate Citizenship — NPR ${dupFee} stamp · New NID — Free · Duplicate NID Reprint — NPR ${nidDupFee} (DONIDCR). Confirm current payable amounts with DAO. Helpline: ${OFFICE_INFO.phones.displayEn}.</span>`,
          `<strong>${escapeHtml(activeTitle)}</strong> को अनुमानित शुल्क: <strong>${escapeHtml(activeFeeText)}</strong>।<br>` +
            `<span class="text-[11.5px] opacity-85">सन्दर्भ दर: वंशज र वैवाहिक — रु. ${num(descentFee)}/${num(marriageFee)} टिकट · प्रतिलिपि नागरिकता — रु. ${num(dupFee)} टिकट · नयाँ एनआईडी — निःशुल्क · प्रतिलिपि एनआईडी — रु. ${num(nidDupFee)} (DONIDCR)। हेल्पलाइन: ${OFFICE_INFO.phones.displayNe}।</span>`
        ),
        matched: true
      };
    }

    // 4. Specific Citizenship & Lost-Document categories BEFORE generic /document/ or /nid/
    if (/(both.*lost|lost.*both|दुवै.*हरा|हरा.*दुवै)/i.test(text)) {
      return { html: docsHtmlFor('both_lost'), matched: true };
    }
    if (/(nid|national id|identity card|एनआईडी|परिचयपत्र)/i.test(text) && /(lost|duplicate|reprint|damage|haray|हराएको|प्रतिलिपि|पुनः)/i.test(text)) {
      return { html: docsHtmlFor('nid_duplicate'), matched: true };
    }
    if (/(marriage|married|bihey|bibaha|spouse|विवाह|श्रीमान|श्रीमती)/i.test(text)) {
      return { html: docsHtmlFor('marriage'), matched: true };
    }
    if (/(lost|duplicate|damage|khoj|haray|हराएको|प्रतिलिपि)/i.test(text)) {
      return {
        html:
          docsHtmlFor('duplicate') +
          L(
            '<br>If you also lost your NID card, follow the <strong>Both Citizenship &amp; NID Lost</strong> manual DAO verification workflow (do not register a new NIN).',
            '<br>यदि तपाईंको एनआईडी पनि हराएको छ भने <strong>नागरिकता र एनआईडी दुवै हराएको</strong> म्यानुअल रुजु प्रक्रिया अपनाउनुहोस् (नयाँ NIN दर्ता नगर्नुहोस्)।'
          ),
        matched: true
      };
    }
    if (/(by descent|lineage|father|mother|parent|वंशज)/i.test(text)) {
      return { html: docsHtmlFor('bydescent'), matched: true };
    }
    if (/(naturaliz|angikrit|अङ्गीकृत)/i.test(text)) {
      return { html: docsHtmlFor('naturalized'), matched: true };
    }
    if (/(nrn|non.?resident|गैरआवासीय)/i.test(text)) {
      return { html: docsHtmlFor('nrn'), matched: true };
    }
    if (/(honorary|manartha|मानार्थ)/i.test(text)) {
      return { html: docsHtmlFor('honorary'), matched: true };
    }

    // 5. Office hours & cutoff timings
    if (/(hour|time|open|close|timing|schedule|friday|समय|खुल्ने|बन्द|शुक्रबार)/i.test(text)) {
      return {
        html: L(
          `Office hours: <strong>${OFFICE_INFO.hours.mainEn}</strong> (Sun–Thu) and <strong>10:00 AM – ${OFFICE_INFO.hours.fridayCutoffEn}</strong> (Fri). NID enrolment closes at <strong>${OFFICE_INFO.hours.nidCutoffEn}</strong>.`,
          `कार्यालय समय: <strong>${OFFICE_INFO.hours.mainNe}</strong> (आइत–बिही) र <strong>बिहान १०:०० – ${OFFICE_INFO.hours.fridayCutoffNe}</strong> (शुक्रबार)। एनआईडी दर्ता <strong>${OFFICE_INFO.hours.nidCutoffNe}</strong> बन्द हुन्छ।`
        ),
        matched: true
      };
    }

    // 6. Live token & queue telemetry
    if (/(token|queue|line|wait|serial|serving|टोकन|लाइन|प्रतीक्षा)/i.test(text)) {
      const label = service === 'nid' ? L('NID', 'एनआईडी') : L('Citizenship', 'नागरिकता');
      if (activeDept) {
        const servingStr = escapeHtml(tok(activeDept.serving));
        const latestStr = escapeHtml(tok(activeDept.latest));
        const waitingNum = num(activeDept.waiting ?? 0);
        const openCounters = activeDept.openCounters ?? (activeDept.counters || []).filter((c) => c.status === 'OPEN').length;
        const etaStr =
          activeDept.estimatedWaitMinutes == null
            ? L('Paused (counters closed)', 'स्थगित (काउन्टर बन्द)')
            : L(`${activeDept.estimatedWaitMinutes} mins`, `${num(activeDept.estimatedWaitMinutes)} मिनेट`);
        return {
          html: L(
            `<strong>${label} Live Queue:</strong> Currently serving <strong>${servingStr}</strong> · Latest issued <strong>${latestStr}</strong> · Waiting: <strong>${waitingNum}</strong> · Open counters: <strong>${openCounters}</strong> · Est. wait: <strong>${etaStr}</strong>.<br>Walk-in tokens are issued on a first-come basis (no appointment required).`,
            `<strong>${label} प्रत्यक्ष लाम:</strong> हाल सेवा <strong>${servingStr}</strong> · पछिल्लो जारी <strong>${latestStr}</strong> · प्रतीक्षामा: <strong>${waitingNum}</strong> · खुला काउन्टर: <strong>${num(openCounters)}</strong> · अनुमानित समय: <strong>${etaStr}</strong>।<br>टोकन पहिले आउनेलाई पहिले आधारमा जारी गरिन्छ।`
          ),
          matched: true
        };
      }
      return {
        html: L(
          `Tokens are issued on a walk-in basis — no appointment needed. The live numbers on this page are for the <strong>${label}</strong> queue.`,
          `टोकन हिँडेर आउने आधारमा जारी गरिन्छ — अपोइन्टमेन्ट चाहिँदैन। यो पृष्ठका प्रत्यक्ष नम्बरहरू <strong>${label}</strong> लाइनका हुन्।`
        ),
        matched: true
      };
    }

    // 7. NID enrolment
    if (/(nid|national id|identity card|biometric|एनआईडी|परिचयपत्र)/i.test(text)) {
      return {
        html:
          docsHtmlFor('nid') +
          L(
            `<br>NID enrolment closes at <strong>${OFFICE_INFO.hours.nidCutoffEn}</strong> (${OFFICE_INFO.rooms.nidEn}).`,
            `<br>एनआईडी दर्ता <strong>${OFFICE_INFO.hours.nidCutoffNe}</strong> बन्द हुन्छ (${OFFICE_INFO.rooms.nidNe})।`
          ),
        matched: true
      };
    }

    // 8. Generic documents fallback (uses active category selected on page)
    if (/(document|documents|kagajat|papers?|require|requirement|what.*need|कागजात|चाहिन्छ)/i.test(text)) {
      return {
        html:
          docsHtmlFor(activeChecklistKey) +
          L('<br>Bring originals plus one photocopy set.', '<br>मूल र एक फोटोकपी सेट ल्याउनुहोस्।'),
        matched: true
      };
    }

    if (/(appointment|book|reserve|अपोइन्टमेन्ट)/i.test(text)) {
      return {
        html: L(
          'No appointment is required. Tokens are first-come, first-served.',
          'अपोइन्टमेन्ट चाहिँदैन। टोकन पहिले आउनेलाई पहिले।'
        ),
        matched: true
      };
    }
    if (/(where|location|address|thau|map|कहाँ|ठेगाना)/i.test(text)) {
      return {
        html: L(
          `${OFFICE_INFO.officeName.en} — <strong>${OFFICE_INFO.address.en}</strong>.`,
          `${OFFICE_INFO.officeName.ne} — <strong>${OFFICE_INFO.address.ne}</strong>।`
        ),
        matched: true
      };
    }
    if (/(phone|contact|call|number|helpline|फोन|सम्पर्क)/i.test(text)) {
      return {
        html: L(
          `Enquiry helpline: <strong>${OFFICE_INFO.phones.displayEn}</strong>.`,
          `सोधपुछ हेल्पलाइन: <strong>${OFFICE_INFO.phones.displayNe}</strong>।`
        ),
        matched: true
      };
    }
    if (/(ward|recommendation|sifaris|वडा|सिफारिस)/i.test(text)) {
      return {
        html: L(
          'A <strong>ward recommendation letter</strong> is mandatory for most categories.',
          '<strong>वडा सिफारिस पत्र</strong> अधिकांश श्रेणीका लागि अनिवार्य छ।'
        ),
        matched: true
      };
    }
    if (/(photo|photograph|picture|फोटो)/i.test(text)) {
      return {
        html: L(
          'Carry <strong>two recent passport-size photographs</strong>.',
          '<strong>दुई हालसालैका राहदानी आकारका फोटो</strong> ल्याउनुहोस्।'
        ),
        matched: true
      };
    }
    if (/(police|fir|report|प्रहरी|एफआईआर)/i.test(text)) {
      return {
        html: L(
          'For a lost certificate you must file an <strong>FIR</strong> at any police office.',
          'हराएको प्रमाणपत्रका लागि कुनै पनि प्रहरी कार्यालयमा <strong>एफआईआर</strong> दर्ता गर्नुपर्छ।'
        ),
        matched: true
      };
    }
    if (/(birth|janma|जन्म)/i.test(text)) {
      return {
        html: L(
          'Your birth certificate is required for by-descent citizenship.',
          'वंशज नागरिकताका लागि जन्मदर्ता प्रमाणपत्र चाहिन्छ।'
        ),
        matched: true
      };
    }

    return { html: '', matched: false };
  };

  const toggleChat = () => {
    setChatOpen((prev) => {
      const next = !prev;
      if (next) {
        setChatPingHidden(true);
        setTimeout(() => inputRef.current?.focus(), 100);
      }
      return next;
    });
  };

  const handleSend = (rawText) => {
    const text = String(rawText || '').trim();
    if (!text) return;

    setMessages((prev) => [
      ...prev,
      { id: 'u-' + Date.now(), who: 'user', html: escapeHtml(text) }
    ]);
    setChatInput('');
    setChatTyping(true);

    setTimeout(() => {
      const reply = getBotReply(text);
      setChatTyping(false);

      if (!reply.matched) {
        setMessages((prev) => [
          ...prev,
          {
            id: 'b-' + Date.now(),
            who: 'bot',
            html: L(
              "I don't have an exact automated answer for that. Would you like me to forward your question to the <strong>Information Officer</strong>?",
              'मसँग यसको सटीक स्वचालित उत्तर छैन। के म तपाईंको प्रश्न <strong>सूचना अधिकृत</strong>कहाँ पठाऊँ?'
            ),
            pendingForwardText: text,
            forwardState: 'pending'
          }
        ]);
        return;
      }

      setMessages((prev) => [...prev, { id: 'b-' + Date.now(), who: 'bot', html: reply.html }]);
    }, 420);
  };

  const handleConfirmForward = async (msgId, queryText) => {
    if (forwardingId) return;
    setForwardingId(msgId);
    try {
      const created = await api.post('/queries', {
        citizenName: 'Citizen (AI Chat)',
        queryText,
        channel: 'ai_chat',
        departmentCode: service,
        category: activeChecklistKey
      });
      setMessages((prev) => [
        ...prev.map((m) => (m.id === msgId ? { ...m, forwardState: 'sent' } : m)),
        {
          id: 'b-' + Date.now(),
          who: 'bot',
          html: getForwardedReply(created.ticketId)
        }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: 'b-' + Date.now(),
          who: 'bot',
          html: L(
            'Could not forward right now. Please try again or use the Ask a Question form.',
            'अहिले पठाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस् वा प्रश्न फारम प्रयोग गर्नुहोस्।'
          )
        }
      ]);
    } finally {
      setForwardingId(null);
    }
  };

  const handleCancelForward = (msgId) => {
    setMessages((prev) => [
      ...prev.map((m) => (m.id === msgId ? { ...m, forwardState: 'cancelled' } : m)),
      {
        id: 'b-' + Date.now(),
        who: 'bot',
        html: L(
          'Okay, not forwarded. Feel free to ask another question!',
          'ठीक छ, पठाइएन। कृपया अर्को प्रश्न सोध्नुहोस्!'
        )
      }
    ]);
  };

  const allSuggestions = [
    { label: t('Required documents'), prompt: 'What documents do I need?', keywords: 'document paper citizenship requirement' },
    { label: t('Office hours'), prompt: 'What are your office hours?', keywords: 'time open close schedule friday' },
    { label: t('Token & queue'), prompt: 'How do I get a token?', keywords: 'token queue line number' },
    { label: t('Lost certificate'), prompt: 'I lost my citizenship certificate, what do I do?', keywords: 'lost copy duplicate police fir' },
    { label: t('NID enrolment'), prompt: 'What do I need for NID enrolment?', keywords: 'nid national identity biometric' },
    { label: t('Fees'), prompt: 'What is the fee?', keywords: 'fee cost price charge free' },
    { label: L('Marriage-based', 'विवाहमा आधारित'), prompt: 'What documents are needed for marriage-based citizenship?', keywords: 'marriage spouse wife husband' },
    { label: L('Counter rooms', 'काउन्टर कोठा'), prompt: 'Where are the citizenship and NID counters located?', keywords: 'room counter desk location where' },
    { label: L('Processing time', 'लाग्ने समय'), prompt: 'How long does citizenship or NID processing take?', keywords: 'how long duration minutes wait' }
  ];

  const trimmedQuery = chatInput.trim().toLowerCase();
  const matchedSuggestions = trimmedQuery
    ? allSuggestions.filter(
        (s) =>
          s.label.toLowerCase().includes(trimmedQuery) ||
          s.prompt.toLowerCase().includes(trimmedQuery) ||
          s.keywords.includes(trimmedQuery)
      )
    : allSuggestions;
  const visibleSuggestions = matchedSuggestions.length > 0 ? matchedSuggestions : allSuggestions;

  return (
    <>
      {/* Floating AI Chatbot Trigger (Previous Version Design) */}
      <button
        id="aiFab"
        type="button"
        aria-label={chatOpen ? 'Close AI assistant' : 'Open AI assistant'}
        aria-expanded={chatOpen}
        aria-controls="aiChatPanel"
        onClick={toggleChat}
        className="fixed right-[18px] bottom-[84px] z-50 w-[54px] h-[54px] rounded-[14px] bg-white dark:bg-[#1c2438] border border-[#dbe1ec] dark:border-[#2a3244] p-0 flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.5)] hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(0,0,0,0.18)] dark:hover:bg-[#232d45] active:translate-y-0 transition-all cursor-pointer"
      >
        <span className="w-8 h-8 flex items-center justify-center text-[#2c3e50] dark:text-[#b8c4dc]" aria-hidden="true">
          <HeadsetBotIcon />
        </span>
        {!chatPingHidden && (
          <span
            id="aiFabPing"
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#ef4444] border-2 border-base-200 shadow-[0_0_0_2px_rgba(239,68,68,0.25)] animate-pulse"
          />
        )}
      </button>

      {/* Backdrop when open */}
      {chatOpen && (
        <div
          className="fixed inset-0 z-40"
          aria-hidden="true"
          onClick={() => setChatOpen(false)}
        />
      )}

      {/* AI Chat Panel (Previous Version Design) */}
      {chatOpen && (
        <div
          id="aiChatPanel"
          role="dialog"
          aria-label="e-Queue AI Assistant"
          className="animate-pop-in origin-bottom-right fixed right-3 sm:right-[86px] bottom-[18px] z-50 w-[340px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-48px)] bg-white dark:bg-[#151b2b] border border-[#d6deeb] dark:border-[#2a3244] rounded-[12px] shadow-[0_14px_40px_rgba(11,31,69,0.24),0_4px_12px_rgba(11,31,69,0.1)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.6),0_4px_12px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden"
        >
          {/* Chat Header */}
          <div className="flex items-center gap-2.5 px-[14px] py-[11px] bg-[#0b1f45] text-white rounded-t-[12px]">
            <span
              className="w-7 h-7 bg-white rounded-[8px] p-0.5 shrink-0 flex items-center justify-center text-[#2c3e50]"
              aria-hidden="true"
            >
              <HeadsetBotIcon />
            </span>
            <div className="font-bold text-[13.5px] flex flex-col leading-[1.15] min-w-0">
              <span id="chatTitle">{t('e-Queue AI Assistant')}</span>
              <small id="chatSubtitle" className="text-[10.5px] font-medium text-[#9fb0d6] mt-0.5 flex items-center gap-1.5">
                <span className="status status-success status-xs"></span>
                <span>{t('Online · replies instantly')}</span>
              </small>
            </div>
            <button
              id="aiChatClose"
              type="button"
              aria-label="Close chat"
              onClick={() => setChatOpen(false)}
              className="ml-auto w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border-none flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-[13px] h-[13px] stroke-white fill-none stroke-[2.2]" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Chat Body */}
          <div
            id="chatBody"
            ref={bodyRef}
            aria-live="polite"
            className="h-[270px] bg-[#f7f9fd] dark:bg-[#111726] px-3 pt-3 pb-2.5 overflow-y-auto flex flex-col gap-[9px] scroll-smooth"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`animate-msg-in flex items-end gap-[7px] max-w-[94%] ${
                  m.who === 'user' ? 'self-end flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`w-[22px] h-[22px] rounded-full shrink-0 flex items-center justify-center text-[9.5px] font-extrabold text-white ${
                    m.who === 'user' ? 'bg-[#1a56db]' : 'bg-[#0b1f45]'
                  }`}
                >
                  {m.who === 'bot' ? 'AI' : 'You'}
                </div>
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div
                    className={`px-[11px] py-[8px] rounded-[11px] text-[13px] leading-[1.5] break-words ${
                      m.who === 'bot'
                        ? 'bg-white dark:bg-[#1c2438] text-[#0f172a] dark:text-[#edf0f7] border border-[#d6deeb] dark:border-[#2a3244] rounded-bl-[3px] [&_strong]:text-[#0b1f45] dark:[&_strong]:text-white'
                        : 'bg-[#1a56db] text-white rounded-br-[3px]'
                    }`}
                    dangerouslySetInnerHTML={{ __html: m.html }}
                  />
                  {m.forwardState === 'pending' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={forwardingId === m.id}
                        onClick={() => handleConfirmForward(m.id, m.pendingForwardText)}
                        className="px-2.5 py-1 rounded-lg bg-[#1a56db] hover:bg-[#1545b5] text-white text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {forwardingId === m.id
                          ? L('Forwarding…', 'पठाउँदैछ…')
                          : L('Yes, Forward to Officer', 'हो, अधिकृतकहाँ पठाउनुहोस्')}
                      </button>
                      <button
                        type="button"
                        disabled={forwardingId === m.id}
                        onClick={() => handleCancelForward(m.id)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#1c2438] border border-[#d6deeb] dark:border-[#2a3244] text-[#475569] dark:text-[#cbd5e1] hover:bg-slate-100 dark:hover:bg-[#232d45] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        {L('No, Cancel', 'होइन, रद्द गर्नुहोस्')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatTyping && (
              <div className="flex items-end gap-[7px] max-w-[94%]">
                <div className="w-[22px] h-[22px] rounded-full shrink-0 flex items-center justify-center text-[9.5px] font-extrabold bg-[#0b1f45] text-white">
                  AI
                </div>
                <div className="inline-flex gap-1 px-3 py-[9px] bg-white dark:bg-[#1c2438] border border-[#d6deeb] dark:border-[#2a3244] rounded-[11px] rounded-bl-[3px]">
                  <span className="loading loading-dots loading-xs text-slate-400"></span>
                </div>
              </div>
            )}
          </div>

          {/* Prompt Chips (filtered live while typing) */}
          <div
            id="chatChips"
            className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 px-3 py-2 bg-[#f8fafc] dark:bg-[#111726] border-t border-[#e2e8f0] dark:border-[#2a3244]"
          >
            {visibleSuggestions.map((chip) => (
              <button
                key={chip.prompt}
                type="button"
                onClick={() => handleSend(chip.prompt)}
                className={`shrink-0 inline-flex items-center px-3 py-1.5 rounded-xl border text-[11.5px] font-medium shadow-2xs active:scale-95 transition-all duration-150 whitespace-nowrap cursor-pointer ${
                  trimmedQuery && matchedSuggestions.length > 0
                    ? 'bg-[#eff6ff] dark:bg-[#1e2d4d] border-[#93c5fd] dark:border-[#3b82f6] text-[#1d4ed8] dark:text-sky-200 hover:bg-[#1a56db] hover:text-white'
                    : 'bg-white dark:bg-[#1c2438] border-[#dce4f0] dark:border-[#2d374e] text-[#1e3a8a] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input Row */}
          <form
            id="chatForm"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(chatInput);
            }}
            className="flex gap-[7px] px-[11px] py-[9px] bg-white dark:bg-[#151b2b] border-t border-[#d6deeb] dark:border-[#2a3244]"
          >
            <input
              ref={inputRef}
              type="text"
              id="chatInput"
              placeholder={t('Ask a question…')}
              aria-label="Ask the AI assistant"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 min-w-0 border border-[#d6deeb] dark:border-[#2a3244] rounded-[20px] px-3.5 py-2 text-[13px] text-[#0f172a] dark:text-[#edf0f7] bg-[#f1f5f9] dark:bg-[#1c2438] outline-none focus:border-[#1a56db] focus:bg-white dark:focus:bg-[#151b2b] focus:ring-2 focus:ring-[#1a56db]/15"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!chatInput.trim()}
              className="group w-9 h-9 shrink-0 rounded-full bg-gradient-to-b from-[#2563eb] to-[#1d4ed8] hover:from-[#3b82f6] hover:to-[#2563eb] disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-[#1d4ed8]/25 hover:shadow-lg hover:shadow-[#1d4ed8]/35 active:scale-95 flex items-center justify-center transition-all duration-150 cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-4 h-4 stroke-white fill-none stroke-[2.5] group-hover:translate-x-0.5 transition-transform duration-150"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
