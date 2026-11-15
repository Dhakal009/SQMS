import React, { useEffect, useState } from 'react';
import {
  Home,
  Ticket,
  Landmark,
  ScrollText,
  BellRing,
  FileDown,
  MessageSquareText,
  Headset,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  BarChart3,
  Monitor
} from 'lucide-react';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const CITIZEN_NAV = [
  { key: 'home', target: 'siteHeader', label: 'Home', icon: Home },
  { key: 'queue', target: 'queueCard', label: 'Queue Status', icon: Ticket },
  { key: 'intro', target: 'officeCard', label: 'Introduction of Office', icon: Landmark },
  { key: 'charter', target: 'checklistCard', label: 'Citizen Charter', icon: ScrollText },
  { key: 'notices', target: 'noticeBar', label: 'Notices & Circulars', icon: BellRing },
  { key: 'downloads', target: 'checklistCard', label: 'Downloads', icon: FileDown },
  { key: 'grievance', target: 'queryCard', label: 'Citizen Grievance', icon: MessageSquareText },
  { key: 'contact', target: 'footerFull', label: 'Contact Office', icon: Headset }
];

const ADMIN_NAV = [
  { key: 'dashboard', label: 'Home', icon: Home },
  { key: 'queue', label: 'Counter Terminals', icon: Monitor },
  { key: 'requirements', label: 'Citizen Charter', icon: ScrollText },
  { key: 'announcements', label: 'Notices & Circulars', icon: BellRing },
  { key: 'queries', label: 'Citizen Grievance', icon: MessageSquareText },
  { key: 'statistics', label: 'Statistics & Reports', icon: BarChart3 }
];

/* Desktop nav item: <a> or <button> (original underline style) */
function NavItem({ as: Tag = 'button', active, icon: Icon, label, className = '', ...rest }) {
  return (
    <Tag
      {...(Tag === 'button' ? { type: 'button' } : {})}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:bg-white/10 ${
        active
          ? 'border-sky-400 text-white font-semibold bg-white/10'
          : 'border-transparent text-slate-200 hover:text-white hover:bg-white/5'
      } ${className}`}
      {...rest}
    >
      <Icon className="size-3.5 opacity-80" strokeWidth={2} />
      <span>{label}</span>
    </Tag>
  );
}

/* Mobile nav row (original style) */
function MobileItem({ as: Tag = 'button', active, icon: Icon, label, className = '', ...rest }) {
  return (
    <Tag
      {...(Tag === 'button' ? { type: 'button' } : {})}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2.5 py-2.5 px-3 rounded-lg text-left cursor-pointer transition-colors duration-150 ${
        active ? 'bg-white/10 text-white font-semibold' : 'text-slate-100 hover:bg-white/10'
      } ${className}`}
      {...rest}
    >
      <Icon className="size-4 opacity-80" strokeWidth={2} />
      <span>{label}</span>
    </Tag>
  );
}

export default function Header({
  viewMode,
  setViewMode,
  activeNav,
  setActiveNav,
  adminTab,
  setAdminTab
}) {
  const { t, L } = useLanguage();
  const { isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdminView = viewMode === 'admin';

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const scrollToSection = (e, key, targetId) => {
    e.preventDefault();
    setMobileOpen(false);
    setActiveNav(key);
    if (isAdminView) {
      setViewMode('citizen');
      window.history.pushState({}, '', '/');
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const switchPortal = (mode) => {
    setMobileOpen(false);
    setViewMode(mode);
    window.history.pushState({}, '', mode === 'admin' ? '/admin' : '/');
  };

  const selectAdminTab = (key) => {
    setAdminTab(key);
    setMobileOpen(false);
  };

  return (
    <header
      id="siteHeader"
      className="sticky top-0 z-40 shadow-sm"
    >
      {/* ---------------- Masthead ---------------- */}
      <div className="bg-[#0b1f45] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2.5 sm:gap-4">
          {/* Emblem + office */}
          <div className="order-1 flex flex-1 items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="size-11 sm:size-14 rounded-full bg-white p-1.5 shrink-0 grid place-items-center ring-2 ring-white/20 shadow-md">
              <img
                src={NEPAL_EMBLEM_URL}
                alt="Government of Nepal Emblem"
                className="w-full h-full object-contain"
              />
            </div>

            <span aria-hidden="true" className="hidden sm:block h-10 w-px bg-white/15" />

            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-xs text-slate-300 font-medium leading-tight sm:truncate">
                {t('Government of Nepal · Ministry of Home Affairs')}
              </div>
              <h1 className="m-0 mt-0.5 text-[15px] sm:text-lg font-bold leading-snug sm:truncate">
                {t('District Administration Office, Kathmandu')}
              </h1>
              <div className="hidden sm:block text-xs text-sky-300 font-medium truncate">
                {isAdminView
                  ? t('Smart Queue Management System (e-Queue MIS)')
                  : t('Smart Queue Management System (e-Queue Citizen Portal)')}
              </div>
            </div>
          </div>

          {/* Live status (desktop) */}
          <div className="order-2 hidden lg:flex items-center">
            <div className="inline-flex items-center gap-2.5 h-9 px-4 rounded-full bg-white/[0.08] border border-white/15 text-xs font-semibold text-slate-100">
              <span className="status status-success status-xs"></span>
              <span>
                {isAdminView
                  ? t('e-Queue MIS · Active')
                  : t('e-Queue MIS · Public Live Portal')}
              </span>
            </div>
          </div>

          {/* Menu button: top-right on mobile, last on tablet */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={L('Toggle menu', 'मेनु खोल्नुहोस् / बन्द गर्नुहोस्')}
            aria-expanded={mobileOpen}
            aria-controls="mobileNav"
            className="order-2 sm:order-4 md:hidden grid place-items-center size-10 shrink-0 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>

          {/* Controls: second row on mobile (system name + toggles) */}
          <div className="order-3 basis-full sm:basis-auto flex items-center justify-between sm:justify-end gap-3 sm:gap-2 pt-2.5 sm:pt-0 border-t border-white/10 sm:border-0 shrink-0">
            <div className="sm:hidden flex items-start gap-2 min-w-0 text-[11px] leading-snug text-sky-300 font-medium">
              <span className="status status-success status-xs mt-[5px] shrink-0"></span>
              <span className="min-w-0">
                {isAdminView
                  ? t('Smart Queue Management System (e-Queue MIS)')
                  : t('Smart Queue Management System (e-Queue Citizen Portal)')}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.06] border border-white/10">
                <LanguageToggle />
                <ThemeToggle />
              </div>

              {isAdminView && (
                <>
                  <button
                    type="button"
                    onClick={() => switchPortal('citizen')}
                    className="hidden sm:inline-flex items-center gap-2 h-9 px-3.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[13px] font-semibold text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <ArrowLeft className="size-4" />
                    <span>{L('Citizen Portal', 'नागरिक पोर्टल')}</span>
                  </button>

                  {isAuthenticated && (
                    <button
                      type="button"
                      onClick={logout}
                      aria-label={t('Log Out')}
                      className="inline-flex items-center justify-center gap-2 h-9 min-w-9 px-2.5 sm:px-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-[13px] font-semibold text-white shadow-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                    >
                      <LogOut className="size-4" />
                      <span className="hidden sm:inline">{t('Log Out')}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- Secondary navigation ---------------- */}
      <nav
        aria-label={L('Main navigation', 'मुख्य नेभिगेसन')}
        className="bg-[#132a5c] text-slate-100 text-xs font-medium border-b border-white/10"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 hidden md:flex items-center gap-1 overflow-x-auto">
          {!isAdminView ? (
            CITIZEN_NAV.map((item) => (
              <NavItem
                key={item.key}
                as="a"
                href={`#${item.target}`}
                onClick={(e) => scrollToSection(e, item.key, item.target)}
                active={activeNav === item.key}
                icon={item.icon}
                label={t(item.label)}
              />
            ))
          ) : (
            <>
              {ADMIN_NAV.map((item) => (
                <NavItem
                  key={item.key}
                  onClick={() => setAdminTab(item.key)}
                  active={adminTab === item.key}
                  icon={item.icon}
                  label={t(item.label)}
                />
              ))}
              <NavItem
                onClick={() => switchPortal('citizen')}
                active={false}
                icon={ArrowLeft}
                label={t('Public Citizen Portal')}
                className="ml-auto"
              />
            </>
          )}
        </div>

        {/* Mobile dropdown */}
        {mobileOpen && (
          <div id="mobileNav" className="md:hidden bg-[#0f224a] border-t border-white/10">
            <div className="px-3 py-3 flex flex-col gap-0.5">
              {!isAdminView ? (
                CITIZEN_NAV.map((item) => (
                  <MobileItem
                    key={item.key}
                    as="a"
                    href={`#${item.target}`}
                    onClick={(e) => scrollToSection(e, item.key, item.target)}
                    active={activeNav === item.key}
                    icon={item.icon}
                    label={t(item.label)}
                  />
                ))
              ) : (
                <>
                  {ADMIN_NAV.map((item) => (
                    <MobileItem
                      key={item.key}
                      onClick={() => selectAdminTab(item.key)}
                      active={adminTab === item.key}
                      icon={item.icon}
                      label={t(item.label)}
                    />
                  ))}
                  <div className="my-1.5 h-px bg-white/10" />
                  <MobileItem
                    onClick={() => switchPortal('citizen')}
                    active={false}
                    icon={ArrowLeft}
                    label={t('Public Citizen Portal')}
                  />
                </>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}