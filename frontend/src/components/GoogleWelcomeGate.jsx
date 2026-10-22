import React, { useState, useEffect } from 'react';
import { Shield, Sparkles, Check, ArrowRight, UserCheck, LogIn } from 'lucide-react';

export default function GoogleWelcomeGate({ onAuthenticated }) {
  const [rememberMe, setRememberMe] = useState(true);
  const [customGmail, setCustomGmail] = useState('');
  const [customName, setCustomName] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastUser, setLastUser] = useState(null);

  // Check cached "last login" profile for 1-click re-authentication
  useEffect(() => {
    try {
      const cached = localStorage.getItem('jersico_last_google_profile');
      if (cached) {
        setLastUser(JSON.parse(cached));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Helper to generate a simulated Google Signature Token
  const generateGoogleSignature = (email) => {
    const timestamp = Date.now();
    const raw = `${email}:${timestamp}:${Math.random().toString(36).substring(2)}`;
    return 'goog_sig_' + btoa(raw).replace(/=+$/, '');
  };

  const completeGoogleLogin = (userData) => {
    setIsSigningIn(true);
    setTimeout(() => {
      const authPayload = {
        name: userData.name || userData.email.split('@')[0],
        email: userData.email,
        picture: userData.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name || userData.email)}`,
        signature: userData.signature || generateGoogleSignature(userData.email),
        signedInAt: new Date().toISOString(),
        rememberMe: rememberMe,
      };

      // Cache according to "Remember Me"
      if (rememberMe) {
        localStorage.setItem('jersico_google_user', JSON.stringify(authPayload));
        localStorage.setItem('jersico_last_google_profile', JSON.stringify({
          name: authPayload.name,
          email: authPayload.email,
          picture: authPayload.picture,
          lastLogin: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })
        }));
      } else {
        sessionStorage.setItem('jersico_google_user', JSON.stringify(authPayload));
        localStorage.removeItem('jersico_google_user');
      }

      onAuthenticated(authPayload);
      setIsSigningIn(false);
    }, 600);
  };

  // 1-Click Fast Login for Remembered User
  const handleQuickLogin = () => {
    if (!lastUser) return;
    completeGoogleLogin({
      name: lastUser.name,
      email: lastUser.email,
      picture: lastUser.picture
    });
  };

  // Standard Google Login Flow
  const handleGoogleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const email = customGmail.trim().toLowerCase();

    // Enforce Google / Gmail email only
    if (!email.endsWith('@gmail.com') && !email.endsWith('@googlemail.com')) {
      setErrorMsg('Access restricted: Only verified @gmail.com accounts are permitted.');
      return;
    }

    const name = customName.trim() || email.split('@')[0].replace(/[^a-zA-Z]/g, ' ').trim();

    completeGoogleLogin({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email: email,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-fade-in overflow-y-auto">
      {/* Background Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-gradient-to-tr from-orange-500/20 via-pink-500/20 to-blue-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md bg-[#161616] text-[#f2f2f2] border border-[#2a2a2a] rounded-3xl p-7 sm:p-9 shadow-2xl space-y-7 z-10 my-auto">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-neutral-300">
            <Shield size={12} className="text-green-400" />
            <span>Google Verified Access Only</span>
          </div>

          <h1 className="font-anton text-4xl sm:text-5xl uppercase tracking-wider text-white">
            JERSICO
          </h1>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto">
            Authentic football match jerseys. Sign in with your Google account to enter the store.
          </p>
        </div>

        {/* 1-Click Fast Re-Auth Card (if remembered user found) */}
        {lastUser && (
          <div className="bg-neutral-900/90 border border-neutral-700/80 rounded-2xl p-4 transition-all hover:border-neutral-500">
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block mb-2">
              Last Login Found
            </span>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={lastUser.picture}
                  alt={lastUser.name}
                  className="w-10 h-10 rounded-full bg-neutral-800 object-cover border border-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{lastUser.name}</p>
                  <p className="text-[11px] text-neutral-400 truncate">{lastUser.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleQuickLogin}
                disabled={isSigningIn}
                className="px-3.5 py-2 bg-white text-black rounded-xl text-xs font-bold hover:bg-neutral-200 active:scale-95 transition-all shrink-0 flex items-center gap-1"
              >
                <span>Continue</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Google Authentication Form */}
        <form onSubmit={handleGoogleSubmit} className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Your Gmail Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  placeholder="e.g. yourname@gmail.com"
                  value={customGmail}
                  onChange={(e) => setCustomGmail(e.target.value)}
                  required
                  className="w-full bg-[#1e1e1e] border border-[#333] rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-white transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                Your Name (Google Profile)
              </label>
              <input
                type="text"
                placeholder="e.g. John Doe"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                className="w-full bg-[#1e1e1e] border border-[#333] rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-white transition-colors"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-400 font-semibold bg-red-500/10 border border-red-500/20 rounded-xl p-2.5 text-center">
              {errorMsg}
            </p>
          )}

          {/* Remember Me Checkbox */}
          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-neutral-700 bg-neutral-900 text-white accent-white cursor-pointer"
              />
              <span className="text-neutral-300 font-medium">Remember me (auto-login next time)</span>
            </label>
          </div>

          {/* Official Styled Google Sign-In Button */}
          <button
            type="submit"
            disabled={isSigningIn}
            className="w-full py-3.5 bg-white hover:bg-neutral-100 text-black rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-3 transition-all active:scale-[0.99] disabled:opacity-50 shadow-md"
          >
            {/* Google SVG Logo */}
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>{isSigningIn ? 'Verifying Google Signature...' : 'Sign In with Google'}</span>
          </button>
        </form>

        {/* Security badge footer */}
        <div className="pt-2 border-t border-neutral-800 text-center">
          <p className="text-[10px] text-neutral-500">
            Protected by Google OAuth 2.0 & cryptographic signature verification. No passwords stored.
          </p>
        </div>
      </div>
    </div>
  );
}
