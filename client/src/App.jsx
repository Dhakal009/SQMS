import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  MapPin,
  Landmark,
  PhoneCall,
  DoorOpen,
  Monitor,
  Server,
  FileCheck2,
  Megaphone,
  MessageSquare,
  BarChart3,
  Mail,
  Phone,
  ExternalLink,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { api } from './services/api.js';
import { NEPAL_EMBLEM_URL } from './assets/emblem.js';
import { useLanguage } from './context/LanguageContext.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { useSocketContext } from './context/SocketContext.jsx';

// Common Components
import Header from './components/common/Header.jsx';
import A11yDrawer from './components/common/A11yDrawer.jsx';
import AudioChime from './components/common/AudioChime.jsx';

// Citizen Components
import ServiceSelector from './components/citizen/ServiceSelector.jsx';
import CategorySelector from './components/citizen/CategorySelector.jsx';
import LiveQueueCard from './components/citizen/LiveQueueCard.jsx';
import DocumentChecklist from './components/citizen/DocumentChecklist.jsx';
import PublicInquiryForm from './components/citizen/PublicInquiryForm.jsx';
import AIChatbotModal from './components/citizen/AIChatbotModal.jsx';

// Admin Components
import AdminLoginModal from './components/admin/AdminLoginModal.jsx';
import CounterConsole from './components/admin/CounterConsole.jsx';
import TerminalsManager from './components/admin/TerminalsManager.jsx';
import RequirementEditor from './components/admin/RequirementEditor.jsx';
import NoticePublisher from './components/admin/NoticePublisher.jsx';
import InquiriesInbox from './components/admin/InquiriesInbox.jsx';
import AuditTrailTable from './components/admin/AuditTrailTable.jsx';
import AnalyticsCharts from './components/admin/AnalyticsCharts.jsx';

export default function App() {
  const { t, L, pick } = useLanguage();
  const { user, department, setDepartment, isAuthenticated } = useAuth();
  const { socket } = useSocketContext();

  // Portal Mode: 'citizen' (/) or 'admin' (/admin)
  const [viewMode, setViewMode] = useState(() =>
    window.location.pathname.startsWith('/admin') ? 'admin' : 'citizen'
  );
  const [activeNav, setActiveNav] = useState('queue');
  const [adminTab, setAdminTab] = useState('dashboard');

  // Selected Citizen Service & Category
  const [service, setService] = useState('citizenship');
  const [category, setCategory] = useState('bydescent');
  const [pulseServing, setPulseServing] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');

  // Shared Backend Data State
  const [departments, setDepartments] = useState({});
  const [requirementsList, setRequirementsList] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [statsData, setStatsData] = useState(null);

  // Toast Notification
  const [toast, setToast] = useState(null);
  const showToast = useCallback((text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3800);
  }, []);

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      setViewMode(window.location.pathname.startsWith('/admin') ? 'admin' : 'citizen');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load Public Data (Departments, Checklists, Announcements, Inquiries)
  const loadPublicData = useCallback(async () => {
    const [deptRes, reqRes, annRes, inqRes] = await Promise.allSettled([
      api.get('/departments'),
      api.get('/requirements'),
      api.get('/announcements'),
      api.get('/queries')
    ]);

    if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value)) {
      const map = {};
      deptRes.value.forEach((d) => {
        map[d.code] = d;
      });
      setDepartments(map);
    }
    if (reqRes.status === 'fulfilled' && Array.isArray(reqRes.value)) {
      setRequirementsList(reqRes.value);
    }
    if (annRes.status === 'fulfilled' && Array.isArray(annRes.value)) {
      setAnnouncements(annRes.value);
    }
    if (inqRes.status === 'fulfilled' && Array.isArray(inqRes.value)) {
      setInquiries(inqRes.value);
    }
  }, []);

  // Load Officer Admin Data (Audit Logs & Analytics)
  const loadAdminData = useCallback(async (deptCode) => {
    const [audRes, stRes] = await Promise.allSettled([
      api.get(`/audit-logs?department=${deptCode}`),
      api.get(`/statistics/analytics?department=${deptCode}`)
    ]);
    if (audRes.status === 'fulfilled' && Array.isArray(audRes.value)) {
      setAuditLogs(audRes.value);
    }
    if (stRes.status === 'fulfilled' && stRes.value) {
      setStatsData(stRes.value);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAdminData(department);
    }
  }, [isAuthenticated, department, loadAdminData]);

  // Real-time Socket.io Listeners
  useEffect(() => {
    if (!socket) return;

    const onTelemetry = (updatedDept) => {
      if (!updatedDept?.code) return;
      setDepartments((prev) => ({ ...prev, [updatedDept.code]: updatedDept }));
    };

    const onTokenCalled = (payload) => {
      if (payload?.department === service) {
        setPulseServing(true);
        setTimeout(() => setPulseServing(false), 1200);
        showToast(
          L(
            `Now Calling Token ${payload.tokenString} at Counter ${payload.counterNumber}`,
            `टोकन ${payload.tokenStringNe || payload.tokenString} काउन्टर ${payload.counterNumber} मा बोलाइँदैछ`
          )
        );
      }
    };

    const onRequirementUpdated = (reqDoc) => {
      if (!reqDoc?.categoryKey) return;
      setRequirementsList((prev) =>
        prev.map((r) => (r.categoryKey === reqDoc.categoryKey ? reqDoc : r))
      );
    };

    const onAnnouncementNew = (ann) => {
      setAnnouncements((prev) => [ann, ...prev]);
    };

    const onAnnouncementDeleted = ({ id }) => {
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
    };

    const onInquiryNew = (inq) => {
      setInquiries((prev) => {
        if (prev.some((i) => i.ticketId === inq.ticketId)) return prev;
        return [inq, ...prev];
      });
    };

    const onInquiryUpdated = (inq) => {
      setInquiries((prev) => prev.map((i) => (i.ticketId === inq.ticketId ? inq : i)));
    };

    const onAuditNew = (log) => {
      setAuditLogs((prev) => [log, ...prev.slice(0, 34)]);
    };

    socket.on('queue:telemetry_updated', onTelemetry);
    socket.on('queue:token_called', onTokenCalled);
    socket.on('requirement:updated', onRequirementUpdated);
    socket.on('announcement:new', onAnnouncementNew);
    socket.on('announcement:deleted', onAnnouncementDeleted);
    socket.on('inquiry:new', onInquiryNew);
    socket.on('inquiry:updated', onInquiryUpdated);
    socket.on('audit:new', onAuditNew);

    return () => {
      socket.off('queue:telemetry_updated', onTelemetry);
      socket.off('queue:token_called', onTokenCalled);
      socket.off('requirement:updated', onRequirementUpdated);
      socket.off('announcement:new', onAnnouncementNew);
      socket.off('announcement:deleted', onAnnouncementDeleted);
      socket.off('inquiry:new', onInquiryNew);
      socket.off('inquiry:updated', onInquiryUpdated);
      socket.off('audit:new', onAuditNew);
    };
  }, [socket, service, L, showToast]);

  // Derived Citizen View Data
  const checklistsMap = {};
  requirementsList.forEach((r) => {
    checklistsMap[r.categoryKey] = r;
  });

  const activeChecklistKey = service === 'nid' ? 'nid' : category;
  const activeChecklist = checklistsMap[activeChecklistKey];
  const activeCitizenDept = departments[service];
  const activeAdminDept = departments[department];

  const activeNoticeMessage = (() => {
    if (activeCitizenDept?.activeNotice && pick(activeCitizenDept.activeNotice)) {
      return pick(activeCitizenDept.activeNotice);
    }
    const matchingAnn = announcements.find(
      (a) => a.isActive && (a.targetDepartment === service || a.targetDepartment === 'all')
    );
    if (matchingAnn) {
      return pick(matchingAnn.body) || pick(matchingAnn.title);
    }
    return service === 'nid'
      ? L(
          'NID enrolment desks close at 3:00 PM — please arrive early.',
          'एनआईडी दर्ता डेस्क दिउँसो ३:०० बजे बन्द हुन्छ — चाँडै आउनुहोस्।'
        )
      : L(
          'High visitor volume expected after SEE examination results.',
          'एसईई परीक्षाको नतिजा पछि उच्च आगन्तुक चाप अपेक्षित।'
        );
  })();

  const pendingInquiriesCount = inquiries.filter(
    (q) => q.departmentCode === department && q.status === 'PENDING'
  ).length;

  return (
    <div className="min-h-dvh flex flex-col bg-base-200 text-base-content">
      {/* Floating Toast Alert */}
      {toast && (
        <div className="toast toast-top toast-end z-50 mt-20">
          <div
            role="alert"
            className={`alert ${
              toast.type === 'error'
                ? 'alert-error'
                : toast.type === 'info'
                ? 'alert-info'
                : 'alert-success'
            } text-white rounded-xl shadow-lg py-3 px-4 text-xs sm:text-sm font-bold`}
          >
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Top Bilingual Government Header */}
      <Header
        viewMode={viewMode}
        setViewMode={setViewMode}
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        adminTab={adminTab}
        setAdminTab={setAdminTab}
      />

      {/* ==================== CITIZEN PORTAL VIEW ==================== */}
      {viewMode === 'citizen' ? (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-7">
          {/* Welcome Intro Banner */}
          <section className="bg-base-100 border border-base-300 rounded-2xl shadow-xs p-4 sm:p-6">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 sm:gap-5">
              {/* Left: Icon Badge + Title & Subtitle */}
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="size-11 sm:size-12 rounded-2xl bg-[#0b1f45] text-sky-300 flex items-center justify-center shrink-0 shadow-xs">
                  <Landmark className="size-5 sm:size-6" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-base sm:text-xl font-extrabold text-base-content leading-snug text-balance">
                    {t('Citizen e-Queue & Real-Time Counter Tracking')}
                  </h2>
                  <p className="text-xs sm:text-sm text-base-content/70 leading-relaxed text-pretty">
                    {t('Check requirements, live queue status and crowd levels before visiting the office.')}
                  </p>
                </div>
              </div>

              {/* Right: 3 Status Pills (2+1 Grid on Mobile, Single Line on Tablet/Desktop) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:flex xl:items-center gap-2 sm:gap-2.5 pt-3.5 xl:pt-0 border-t xl:border-t-0 border-base-200 shrink-0 text-xs font-semibold">
                <div className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2.5 rounded-xl bg-base-200/70 border border-base-300 text-base-content whitespace-nowrap">
                  <Clock className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{t('10:00 AM – 5:00 PM')}</span>
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2.5 rounded-xl bg-base-200/70 border border-base-300 text-base-content whitespace-nowrap">
                  <MapPin className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{t('Babarmahal, Kathmandu')}</span>
                </div>

                <div className="col-span-2 sm:col-span-1 flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                  <span className="relative flex size-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
                  </span>
                  <span>{t('MIS Live Feed Connected')}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Service & Category Selector Row */}
          <div className="relative z-20 bg-base-100 border border-base-300 rounded-2xl shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
            <ServiceSelector service={service} setService={setService} />
            <CategorySelector
              service={service}
              category={category}
              setCategory={setCategory}
              checklists={checklistsMap}
            />
          </div>

          {/* Live Queue Card + Urgent Notice Bar */}
          <LiveQueueCard
            service={service}
            activeDept={activeCitizenDept}
            activeChecklist={activeChecklist}
            pulseServing={pulseServing}
            noticeMessage={activeNoticeMessage}
          />

          {/* Dynamic Document Checklist */}
          <DocumentChecklist
            activeChecklist={activeChecklist}
            activeChecklistKey={activeChecklistKey}
            onDownloadToast={showToast}
          />

          {/* Citizen Grievance & Query Form */}
          <PublicInquiryForm
            service={service}
            activeChecklistKey={activeChecklistKey}
            inquiries={inquiries}
            setInquiries={setInquiries}
            onSubmittedToast={showToast}
          />

          {/* 4-Card Office Information Grid */}
          <div id="officeCard" className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
            <div className="bg-[#0b1f45] text-white px-5 py-3.5 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
              <Landmark className="size-4 text-sky-300" />
              <span>{t('Office Information')}</span>
            </div>
            <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 text-xs sm:text-sm">
              <div className="p-4 rounded-2xl bg-base-200/60 border border-base-300 flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <MapPin className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Office Location')}
                  </div>
                  <div className="font-bold text-base">{t('Babarmahal, Kathmandu')}</div>
                  <div className="text-xs text-base-content/70">{t('Bagmati Province, Nepal')}</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/60 border border-base-300 flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Clock className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Office Hours')}
                  </div>
                  <div className="font-bold text-base tabular-nums">{t('09:00 AM – 5:00 PM')}</div>
                  <div className="text-xs text-base-content/70">{t('Sunday to Friday (Fri: 3 PM)')}</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/60 border border-base-300 flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <PhoneCall className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Enquiry Helpline')}
                  </div>
                  <div className="font-bold text-base tabular-nums">{t('01-5971880 / 4262447')}</div>
                  <div className="text-xs text-base-content/70">{t('Direct Record Assistance')}</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-base-200/60 border border-base-300 flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <DoorOpen className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Service Counters')}
                  </div>
                  <div className="font-bold text-base">{t('Room 102 & 104')}</div>
                  <div className="text-xs text-base-content/70">{t('Citizenship & NID Desks')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 24/7 AI Chatbot Modal */}
          <AIChatbotModal
            service={service}
            activeDept={activeCitizenDept}
            checklists={checklistsMap}
            activeChecklistKey={activeChecklistKey}
            setInquiries={setInquiries}
            externalVoiceMessage={voiceMessage}
          />
        </main>
      ) : (
        /* ==================== ADMIN WORKSTATION VIEW ==================== */
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {!isAuthenticated ? (
            <AdminLoginModal onLoginSuccess={() => loadAdminData(department)} />
          ) : (
            <div className="space-y-5">
              {/* Officer Workstation Strip */}
              <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="size-12 rounded-full bg-base-200 border border-base-300 p-1.5 shrink-0">
                    <img src={NEPAL_EMBLEM_URL} alt="Emblem" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm sm:text-base font-extrabold">
                        {user?.name?.en || 'Khimraj Bhusal'}
                      </strong>
                      <span className="badge badge-sm badge-primary font-semibold py-2.5 px-3">
                        {L('Information Officer · Section Officer', 'सूचना अधिकृत · शाखा अधिकृत')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-base-content/70">
                      <span>Emp ID: DAO-KTM-2081/042</span>
                      <span>•</span>
                      <span>
                        {department === 'nid'
                          ? L('Room 104 · Counter 4', 'कोठा १०४ · काउन्टर ४')
                          : L('Room 102 · Counter 1', 'कोठा १०२ · काउन्टर १')}
                      </span>
                      <span>•</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                        <ShieldCheck className="size-3.5" />
                        <span>{L('Online (Active Duty)', 'ड्यूटीमा सक्रिय')}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Division Switcher & Test Chime */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="join">
                    <button
                      type="button"
                      onClick={() => setDepartment('citizenship')}
                      className={`btn btn-sm join-item rounded-l-xl font-bold ${
                        department === 'citizenship' ? 'btn-primary' : 'btn-outline border-base-300'
                      }`}
                    >
                      {L('Citizenship Division', 'नागरिकता फाँट')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDepartment('nid')}
                      className={`btn btn-sm join-item rounded-r-xl font-bold ${
                        department === 'nid' ? 'btn-primary' : 'btn-outline border-base-300'
                      }`}
                    >
                      {L('National ID (NID)', 'राष्ट्रिय परिचयपत्र')}
                    </button>
                  </div>
                  <AudioChime />
                </div>
              </div>

              {/* 2-Column Admin Workstation Layout (Sidebar + Main Tab Content) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Sidebar Navigation */}
                <aside className="lg:col-span-3 card bg-base-100 border border-base-300 rounded-2xl shadow-xs p-3.5">
                  <div className="text-xs font-bold uppercase text-base-content/60 px-2.5 pb-2.5 border-b border-base-300">
                    {t('Workstation Console')}
                  </div>
                  <ul className="menu menu-sm w-full p-0 mt-2.5 space-y-1">
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('dashboard')}
                        className={`flex items-center gap-2.5 rounded-xl font-semibold py-2.5 px-3 ${
                          adminTab === 'dashboard' ? 'bg-primary text-primary-content font-bold' : ''
                        }`}
                      >
                        <Monitor className="size-4" />
                        <span>{t('Live Queue & Counter')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('queue')}
                        className={`flex items-center gap-2.5 rounded-xl font-semibold py-2.5 px-3 ${
                          adminTab === 'queue' ? 'bg-primary text-primary-content font-bold' : ''
                        }`}
                      >
                        <Server className="size-4" />
                        <span>{t('Counter Terminals')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('requirements')}
                        className={`flex items-center gap-2.5 rounded-xl font-semibold py-2.5 px-3 ${
                          adminTab === 'requirements' ? 'bg-primary text-primary-content font-bold' : ''
                        }`}
                      >
                        <FileCheck2 className="size-4" />
                        <span>{t('Citizen Charter')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('announcements')}
                        className={`flex items-center gap-2.5 rounded-xl font-semibold py-2.5 px-3 ${
                          adminTab === 'announcements' ? 'bg-primary text-primary-content font-bold' : ''
                        }`}
                      >
                        <Megaphone className="size-4" />
                        <span>{t('Circulars & Notices')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('queries')}
                        className={`flex items-center justify-between rounded-xl font-semibold py-2.5 px-3 ${
                          adminTab === 'queries' ? 'bg-primary text-primary-content font-bold' : ''
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquare className="size-4" />
                          <span>{t('Citizen Queries')}</span>
                        </span>
                        {pendingInquiriesCount > 0 && (
                          <span className="badge badge-xs badge-warning text-amber-950 font-bold tabular-nums">
                            {pendingInquiriesCount}
                          </span>
                        )}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('statistics')}
                        className={`flex items-center gap-2.5 rounded-xl font-semibold py-2.5 px-3 ${
                          adminTab === 'statistics' ? 'bg-primary text-primary-content font-bold' : ''
                        }`}
                      >
                        <BarChart3 className="size-4" />
                        <span>{t('Statistics & Reports')}</span>
                      </button>
                    </li>
                  </ul>
                </aside>

                {/* Right Dynamic Admin Content Area */}
                <section className="lg:col-span-9 space-y-5">
                  {adminTab === 'dashboard' && (
                    <>
                      <CounterConsole
                        department={department}
                        activeDeptData={activeAdminDept}
                        onQueueUpdated={(q) =>
                          setDepartments((prev) => ({ ...prev, [department]: q }))
                        }
                        showToast={showToast}
                      />
                      <AuditTrailTable
                        department={department}
                        auditLogs={auditLogs.filter((l) => l.departmentCode === department)}
                      />
                    </>
                  )}

                  {adminTab === 'queue' && (
                    <TerminalsManager
                      department={department}
                      activeDeptData={activeAdminDept}
                      onQueueUpdated={(q) =>
                        setDepartments((prev) => ({ ...prev, [department]: q }))
                      }
                      showToast={showToast}
                    />
                  )}

                  {adminTab === 'requirements' && (
                    <RequirementEditor
                      department={department}
                      requirements={requirementsList}
                      setRequirements={setRequirementsList}
                      showToast={showToast}
                    />
                  )}

                  {adminTab === 'announcements' && (
                    <NoticePublisher
                      department={department}
                      announcements={announcements}
                      setAnnouncements={setAnnouncements}
                      showToast={showToast}
                    />
                  )}

                  {adminTab === 'queries' && (
                    <InquiriesInbox
                      inquiries={inquiries.filter((q) => q.departmentCode === department)}
                      setInquiries={setInquiries}
                      showToast={showToast}
                    />
                  )}

                  {adminTab === 'statistics' && (
                    <AnalyticsCharts
                      department={department}
                      statsData={statsData}
                      activeDeptData={activeAdminDept}
                      auditLogs={auditLogs.filter((l) => l.departmentCode === department)}
                    />
                  )}
                </section>
              </div>
            </div>
          )}
        </main>
      )}

      {/* Official Government Footer (No red top border, no Admin Console button) */}
      <footer id="footerFull" className="bg-[#0b1f45] text-slate-200 border-t border-white/10 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm mb-3">
              {L('Office Contact & Address', 'कार्यालय सम्पर्क तथा ठेगाना')}
            </h4>
            <p className="font-bold text-white">{t('District Administration Office, Kathmandu')}</p>
            <p className="flex items-center gap-2 text-slate-300">
              <MapPin className="size-3.5 text-sky-300 shrink-0" />
              <span>{t('Babarmahal, Kathmandu')}</span>
            </p>
            <p className="flex items-center gap-2 text-slate-300 tabular-nums">
              <Phone className="size-3.5 text-sky-300 shrink-0" />
              <span>+977-1-4262447, 4262448</span>
            </p>
            <p className="flex items-center gap-2 text-slate-300">
              <Mail className="size-3.5 text-sky-300 shrink-0" />
              <span>daokathmandu@moha.gov.np</span>
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-white text-sm mb-3">
              {L('Administrative Divisions', 'मुख्य प्रशासनिक शाखाहरू')}
            </h4>
            <p className="flex items-center gap-1.5 text-slate-300">
              <ChevronRight className="size-3.5 text-sky-300 shrink-0" />
              <span>{L('Citizenship & Minor Identity Division', 'नागरिकता तथा नाबालक परिचयपत्र फाँट')}</span>
            </p>
            <p className="flex items-center gap-1.5 text-slate-300">
              <ChevronRight className="size-3.5 text-sky-300 shrink-0" />
              <span>{L('National Identity Card & Biometrics', 'राष्ट्रिय परिचयपत्र तथा बायोमेट्रिक')}</span>
            </p>
            <p className="flex items-center gap-1.5 text-slate-300">
              <ChevronRight className="size-3.5 text-sky-300 shrink-0" />
              <span>{L('Passport Verification & Forwarding', 'राहदानी रुजु तथा सिफारिस')}</span>
            </p>
            <p className="flex items-center gap-1.5 text-slate-300">
              <ChevronRight className="size-3.5 text-sky-300 shrink-0" />
              <span>{L('Public Security & Administration', 'शान्ति सुरक्षा तथा प्रशासन')}</span>
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm mb-3">
              {L('Government Portals', 'महत्त्वपूर्ण सरकारी पोर्टलहरू')}
            </h4>
            <p>
              <a
                href="https://moha.gov.np"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white hover:underline"
              >
                <ExternalLink className="size-3.5 text-sky-300 shrink-0" />
                <span>Ministry of Home Affairs (moha.gov.np)</span>
              </a>
            </p>
            <p>
              <a
                href="https://donidcr.gov.np"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white hover:underline"
              >
                <ExternalLink className="size-3.5 text-sky-300 shrink-0" />
                <span>Department of National ID (donidcr.gov.np)</span>
              </a>
            </p>
            <p>
              <a
                href="https://opmcm.gov.np"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white hover:underline"
              >
                <ExternalLink className="size-3.5 text-sky-300 shrink-0" />
                <span>Office of the Prime Minister (opmcm.gov.np)</span>
              </a>
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-white text-sm mb-3">
              {L('Right to Information (RTI)', 'सूचनाको हक (RTI)')}
            </h4>
            <p className="text-slate-300">
              <strong className="text-white">{t('Information Officer')}:</strong> Khimraj Bhusal
            </p>
            <p className="text-slate-300">Section Officer · Room 102</p>
            <p className="text-slate-300 tabular-nums">Phone: +977-1-4262447 Ext. 104</p>
          </div>
        </div>

        <div className="bg-[#071530] py-3.5 px-4 text-center text-[11px] text-slate-400">
          © {t('District Administration Office, Kathmandu')} · {t('Government of Nepal · Ministry of Home Affairs')}
        </div>
      </footer>

      {/* Floating WCAG 2.1 AA Accessibility Drawer */}
      <A11yDrawer onVoiceQuery={(spoken) => setVoiceMessage(spoken)} />
    </div>
  );
}
