import React, { useState, useRef, useEffect } from 'react';
import { Power, User, ShieldCheck, ChevronDown, BadgeCheck, MapPin, Landmark } from 'lucide-react';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocketContext } from '../../context/SocketContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';
import LanguageToggle from './LanguageToggle.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function Header({ viewMode }) {
  const { t, L, pick, num } = useLanguage();
  const { user, department, isAuthenticated, logout } = useAuth();
  const { connected } = useSocketContext();
  const { lowBandwidth } = useA11y();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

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
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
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
      <div className="bg-gradient-to-r from-[#0b1f45] to-[#132a5c] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2.5 sm:gap-4">
          {/* Emblem + office */}
          <div className="order-1 flex flex-1 items-center gap-3 sm:gap-4 min-w-0">
            <div className="size-12 sm:size-16 rounded-full bg-white p-1.5 shrink-0 grid place-items-center ring-2 ring-white/20 shadow-md">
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

            <span aria-hidden="true" className="hidden sm:block h-12 w-px bg-white/15" />

            <div className="min-w-0">
              <div className="text-xs sm:text-[13px] text-slate-300 font-medium leading-tight sm:truncate">
                {t('Government of Nepal · Ministry of Home Affairs')}
              </div>
              <h1 className="m-0 mt-0.5 text-base sm:text-xl font-bold leading-snug sm:truncate">
                {t('District Administration Office, Kathmandu')}
              </h1>
              <div className="hidden sm:block text-xs sm:text-sm mt-0.5 text-sky-300 font-medium truncate">
                {isAdminView
                  ? t('Smart Queue Management System (e-Queue MIS)')
                  : t('Smart Queue Management System (e-Queue Citizen Portal)')}
              </div>
            </div>
          </div>

          {/* Live status (desktop) */}
          <div className="order-2 hidden lg:flex items-center">
            <div className="inline-flex items-center gap-2.5 h-10 px-4 rounded-full bg-white/[0.08] border border-white/15 text-[13px] font-semibold text-slate-100">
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
          <div className="order-3 basis-full sm:basis-auto flex items-center justify-between sm:justify-end gap-3 sm:gap-2 pt-2.5 sm:pt-0 border-t border-white/10 sm:border-0 shrink-0">
            <div className="sm:hidden flex items-start gap-2 min-w-0 text-[11px] leading-snug text-sky-300 font-medium">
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
              <div className="inline-flex items-center h-10 p-1 gap-0.5 rounded-full bg-white/[0.08] border border-white/15">
                <LanguageToggle />
                <span aria-hidden="true" className="h-4 w-px bg-white/15" />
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
                    className={`inline-flex items-center justify-center gap-2 h-10 px-2.5 sm:px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border text-white transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                      profileOpen ? 'border-white/35 bg-white/[0.15]' : 'border-white/15'
                    }`}
                  >
                    <span className="relative size-6 rounded-full bg-white/15 grid place-items-center shrink-0">
                      <User className="size-3.5 text-white" strokeWidth={2.2} />
                      <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-[#0f2450]" />
                    </span>
                    <ChevronDown
                      className={`size-3.5 text-slate-300 transition-transform duration-200 ${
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
    </header>
  );
}
