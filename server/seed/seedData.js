const bcrypt = require('bcryptjs');
const Department = require('../models/Department');
const Requirement = require('../models/Requirement');
const Announcement = require('../models/Announcement');
const Inquiry = require('../models/Inquiry');
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');
const Token = require('../models/Token');

const NE_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
function toNeDigits(str) {
  return String(str).replace(/\d/g, (d) => NE_DIGITS[d]);
}

async function seedDatabase() {
  // 1. Seed Departments (citizenship & nid)
  const existingDept = await Department.findOne({ tokenPrefix: { $exists: true } });
  if (!existingDept) {
    await Department.deleteMany({});
    await Department.create([
      {
        code: 'citizenship',
        name: { en: 'Citizenship Service', ne: 'नागरिकता सेवा' },
        tokenPrefix: 'C',
        tokenPrefixNe: 'च',
        currentServingToken: 118,
        latestIssuedToken: 125,
        crowdLevel: 'high',
        isCrowdManualOverride: false,
        estimatedWaitMinutesPerPerson: 4,
        lastCalledCounter: 1,
        lastCalledRoom: '102',
        activeNotice: {
          en: 'High visitor volume expected after SEE examination results.',
          ne: 'एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित।'
        },
        counters: [
          {
            counterNumber: 1,
            roomNumber: '102',
            counterName: 'Citizenship Service (New Applications)',
            functionNe: 'नागरिकता सेवा (नयाँ आवेदन)',
            officerName: 'Khimraj Bhusal (Section Officer)',
            status: 'OPEN',
            isSeniorPriority: false,
            currentToken: 'C-118',
            tokensHandled: 0,
            avgMins: '',
            efficiency: ''
          },
          {
            counterNumber: 2,
            roomNumber: '102',
            counterName: 'Citizenship Service (Verification & Approvals)',
            functionNe: 'नागरिकता सेवा (रुजु तथा स्वीकृति)',
            officerName: 'P. Adhikari (Officer)',
            status: 'OPEN',
            isSeniorPriority: false,
            currentToken: 'C-117',
            tokensHandled: 0,
            avgMins: '',
            efficiency: ''
          },
          {
            counterNumber: 3,
            roomNumber: '102',
            counterName: 'Citizenship (Duplicate Certificate / प्रतिलिपि)',
            functionNe: 'नागरिकता (प्रतिलिपि प्रमाणपत्र)',
            officerName: 'S. Shrestha (Assistant)',
            status: 'OPEN',
            isSeniorPriority: true,
            currentToken: 'C-041',
            tokensHandled: 0,
            avgMins: '',
            efficiency: ''
          }
        ]
      },
      {
        code: 'nid',
        name: { en: 'National Identity Card', ne: 'राष्ट्रिय परिचयपत्र' },
        tokenPrefix: 'N',
        tokenPrefixNe: 'न',
        currentServingToken: 42,
        latestIssuedToken: 47,
        crowdLevel: 'moderate',
        isCrowdManualOverride: false,
        estimatedWaitMinutesPerPerson: 3,
        lastCalledCounter: 4,
        lastCalledRoom: '104',
        activeNotice: {
          en: 'NID enrolment desks close at 3:00 PM — please arrive early.',
          ne: 'एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — चाँडै आउनुहोस्।'
        },
        counters: [
          {
            counterNumber: 4,
            roomNumber: '104',
            counterName: 'NID Biometric Enrollment & Photo Capture',
            functionNe: 'एनआईडी बायोमेट्रिक दर्ता तथा फोटो',
            officerName: 'R. Karki (Technician)',
            status: 'OPEN',
            isSeniorPriority: false,
            currentToken: 'N-042',
            tokensHandled: 0,
            avgMins: '',
            efficiency: ''
          },
          {
            counterNumber: 5,
            roomNumber: '104',
            counterName: 'NID Card Verification & Dispatch',
            functionNe: 'एनआईडी कार्ड रुजु तथा वितरण',
            officerName: 'M. Rijal (Officer)',
            status: 'ON_BREAK',
            isSeniorPriority: false,
            currentToken: 'N-039',
            tokensHandled: 0,
            avgMins: '',
            efficiency: ''
          }
        ]
      }
    ]);
    console.log('[Seed] Created Citizenship & NID Departments');
  } else {
    // Idempotent backfill for existing local databases
    await Department.updateOne(
      { code: 'citizenship', lastCalledCounter: null },
      { $set: { lastCalledCounter: 1, lastCalledRoom: '102' } }
    );
    await Department.updateOne(
      { code: 'nid', lastCalledCounter: null },
      { $set: { lastCalledCounter: 4, lastCalledRoom: '104' } }
    );
  }

  // 2. Seed / Upgrade Document Checklists & Citizen Charter (Requirement)
  const pdfRequirements = [
    {
      departmentCode: 'citizenship',
      categoryKey: 'bydescent',
      categoryTitle: { en: 'Citizenship by Descent', ne: 'वंशजको आधारमा नागरिकता' },
      complianceNote: {
        en: 'Main first-time citizenship service for eligible Nepali applicants (commonly through a Nepali-citizen father or mother at birth; special constitutional provisions apply for maternal-lineage and parent-unknown cases). For married women, the DAO may also request marriage registration, husband’s citizenship, maternal-family lineage evidence, and relative identification. Confirm current forms and requirements with the DAO.',
        ne: 'योग्य नेपाली आवेदकका लागि प्रमुख पहिलो पटकको नागरिकता सेवा (जन्मका बखत नेपाली नागरिक बाबु वा आमामार्फत; मातृवंश र बाबुआमा पत्ता नलागेका विशेष संवैधानिक व्यवस्था लागू हुन्छन्)। विवाहित महिलाको हकमा विवाह दर्ता, पतिको नागरिकता, माइती पक्षको नागरिकता/वंशज प्रमाण र सनाखत माग हुन सक्छ।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Prescribed application form (Schedule 1 for citizenship by descent)',
          ne: 'तोकिएको अनुसूची–१ बमोजिमको नागरिकता आवेदन फारम'
        },
        {
          id: 'doc-2',
          en: 'Recommendation from the concerned ward / local level',
          ne: 'सम्बन्धित वडा / स्थानीय तहको सिफारिस पत्र'
        },
        {
          id: 'doc-3',
          en: 'Copy of Nepali citizenship certificate of father or mother (as applicable)',
          ne: 'बाबु वा आमाको नेपाली नागरिकता प्रमाणपत्रको प्रतिलिपि (लागू भएअनुसार)'
        },
        {
          id: 'doc-4',
          en: 'Birth registration certificate or accepted evidence of date and place of birth',
          ne: 'जन्मदर्ता प्रमाणपत्र वा जन्म मिति र स्थान खुल्ने मान्य प्रमाण'
        },
        {
          id: 'doc-5',
          en: 'Educational certificate or other supporting identity evidence (where relevant)',
          ne: 'शैक्षिक प्रमाणपत्र वा अन्य सहायक परिचय प्रमाण (सान्दर्भिक भएमा)'
        },
        {
          id: 'doc-6',
          en: 'Relationship verification and identification (Sanakhat) by an eligible relative where required by DAO',
          ne: 'प्रशासन कार्यालयले माग गरेअनुसार योग्य नातेदारद्वारा नाता प्रमाणित तथा सनाखत'
        },
        {
          id: 'doc-7',
          en: 'Recent passport-size photographs in the number and format prescribed by the DAO',
          ne: 'प्रशासन कार्यालयले तोकेको संख्या र आकारको हालसालै खिचेको पासपोर्ट साइज फोटो'
        },
        {
          id: 'doc-8',
          en: 'Migration certificate (if the applicant has migrated and DAO requires it)',
          ne: 'बसाइँसराइ प्रमाणपत्र (बसाइँ सरेको र कार्यालयले माग गरेमा)'
        },
        {
          id: 'doc-9',
          en: 'Additional evidence for special cases (maternal-lineage, parent-unknown, or married women: marriage registration & spouse/maternal citizenship)',
          ne: 'विशेष अवस्थाका लागि थप प्रमाण (मातृवंश, अभिभावक अज्ञात वा विवाहित महिलाको हकमा विवाह दर्ता र पति/माइतीको नागरिकता)'
        }
      ],
      feeNpr: 10,
      feeType: 'STAMP',
      feeNote: {
        en: 'NPR 10 revenue/postal stamp listed in Citizens Charter (citizenship issuance itself is free — confirm current stamp collection at DAO; not an online service fee).',
        ne: 'नागरिक बडापत्रमा रु. १० हुलाक/राजस्व टिकट उल्लेख छ (नागरिकता जारी निःशुल्क हो — हालको टिकट संकलन कार्यालयमा पुष्टि गर्नुहोस्)।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: 'Same Day'
    },
    {
      departmentCode: 'citizenship',
      categoryKey: 'marriage',
      categoryTitle: { en: 'Marriage-Based Naturalized', ne: 'वैवाहिक अङ्गीकृत नागरिकता' },
      complianceNote: {
        en: 'Distinct application route for a foreign woman married to a Nepali citizen. Staff must verify the current prescribed form (Schedule 7) and exact legal requirements before accepting an application.',
        ne: 'नेपाली नागरिकसँग विवाह गर्ने विदेशी महिलाका लागि छुट्टै वैवाहिक अङ्गीकृत नागरिकता प्रक्रिया। आवेदन स्वीकार गर्नुअघि कर्मचारीले हालको अनुसूची–७ र कानुनी सर्त रुजु गर्नुपर्छ।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Prescribed naturalization application form (Schedule 7)',
          ne: 'तोकिएको अनुसूची–७ बमोजिमको अङ्गीकृत नागरिकता आवेदन फारम'
        },
        {
          id: 'doc-2',
          en: 'Ward recommendation letter',
          ne: 'सम्बन्धित वडाको सिफारिस पत्र'
        },
        {
          id: 'doc-3',
          en: "Husband's Nepali citizenship certificate (original + copy)",
          ne: 'पतिको नेपाली नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)'
        },
        {
          id: 'doc-4',
          en: 'Marriage registration certificate (original + copy)',
          ne: 'विवाह दर्ता प्रमाणपत्र (मूल + प्रतिलिपि)'
        },
        {
          id: 'doc-5',
          en: 'Foreign identity or nationality document',
          ne: 'विदेशी परिचयपत्र वा राष्ट्रियता खुल्ने कागजात'
        },
        {
          id: 'doc-6',
          en: 'Evidence that the process of renouncing foreign citizenship has been initiated, as required by law',
          ne: 'कानुनबमोजिम विदेशी नागरिकता त्याग्ने कारबाही चलाएको प्रमाण'
        },
        {
          id: 'doc-7',
          en: 'Police verification / inquiry documents where required',
          ne: 'आवश्यक परेमा प्रहरी प्रतिवेदन / सर्जमिन मुचुल्का कागजात'
        },
        {
          id: 'doc-8',
          en: "Husband's identification (Sanakhat); if unavailable, alternative relative identification & relationship evidence accepted by DAO",
          ne: 'पतिको सनाखत; पति अनुपस्थित भएमा कार्यालयले स्वीकार गर्ने वैकल्पिक नातेदारको सनाखत र नाता प्रमाण'
        },
        {
          id: 'doc-9',
          en: 'Five (5) recent passport-size photographs in the format specified by the DAO',
          ne: 'प्रशासन कार्यालयले तोकेको आकारको ५ प्रति हालसालै खिचेको पासपोर्ट साइज फोटो'
        }
      ],
      feeNpr: 10,
      feeType: 'STAMP',
      feeNote: {
        en: 'NPR 10 stamp charge listed in Citizens Charter — confirm current payable stamp/collection practice at DAO.',
        ne: 'नागरिक बडापत्रमा रु. १० टिकट शुल्क उल्लेख छ — हालको संकलन व्यवस्था कार्यालयमा पुष्टि गर्नुहोस्।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: '1–2 Working Days'
    },
    {
      departmentCode: 'citizenship',
      categoryKey: 'naturalized',
      categoryTitle: { en: 'Other Naturalized Citizenship', ne: 'अन्य अङ्गीकृत नागरिकता' },
      complianceNote: {
        en: 'Covers statutory naturalization grounds such as certain children of Nepali women married to foreign citizens, children of naturalized citizens, and foreign persons meeting special contribution criteria. These cases require individualized legal review at the DAO — do not rely on a single universal checklist or automated eligibility approval.',
        ne: 'विदेशी नागरिकसँग विवाह गरेकी नेपाली महिलाका सन्तान, अङ्गीकृत नागरिकका सन्तान तथा विशेष योगदान पुर्‍याएका विदेशी नागरिकसम्बन्धी कानुनी आधार यसमा पर्छन्। यस्ता निवेदनमा व्यक्तिगत कानुनी जाँच आवश्यक हुन्छ।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Prescribed naturalization application form applicable to the specific statutory ground',
          ne: 'सम्बन्धित कानुनी आधारअनुसारको तोकिएको अङ्गीकृत आवेदन फारम'
        },
        {
          id: 'doc-2',
          en: 'Ward / local-level recommendation and residency or family-lineage evidence',
          ne: 'वडा / स्थानीय तहको सिफारिस तथा निवास वा पारिवारिक सम्बन्धको प्रमाण'
        },
        {
          id: 'doc-3',
          en: 'Supporting parental citizenship, birth, or special statutory eligibility documents',
          ne: 'अभिभावकको नागरिकता, जन्म वा विशेष कानुनी योग्यता खुल्ने सहायक कागजात'
        },
        {
          id: 'doc-4',
          en: 'Evidence regarding foreign citizenship status / renunciation where required by law',
          ne: 'कानुनबमोजिम विदेशी नागरिकता स्थिति वा त्यागसम्बन्धी प्रमाण (आवश्यक परेमा)'
        },
        {
          id: 'doc-5',
          en: 'Recent passport-size photographs and additional inquiry documents requested after DAO legal review',
          ne: 'हालसालैका पासपोर्ट साइज फोटो तथा कानुनी जाँचपछि कार्यालयले माग गरेका थप कागजात'
        }
      ],
      feeNpr: 0,
      feeType: 'VERIFY',
      feeNote: {
        en: 'No single fixed fee confirmed — payable stamp or fee depends on the specific statutory category; verify with DAO.',
        ne: 'एकमुष्ट निश्चित शुल्क तोकिएको छैन — उपश्रेणीअनुसार लाग्ने शुल्क प्रशासन कार्यालयमा पुष्टि गर्नुहोस्।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: 'Individual Legal Review'
    },
    {
      departmentCode: 'citizenship',
      categoryKey: 'nrn',
      categoryTitle: { en: 'Non-Resident Nepali (NRN)', ne: 'गैरआवासीय नेपाली (NRN)' },
      complianceNote: {
        en: 'Specialized application for eligible persons meeting constitutional and legal NRN citizenship conditions, with additional foreign citizenship and Nepali ancestry evidence. Confirm current forms (Schedule 8C & 8D) and exact requirements with the DAO.',
        ne: 'संवैधानिक र कानुनी सर्त पूरा गर्ने गैरआवासीय नेपालीका लागि विशेष आवेदन। विदेशी नागरिकता र नेपाली मूलको प्रमाणसहित हालको अनुसूची–८ग र ८घ फारम कार्यालयमा पुष्टि गर्नुहोस्।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Prescribed NRN citizenship application and oath forms (Schedule 8C)',
          ne: 'तोकिएको अनुसूची–८ग बमोजिमको गैरआवासीय नेपाली नागरिकता आवेदन तथा शपथ फारम'
        },
        {
          id: 'doc-2',
          en: 'Commitment letter (Schedule 8D)',
          ne: 'अनुसूची–८घ बमोजिमको प्रतिबद्धता पत्र'
        },
        {
          id: 'doc-3',
          en: 'Proof of previous Nepali citizenship or qualifying parental / ancestral Nepali connection',
          ne: 'पूर्व नेपाली नागरिकता वा बाबु/आमा/हजुरबुबा/हजुरआमाको नेपाली मूल खुल्ने प्रमाण'
        },
        {
          id: 'doc-4',
          en: 'Foreign citizenship certificate',
          ne: 'विदेशी नागरिकताको प्रमाणपत्र'
        },
        {
          id: 'doc-5',
          en: 'Valid foreign passport',
          ne: 'वैध विदेशी राहदानी'
        },
        {
          id: 'doc-6',
          en: 'Supporting residence, relationship documents, and recent passport-size photographs',
          ne: 'निवास र नाता खुल्ने सहायक कागजात तथा हालसालै खिचेको पासपोर्ट साइज फोटो'
        }
      ],
      feeNpr: 0,
      feeType: 'VERIFY',
      feeNote: {
        en: 'No separate fee confirmed in Citizens Charter — confirm current payable fee/stamp with the DAO.',
        ne: 'नागरिक बडापत्रमा छुट्टै शुल्क पुष्टि गरिएको छैन — हाल लाग्ने शुल्क कार्यालयमा पुष्टि गर्नुहोस्।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: '3 Working Days'
    },
    {
      departmentCode: 'citizenship',
      categoryKey: 'honorary',
      categoryTitle: { en: 'Honorary Citizenship (Info Only)', ne: 'मानार्थ नागरिकता (सूचना मात्र)' },
      complianceNote: {
        en: 'Honorary citizenship is a special government-level recognition, not an ordinary applicant-initiated counter service. Inquiries are routed to authorized staff rather than a routine self-service queue or automated eligibility check.',
        ne: 'मानार्थ नागरिकता नेपाल सरकारको विशेष निर्णयबाट प्रदान गरिने सम्मान हो, यो सामान्य काउन्टर सेवा होइन। यससम्बन्धी जिज्ञासा अधिकृत कर्मचारीमार्फत समन्वय गरिन्छ।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Government of Nepal decision letter / Ministerial authorization',
          ne: 'नेपाल सरकारको निर्णय पत्र / मन्त्रालयको अधिकारिक पत्र'
        },
        {
          id: 'doc-2',
          en: 'Valid passport and supporting identity documents',
          ne: 'वैध राहदानी र सहायक परिचय कागजात'
        },
        {
          id: 'doc-3',
          en: 'Staff-coordinated verification documents as directed by the Ministry / DAO',
          ne: 'मन्त्रालय वा प्रशासन कार्यालयले तोकेअनुसार कर्मचारीमार्फत रुजु गरिने कागजात'
        }
      ],
      feeNpr: 0,
      feeType: 'FREE',
      feeNote: {
        en: 'Special government process — no routine public fee or standard online counter booking.',
        ne: 'विशेष सरकारी प्रक्रिया — सामान्य सार्वजनिक शुल्क वा नियमित अनलाइन काउन्टर बुकिङ हुँदैन।'
      },
      isInformationalOnly: true,
      turnaroundTimeSla: 'Government / Staff-Managed'
    },
    {
      departmentCode: 'citizenship',
      categoryKey: 'duplicate',
      categoryTitle: { en: 'Duplicate Citizenship (Lost / Damaged)', ne: 'प्रतिलिपि नागरिकता (हराएको / नष्ट)' },
      complianceNote: {
        en: 'For a lost, damaged, or unusable citizenship certificate — apply for a duplicate (Schedule 16) rather than a new citizenship. If your original certificate was issued by a different district, inter-district duplicate rules may require a separate schedule, identity/NIN evidence, and verification against government records.',
        ne: 'नागरिकता हराएमा वा च्यातिए/नष्ट भएमा नयाँ होइन प्रतिलिपि (अनुसूची–१६) को लागि निवेदन दिनुपर्छ। अर्को जिल्लाबाट जारी भएको नागरिकताको प्रतिलिपिका लागि अन्तर–जिल्ला रुजु र छुट्टै अनुसूची आवश्यक पर्न सक्छ।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Prescribed duplicate citizenship application form (Schedule 16)',
          ne: 'तोकिएको अनुसूची–१६ बमोजिमको प्रतिलिपि नागरिकता आवेदन फारम'
        },
        {
          id: 'doc-2',
          en: 'Photocopy of the old citizenship certificate (if available)',
          ne: 'पुरानो नागरिकता प्रमाणपत्रको फोटोकपी (उपलब्ध भएमा)'
        },
        {
          id: 'doc-3',
          en: 'If lost with no photocopy: alternative identity evidence (National Identity Card / NIN, passport, or land ownership certificate / Lalpurja), subject to verification',
          ne: 'मूल र फोटोकपी दुवै नभएमा: वैकल्पिक परिचय प्रमाण (राष्ट्रिय परिचयपत्र/NIN, राहदानी वा जग्गाधनी प्रमाणपुर्जा/लालपुर्जा) — रुजुको अधीनमा'
        },
        {
          id: 'doc-4',
          en: 'Local-level / ward recommendation where required (exceptions apply in specified cases where official digital records verify the applicant)',
          ne: 'आवश्यक परेमा वडा / स्थानीय तहको सिफारिस (सरकारी डिजिटल अभिलेखबाट प्रमाणित हुने तोकिएका अवस्थामा छुट हुन सक्छ)'
        },
        {
          id: 'doc-5',
          en: 'Original damaged certificate (if applying for a torn or damaged document rather than a lost one)',
          ne: 'च्यातिएको वा क्षतिग्रस्त मूल नागरिकता प्रमाणपत्र (हराएको नभई बिग्रिएको अवस्थामा)'
        },
        {
          id: 'doc-6',
          en: 'Migration evidence or inter-district verification documents (if current district differs from original issuing district)',
          ne: 'बसाइँसराइ वा अन्तर–जिल्ला रुजु कागजात (हालको जिल्ला र नागरिकता जारी भएको जिल्ला फरक भएमा)'
        },
        {
          id: 'doc-7',
          en: 'Additional documents & photographs requested by the DAO for identity, record, and relationship verification',
          ne: 'परिचय, अभिलेख र नाता रुजुका लागि कार्यालयले माग गरेका थप कागजात तथा फोटो'
        }
      ],
      feeNpr: 13,
      feeType: 'STAMP',
      feeNote: {
        en: 'NPR 13 stamp charge listed in Citizens Charter — confirm current rules and whether collected physically or electronically at DAO.',
        ne: 'नागरिक बडापत्रमा रु. १३ टिकट शुल्क उल्लेख छ — हालको नियम र संकलन विधि कार्यालयमा पुष्टि गर्नुहोस्।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: 'Same Day'
    },
    {
      departmentCode: 'citizenship',
      categoryKey: 'both_lost',
      categoryTitle: { en: 'Both Citizenship & NID Lost (Manual Recovery)', ne: 'नागरिकता र एनआईडी दुवै हराएको (म्यानुअल रुजु)' },
      complianceNote: {
        en: 'HIGH-FRICTION CASE — Do NOT create a new identity record or new NIN. Follow the 5-step manual DAO recovery workflow below. CRITICAL EXCEPTION: If you have NO photocopy, NO NID/NIN, NO passport, and NO land ownership certificate (Lalpurja), your case is flagged for manual identity and historical record verification at DAO (duplicate issuance cannot be guaranteed automatically).',
        ne: 'विशेष संवेदनशील अवस्था — कहिल्यै पनि नयाँ परिचय वा नयाँ NIN दर्ता नगर्नुहोस्। तलको ५-चरणको म्यानुअल रुजु प्रक्रिया अपनाउनुहोस्। महत्वपूर्ण सूचना: यदि फोटोकपी, एनआईडी/NIN, राहदानी र लालपुर्जा केही पनि छैन भने ऐतिहासिक अभिलेखको म्यानुअल जाँचका लागि प्रशासन कार्यालयमा सम्पर्क गर्नुपर्छ।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Step 1 — Start duplicate citizenship inquiry: gather any available evidence (old photocopy, passport, Lalpurja, or known NIN)',
          ne: 'चरण १ — प्रतिलिपि नागरिकता सोधपुछ सुरु: उपलब्ध कुनै पनि प्रमाण संकलन (पुरानो फोटोकपी, राहदानी, लालपुर्जा वा थाहा भएको NIN)'
        },
        {
          id: 'doc-2',
          en: 'Step 2 — Manual DAO record verification: counter staff check the original citizenship ledger/record and confirm required schedule & evidence',
          ne: 'चरण २ — म्यानुअल अभिलेख रुजु: कर्मचारीले मूल नागरिकता अभिलेख/ढड्डा जाँच गरी आवश्यक अनुसूची र प्रमाण यकिन गर्ने'
        },
        {
          id: 'doc-3',
          en: 'Step 3 — Complete duplicate citizenship issuance: duplicate certificate is issued only after prescribed DAO verification and approval',
          ne: 'चरण ३ — प्रतिलिपि नागरिकता प्राप्ति: प्रशासन कार्यालयको रुजु र स्वीकृतिपछि मात्र प्रतिलिपि नागरिकता जारी हुने'
        },
        {
          id: 'doc-4',
          en: 'Step 4 — Recover / verify existing NIN: once identity is established, use authorized NID process to locate your existing National Identity Number',
          ne: 'चरण ४ — पुरानो NIN पुनः प्राप्त/रुजु: परिचय स्थापित भएपछि अधिकृत एनआईडी प्रक्रियाबाट आफ्नो पुरानो NIN पत्ता लगाउने'
        },
        {
          id: 'doc-5',
          en: 'Step 5 — Request duplicate NID reprint: submit the official DONIDCR reprint request using your existing NIN and pay the NPR 500 replacement fee',
          ne: 'चरण ५ — प्रतिलिपि एनआईडी पुनः मुद्रण: पुरानो NIN प्रयोग गरी आधिकारिक DONIDCR पोर्टलबाट पुनः मुद्रण निवेदन दिई रु. ५०० शुल्क तिर्ने'
        }
      ],
      feeNpr: 13,
      feeType: 'STAMP',
      feeNote: {
        en: 'Two separate stages — Stage 1: Duplicate Citizenship (NPR 13 stamp at DAO). Stage 2: Duplicate NID Reprint (NPR 500 via DONIDCR after NIN recovery). Displayed separately; never combined.',
        ne: 'दुई छुट्टाछुट्टै चरण — चरण १: प्रतिलिपि नागरिकता (रु. १३ टिकट)। चरण २: प्रतिलिपि एनआईडी (NIN रुजु पछि रु. ५०० DONIDCR शुल्क)।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: 'Manual DAO Verification'
    },
    {
      departmentCode: 'nid',
      categoryKey: 'nid',
      categoryTitle: { en: 'First-Time NID Enrollment', ne: 'पहिलो पटक राष्ट्रिय परिचयपत्र दर्ता' },
      complianceNote: {
        en: 'Book your appointment date & time directly via the official DONIDCR Pre-Enrollment Portal (https://enrollment.donidcr.gov.np/PreEnrollment/) — separate SQMS online ticket booking is not required. Workflow: online pre-enrollment & appointment booking → counter visit with printed slip & original documents → biometric capture → NIN generation & card delivery tracking.',
        ne: 'आधिकारिक DONIDCR पूर्व-दर्ता पोर्टल (https://enrollment.donidcr.gov.np/PreEnrollment/) बाटै अपोइन्टमेन्ट मिति र समय बुक गर्नुहोस् — छुट्टै अनलाइन टोकन बुक गर्नु पर्दैन। प्रक्रिया: अनलाइन पूर्व-दर्ता र समय बुकिङ → प्रिन्ट स्लिप र मूल कागजातसहित काउन्टर उपस्थिति → बायोमेट्रिक दर्ता → NIN सिर्जना र कार्ड वितरण।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'DONIDCR Online Pre-Enrollment Form / printed appointment slip (must be filled before visiting the office — includes booking date & time)',
          ne: 'DONIDCR अनलाइन पूर्व-दर्ता फारम / प्रिन्ट गरिएको अपोइन्टमेन्ट स्लिप (कार्यालय आउनुअघि अनलाइन भर्नुपर्ने — बुकिङ मिति र समय सहित)',
          url: 'https://enrollment.donidcr.gov.np/PreEnrollment/'
        },
        {
          id: 'doc-2',
          en: 'Original Nepali citizenship certificate',
          ne: 'मूल नेपाली नागरिकता प्रमाणपत्र'
        },
        {
          id: 'doc-3',
          en: "Parents' citizenship details/copies and grandparents' name/details evidence (where requested by DAO)",
          ne: 'बाबुआमाको नागरिकता विवरण/प्रतिलिपि र हजुरबुबा–हजुरआमाको नाम/विवरण खुल्ने प्रमाण (कार्यालयले माग गरेमा)'
        },
        {
          id: 'doc-4',
          en: 'Marriage registration certificate (where applicable)',
          ne: 'विवाह दर्ता प्रमाणपत्र (लागू भएमा)'
        },
        {
          id: 'doc-5',
          en: 'Migration certificate (where applicable)',
          ne: 'बसाइँसराइ प्रमाणपत्र (लागू भएमा)'
        },
        {
          id: 'doc-6',
          en: 'Any additional supporting documents requested for record discrepancies or special cases',
          ne: 'विवरण फरक परेमा वा विशेष अवस्थाका लागि माग गरिएका अतिरिक्त सहायक कागजात'
        }
      ],
      feeNpr: 0,
      feeType: 'FREE',
      feeNote: {
        en: 'Free (no fee listed in Citizens Charter for initial NID enrollment).',
        ne: 'निःशुल्क (पहिलो पटक एनआईडी दर्ताका लागि नागरिक बडापत्रमा शुल्क तोकिएको छैन)।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: 'Biometrics: 15 mins (Card delivery separate)'
    },
    {
      departmentCode: 'nid',
      categoryKey: 'nid_duplicate',
      categoryTitle: { en: 'Lost / Damaged NID (Duplicate / Reprint)', ne: 'हराएको / क्षतिग्रस्त एनआईडी (प्रतिलिपि / पुनः मुद्रण)' },
      complianceNote: {
        en: 'Replacement is linked to your existing National Identity Number (NIN) via the DONIDCR Citizen Portal — do NOT register for a new NIN merely because the physical card is lost or damaged. Enter details, submit replacement request, pay the official NPR 500 fee, and track card reprint status.',
        ne: 'भौतिक कार्ड हराए वा बिग्रिएमा नयाँ NIN दर्ता गर्नु हुँदैन — यो प्रक्रिया तपाईंको पुरानै NIN सँग जोडिन्छ। आधिकारिक DONIDCR नागरिक पोर्टलमा विवरण भरी रु. ५०० शुल्क तिरेर पुनः मुद्रण स्थिति ट्र्याक गर्नुहोस्।'
      },
      documents: [
        {
          id: 'doc-1',
          en: 'Existing National Identity Number (NIN) — do NOT create a new enrollment',
          ne: 'पुरानो राष्ट्रिय परिचयपत्र नम्बर (NIN) — नयाँ दर्ता नगर्नुहोस्'
        },
        {
          id: 'doc-2',
          en: 'Active mobile number (for OTP verification and reprint status tracking)',
          ne: 'सक्रिय मोबाइल नम्बर (ओटीपी रुजु र कार्ड पुनः मुद्रण ट्र्याकिङका लागि)'
        },
        {
          id: 'doc-3',
          en: 'Applicant full name in English and Nepali (matching original NIN record)',
          ne: 'आवेदकको पूरा नाम अंग्रेजी र नेपालीमा (मूल NIN अभिलेखसँग मिल्ने)'
        },
        {
          id: 'doc-4',
          en: 'Selected verification office & DONIDCR Citizen Portal verification details',
          ne: 'छनोट गरिएको रुजु कार्यालय तथा DONIDCR नागरिक पोर्टल रुजु विवरण'
        },
        {
          id: 'doc-5',
          en: 'Original Nepali citizenship certificate (for DAO verification if required) & NPR 500 reprint payment receipt',
          ne: 'मूल नेपाली नागरिकता प्रमाणपत्र (कार्यालय रुजु आवश्यक परेमा) तथा रु. ५०० पुनः मुद्रण भुक्तानी रसिद'
        }
      ],
      feeNpr: 500,
      feeType: 'SERVICE_FEE',
      feeNote: {
        en: 'NPR 500 official replacement/reprint fee referenced by DONIDCR Citizen Portal rules.',
        ne: 'DONIDCR नागरिक पोर्टल नियमअनुसार रु. ५०० आधिकारिक प्रतिलिपि/पुनः मुद्रण शुल्क।'
      },
      isInformationalOnly: false,
      turnaroundTimeSla: 'DONIDCR Reprint Tracking'
    }
  ];

  const hasPdfUpgrade = await Requirement.findOne({ categoryKey: 'nid_duplicate' });
  if (!hasPdfUpgrade) {
    for (const item of pdfRequirements) {
      await Requirement.findOneAndUpdate(
        { categoryKey: item.categoryKey },
        { $set: item },
        { upsert: true, new: true }
      );
    }
    console.log(`[Seed] Upserted ${pdfRequirements.length} PDF-aligned Service Checklists`);
  } else {
    // Ensure First-Time NID Enrollment has the DONIDCR Pre-Enrollment form link as a required document
    const nidReq = await Requirement.findOne({ categoryKey: 'nid' });
    const hasPreEnrollUrl = nidReq?.documents?.some(
      (d) => d.url === 'https://enrollment.donidcr.gov.np/PreEnrollment/'
    );
    if (!hasPreEnrollUrl) {
      const nidItem = pdfRequirements.find((item) => item.categoryKey === 'nid');
      if (nidItem) {
        await Requirement.findOneAndUpdate(
          { categoryKey: 'nid' },
          { $set: nidItem },
          { upsert: true, new: true }
        );
        console.log('[Seed] Updated First-Time NID Enrollment checklist with DONIDCR Pre-Enrollment form');
      }
    }
  }

  // 3. Seed Officer Users
  if ((await User.countDocuments()) === 0) {
    const passwordHash = await bcrypt.hash(process.env.SEED_OFFICER_PASSWORD || 'admin', 10);
    await User.create([
      {
        username: 'admin',
        passwordHash,
        role: 'SUPERVISOR',
        employeeId: 'DAO-KTM-2081/042',
        designation: {
          en: 'Information Officer · Section Officer',
          ne: 'सूचना अधिकृत · शाखा अधिकृत'
        },
        name: { en: 'Khimraj Bhusal', ne: 'खिमराज भुसाल' },
        desk: 1,
        room: '102',
        departments: ['citizenship', 'nid']
      }
    ]);
    console.log('[Seed] Created default officer account (username: admin)');
  } else {
    await User.updateOne(
      { username: 'admin', $or: [{ employeeId: { $exists: false } }, { employeeId: '' }] },
      {
        $set: {
          employeeId: 'DAO-KTM-2081/042',
          designation: {
            en: 'Information Officer · Section Officer',
            ne: 'सूचना अधिकृत · शाखा अधिकृत'
          }
        }
      }
    );
  }

  // 4. Seed Announcements
  const existingAnn = await Announcement.findOne({ targetDepartment: { $exists: true } });
  if (!existingAnn) {
    await Announcement.deleteMany({});
    await Announcement.create([
      {
        dispatchNo: 'च.नं. २०८३/८४-१४२',
        title: {
          en: 'Extended counter hours for SEE examination graduates',
          ne: 'एसईई परीक्षा उत्तीर्णका लागि काउन्टर समय थप'
        },
        body: {
          en: 'High visitor volume expected after SEE examination results. Additional verification desks are open until 4:30 PM.',
          ne: 'एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित। दिउँसो ४:३० बजेसम्म अतिरिक्त डेस्क खुला।'
        },
        priority: 'URGENT',
        targetDepartment: 'citizenship',
        isActive: true,
        signatoryName: 'K. Bhusal'
      },
      {
        dispatchNo: 'च.नं. २०८३/८४-१३९',
        title: {
          en: 'NID biometric enrolment desk schedule',
          ne: 'राष्ट्रिय परिचयपत्र बायोमेट्रिक दर्ता समय तालिका'
        },
        body: {
          en: 'NID enrolment desks close at 3:00 PM — please arrive early with your printed pre-enrolment slip.',
          ne: 'एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — कृपया अनलाइन स्लिप सहित चाँडै आउनुहोस्।'
        },
        priority: 'ROUTINE',
        targetDepartment: 'nid',
        isActive: true,
        signatoryName: 'M. Rijal'
      }
    ]);
    console.log('[Seed] Created sample Announcements');
  }

  // 5. Seed Citizen Inquiries
  const existingInq = await Inquiry.findOne({ queryText: { $exists: true } });
  if (!existingInq) {
    await Inquiry.deleteMany({});
    await Inquiry.create([
      {
        ticketId: 'DAO-1041',
        citizenName: 'Sita Sharma',
        queryText: "My father's citizenship photocopy is faded — will it be accepted at the counter?",
        channel: 'public_form',
        departmentCode: 'citizenship',
        category: 'bydescent',
        status: 'ANSWERED',
        officerReply: {
          replyText: 'As long as the certificate number and photograph are legible, a faded photocopy is accepted. If either is unclear, bring the original.',
          repliedAt: new Date(Date.now() - 3600 * 1000 * 12),
          officerName: 'Information Officer'
        }
      },
      {
        ticketId: 'DAO-1042',
        citizenName: 'Ramesh Sharma',
        queryText: 'What documents are required to obtain a citizenship certificate by descent?',
        channel: 'public_form',
        departmentCode: 'citizenship',
        category: 'bydescent',
        status: 'PENDING'
      },
      {
        ticketId: 'DAO-2041',
        citizenName: 'Bikash Tamang',
        queryText: 'If I arrive at 2 PM, will I still get a token for the NID desk?',
        channel: 'public_form',
        departmentCode: 'nid',
        category: 'nid',
        status: 'ANSWERED',
        officerReply: {
          replyText: 'Tokens for NID are issued until 3:00 PM, but on busy days the counter may stop accepting new tokens earlier. Try to arrive before 1 PM.',
          repliedAt: new Date(Date.now() - 3600 * 1000 * 24),
          officerName: 'Information Officer'
        }
      }
    ]);
    console.log('[Seed] Created sample Citizen Inquiries');
  }

  // 6. Seed Audit Logs
  const existingAudit = await AuditLog.findOne({ departmentCode: { $exists: true } });
  if (!existingAudit) {
    await AuditLog.deleteMany({});
    await AuditLog.create([
      {
        departmentCode: 'citizenship',
        counterNumber: 1,
        officerName: 'K. Bhusal',
        action: 'CALL_NEXT',
        tokenString: 'C-118',
        details: '[Citizenship] Called next token C-118',
        detailsNe: '[नागरिकता] अर्को टोकन बोलाइयो च-११८'
      },
      {
        departmentCode: 'citizenship',
        counterNumber: 1,
        officerName: 'K. Bhusal',
        action: 'COMPLETE_TOKEN',
        tokenString: 'C-117',
        details: '[Citizenship] Verified descent documents & completed token C-117',
        detailsNe: '[नागरिकता] वंशज कागजात रुजु र टोकन च-११७ सम्पन्न'
      },
      {
        departmentCode: 'citizenship',
        counterNumber: 2,
        officerName: 'P. Adhikari',
        action: 'ISSUE_TOKEN',
        tokenString: 'C-125',
        details: '[Citizenship] Issued walk-in token C-125',
        detailsNe: '[नागरिकता] टोकन जारी गरियो च-१२५'
      },
      {
        departmentCode: 'nid',
        counterNumber: 4,
        officerName: 'M. Rijal',
        action: 'CALL_NEXT',
        tokenString: 'N-042',
        details: '[National ID] Called next token N-042',
        detailsNe: '[राष्ट्रिय परिचयपत्र] अर्को टोकन बोलाइयो न-०४२'
      }
    ]);
    console.log('[Seed] Created initial Audit Logs');
  }

  // 7. Seed realistic today Token records for live daily analytics
  if ((await Token.countDocuments()) === 0) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayAt = (hour, minute) =>
      new Date(startOfToday.getTime() + (hour * 60 + minute) * 60000);

    const tokenDocs = [];

    // Citizenship historical tokens: C-090 .. C-117 (28 tokens across 10 AM - 4 PM)
    const citizenshipSchedule = [
      [10, 5], [10, 18], [10, 32], [10, 47],
      [11, 3], [11, 11], [11, 19], [11, 27], [11, 36], [11, 44], [11, 53],
      [12, 4], [12, 12], [12, 22], [12, 31], [12, 41], [12, 52],
      [13, 8], [13, 20], [13, 34], [13, 48],
      [14, 6], [14, 24], [14, 43],
      [15, 10], [15, 35],
      [16, 5], [16, 22]
    ];
    const citizenshipCategories = ['bydescent', 'naturalized', 'marriage', 'duplicate', 'nrn'];

    citizenshipSchedule.forEach(([h, m], idx) => {
      const num = 90 + idx;
      const padded = String(num).padStart(3, '0');
      const issuedAt = todayAt(h, m);
      const waitMins = 6 + (idx % 9);
      const serviceMins = 4 + (idx % 5);
      const calledAt = new Date(issuedAt.getTime() + waitMins * 60000);
      const completedAt = new Date(calledAt.getTime() + serviceMins * 60000);
      const isSkipped = idx === 8 || idx === 19;

      tokenDocs.push({
        departmentCode: 'citizenship',
        tokenNumber: num,
        tokenString: `C-${padded}`,
        tokenStringNe: `च-${toNeDigits(padded)}`,
        category: citizenshipCategories[idx % citizenshipCategories.length],
        status: isSkipped ? 'SKIPPED' : 'COMPLETED',
        counterServedAt: (idx % 3) + 1,
        issuedAt,
        calledAt,
        completedAt,
        waitTimeSeconds: waitMins * 60,
        createdAt: issuedAt,
        updatedAt: completedAt
      });
    });

    // Currently serving Citizenship token C-118 + waiting C-119 .. C-125
    const c118Issued = todayAt(16, 25);
    const c118Called = todayAt(16, 35);
    tokenDocs.push({
      departmentCode: 'citizenship',
      tokenNumber: 118,
      tokenString: 'C-118',
      tokenStringNe: `च-${toNeDigits('118')}`,
      category: 'bydescent',
      status: 'SERVING',
      counterServedAt: 1,
      issuedAt: c118Issued,
      calledAt: c118Called,
      waitTimeSeconds: 600,
      createdAt: c118Issued,
      updatedAt: c118Called
    });

    for (let n = 119; n <= 125; n++) {
      const padded = String(n).padStart(3, '0');
      const issuedAt = todayAt(16, 27 + (n - 119) * 3);
      tokenDocs.push({
        departmentCode: 'citizenship',
        tokenNumber: n,
        tokenString: `C-${padded}`,
        tokenStringNe: `च-${toNeDigits(padded)}`,
        category: citizenshipCategories[n % citizenshipCategories.length],
        status: 'WAITING',
        issuedAt,
        createdAt: issuedAt,
        updatedAt: issuedAt
      });
    }

    // NID historical tokens: N-024 .. N-041 (18 tokens across 10 AM - 3 PM)
    const nidSchedule = [
      [10, 8], [10, 25], [10, 42],
      [11, 5], [11, 17], [11, 29], [11, 41], [11, 54],
      [12, 7], [12, 21], [12, 35], [12, 49],
      [13, 10], [13, 28], [13, 46],
      [14, 12], [14, 38],
      [15, 8]
    ];

    nidSchedule.forEach(([h, m], idx) => {
      const num = 24 + idx;
      const padded = String(num).padStart(3, '0');
      const issuedAt = todayAt(h, m);
      const waitMins = 7 + (idx % 7);
      const serviceMins = 5 + (idx % 4);
      const calledAt = new Date(issuedAt.getTime() + waitMins * 60000);
      const completedAt = new Date(calledAt.getTime() + serviceMins * 60000);
      const isSkipped = idx === 9;

      tokenDocs.push({
        departmentCode: 'nid',
        tokenNumber: num,
        tokenString: `N-${padded}`,
        tokenStringNe: `न-${toNeDigits(padded)}`,
        category: 'nid',
        status: isSkipped ? 'SKIPPED' : 'COMPLETED',
        counterServedAt: idx % 2 === 0 ? 4 : 5,
        issuedAt,
        calledAt,
        completedAt,
        waitTimeSeconds: waitMins * 60,
        createdAt: issuedAt,
        updatedAt: completedAt
      });
    });

    // Currently serving NID token N-042 + waiting N-043 .. N-047
    const n042Issued = todayAt(15, 10);
    const n042Called = todayAt(15, 20);
    tokenDocs.push({
      departmentCode: 'nid',
      tokenNumber: 42,
      tokenString: 'N-042',
      tokenStringNe: `न-${toNeDigits('042')}`,
      category: 'nid',
      status: 'SERVING',
      counterServedAt: 4,
      issuedAt: n042Issued,
      calledAt: n042Called,
      waitTimeSeconds: 600,
      createdAt: n042Issued,
      updatedAt: n042Called
    });

    for (let n = 43; n <= 47; n++) {
      const padded = String(n).padStart(3, '0');
      const issuedAt = todayAt(15, 15 + (n - 43) * 4);
      tokenDocs.push({
        departmentCode: 'nid',
        tokenNumber: n,
        tokenString: `N-${padded}`,
        tokenStringNe: `न-${toNeDigits(padded)}`,
        category: 'nid',
        status: 'WAITING',
        issuedAt,
        createdAt: issuedAt,
        updatedAt: issuedAt
      });
    }

    await Token.insertMany(tokenDocs);
    console.log('[Seed] Created sample daily Token records');
  }
}

// Allow running `npm run seed` directly from terminal
if (require.main === module) {
  require('dotenv').config();
  const connectDB = require('../config/db');
  connectDB()
    .then(() => seedDatabase())
    .then(() => {
      console.log('[Seed] Database seeding complete!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
