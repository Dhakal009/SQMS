import React, { useState } from 'react';
import {
  Headset,
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  DoorOpen,
  MessageSquare,
  Bot,
  ChevronDown,
  Copy,
  Check,
  Ticket,
  FileText,
  Megaphone,
  ArrowRight
} from 'lucide-react';
import { OFFICE_INFO } from '../../assets/officeInfo.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      className="btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-primary"
    >
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
    </button>
  );
}

export default function SupportPage({ onNavigate, onOpenChatbot, notices, inquiry, noticesCount = 0 }) {
  const { L } = useLanguage();
  const [openFaq, setOpenFaq] = useState(0);

  const phoneHref = `tel:${OFFICE_INFO.phones.footer.split(',')[0].replace(/[^+\d]/g, '')}`;

  const faqs = [
    {
      q: L('How do I book an online ticket?', 'अनलाइन टोकन कसरी बुक गर्ने?'),
      a: L(
        'Open “Book Ticket”, enter your name and Nepal mobile number, pick a time and tap Reserve. You will get a booking code and a suggested arrival time.',
        '“अनलाइन टोकन” खोल्नुहोस्, नाम र मोबाइल नम्बर भरी समय छान्नुहोस् र बुक गर्नुहोस्। तपाईंले बुकिङ कोड र आउने समय पाउनुहुनेछ।'
      )
    },
    {
      q: L('I lost my booking code. How can I find my ticket?', 'बुकिङ कोड हरायो भने टोकन कसरी भेट्ने?'),
      a: L(
        'On the Book Ticket page choose “Track Existing Ticket” and search with your mobile number or token number (e.g. C-048).',
        'अनलाइन टोकन पृष्ठमा “टोकन खोज्नुहोस्” थिचेर मोबाइल नम्बर वा टोकन नम्बर (जस्तै C-048) राख्नुहोस्।'
      )
    },
    {
      q: L('Can I cancel or change my booking?', 'बुकिङ रद्द वा परिवर्तन गर्न सकिन्छ?'),
      a: L(
        'Yes. Open your ticket and tap “Cancel Ticket” while it is still waiting, then book a new one for a different time.',
        'सकिन्छ। प्रतीक्षामा रहँदा टोकन खोलेर “टोकन रद्द” थिच्नुहोस् र अर्को समयको लागि नयाँ बुक गर्नुहोस्।'
      )
    },
    {
      q: L('What should I bring to the office?', 'कार्यालयमा के के ल्याउनुपर्छ?'),
      a: L(
        'Bring all original documents plus one photocopy set. See “Documents & Fees” for the exact list for your service.',
        'सबै सक्कल कागजात र एक सेट फोटोकपी ल्याउनुहोस्। आफ्नो सेवाको सूची “कागजात र शुल्क” मा हेर्नुहोस्।'
      )
    },
    {
      q: L('The online quota is full. What now?', 'अनलाइन कोटा पूरा भयो भने के गर्ने?'),
      a: L(
        'Visit the office counter for a walk-in token, or try booking again tomorrow when the quota resets.',
        'कार्यालय काउन्टरबाट वाक-इन टोकन लिनुहोस् वा भोलि कोटा नयाँ भएपछि पुनः प्रयास गर्नुहोस्।'
      )
    }
  ];

  const channels = [
    {
      icon: PhoneCall,
      title: L('Call Helpline', 'हेल्पलाइनमा फोन'),
      value: L(OFFICE_INFO.phones.displayEn, OFFICE_INFO.phones.displayNe),
      note: L('Sun–Thu 10 AM – 5 PM · Fri until 3 PM', 'आइत–बिहि बिहान १० – साँझ ५ · शुक्र ३ बजेसम्म'),
      href: phoneHref,
      cta: L('Call now', 'फोन गर्नुहोस्'),
      copy: OFFICE_INFO.phones.displayEn
    },
    {
      icon: Mail,
      title: L('Email Us', 'इमेल गर्नुहोस्'),
      value: OFFICE_INFO.email,
      note: L('We usually reply within 1–2 working days.', 'सामान्यतया १–२ कार्यदिनमा जवाफ दिइन्छ।'),
      href: `mailto:${OFFICE_INFO.email}`,
      cta: L('Send email', 'इमेल पठाउनुहोस्'),
      copy: OFFICE_INFO.email
    }
  ];

  const quickActions = [
    {
      icon: Bot,
      title: L('Ask the AI Assistant', 'एआई सहायकसँग सोध्नुहोस्'),
      desc: L('Instant answers, 24/7.', 'तुरुन्त उत्तर, २४/७।'),
      onClick: onOpenChatbot
    },
    {
      icon: MessageSquare,
      title: L('Submit an Inquiry', 'सोधपुछ पठाउनुहोस्'),
      desc: L('Send a question to DAO officers.', 'कार्यालयका कर्मचारीलाई प्रश्न पठाउनुहोस्।'),
      onClick: () => document.getElementById('support-inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    {
      icon: Megaphone,
      title: L('Official Notices', 'आधिकारिक सूचना'),
      desc: noticesCount ? L(`${noticesCount} active circular(s)`, `${noticesCount} सक्रिय परिपत्र`) : L('Latest circulars.', 'पछिल्ला परिपत्र।'),
      onClick: () => document.getElementById('support-notices')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    },
    {
      icon: Ticket,
      title: L('Track My Ticket', 'मेरो टोकन खोज्नुहोस्'),
      desc: L('Check wait time & arrival.', 'प्रतीक्षा र आउने समय हेर्नुहोस्।'),
      onClick: () => onNavigate?.('book')
    },
    {
      icon: FileText,
      title: L('Documents & Fees', 'कागजात र शुल्क'),
      desc: L('See what to bring.', 'के ल्याउने हेर्नुहोस्।'),
      onClick: () => onNavigate?.('checklist')
    }
  ];

  return (
    <div id="supportCard" className="animate-fade-up space-y-5">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-base-300/80 bg-gradient-to-br from-primary/[0.10] via-base-100 to-base-100 p-6 sm:p-8 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.18)]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="size-14 rounded-2xl bg-primary text-primary-content grid place-items-center shadow-lg shadow-primary/30 shrink-0">
            <Headset className="size-7" />
          </div>
          <div className="flex-1 min-w-[220px]">
            <h2 className="text-xl sm:text-2xl font-extrabold text-base-content leading-tight">
              {L('How can we help you?', 'हामी कसरी सहयोग गर्न सक्छौं?')}
            </h2>
            <p className="text-sm text-base-content/65 mt-1">
              {L(
                'Get help with bookings, documents or your queue — by phone, email or instantly with our assistant.',
                'बुकिङ, कागजात वा लामको बारेमा फोन, इमेल वा सहायकमार्फत तुरुन्त सहयोग लिनुहोस्।'
              )}
            </p>
          </div>
          <a
            href={phoneHref}
            className="btn btn-primary h-12 px-6 rounded-xl font-bold text-sm gap-2 shadow-lg shadow-primary/30 w-full sm:w-auto"
          >
            <PhoneCall className="size-4" />
            {L('Call Helpline', 'हेल्पलाइनमा फोन')}
          </a>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {quickActions.map(({ icon: Icon, title, desc, onClick }) => (
          <button
            key={title}
            type="button"
            onClick={onClick}
            className="group text-left h-full p-4 rounded-2xl bg-base-100 border border-base-300/80 hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
          >
            <div className="size-10 rounded-xl bg-primary/10 text-primary grid place-items-center mb-3 group-hover:bg-primary group-hover:text-primary-content transition-colors">
              <Icon className="size-5" />
            </div>
            <div className="font-bold text-sm text-base-content flex items-center justify-between gap-2">
              {title}
              <ArrowRight className="size-4 opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="text-xs text-base-content/60 mt-0.5">{desc}</div>
          </button>
        ))}
      </div>

      {/* Contact row: three equal cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {channels.map(({ icon: Icon, title, value, note, href, cta, copy }) => (
          <div key={title} className="rounded-2xl bg-base-100 border border-base-300/80 p-5 flex flex-col h-full">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
                <Icon className="size-5" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">{title}</div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="font-bold text-base tabular-nums break-all">{value}</div>
              <CopyButton value={copy} label={L('Copy', 'कपी')} />
            </div>
            <p className="text-xs text-base-content/60 mt-1 flex-1">{note}</p>
            <a href={href} className="btn btn-sm btn-outline btn-primary rounded-lg mt-4 gap-1.5 self-start">
              {cta}
            </a>
          </div>
        ))}

        <div className="rounded-2xl bg-base-100 border border-base-300/80 p-5 flex flex-col h-full">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
              <MapPin className="size-5" />
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              {L('Visit the Office', 'कार्यालयमा आउनुहोस्')}
            </div>
          </div>
          <div className="mt-4 space-y-3.5 flex-1">
            {[
              {
                icon: MapPin,
                main: L(OFFICE_INFO.address.en, OFFICE_INFO.address.ne),
                sub: L(OFFICE_INFO.address.provinceEn, OFFICE_INFO.address.provinceNe)
              },
              {
                icon: Clock,
                main: L(OFFICE_INFO.hours.mainEn, OFFICE_INFO.hours.mainNe),
                sub: L(OFFICE_INFO.hours.subEn, OFFICE_INFO.hours.subNe)
              },
              {
                icon: DoorOpen,
                main: L(OFFICE_INFO.rooms.summaryEn, OFFICE_INFO.rooms.summaryNe),
                sub: L('Citizenship & NID desks', 'नागरिकता र एनआईडी डेस्क')
              }
            ].map(({ icon: Icon, main, sub }, i) => (
              <div key={i} className="flex items-start gap-3">
                <Icon className="size-4 text-primary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-base-content leading-tight">{main}</div>
                  <div className="text-xs text-base-content/60 mt-0.5">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Official notices */}
      <section id="support-notices" className="scroll-mt-24">
        {notices}
      </section>

      {/* FAQ + Public inquiry: equal-height columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <div className="rounded-2xl bg-base-100 border border-base-300/80 p-5 sm:p-6 h-full">
          <h3 className="font-bold text-base text-base-content">
            {L('Frequently Asked Questions', 'बारम्बार सोधिने प्रश्नहरू')}
          </h3>
          <p className="text-xs text-base-content/60 mt-0.5 mb-4">
            {L('Quick answers to common questions.', 'सामान्य प्रश्नका छिटो उत्तर।')}
          </p>
          <div className="space-y-2.5">
            {faqs.map((f, i) => {
              const open = openFaq === i;
              return (
                <div
                  key={i}
                  className={`rounded-xl border transition-colors ${
                    open ? 'border-primary/40 bg-primary/[0.04]' : 'border-base-300/80 bg-base-100'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? -1 : i)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-base-content">{f.q}</span>
                    <ChevronDown className={`size-4 shrink-0 text-base-content/50 transition-transform ${open ? 'rotate-180 text-primary' : ''}`} />
                  </button>
                  {open && <div className="px-4 pb-4 text-sm text-base-content/70 leading-relaxed">{f.a}</div>}
                </div>
              );
            })}
          </div>
        </div>

        <section id="support-inquiry" className="scroll-mt-24 min-w-0 [&>*]:h-full">
          {inquiry}
        </section>
      </div>
    </div>
  );
}