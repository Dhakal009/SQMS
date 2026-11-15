import React, { useState } from 'react';
import {
  Home,
  Activity,
  Building2,
  FileCheck2,
  Megaphone,
  Download,
  MessageSquare,
  PhoneCall,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  BarChart3
} from 'lucide-react';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const CITIZEN_NAV = [
  { key: 'home', target: 'siteHeader', label: 'Home', icon: Home },
  { key: 'queue', target: 'queueCard', label: 'Queue Status', icon: Activity },
  { key: 'intro', target: 'officeCard', label: 'Introduction of Office', icon: Building2 },
  { key: 'charter', target: 'checklistCard', label: 'Citizen Charter', icon: FileCheck2 },
  { key: 'notices', target: 'noticeBar', label: 'Notices & Circulars', icon: Megaphone },
  { key: 'downloads', target: 'checklistCard', label: 'Downloads', icon: Download },
  { key: 'grievance', target: 'queryCard', label: 'Citizen Grievance', icon: MessageSquare },
  { key: 'contact', target: 'footerFull', label: 'Contact Office', icon: PhoneCall }
];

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

  return (
    <header id="siteHeader" className="sticky top-0 z-40 shadow-sm">
      {/* Top Government Navy Masthead (No red bottom border) */}
      <div className="bg-[#0b1f45] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          {/* Left: Official Emblem & Office Name */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-11 sm:size-12 rounded-full bg-white p-1.5 shrink-0 flex items-center justify-center shadow-sm">
              <img
                src={NEPAL_EMBLEM_URL}
                alt="Government of Nepal Emblem"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-[11px] sm:text-xs text-slate-300 font-medium truncate">
                {t('Government of Nepal · Ministry of Home Affairs')}
              </div>
              <h1 className="text-sm sm:text-lg font-bold leading-tight truncate text-balance">
                {t('District Administration Office, Kathmandu')}
              </h1>
              <div className="text-[11px] sm:text-xs text-sky-300 font-medium truncate">
                {isAdminView
                  ? t('Smart Queue Management System (e-Queue MIS)')
                  : t('Smart Queue Management System (e-Queue Citizen Portal)')}
              </div>
            </div>
          </div>

          {/* Center: Live Portal Status Pill */}
          <div className="hidden lg:flex items-center">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-slate-100">
              <span className="inline-grid *:[grid-area:1/1]">
                <span className="status status-success status-xs animate-ping"></span>
                <span className="status status-success status-xs"></span>
              </span>
              <span>
                {isAdminView
                  ? t('e-Queue MIS · Active')
                  : t('e-Queue MIS · Public Live Portal')}
              </span>
            </div>
          </div>

          {/* Right: Language Toggle, Theme Toggle, & Admin Logout (No Admin Console button on Citizen view) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageToggle />
            <ThemeToggle />

            {isAdminView && (
              <>
                <button
                  type="button"
                  onClick={() => switchPortal('citizen')}
                  className="hidden sm:inline-flex btn btn-sm bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg font-semibold gap-1.5"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>{L('Citizen Portal', 'नागरिक पोर्टल')}</span>
                </button>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={logout}
                    className="btn btn-sm bg-red-600 hover:bg-red-700 text-white border-none rounded-lg gap-1.5 font-semibold"
                  >
                    <LogOut className="size-3.5" />
                    <span className="hidden sm:inline">{t('Log Out')}</span>
                  </button>
                )}
              </>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="md:hidden btn btn-sm btn-square bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg"
            >
              {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Navigation Bar */}
      <nav className="bg-[#132a5c] text-slate-100 text-xs font-medium border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 hidden md:flex items-center gap-1 overflow-x-auto">
          {!isAdminView ? (
            CITIZEN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.key}
                  href={`#${item.target}`}
                  onClick={(e) => scrollToSection(e, item.key, item.target)}
                  className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 transition-colors ${
                    activeNav === item.key
                      ? 'border-sky-400 text-white font-semibold bg-white/10'
                      : 'border-transparent text-slate-200 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="size-3.5 opacity-80" />
                  <span>{t(item.label)}</span>
                </a>
              );
            })
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAdminTab('dashboard')}
                className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 cursor-pointer ${
                  adminTab === 'dashboard'
                    ? 'border-sky-400 text-white font-semibold bg-white/10'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                <Home className="size-3.5 opacity-80" />
                <span>{t('Home')}</span>
              </button>
              <button
                type="button"
                onClick={() => switchPortal('citizen')}
                className="inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 border-transparent text-slate-200 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="size-3.5 opacity-80" />
                <span>{t('Public Citizen Portal')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('requirements')}
                className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 cursor-pointer ${
                  adminTab === 'requirements'
                    ? 'border-sky-400 text-white font-semibold bg-white/10'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                <FileCheck2 className="size-3.5 opacity-80" />
                <span>{t('Citizen Charter')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('announcements')}
                className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 cursor-pointer ${
                  adminTab === 'announcements'
                    ? 'border-sky-400 text-white font-semibold bg-white/10'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                <Megaphone className="size-3.5 opacity-80" />
                <span>{t('Notices & Circulars')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('queries')}
                className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 cursor-pointer ${
                  adminTab === 'queries'
                    ? 'border-sky-400 text-white font-semibold bg-white/10'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                <MessageSquare className="size-3.5 opacity-80" />
                <span>{t('Citizen Grievance')}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('statistics')}
                className={`inline-flex items-center gap-2 px-3.5 py-3 whitespace-nowrap border-b-2 cursor-pointer ${
                  adminTab === 'statistics'
                    ? 'border-sky-400 text-white font-semibold bg-white/10'
                    : 'border-transparent text-slate-200 hover:text-white'
                }`}
              >
                <BarChart3 className="size-3.5 opacity-80" />
                <span>{t('Statistics & Reports')}</span>
              </button>
            </>
          )}
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileOpen && (
          <div className="md:hidden px-4 py-3 flex flex-col gap-1 bg-[#0f224a] border-t border-white/10">
            {!isAdminView ? (
              CITIZEN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.key}
                    href={`#${item.target}`}
                    onClick={(e) => scrollToSection(e, item.key, item.target)}
                    className="flex items-center gap-2.5 py-2.5 px-3 rounded-lg hover:bg-white/10 text-slate-100"
                  >
                    <Icon className="size-4 opacity-80" />
                    <span>{t(item.label)}</span>
                  </a>
                );
              })
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('dashboard');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3 text-left rounded-lg hover:bg-white/10"
                >
                  {t('Live Queue & Counter')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('queue');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3 text-left rounded-lg hover:bg-white/10"
                >
                  {t('Counter Terminals')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('requirements');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3 text-left rounded-lg hover:bg-white/10"
                >
                  {t('Citizen Charter')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('announcements');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3 text-left rounded-lg hover:bg-white/10"
                >
                  {t('Notices & Circulars')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('queries');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3 text-left rounded-lg hover:bg-white/10"
                >
                  {t('Citizen Queries')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('statistics');
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3 text-left rounded-lg hover:bg-white/10"
                >
                  {t('Statistics & Reports')}
                </button>
                <button
                  type="button"
                  onClick={() => switchPortal('citizen')}
                  className="py-2.5 px-3 text-left rounded-lg bg-white/10 font-bold text-sky-300 mt-1"
                >
                  ← {t('Public Citizen Portal')}
                </button>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
