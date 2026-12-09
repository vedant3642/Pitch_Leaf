'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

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
          router.replace('/login');
          return;
        }
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          localStorage.setItem('pitchleaf_user', JSON.stringify(data.user));
          setAuthChecking(false);
        } else {
          localStorage.removeItem('pitchleaf_user');
          router.replace('/login');
        }
      })
      .catch(() => {
        localStorage.removeItem('pitchleaf_user');
        router.replace('/login');
      });
  }, [router]);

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
    router.replace('/login');
  };

  const handleFrameLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    try {
      const iframe = e.currentTarget;
      if (iframe && iframe.contentWindow) {
        const doc = iframe.contentWindow.document;
        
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
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            Google Stitch UI
          </span>
          <span className="hidden sm:inline-block text-[11px] text-slate-400">
            Network: 192.168.29.94:3000
          </span>
        </div>

        {/* User profile & Light / Dark Switcher */}
        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-400">
                Hi, {user.name.split(' ')[0]}
              </span>
              <button
                onClick={handleLogout}
                className="text-[11px] text-slate-400 hover:text-red-400 transition"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border border-emerald-500/20 transition"
            >
              Sign In / Register
            </Link>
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

      {/* Main PitchLeaf Stitch UI */}
      <main className="flex-1 w-full h-[calc(100vh-48px)] overflow-hidden">
        <iframe
          id="pitchleaf-stitch-frame"
          src="/landing.html"
          onLoad={handleFrameLoad}
          className="w-full h-full border-none m-0 p-0 block"
          title="PitchLeaf Google Stitch UI"
        />
      </main>
    </div>
  );
}
