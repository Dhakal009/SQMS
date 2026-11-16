import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Eye, EyeOff, RefreshCw, Volume2, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api.js';
import { NEPAL_EMBLEM_URL } from '../../assets/emblem.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';
import SelectDropdown from '../common/SelectDropdown.jsx';

const CAPTCHA_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export default function AdminLoginModal({ onLoginSuccess }) {
  const { t, L } = useLanguage();
  const { login } = useAuth();
  const { isDark } = useA11y();

  const [loginDept, setLoginDept] = useState('citizenship');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [showPw, setShowPw] = useState(false);

  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canvasRef = useRef(null);

  const drawCaptcha = useCallback(
    (code) => {
      const canvas = canvasRef.current;
      if (!canvas || !code) return;
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.35)' : 'rgba(30,64,175,0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.bezierCurveTo(w * 0.3, h * 0.15, w * 0.7, h * 0.85, w, h * 0.45);
      ctx.stroke();

      const colors = isDark
        ? ['#60a5fa', '#f87171', '#34d399', '#fbbf24', '#c084fc']
        : ['#1e40af', '#b91c1c', '#15803d', '#b45309', '#6d28d9'];

      const step = (w - 28) / code.length;
      for (let i = 0; i < code.length; i++) {
        ctx.save();
        ctx.translate(14 + i * step, h * 0.64);
        ctx.rotate(((Math.random() * 16 - 8) * Math.PI) / 180);
        ctx.font = 'bold 22px monospace';
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillText(code[i], 0, 0);
        ctx.restore();
      }
    },
    [isDark]
  );

  const refreshCaptcha = useCallback(async () => {
    try {
      const data = await api.get('/auth/captcha');
      if (data?.code) {
        setCaptchaId(data.captchaId);
        setCaptchaCode(data.code);
        setCaptchaInput(data.code);
        drawCaptcha(data.code);
        return;
      }
    } catch {
      // Fallback local captcha
    }
    let localCode = '';
    for (let i = 0; i < 5; i++) {
      localCode += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
    }
    setCaptchaId('local');
    setCaptchaCode(localCode);
    setCaptchaInput(localCode);
    drawCaptcha(localCode);
  }, [drawCaptcha]);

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

  return (
    <div className="min-h-[75dvh] flex items-center justify-center p-4">
      <div className="animate-fade-up card bg-base-100 border border-base-300/80 rounded-3xl shadow-xl shadow-base-content/5 w-full max-w-2xl p-7 sm:p-9">
        {/* Top Coat of Arms & Title */}
        <div className="flex items-center gap-4 pb-6 border-b border-base-300/80">
          <div className="size-14 rounded-2xl bg-base-200/70 border border-base-300/80 p-2.5 shrink-0 flex items-center justify-center shadow-sm">
            <img src={NEPAL_EMBLEM_URL} alt="Nepal Emblem" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-base-content/55">
              {t('Government of Nepal · Ministry of Home Affairs')}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-base-content leading-snug">
              {t('District Administration Office, Kathmandu')}
            </h2>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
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
        {error && (
          <div role="alert" className="animate-pop-in alert alert-error rounded-xl text-xs font-semibold py-3 px-4 mt-5">
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
          {/* Left Column: Division, Username, Password */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
                {L('Queue / Service Division', 'सेवा फाँट / लाइन')}
              </label>
              <SelectDropdown
                value={loginDept}
                onChange={(e) => setLoginDept(e.target.value)}
                options={[
                  {
                    value: 'citizenship',
                    label: L('CITIZENSHIP SERVICE', 'नागरिकता सेवा')
                  },
                  {
                    value: 'nid',
                    label: L('NATIONAL IDENTITY CARD (NID)', 'राष्ट्रिय परिचयपत्र (NID)')
                  }
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
                {L('Officer Username', 'अधिकृत प्रयोगकर्ता नाम')}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-base-content/80 mb-1.5">
                {L('Password', 'पासवर्ड')}
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm pr-10 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content focus:outline-none transition-colors cursor-pointer"
                >
                  {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Captcha Canvas, Input & Submit */}
          <div className="flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-base-content/80">
                <span>{L('Security Verification', 'सुरक्षा प्रमाणिकरण')}</span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {L('Auto-entered', 'स्वचालित')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  onClick={refreshCaptcha}
                  title="Click to refresh Captcha"
                  className="flex-1 h-16 rounded-xl border border-base-300 bg-[#f8fafc] dark:bg-[#0f172a] flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/40 transition-colors"
                >
                  <canvas ref={canvasRef} id="captchaCanvas" width="160" height="56" />
                </div>
                <button
                  type="button"
                  onClick={refreshCaptcha}
                  aria-label="Refresh Captcha"
                  title="Refresh Captcha"
                  className="btn btn-md btn-square bg-base-100 hover:bg-base-200 border-base-300 text-base-content/70 hover:text-base-content rounded-xl transition-colors"
                >
                  <RefreshCw className="size-4" />
                </button>
                <button
                  type="button"
                  id="captchaSpeakBtn"
                  onClick={speakCaptcha}
                  aria-label="Speak Captcha"
                  title="Speak Captcha"
                  className="btn btn-md btn-square bg-base-100 hover:bg-base-200 border-base-300 text-base-content/70 hover:text-base-content rounded-xl transition-colors"
                >
                  <Volume2 className="size-4" />
                </button>
              </div>

              <input
                type="text"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value)}
                maxLength={6}
                placeholder="CODE"
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-center font-mono font-bold text-sm tracking-[0.25em] uppercase focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                required
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary w-full h-11 rounded-xl text-sm font-semibold tracking-wide shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all duration-200"
              >
                {submitting ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  <span>{L('Sign In', 'साइन इन')}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
