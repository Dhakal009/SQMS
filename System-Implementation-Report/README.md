# SQMS E-Governance System Implementation Report Deliverables

**Project Title:** Smart Queue Management System (SQMS) for District Administration Office (DAO), Kathmandu  
**Program:** B.Sc. Computer Science & Information Technology (B.Sc. CSIT)  
**Group Members:** Bikash Dhakal (`HCE080CSIT13`), Manjil Chhetri (`HCE080CSIT20`), Deepak Singh (`HCE080CSIT16`)  

---

## Directory Contents

```text
System-Implementation-Report/
├── System_Implementation_Report.docx   # Complete SDLC report (A4, Times New Roman 12pt, auto-updateable TOC/LOF/LOT)
├── System_Implementation_Report.pdf    # PDF export of the final Word report
├── README.md                           # This deliverable index
├── Diagrams/
│   ├── ToBe_Business_Process.png       # Swimlane To-Be citizen & counter workflow diagram
│   ├── System_Architecture.png         # 4-tier MERN + Socket.io system architecture diagram
│   ├── Use_Case_Diagram.png            # UML Use Case diagram (Citizen, Counter Officer, Supervisor)
│   ├── ER_Diagram.png                  # Crow's Foot Entity-Relationship diagram matching MongoDB schemas
│   ├── Activity_Diagram.png            # UML Activity diagram with fork/join concurrency bar
│   └── Sequence_Diagram.png            # UML Sequence diagram for Token Call-Next & live sync
├── Database/
│   ├── database.sql                    # Relational MySQL 8.0+ DDL + exact seeded records export
│   ├── mongodb_init.js                 # Runnable mongosh script recreating sqms_dao collections & indexes
│   └── mongodb_backup.json             # Complete JSON snapshot of the seeded MongoDB database
├── Screenshots/                        # 13 screenshots captured from the live running application
│   ├── 01_citizen_portal_queue_en.png
│   ├── 02_citizen_portal_nepali.png
│   ├── 03_citizen_document_checklist.png
│   ├── 04_citizen_inquiry_and_office_info.png
│   ├── 05_citizen_ai_chatbot.png
│   ├── 06_citizen_accessibility_dark.png
│   ├── 07_admin_login_captcha.png
│   ├── 08_admin_counter_console.png
│   ├── 09_admin_terminals_manager.png
│   ├── 10_admin_charter_editor.png
│   ├── 11_admin_notice_publisher.png
│   ├── 12_admin_inquiries_inbox.png
│   └── 13_admin_analytics_reports.png
└── Source_Code/
    ├── README.md                       # Setup, configuration, build, and execution instructions
    └── ...                             # Complete original SQMS client/, server/, scripts/, and docs/ source files
```
