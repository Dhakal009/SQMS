import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Eye, EyeOff, RefreshCw, Volume2, ShieldCheck, KeyRound } from 'lucide-react';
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
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(w * 0.3, 4, w * 0.7, 32, w, 16);
      ctx.stroke();

      const colors = isDark
        ? ['#60a5fa', '#f87171', '#34d399', '#fbbf24', '#c084fc']
        : ['#1e40af', '#b91c1c', '#15803d', '#b45309', '#6d28d9'];

      const step = (w - 24) / code.length;
      for (let i = 0; i < code.length; i++) {
        ctx.save();
        ctx.translate(12 + i * step, 25);
        ctx.rotate(((Math.random() * 16 - 8) * Math.PI) / 180);
        ctx.font = 'bold 19px monospace';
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
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-lg w-full max-w-xl p-6 sm:p-8">
        {/* Top Coat of Arms & Title */}
        <div className="flex items-center gap-4 pb-5 border-b border-base-300">
          <div className="size-14 rounded-2xl bg-base-200 border border-base-300 p-2 shrink-0 flex items-center justify-center">
            <img src={NEPAL_EMBLEM_URL} alt="Nepal Emblem" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-xs font-bold uppercase text-base-content/60">
              {t('Government of Nepal · Ministry of Home Affairs')}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-base-content leading-snug">
              {t('District Administration Office, Kathmandu')}
            </h2>
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" />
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
          <div role="alert" className="alert alert-error rounded-xl text-xs font-semibold py-3 px-4 mt-4">
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Left Column: Division, Username, Password */}
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Queue / Service Division', 'सेवा फाँट / लाइन')}
              </label>
              <SelectDropdown
                value={loginDept}
                onChange={(e) => setLoginDept(e.target.value)}
                options={[
                  {
                    value: 'citizenship',
                    label: L('Citizenship Service (नागरिकता सेवा)', 'नागरिकता सेवा')
                  },
                  {
                    value: 'nid',
                    label: L('National Identity Card (NID)', 'राष्ट्रिय परिचयपत्र (NID)')
                  }
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Officer Username', 'अधिकृत प्रयोगकर्ता नाम')}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {L('Password', 'पासवर्ड')}
              </label>
              <div className="join w-full">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input input-md join-item flex-1 bg-base-100 border-base-300 rounded-l-xl text-sm"
                  required
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPw((p) => !p)}
                  className="btn btn-md join-item bg-base-200 border-base-300 rounded-r-xl"
                >
                  {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Captcha Canvas, Input & Submit */}
          <div className="flex flex-col justify-between space-y-3.5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{L('Security Verification', 'सुरक्षा प्रमाणिकरण')}</span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  {L('Auto-entered', 'स्वचालित')}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div
                  onClick={refreshCaptcha}
                  title="Click to refresh Captcha"
                  className="flex-1 h-10 rounded-xl border border-base-300 bg-base-200 flex items-center justify-center overflow-hidden cursor-pointer"
                >
                  <canvas ref={canvasRef} id="captchaCanvas" width="130" height="36" />
                </div>
                <button
                  type="button"
                  onClick={refreshCaptcha}
                  aria-label="Refresh Captcha"
                  title="Refresh Captcha"
                  className="btn btn-sm btn-square bg-base-200 border-base-300 rounded-xl"
                >
                  <RefreshCw className="size-3.5" />
                </button>
                <button
                  type="button"
                  id="captchaSpeakBtn"
                  onClick={speakCaptcha}
                  aria-label="Speak Captcha"
                  title="Speak Captcha"
                  className="btn btn-sm btn-square bg-base-200 border-base-300 rounded-xl"
                >
                  <Volume2 className="size-3.5" />
                </button>
              </div>

              <input
                type="text"
                value={captchaInput}
                onChange={(e) => setCaptchaInput(e.target.value)}
                maxLength={6}
                placeholder="CODE"
                className="input input-md w-full bg-base-100 border-base-300 rounded-xl text-center font-mono font-bold uppercase"
                required
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-md w-full rounded-xl font-bold gap-2"
              >
                {submitting ? (
                  <span className="loading loading-spinner loading-xs" />
                ) : (
                  <>
                    <KeyRound className="size-4" />
                    <span>{L('Sign In to Workstation', 'कन्सोलमा साइन इन गर्नुहोस्')}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-base-200 border border-dashed border-base-300 text-xs">
                <span className="text-base-content/70">{L('Demo Access:', 'डेमो पहुँच:')}</span>
                <button
                  type="button"
                  onClick={() => {
                    setUsername('admin');
                    setPassword('admin');
                  }}
                  className="badge badge-sm bg-base-100 border-base-300 font-mono font-bold cursor-pointer py-2 px-2.5"
                >
                  admin / admin
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
