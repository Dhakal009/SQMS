-- ============================================================================
-- Smart Queue Management System (SQMS) - District Administration Office, Kathmandu
-- Relational SQL Schema & Seed Export (MySQL 8.0+ Compatible)
--
-- IMPORTANT ARCHITECTURAL NOTE:
-- The live SQMS Node.js/Express application uses MongoDB (database: sqms_dao)
-- via Mongoose ODM 8.8.0 (see mongodb_init.js and mongodb_backup.json).
-- This SQL script provides a faithful relational normalization of all 7
-- Mongoose collections and embedded subdocuments (user_departments,
-- department_counters, requirement_documents) with primary keys, foreign keys,
-- unique constraints, indexes, and the exact seeded records.
-- ============================================================================

DROP DATABASE IF EXISTS sqms_dao;
CREATE DATABASE sqms_dao CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sqms_dao;

-- 1. Users (Officer & Supervisor Accounts) <- server/models/User.js
CREATE TABLE users (
  id VARCHAR(24) NOT NULL,
  username VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name_en VARCHAR(150) NOT NULL DEFAULT 'Khimraj Bhusal',
  name_ne VARCHAR(150) NOT NULL DEFAULT 'खिमराज भुसाल',
  role ENUM('OFFICER', 'SUPERVISOR') NOT NULL DEFAULT 'SUPERVISOR',
  employee_id VARCHAR(64) NOT NULL DEFAULT '',
  designation_en VARCHAR(200) NOT NULL DEFAULT '',
  designation_ne VARCHAR(200) NOT NULL DEFAULT '',
  desk INT NOT NULL DEFAULT 1,
  room VARCHAR(20) NOT NULL DEFAULT '102',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Departments (Queue State & Configuration) <- server/models/Department.js
CREATE TABLE departments (
  id VARCHAR(24) NOT NULL,
  code ENUM('citizenship', 'nid') NOT NULL,
  name_en VARCHAR(150) NOT NULL,
  name_ne VARCHAR(150) NOT NULL,
  token_prefix VARCHAR(5) NOT NULL,
  token_prefix_ne VARCHAR(5) NOT NULL,
  current_serving_token INT NOT NULL DEFAULT 0,
  latest_issued_token INT NOT NULL DEFAULT 0,
  crowd_level ENUM('low', 'moderate', 'high', 'veryhigh') NOT NULL DEFAULT 'low',
  is_crowd_manual_override TINYINT(1) NOT NULL DEFAULT 0,
  estimated_wait_minutes_per_person INT NOT NULL DEFAULT 4,
  last_called_counter INT NULL,
  last_called_room VARCHAR(20) NOT NULL DEFAULT '',
  active_notice_en TEXT NOT NULL,
  active_notice_ne TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. User-Department Authorization Mapping <- User.departments[]
CREATE TABLE user_departments (
  user_id VARCHAR(24) NOT NULL,
  department_code ENUM('citizenship', 'nid') NOT NULL,
  PRIMARY KEY (user_id, department_code),
  CONSTRAINT fk_user_depts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_depts_dept FOREIGN KEY (department_code) REFERENCES departments(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Department Counters (Normalized from Department.counters[]) <- server/models/Department.js
CREATE TABLE department_counters (
  id INT AUTO_INCREMENT NOT NULL,
  department_code ENUM('citizenship', 'nid') NOT NULL,
  counter_number INT NOT NULL,
  room_number VARCHAR(20) NOT NULL,
  counter_name VARCHAR(200) NOT NULL,
  function_ne VARCHAR(200) NOT NULL DEFAULT '',
  officer_name VARCHAR(150) NOT NULL DEFAULT 'Section Officer',
  assigned_officer_id VARCHAR(24) NULL,
  status ENUM('OPEN', 'ON_BREAK', 'CLOSED') NOT NULL DEFAULT 'OPEN',
  is_senior_priority TINYINT(1) NOT NULL DEFAULT 0,
  current_token VARCHAR(20) NOT NULL DEFAULT '',
  tokens_handled INT NOT NULL DEFAULT 0,
  avg_mins VARCHAR(30) NOT NULL DEFAULT '',
  efficiency VARCHAR(20) NOT NULL DEFAULT '',
  PRIMARY KEY (id),
  UNIQUE KEY uq_dept_counter (department_code, counter_number),
  CONSTRAINT fk_counters_dept FOREIGN KEY (department_code) REFERENCES departments(code) ON DELETE CASCADE,
  CONSTRAINT fk_counters_officer FOREIGN KEY (assigned_officer_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tokens (Queue Lifecycle Records) <- server/models/Token.js
CREATE TABLE tokens (
  id VARCHAR(24) NOT NULL,
  department_code ENUM('citizenship', 'nid') NOT NULL,
  token_number INT NOT NULL,
  token_string VARCHAR(20) NOT NULL,
  token_string_ne VARCHAR(20) NOT NULL,
  category ENUM('bydescent', 'naturalized', 'bybirth', 'duplicate', 'marriage', 'nrn', 'honorary', 'nid', 'nid_general', 'priority_senior') NOT NULL DEFAULT 'bydescent',
  status ENUM('WAITING', 'SERVING', 'COMPLETED', 'RECALLED', 'SKIPPED', 'CANCELLED') NOT NULL DEFAULT 'WAITING',
  counter_served_at INT NULL,
  officer_served_by VARCHAR(24) NULL,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  called_at DATETIME NULL,
  completed_at DATETIME NULL,
  wait_time_seconds INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tokens_dept_num (department_code, token_number),
  KEY idx_tokens_status_dept (status, department_code),
  KEY idx_tokens_dept_created (department_code, created_at),
  CONSTRAINT fk_tokens_dept FOREIGN KEY (department_code) REFERENCES departments(code) ON DELETE CASCADE,
  CONSTRAINT fk_tokens_officer FOREIGN KEY (officer_served_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Requirements (Citizen Charter Categories) <- server/models/Requirement.js
CREATE TABLE requirements (
  id VARCHAR(24) NOT NULL,
  department_code ENUM('citizenship', 'nid') NOT NULL,
  category_key VARCHAR(50) NOT NULL,
  category_title_en VARCHAR(150) NOT NULL,
  category_title_ne VARCHAR(150) NOT NULL,
  compliance_note_en TEXT NOT NULL,
  compliance_note_ne TEXT NOT NULL,
  fee_npr INT NOT NULL DEFAULT 0,
  turnaround_time_sla VARCHAR(100) NOT NULL DEFAULT 'Same Day',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_requirements_category_key (category_key),
  CONSTRAINT fk_requirements_dept FOREIGN KEY (department_code) REFERENCES departments(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Requirement Documents (Normalized from Requirement.documents[]) <- server/models/Requirement.js
CREATE TABLE requirement_documents (
  seq_id INT AUTO_INCREMENT NOT NULL,
  requirement_id VARCHAR(24) NOT NULL,
  doc_id VARCHAR(30) NULL,
  doc_en VARCHAR(300) NOT NULL,
  doc_ne VARCHAR(300) NOT NULL,
  is_mandatory TINYINT(1) NOT NULL DEFAULT 1,
  original_required TINYINT(1) NOT NULL DEFAULT 1,
  photocopies_required INT NOT NULL DEFAULT 1,
  PRIMARY KEY (seq_id),
  CONSTRAINT fk_req_docs_req FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Inquiries (Public Q&A & AI Chatbot Escalations) <- server/models/Inquiry.js
CREATE TABLE inquiries (
  id VARCHAR(24) NOT NULL,
  ticket_id VARCHAR(30) NOT NULL,
  citizen_name VARCHAR(150) NOT NULL DEFAULT 'Anonymous Citizen',
  contact_number VARCHAR(40) NOT NULL DEFAULT '',
  query_text TEXT NOT NULL,
  channel ENUM('public_form', 'ai_chat', 'counter_kiosk') NOT NULL DEFAULT 'public_form',
  department_code ENUM('citizenship', 'nid') NOT NULL DEFAULT 'citizenship',
  category VARCHAR(50) NOT NULL DEFAULT 'bydescent',
  status ENUM('PENDING', 'ANSWERED', 'CLOSED') NOT NULL DEFAULT 'PENDING',
  reply_text TEXT NOT NULL,
  replied_at DATETIME NULL,
  replied_by VARCHAR(24) NULL,
  replied_officer_name VARCHAR(150) NOT NULL DEFAULT 'Information Officer',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inquiries_ticket_id (ticket_id),
  KEY idx_inquiries_dept_status (department_code, status),
  CONSTRAINT fk_inquiries_dept FOREIGN KEY (department_code) REFERENCES departments(code) ON DELETE CASCADE,
  CONSTRAINT fk_inquiries_officer FOREIGN KEY (replied_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Announcements (Official Notices & Circulars) <- server/models/Announcement.js
CREATE TABLE announcements (
  id VARCHAR(24) NOT NULL,
  dispatch_no VARCHAR(80) NOT NULL DEFAULT '',
  title_en VARCHAR(300) NOT NULL,
  title_ne VARCHAR(300) NOT NULL,
  body_en TEXT NOT NULL,
  body_ne TEXT NOT NULL,
  priority ENUM('ROUTINE', 'URGENT', 'CRITICAL') NOT NULL DEFAULT 'ROUTINE',
  target_department ENUM('all', 'citizenship', 'nid') NOT NULL DEFAULT 'all',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NULL,
  published_by VARCHAR(24) NULL,
  signatory_name VARCHAR(150) NOT NULL DEFAULT 'K. Bhusal',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_announcements_active_dept (is_active, target_department, created_at),
  CONSTRAINT fk_announcements_user FOREIGN KEY (published_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Audit Logs (Timestamped Officer & System Activity) <- server/models/AuditLog.js
CREATE TABLE audit_logs (
  id VARCHAR(24) NOT NULL,
  event_timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  department_code ENUM('citizenship', 'nid') NOT NULL,
  counter_number INT NOT NULL DEFAULT 1,
  performed_by VARCHAR(24) NULL,
  officer_name VARCHAR(150) NOT NULL DEFAULT 'K. Bhusal',
  action ENUM('CALL_NEXT','RECALL','ISSUE_TOKEN','COMPLETE_TOKEN','SKIP_TOKEN','TRANSFER_TOKEN','MANUAL_OVERRIDE','UPDATE_NOTICE','DELETE_NOTICE','COUNTER_UPDATE','REQUIREMENT_UPDATE','INQUIRY_REPLY','LOGIN','PASSWORD_RESET') NOT NULL,
  token_string VARCHAR(20) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  details_ne TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_dept_created (department_code, created_at),
  CONSTRAINT fk_audit_dept FOREIGN KEY (department_code) REFERENCES departments(code) ON DELETE CASCADE,
  CONSTRAINT fk_audit_user FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Seeded Data Exports (Extracted Directly from MongoDB sqms_dao)
-- ============================================================================

INSERT INTO users (id, username, password_hash, name_en, name_ne, role, employee_id, designation_en, designation_ne, desk, room, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97837', 'admin', '$2a$10$5Oj3hL35GlvNJt5VuJyO0OaR3ikIkumIdv2NVXwI2.jDK.qdwTf1y', 'Khimraj Bhusal', 'खिमराज भुसाल', 'SUPERVISOR', 'DAO-KTM-2081/042', 'Information Officer · Section Officer', 'सूचना अधिकृत · शाखा अधिकृत', 1, '102', '2026-11-26 12:44:47', '2026-11-26 12:44:47');

INSERT INTO departments (id, code, name_en, name_ne, token_prefix, token_prefix_ne, current_serving_token, latest_issued_token, crowd_level, is_crowd_manual_override, estimated_wait_minutes_per_person, last_called_counter, last_called_room, active_notice_en, active_notice_ne, created_at, updated_at) VALUES ('6b0829bf376f4045b2f977fd', 'citizenship', 'Citizenship Service', 'नागरिकता सेवा', 'C', 'च', 118, 125, 'high', 0, 4, 1, '102', 'High visitor volume expected after SEE examination results.', 'एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित।', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO departments (id, code, name_en, name_ne, token_prefix, token_prefix_ne, current_serving_token, latest_issued_token, crowd_level, is_crowd_manual_override, estimated_wait_minutes_per_person, last_called_counter, last_called_room, active_notice_en, active_notice_ne, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97801', 'nid', 'National Identity Card', 'राष्ट्रिय परिचयपत्र', 'N', 'न', 42, 47, 'moderate', 0, 3, 4, '104', 'NID enrolment desks close at 3:00 PM — please arrive early.', 'एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — चाँडै आउनुहोस्।', '2026-11-26 12:44:47', '2026-11-26 12:44:47');

INSERT INTO user_departments (user_id, department_code) VALUES ('6b0829bf376f4045b2f97837', 'citizenship');
INSERT INTO user_departments (user_id, department_code) VALUES ('6b0829bf376f4045b2f97837', 'nid');

INSERT INTO department_counters (department_code, counter_number, room_number, counter_name, function_ne, officer_name, assigned_officer_id, status, is_senior_priority, current_token, tokens_handled, avg_mins, efficiency) VALUES ('citizenship', 1, '102', 'Citizenship Service (New Applications)', 'नागरिकता सेवा (नयाँ आवेदन)', 'Khimraj Bhusal (Section Officer)', NULL, 'OPEN', 0, 'C-118', 0, '', '');
INSERT INTO department_counters (department_code, counter_number, room_number, counter_name, function_ne, officer_name, assigned_officer_id, status, is_senior_priority, current_token, tokens_handled, avg_mins, efficiency) VALUES ('citizenship', 2, '102', 'Citizenship Service (Verification & Approvals)', 'नागरिकता सेवा (रुजु तथा स्वीकृति)', 'P. Adhikari (Officer)', NULL, 'OPEN', 0, 'C-117', 0, '', '');
INSERT INTO department_counters (department_code, counter_number, room_number, counter_name, function_ne, officer_name, assigned_officer_id, status, is_senior_priority, current_token, tokens_handled, avg_mins, efficiency) VALUES ('citizenship', 3, '102', 'Citizenship (Duplicate Certificate / प्रतिलिपि)', 'नागरिकता (प्रतिलिपि प्रमाणपत्र)', 'S. Shrestha (Assistant)', NULL, 'OPEN', 1, 'C-041', 0, '', '');
INSERT INTO department_counters (department_code, counter_number, room_number, counter_name, function_ne, officer_name, assigned_officer_id, status, is_senior_priority, current_token, tokens_handled, avg_mins, efficiency) VALUES ('nid', 4, '104', 'NID Biometric Enrollment & Photo Capture', 'एनआईडी बायोमेट्रिक दर्ता तथा फोटो', 'R. Karki (Technician)', NULL, 'OPEN', 0, 'N-042', 0, '', '');
INSERT INTO department_counters (department_code, counter_number, room_number, counter_name, function_ne, officer_name, assigned_officer_id, status, is_senior_priority, current_token, tokens_handled, avg_mins, efficiency) VALUES ('nid', 5, '104', 'NID Card Verification & Dispatch', 'एनआईडी कार्ड रुजु तथा वितरण', 'M. Rijal (Officer)', NULL, 'ON_BREAK', 0, 'N-039', 0, '', '');

INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97852', 'citizenship', 90, 'C-090', 'च-०९०', 'bydescent', 'COMPLETED', 1, NULL, '2026-11-26 04:20:00', '2026-11-26 04:26:00', '2026-11-26 04:30:00', 360, '2026-11-26 04:20:00', '2026-11-26 04:30:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97853', 'citizenship', 91, 'C-091', 'च-०९१', 'naturalized', 'COMPLETED', 2, NULL, '2026-11-26 04:33:00', '2026-11-26 04:40:00', '2026-11-26 04:45:00', 420, '2026-11-26 04:33:00', '2026-11-26 04:45:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97854', 'citizenship', 92, 'C-092', 'च-०९२', 'marriage', 'COMPLETED', 3, NULL, '2026-11-26 04:47:00', '2026-11-26 04:55:00', '2026-11-26 05:01:00', 480, '2026-11-26 04:47:00', '2026-11-26 05:01:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97855', 'citizenship', 93, 'C-093', 'च-०९३', 'duplicate', 'COMPLETED', 1, NULL, '2026-11-26 05:02:00', '2026-11-26 05:11:00', '2026-11-26 05:18:00', 540, '2026-11-26 05:02:00', '2026-11-26 05:18:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97856', 'citizenship', 94, 'C-094', 'च-०९४', 'nrn', 'COMPLETED', 2, NULL, '2026-11-26 05:18:00', '2026-11-26 05:28:00', '2026-11-26 05:36:00', 600, '2026-11-26 05:18:00', '2026-11-26 05:36:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97857', 'citizenship', 95, 'C-095', 'च-०९५', 'bydescent', 'COMPLETED', 3, NULL, '2026-11-26 05:26:00', '2026-11-26 05:37:00', '2026-11-26 05:41:00', 660, '2026-11-26 05:26:00', '2026-11-26 05:41:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97858', 'citizenship', 96, 'C-096', 'च-०९६', 'naturalized', 'COMPLETED', 1, NULL, '2026-11-26 05:34:00', '2026-11-26 05:46:00', '2026-11-26 05:51:00', 720, '2026-11-26 05:34:00', '2026-11-26 05:51:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97859', 'citizenship', 97, 'C-097', 'च-०९७', 'marriage', 'COMPLETED', 2, NULL, '2026-11-26 05:42:00', '2026-11-26 05:55:00', '2026-11-26 06:01:00', 780, '2026-11-26 05:42:00', '2026-11-26 06:01:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9785a', 'citizenship', 98, 'C-098', 'च-०९८', 'duplicate', 'SKIPPED', 3, NULL, '2026-11-26 05:51:00', '2026-11-26 06:05:00', '2026-11-26 06:12:00', 840, '2026-11-26 05:51:00', '2026-11-26 06:12:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9785b', 'citizenship', 99, 'C-099', 'च-०९९', 'nrn', 'COMPLETED', 1, NULL, '2026-11-26 05:59:00', '2026-11-26 06:05:00', '2026-11-26 06:13:00', 360, '2026-11-26 05:59:00', '2026-11-26 06:13:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9785c', 'citizenship', 100, 'C-100', 'च-१००', 'bydescent', 'COMPLETED', 2, NULL, '2026-11-26 06:08:00', '2026-11-26 06:15:00', '2026-11-26 06:19:00', 420, '2026-11-26 06:08:00', '2026-11-26 06:19:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9785d', 'citizenship', 101, 'C-101', 'च-१०१', 'naturalized', 'COMPLETED', 3, NULL, '2026-11-26 06:19:00', '2026-11-26 06:27:00', '2026-11-26 06:32:00', 480, '2026-11-26 06:19:00', '2026-11-26 06:32:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9785e', 'citizenship', 102, 'C-102', 'च-१०२', 'marriage', 'COMPLETED', 1, NULL, '2026-11-26 06:27:00', '2026-11-26 06:36:00', '2026-11-26 06:42:00', 540, '2026-11-26 06:27:00', '2026-11-26 06:42:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9785f', 'citizenship', 103, 'C-103', 'च-१०३', 'duplicate', 'COMPLETED', 2, NULL, '2026-11-26 06:37:00', '2026-11-26 06:47:00', '2026-11-26 06:54:00', 600, '2026-11-26 06:37:00', '2026-11-26 06:54:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97860', 'citizenship', 104, 'C-104', 'च-१०४', 'nrn', 'COMPLETED', 3, NULL, '2026-11-26 06:46:00', '2026-11-26 06:57:00', '2026-11-26 07:05:00', 660, '2026-11-26 06:46:00', '2026-11-26 07:05:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97861', 'citizenship', 105, 'C-105', 'च-१०५', 'bydescent', 'COMPLETED', 1, NULL, '2026-11-26 06:56:00', '2026-11-26 07:08:00', '2026-11-26 07:12:00', 720, '2026-11-26 06:56:00', '2026-11-26 07:12:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97862', 'citizenship', 106, 'C-106', 'च-१०६', 'naturalized', 'COMPLETED', 2, NULL, '2026-11-26 07:07:00', '2026-11-26 07:20:00', '2026-11-26 07:25:00', 780, '2026-11-26 07:07:00', '2026-11-26 07:25:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97863', 'citizenship', 107, 'C-107', 'च-१०७', 'marriage', 'COMPLETED', 3, NULL, '2026-11-26 07:23:00', '2026-11-26 07:37:00', '2026-11-26 07:43:00', 840, '2026-11-26 07:23:00', '2026-11-26 07:43:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97864', 'citizenship', 108, 'C-108', 'च-१०८', 'duplicate', 'COMPLETED', 1, NULL, '2026-11-26 07:35:00', '2026-11-26 07:41:00', '2026-11-26 07:48:00', 360, '2026-11-26 07:35:00', '2026-11-26 07:48:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97865', 'citizenship', 109, 'C-109', 'च-१०९', 'nrn', 'SKIPPED', 2, NULL, '2026-11-26 07:49:00', '2026-11-26 07:56:00', '2026-11-26 08:04:00', 420, '2026-11-26 07:49:00', '2026-11-26 08:04:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97866', 'citizenship', 110, 'C-110', 'च-११०', 'bydescent', 'COMPLETED', 3, NULL, '2026-11-26 08:03:00', '2026-11-26 08:11:00', '2026-11-26 08:15:00', 480, '2026-11-26 08:03:00', '2026-11-26 08:15:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97867', 'citizenship', 111, 'C-111', 'च-१११', 'naturalized', 'COMPLETED', 1, NULL, '2026-11-26 08:21:00', '2026-11-26 08:30:00', '2026-11-26 08:35:00', 540, '2026-11-26 08:21:00', '2026-11-26 08:35:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97868', 'citizenship', 112, 'C-112', 'च-११२', 'marriage', 'COMPLETED', 2, NULL, '2026-11-26 08:39:00', '2026-11-26 08:49:00', '2026-11-26 08:55:00', 600, '2026-11-26 08:39:00', '2026-11-26 08:55:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97869', 'citizenship', 113, 'C-113', 'च-११३', 'duplicate', 'COMPLETED', 3, NULL, '2026-11-26 08:58:00', '2026-11-26 09:09:00', '2026-11-26 09:16:00', 660, '2026-11-26 08:58:00', '2026-11-26 09:16:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9786a', 'citizenship', 114, 'C-114', 'च-११४', 'nrn', 'COMPLETED', 1, NULL, '2026-11-26 09:25:00', '2026-11-26 09:37:00', '2026-11-26 09:45:00', 720, '2026-11-26 09:25:00', '2026-11-26 09:45:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9786b', 'citizenship', 115, 'C-115', 'च-११५', 'bydescent', 'COMPLETED', 2, NULL, '2026-11-26 09:50:00', '2026-11-26 10:03:00', '2026-11-26 10:07:00', 780, '2026-11-26 09:50:00', '2026-11-26 10:07:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9786c', 'citizenship', 116, 'C-116', 'च-११६', 'naturalized', 'COMPLETED', 3, NULL, '2026-11-26 10:20:00', '2026-11-26 10:34:00', '2026-11-26 10:39:00', 840, '2026-11-26 10:20:00', '2026-11-26 10:39:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9786d', 'citizenship', 117, 'C-117', 'च-११७', 'marriage', 'COMPLETED', 1, NULL, '2026-11-26 10:37:00', '2026-11-26 10:43:00', '2026-11-26 10:49:00', 360, '2026-11-26 10:37:00', '2026-11-26 10:49:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9786e', 'citizenship', 118, 'C-118', 'च-११८', 'bydescent', 'SERVING', 1, NULL, '2026-11-26 10:40:00', '2026-11-26 10:50:00', NULL, 600, '2026-11-26 10:40:00', '2026-11-26 10:50:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9786f', 'citizenship', 119, 'C-119', 'च-११९', 'nrn', 'WAITING', NULL, NULL, '2026-11-26 10:42:00', NULL, NULL, NULL, '2026-11-26 10:42:00', '2026-11-26 10:42:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97870', 'citizenship', 120, 'C-120', 'च-१२०', 'bydescent', 'WAITING', NULL, NULL, '2026-11-26 10:45:00', NULL, NULL, NULL, '2026-11-26 10:45:00', '2026-11-26 10:45:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97871', 'citizenship', 121, 'C-121', 'च-१२१', 'naturalized', 'WAITING', NULL, NULL, '2026-11-26 10:48:00', NULL, NULL, NULL, '2026-11-26 10:48:00', '2026-11-26 10:48:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97872', 'citizenship', 122, 'C-122', 'च-१२२', 'marriage', 'WAITING', NULL, NULL, '2026-11-26 10:51:00', NULL, NULL, NULL, '2026-11-26 10:51:00', '2026-11-26 10:51:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97873', 'citizenship', 123, 'C-123', 'च-१२३', 'duplicate', 'WAITING', NULL, NULL, '2026-11-26 10:54:00', NULL, NULL, NULL, '2026-11-26 10:54:00', '2026-11-26 10:54:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97874', 'citizenship', 124, 'C-124', 'च-१२४', 'nrn', 'WAITING', NULL, NULL, '2026-11-26 10:57:00', NULL, NULL, NULL, '2026-11-26 10:57:00', '2026-11-26 10:57:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97875', 'citizenship', 125, 'C-125', 'च-१२५', 'bydescent', 'WAITING', NULL, NULL, '2026-11-26 11:00:00', NULL, NULL, NULL, '2026-11-26 11:00:00', '2026-11-26 11:00:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97876', 'nid', 24, 'N-024', 'न-०२४', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 04:23:00', '2026-11-26 04:30:00', '2026-11-26 04:35:00', 420, '2026-11-26 04:23:00', '2026-11-26 04:35:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97877', 'nid', 25, 'N-025', 'न-०२५', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 04:40:00', '2026-11-26 04:48:00', '2026-11-26 04:54:00', 480, '2026-11-26 04:40:00', '2026-11-26 04:54:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97878', 'nid', 26, 'N-026', 'न-०२६', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 04:57:00', '2026-11-26 05:06:00', '2026-11-26 05:13:00', 540, '2026-11-26 04:57:00', '2026-11-26 05:13:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97879', 'nid', 27, 'N-027', 'न-०२७', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 05:20:00', '2026-11-26 05:30:00', '2026-11-26 05:38:00', 600, '2026-11-26 05:20:00', '2026-11-26 05:38:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9787a', 'nid', 28, 'N-028', 'न-०२८', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 05:32:00', '2026-11-26 05:43:00', '2026-11-26 05:48:00', 660, '2026-11-26 05:32:00', '2026-11-26 05:48:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9787b', 'nid', 29, 'N-029', 'न-०२९', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 05:44:00', '2026-11-26 05:56:00', '2026-11-26 06:02:00', 720, '2026-11-26 05:44:00', '2026-11-26 06:02:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9787c', 'nid', 30, 'N-030', 'न-०३०', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 05:56:00', '2026-11-26 06:09:00', '2026-11-26 06:16:00', 780, '2026-11-26 05:56:00', '2026-11-26 06:16:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9787d', 'nid', 31, 'N-031', 'न-०३१', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 06:09:00', '2026-11-26 06:16:00', '2026-11-26 06:24:00', 420, '2026-11-26 06:09:00', '2026-11-26 06:24:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9787e', 'nid', 32, 'N-032', 'न-०३२', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 06:22:00', '2026-11-26 06:30:00', '2026-11-26 06:35:00', 480, '2026-11-26 06:22:00', '2026-11-26 06:35:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9787f', 'nid', 33, 'N-033', 'न-०३३', 'nid', 'SKIPPED', 5, NULL, '2026-11-26 06:36:00', '2026-11-26 06:45:00', '2026-11-26 06:51:00', 540, '2026-11-26 06:36:00', '2026-11-26 06:51:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97880', 'nid', 34, 'N-034', 'न-०३४', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 06:50:00', '2026-11-26 07:00:00', '2026-11-26 07:07:00', 600, '2026-11-26 06:50:00', '2026-11-26 07:07:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97881', 'nid', 35, 'N-035', 'न-०३५', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 07:04:00', '2026-11-26 07:15:00', '2026-11-26 07:23:00', 660, '2026-11-26 07:04:00', '2026-11-26 07:23:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97882', 'nid', 36, 'N-036', 'न-०३६', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 07:25:00', '2026-11-26 07:37:00', '2026-11-26 07:42:00', 720, '2026-11-26 07:25:00', '2026-11-26 07:42:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97883', 'nid', 37, 'N-037', 'न-०३७', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 07:43:00', '2026-11-26 07:56:00', '2026-11-26 08:02:00', 780, '2026-11-26 07:43:00', '2026-11-26 08:02:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97884', 'nid', 38, 'N-038', 'न-०३८', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 08:01:00', '2026-11-26 08:08:00', '2026-11-26 08:15:00', 420, '2026-11-26 08:01:00', '2026-11-26 08:15:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97885', 'nid', 39, 'N-039', 'न-०३९', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 08:27:00', '2026-11-26 08:35:00', '2026-11-26 08:43:00', 480, '2026-11-26 08:27:00', '2026-11-26 08:43:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97886', 'nid', 40, 'N-040', 'न-०४०', 'nid', 'COMPLETED', 4, NULL, '2026-11-26 08:53:00', '2026-11-26 09:02:00', '2026-11-26 09:07:00', 540, '2026-11-26 08:53:00', '2026-11-26 09:07:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97887', 'nid', 41, 'N-041', 'न-०४१', 'nid', 'COMPLETED', 5, NULL, '2026-11-26 09:23:00', '2026-11-26 09:33:00', '2026-11-26 09:39:00', 600, '2026-11-26 09:23:00', '2026-11-26 09:39:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97888', 'nid', 42, 'N-042', 'न-०४२', 'nid', 'SERVING', 4, NULL, '2026-11-26 09:25:00', '2026-11-26 09:35:00', NULL, 600, '2026-11-26 09:25:00', '2026-11-26 09:35:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97889', 'nid', 43, 'N-043', 'न-०४३', 'nid', 'WAITING', NULL, NULL, '2026-11-26 09:30:00', NULL, NULL, NULL, '2026-11-26 09:30:00', '2026-11-26 09:30:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9788a', 'nid', 44, 'N-044', 'न-०४४', 'nid', 'WAITING', NULL, NULL, '2026-11-26 09:34:00', NULL, NULL, NULL, '2026-11-26 09:34:00', '2026-11-26 09:34:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9788b', 'nid', 45, 'N-045', 'न-०४५', 'nid', 'WAITING', NULL, NULL, '2026-11-26 09:38:00', NULL, NULL, NULL, '2026-11-26 09:38:00', '2026-11-26 09:38:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9788c', 'nid', 46, 'N-046', 'न-०४६', 'nid', 'WAITING', NULL, NULL, '2026-11-26 09:42:00', NULL, NULL, NULL, '2026-11-26 09:42:00', '2026-11-26 09:42:00');
INSERT INTO tokens (id, department_code, token_number, token_string, token_string_ne, category, status, counter_served_at, officer_served_by, issued_at, called_at, completed_at, wait_time_seconds, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9788d', 'nid', 47, 'N-047', 'न-०४७', 'nid', 'WAITING', NULL, NULL, '2026-11-26 09:46:00', NULL, NULL, NULL, '2026-11-26 09:46:00', '2026-11-26 09:46:00');

INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9780c', 'citizenship', 'bydescent', 'By Descent', 'वंशजद्वारा', 'Carry originals plus one photocopy set of every document. Files without the ward recommendation are returned at the counter.', 'सबै कागजातको मूल र एक फोटोकपी सेट ल्याउनुहोस्। वडा सिफारिस नभएका फाइल काउन्टरमै फर्काइन्छ।', 0, 'Same Day', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9780c', 'doc-1', 'Original and copy of applicant''s birth certificate', 'आवेदकको जन्मदर्ता प्रमाणपत्रको मूल र प्रतिलिपि', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9780c', 'doc-2', 'Citizenship certificate of father and mother (original + copy)', 'बाबु र आमाको नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9780c', 'doc-3', 'Ward recommendation letter', 'वडा सिफारिस पत्र', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9780c', 'doc-4', 'Two passport-size photographs', 'दुई राहदानी आकारका फोटो', 1, 1, 1);
INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9781b', 'citizenship', 'nrn', 'Non-Resident Nepali', 'गैरआवासीय नेपाली', 'Proof of Nepali origin has to be traceable — a certified copy of the parent''s or grandparent''s citizenship record is accepted.', 'नेपाली मूलको प्रमाण खोज्न सकिने हुनुपर्छ — बाबु वा हजुरबुबाको नागरिकता अभिलेखको प्रमाणित प्रतिलिपि स्वीकार गरिन्छ।', 2500, '3 Working Days', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9781b', 'doc-1', 'Proof of Nepali origin (parent / grandparent citizenship record)', 'नेपाली मूलको प्रमाण (बाबु/हजुरबुबाको नागरिकता अभिलेख)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9781b', 'doc-2', 'Valid foreign passport and proof of foreign residency', 'वैध विदेशी राहदानी र विदेशी निवासको प्रमाण', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9781b', 'doc-3', 'Ward recommendation letter', 'वडा सिफारिस पत्र', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9781b', 'doc-4', 'Two passport-size photographs', 'दुई राहदानी आकारका फोटो', 1, 1, 1);
INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9782a', 'nid', 'nid', 'National Identity Card', 'राष्ट्रिय परिचयपत्र', 'The printed pre-enrolment card is checked against the citizenship certificate at the desk. Without both, the biometric enrolment cannot be started.', 'प्रिन्ट गरिएको पूर्व-दर्ता कार्ड काउन्टरमा नागरिकता प्रमाणपत्रसँग जाँचिन्छ। दुवै नभए बायोमेट्रिक दर्ता सुरु गर्न सकिँदैन।', 0, 'Biometrics: 15 mins', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9782a', 'doc-1', 'NID pre-enrolment printed card', 'एनआईडी पूर्व-दर्ता प्रिन्ट कार्ड', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f9782a', 'doc-2', 'Original citizenship certificate', 'नागरिकता प्रमाणपत्रको मूल', 1, 1, 1);
INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97824', 'citizenship', 'duplicate', 'Duplicate (Lost Certificate)', 'प्रतिलिपि (हराएको प्रमाणपत्र)', 'A police report has to be filed before a duplicate certificate can be processed. Bring the FIR copy and, if you have it, the old certificate number.', 'प्रतिलिपि प्रमाणपत्र प्रक्रिया गर्नु अघि प्रहरी रिपोर्ट दर्ता गर्नुपर्छ। एफआईआर प्रतिलिपि र पुरानो प्रमाणपत्र नम्बर ल्याउनुहोस्।', 100, 'Same Day', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97824', 'doc-1', 'Police report (FIR) confirming the certificate was lost', 'प्रमाणपत्र हराएको पुष्टि गर्ने प्रहरी रिपोर्ट (एफआईआर)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97824', 'doc-2', 'Old citizenship certificate number, if known', 'पुरानो नागरिकता प्रमाणपत्र नम्बर (थाहा भएमा)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97824', 'doc-3', 'Photocopy of the lost certificate, if available', 'हराएको प्रमाणपत्रको फोटोकपी (भएमा)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97824', 'doc-4', 'Ward recommendation letter', 'वडा सिफारिस पत्र', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97824', 'doc-5', 'Two passport-size photographs', 'दुई राहदानी आकारका फोटो', 1, 1, 1);
INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97811', 'citizenship', 'naturalized', 'Naturalized', 'अङ्गीकृत', 'The residency period is counted from the date on the ward recommendation. If you previously held foreign citizenship, the renunciation letter must be brought in original.', 'वडा सिफारिसको मितिदेखि निवास अवधि गनिन्छ। पहिले विदेशी नागरिकता भएमा त्यागपत्रको मूल ल्याउनुपर्छ।', 500, '7 Working Days', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97811', 'doc-1', 'Proof of residency for the period required by law', 'कानुनले तोकेको अवधिको निवास प्रमाण', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97811', 'doc-2', 'Renunciation certificate of prior citizenship, if applicable', 'पूर्व नागरिकता त्यागको प्रमाणपत्र (लागू भएमा)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97811', 'doc-3', 'Ward recommendation letter', 'वडा सिफारिस पत्र', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97811', 'doc-4', 'Two passport-size photographs', 'दुई राहदानी आकारका फोटो', 1, 1, 1);
INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97816', 'citizenship', 'marriage', 'Marriage-based', 'विवाहमा आधारित', 'Documents of both spouses are checked at the counter, so bring your spouse''s papers along.', 'दुवै जीवनसाथीका कागजात काउन्टरमा जाँचिन्छ, त्यसैले जीवनसाथीका कागजात पनि ल्याउनुहोस्।', 0, '1–2 Working Days', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97816', 'doc-1', 'Marriage registration certificate (original + copy)', 'विवाह दर्ता प्रमाणपत्र (मूल + प्रतिलिपि)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97816', 'doc-2', 'Spouse''s citizenship certificate (original + copy)', 'जीवनसाथीको नागरिकता प्रमाणपत्र (मूल + प्रतिलिपि)', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97816', 'doc-3', 'Ward recommendation letter', 'वडा सिफारिस पत्र', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97816', 'doc-4', 'Two passport-size photographs', 'दुई राहदानी आकारका फोटो', 1, 1, 1);
INSERT INTO requirements (id, department_code, category_key, category_title_en, category_title_ne, compliance_note_en, compliance_note_ne, fee_npr, turnaround_time_sla, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97820', 'citizenship', 'honorary', 'Honorary', 'मानार्थ', 'Applications in this category are forwarded by the Ministry. Bring the recommendation letter in original — photocopies are not accepted.', 'यो श्रेणीका आवेदन मन्त्रालयबाट पठाइन्छ। सिफारिस पत्रको मूल ल्याउनुहोस् — फोटोकपी स्वीकार गरिँदैन।', 0, 'By Ministerial Directive', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97820', 'doc-1', 'Government decision letter / ministerial recommendation', 'सरकारी निर्णय पत्र / मन्त्रालयको सिफारिस', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97820', 'doc-2', 'Valid passport and supporting identity documents', 'वैध राहदानी र सहायक परिचय कागजात', 1, 1, 1);
INSERT INTO requirement_documents (requirement_id, doc_id, doc_en, doc_ne, is_mandatory, original_required, photocopies_required) VALUES ('6b0829bf376f4045b2f97820', 'doc-3', 'Two passport-size photographs', 'दुई राहदानी आकारका फोटो', 1, 1, 1);

INSERT INTO inquiries (id, ticket_id, citizen_name, contact_number, query_text, channel, department_code, category, status, reply_text, replied_at, replied_by, replied_officer_name, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97843', 'DAO-2041', 'Bikash Tamang', '', 'If I arrive at 2 PM, will I still get a token for the NID desk?', 'public_form', 'nid', 'nid', 'ANSWERED', 'Tokens for NID are issued until 3:00 PM, but on busy days the counter may stop accepting new tokens earlier. Try to arrive before 1 PM.', '2026-11-25 12:44:47', NULL, 'Information Officer', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO inquiries (id, ticket_id, citizen_name, contact_number, query_text, channel, department_code, category, status, reply_text, replied_at, replied_by, replied_officer_name, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97841', 'DAO-1041', 'Sita Sharma', '', 'My father''s citizenship photocopy is faded — will it be accepted at the counter?', 'public_form', 'citizenship', 'bydescent', 'ANSWERED', 'As long as the certificate number and photograph are legible, a faded photocopy is accepted. If either is unclear, bring the original.', '2026-11-26 00:44:47', NULL, 'Information Officer', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO inquiries (id, ticket_id, citizen_name, contact_number, query_text, channel, department_code, category, status, reply_text, replied_at, replied_by, replied_officer_name, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97842', 'DAO-1042', 'Ramesh Sharma', '', 'What documents are required to obtain a citizenship certificate by descent?', 'public_form', 'citizenship', 'bydescent', 'PENDING', '', NULL, NULL, 'Information Officer', '2026-11-26 12:44:47', '2026-11-26 12:44:47');

INSERT INTO announcements (id, dispatch_no, title_en, title_ne, body_en, body_ne, priority, target_department, is_active, published_at, expires_at, published_by, signatory_name, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9783b', 'च.नं. २०८३/८४-१४२', 'Extended counter hours for SEE examination graduates', 'एसईई परीक्षा उत्तीर्णका लागि काउन्टर समय थप', 'High visitor volume expected after SEE examination results. Additional verification desks are open until 4:30 PM.', 'एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित। दिउँसो ४:३० बजेसम्म अतिरिक्त डेस्क खुला।', 'URGENT', 'citizenship', 1, '2026-11-26 12:44:47', NULL, NULL, 'K. Bhusal', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO announcements (id, dispatch_no, title_en, title_ne, body_en, body_ne, priority, target_department, is_active, published_at, expires_at, published_by, signatory_name, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9783c', 'च.नं. २०८३/८४-१३९', 'NID biometric enrolment desk schedule', 'राष्ट्रिय परिचयपत्र बायोमेट्रिक दर्ता समय तालिका', 'NID enrolment desks close at 3:00 PM — please arrive early with your printed pre-enrolment slip.', 'एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — कृपया अनलाइन स्लिप सहित चाँडै आउनुहोस्।', 'ROUTINE', 'nid', 1, '2026-11-26 12:44:47', NULL, NULL, 'M. Rijal', '2026-11-26 12:44:47', '2026-11-26 12:44:47');

INSERT INTO audit_logs (id, event_timestamp, department_code, counter_number, performed_by, officer_name, action, token_string, details, details_ne, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9784a', '2026-11-26 12:44:47', 'citizenship', 1, NULL, 'K. Bhusal', 'COMPLETE_TOKEN', 'C-117', '[Citizenship] Verified descent documents & completed token C-117', '[नागरिकता] वंशज कागजात रुजु र टोकन च-११७ सम्पन्न', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO audit_logs (id, event_timestamp, department_code, counter_number, performed_by, officer_name, action, token_string, details, details_ne, created_at, updated_at) VALUES ('6b0829bf376f4045b2f97849', '2026-11-26 12:44:47', 'citizenship', 1, NULL, 'K. Bhusal', 'CALL_NEXT', 'C-118', '[Citizenship] Called next token C-118', '[नागरिकता] अर्को टोकन बोलाइयो च-११८', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO audit_logs (id, event_timestamp, department_code, counter_number, performed_by, officer_name, action, token_string, details, details_ne, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9784b', '2026-11-26 12:44:47', 'citizenship', 2, NULL, 'P. Adhikari', 'ISSUE_TOKEN', 'C-125', '[Citizenship] Issued walk-in token C-125', '[नागरिकता] टोकन जारी गरियो च-१२५', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
INSERT INTO audit_logs (id, event_timestamp, department_code, counter_number, performed_by, officer_name, action, token_string, details, details_ne, created_at, updated_at) VALUES ('6b0829bf376f4045b2f9784c', '2026-11-26 12:44:47', 'nid', 4, NULL, 'M. Rijal', 'CALL_NEXT', 'N-042', '[National ID] Called next token N-042', '[राष्ट्रिय परिचयपत्र] अर्को टोकन बोलाइयो न-०४२', '2026-11-26 12:44:47', '2026-11-26 12:44:47');
