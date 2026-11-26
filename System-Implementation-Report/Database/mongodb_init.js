// ============================================================================
// SQMS (DAO Kathmandu) - MongoDB Initialization & Seed Script (mongosh)
// Database: sqms_dao
// Recreates all 7 collections, indexes, and seeded records matching Mongoose models.
// Usage: mongosh "mongodb://127.0.0.1:27027/sqms_dao" mongodb_init.js
// ============================================================================

const database = db.getSiblingDB("sqms_dao");

// Drop existing collections for clean re-initialization
["users", "departments", "tokens", "requirements", "inquiries", "announcements", "auditlogs"].forEach((c) => {
  database.getCollection(c).drop();
});

// Create collections
["users", "departments", "tokens", "requirements", "inquiries", "announcements", "auditlogs"].forEach((c) => {
  database.createCollection(c);
});

// Recreate unique & compound indexes matching server/models/*.js
database.users.createIndex({ username: 1 }, { unique: true });
database.departments.createIndex({ code: 1 }, { unique: true });
database.tokens.createIndex({ departmentCode: 1, tokenNumber: 1 });
database.tokens.createIndex({ status: 1, departmentCode: 1 });
database.tokens.createIndex({ departmentCode: 1, createdAt: -1 });
database.requirements.createIndex({ categoryKey: 1 }, { unique: true });
database.inquiries.createIndex({ ticketId: 1 }, { unique: true });

// Insert exported baseline documents (using EJSON-safe ISODate/ObjectId conversion)
// Collection: users (1 documents)
database.users.insertMany([
  {
    "_id": "6b0829bf376f4045b2f97837",
    "username": "admin",
    "passwordHash": "$2a$10$5Oj3hL35GlvNJt5VuJyO0OaR3ikIkumIdv2NVXwI2.jDK.qdwTf1y",
    "name": {
      "en": "Khimraj Bhusal",
      "ne": "खिमराज भुसाल"
    },
    "role": "SUPERVISOR",
    "employeeId": "DAO-KTM-2081/042",
    "designation": {
      "en": "Information Officer · Section Officer",
      "ne": "सूचना अधिकृत · शाखा अधिकृत"
    },
    "departments": [
      "citizenship",
      "nid"
    ],
    "desk": 1,
    "room": "102",
    "createdAt": "2026-11-26T12:44:47.183Z",
    "updatedAt": "2026-11-26T12:44:47.183Z",
    "__v": 0
  }
]);

// Collection: departments (2 documents)
database.departments.insertMany([
  {
    "_id": "6b0829bf376f4045b2f977fd",
    "code": "citizenship",
    "name": {
      "en": "Citizenship Service",
      "ne": "नागरिकता सेवा"
    },
    "tokenPrefix": "C",
    "tokenPrefixNe": "च",
    "currentServingToken": 118,
    "latestIssuedToken": 125,
    "crowdLevel": "high",
    "isCrowdManualOverride": false,
    "estimatedWaitMinutesPerPerson": 4,
    "lastCalledCounter": 1,
    "lastCalledRoom": "102",
    "activeNotice": {
      "en": "High visitor volume expected after SEE examination results.",
      "ne": "एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित।"
    },
    "counters": [
      {
        "counterNumber": 1,
        "roomNumber": "102",
        "counterName": "Citizenship Service (New Applications)",
        "functionNe": "नागरिकता सेवा (नयाँ आवेदन)",
        "officerName": "Khimraj Bhusal (Section Officer)",
        "status": "OPEN",
        "isSeniorPriority": false,
        "currentToken": "C-118",
        "tokensHandled": 0,
        "avgMins": "",
        "efficiency": "",
        "_id": "6b0829bf376f4045b2f977fe"
      },
      {
        "counterNumber": 2,
        "roomNumber": "102",
        "counterName": "Citizenship Service (Verification & Approvals)",
        "functionNe": "नागरिकता सेवा (रुजु तथा स्वीकृति)",
        "officerName": "P. Adhikari (Officer)",
        "status": "OPEN",
        "isSeniorPriority": false,
        "currentToken": "C-117",
        "tokensHandled": 0,
        "avgMins": "",
        "efficiency": "",
        "_id": "6b0829bf376f4045b2f977ff"
      },
      {
        "counterNumber": 3,
        "roomNumber": "102",
        "counterName": "Citizenship (Duplicate Certificate / प्रतिलिपि)",
        "functionNe": "नागरिकता (प्रतिलिपि प्रमाणपत्र)",
        "officerName": "S. Shrestha (Assistant)",
        "status": "OPEN",
        "isSeniorPriority": true,
        "currentToken": "C-041",
        "tokensHandled": 0,
        "avgMins": "",
        "efficiency": "",
        "_id": "6b0829bf376f4045b2f97800"
      }
    ],
    "createdAt": "2026-11-26T12:44:47.084Z",
    "updatedAt": "2026-11-26T12:44:47.084Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97801",
    "code": "nid",
    "name": {
      "en": "National Identity Card",
      "ne": "राष्ट्रिय परिचयपत्र"
    },
    "tokenPrefix": "N",
    "tokenPrefixNe": "न",
    "currentServingToken": 42,
    "latestIssuedToken": 47,
    "crowdLevel": "moderate",
    "isCrowdManualOverride": false,
    "estimatedWaitMinutesPerPerson": 3,
    "lastCalledCounter": 4,
    "lastCalledRoom": "104",
    "activeNotice": {
      "en": "NID enrolment desks close at 3:00 PM — please arrive early.",
      "ne": "एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — चाँडै आउनुहोस्।"
    },
    "counters": [
      {
        "counterNumber": 4,
        "roomNumber": "104",
        "counterName": "NID Biometric Enrollment & Photo Capture",
        "functionNe": "एनआईडी बायोमेट्रिक दर्ता तथा फोटो",
        "officerName": "R. Karki (Technician)",
        "status": "OPEN",
        "isSeniorPriority": false,
        "currentToken": "N-042",
        "tokensHandled": 0,
        "avgMins": "",
        "efficiency": "",
        "_id": "6b0829bf376f4045b2f97802"
      },
      {
        "counterNumber": 5,
        "roomNumber": "104",
        "counterName": "NID Card Verification & Dispatch",
        "functionNe": "एनआईडी कार्ड रुजु तथा वितरण",
        "officerName": "M. Rijal (Officer)",
        "status": "ON_BREAK",
        "isSeniorPriority": false,
        "currentToken": "N-039",
        "tokensHandled": 0,
        "avgMins": "",
        "efficiency": "",
        "_id": "6b0829bf376f4045b2f97803"
      }
    ],
    "createdAt": "2026-11-26T12:44:47.085Z",
    "updatedAt": "2026-11-26T12:44:47.085Z",
    "__v": 0
  }
]);

// Collection: tokens (60 documents)
database.tokens.insertMany([
  {
    "_id": "6b0829bf376f4045b2f97852",
    "departmentCode": "citizenship",
    "tokenNumber": 90,
    "tokenString": "C-090",
    "tokenStringNe": "च-०९०",
    "category": "bydescent",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T04:20:00.000Z",
    "calledAt": "2026-11-26T04:26:00.000Z",
    "completedAt": "2026-11-26T04:30:00.000Z",
    "waitTimeSeconds": 360,
    "createdAt": "2026-11-26T04:20:00.000Z",
    "updatedAt": "2026-11-26T04:30:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97853",
    "departmentCode": "citizenship",
    "tokenNumber": 91,
    "tokenString": "C-091",
    "tokenStringNe": "च-०९१",
    "category": "naturalized",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T04:33:00.000Z",
    "calledAt": "2026-11-26T04:40:00.000Z",
    "completedAt": "2026-11-26T04:45:00.000Z",
    "waitTimeSeconds": 420,
    "createdAt": "2026-11-26T04:33:00.000Z",
    "updatedAt": "2026-11-26T04:45:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97854",
    "departmentCode": "citizenship",
    "tokenNumber": 92,
    "tokenString": "C-092",
    "tokenStringNe": "च-०९२",
    "category": "marriage",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T04:47:00.000Z",
    "calledAt": "2026-11-26T04:55:00.000Z",
    "completedAt": "2026-11-26T05:01:00.000Z",
    "waitTimeSeconds": 480,
    "createdAt": "2026-11-26T04:47:00.000Z",
    "updatedAt": "2026-11-26T05:01:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97855",
    "departmentCode": "citizenship",
    "tokenNumber": 93,
    "tokenString": "C-093",
    "tokenStringNe": "च-०९३",
    "category": "duplicate",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T05:02:00.000Z",
    "calledAt": "2026-11-26T05:11:00.000Z",
    "completedAt": "2026-11-26T05:18:00.000Z",
    "waitTimeSeconds": 540,
    "createdAt": "2026-11-26T05:02:00.000Z",
    "updatedAt": "2026-11-26T05:18:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97856",
    "departmentCode": "citizenship",
    "tokenNumber": 94,
    "tokenString": "C-094",
    "tokenStringNe": "च-०९४",
    "category": "nrn",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T05:18:00.000Z",
    "calledAt": "2026-11-26T05:28:00.000Z",
    "completedAt": "2026-11-26T05:36:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T05:18:00.000Z",
    "updatedAt": "2026-11-26T05:36:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97857",
    "departmentCode": "citizenship",
    "tokenNumber": 95,
    "tokenString": "C-095",
    "tokenStringNe": "च-०९५",
    "category": "bydescent",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T05:26:00.000Z",
    "calledAt": "2026-11-26T05:37:00.000Z",
    "completedAt": "2026-11-26T05:41:00.000Z",
    "waitTimeSeconds": 660,
    "createdAt": "2026-11-26T05:26:00.000Z",
    "updatedAt": "2026-11-26T05:41:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97858",
    "departmentCode": "citizenship",
    "tokenNumber": 96,
    "tokenString": "C-096",
    "tokenStringNe": "च-०९६",
    "category": "naturalized",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T05:34:00.000Z",
    "calledAt": "2026-11-26T05:46:00.000Z",
    "completedAt": "2026-11-26T05:51:00.000Z",
    "waitTimeSeconds": 720,
    "createdAt": "2026-11-26T05:34:00.000Z",
    "updatedAt": "2026-11-26T05:51:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97859",
    "departmentCode": "citizenship",
    "tokenNumber": 97,
    "tokenString": "C-097",
    "tokenStringNe": "च-०९७",
    "category": "marriage",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T05:42:00.000Z",
    "calledAt": "2026-11-26T05:55:00.000Z",
    "completedAt": "2026-11-26T06:01:00.000Z",
    "waitTimeSeconds": 780,
    "createdAt": "2026-11-26T05:42:00.000Z",
    "updatedAt": "2026-11-26T06:01:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9785a",
    "departmentCode": "citizenship",
    "tokenNumber": 98,
    "tokenString": "C-098",
    "tokenStringNe": "च-०९८",
    "category": "duplicate",
    "status": "SKIPPED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T05:51:00.000Z",
    "calledAt": "2026-11-26T06:05:00.000Z",
    "completedAt": "2026-11-26T06:12:00.000Z",
    "waitTimeSeconds": 840,
    "createdAt": "2026-11-26T05:51:00.000Z",
    "updatedAt": "2026-11-26T06:12:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9785b",
    "departmentCode": "citizenship",
    "tokenNumber": 99,
    "tokenString": "C-099",
    "tokenStringNe": "च-०९९",
    "category": "nrn",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T05:59:00.000Z",
    "calledAt": "2026-11-26T06:05:00.000Z",
    "completedAt": "2026-11-26T06:13:00.000Z",
    "waitTimeSeconds": 360,
    "createdAt": "2026-11-26T05:59:00.000Z",
    "updatedAt": "2026-11-26T06:13:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9785c",
    "departmentCode": "citizenship",
    "tokenNumber": 100,
    "tokenString": "C-100",
    "tokenStringNe": "च-१००",
    "category": "bydescent",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T06:08:00.000Z",
    "calledAt": "2026-11-26T06:15:00.000Z",
    "completedAt": "2026-11-26T06:19:00.000Z",
    "waitTimeSeconds": 420,
    "createdAt": "2026-11-26T06:08:00.000Z",
    "updatedAt": "2026-11-26T06:19:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9785d",
    "departmentCode": "citizenship",
    "tokenNumber": 101,
    "tokenString": "C-101",
    "tokenStringNe": "च-१०१",
    "category": "naturalized",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T06:19:00.000Z",
    "calledAt": "2026-11-26T06:27:00.000Z",
    "completedAt": "2026-11-26T06:32:00.000Z",
    "waitTimeSeconds": 480,
    "createdAt": "2026-11-26T06:19:00.000Z",
    "updatedAt": "2026-11-26T06:32:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9785e",
    "departmentCode": "citizenship",
    "tokenNumber": 102,
    "tokenString": "C-102",
    "tokenStringNe": "च-१०२",
    "category": "marriage",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T06:27:00.000Z",
    "calledAt": "2026-11-26T06:36:00.000Z",
    "completedAt": "2026-11-26T06:42:00.000Z",
    "waitTimeSeconds": 540,
    "createdAt": "2026-11-26T06:27:00.000Z",
    "updatedAt": "2026-11-26T06:42:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9785f",
    "departmentCode": "citizenship",
    "tokenNumber": 103,
    "tokenString": "C-103",
    "tokenStringNe": "च-१०३",
    "category": "duplicate",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T06:37:00.000Z",
    "calledAt": "2026-11-26T06:47:00.000Z",
    "completedAt": "2026-11-26T06:54:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T06:37:00.000Z",
    "updatedAt": "2026-11-26T06:54:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97860",
    "departmentCode": "citizenship",
    "tokenNumber": 104,
    "tokenString": "C-104",
    "tokenStringNe": "च-१०४",
    "category": "nrn",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T06:46:00.000Z",
    "calledAt": "2026-11-26T06:57:00.000Z",
    "completedAt": "2026-11-26T07:05:00.000Z",
    "waitTimeSeconds": 660,
    "createdAt": "2026-11-26T06:46:00.000Z",
    "updatedAt": "2026-11-26T07:05:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97861",
    "departmentCode": "citizenship",
    "tokenNumber": 105,
    "tokenString": "C-105",
    "tokenStringNe": "च-१०५",
    "category": "bydescent",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T06:56:00.000Z",
    "calledAt": "2026-11-26T07:08:00.000Z",
    "completedAt": "2026-11-26T07:12:00.000Z",
    "waitTimeSeconds": 720,
    "createdAt": "2026-11-26T06:56:00.000Z",
    "updatedAt": "2026-11-26T07:12:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97862",
    "departmentCode": "citizenship",
    "tokenNumber": 106,
    "tokenString": "C-106",
    "tokenStringNe": "च-१०६",
    "category": "naturalized",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T07:07:00.000Z",
    "calledAt": "2026-11-26T07:20:00.000Z",
    "completedAt": "2026-11-26T07:25:00.000Z",
    "waitTimeSeconds": 780,
    "createdAt": "2026-11-26T07:07:00.000Z",
    "updatedAt": "2026-11-26T07:25:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97863",
    "departmentCode": "citizenship",
    "tokenNumber": 107,
    "tokenString": "C-107",
    "tokenStringNe": "च-१०७",
    "category": "marriage",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T07:23:00.000Z",
    "calledAt": "2026-11-26T07:37:00.000Z",
    "completedAt": "2026-11-26T07:43:00.000Z",
    "waitTimeSeconds": 840,
    "createdAt": "2026-11-26T07:23:00.000Z",
    "updatedAt": "2026-11-26T07:43:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97864",
    "departmentCode": "citizenship",
    "tokenNumber": 108,
    "tokenString": "C-108",
    "tokenStringNe": "च-१०८",
    "category": "duplicate",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T07:35:00.000Z",
    "calledAt": "2026-11-26T07:41:00.000Z",
    "completedAt": "2026-11-26T07:48:00.000Z",
    "waitTimeSeconds": 360,
    "createdAt": "2026-11-26T07:35:00.000Z",
    "updatedAt": "2026-11-26T07:48:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97865",
    "departmentCode": "citizenship",
    "tokenNumber": 109,
    "tokenString": "C-109",
    "tokenStringNe": "च-१०९",
    "category": "nrn",
    "status": "SKIPPED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T07:49:00.000Z",
    "calledAt": "2026-11-26T07:56:00.000Z",
    "completedAt": "2026-11-26T08:04:00.000Z",
    "waitTimeSeconds": 420,
    "createdAt": "2026-11-26T07:49:00.000Z",
    "updatedAt": "2026-11-26T08:04:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97866",
    "departmentCode": "citizenship",
    "tokenNumber": 110,
    "tokenString": "C-110",
    "tokenStringNe": "च-११०",
    "category": "bydescent",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T08:03:00.000Z",
    "calledAt": "2026-11-26T08:11:00.000Z",
    "completedAt": "2026-11-26T08:15:00.000Z",
    "waitTimeSeconds": 480,
    "createdAt": "2026-11-26T08:03:00.000Z",
    "updatedAt": "2026-11-26T08:15:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97867",
    "departmentCode": "citizenship",
    "tokenNumber": 111,
    "tokenString": "C-111",
    "tokenStringNe": "च-१११",
    "category": "naturalized",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T08:21:00.000Z",
    "calledAt": "2026-11-26T08:30:00.000Z",
    "completedAt": "2026-11-26T08:35:00.000Z",
    "waitTimeSeconds": 540,
    "createdAt": "2026-11-26T08:21:00.000Z",
    "updatedAt": "2026-11-26T08:35:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97868",
    "departmentCode": "citizenship",
    "tokenNumber": 112,
    "tokenString": "C-112",
    "tokenStringNe": "च-११२",
    "category": "marriage",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T08:39:00.000Z",
    "calledAt": "2026-11-26T08:49:00.000Z",
    "completedAt": "2026-11-26T08:55:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T08:39:00.000Z",
    "updatedAt": "2026-11-26T08:55:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97869",
    "departmentCode": "citizenship",
    "tokenNumber": 113,
    "tokenString": "C-113",
    "tokenStringNe": "च-११३",
    "category": "duplicate",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T08:58:00.000Z",
    "calledAt": "2026-11-26T09:09:00.000Z",
    "completedAt": "2026-11-26T09:16:00.000Z",
    "waitTimeSeconds": 660,
    "createdAt": "2026-11-26T08:58:00.000Z",
    "updatedAt": "2026-11-26T09:16:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9786a",
    "departmentCode": "citizenship",
    "tokenNumber": 114,
    "tokenString": "C-114",
    "tokenStringNe": "च-११४",
    "category": "nrn",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T09:25:00.000Z",
    "calledAt": "2026-11-26T09:37:00.000Z",
    "completedAt": "2026-11-26T09:45:00.000Z",
    "waitTimeSeconds": 720,
    "createdAt": "2026-11-26T09:25:00.000Z",
    "updatedAt": "2026-11-26T09:45:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9786b",
    "departmentCode": "citizenship",
    "tokenNumber": 115,
    "tokenString": "C-115",
    "tokenStringNe": "च-११५",
    "category": "bydescent",
    "status": "COMPLETED",
    "counterServedAt": 2,
    "issuedAt": "2026-11-26T09:50:00.000Z",
    "calledAt": "2026-11-26T10:03:00.000Z",
    "completedAt": "2026-11-26T10:07:00.000Z",
    "waitTimeSeconds": 780,
    "createdAt": "2026-11-26T09:50:00.000Z",
    "updatedAt": "2026-11-26T10:07:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9786c",
    "departmentCode": "citizenship",
    "tokenNumber": 116,
    "tokenString": "C-116",
    "tokenStringNe": "च-११६",
    "category": "naturalized",
    "status": "COMPLETED",
    "counterServedAt": 3,
    "issuedAt": "2026-11-26T10:20:00.000Z",
    "calledAt": "2026-11-26T10:34:00.000Z",
    "completedAt": "2026-11-26T10:39:00.000Z",
    "waitTimeSeconds": 840,
    "createdAt": "2026-11-26T10:20:00.000Z",
    "updatedAt": "2026-11-26T10:39:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9786d",
    "departmentCode": "citizenship",
    "tokenNumber": 117,
    "tokenString": "C-117",
    "tokenStringNe": "च-११७",
    "category": "marriage",
    "status": "COMPLETED",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T10:37:00.000Z",
    "calledAt": "2026-11-26T10:43:00.000Z",
    "completedAt": "2026-11-26T10:49:00.000Z",
    "waitTimeSeconds": 360,
    "createdAt": "2026-11-26T10:37:00.000Z",
    "updatedAt": "2026-11-26T10:49:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9786e",
    "departmentCode": "citizenship",
    "tokenNumber": 118,
    "tokenString": "C-118",
    "tokenStringNe": "च-११८",
    "category": "bydescent",
    "status": "SERVING",
    "counterServedAt": 1,
    "issuedAt": "2026-11-26T10:40:00.000Z",
    "calledAt": "2026-11-26T10:50:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T10:40:00.000Z",
    "updatedAt": "2026-11-26T10:50:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9786f",
    "departmentCode": "citizenship",
    "tokenNumber": 119,
    "tokenString": "C-119",
    "tokenStringNe": "च-११९",
    "category": "nrn",
    "status": "WAITING",
    "issuedAt": "2026-11-26T10:42:00.000Z",
    "createdAt": "2026-11-26T10:42:00.000Z",
    "updatedAt": "2026-11-26T10:42:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97870",
    "departmentCode": "citizenship",
    "tokenNumber": 120,
    "tokenString": "C-120",
    "tokenStringNe": "च-१२०",
    "category": "bydescent",
    "status": "WAITING",
    "issuedAt": "2026-11-26T10:45:00.000Z",
    "createdAt": "2026-11-26T10:45:00.000Z",
    "updatedAt": "2026-11-26T10:45:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97871",
    "departmentCode": "citizenship",
    "tokenNumber": 121,
    "tokenString": "C-121",
    "tokenStringNe": "च-१२१",
    "category": "naturalized",
    "status": "WAITING",
    "issuedAt": "2026-11-26T10:48:00.000Z",
    "createdAt": "2026-11-26T10:48:00.000Z",
    "updatedAt": "2026-11-26T10:48:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97872",
    "departmentCode": "citizenship",
    "tokenNumber": 122,
    "tokenString": "C-122",
    "tokenStringNe": "च-१२२",
    "category": "marriage",
    "status": "WAITING",
    "issuedAt": "2026-11-26T10:51:00.000Z",
    "createdAt": "2026-11-26T10:51:00.000Z",
    "updatedAt": "2026-11-26T10:51:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97873",
    "departmentCode": "citizenship",
    "tokenNumber": 123,
    "tokenString": "C-123",
    "tokenStringNe": "च-१२३",
    "category": "duplicate",
    "status": "WAITING",
    "issuedAt": "2026-11-26T10:54:00.000Z",
    "createdAt": "2026-11-26T10:54:00.000Z",
    "updatedAt": "2026-11-26T10:54:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97874",
    "departmentCode": "citizenship",
    "tokenNumber": 124,
    "tokenString": "C-124",
    "tokenStringNe": "च-१२४",
    "category": "nrn",
    "status": "WAITING",
    "issuedAt": "2026-11-26T10:57:00.000Z",
    "createdAt": "2026-11-26T10:57:00.000Z",
    "updatedAt": "2026-11-26T10:57:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97875",
    "departmentCode": "citizenship",
    "tokenNumber": 125,
    "tokenString": "C-125",
    "tokenStringNe": "च-१२५",
    "category": "bydescent",
    "status": "WAITING",
    "issuedAt": "2026-11-26T11:00:00.000Z",
    "createdAt": "2026-11-26T11:00:00.000Z",
    "updatedAt": "2026-11-26T11:00:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97876",
    "departmentCode": "nid",
    "tokenNumber": 24,
    "tokenString": "N-024",
    "tokenStringNe": "न-०२४",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T04:23:00.000Z",
    "calledAt": "2026-11-26T04:30:00.000Z",
    "completedAt": "2026-11-26T04:35:00.000Z",
    "waitTimeSeconds": 420,
    "createdAt": "2026-11-26T04:23:00.000Z",
    "updatedAt": "2026-11-26T04:35:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97877",
    "departmentCode": "nid",
    "tokenNumber": 25,
    "tokenString": "N-025",
    "tokenStringNe": "न-०२५",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T04:40:00.000Z",
    "calledAt": "2026-11-26T04:48:00.000Z",
    "completedAt": "2026-11-26T04:54:00.000Z",
    "waitTimeSeconds": 480,
    "createdAt": "2026-11-26T04:40:00.000Z",
    "updatedAt": "2026-11-26T04:54:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97878",
    "departmentCode": "nid",
    "tokenNumber": 26,
    "tokenString": "N-026",
    "tokenStringNe": "न-०२६",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T04:57:00.000Z",
    "calledAt": "2026-11-26T05:06:00.000Z",
    "completedAt": "2026-11-26T05:13:00.000Z",
    "waitTimeSeconds": 540,
    "createdAt": "2026-11-26T04:57:00.000Z",
    "updatedAt": "2026-11-26T05:13:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97879",
    "departmentCode": "nid",
    "tokenNumber": 27,
    "tokenString": "N-027",
    "tokenStringNe": "न-०२७",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T05:20:00.000Z",
    "calledAt": "2026-11-26T05:30:00.000Z",
    "completedAt": "2026-11-26T05:38:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T05:20:00.000Z",
    "updatedAt": "2026-11-26T05:38:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9787a",
    "departmentCode": "nid",
    "tokenNumber": 28,
    "tokenString": "N-028",
    "tokenStringNe": "न-०२८",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T05:32:00.000Z",
    "calledAt": "2026-11-26T05:43:00.000Z",
    "completedAt": "2026-11-26T05:48:00.000Z",
    "waitTimeSeconds": 660,
    "createdAt": "2026-11-26T05:32:00.000Z",
    "updatedAt": "2026-11-26T05:48:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9787b",
    "departmentCode": "nid",
    "tokenNumber": 29,
    "tokenString": "N-029",
    "tokenStringNe": "न-०२९",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T05:44:00.000Z",
    "calledAt": "2026-11-26T05:56:00.000Z",
    "completedAt": "2026-11-26T06:02:00.000Z",
    "waitTimeSeconds": 720,
    "createdAt": "2026-11-26T05:44:00.000Z",
    "updatedAt": "2026-11-26T06:02:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9787c",
    "departmentCode": "nid",
    "tokenNumber": 30,
    "tokenString": "N-030",
    "tokenStringNe": "न-०३०",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T05:56:00.000Z",
    "calledAt": "2026-11-26T06:09:00.000Z",
    "completedAt": "2026-11-26T06:16:00.000Z",
    "waitTimeSeconds": 780,
    "createdAt": "2026-11-26T05:56:00.000Z",
    "updatedAt": "2026-11-26T06:16:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9787d",
    "departmentCode": "nid",
    "tokenNumber": 31,
    "tokenString": "N-031",
    "tokenStringNe": "न-०३१",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T06:09:00.000Z",
    "calledAt": "2026-11-26T06:16:00.000Z",
    "completedAt": "2026-11-26T06:24:00.000Z",
    "waitTimeSeconds": 420,
    "createdAt": "2026-11-26T06:09:00.000Z",
    "updatedAt": "2026-11-26T06:24:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9787e",
    "departmentCode": "nid",
    "tokenNumber": 32,
    "tokenString": "N-032",
    "tokenStringNe": "न-०३२",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T06:22:00.000Z",
    "calledAt": "2026-11-26T06:30:00.000Z",
    "completedAt": "2026-11-26T06:35:00.000Z",
    "waitTimeSeconds": 480,
    "createdAt": "2026-11-26T06:22:00.000Z",
    "updatedAt": "2026-11-26T06:35:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9787f",
    "departmentCode": "nid",
    "tokenNumber": 33,
    "tokenString": "N-033",
    "tokenStringNe": "न-०३३",
    "category": "nid",
    "status": "SKIPPED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T06:36:00.000Z",
    "calledAt": "2026-11-26T06:45:00.000Z",
    "completedAt": "2026-11-26T06:51:00.000Z",
    "waitTimeSeconds": 540,
    "createdAt": "2026-11-26T06:36:00.000Z",
    "updatedAt": "2026-11-26T06:51:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97880",
    "departmentCode": "nid",
    "tokenNumber": 34,
    "tokenString": "N-034",
    "tokenStringNe": "न-०३४",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T06:50:00.000Z",
    "calledAt": "2026-11-26T07:00:00.000Z",
    "completedAt": "2026-11-26T07:07:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T06:50:00.000Z",
    "updatedAt": "2026-11-26T07:07:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97881",
    "departmentCode": "nid",
    "tokenNumber": 35,
    "tokenString": "N-035",
    "tokenStringNe": "न-०३५",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T07:04:00.000Z",
    "calledAt": "2026-11-26T07:15:00.000Z",
    "completedAt": "2026-11-26T07:23:00.000Z",
    "waitTimeSeconds": 660,
    "createdAt": "2026-11-26T07:04:00.000Z",
    "updatedAt": "2026-11-26T07:23:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97882",
    "departmentCode": "nid",
    "tokenNumber": 36,
    "tokenString": "N-036",
    "tokenStringNe": "न-०३६",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T07:25:00.000Z",
    "calledAt": "2026-11-26T07:37:00.000Z",
    "completedAt": "2026-11-26T07:42:00.000Z",
    "waitTimeSeconds": 720,
    "createdAt": "2026-11-26T07:25:00.000Z",
    "updatedAt": "2026-11-26T07:42:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97883",
    "departmentCode": "nid",
    "tokenNumber": 37,
    "tokenString": "N-037",
    "tokenStringNe": "न-०३७",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T07:43:00.000Z",
    "calledAt": "2026-11-26T07:56:00.000Z",
    "completedAt": "2026-11-26T08:02:00.000Z",
    "waitTimeSeconds": 780,
    "createdAt": "2026-11-26T07:43:00.000Z",
    "updatedAt": "2026-11-26T08:02:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97884",
    "departmentCode": "nid",
    "tokenNumber": 38,
    "tokenString": "N-038",
    "tokenStringNe": "न-०३८",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T08:01:00.000Z",
    "calledAt": "2026-11-26T08:08:00.000Z",
    "completedAt": "2026-11-26T08:15:00.000Z",
    "waitTimeSeconds": 420,
    "createdAt": "2026-11-26T08:01:00.000Z",
    "updatedAt": "2026-11-26T08:15:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97885",
    "departmentCode": "nid",
    "tokenNumber": 39,
    "tokenString": "N-039",
    "tokenStringNe": "न-०३९",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T08:27:00.000Z",
    "calledAt": "2026-11-26T08:35:00.000Z",
    "completedAt": "2026-11-26T08:43:00.000Z",
    "waitTimeSeconds": 480,
    "createdAt": "2026-11-26T08:27:00.000Z",
    "updatedAt": "2026-11-26T08:43:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97886",
    "departmentCode": "nid",
    "tokenNumber": 40,
    "tokenString": "N-040",
    "tokenStringNe": "न-०४०",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T08:53:00.000Z",
    "calledAt": "2026-11-26T09:02:00.000Z",
    "completedAt": "2026-11-26T09:07:00.000Z",
    "waitTimeSeconds": 540,
    "createdAt": "2026-11-26T08:53:00.000Z",
    "updatedAt": "2026-11-26T09:07:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97887",
    "departmentCode": "nid",
    "tokenNumber": 41,
    "tokenString": "N-041",
    "tokenStringNe": "न-०४१",
    "category": "nid",
    "status": "COMPLETED",
    "counterServedAt": 5,
    "issuedAt": "2026-11-26T09:23:00.000Z",
    "calledAt": "2026-11-26T09:33:00.000Z",
    "completedAt": "2026-11-26T09:39:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T09:23:00.000Z",
    "updatedAt": "2026-11-26T09:39:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97888",
    "departmentCode": "nid",
    "tokenNumber": 42,
    "tokenString": "N-042",
    "tokenStringNe": "न-०४२",
    "category": "nid",
    "status": "SERVING",
    "counterServedAt": 4,
    "issuedAt": "2026-11-26T09:25:00.000Z",
    "calledAt": "2026-11-26T09:35:00.000Z",
    "waitTimeSeconds": 600,
    "createdAt": "2026-11-26T09:25:00.000Z",
    "updatedAt": "2026-11-26T09:35:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97889",
    "departmentCode": "nid",
    "tokenNumber": 43,
    "tokenString": "N-043",
    "tokenStringNe": "न-०४३",
    "category": "nid",
    "status": "WAITING",
    "issuedAt": "2026-11-26T09:30:00.000Z",
    "createdAt": "2026-11-26T09:30:00.000Z",
    "updatedAt": "2026-11-26T09:30:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9788a",
    "departmentCode": "nid",
    "tokenNumber": 44,
    "tokenString": "N-044",
    "tokenStringNe": "न-०४४",
    "category": "nid",
    "status": "WAITING",
    "issuedAt": "2026-11-26T09:34:00.000Z",
    "createdAt": "2026-11-26T09:34:00.000Z",
    "updatedAt": "2026-11-26T09:34:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9788b",
    "departmentCode": "nid",
    "tokenNumber": 45,
    "tokenString": "N-045",
    "tokenStringNe": "न-०४५",
    "category": "nid",
    "status": "WAITING",
    "issuedAt": "2026-11-26T09:38:00.000Z",
    "createdAt": "2026-11-26T09:38:00.000Z",
    "updatedAt": "2026-11-26T09:38:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9788c",
    "departmentCode": "nid",
    "tokenNumber": 46,
    "tokenString": "N-046",
    "tokenStringNe": "न-०४६",
    "category": "nid",
    "status": "WAITING",
    "issuedAt": "2026-11-26T09:42:00.000Z",
    "createdAt": "2026-11-26T09:42:00.000Z",
    "updatedAt": "2026-11-26T09:42:00.000Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9788d",
    "departmentCode": "nid",
    "tokenNumber": 47,
    "tokenString": "N-047",
    "tokenStringNe": "न-०४७",
    "category": "nid",
    "status": "WAITING",
    "issuedAt": "2026-11-26T09:46:00.000Z",
    "createdAt": "2026-11-26T09:46:00.000Z",
    "updatedAt": "2026-11-26T09:46:00.000Z",
    "__v": 0
  }
]);

// Collection: requirements (7 documents)
database.requirements.insertMany([
  {
    "_id": "6b0829bf376f4045b2f9780c",
    "departmentCode": "citizenship",
    "categoryKey": "bydescent",
    "categoryTitle": {
      "en": "By Descent",
      "ne": "वंशजद्वारा"
    },
    "complianceNote": {
      "en": "Carry originals plus one photocopy set of every document. Files without the ward recommendation are returned at the counter.",
      "ne": "सबै कागजातको मूल र एक फोटोकपी सेट ल्याउनुहोस्। वडा सिफारिस नभएका फाइल काउन्टरमै फर्काइन्छ।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "Original and copy of applicant's birth certificate",
        "ne": "आवेदकको जन्मदर्ता प्रमाणपत्रको मूल र प्रतिलिपि",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9780d"
      },
      {
        "id": "doc-2",
        "en": "Citizenship certificate of father and mother (original + copy)",
        "ne": "बाबु र आमाको नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9780e"
      },
      {
        "id": "doc-3",
        "en": "Ward recommendation letter",
        "ne": "वडा सिफारिस पत्र",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9780f"
      },
      {
        "id": "doc-4",
        "en": "Two passport-size photographs",
        "ne": "दुई राहदानी आकारका फोटो",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97810"
      }
    ],
    "feeNpr": 0,
    "turnaroundTimeSla": "Same Day",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9781b",
    "departmentCode": "citizenship",
    "categoryKey": "nrn",
    "categoryTitle": {
      "en": "Non-Resident Nepali",
      "ne": "गैरआवासीय नेपाली"
    },
    "complianceNote": {
      "en": "Proof of Nepali origin has to be traceable — a certified copy of the parent's or grandparent's citizenship record is accepted.",
      "ne": "नेपाली मूलको प्रमाण खोज्न सकिने हुनुपर्छ — बाबु वा हजुरबुबाको नागरिकता अभिलेखको प्रमाणित प्रतिलिपि स्वीकार गरिन्छ।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "Proof of Nepali origin (parent / grandparent citizenship record)",
        "ne": "नेपाली मूलको प्रमाण (बाबु/हजुरबुबाको नागरिकता अभिलेख)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9781c"
      },
      {
        "id": "doc-2",
        "en": "Valid foreign passport and proof of foreign residency",
        "ne": "वैध विदेशी राहदानी र विदेशी निवासको प्रमाण",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9781d"
      },
      {
        "id": "doc-3",
        "en": "Ward recommendation letter",
        "ne": "वडा सिफारिस पत्र",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9781e"
      },
      {
        "id": "doc-4",
        "en": "Two passport-size photographs",
        "ne": "दुई राहदानी आकारका फोटो",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9781f"
      }
    ],
    "feeNpr": 2500,
    "turnaroundTimeSla": "3 Working Days",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9782a",
    "departmentCode": "nid",
    "categoryKey": "nid",
    "categoryTitle": {
      "en": "National Identity Card",
      "ne": "राष्ट्रिय परिचयपत्र"
    },
    "complianceNote": {
      "en": "The printed pre-enrolment card is checked against the citizenship certificate at the desk. Without both, the biometric enrolment cannot be started.",
      "ne": "प्रिन्ट गरिएको पूर्व-दर्ता कार्ड काउन्टरमा नागरिकता प्रमाणपत्रसँग जाँचिन्छ। दुवै नभए बायोमेट्रिक दर्ता सुरु गर्न सकिँदैन।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "NID pre-enrolment printed card",
        "ne": "एनआईडी पूर्व-दर्ता प्रिन्ट कार्ड",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9782b"
      },
      {
        "id": "doc-2",
        "en": "Original citizenship certificate",
        "ne": "नागरिकता प्रमाणपत्रको मूल",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9782c"
      }
    ],
    "feeNpr": 0,
    "turnaroundTimeSla": "Biometrics: 15 mins",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97824",
    "departmentCode": "citizenship",
    "categoryKey": "duplicate",
    "categoryTitle": {
      "en": "Duplicate (Lost Certificate)",
      "ne": "प्रतिलिपि (हराएको प्रमाणपत्र)"
    },
    "complianceNote": {
      "en": "A police report has to be filed before a duplicate certificate can be processed. Bring the FIR copy and, if you have it, the old certificate number.",
      "ne": "प्रतिलिपि प्रमाणपत्र प्रक्रिया गर्नु अघि प्रहरी रिपोर्ट दर्ता गर्नुपर्छ। एफआईआर प्रतिलिपि र पुरानो प्रमाणपत्र नम्बर ल्याउनुहोस्।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "Police report (FIR) confirming the certificate was lost",
        "ne": "प्रमाणपत्र हराएको पुष्टि गर्ने प्रहरी रिपोर्ट (एफआईआर)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97825"
      },
      {
        "id": "doc-2",
        "en": "Old citizenship certificate number, if known",
        "ne": "पुरानो नागरिकता प्रमाणपत्र नम्बर (थाहा भएमा)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97826"
      },
      {
        "id": "doc-3",
        "en": "Photocopy of the lost certificate, if available",
        "ne": "हराएको प्रमाणपत्रको फोटोकपी (भएमा)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97827"
      },
      {
        "id": "doc-4",
        "en": "Ward recommendation letter",
        "ne": "वडा सिफारिस पत्र",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97828"
      },
      {
        "id": "doc-5",
        "en": "Two passport-size photographs",
        "ne": "दुई राहदानी आकारका फोटो",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97829"
      }
    ],
    "feeNpr": 100,
    "turnaroundTimeSla": "Same Day",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97811",
    "departmentCode": "citizenship",
    "categoryKey": "naturalized",
    "categoryTitle": {
      "en": "Naturalized",
      "ne": "अङ्गीकृत"
    },
    "complianceNote": {
      "en": "The residency period is counted from the date on the ward recommendation. If you previously held foreign citizenship, the renunciation letter must be brought in original.",
      "ne": "वडा सिफारिसको मितिदेखि निवास अवधि गनिन्छ। पहिले विदेशी नागरिकता भएमा त्यागपत्रको मूल ल्याउनुपर्छ।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "Proof of residency for the period required by law",
        "ne": "कानुनले तोकेको अवधिको निवास प्रमाण",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97812"
      },
      {
        "id": "doc-2",
        "en": "Renunciation certificate of prior citizenship, if applicable",
        "ne": "पूर्व नागरिकता त्यागको प्रमाणपत्र (लागू भएमा)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97813"
      },
      {
        "id": "doc-3",
        "en": "Ward recommendation letter",
        "ne": "वडा सिफारिस पत्र",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97814"
      },
      {
        "id": "doc-4",
        "en": "Two passport-size photographs",
        "ne": "दुई राहदानी आकारका फोटो",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97815"
      }
    ],
    "feeNpr": 500,
    "turnaroundTimeSla": "7 Working Days",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97816",
    "departmentCode": "citizenship",
    "categoryKey": "marriage",
    "categoryTitle": {
      "en": "Marriage-based",
      "ne": "विवाहमा आधारित"
    },
    "complianceNote": {
      "en": "Documents of both spouses are checked at the counter, so bring your spouse's papers along.",
      "ne": "दुवै जीवनसाथीका कागजात काउन्टरमा जाँचिन्छ, त्यसैले जीवनसाथीका कागजात पनि ल्याउनुहोस्।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "Marriage registration certificate (original + copy)",
        "ne": "विवाह दर्ता प्रमाणपत्र (मूल + प्रतिलिपि)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97817"
      },
      {
        "id": "doc-2",
        "en": "Spouse's citizenship certificate (original + copy)",
        "ne": "जीवनसाथीको नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97818"
      },
      {
        "id": "doc-3",
        "en": "Ward recommendation letter",
        "ne": "वडा सिफारिस पत्र",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97819"
      },
      {
        "id": "doc-4",
        "en": "Two passport-size photographs",
        "ne": "दुई राहदानी आकारका फोटो",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f9781a"
      }
    ],
    "feeNpr": 0,
    "turnaroundTimeSla": "1–2 Working Days",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97820",
    "departmentCode": "citizenship",
    "categoryKey": "honorary",
    "categoryTitle": {
      "en": "Honorary",
      "ne": "मानार्थ"
    },
    "complianceNote": {
      "en": "Applications in this category are forwarded by the Ministry. Bring the recommendation letter in original — photocopies are not accepted.",
      "ne": "यो श्रेणीका आवेदन मन्त्रालयबाट पठाइन्छ। सिफारिस पत्रको मूल ल्याउनुहोस् — फोटोकपी स्वीकार गरिँदैन।"
    },
    "documents": [
      {
        "id": "doc-1",
        "en": "Government decision letter / ministerial recommendation",
        "ne": "सरकारी निर्णय पत्र / मन्त्रालयको सिफारिस",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97821"
      },
      {
        "id": "doc-2",
        "en": "Valid passport and supporting identity documents",
        "ne": "वैध राहदानी र सहायक परिचय कागजात",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97822"
      },
      {
        "id": "doc-3",
        "en": "Two passport-size photographs",
        "ne": "दुई राहदानी आकारका फोटो",
        "isMandatory": true,
        "originalRequired": true,
        "photocopiesRequired": 1,
        "_id": "6b0829bf376f4045b2f97823"
      }
    ],
    "feeNpr": 0,
    "turnaroundTimeSla": "By Ministerial Directive",
    "createdAt": "2026-11-26T12:44:47.110Z",
    "updatedAt": "2026-11-26T12:44:47.110Z",
    "__v": 0
  }
]);

// Collection: inquiries (3 documents)
database.inquiries.insertMany([
  {
    "_id": "6b0829bf376f4045b2f97843",
    "ticketId": "DAO-2041",
    "citizenName": "Bikash Tamang",
    "contactNumber": "",
    "queryText": "If I arrive at 2 PM, will I still get a token for the NID desk?",
    "channel": "public_form",
    "departmentCode": "nid",
    "category": "nid",
    "status": "ANSWERED",
    "officerReply": {
      "replyText": "Tokens for NID are issued until 3:00 PM, but on busy days the counter may stop accepting new tokens earlier. Try to arrive before 1 PM.",
      "repliedAt": "2026-11-25T12:44:47.188Z",
      "officerName": "Information Officer"
    },
    "createdAt": "2026-11-26T12:44:47.189Z",
    "updatedAt": "2026-11-26T12:44:47.189Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97841",
    "ticketId": "DAO-1041",
    "citizenName": "Sita Sharma",
    "contactNumber": "",
    "queryText": "My father's citizenship photocopy is faded — will it be accepted at the counter?",
    "channel": "public_form",
    "departmentCode": "citizenship",
    "category": "bydescent",
    "status": "ANSWERED",
    "officerReply": {
      "replyText": "As long as the certificate number and photograph are legible, a faded photocopy is accepted. If either is unclear, bring the original.",
      "repliedAt": "2026-11-26T00:44:47.188Z",
      "officerName": "Information Officer"
    },
    "createdAt": "2026-11-26T12:44:47.189Z",
    "updatedAt": "2026-11-26T12:44:47.189Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97842",
    "ticketId": "DAO-1042",
    "citizenName": "Ramesh Sharma",
    "contactNumber": "",
    "queryText": "What documents are required to obtain a citizenship certificate by descent?",
    "channel": "public_form",
    "departmentCode": "citizenship",
    "category": "bydescent",
    "status": "PENDING",
    "officerReply": {
      "replyText": "",
      "officerName": "Information Officer"
    },
    "createdAt": "2026-11-26T12:44:47.189Z",
    "updatedAt": "2026-11-26T12:44:47.189Z",
    "__v": 0
  }
]);

// Collection: announcements (2 documents)
database.announcements.insertMany([
  {
    "_id": "6b0829bf376f4045b2f9783b",
    "dispatchNo": "च.नं. २०८३/८४-१४२",
    "title": {
      "en": "Extended counter hours for SEE examination graduates",
      "ne": "एसईई परीक्षा उत्तीर्णका लागि काउन्टर समय थप"
    },
    "body": {
      "en": "High visitor volume expected after SEE examination results. Additional verification desks are open until 4:30 PM.",
      "ne": "एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित। दिउँसो ४:३० बजेसम्म अतिरिक्त डेस्क खुला।"
    },
    "priority": "URGENT",
    "targetDepartment": "citizenship",
    "isActive": true,
    "signatoryName": "K. Bhusal",
    "publishedAt": "2026-11-26T12:44:47.186Z",
    "createdAt": "2026-11-26T12:44:47.186Z",
    "updatedAt": "2026-11-26T12:44:47.186Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9783c",
    "dispatchNo": "च.नं. २०८३/८४-१३९",
    "title": {
      "en": "NID biometric enrolment desk schedule",
      "ne": "राष्ट्रिय परिचयपत्र बायोमेट्रिक दर्ता समय तालिका"
    },
    "body": {
      "en": "NID enrolment desks close at 3:00 PM — please arrive early with your printed pre-enrolment slip.",
      "ne": "एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — कृपया अनलाइन स्लिप सहित चाँडै आउनुहोस्।"
    },
    "priority": "ROUTINE",
    "targetDepartment": "nid",
    "isActive": true,
    "signatoryName": "M. Rijal",
    "publishedAt": "2026-11-26T12:44:47.186Z",
    "createdAt": "2026-11-26T12:44:47.186Z",
    "updatedAt": "2026-11-26T12:44:47.186Z",
    "__v": 0
  }
]);

// Collection: auditlogs (4 documents)
database.auditlogs.insertMany([
  {
    "_id": "6b0829bf376f4045b2f9784a",
    "departmentCode": "citizenship",
    "counterNumber": 1,
    "officerName": "K. Bhusal",
    "action": "COMPLETE_TOKEN",
    "tokenString": "C-117",
    "details": "[Citizenship] Verified descent documents & completed token C-117",
    "detailsNe": "[नागरिकता] वंशज कागजात रुजु र टोकन च-११७ सम्पन्न",
    "timestamp": "2026-11-26T12:44:47.193Z",
    "createdAt": "2026-11-26T12:44:47.194Z",
    "updatedAt": "2026-11-26T12:44:47.194Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f97849",
    "departmentCode": "citizenship",
    "counterNumber": 1,
    "officerName": "K. Bhusal",
    "action": "CALL_NEXT",
    "tokenString": "C-118",
    "details": "[Citizenship] Called next token C-118",
    "detailsNe": "[नागरिकता] अर्को टोकन बोलाइयो च-११८",
    "timestamp": "2026-11-26T12:44:47.193Z",
    "createdAt": "2026-11-26T12:44:47.194Z",
    "updatedAt": "2026-11-26T12:44:47.194Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9784b",
    "departmentCode": "citizenship",
    "counterNumber": 2,
    "officerName": "P. Adhikari",
    "action": "ISSUE_TOKEN",
    "tokenString": "C-125",
    "details": "[Citizenship] Issued walk-in token C-125",
    "detailsNe": "[नागरिकता] टोकन जारी गरियो च-१२५",
    "timestamp": "2026-11-26T12:44:47.193Z",
    "createdAt": "2026-11-26T12:44:47.194Z",
    "updatedAt": "2026-11-26T12:44:47.194Z",
    "__v": 0
  },
  {
    "_id": "6b0829bf376f4045b2f9784c",
    "departmentCode": "nid",
    "counterNumber": 4,
    "officerName": "M. Rijal",
    "action": "CALL_NEXT",
    "tokenString": "N-042",
    "details": "[National ID] Called next token N-042",
    "detailsNe": "[राष्ट्रिय परिचयपत्र] अर्को टोकन बोलाइयो न-०४२",
    "timestamp": "2026-11-26T12:44:47.194Z",
    "createdAt": "2026-11-26T12:44:47.194Z",
    "updatedAt": "2026-11-26T12:44:47.194Z",
    "__v": 0
  }
]);

print("[SQMS] MongoDB sqms_dao initialized successfully.");