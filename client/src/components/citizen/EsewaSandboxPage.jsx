import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, Phone, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api.js';

export const ESEWA_SANDBOX_STORAGE_KEY = 'sqms_esewa_sandbox_session';

function EsewaWordmark() {
  return (
    <div className="inline-flex items-center gap-2 select-none">
      <svg viewBox="0 0 36 36" className="size-8 shrink-0" aria-hidden="true">
        <circle cx="18" cy="18" r="18" fill="#60bb46" />
        <path
          d="M11.2 19.2c.3 3.1 2.7 5.1 6.3 5.1 2.4 0 4.4-.9 5.6-2.4l-2.3-1.8c-.8.9-1.9 1.4-3.2 1.4-1.8 0-3.1-.9-3.4-2.5h9.6c.1-.5.2-1.1.2-1.7 0-4.1-2.8-6.9-6.8-6.9-4.1 0-7 2.9-7 7.1 0 .6 0 1.2.1 1.7zm6-6.1c1.7 0 3 .9 3.4 2.6h-6.8c.4-1.7 1.7-2.6 3.4-2.6z"
          fill="#ffffff"
        />
      </svg>
      <span className="text-2xl font-extrabold tracking-tight text-white leading-none">
        e<span className="text-[#60bb46]">Sewa</span>
      </span>
    </div>
  );
}

export default function EsewaSandboxPage() {
  const [session] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(ESEWA_SANDBOX_STORAGE_KEY) || 'null');
    } catch {
      return null;
    }
  });

  const [step, setStep] = useState('login'); // 'login' | 'otp'
  const [esewaId, setEsewaId] = useState('');
  const [credential, setCredential] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const cancelAndReturn = () => {
    sessionStorage.removeItem(ESEWA_SANDBOX_STORAGE_KEY);
    window.location.href = '/checklist?esewa_status=failed';
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!esewaId.trim() || !credential.trim()) {
      setError('Please enter your eSewa ID and Password/MPIN.');
      return;
    }
    setStep('otp');
  };

  const handleConfirmPay = async (e) => {
    e.preventDefault();
    if (!session?.esewa?.fields || busy) return;
    setBusy(true);
    setError('');
    try {
      const authRes = await api.post('/payments/sandbox/authorize', {
        fields: session.esewa.fields,
        esewaId: esewaId.trim(),
        credential: credential.trim(),
        otp: otp.trim()
      });

      sessionStorage.removeItem(ESEWA_SANDBOX_STORAGE_KEY);
      window.location.href = `/checklist?esewa_status=success&source=LOCAL_SANDBOX&data=${encodeURIComponent(
        authRes.data
      )}`;
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
      setBusy(false);
    }
  };

  if (!session || !session.esewa?.fields) {
    return (
      <div className="min-h-dvh bg-[#141a21] text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-[#1c252f] border border-slate-700/80 rounded-xl p-6 text-center space-y-4 shadow-xl">
          <div className="flex justify-center">
            <EsewaWordmark />
          </div>
          <h1 className="text-base font-bold text-white">Session Expired</h1>
          <p className="text-xs text-slate-400">
            No active payment request found. Return to the merchant portal to start a new payment.
          </p>
          <a
            href="/checklist"
            className="btn btn-sm h-10 w-full bg-[#60bb46] hover:bg-[#52a53b] border-0 text-white rounded-lg font-bold uppercase text-xs"
          >
            Back to Merchant
          </a>
        </div>
      </div>
    );
  }

  const { fields } = session.esewa;
  const totalFormatted = Number(fields.total_amount || 0).toFixed(2);
  const amountFormatted = Number(fields.amount || 0).toFixed(2);
  const serviceTitle = session.categoryTitle?.en || session.category || 'DAO Service Fee';

  return (
    <div className="min-h-dvh bg-[#141a21] text-slate-100 flex flex-col justify-between">
      {/* Main Centered eSewa ePay v2 Card */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-[820px] rounded-xl overflow-hidden shadow-2xl border border-slate-800 bg-[#1c252f] grid grid-cols-1 md:grid-cols-12">
          {/* Left Panel: eSewa Branding & Payment Summary */}
          <div className="md:col-span-5 bg-[#1a222b] p-6 sm:p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800">
            <div className="space-y-6">
              <EsewaWordmark />

              <div className="space-y-1">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">
                  Total Amount
                </div>
                <div className="text-3xl font-extrabold text-[#60bb46] tabular-nums">
                  NPR {totalFormatted}
                </div>
                <div className="text-xs text-slate-400 pt-1">
                  Merchant: <span className="text-slate-200 font-semibold">{fields.product_code}</span>
                </div>
              </div>

              {/* Official eSewa Itemized Summary */}
              <div className="pt-4 border-t border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Product</span>
                  <span className="text-slate-200 font-medium text-right">{serviceTitle}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Amount</span>
                  <span className="text-slate-200 tabular-nums">NPR {amountFormatted}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Tax Amount</span>
                  <span className="text-slate-200 tabular-nums">NPR 0.00</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Service Charge</span>
                  <span className="text-slate-200 tabular-nums">NPR 0.00</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Delivery Charge</span>
                  <span className="text-slate-200 tabular-nums">NPR 0.00</span>
                </div>
                <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2 font-bold text-sm">
                  <span className="text-white">Total Amount</span>
                  <span className="text-white tabular-nums">NPR {totalFormatted}</span>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-800 text-[11px] text-slate-500">
              Ref: <span className="font-mono text-slate-400">{fields.transaction_uuid}</span>
            </div>
          </div>

          {/* Right Panel: Sign In / OTP Confirmation */}
          <div className="md:col-span-7 bg-[#232e3b] p-6 sm:p-8 flex flex-col justify-center">
            {step === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div>
                  <h1 className="text-lg font-bold text-white">Sign in to your account</h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Enter your eSewa ID and Password/MPIN to continue.
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
                    {error}
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="esewaIdInput"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      eSewa ID
                    </label>
                    <div className="relative">
                      <Phone className="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="esewaIdInput"
                        type="text"
                        required
                        autoComplete="username"
                        value={esewaId}
                        onChange={(e) => setEsewaId(e.target.value)}
                        placeholder="eSewa ID (Mobile / Email)"
                        className="input h-11 w-full pl-10 bg-[#1a222b] border border-slate-700 text-white placeholder:text-slate-500 rounded-lg text-sm tabular-nums focus:border-[#60bb46] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="esewaPassInput"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Password / MPIN
                    </label>
                    <div className="relative">
                      <Lock className="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="esewaPassInput"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={credential}
                        onChange={(e) => setCredential(e.target.value)}
                        placeholder="Password / MPIN"
                        className="input h-11 w-full pl-10 pr-10 bg-[#1a222b] border border-slate-700 text-white placeholder:text-slate-500 rounded-lg text-sm focus:border-[#60bb46] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    className="btn h-11 w-full bg-[#60bb46] hover:bg-[#52a53b] border-0 text-white rounded-lg font-bold text-xs uppercase tracking-wider"
                  >
                    LOGIN
                  </button>
                  <button
                    type="button"
                    onClick={cancelAndReturn}
                    className="btn h-10 w-full bg-transparent hover:bg-slate-700/50 border border-slate-600 text-slate-300 rounded-lg font-semibold text-xs uppercase tracking-wider"
                  >
                    CANCEL PAYMENT
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPay} className="space-y-5">
                <div>
                  <h1 className="text-lg font-bold text-white">Confirm Payment</h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Logged in as <span className="text-white font-semibold">{esewaId}</span> · Available Balance:{' '}
                    <span className="text-[#60bb46] font-semibold tabular-nums">NPR 50,000.00</span>
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-200 text-xs">
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="esewaOtpInput"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Token / OTP
                  </label>
                  <input
                    id="esewaOtpInput"
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit Token"
                    className="input h-11 w-full bg-[#1a222b] border border-slate-700 text-white placeholder:text-slate-500 rounded-lg text-sm font-mono tracking-widest focus:border-[#60bb46] focus:outline-none"
                  />
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn h-11 w-full bg-[#60bb46] hover:bg-[#52a53b] border-0 text-white rounded-lg font-bold text-xs uppercase tracking-wider gap-2"
                  >
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                    <span>PAY VIA ESEWA (NPR {totalFormatted})</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setStep('login');
                        setError('');
                      }}
                      className="btn h-10 bg-transparent hover:bg-slate-700/50 border border-slate-600 text-slate-300 rounded-lg font-semibold text-xs uppercase"
                    >
                      BACK
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={cancelAndReturn}
                      className="btn h-10 bg-transparent hover:bg-slate-700/50 border border-slate-600 text-slate-300 rounded-lg font-semibold text-xs uppercase"
                    >
                      CANCEL
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Discreet Custom Credentials Helper Strip Below Card */}
        {session.sandboxHint && (
          <div className="mt-4 w-full max-w-[820px] px-4 py-2.5 rounded-lg bg-[#1c252f]/80 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="font-mono">
              Sandbox Login — ID: <strong className="text-slate-200">{session.sandboxHint.esewaId}</strong> · Password:{' '}
              <strong className="text-slate-200">{session.sandboxHint.password}</strong> · MPIN:{' '}
              <strong className="text-slate-200">{session.sandboxHint.mpin}</strong> · Token/OTP:{' '}
              <strong className="text-slate-200">{session.sandboxHint.otp}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setEsewaId(session.sandboxHint.esewaId);
                setCredential(session.sandboxHint.mpin);
                setOtp(session.sandboxHint.otp);
              }}
              className="text-[#60bb46] hover:underline font-semibold cursor-pointer"
            >
              Auto-fill
            </button>
          </div>
        )}
      </main>

      {/* Official Style Footer */}
      <footer className="py-4 text-center text-[11px] text-slate-500 border-t border-slate-800/70">
        © {new Date().getFullYear()} eSewa · ePay v2 Sandbox Environment
      </footer>
    </div>
  );
}
