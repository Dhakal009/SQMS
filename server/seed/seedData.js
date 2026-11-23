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

  // 2. Seed Document Checklists & Citizen Charter (Requirement)
  const existingReq = await Requirement.findOne({ categoryKey: { $exists: true } });
  if (!existingReq) {
    await Requirement.deleteMany({});
    await Requirement.create([
      {
        departmentCode: 'citizenship',
        categoryKey: 'bydescent',
        categoryTitle: { en: 'By Descent', ne: 'वंशजद्वारा' },
        complianceNote: {
          en: 'Carry originals plus one photocopy set of every document. Files without the ward recommendation are returned at the counter.',
          ne: 'सबै कागजातको मूल र एक फोटोकपी सेट ल्याउनुहोस्। वडा सिफारिस नभएका फाइल काउन्टरमै फर्काइन्छ।'
        },
        documents: [
          {
            id: 'doc-1',
            en: "Original and copy of applicant's birth certificate",
            ne: 'आवेदकको जन्मदर्ता प्रमाणपत्रको मूल र प्रतिलिपि'
          },
          {
            id: 'doc-2',
            en: 'Citizenship certificate of father and mother (original + copy)',
            ne: 'बाबु र आमाको नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)'
          },
          {
            id: 'doc-3',
            en: 'Ward recommendation letter',
            ne: 'वडा सिफारिस पत्र'
          },
          {
            id: 'doc-4',
            en: 'Two passport-size photographs',
            ne: 'दुई राहदानी आकारका फोटो'
          }
        ],
        feeNpr: 0,
        turnaroundTimeSla: 'Same Day'
      },
      {
        departmentCode: 'citizenship',
        categoryKey: 'naturalized',
        categoryTitle: { en: 'Naturalized', ne: 'अङ्गीकृत' },
        complianceNote: {
          en: 'The residency period is counted from the date on the ward recommendation. If you previously held foreign citizenship, the renunciation letter must be brought in original.',
          ne: 'वडा सिफारिसको मितिदेखि निवास अवधि गनिन्छ। पहिले विदेशी नागरिकता भएमा त्यागपत्रको मूल ल्याउनुपर्छ।'
        },
        documents: [
          {
            id: 'doc-1',
            en: 'Proof of residency for the period required by law',
            ne: 'कानुनले तोकेको अवधिको निवास प्रमाण'
          },
          {
            id: 'doc-2',
            en: 'Renunciation certificate of prior citizenship, if applicable',
            ne: 'पूर्व नागरिकता त्यागको प्रमाणपत्र (लागू भएमा)'
          },
          {
            id: 'doc-3',
            en: 'Ward recommendation letter',
            ne: 'वडा सिफारिस पत्र'
          },
          {
            id: 'doc-4',
            en: 'Two passport-size photographs',
            ne: 'दुई राहदानी आकारका फोटो'
          }
        ],
        feeNpr: 500,
        turnaroundTimeSla: '7 Working Days'
      },
      {
        departmentCode: 'citizenship',
        categoryKey: 'marriage',
        categoryTitle: { en: 'Marriage-based', ne: 'विवाहमा आधारित' },
        complianceNote: {
          en: "Documents of both spouses are checked at the counter, so bring your spouse's papers along.",
          ne: 'दुवै जीवनसाथीका कागजात काउन्टरमा जाँचिन्छ, त्यसैले जीवनसाथीका कागजात पनि ल्याउनुहोस्।'
        },
        documents: [
          {
            id: 'doc-1',
            en: 'Marriage registration certificate (original + copy)',
            ne: 'विवाह दर्ता प्रमाणपत्र (मूल + प्रतिलिपि)'
          },
          {
            id: 'doc-2',
            en: "Spouse's citizenship certificate (original + copy)",
            ne: 'जीवनसाथीको नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)'
          },
          {
            id: 'doc-3',
            en: 'Ward recommendation letter',
            ne: 'वडा सिफारिस पत्र'
          },
          {
            id: 'doc-4',
            en: 'Two passport-size photographs',
            ne: 'दुई राहदानी आकारका फोटो'
          }
        ],
        feeNpr: 0,
        turnaroundTimeSla: '1–2 Working Days'
      },
      {
        departmentCode: 'citizenship',
        categoryKey: 'nrn',
        categoryTitle: { en: 'Non-Resident Nepali', ne: 'गैरआवासीय नेपाली' },
        complianceNote: {
          en: "Proof of Nepali origin has to be traceable — a certified copy of the parent's or grandparent's citizenship record is accepted.",
          ne: 'नेपाली मूलको प्रमाण खोज्न सकिने हुनुपर्छ — बाबु वा हजुरबुबाको नागरिकता अभिलेखको प्रमाणित प्रतिलिपि स्वीकार गरिन्छ।'
        },
        documents: [
          {
            id: 'doc-1',
            en: 'Proof of Nepali origin (parent / grandparent citizenship record)',
            ne: 'नेपाली मूलको प्रमाण (बाबु/हजुरबुबाको नागरिकता अभिलेख)'
          },
          {
            id: 'doc-2',
            en: 'Valid foreign passport and proof of foreign residency',
            ne: 'वैध विदेशी राहदानी र विदेशी निवासको प्रमाण'
          },
          {
            id: 'doc-3',
            en: 'Ward recommendation letter',
            ne: 'वडा सिफारिस पत्र'
          },
          {
            id: 'doc-4',
            en: 'Two passport-size photographs',
            ne: 'दुई राहदानी आकारका फोटो'
          }
        ],
        feeNpr: 2500,
        turnaroundTimeSla: '3 Working Days'
      },
      {
        departmentCode: 'citizenship',
        categoryKey: 'honorary',
        categoryTitle: { en: 'Honorary', ne: 'मानार्थ' },
        complianceNote: {
          en: 'Applications in this category are forwarded by the Ministry. Bring the recommendation letter in original — photocopies are not accepted.',
          ne: 'यो श्रेणीका आवेदन मन्त्रालयबाट पठाइन्छ। सिफारिस पत्रको मूल ल्याउनुहोस् — फोटोकपी स्वीकार गरिँदैन।'
        },
        documents: [
          {
            id: 'doc-1',
            en: 'Government decision letter / ministerial recommendation',
            ne: 'सरकारी निर्णय पत्र / मन्त्रालयको सिफारिस'
          },
          {
            id: 'doc-2',
            en: 'Valid passport and supporting identity documents',
            ne: 'वैध राहदानी र सहायक परिचय कागजात'
          },
          {
            id: 'doc-3',
            en: 'Two passport-size photographs',
            ne: 'दुई राहदानी आकारका फोटो'
          }
        ],
        feeNpr: 0,
        turnaroundTimeSla: 'By Ministerial Directive'
      },
      {
        departmentCode: 'citizenship',
        categoryKey: 'duplicate',
        categoryTitle: { en: 'Duplicate (Lost Certificate)', ne: 'प्रतिलिपि (हराएको प्रमाणपत्र)' },
        complianceNote: {
          en: 'A police report has to be filed before a duplicate certificate can be processed. Bring the FIR copy and, if you have it, the old certificate number.',
          ne: 'प्रतिलिपि प्रमाणपत्र प्रक्रिया गर्नु अघि प्रहरी रिपोर्ट दर्ता गर्नुपर्छ। एफआईआर प्रतिलिपि र पुरानो प्रमाणपत्र नम्बर ल्याउनुहोस्।'
        },
        documents: [
          {
            id: 'doc-1',
            en: 'Police report (FIR) confirming the certificate was lost',
            ne: 'प्रमाणपत्र हराएको पुष्टि गर्ने प्रहरी रिपोर्ट (एफआईआर)'
          },
          {
            id: 'doc-2',
            en: 'Old citizenship certificate number, if known',
            ne: 'पुरानो नागरिकता प्रमाणपत्र नम्बर (थाहा भएमा)'
          },
          {
            id: 'doc-3',
            en: 'Photocopy of the lost certificate, if available',
            ne: 'हराएको प्रमाणपत्रको फोटोकपी (भएमा)'
          },
          {
            id: 'doc-4',
            en: 'Ward recommendation letter',
            ne: 'वडा सिफारिस पत्र'
          },
          {
            id: 'doc-5',
            en: 'Two passport-size photographs',
            ne: 'दुई राहदानी आकारका फोटो'
          }
        ],
        feeNpr: 100,
        turnaroundTimeSla: 'Same Day'
      },
      {
        departmentCode: 'nid',
        categoryKey: 'nid',
        categoryTitle: { en: 'National Identity Card', ne: 'राष्ट्रिय परिचयपत्र' },
        complianceNote: {
          en: 'The printed pre-enrolment card is checked against the citizenship certificate at the desk. Without both, the biometric enrolment cannot be started.',
          ne: 'प्रिन्ट गरिएको पूर्व-दर्ता कार्ड काउन्टरमा नागरिकता प्रमाणपत्रसँग जाँचिन्छ। दुवै नभए बायोमेट्रिक दर्ता सुरु गर्न सकिँदैन।'
        },
        documents: [
          {
            id: 'doc-1',
            en: 'NID pre-enrolment printed card',
            ne: 'एनआईडी पूर्व-दर्ता प्रिन्ट कार्ड'
          },
          {
            id: 'doc-2',
            en: 'Original citizenship certificate',
            ne: 'नागरिकता प्रमाणपत्रको मूल'
          }
        ],
        feeNpr: 0,
        turnaroundTimeSla: 'Biometrics: 15 mins'
      }
    ]);
    console.log('[Seed] Created 7 Service Checklists');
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
