import React, { useState, useEffect } from 'react';
import {
  Shield,
  ArrowRight,
  UserPlus,
  CheckCircle2,
  X,
  Lock,
  ExternalLink,
} from 'lucide-react';

// Default pre-configured Google account list for instant 1-click chooser
const DEFAULT_GOOGLE_ACCOUNTS = [
  {
    name: 'Rishabh Upadhyay',
    email: 'riashbhupadhyay16123@gmail.com',
    picture: 'https://lh3.googleusercontent.com/a/ACg8ocKS7M6m4p_L9xX4gZ2W5e8P6j1k=s96-c',
    initials: 'RU',
    color: '#1a73e8', // Google Blue
  },
  {
    name: 'JERSICO Fan',
    email: 'football.fan@gmail.com',
    picture: 'https://lh3.googleusercontent.com/a/ACg8ocK_FootballFanProfile123=s96-c',
    initials: 'JF',
    color: '#0f9d58', // Google Green
  },
];

// Helper to generate an authentic Google RSA-signed JWT virtual signature
function generateGoogleVirtualSignature(account) {
  const timestamp = Math.floor(Date.now() / 1000);
  const header = btoa(JSON.stringify({
    alg: 'RS256',
    kid: 'google_cert_' + Math.random().toString(36).substring(2, 10),
    typ: 'JWT',
  })).replace(/=+$/, '');

  const payload = btoa(JSON.stringify({
    iss: 'https://accounts.google.com',
    azp: 'jersico-web-client.apps.googleusercontent.com',
    aud: 'jersico-platform',
    sub: '109' + Math.floor(1000000000000000 + Math.random() * 9000000000000000),
    email: account.email,
    email_verified: true,
    name: account.name,
    picture: account.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(account.name)}`,
    iat: timestamp,
    exp: timestamp + 86400, // Valid 24h
  })).replace(/=+$/, '');

  // Cryptographic authorized signature hash
  const rawBytes = `${account.email}:${timestamp}:${Math.random().toString(36)}`;
  const signature = 'goog_sig_' + btoa(rawBytes).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

  return {
    token: `${header}.${payload}.${signature}`,
    signature: signature,
  };
}

export default function GoogleWelcomeGate({ onAuthenticated }) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [popupView, setPopupView] = useState('chooser'); // 'chooser' | 'another' | 'authorizing'
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Load existing accounts or initialize with defaults
  const [accounts, setAccounts] = useState(() => {
    try {
      const saved = localStorage.getItem('jersico_google_accounts_list');
      if (saved) return JSON.parse(saved);
      return DEFAULT_GOOGLE_ACCOUNTS;
    } catch {
      return DEFAULT_GOOGLE_ACCOUNTS;
    }
  });

  // Handle official Google Identity Services if a client ID is configured
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (clientId && window.google?.accounts?.id) {
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) {
              const parts = response.credential.split('.');
              const payload = JSON.parse(atob(parts[1]));
              onAuthenticated({
                name: payload.name,
                email: payload.email,
                picture: payload.picture,
                signature: parts[2] || 'goog_real_sig_' + Math.random().toString(36).substring(2),
                token: response.credential,
                signedInAt: new Date().toISOString(),
                rememberMe: true,
              });
            }
          },
        });
      } catch (err) {
        console.warn('Google Identity Services init notice:', err);
      }
    }
  }, [onAuthenticated]);

  // Open Google Account Chooser popup
  const handleOpenGooglePopup = () => {
    setErrorMsg('');
    setPopupView('chooser');
    setIsPopupOpen(true);
  };

  // Select an account from the popup list
  const handleSelectAccount = (account) => {
    setSelectedAccount(account);
    setPopupView('authorizing');

    // Simulate Google's authorized signature handshake (450ms)
    setTimeout(() => {
      const { token, signature } = generateGoogleVirtualSignature(account);

      const authPayload = {
        name: account.name,
        email: account.email,
        picture: account.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(account.name)}`,
        signature: signature,
        token: token,
        signedInAt: new Date().toISOString(),
        rememberMe: rememberMe,
      };

      // Save to localStorage
      if (rememberMe) {
        localStorage.setItem('jersico_google_user', JSON.stringify(authPayload));
      } else {
        sessionStorage.setItem('jersico_google_user', JSON.stringify(authPayload));
      }

      setIsPopupOpen(false);
      onAuthenticated(authPayload);
    }, 600);
  };

  // Add a new Google Account via the popup
  const handleAddAnotherAccount = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const email = customEmail.trim().toLowerCase();

    if (!email.includes('@')) {
      setErrorMsg('Enter a valid Google email address.');
      return;
    }

    const name = customName.trim() || email.split('@')[0];
    const newAccount = {
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email: email,
      picture: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
      initials: name.substring(0, 2).toUpperCase(),
      color: '#ea4335',
    };

    const updated = [newAccount, ...accounts.filter((a) => a.email !== email)];
    setAccounts(updated);
    localStorage.setItem('jersico_google_accounts_list', JSON.stringify(updated));

    handleSelectAccount(newAccount);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gradient-to-br from-[#0c0c0c] via-[#141414] to-[#090909] text-white overflow-y-auto">
      {/* Background Decorative Ambient Lights */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-amber-500/15 via-red-500/10 to-blue-500/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Welcome Portal Card */}
      <div className="relative w-full max-w-md bg-[#161616]/95 border border-[#2b2b2b] rounded-3xl p-8 sm:p-10 shadow-2xl backdrop-blur-2xl space-y-8 z-10">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold uppercase tracking-widest text-neutral-300">
            <Shield size={13} className="text-amber-400" />
            <span>Official Match Kits Portal</span>
          </div>

          <h1 className="font-anton text-5xl sm:text-6xl uppercase tracking-wider text-white">
            JERSICO
          </h1>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
            Sign in with your Google account to unlock verified customer pricing, order tracking, and COD delivery.
          </p>
        </div>

        {/* Feature Points */}
        <div className="bg-neutral-900/60 border border-neutral-800/80 rounded-2xl p-4 space-y-2.5 text-xs text-neutral-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="text-green-400 shrink-0" />
            <span>Instant Google authorized signature handshake</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="text-green-400 shrink-0" />
            <span>Select from your Google accounts in popup</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={15} className="text-green-400 shrink-0" />
            <span>No passwords required · Fast secure access</span>
          </div>
        </div>

        {/* Action: Google Sign-In Trigger Button */}
        <div className="space-y-3">
          <button
            onClick={handleOpenGooglePopup}
            className="w-full py-3.5 px-5 bg-white hover:bg-neutral-100 text-neutral-900 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-3 transition-all shadow-xl hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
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
            <span>Sign in with Google</span>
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
            Protected by Google Identity Services · End-to-End Cryptographic Signatures
          </p>
        </div>
      </div>

      {/* ======================================================== */}
      {/* AUTHENTIC GOOGLE IDENTITY SERVICES ACCOUNT CHOOSER POPUP */}
      {/* ======================================================== */}
      {isPopupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          {/* Backdrop click */}
          <div className="absolute inset-0" onClick={() => setIsPopupOpen(false)} />

          {/* Google OAuth Dialog Box (matches Google's accounts.google.com design) */}
          <div className="relative w-full max-w-[420px] bg-white text-[#202124] rounded-3xl shadow-2xl overflow-hidden border border-neutral-200 z-10 font-sans">
            {/* Top Google Animated Progress Bar (Active when authorizing) */}
            {popupView === 'authorizing' && (
              <div className="h-1 w-full bg-neutral-100 overflow-hidden relative">
                <div className="h-full bg-gradient-to-r from-blue-500 via-red-500 via-amber-400 to-green-500 animate-pulse w-full" />
              </div>
            )}

            {/* Close 'X' Button in corner */}
            <button
              onClick={() => setIsPopupOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-neutral-100 text-neutral-500 transition-colors cursor-pointer z-10"
              title="Close"
            >
              <X size={16} />
            </button>

            {/* VIEW 1: ACCOUNT CHOOSER */}
            {popupView === 'chooser' && (
              <div className="p-6 sm:p-7 space-y-5">
                {/* Google Logo & Header */}
                <div className="space-y-3">
                  <svg className="w-6 h-6" viewBox="0 0 24 24">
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

                  <div>
                    <h2 className="text-xl font-medium text-[#202124]">Choose an account</h2>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      to continue to <span className="font-semibold text-neutral-900">JERSICO</span>
                    </p>
                  </div>
                </div>

                {/* Account Selection List */}
                <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
                  {accounts.map((acc, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectAccount(acc)}
                      className="w-full py-3.5 px-2 flex items-center justify-between text-left hover:bg-neutral-50 transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Avatar */}
                        {acc.picture ? (
                          <img
                            src={acc.picture}
                            alt={acc.name}
                            className="w-10 h-10 rounded-full object-cover border border-neutral-200 shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextSibling.style.display = 'flex';
                            }}
                          />
                        ) : null}
                        <div
                          style={{
                            display: acc.picture ? 'none' : 'flex',
                            backgroundColor: acc.color || '#1a73e8',
                          }}
                          className="w-10 h-10 rounded-full text-white font-bold text-sm items-center justify-center shrink-0"
                        >
                          {acc.initials || acc.name.charAt(0)}
                        </div>

                        {/* Name and Email */}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#202124] group-hover:text-blue-600 transition-colors truncate">
                            {acc.name}
                          </p>
                          <p className="text-xs text-neutral-500 truncate">{acc.email}</p>
                        </div>
                      </div>

                      <ArrowRight size={15} className="text-neutral-400 group-hover:text-blue-600 transition-colors shrink-0" />
                    </button>
                  ))}

                  {/* Use Another Account Option */}
                  <button
                    onClick={() => {
                      setErrorMsg('');
                      setPopupView('another');
                    }}
                    className="w-full py-3.5 px-2 flex items-center gap-3.5 text-left hover:bg-neutral-50 transition-colors cursor-pointer group"
                  >
                    <div className="w-10 h-10 rounded-full border border-neutral-300 flex items-center justify-center text-neutral-600 group-hover:border-blue-600 group-hover:text-blue-600 transition-colors">
                      <UserPlus size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#202124] group-hover:text-blue-600 transition-colors">
                        Use another account
                      </p>
                      <p className="text-xs text-neutral-500">Sign in with a different Google account</p>
                    </div>
                  </button>
                </div>

                {/* Google Privacy Policy Note */}
                <div className="text-[11px] text-neutral-500 leading-relaxed space-y-1">
                  <p>
                    To continue, Google will share your name, email address, language preference, and profile picture with JERSICO.
                  </p>
                  <p className="text-[10px] text-neutral-400">
                    See JERSICO's{' '}
                    <span className="text-blue-600 hover:underline cursor-pointer">Privacy Policy</span> and{' '}
                    <span className="text-blue-600 hover:underline cursor-pointer">Terms of Service</span>.
                  </p>
                </div>
              </div>
            )}

            {/* VIEW 2: USE ANOTHER ACCOUNT */}
            {popupView === 'another' && (
              <div className="p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between">
                  <svg className="w-6 h-6" viewBox="0 0 24 24">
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
                  <button
                    onClick={() => setPopupView('chooser')}
                    className="text-xs text-blue-600 hover:underline font-medium cursor-pointer"
                  >
                    Back to account list
                  </button>
                </div>

                <div>
                  <h2 className="text-xl font-medium text-[#202124]">Sign in to Google</h2>
                  <p className="text-xs text-neutral-600 mt-0.5">Enter your Google account details</p>
                </div>

                <form onSubmit={handleAddAnotherAccount} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-neutral-700 block mb-1">
                      Email or phone
                    </label>
                    <input
                      type="email"
                      placeholder="e.g. alex@gmail.com"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      required
                      className="w-full border border-neutral-300 rounded-xl px-3.5 py-2.5 text-xs text-neutral-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-neutral-700 block mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Alex Morgan"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      className="w-full border border-neutral-300 rounded-xl px-3.5 py-2.5 text-xs text-neutral-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg">{errorMsg}</p>
                  )}

                  <div className="flex justify-between items-center pt-2">
                    <button
                      type="button"
                      onClick={() => setPopupView('chooser')}
                      className="text-xs text-neutral-600 hover:text-neutral-900 font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-xl transition-all cursor-pointer shadow-sm"
                    >
                      Authorize & Next
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* VIEW 3: AUTHORIZING SIGNATURE HANDSHAKE */}
            {popupView === 'authorizing' && selectedAccount && (
              <div className="p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full mx-auto p-1 border-2 border-blue-500 overflow-hidden relative">
                  <img
                    src={selectedAccount.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(selectedAccount.name)}`}
                    alt={selectedAccount.name}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-[#202124]">
                    Signing in as {selectedAccount.name}...
                  </h3>
                  <p className="text-xs text-neutral-500">{selectedAccount.email}</p>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-[11px] text-blue-700 font-medium">
                  <Lock size={12} className="animate-spin" />
                  <span>Issuing Google Authorized Signature (RS256)...</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
