import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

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
  checklists,
  activeChecklistKey,
  setInquiries,
  externalVoiceMessage
}) {
  const { t, L, isNe } = useLanguage();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPingHidden, setChatPingHidden] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatTyping, setChatTyping] = useState(false);
  const [messages, setMessages] = useState([]);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);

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
    const listItems = docs
      .map((d) => `<li class="mb-0.5 text-[12.5px]">${escapeHtml(isNe ? d.ne || d.en : d.en)}</li>`)
      .join('');
    return `<strong>${L('Documents for ', 'कागजात — ')}${escapeHtml(title)}:</strong><ul class="list-disc pl-4 mt-1 mb-0.5">${listItems}</ul>`;
  };

  const getForwardedReply = () =>
    L(
      "I'm not sure about that one. I've forwarded your question to the information desk — they'll reply within a working day." +
        '<span class="block mt-1.5 pt-1.5 border-t border-dashed border-slate-300 dark:border-slate-700 text-[11.5px] text-slate-500 italic">↪ Sent to <strong class="text-[#1a56db] not-italic font-bold">Admin Portal → Citizen Queries</strong></span>',
      'यो प्रश्नको उत्तर मसँग छैन। मैले तपाईंको प्रश्न सूचना डेस्कमा पठाएको छु — उहाँहरूले एक कार्यदिनभित्र जवाफ दिनुहुनेछ।' +
        '<span class="block mt-1.5 pt-1.5 border-t border-dashed border-slate-300 dark:border-slate-700 text-[11.5px] text-slate-500 italic">↪ <strong class="text-[#1a56db] not-italic font-bold">प्रशासक पोर्टल → नागरिक प्रश्नहरू</strong>मा पठाइयो</span>'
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
    if (/(document|documents|kagajat|papers?|require|requirement|what.*need|कागजात|चाहिन्छ)/i.test(text)) {
      return {
        html:
          docsHtmlFor(activeChecklistKey) +
          L('<br>Bring originals plus one photocopy set.', '<br>मूल र एक फोटोकपी सेट ल्याउनुहोस्।'),
        matched: true
      };
    }
    if (/(by descent|lineage|father|mother|parent|वंशज)/i.test(text)) {
      return { html: docsHtmlFor('bydescent'), matched: true };
    }
    if (/(naturaliz|angikrit|अङ्गीकृत)/i.test(text)) {
      return { html: docsHtmlFor('naturalized'), matched: true };
    }
    if (/(marriage|married|bihey|bibaha|spouse|विवाह|श्रीमान|श्रीमती)/i.test(text)) {
      return { html: docsHtmlFor('marriage'), matched: true };
    }
    if (/(nrn|non.?resident|गैरआवासीय)/i.test(text)) {
      return { html: docsHtmlFor('nrn'), matched: true };
    }
    if (/(honorary|manartha|मानार्थ)/i.test(text)) {
      return { html: docsHtmlFor('honorary'), matched: true };
    }
    if (/(lost|duplicate|damage|khoj|haray|हराएको|प्रतिलिपि)/i.test(text)) {
      return {
        html:
          docsHtmlFor('duplicate') +
          L(
            '<br>You must file a police report (FIR) first.',
            '<br>पहिले प्रहरी रिपोर्ट (एफआईआर) दर्ता गर्नुपर्छ।'
          ),
        matched: true
      };
    }
    if (/(nid|national id|identity card|biometric|एनआईडी|परिचयपत्र)/i.test(text)) {
      return {
        html:
          docsHtmlFor('nid') +
          L(
            '<br>NID enrolment closes at <strong>3:00 PM</strong>.',
            '<br>एनआईडी दर्ता <strong>३:०० बजे</strong> बन्द हुन्छ।'
          ),
        matched: true
      };
    }
    if (/(token|queue|line|wait|serial|टोकन|लाइन|प्रतीक्षा)/i.test(text)) {
      const label = service === 'nid' ? L('NID', 'एनआईडी') : L('Citizenship', 'नागरिकता');
      return {
        html: L(
          `Tokens are issued on a walk-in basis — no appointment needed. The live numbers on this page are for the <strong>${label}</strong> queue.`,
          `टोकन हिँडेर आउने आधारमा जारी गरिन्छ — अपोइन्टमेन्ट चाहिँदैन। यो पृष्ठका प्रत्यक्ष नम्बरहरू <strong>${label}</strong> लाइनका हुन्।`
        ),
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
    if (/(hour|time|open|close|timing|समय|खुल्ने|बन्द)/i.test(text)) {
      return {
        html: L(
          'Office hours: <strong>9:00 AM – 5:00 PM, Sunday to Friday</strong>. NID enrolment closes at <strong>3:00 PM</strong>.',
          'कार्यालय समय: <strong>बिहान ९:०० – साँझ ५:००, आइतबार–शुक्रबार</strong>। एनआईडी दर्ता <strong>३:०० बजे</strong> बन्द हुन्छ।'
        ),
        matched: true
      };
    }
    if (/(where|location|address|thau|map|कहाँ|ठेगाना)/i.test(text)) {
      return {
        html: L(
          'District Administration Office, Kathmandu — <strong>Babarmahal, Kathmandu</strong>.',
          'जिल्ला प्रशासन कार्यालय, काठमाडौं — <strong>बबरमहल, काठमाडौं</strong>।'
        ),
        matched: true
      };
    }
    if (/(phone|contact|call|number|helpline|फोन|सम्पर्क)/i.test(text)) {
      return {
        html: L(
          'Citizenship record enquiries: <strong>015971880</strong>.',
          'नागरिकता अभिलेख सोधपुछ: <strong>०१५९७१८८०</strong>।'
        ),
        matched: true
      };
    }
    if (/(fee|cost|price|charge|शुल्क|खर्च)/i.test(text)) {
      return {
        html: L(
          'Government service fees apply. Call <strong>015971880</strong> for the current rate.',
          'सरकारी सेवा शुल्क लागू हुन्छ। वर्तमान दरका लागि <strong>०१५९७१८८०</strong> मा फोन गर्नुहोस्।'
        ),
        matched: true
      };
    }
    if (/(how long|processing|duration|कति दिन|समय लाग्छ)/i.test(text)) {
      return {
        html: L(
          'With complete documents, citizenship is usually same-day or 1–2 working days.',
          'पूरा कागजात भएमा नागरिकता सामान्यतया सोही दिन वा १–२ कार्यदिनमा जारी हुन्छ।'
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

    return { html: getForwardedReply(), matched: false };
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

    setTimeout(async () => {
      const reply = getBotReply(text);
      if (!reply.matched) {
        try {
          const created = await api.post('/queries', {
            citizenName: 'Citizen (AI Chat)',
            queryText: text,
            channel: 'ai_chat',
            departmentCode: service,
            category: activeChecklistKey
          });
          setInquiries((prev) => [created, ...prev]);
        } catch {
          // Ignore network error
        }
      }
      setChatTyping(false);
      setMessages((prev) => [...prev, { id: 'b-' + Date.now(), who: 'bot', html: reply.html }]);
    }, 420);
  };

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
          className="fixed right-3 sm:right-[86px] bottom-[18px] z-50 w-[340px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-48px)] bg-white dark:bg-[#151b2b] border border-[#d6deeb] dark:border-[#2a3244] rounded-[12px] shadow-[0_14px_40px_rgba(11,31,69,0.24),0_4px_12px_rgba(11,31,69,0.1)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.6),0_4px_12px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden"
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
                className={`flex items-end gap-[7px] max-w-[94%] ${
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
                <div
                  className={`px-[11px] py-[8px] rounded-[11px] text-[13px] leading-[1.5] break-words ${
                    m.who === 'bot'
                      ? 'bg-white dark:bg-[#1c2438] text-[#0f172a] dark:text-[#edf0f7] border border-[#d6deeb] dark:border-[#2a3244] rounded-bl-[3px] [&_strong]:text-[#0b1f45] dark:[&_strong]:text-white'
                      : 'bg-[#1a56db] text-white rounded-br-[3px]'
                  }`}
                  dangerouslySetInnerHTML={{ __html: m.html }}
                />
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

          {/* Prompt Chips */}
          <div
            id="chatChips"
            className="flex flex-wrap gap-1.5 px-3 py-2.5 bg-white dark:bg-[#151b2b] border-t border-[#d6deeb] dark:border-[#2a3244]"
          >
            <button
              type="button"
              onClick={() => handleSend('What documents do I need?')}
              className="bg-[#eff6ff] dark:bg-[#1c2438] border border-[#c9dbfb] dark:border-[#2a3244] text-[#1d4ed8] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] rounded-[20px] px-2.5 py-[5px] text-[11px] font-semibold leading-[1.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('Required documents')}
            </button>
            <button
              type="button"
              onClick={() => handleSend('What are your office hours?')}
              className="bg-[#eff6ff] dark:bg-[#1c2438] border border-[#c9dbfb] dark:border-[#2a3244] text-[#1d4ed8] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] rounded-[20px] px-2.5 py-[5px] text-[11px] font-semibold leading-[1.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('Office hours')}
            </button>
            <button
              type="button"
              onClick={() => handleSend('How do I get a token?')}
              className="bg-[#eff6ff] dark:bg-[#1c2438] border border-[#c9dbfb] dark:border-[#2a3244] text-[#1d4ed8] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] rounded-[20px] px-2.5 py-[5px] text-[11px] font-semibold leading-[1.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('Token & queue')}
            </button>
            <button
              type="button"
              onClick={() => handleSend('I lost my citizenship certificate, what do I do?')}
              className="bg-[#eff6ff] dark:bg-[#1c2438] border border-[#c9dbfb] dark:border-[#2a3244] text-[#1d4ed8] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] rounded-[20px] px-2.5 py-[5px] text-[11px] font-semibold leading-[1.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('Lost certificate')}
            </button>
            <button
              type="button"
              onClick={() => handleSend('What do I need for NID enrolment?')}
              className="bg-[#eff6ff] dark:bg-[#1c2438] border border-[#c9dbfb] dark:border-[#2a3244] text-[#1d4ed8] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] rounded-[20px] px-2.5 py-[5px] text-[11px] font-semibold leading-[1.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('NID enrolment')}
            </button>
            <button
              type="button"
              onClick={() => handleSend('What is the fee?')}
              className="bg-[#eff6ff] dark:bg-[#1c2438] border border-[#c9dbfb] dark:border-[#2a3244] text-[#1d4ed8] dark:text-[#c9d3ea] hover:bg-[#1a56db] hover:text-white hover:border-[#1a56db] rounded-[20px] px-2.5 py-[5px] text-[11px] font-semibold leading-[1.2] transition-colors whitespace-nowrap cursor-pointer"
            >
              {t('Fees')}
            </button>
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
              className="w-9 h-9 shrink-0 rounded-full bg-[#1a56db] hover:bg-[#1545b5] border border-[#1545b5] flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-[17px] h-[17px] stroke-white fill-none stroke-[2.4]"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
