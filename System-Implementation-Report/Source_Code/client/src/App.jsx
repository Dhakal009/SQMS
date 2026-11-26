import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Info,
  X
} from 'lucide-react';
import { api } from './services/api.js';
import { OFFICE_INFO } from './assets/officeInfo.js';
import { useLanguage } from './context/LanguageContext.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { useSocketContext } from './context/SocketContext.jsx';

// Common Components
import Header from './components/common/Header.jsx';
import A11yDrawer from './components/common/A11yDrawer.jsx';
import { playCallingChime } from './components/common/AudioChime.jsx';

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
  const { t, L, pick, timeAgo } = useLanguage();
  const { department, isAuthenticated } = useAuth();
  const { socket, connected } = useSocketContext();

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
  const [publicInquiries, setPublicInquiries] = useState([]);
  const [adminInquiries, setAdminInquiries] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [statsData, setStatsData] = useState(null);
  const [publicLoading, setPublicLoading] = useState(true);
  const [publicError, setPublicError] = useState('');

  // Toast Notification
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const showToast = useCallback((text, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3800);
  }, []);

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      setViewMode(window.location.pathname.startsWith('/admin') ? 'admin' : 'citizen');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load Public Data (Departments, Checklists, Announcements, Sanitized Public Inquiries)
  const loadPublicData = useCallback(async () => {
    setPublicLoading(true);
    const [deptRes, reqRes, annRes, inqRes] = await Promise.allSettled([
      api.get('/departments'),
      api.get('/requirements'),
      api.get('/announcements'),
      api.get('/queries/public')
    ]);

    if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value)) {
      const map = {};
      deptRes.value.forEach((d) => {
        map[d.code] = d;
      });
      setDepartments(map);
      setPublicError('');
    } else if (deptRes.status === 'rejected') {
      setPublicError(deptRes.reason?.message || 'Connection failed');
    }
    if (reqRes.status === 'fulfilled' && Array.isArray(reqRes.value)) {
      setRequirementsList(reqRes.value);
    }
    if (annRes.status === 'fulfilled' && Array.isArray(annRes.value)) {
      setAnnouncements(annRes.value);
    }
    if (inqRes.status === 'fulfilled' && Array.isArray(inqRes.value)) {
      setPublicInquiries(inqRes.value);
    }
    setPublicLoading(false);
  }, []);

  // Load Officer Admin Data (Audit Logs, Analytics & Full Inquiries Inbox)
  const loadAdminData = useCallback(async (deptCode) => {
    const [audRes, stRes, inqRes] = await Promise.allSettled([
      api.get(`/audit-logs?department=${deptCode}`),
      api.get(`/statistics/analytics?department=${deptCode}`),
      api.get(`/queries?department=${deptCode}`)
    ]);
    if (audRes.status === 'fulfilled' && Array.isArray(audRes.value)) {
      setAuditLogs(audRes.value);
    }
    if (stRes.status === 'fulfilled' && stRes.value) {
      setStatsData(stRes.value);
    }
    if (inqRes.status === 'fulfilled' && Array.isArray(inqRes.value)) {
      setAdminInquiries(inqRes.value);
    }
  }, []);

  const refreshStats = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await api.get(`/statistics/analytics?department=${department}`);
      if (data) setStatsData(data);
    } catch {
      // Ignore transient refresh errors
    }
  }, [isAuthenticated, department]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAdminData(department);
    } else {
      setAuditLogs([]);
      setStatsData(null);
      setAdminInquiries([]);
    }
  }, [isAuthenticated, department, loadAdminData]);

  // Real-time Socket.io Listeners
  useEffect(() => {
    if (!socket) return;

    const onTelemetry = (updatedDept) => {
      if (!updatedDept?.code) return;
      setDepartments((prev) => ({ ...prev, [updatedDept.code]: updatedDept }));
      if (isAuthenticated && updatedDept.code === department) {
        refreshStats();
      }
    };

    const onTokenCalled = (payload) => {
      if (payload?.department) {
        setDepartments((prev) => {
          const existing = prev[payload.department];
          if (!existing) return prev;
          return {
            ...prev,
            [payload.department]: {
              ...existing,
              lastCalledCounter: payload.counterNumber ?? existing.lastCalledCounter,
              lastCalledRoom: payload.roomNumber ?? existing.lastCalledRoom
            }
          };
        });
      }
      if (payload?.department === service) {
        if (viewMode === 'citizen') {
          playCallingChime();
        }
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
      setAnnouncements((prev) => {
        if (prev.some((a) => a._id === ann._id)) return prev;
        return [ann, ...prev];
      });
    };

    const onAnnouncementDeleted = ({ id }) => {
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
    };

    const onInquiryNew = (inq) => {
      if (!inq?.ticketId) return;
      if (inq.channel === 'public_form') {
        setPublicInquiries((prev) => {
          if (prev.some((i) => i.ticketId === inq.ticketId)) return prev;
          return [inq, ...prev];
        });
      }
      if (isAuthenticated) {
        setAdminInquiries((prev) => {
          if (prev.some((i) => i.ticketId === inq.ticketId)) return prev;
          return [inq, ...prev];
        });
      }
    };

    const onInquiryUpdated = (inq) => {
      if (!inq?.ticketId) return;
      if (inq.channel === 'public_form') {
        setPublicInquiries((prev) => prev.map((i) => (i.ticketId === inq.ticketId ? inq : i)));
      }
      if (isAuthenticated) {
        setAdminInquiries((prev) => prev.map((i) => (i.ticketId === inq.ticketId ? inq : i)));
      }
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
  }, [socket, service, viewMode, isAuthenticated, department, refreshStats, L, showToast]);

  // Derived Citizen View Data
  const checklistsMap = {};
  requirementsList.forEach((r) => {
    checklistsMap[r.categoryKey] = r;
  });

  const activeChecklistKey = service === 'nid' ? 'nid' : category;
  const activeChecklist = checklistsMap[activeChecklistKey];
  const activeCitizenDept = departments[service];
  const activeAdminDept = departments[department];

  const activeNoticeMessage = activeCitizenDept?.activeNotice
    ? pick(activeCitizenDept.activeNotice).trim()
    : '';

  const visibleAnnouncements = announcements.filter(
    (a) => a.isActive && (a.targetDepartment === service || a.targetDepartment === 'all')
  );

  const pendingInquiriesCount = adminInquiries.filter(
    (q) => q.departmentCode === department && q.status === 'PENDING'
  ).length;

  return (
    <div className="min-h-dvh flex flex-col bg-base-200 text-base-content">
      {/* Floating Toast Alert */}
      {toast && (
        <div className="fixed top-[5.5rem] right-4 sm:right-6 z-50 pointer-events-none w-[calc(100vw-2rem)] sm:w-96">
          <div
            key={toast.id}
            role="alert"
            className="pointer-events-auto animate-toast-in relative overflow-hidden bg-base-100/95 backdrop-blur-md border border-base-300/90 shadow-2xl shadow-base-content/15 rounded-2xl p-4 flex items-start gap-3.5"
          >
            <span
              className={`size-9 rounded-xl shrink-0 grid place-items-center mt-0.5 ${
                toast.type === 'error'
                  ? 'bg-red-500/15 text-red-600 dark:text-red-400 ring-1 ring-red-500/20'
                  : toast.type === 'info'
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 ring-1 ring-sky-500/20'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="size-4.5" />
              ) : toast.type === 'info' ? (
                <Info className="size-4.5" />
              ) : (
                <CheckCircle2 className="size-4.5" />
              )}
            </span>

            <div className="flex-1 min-w-0 space-y-0.5">
              <div
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  toast.type === 'error'
                    ? 'text-red-600 dark:text-red-400'
                    : toast.type === 'info'
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {toast.type === 'error'
                  ? L('Action Failed', 'कार्य असफल भयो')
                  : toast.type === 'info'
                  ? L('Queue Notice', 'लाइन सूचना')
                  : L('Action Completed', 'कार्य सम्पन्न')}
              </div>
              <p className="text-xs sm:text-[13px] font-medium text-base-content leading-relaxed break-words">
                {toast.text}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="size-7 rounded-lg grid place-items-center text-base-content/40 hover:text-base-content hover:bg-base-200 transition-colors shrink-0 -mr-1 -mt-0.5 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>

            <span
              className={`animate-toast-progress absolute bottom-0 left-0 right-0 h-[3px] ${
                toast.type === 'error'
                  ? 'bg-red-500'
                  : toast.type === 'info'
                  ? 'bg-sky-500'
                  : 'bg-emerald-500'
              }`}
            />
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
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-8 sm:pt-9 sm:pb-10 space-y-6">
          {/* Welcome Intro Banner */}
          <section className="animate-fade-up stagger-1 bg-base-100 border border-base-300/80 rounded-2xl shadow-xs p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                <div className="size-11 sm:size-12 rounded-2xl bg-primary/8 ring-1 ring-primary/15 text-primary flex items-center justify-center shrink-0">
                  <Landmark className="size-5 sm:size-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-base-content leading-snug text-balance">
                    {t('Citizen e-Queue & Real-Time Counter Tracking')}
                  </h2>
                  <p className="text-xs sm:text-sm text-base-content/65 leading-relaxed text-pretty">
                    {t('Check requirements, live queue status and crowd levels before visiting the office.')}
                  </p>
                </div>
              </div>
              <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-base-300/80 bg-base-200/40 text-xs font-medium text-base-content/70 shrink-0">
                <span
                  className={`size-2 rounded-full ${
                    connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                <span>
                  {connected
                    ? L('Live Sync Active', 'प्रत्यक्ष जडान सक्रिय')
                    : t('Reconnecting…')}
                </span>
              </div>
            </div>
          </section>

          {/* Service & Category Selector Row */}
          <div className="animate-fade-up stagger-2 relative z-20 bg-base-100 border border-base-300/80 rounded-2xl shadow-xs p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
            <ServiceSelector service={service} setService={setService} />
            <CategorySelector
              service={service}
              category={category}
              setCategory={setCategory}
              checklists={checklistsMap}
            />
          </div>

          {/* Live Queue Card + Urgent Notice Bar */}
          <div className="animate-fade-up stagger-3">
            <LiveQueueCard
              service={service}
              activeDept={activeCitizenDept}
              activeChecklist={activeChecklist}
              pulseServing={pulseServing}
              noticeMessage={activeNoticeMessage}
              loading={publicLoading}
              error={publicError}
            />
          </div>

          {/* Official Notices & Circulars */}
          <div className="animate-fade-up stagger-4 card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="bg-base-100 text-base-content border-b border-base-300/80 px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
                <Megaphone className="size-4 text-primary shrink-0" />
                <span>{t('Official Notices & Circulars')}</span>
              </div>
              <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2 px-2.5 font-semibold tabular-nums">
                {visibleAnnouncements.length}
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              {visibleAnnouncements.length === 0 ? (
                <div className="text-center py-5 text-xs sm:text-sm text-base-content/55 border border-dashed border-base-300 rounded-xl">
                  {L(
                    'No active official circulars for this division at the moment.',
                    'यस सेवा शाखाका लागि हाल कुनै सक्रिय आधिकारिक परिपत्र छैन।'
                  )}
                </div>
              ) : (
                visibleAnnouncements.map((ann) => {
                  const priorityCls =
                    ann.priority === 'CRITICAL'
                      ? 'badge-error text-white'
                      : ann.priority === 'URGENT'
                      ? 'badge-warning text-amber-950'
                      : 'badge-info text-white';
                  return (
                    <div
                      key={ann._id}
                      className="p-4 rounded-xl bg-base-200/40 border border-base-300/80 space-y-1.5 text-xs sm:text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`badge badge-xs font-bold py-2 px-2 ${priorityCls}`}>
                            {ann.priority || 'ROUTINE'}
                          </span>
                          {ann.dispatchNo && (
                            <span className="font-mono text-[11px] text-base-content/60 font-semibold">
                              {ann.dispatchNo}
                            </span>
                          )}
                          <span className="font-bold text-base-content">{pick(ann.title)}</span>
                        </div>
                        <span className="text-[11px] text-base-content/55">
                          {ann.signatoryName || 'DAO Kathmandu'} · {timeAgo(ann.publishedAt || ann.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-base-content/80 leading-relaxed">{pick(ann.body)}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Dynamic Document Checklist */}
          <div className="animate-fade-up stagger-4">
            <DocumentChecklist
              activeChecklist={activeChecklist}
              activeChecklistKey={activeChecklistKey}
              onDownloadToast={showToast}
            />
          </div>

          {/* Citizen Grievance & Query Form */}
          <div className="animate-fade-up stagger-5">
            <PublicInquiryForm
              service={service}
              activeChecklistKey={activeChecklistKey}
              inquiries={publicInquiries}
              setInquiries={setPublicInquiries}
              onSubmittedToast={showToast}
            />
          </div>

          {/* 4-Card Office Information Grid */}
          <div id="officeCard" className="animate-fade-up stagger-6 card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
            <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
              <Landmark className="size-4 text-primary" />
              <span>{t('Office Information')}</span>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 text-xs sm:text-sm">
              <div className="sqms-card-interactive p-4 rounded-2xl bg-base-200/60 border border-base-300 hover:border-primary/30 hover:shadow-md flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <MapPin className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Office Location')}
                  </div>
                  <div className="font-bold text-base">{L(OFFICE_INFO.address.en, OFFICE_INFO.address.ne)}</div>
                  <div className="text-xs text-base-content/70">{L(OFFICE_INFO.address.provinceEn, OFFICE_INFO.address.provinceNe)}</div>
                </div>
              </div>

              <div className="sqms-card-interactive p-4 rounded-2xl bg-base-200/60 border border-base-300 hover:border-primary/30 hover:shadow-md flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Clock className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Office Hours')}
                  </div>
                  <div className="font-bold text-base tabular-nums">{L(OFFICE_INFO.hours.mainEn, OFFICE_INFO.hours.mainNe)}</div>
                  <div className="text-xs text-base-content/70">{L(OFFICE_INFO.hours.subEn, OFFICE_INFO.hours.subNe)}</div>
                </div>
              </div>

              <div className="sqms-card-interactive p-4 rounded-2xl bg-base-200/60 border border-base-300 hover:border-primary/30 hover:shadow-md flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <PhoneCall className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Enquiry Helpline')}
                  </div>
                  <div className="font-bold text-base tabular-nums">{L(OFFICE_INFO.phones.displayEn, OFFICE_INFO.phones.displayNe)}</div>
                  <div className="text-xs text-base-content/70">{t('Direct Record Assistance')}</div>
                </div>
              </div>

              <div className="sqms-card-interactive p-4 rounded-2xl bg-base-200/60 border border-base-300 hover:border-primary/30 hover:shadow-md flex items-start gap-3.5">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <DoorOpen className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold uppercase text-base-content/60">
                    {t('Service Counters')}
                  </div>
                  <div className="font-bold text-base">{L(OFFICE_INFO.rooms.summaryEn, OFFICE_INFO.rooms.summaryNe)}</div>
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
            externalVoiceMessage={voiceMessage}
          />
        </main>
      ) : (
        /* ==================== ADMIN WORKSTATION VIEW ==================== */
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-6 sm:pt-7 sm:pb-8">
          {!isAuthenticated ? (
            <AdminLoginModal onLoginSuccess={() => loadAdminData(department)} />
          ) : (
            <div className="space-y-3.5">
              {/* 2-Column Admin Workstation Layout (Sidebar + Main Tab Content) */}
              <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 items-start">
                {/* Left Sidebar Navigation */}
                <aside className="animate-fade-up stagger-2 card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs p-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/50 px-2.5 pb-2.5 border-b border-base-300/80">
                    {t('Workstation Console')}
                  </div>
                  <ul className="menu menu-sm w-full p-0 mt-2 space-y-1">
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('dashboard')}
                        className={`flex items-center gap-2.5 rounded-xl py-2.5 px-3 transition-all duration-150 ${
                          adminTab === 'dashboard'
                            ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold ring-1 ring-primary/20'
                            : 'text-base-content/75 hover:bg-base-200/60 hover:text-base-content font-medium'
                        }`}
                      >
                        <Monitor className="size-4 shrink-0" />
                        <span>{t('Live Queue & Counter')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('queue')}
                        className={`flex items-center gap-2.5 rounded-xl py-2.5 px-3 transition-all duration-150 ${
                          adminTab === 'queue'
                            ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold ring-1 ring-primary/20'
                            : 'text-base-content/75 hover:bg-base-200/60 hover:text-base-content font-medium'
                        }`}
                      >
                        <Server className="size-4 shrink-0" />
                        <span>{t('Counter Terminals')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('requirements')}
                        className={`flex items-center gap-2.5 rounded-xl py-2.5 px-3 transition-all duration-150 ${
                          adminTab === 'requirements'
                            ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold ring-1 ring-primary/20'
                            : 'text-base-content/75 hover:bg-base-200/60 hover:text-base-content font-medium'
                        }`}
                      >
                        <FileCheck2 className="size-4 shrink-0" />
                        <span>{t('Citizen Charter')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('announcements')}
                        className={`flex items-center gap-2.5 rounded-xl py-2.5 px-3 transition-all duration-150 ${
                          adminTab === 'announcements'
                            ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold ring-1 ring-primary/20'
                            : 'text-base-content/75 hover:bg-base-200/60 hover:text-base-content font-medium'
                        }`}
                      >
                        <Megaphone className="size-4 shrink-0" />
                        <span>{t('Circulars & Notices')}</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('queries')}
                        className={`flex items-center justify-between rounded-xl py-2.5 px-3 transition-all duration-150 ${
                          adminTab === 'queries'
                            ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold ring-1 ring-primary/20'
                            : 'text-base-content/75 hover:bg-base-200/60 hover:text-base-content font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageSquare className="size-4 shrink-0" />
                          <span>{t('Citizen Queries')}</span>
                        </span>
                        {pendingInquiriesCount > 0 && (
                          <span className="badge badge-xs bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-bold tabular-nums">
                            {pendingInquiriesCount}
                          </span>
                        )}
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setAdminTab('statistics')}
                        className={`flex items-center gap-2.5 rounded-xl py-2.5 px-3 transition-all duration-150 ${
                          adminTab === 'statistics'
                            ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold ring-1 ring-primary/20'
                            : 'text-base-content/75 hover:bg-base-200/60 hover:text-base-content font-medium'
                        }`}
                      >
                        <BarChart3 className="size-4 shrink-0" />
                        <span>{t('Statistics & Reports')}</span>
                      </button>
                    </li>
                  </ul>
                </aside>

                {/* Right Dynamic Admin Content Area */}
                <section key={adminTab} className="animate-fade-up min-w-0 space-y-5">
                  {adminTab === 'dashboard' && (
                    <>
                      <CounterConsole
                        department={department}
                        activeDeptData={activeAdminDept}
                        statsData={statsData}
                        onStatsRefresh={refreshStats}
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
                      inquiries={adminInquiries.filter((q) => q.departmentCode === department)}
                      setInquiries={setAdminInquiries}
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
      <footer id="footerFull" className="bg-[#0b1f45] text-slate-200 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm mb-3">
              {L('Office Contact & Address', 'कार्यालय सम्पर्क तथा ठेगाना')}
            </h4>
            <p className="font-bold text-white">{L(OFFICE_INFO.officeName.en, OFFICE_INFO.officeName.ne)}</p>
            <p className="flex items-center gap-2 text-slate-300">
              <MapPin className="size-3.5 text-sky-300 shrink-0" />
              <span>{L(OFFICE_INFO.address.en, OFFICE_INFO.address.ne)}</span>
            </p>
            <p className="flex items-center gap-2 text-slate-300 tabular-nums">
              <Phone className="size-3.5 text-sky-300 shrink-0" />
              <span>{OFFICE_INFO.phones.footer}</span>
            </p>
            <p className="flex items-center gap-2 text-slate-300">
              <Mail className="size-3.5 text-sky-300 shrink-0" />
              <span>{OFFICE_INFO.email}</span>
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
            <p className="text-slate-300 tabular-nums">Phone: {OFFICE_INFO.phones.rtiExt}</p>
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
