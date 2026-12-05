import React, { useState, useRef, useEffect } from 'react';
import {
  Power,
  User,
  ShieldCheck,
  ChevronDown,
  BadgeCheck,
  MapPin,
  Landmark,
  LifeBuoy,
  Radio,
  Ticket,
  FileText,
  Download,
  BellRing,
  Menu,
  X
} from 'lucide-react';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocketContext } from '../../context/SocketContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function Header({
  viewMode,
  activeNav,
  onNavigateCitizen,
  noticesCount = 0,
  activeService = 'citizenship',
  activeServingToken = null
}) {
  const { t, L, pick, num, tok } = useLanguage();
  const { user, department, isAuthenticated, logout } = useAuth();
  const { connected } = useSocketContext();
  const { lowBandwidth } = useA11y();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const profileRef = useRef(null);
  const mobileNavRef = useRef(null);

  const isAdminView = viewMode === 'admin';
  const roomVal = user?.room || (department === 'nid' ? '104' : '102');
  const deskVal = user?.desk || (department === 'nid' ? 4 : 1);
  const designationText =
    pick(user?.designation) ||
    (user?.role === 'SUPERVISOR' ? L('Supervisor', 'सुपरभाइजर') : L('Counter Officer', 'काउन्टर अधिकृत'));

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (mobileNavRef.current && !mobileNavRef.current.contains(e.target)) {
        setMobileNavOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header id="siteHeader" className="sticky top-0 z-40 shadow-sm">
      {/* ---------------- Unified Masthead ---------------- */}
      <div className="bg-base-200 text-base-content border-b border-base-300/70">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 py-2.5 sm:py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 sm:gap-4">
          {/* Emblem + office */}
          <div
            onClick={() => !isAdminView && onNavigateCitizen?.('queue')}
            role={!isAdminView && onNavigateCitizen ? 'button' : undefined}
            tabIndex={!isAdminView && onNavigateCitizen ? 0 : undefined}
            onKeyDown={(e) => {
              if (!isAdminView && onNavigateCitizen && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onNavigateCitizen('queue');
              }
            }}
            className={`order-1 flex flex-1 items-center gap-3 sm:gap-3.5 min-w-0 ${
              !isAdminView && onNavigateCitizen ? 'cursor-pointer group' : ''
            }`}
          >
            <div className="size-10 sm:size-12 rounded-full bg-white p-1.5 shrink-0 grid place-items-center ring-1 ring-base-300 shadow-xs group-hover:ring-primary/40 transition-all">
              {lowBandwidth ? (
                <Landmark className="size-6 sm:size-8 text-[#0b1f45]" aria-hidden="true" />
              ) : (
                <img
                  src={NEPAL_EMBLEM_URL}
                  alt="Government of Nepal Emblem"
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            <div className="min-w-0">
              <div className="text-xs sm:text-[13px] text-base-content/65 font-medium leading-tight sm:truncate">
                {t('Government of Nepal · Ministry of Home Affairs')}
              </div>
              <h1 className="m-0 mt-0.5 text-base sm:text-xl font-bold leading-snug text-base-content sm:truncate">
                {t('District Administration Office, Kathmandu')}
              </h1>
              <div className="hidden sm:block text-xs sm:text-sm mt-0.5 text-primary font-medium truncate">
                {isAdminView
                  ? t('Smart Queue Management System (e-Queue MIS)')
                  : t('Smart Queue Management System (e-Queue Citizen Portal)')}
              </div>
            </div>
          </div>

          {/* Live status (desktop) */}
          <div className="order-2 hidden lg:flex items-center">
            <div className="inline-flex items-center gap-2.5 h-10 px-4 rounded-full bg-base-100 border border-base-300 text-[13px] font-semibold text-base-content">
              <span className={`status ${connected ? 'status-success' : 'status-warning'} status-xs`}></span>
              <span>
                {!connected
                  ? t('Reconnecting…')
                  : isAdminView
                  ? t('e-Queue MIS · Active')
                  : t('e-Queue MIS · Public Live Portal')}
              </span>
            </div>
          </div>

          {/* Controls: second row on mobile (system name + toggles) */}
          <div className="order-3 basis-full sm:basis-auto flex items-center justify-between sm:justify-end gap-3 sm:gap-2 pt-2.5 sm:pt-0 border-t border-base-300/70 sm:border-0 shrink-0">
            <div className="sm:hidden flex items-start gap-2 min-w-0 text-[11px] leading-snug text-primary font-medium">
              <span className={`status ${connected ? 'status-success' : 'status-warning'} status-xs mt-[5px] shrink-0`}></span>
              <span className="min-w-0">
                {!connected
                  ? t('Reconnecting…')
                  : isAdminView
                  ? t('Smart Queue Management System (e-Queue MIS)')
                  : t('Smart Queue Management System (e-Queue Citizen Portal)')}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="inline-flex items-center h-10 p-1 gap-0.5 rounded-full bg-base-100 border border-base-300">
                <LanguageToggle />
                <span aria-hidden="true" className="h-4 w-px bg-base-300" />
                <ThemeToggle />
              </div>

              {isAdminView && isAuthenticated && (
                <div ref={profileRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={profileOpen}
                    aria-label={L('Officer Profile', 'अधिकृत प्रोफाइल')}
                    className={`inline-flex items-center justify-center gap-2 h-10 px-2.5 sm:px-3 rounded-full bg-base-100 hover:bg-base-300/60 border text-base-content transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer ${
                      profileOpen ? 'border-primary/50 bg-base-300/60' : 'border-base-300'
                    }`}
                  >
                    <span className="relative size-6 rounded-full bg-primary/12 grid place-items-center shrink-0">
                      <User className="size-3.5 text-primary" strokeWidth={2.2} />
                      <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-base-100" />
                    </span>
                    <ChevronDown
                      className={`size-3.5 text-base-content/60 transition-transform duration-200 ${
                        profileOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {profileOpen && (
                    <div
                      role="menu"
                      className="animate-dropdown-in absolute right-0 top-full mt-2.5 w-80 rounded-2xl bg-base-100/98 backdrop-blur-md text-base-content border border-base-300/90 shadow-2xl shadow-base-content/15 overflow-hidden z-50"
                    >
                      {/* Identity Header */}
                      <div className="px-4 py-3.5 bg-base-200/40 border-b border-base-300/70 flex items-center gap-3.5">
                        <div className="relative size-11 rounded-full bg-primary/10 border border-primary/20 text-primary dark:text-sky-300 grid place-items-center shrink-0 shadow-2xs">
                          <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            className="size-6 fill-current opacity-85"
                          >
                            <path d="M12 12a4.25 4.25 0 1 0 0-8.5 4.25 4.25 0 0 0 0 8.5Zm0 2c-3.87 0-7 2.02-7 4.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1.5c0-2.48-3.13-4.5-7-4.5Z" />
                          </svg>
                          <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-base-100" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-bold text-[15px] text-base-content leading-tight tracking-tight truncate">
                            {pick(user?.name) || user?.username || '—'}
                          </div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary dark:text-sky-300 bg-primary/8 border border-primary/15 px-2 py-0.5 rounded-md">
                            <span>{designationText}</span>
                            {user?.role && (
                              <span className="opacity-70">· {user.role}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Structured Officer Metadata */}
                      <div className="px-4 py-3 space-y-2 text-xs">
                        {user?.employeeId ? (
                          <div className="flex items-center justify-between gap-3 py-0.5">
                            <span className="inline-flex items-center gap-1.5 text-base-content/55 font-medium">
                              <BadgeCheck className="size-3.5 shrink-0" />
                              <span>{L('Emp ID', 'कर्मचारी नं.')}</span>
                            </span>
                            <span className="font-mono text-[11.5px] font-semibold text-base-content/90">
                              {user.employeeId}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-3 py-0.5">
                            <span className="inline-flex items-center gap-1.5 text-base-content/55 font-medium">
                              <BadgeCheck className="size-3.5 shrink-0" />
                              <span>{L('Username', 'प्रयोगकर्ता')}</span>
                            </span>
                            <span className="font-mono text-[11.5px] font-semibold text-base-content/90">
                              {user?.username || '—'}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-3 py-0.5">
                          <span className="inline-flex items-center gap-1.5 text-base-content/55 font-medium">
                            <MapPin className="size-3.5 shrink-0" />
                            <span>{L('Workstation', 'कार्यकक्ष')}</span>
                          </span>
                          <span className="font-semibold text-base-content/90">
                            {L(
                              `Room ${roomVal} · Counter ${deskVal}`,
                              `कोठा ${num(roomVal)} · काउन्टर ${num(deskVal)}`
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 py-0.5">
                          <span className="inline-flex items-center gap-1.5 text-base-content/55 font-medium">
                            <ShieldCheck className="size-3.5 shrink-0" />
                            <span>{L('Status', 'स्थिति')}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                              connected
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                              }`}
                            />
                            <span>
                              {connected
                                ? L('Online (Active Duty)', 'ड्यूटीमा सक्रिय')
                                : t('Reconnecting…')}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Footer Action */}
                      <div className="p-2.5 border-t border-base-300/70 bg-base-200/30">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileOpen(false);
                            logout();
                          }}
                          className="group w-full flex items-center justify-center gap-2 h-9.5 px-3.5 rounded-xl border border-red-500/20 bg-red-500/[0.06] hover:bg-red-500/[0.13] hover:border-red-500/35 text-xs sm:text-[13px] font-semibold text-red-600 dark:text-red-400 shadow-2xs active:scale-[0.98] transition-all duration-150 cursor-pointer"
                        >
                          <Power className="size-3.5 shrink-0 group-hover:scale-110 transition-transform duration-150" strokeWidth={2.3} />
                          <span>{t('Log Out')}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- Citizen Multi-Page Navigation Bar ---------------- */}
      {!isAdminView && onNavigateCitizen && (() => {
        const navItems = [
          {
            key: 'queue',
            icon: Radio,
            en: 'Live Queue',
            ne: 'प्रत्यक्ष लाम',
            subEn: 'Real-time counter status',
            subNe: 'प्रत्यक्ष काउन्टर स्थिति'
          },
          {
            key: 'book',
            icon: Ticket,
            en: 'Book Ticket',
            ne: 'अनलाइन टोकन',
            subEn: 'Reserve token & arrival time',
            subNe: 'टोकन बुकिङ र आगमन समय'
          },
          {
            key: 'checklist',
            icon: FileText,
            en: 'Documents & Fees',
            ne: 'कागजात र शुल्क',
            subEn: 'Required papers & eSewa fee',
            subNe: 'आवश्यक कागजात र इसेवा शुल्क'
          },
          {
            key: 'downloads',
            icon: Download,
            en: 'Downloads',
            ne: 'डाउनलोड',
            subEn: 'Tickets, receipts & forms',
            subNe: 'टोकन, रसिद र फारमहरू'
          },
          {
            key: 'notices',
            icon: BellRing,
            en: 'Notices',
            ne: 'सूचनाहरू',
            subEn: 'Official circulars & alerts',
            subNe: 'आधिकारिक परिपत्र र सूचना',
            badge: noticesCount
          },
          {
            key: 'support',
            icon: LifeBuoy,
            en: 'Support',
            ne: 'सहयोग',
            subEn: 'Help, FAQ & Q&A',
            subNe: 'सहयोग, प्रश्नोत्तर र सोधपुछ'
          }
        ];
        const currentItem = navItems.find((i) => i.key === activeNav) || navItems[0];

        return (
          <nav
            ref={mobileNavRef}
            aria-label={L('Citizen Portal Navigation', 'नागरिक पोर्टल नेभिगेसन')}
            className="bg-base-100 text-base-content border-b border-base-300/80 relative"
          >
            <div className="max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6">
              {/* Desktop Navigation Bar (md+) */}
              <div className="hidden md:flex items-center justify-between gap-3 h-12.5">
                <div className="flex items-center gap-1.5 h-full">
                  {navItems.map((item) => {
                    const isActive = activeNav === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => onNavigateCitizen(item.key)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`group relative inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-[13px] whitespace-nowrap shrink-0 transition-all duration-150 ease-out active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus:outline-none ${
                          isActive
                            ? 'text-primary font-bold after:absolute after:left-3 after:right-3 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary'
                            : 'text-base-content/70 hover:text-base-content hover:bg-base-200/70 font-semibold'
                        }`}
                      >
                        <span className="transition-transform duration-150 ease-out group-hover:-translate-y-px">
                          {L(item.en, item.ne)}
                        </span>
                        {item.badge > 0 && (
                          <span
                            className={`badge badge-xs font-bold tabular-nums border-0 px-1.5 transition-transform duration-150 group-hover:scale-105 ${
                              isActive
                                ? 'bg-primary text-primary-content'
                                : 'bg-primary/15 text-primary'
                            }`}
                          >
                            {num(item.badge)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Persistent Live Serving Quick Pill (Desktop) */}
                {activeServingToken && (
                  <button
                    type="button"
                    onClick={() => onNavigateCitizen('queue')}
                    title={L('View Live Queue', 'प्रत्यक्ष लाम हेर्नुहोस्')}
                    className="hidden lg:inline-flex items-center gap-2.5 h-9 pl-3 pr-2 rounded-xl bg-base-200/70 hover:bg-base-200 border border-base-300 text-xs shrink-0 transition-all duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 text-base-content/80 font-semibold">
                      <span className="size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span>
                        {activeService === 'nid' ? L('NID Serving', 'एनआईडी सेवा') : L('Now Serving', 'हाल सेवा')}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold tabular-nums">
                      {tok(activeServingToken)}
                    </span>
                  </button>
                )}
              </div>

              {/* Mobile Compact Bar + Hamburger Toggle (< md) */}
              <div className="flex md:hidden items-center justify-between gap-2 h-13">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-base-content truncate leading-tight">
                      {L(currentItem.en, currentItem.ne)}
                    </div>
                    <div className="text-[10.5px] text-base-content/60 truncate leading-tight mt-0.5">
                      {L(currentItem.subEn, currentItem.subNe)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeServingToken && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileNavOpen(false);
                        onNavigateCitizen('queue');
                      }}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums"
                    >
                      <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{tok(activeServingToken)}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMobileNavOpen((v) => !v)}
                    aria-expanded={mobileNavOpen}
                    aria-controls="mobileCitizenNavMenu"
                    aria-label={mobileNavOpen ? L('Close menu', 'मेनु बन्द गर्नुहोस्') : L('Open menu', 'मेनु खोल्नुहोस्')}
                    className="btn btn-sm h-9 w-9 p-0 bg-base-200 hover:bg-base-300/70 border border-base-300 rounded-xl text-base-content transition-transform duration-150 active:scale-90"
                  >
                    <span
                      className={`inline-flex transition-transform duration-200 ease-out ${
                        mobileNavOpen ? 'rotate-90' : 'rotate-0'
                      }`}
                    >
                      {mobileNavOpen ? <X className="size-4.5" /> : <Menu className="size-4.5" />}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile Dropdown Menu */}
            {mobileNavOpen && (
              <div
                id="mobileCitizenNavMenu"
                className="md:hidden border-t border-base-300/80 bg-base-100 shadow-xl px-4 py-3 space-y-1.5 animate-dropdown-in"
              >
                {navItems.map((item, idx) => {
                  const isActive = activeNav === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      style={{ animationDelay: `${idx * 35}ms` }}
                      onClick={() => {
                        onNavigateCitizen(item.key);
                        setMobileNavOpen(false);
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`animate-nav-item group w-full flex items-center justify-between gap-3 p-2.5 rounded-xl text-left transition-all duration-150 ease-out active:scale-[0.98] cursor-pointer ${
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-base-content/80 hover:bg-base-200/70 hover:text-base-content'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="min-w-0">
                          <span className="block text-sm font-bold leading-tight truncate">
                            {L(item.en, item.ne)}
                          </span>
                          <span className="block text-[11px] text-base-content/55 truncate mt-0.5">
                            {L(item.subEn, item.subNe)}
                          </span>
                        </span>
                      </span>
                      {item.badge > 0 && (
                        <span
                          className={`badge badge-sm font-bold tabular-nums border-0 px-2 shrink-0 ${
                            isActive
                              ? 'bg-primary text-primary-content'
                              : 'bg-primary/15 text-primary'
                          }`}
                        >
                          {num(item.badge)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
        );
      })()}
    </header>
  );
}
