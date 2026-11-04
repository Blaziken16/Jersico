import React, { useState } from 'react';
import { Shield, CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { signInWithGooglePopup } from '../firebase';
import { syncGoogleUser } from '../api';

export default function GoogleWelcomeGate({
  isOpen = true,
  onClose,
  onAuthenticated,
  titleMessage = 'Sign in with your Google account to access authentic match-day kits, live order tracking, and Cash on Delivery.',
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [rememberMe, setRememberMe] = useState(false); // Default to false so mobile users aren't auto-logged in

  if (!isOpen) return null;

  // Trigger Authentic Firebase Google Account Chooser Popup
  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMsg('');

    try {
      // 1. Launch real Google popup via Firebase (user sees their OWN real accounts)
      const { user, idToken } = await signInWithGooglePopup();

      if (!user || !user.email) {
        throw new Error('No Google account was selected.');
      }

      // 2. Synchronize with backend database to retrieve scalable role & permissions
      let role = 'user';
      let displayName = user.displayName || user.email.split('@')[0];
      let photoURL = user.photoURL || '';

      try {
        const syncRes = await syncGoogleUser({
          idToken,
          email: user.email,
          name: displayName,
          photoURL,
        });
        if (syncRes?.role) {
          role = syncRes.role;
        }
        if (syncRes?.name) {
          displayName = syncRes.name;
        }
      } catch (syncErr) {
        console.warn('[Auth Sync] Backend sync notice:', syncErr);
        // Fallback: check designated admin email directly
        const normalized = user.email.trim().toLowerCase();
        if (
          normalized === 'riashbhupadhyay16123@gmail.com' ||
          normalized === 'rishabhupadhyay16123@gmail.com' ||
          normalized === 'deeptesh2006@gmail.com' ||
          normalized === 'admin@jersico.me'
        ) {
          role = 'admin';
        }
      }

      // 3. Assemble authenticated session payload (signature used strictly under the hood)
      const authPayload = {
        name: displayName,
        email: user.email,
        picture:
          photoURL ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`,
        role: role,
        token: idToken,
        signedInAt: new Date().toISOString(),
        rememberMe: rememberMe,
      };

      // 4. Save session according to Remember Me preference
      if (rememberMe) {
        localStorage.setItem('jersico_google_user', JSON.stringify(authPayload));
      } else {
        sessionStorage.setItem('jersico_google_user', JSON.stringify(authPayload));
      }

      // 5. Hand off to parent App state
      onAuthenticated(authPayload);
    } catch (err) {
      console.error('[Google Auth Error]', err);
      if (err.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in popup was closed. Please select your Google account to proceed.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        // Ignored: rapid consecutive popup requests
      } else if (err.code === 'auth/popup-blocked') {
        setErrorMsg('Browser popup was blocked. Please allow popups for this site to sign in.');
      } else if (err.code === 'auth/invalid-api-key' || err.message?.includes('api-key')) {
        setErrorMsg('Firebase configuration missing. Please check your VITE_FIREBASE_API_KEY setting.');
      } else if (err.code === 'auth/unauthorized-domain' || err.message?.includes('unauthorized-domain')) {
        if (window.location.hostname === '127.0.0.1') {
          setErrorMsg('Domain 127.0.0.1 is not authorized by Firebase. Please use http://localhost:5173 instead to sign in locally.');
        } else {
          setErrorMsg('Domain not authorized in Firebase. Please add this domain under Firebase Console > Authentication > Settings > Authorized domains.');
        }
      } else {
        setErrorMsg(err.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md text-white overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      {/* Background Decorative Ambient Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-amber-500/15 via-red-500/10 to-blue-500/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Welcome Portal Card */}
      <div
        className="relative w-full max-w-md bg-[#161616]/95 border border-[#2b2b2b] rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-2xl space-y-6 sm:space-y-8 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Optional Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-5 right-5 w-8 h-8 rounded-full border border-neutral-700 flex items-center justify-center hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        )}

        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold uppercase tracking-widest text-neutral-300">
            <Shield size={13} className="text-amber-400" />
            <span>Official Match Kits Portal</span>
          </div>

          <h1 className="font-anton text-4xl sm:text-6xl uppercase tracking-wider text-white">
            JERSICO
          </h1>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
            {titleMessage}
          </p>
        </div>

        {/* Feature Highlights */}
        <div className="bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-4 space-y-2.5 text-xs text-neutral-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="text-green-400 shrink-0" />
            <span>Official Firebase Google Authentication</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="text-green-400 shrink-0" />
            <span>Select your own Google account in secure popup</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="text-green-400 shrink-0" />
            <span>Zero passwords needed · 1-click verified entry</span>
          </div>
        </div>

        {/* Error Notice */}
        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 bg-red-500/10 border border-red-500/25 rounded-2xl text-xs text-red-300 animate-fadeIn">
            <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
        )}

        {/* Google Sign-In Action */}
        <div className="space-y-3">
          <button
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full py-3.5 px-5 bg-white hover:bg-neutral-100 disabled:opacity-75 disabled:cursor-not-allowed text-neutral-900 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-3 transition-all shadow-xl hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin text-neutral-600" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                {/* Google Multi-Color SVG Logo */}
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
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
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <label className="flex items-center justify-center gap-2 text-[11px] text-neutral-400 cursor-pointer pt-1 select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-neutral-700 bg-neutral-900 text-white accent-white cursor-pointer"
            />
            <span>Remember Google authorization on this browser</span>
          </label>
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-neutral-800 text-center">
          <p className="text-[10px] text-neutral-500">
            Protected by Google Identity & Firebase Authentication · Secure Handshake
          </p>
        </div>
      </div>
    </div>
  );
}
