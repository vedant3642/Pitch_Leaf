'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDown, Lock, LogOut, Mail, Sparkles, User, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('Final year B.Tech student');
  const [skills, setSkills] = useState('React, TypeScript, Node.js, Python');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    // Check saved theme or system preference
    const saved = localStorage.getItem('pitchleaf-theme');
    if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setTheme('dark');
    } else {
      setTheme('light');
    }

    // Verify JWT session via /api/auth/me
    fetch('/api/auth/me')
      .then(async (res) => {
        if (!res.ok) {
          localStorage.removeItem('pitchleaf_user');
          setAuthChecking(false);
          return;
        }
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          localStorage.setItem('pitchleaf_user', JSON.stringify(data.user));
          setAuthChecking(false);
        } else {
          localStorage.removeItem('pitchleaf_user');
          setAuthChecking(false);
        }
      })
      .catch(() => {
        localStorage.removeItem('pitchleaf_user');
        setAuthChecking(false);
      });
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('pitchleaf-theme', nextTheme);

    try {
      const iframe = document.getElementById('pitchleaf-stitch-frame') as HTMLIFrameElement;
      if (iframe && iframe.contentWindow) {
        const doc = iframe.contentWindow.document;
        if (nextTheme === 'dark') {
          doc.documentElement.classList.add('dark');
          const icon = doc.getElementById('theme-toggle-icon');
          if (icon) icon.textContent = 'light_mode';
        } else {
          doc.documentElement.classList.remove('dark');
          const icon = doc.getElementById('theme-toggle-icon');
          if (icon) icon.textContent = 'dark_mode';
        }
      }
    } catch (e) {
      console.log('Theme toggle error:', e);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('pitchleaf_user');
    setUser(null);
    window.frames[0]?.postMessage({ type: 'pitchleaf-auth', authenticated: false }, window.location.origin);
  };

  const openAuth = () => {
    setAuthError('');
    setAuthOpen(true);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const response = await fetch(isSignUp ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isSignUp ? { name, email, password, status, skills } : { email, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Authentication failed');
      setUser(data.user);
      localStorage.setItem('pitchleaf_user', JSON.stringify(data.user));
      setAuthOpen(false);
      window.frames[0]?.postMessage({ type: 'pitchleaf-auth', authenticated: true }, window.location.origin);
      if (isSignUp) router.push('/profile');
    } catch (error: unknown) {
      setAuthError(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFrameLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    try {
      const iframe = e.currentTarget;
      if (iframe && iframe.contentWindow) {
        const doc = iframe.contentWindow.document;
        iframe.contentWindow.postMessage({ type: 'pitchleaf-auth', authenticated: Boolean(user) }, window.location.origin);
        
        // Sync theme on load
        if (theme === 'dark') {
          doc.documentElement.classList.add('dark');
          const icon = doc.getElementById('theme-toggle-icon');
          if (icon) icon.textContent = 'light_mode';
        } else {
          doc.documentElement.classList.remove('dark');
          const icon = doc.getElementById('theme-toggle-icon');
          if (icon) icon.textContent = 'dark_mode';
        }

        // Intercept inner dark mode toggle click so state stays in sync
        const innerToggle = doc.getElementById('dark-mode-toggle');
        if (innerToggle) {
          innerToggle.addEventListener('click', () => {
            setTimeout(() => {
              const isDark = doc.documentElement.classList.contains('dark');
              setTheme(isDark ? 'dark' : 'light');
              localStorage.setItem('pitchleaf-theme', isDark ? 'dark' : 'light');
            }, 50);
          });
        }
      }
    } catch (err) {
      console.log('Frame sync load error:', err);
    }
  };

  if (authChecking) {
    return (
      <div className="w-screen h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-3">
        <img src="/logo.png" alt="PitchLeaf" className="w-10 h-10 object-contain animate-pulse" />
        <p className="text-xs font-medium text-slate-400">Checking session...</p>
      </div>
    );
  }

  return (
    <div className={`w-screen h-screen m-0 p-0 overflow-hidden flex flex-col ${theme === 'dark' ? 'bg-[#0b132b]' : 'bg-[#f8f9ff]'}`}>
      {/* Sticky Theme & User Controller Header */}
      <header className={`h-12 border-b flex items-center justify-between px-6 select-none shrink-0 z-50 transition-colors ${
        theme === 'dark' 
          ? 'bg-slate-900/95 border-slate-800 text-white' 
          : 'bg-white/95 border-slate-200 text-slate-800'
      }`}>
        <div className="flex items-center space-x-3">
          <img src="/logo.png" alt="PitchLeaf Logo" className="w-6 h-6 object-contain rounded" />
          <span className="font-bold text-sm tracking-tight">PitchLeaf</span>
        </div>

        {/* User profile & Light / Dark Switcher */}
        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-400">
                Hi, {user.name.split(' ')[0]}
              </span>
              <div className="relative">
                <button onClick={() => setProfileMenuOpen((open) => !open)} className="flex items-center gap-1 rounded-full p-0.5 text-slate-300 hover:bg-slate-800" aria-label="Open profile menu" aria-expanded={profileMenuOpen}>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-500 text-[10px] font-bold text-slate-950">{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {profileMenuOpen && <div className="absolute right-0 top-9 z-[60] w-40 rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-xl">
                  <button onClick={() => router.push('/profile')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-slate-800"><User className="h-4 w-4 text-emerald-400" />Profile</button>
                  <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-300 hover:bg-red-500/10"><LogOut className="h-4 w-4" />Sign out</button>
                </div>}
              </div>
            </div>
          ) : (
            <button
              onClick={openAuth}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border border-emerald-500/20 transition"
            >
              Sign In / Register
            </button>
          )}

          <button
            onClick={toggleTheme}
            className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border shadow-xs transition-all ${
              theme === 'dark'
                ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
            }`}
            title="Toggle Light / Dark Mode"
          >
            {theme === 'dark' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                <span>Switch to Light Mode</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
                <span>Switch to Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* The landing page remains visible to everyone; features are enabled only after sign-in. */}
      <main className="relative flex-1 w-full h-[calc(100vh-48px)] overflow-hidden">
        <iframe
          id="pitchleaf-stitch-frame"
          src="/landing.html"
          onLoad={handleFrameLoad}
          className="w-full h-full border-none m-0 p-0 block"
          title="PitchLeaf landing page"
        />
        {!user && (
          <button
            type="button"
            onClick={openAuth}
            className="absolute inset-0 cursor-pointer bg-transparent"
            aria-label="Sign in to access PitchLeaf features"
          />
        )}
      </main>

      {authOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="auth-title">
          <div className="relative w-full max-w-md max-h-full overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <button onClick={() => setAuthOpen(false)} className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Close sign in dialog"><X className="h-5 w-5" /></button>
            <div className="mb-5 flex items-center gap-3">
              <img src="/logo.png" alt="PitchLeaf" className="h-9 w-9 rounded-lg object-contain" />
              <div><h2 id="auth-title" className="text-lg font-bold text-white">{isSignUp ? 'Create your account' : 'Sign in to PitchLeaf'}</h2><p className="text-xs text-slate-400">Access the extension and outreach tools.</p></div>
            </div>
            {authError && <p className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{authError}</p>}
            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {isSignUp && <AuthInput label="Full name" value={name} onChange={setName} icon={<User className="h-4 w-4" />} placeholder="e.g. Priya Sharma" />}
              <AuthInput label="Email address" type="email" value={email} onChange={setEmail} icon={<Mail className="h-4 w-4" />} placeholder="you@example.com" />
              <AuthInput label="Password" type="password" value={password} onChange={setPassword} icon={<Lock className="h-4 w-4" />} placeholder="••••••••" />
              {isSignUp && <><AuthInput label="Education / current role" value={status} onChange={setStatus} /><AuthInput label="Key skills" value={skills} onChange={setSkills} /></>}
              <button disabled={authLoading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"><Sparkles className="h-4 w-4" />{authLoading ? 'Authenticating...' : isSignUp ? 'Create account' : 'Sign in'}</button>
            </form>
            <p className="mt-5 border-t border-slate-800 pt-4 text-center text-xs text-slate-400">{isSignUp ? 'Already have an account?' : 'New to PitchLeaf?'} <button onClick={() => { setIsSignUp(!isSignUp); setAuthError(''); }} className="font-semibold text-emerald-400 hover:text-emerald-300">{isSignUp ? 'Sign in' : 'Create an account'}</button></p>
          </div>
        </div>
      )}
    </div>
  );
}

function AuthInput({ label, type = 'text', value, onChange, icon, placeholder }: { label: string; type?: string; value: string; onChange: (value: string) => void; icon?: React.ReactNode; placeholder?: string }) {
  return <label className="block text-xs font-semibold text-slate-300">{label}<span className="relative mt-1.5 block">{icon && <span className="absolute left-3 top-2.5 text-slate-500">{icon}</span>}<input required type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none ${icon ? 'pl-9' : ''}`} /></span></label>;
}
