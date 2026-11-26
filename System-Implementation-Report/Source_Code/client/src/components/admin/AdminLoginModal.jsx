import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Eye,
  EyeOff,
  RefreshCw,
  Volume2,
  ShieldCheck,
  User,
  Lock,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  X,
  ChevronDown,
  Landmark
} from 'lucide-react';
import { api } from '../../services/api.js';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function AdminLoginModal({ onLoginSuccess }) {
  const { t, L } = useLanguage();
  const { login } = useAuth();
  const { isDark, lowBandwidth } = useA11y();

  const [loginDept, setLoginDept] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showDemoCreds, setShowDemoCreds] = useState(false);

  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot Password Modal State
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('request'); // 'request' | 'reset' | 'done'
  const [forgotUsername, setForgotUsername] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [issuedCode, setIssuedCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  const canvasRef = useRef(null);

  const drawCaptcha = useCallback(
    (code) => {
      const canvas = canvasRef.current;
      if (!canvas || !code) return;
      const dpr = window.devicePixelRatio || 1;
      const w = 168;
      const h = 56;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      // Subtle noise dots
      ctx.fillStyle = isDark ? 'rgba(148,163,184,0.18)' : 'rgba(100,116,139,0.16)';
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.35)' : 'rgba(30,64,175,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.52);
      ctx.bezierCurveTo(w * 0.3, h * 0.16, w * 0.7, h * 0.84, w, h * 0.44);
      ctx.stroke();

      const colors = isDark
        ? ['#60a5fa', '#f87171', '#34d399', '#fbbf24', '#c084fc']
        : ['#1e40af', '#b91c1c', '#15803d', '#b45309', '#6d28d9'];

      const step = (w - 32) / code.length;
      for (let i = 0; i < code.length; i++) {
        ctx.save();
        ctx.translate(18 + i * step, h * 0.65);
        ctx.rotate(((Math.random() * 14 - 7) * Math.PI) / 180);
        ctx.font = 'bold 22px monospace';
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillText(code[i], 0, 0);
        ctx.restore();
      }
    },
    [isDark]
  );

  const refreshCaptcha = useCallback(async () => {
    setCaptchaError('');
    try {
      const data = await api.get('/auth/captcha');
      if (data?.captchaId && data?.code) {
        setCaptchaId(data.captchaId);
        setCaptchaCode(data.code);
        setCaptchaInput('');
        drawCaptcha(data.code);
        return;
      }
      throw new Error('Invalid CAPTCHA payload');
    } catch {
      setCaptchaId('');
      setCaptchaCode('');
      setCaptchaInput('');
      setCaptchaError(
        L(
          'Authentication server is unavailable. Unable to load verification CAPTCHA.',
          'प्रमाणीकरण सर्भर उपलब्ध छैन। सुरक्षा क्याप्चा लोड गर्न सकिएन।'
        )
      );
    }
  }, [drawCaptcha, L]);

  useEffect(() => {
    refreshCaptcha();
  }, [refreshCaptcha]);

  const speakCaptcha = () => {
    if (!('speechSynthesis' in window) || !captchaCode) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('Verification code: ' + captchaCode.split('').join(' '));
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!loginDept) {
      setError(L('Please select a service division.', 'कृपया सेवा फाँट छान्नुहोस्।'));
      return;
    }

    if (!captchaId) {
      setError(
        L(
          'Verification code is unavailable. Please refresh CAPTCHA and try again.',
          'सुरक्षा कोड उपलब्ध छैन। कृपया क्याप्चा रिफ्रेस गरी पुनः प्रयास गर्नुहोस्।'
        )
      );
      refreshCaptcha();
      return;
    }

    if (captchaInput.trim().toUpperCase() !== captchaCode.toUpperCase()) {
      setError(L('Invalid captcha verification code.', 'क्याप्चा कोड मिलेन।'));
      refreshCaptcha();
      return;
    }

    setSubmitting(true);
    try {
      await login({
        username: username.trim(),
        password,
        department: loginDept,
        captchaId,
        captchaCode: captchaInput.trim().toUpperCase()
      });
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      setError(err.message || L('Incorrect username or password.', 'प्रयोगकर्ता नाम वा पासवर्ड मिलेन।'));
      refreshCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const openForgotModal = () => {
    setForgotUsername(username.trim());
    setResetCode('');
    setIssuedCode('');
    setNewPassword('');
    setShowNewPw(false);
    setForgotError('');
    setForgotStep('request');
    setForgotOpen(true);
  };

  const closeForgotModal = () => {
    setForgotOpen(false);
    setForgotError('');
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', {
        username: forgotUsername.trim(),
        department: loginDept
      });
      if (res?.resetCode) {
        setIssuedCode(res.resetCode);
        setResetCode(res.resetCode);
      }
      setForgotStep('reset');
    } catch (err) {
      setForgotError(err.message || L('Unable to request recovery code.', 'रिकभरी कोड अनुरोध गर्न सकिएन।'));
    } finally {
      setForgotSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSubmitting(true);
    try {
      await api.post('/auth/reset-password', {
        username: forgotUsername.trim(),
        resetCode: resetCode.trim(),
        newPassword,
        department: loginDept
      });
      setUsername(forgotUsername.trim());
      setPassword('');
      setError('');
      setForgotStep('done');
    } catch (err) {
      setForgotError(err.message || L('Unable to reset password.', 'पासवर्ड रिसेट गर्न सकिएन।'));
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75dvh] flex flex-col items-center justify-center p-4 gap-4">
      <div className="animate-fade-up card overflow-visible bg-base-100 border border-base-300/80 ring-1 ring-base-content/[0.03] rounded-3xl shadow-xl shadow-base-content/[0.06] w-full max-w-2xl p-6 sm:p-9">
        {/* Top Coat of Arms & Title */}
        <div className="flex items-center gap-4 pb-6 border-b border-base-300/80">
          <div className="size-14 rounded-2xl bg-base-200/70 border border-base-300/80 p-2.5 shrink-0 flex items-center justify-center shadow-sm">
            {lowBandwidth ? (
              <Landmark className="size-7 text-primary" aria-hidden="true" />
            ) : (
              <img src={NEPAL_EMBLEM_URL} alt="Nepal Emblem" className="w-full h-full object-contain" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              {t('Government of Nepal · Ministry of Home Affairs')}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-base-content leading-snug text-balance">
              {t('District Administration Office, Kathmandu')}
            </h2>
            <div className="text-xs text-success font-semibold flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 shrink-0" />
              <span>
                {L(
                  'Administrative Workstation · Authorized Only',
                  'प्रशासकीय कार्यक्षेत्र · अधिकृत कर्मचारी मात्र'
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {(error || captchaError) && (
          <div
            role="alert"
            aria-live="polite"
            className="animate-pop-in alert alert-error alert-soft rounded-xl text-xs font-semibold py-3 px-4 mt-5 flex items-center gap-2.5"
          >
            <AlertCircle className="size-4 shrink-0" />
            <span>{error || captchaError}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
          {/* Left Column: Division, Username, Password */}
          <div className="space-y-4">
            <div>
              <label htmlFor="login-dept" className="block text-xs font-semibold text-base-content/80 mb-1.5">
                {L('Queue / Service Division', 'सेवा फाँट / लाइन')}
              </label>
              <SelectDropdown
                id="login-dept"
                value={loginDept}
                placeholder={L('Select service division', 'सेवा फाँट छान्नुहोस्')}
                onChange={(e) => setLoginDept(e.target.value)}
                options={[
                  {
                    value: 'citizenship',
                    label: L('Citizenship Service', 'नागरिकता सेवा')
                  },
                  {
                    value: 'nid',
                    label: L('National Identity Card (NID)', 'राष्ट्रिय परिचयपत्र (NID)')
                  }
                ]}
              />
            </div>

            <div>
              <label htmlFor="login-username" className="block text-xs font-semibold text-base-content/80 mb-1.5">
                {L('Officer Username', 'अधिकृत प्रयोगकर्ता नाम')}
              </label>
              <label className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm focus-within:border-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-primary/15 transition-all">
                <User className="size-4 text-base-content/45 shrink-0" />
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder={L('Enter username', 'प्रयोगकर्ता नाम')}
                  className="grow bg-transparent focus:outline-none"
                  required
                />
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="login-password" className="text-xs font-semibold text-base-content/80">
                  {L('Password', 'पासवर्ड')}
                </label>
                <button
                  type="button"
                  onClick={openForgotModal}
                  className="text-xs font-semibold text-primary hover:underline focus:outline-none focus-visible:underline cursor-pointer"
                >
                  {L('Forgot password?', 'पासवर्ड बिर्सनुभयो?')}
                </button>
              </div>
              <label className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm focus-within:border-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-primary/15 transition-all">
                <Lock className="size-4 text-base-content/45 shrink-0" />
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder={L('Enter password', 'पासवर्ड')}
                  className="grow bg-transparent focus:outline-none"
                  required
                />
                <button
                  type="button"
                  aria-label={showPw ? L('Hide password', 'पासवर्ड लुकाउनुहोस्') : L('Show password', 'पासवर्ड देखाउनुहोस्')}
                  aria-pressed={showPw}
                  title={showPw ? L('Hide password', 'पासवर्ड लुकाउनुहोस्') : L('Show password', 'पासवर्ड देखाउनुहोस्')}
                  onClick={() => setShowPw((p) => !p)}
                  className="p-1 -mr-1 rounded-lg text-base-content/50 hover:text-base-content hover:bg-base-200/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors cursor-pointer"
                >
                  {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </label>
            </div>
          </div>

          {/* Right Column: Captcha Canvas, Input & Submit */}
          <div className="flex flex-col justify-between space-y-4">
            <div>
              <label htmlFor="login-captcha" className="block text-xs font-semibold text-base-content/80 mb-1.5">
                {L('Security Verification', 'सुरक्षा प्रमाणिकरण')}
              </label>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={refreshCaptcha}
                    aria-label={L('Click to refresh Captcha', 'क्याप्चा रिफ्रेस गर्नुहोस्')}
                    title={L('Click to refresh Captcha', 'क्याप्चा रिफ्रेस गर्नुहोस्')}
                    className="flex-1 h-14 rounded-xl border border-base-300 bg-[#f8fafc] dark:bg-[#0f172a] flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 transition-colors select-none"
                  >
                    <canvas ref={canvasRef} id="captchaCanvas" width="168" height="56" />
                  </button>
                  <button
                    type="button"
                    onClick={refreshCaptcha}
                    aria-label="Refresh Captcha"
                    title="Refresh Captcha"
                    className="btn h-14 w-11 p-0 bg-base-100 hover:bg-base-200 border-base-300 hover:border-primary/40 text-base-content/70 hover:text-base-content rounded-xl transition-colors"
                  >
                    <RefreshCw className="size-4" />
                  </button>
                  <button
                    type="button"
                    id="captchaSpeakBtn"
                    onClick={speakCaptcha}
                    aria-label="Speak Captcha"
                    title="Speak Captcha"
                    className="btn h-14 w-11 p-0 bg-base-100 hover:bg-base-200 border-base-300 hover:border-primary/40 text-base-content/70 hover:text-base-content rounded-xl transition-colors"
                  >
                    <Volume2 className="size-4" />
                  </button>
                </div>

                <input
                  id="login-captcha"
                  type="text"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  maxLength={6}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="CODE"
                  className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-center font-mono font-bold text-sm tracking-[0.25em] uppercase tabular-nums placeholder:text-base-content/30 placeholder:font-normal focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                  required
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={submitting || !captchaId}
                className="btn btn-primary w-full h-12 rounded-xl border-t border-white/20 text-base font-bold shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-base-100 disabled:opacity-70 transition-all duration-150"
              >
                {submitting ? (
                  <>
                    <span className="loading loading-spinner loading-xs" />
                    <span>{L('Signing in...', 'साइन इन हुँदैछ...')}</span>
                  </>
                ) : (
                  <span>{L('Sign In', 'साइन इन')}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Demo Credentials Button & Details (Outside Login Card) */}
      <div className="w-full max-w-2xl flex flex-col items-center">
        <button
          type="button"
          onClick={() => setShowDemoCreds((prev) => !prev)}
          aria-expanded={showDemoCreds}
          className="btn btn-outline btn-sm bg-base-100 border-base-300/80 hover:bg-base-200/70 rounded-xl text-xs font-semibold text-base-content/80 hover:text-base-content gap-1.5 shadow-sm"
        >
          <KeyRound className="size-3.5 text-primary" />
          <span>{L('Demo Credentials', 'डेमो लगइन विवरण')}</span>
          <ChevronDown
            className={`size-3.5 transition-transform duration-200 ${showDemoCreds ? 'rotate-180' : ''}`}
          />
        </button>

        {showDemoCreds && (
          <div className="animate-pop-in mt-2.5 w-full rounded-2xl bg-base-100 border border-base-300/80 shadow-sm px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-base-content/60">{L('Username:', 'प्रयोगकर्ता नाम:')}</span>
                <code className="px-2 py-0.5 rounded-md bg-base-200/80 border border-base-300/70 font-mono font-bold text-base-content select-all">
                  admin
                </code>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-base-content/60">{L('Password:', 'पासवर्ड:')}</span>
                <code className="px-2 py-0.5 rounded-md bg-base-200/80 border border-base-300/70 font-mono font-bold text-base-content select-all">
                  admin
                </code>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsername('admin');
                setPassword('admin');
                setError('');
              }}
              className="btn btn-soft btn-primary btn-sm h-8 rounded-lg text-xs font-semibold self-start sm:self-auto"
            >
              {L('Fill Credentials', 'विवरण भर्नुहोस्')}
            </button>
          </div>
        )}
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <dialog id="forgot-password-modal" className="modal modal-open">
          <div className="modal-box bg-base-100 border border-base-300/80 rounded-2xl shadow-xl max-w-md p-6">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-base-300/80">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <KeyRound className="size-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-base-content text-balance">
                    {L('Reset Officer Password', 'अधिकृत पासवर्ड रिसेट')}
                  </h3>
                  <p className="text-xs text-base-content/60 text-pretty">
                    {L('Verify your account to set a new password.', 'नयाँ पासवर्ड सेट गर्न खाता प्रमाणित गर्नुहोस्।')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeForgotModal}
                aria-label={L('Close', 'बन्द गर्नुहोस्')}
                className="btn btn-ghost btn-sm btn-square rounded-lg text-base-content/60 hover:text-base-content"
              >
                <X className="size-4" />
              </button>
            </div>

            {forgotError && (
              <div
                role="alert"
                aria-live="polite"
                className="alert alert-error alert-soft rounded-xl text-xs font-semibold py-2.5 px-3.5 mt-4 flex items-center gap-2"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{forgotError}</span>
              </div>
            )}

            {forgotStep === 'request' && (
              <form onSubmit={handleRequestReset} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="forgot-username" className="block text-xs font-semibold text-base-content/80 mb-1.5">
                    {L('Officer Username', 'अधिकृत प्रयोगकर्ता नाम')}
                  </label>
                  <label className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm focus-within:border-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-primary/15 transition-all">
                    <User className="size-4 text-base-content/45 shrink-0" />
                    <input
                      id="forgot-username"
                      type="text"
                      value={forgotUsername}
                      onChange={(e) => setForgotUsername(e.target.value)}
                      placeholder={L('Enter your username', 'प्रयोगकर्ता नाम लेख्नुहोस्')}
                      className="grow bg-transparent focus:outline-none"
                      required
                    />
                  </label>
                </div>

                <div className="modal-action mt-2 pt-2">
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="btn btn-ghost rounded-xl text-xs sm:text-sm"
                  >
                    {L('Cancel', 'रद्द गर्नुहोस्')}
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSubmitting}
                    className="btn btn-primary rounded-xl text-xs sm:text-sm gap-2"
                  >
                    {forgotSubmitting && <span className="loading loading-spinner loading-xs" />}
                    <span>{L('Get Recovery Code', 'रिकभरी कोड लिनुहोस्')}</span>
                  </button>
                </div>
              </form>
            )}

            {forgotStep === 'reset' && (
              <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
                {issuedCode && (
                  <div className="alert alert-info alert-soft rounded-xl text-xs py-2.5 px-3.5 flex items-center justify-between gap-2">
                    <span>{L('One-time recovery code:', 'एक-पटकको रिकभरी कोड:')}</span>
                    <span className="font-mono font-bold text-sm tracking-widest tabular-nums">{issuedCode}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="forgot-code" className="block text-xs font-semibold text-base-content/80 mb-1.5">
                    {L('6-Digit Recovery Code', '६-अंकको रिकभरी कोड')}
                  </label>
                  <input
                    id="forgot-code"
                    type="text"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    maxLength={6}
                    placeholder="000000"
                    className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-center font-mono font-bold text-sm tracking-[0.25em] tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="forgot-new-password" className="block text-xs font-semibold text-base-content/80 mb-1.5">
                    {L('New Password', 'नयाँ पासवर्ड')}
                  </label>
                  <label className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm focus-within:border-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-primary/15 transition-all">
                    <Lock className="size-4 text-base-content/45 shrink-0" />
                    <input
                      id="forgot-new-password"
                      type={showNewPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={4}
                      autoComplete="new-password"
                      placeholder={L('Enter new password', 'नयाँ पासवर्ड लेख्नुहोस्')}
                      className="grow bg-transparent focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      aria-label={showNewPw ? L('Hide password', 'पासवर्ड लुकाउनुहोस्') : L('Show password', 'पासवर्ड देखाउनुहोस्')}
                      aria-pressed={showNewPw}
                      onClick={() => setShowNewPw((p) => !p)}
                      className="p-1 -mr-1 rounded-lg text-base-content/50 hover:text-base-content hover:bg-base-200/70 focus:outline-none transition-colors cursor-pointer"
                    >
                      {showNewPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </label>
                </div>

                <div className="modal-action mt-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotError('');
                      setForgotStep('request');
                    }}
                    className="btn btn-ghost rounded-xl text-xs sm:text-sm"
                  >
                    {L('Back', 'पछाडि')}
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSubmitting}
                    className="btn btn-primary rounded-xl text-xs sm:text-sm gap-2"
                  >
                    {forgotSubmitting && <span className="loading loading-spinner loading-xs" />}
                    <span>{L('Update Password', 'पासवर्ड अपडेट गर्नुहोस्')}</span>
                  </button>
                </div>
              </form>
            )}

            {forgotStep === 'done' && (
              <div className="mt-5 space-y-4">
                <div className="alert alert-success alert-soft rounded-xl text-xs font-semibold py-3 px-4 flex items-center gap-2.5">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>
                    {L(
                      'Password updated successfully. You can now sign in with your new password.',
                      'पासवर्ड सफलतापूर्वक अपडेट भयो। अब नयाँ पासवर्डले साइन इन गर्न सक्नुहुन्छ।'
                    )}
                  </span>
                </div>
                <div className="modal-action">
                  <button
                    type="button"
                    onClick={closeForgotModal}
                    className="btn btn-primary w-full rounded-xl text-sm"
                  >
                    {L('Back to Sign In', 'साइन इनमा फर्कनुहोस्')}
                  </button>
                </div>
              </div>
            )}
          </div>
          <form method="dialog" className="modal-backdrop">
            <button type="button" onClick={closeForgotModal}>
              close
            </button>
          </form>
        </dialog>
      )}
    </div>
  );
}
