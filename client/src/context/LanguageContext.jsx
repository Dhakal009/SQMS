import React, { createContext, useContext, useState, useEffect } from 'react';

const NE_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const NE_LETTERS = { C: 'च', N: 'न' };

export const toNeDigits = (s) => String(s ?? '').replace(/\d/g, (d) => NE_DIGITS[d]);
export const toNeToken = (s) =>
  toNeDigits(String(s ?? '').replace(/[A-Za-z]/g, (ch) => NE_LETTERS[ch.toUpperCase()] || ch));

// Complete English -> Nepali dictionary for Citizen & Admin Portals
export const NE_DICT = {
  'Government of Nepal · Ministry of Home Affairs': 'नेपाल सरकार · गृह मन्त्रालय',
  'District Administration Office, Kathmandu': 'जिल्ला प्रशासन कार्यालय, काठमाडौँ',
  'Smart Queue Management System (e-Queue Citizen Portal)': 'स्मार्ट लाम व्यवस्थापन प्रणाली (नागरिक पोर्टल)',
  'Smart Queue Management System (e-Queue MIS)': 'स्मार्ट लाम व्यवस्थापन प्रणाली (e-Queue MIS)',
  'e-Queue MIS · Public Live Portal': 'ई-क्यू प्रणाली · प्रत्यक्ष नागरिक पोर्टल',
  'e-Queue MIS · Active': 'ई-क्यू प्रणाली · सक्रिय',
  'Home': 'गृहपृष्ठ',
  'Queue Status': 'प्रत्यक्ष लाम स्थिति',
  'Introduction of Office': 'कार्यालयको परिचय',
  'Citizen Charter': 'नागरिक बडापत्र',
  'Notices & Circulars': 'सूचना तथा परिपत्र',
  'Downloads': 'डाउनलोडहरू',
  'Citizen Grievance': 'नागरिक गुनासो',
  'Contact Office': 'सम्पर्क',
  'Statistics & Reports': 'तथ्याङ्क तथा प्रतिवेदन',
  'Public Citizen Portal': 'नागरिक प्रत्यक्ष पोर्टल',
  'Officer Admin Console': 'अधिकृत प्रशासन कन्सोल',
  'Log Out': 'लगआउट',

  'Citizen e-Queue & Real-Time Counter Tracking': 'नागरिक ई-सेवा तथा प्रत्यक्ष लाम अनुगमन',
  'Check requirements, live queue status and crowd levels before visiting the office.':
    'कार्यालय जानु अघि आवश्यक कागजात, प्रत्यक्ष लाइन स्थिति र भीड स्तर जाँच्नुहोस्।',
  '10:00 AM – 5:00 PM': 'बिहान १०:०० – साँझ ५:००',
  'Babarmahal, Kathmandu': 'बबरमहल, काठमाडौँ',
  'MIS Live Feed Connected': 'प्रत्यक्ष MIS प्रणाली जडान',

  'Office': 'कार्यालय',
  'District Administration Office — Kathmandu': 'जिल्ला प्रशासन कार्यालय — काठमाडौँ',
  'Service': 'सेवा',
  'Citizenship Service': 'नागरिकता सेवा',
  'National Identity Card': 'राष्ट्रिय परिचयपत्र',
  'Category': 'श्रेणी',
  'By Descent': 'वंशजद्वारा',
  'Naturalized': 'अङ्गीकृत',
  'Marriage-based': 'विवाहमा आधारित',
  'Non-Resident Nepali': 'गैरआवासीय नेपाली',
  'Honorary': 'मानार्थ',
  'Duplicate (Lost Certificate)': 'प्रतिलिपि (हराएको प्रमाणपत्र)',

  'MIS Real-Time Feed': 'प्रत्यक्ष MIS फिड',
  'Reconnecting…': 'पुनः जडान हुँदैछ…',
  'Official Notices & Circulars': 'आधिकारिक सूचना तथा परिपत्रहरू',
  'CURRENTLY SERVING': 'हाल सेवा दिइँदै',
  'LATEST TOKEN': 'पछिल्लो टोकन',
  'LATEST ISSUED': 'पछिल्लो जारी',
  'ESTIMATED WAIT': 'अनुमानित प्रतीक्षा',
  'SERVED TODAY': 'आज सेवा पाएका',
  'CROWD ADVISORY': 'भीड स्तर',
  'Crowd Level': 'भीड स्तर',
  'LOW': 'कम',
  'MODERATE': 'मध्यम',
  'HIGH': 'उच्च',
  'VERY HIGH': 'अति उच्च',
  'Low': 'कम',
  'Moderate': 'मध्यम',
  'High': 'उच्च',
  'Very High': 'अति उच्च',
  'Queue information supports planning; actual waiting time may vary.':
    'लाइन जानकारी योजना बनाउन सहयोगी हुन्छ; वास्तविक प्रतीक्षा समय फरक पर्न सक्छ।',
  'Download Recommendation Form': 'वडा सिफारिस फारम डाउनलोड गर्नुहोस्',

  'Ask a Question': 'प्रश्न सोध्नुहोस्',
  'Type your question…': 'आफ्नो प्रश्न लेख्नुहोस्…',
  'Your name (optional)': 'तपाईंको नाम (वैकल्पिक)',
  'Post': 'पठाउनुहोस्',
  'Recent Questions': 'हालैका प्रश्नहरू',
  'Information Officer': 'सूचना अधिकृत',
  'awaiting reply': 'जवाफ प्रतीक्षामा',

  'Office Information': 'कार्यालय जानकारी',
  'Office Location': 'कार्यालय स्थान',
  'Bagmati Province, Nepal': 'बागमती प्रदेश, नेपाल',
  'Office Hours': 'कार्यालय समय',
  'Sun–Thu: 5 PM · Fri: 3 PM': 'आइत–बिही: ५ बजे · शुक्र: ३ बजे',
  'Sunday to Friday (Fri: 3 PM)': 'आइतबार देखि शुक्रबार (शुक्रबार: ३ बजे)',
  'Enquiry Helpline': 'सोधपुछ हेल्पलाइन',
  '01-5971880 / 01-4262447': '०१-५९७१८८० / ०१-४२६२४४७',
  'Direct Record Assistance': 'प्रत्यक्ष अभिलेख सहायता',
  'Service Counters': 'सेवा काउन्टरहरू',
  'Room 102 & 104': 'कोठा १०२ र १०४',
  'Citizenship & NID Desks': 'नागरिकता र एनआईडी डेस्क',

  'e-Queue AI Assistant': 'ई-क्यू एआई सहायक',
  'Online · replies instantly': 'अनलाइन · तुरुन्त जवाफ',
  'Ask a question…': 'प्रश्न सोध्नुहोस्…',
  'Required documents': 'आवश्यक कागजात',
  'Office hours': 'कार्यालय समय',
  'Token & queue': 'टोकन र लाइन',
  'Lost certificate': 'हराएको प्रमाणपत्र',
  'NID enrolment': 'एनआईडी दर्ता',
  'Fees': 'शुल्क',

  'Accessibility': 'पहुँचयोग्यता',
  'Language': 'भाषा',
  'Text Size': 'अक्षर आकार',
  'High Contrast': 'उच्च कन्ट्रास्ट',
  'Text Align': 'अक्षर पङ्क्तिबद्ध',
  'Grayscale': 'ग्रेस्केल',
  'Spacing': 'अक्षर दूरी',
  'Line Height': 'हरफ उचाइ',
  'Serif Font': 'सेरिफ फन्ट',
  'Saturation': 'रङ गाढापन',
  'Dyslexia': 'डिस्लेक्सिया मैत्री',
  'Big Cursor': 'ठूलो कर्सर',
  'Hide Images': 'तस्बिर लुकाउनुहोस्',
  'Pause Motion': 'एनिमेसन रोक्नुहोस्',
  'Read Page': 'पृष्ठ पढ्नुहोस्',
  'Voice Input': 'आवाज इनपुट',

  'Workstation Console': 'कार्यक्षेत्र कन्सोल',
  'Live Queue & Counter': 'प्रत्यक्ष लाम तथा काउन्टर',
  'Counter Terminals': 'काउन्टर टर्मिनलहरू',
  'Circulars & Notices': 'सूचना तथा परिपत्र',
  'Citizen Queries': 'नागरिक सोधपुछ',
  'Call Next Token': 'अर्को टोकन बोलाउनुहोस्',
  'Recall Token': 'टोकन पुनः बोलाउनुहोस्',
  '+ Issue Token': '+ नयाँ टोकन जारी',
  '+ Issue NID Token': '+ एनआईडी टोकन जारी',
  'Save Status Manually': 'म्यानुअल सुरक्षित गर्नुहोस्',
  'Currently Serving Token': 'हाल सेवा दिइँदै टोकन',
  'Latest Issued Token': 'पछिल्लो जारी टोकन',
  'Office Crowd Advisory Level': 'कार्यालय भीड स्तर सल्लाह',
  'Test Bell': 'घण्टी परीक्षण'
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('sqms_lang') || 'en');

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    localStorage.setItem('sqms_lang', lang);
  }, [lang]);

  const isNe = lang === 'ne';
  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'ne' : 'en'));

  // Translate an English string using NE_DICT
  const t = (enText) => (isNe && NE_DICT[enText]) || enText;

  // Inline bilingual pair helper: L('English', 'नेपाली')
  const L = (enText, neText) => (isNe ? neText : enText);

  // Convert numbers to Devanagari when in Nepali mode
  const num = (val) => (isNe ? toNeDigits(val) : String(val ?? ''));

  // Convert token string (e.g., C-118 -> च-११८) when in Nepali mode
  const tok = (val) => (isNe ? toNeToken(val) : String(val ?? ''));

  // Pick language field from { en, ne } object
  const pick = (obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return isNe ? obj.ne || obj.en || '' : obj.en || obj.ne || '';
  };

  // Format relative time in English or Nepali
  const timeAgo = (iso) => {
    if (!iso) return L('just now', 'भर्खरै');
    const diffMins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (diffMins < 1) return L('just now', 'भर्खरै');
    if (diffMins < 60) return L(`${diffMins} min ago`, `${num(diffMins)} मिनेट अघि`);
    const hours = Math.floor(diffMins / 60);
    if (hours < 24) return L(`${hours} hr ago`, `${num(hours)} घण्टा अघि`);
    const days = Math.floor(hours / 24);
    return L(`${days} day${days > 1 ? 's' : ''} ago`, `${num(days)} दिन अघि`);
  };

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, toggleLang, isNe, t, L, num, tok, pick, timeAgo }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
