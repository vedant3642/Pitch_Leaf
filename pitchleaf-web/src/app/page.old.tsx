'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Mail, User, History, Send, Settings, Check, RefreshCw, Layers, ExternalLink, Globe } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'compose' | 'profile' | 'history'>('compose');
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    name: 'Priya Sharma',
    email: 'priya@example.com',
    status: 'Final year B.Tech CSE student',
    skills: 'React, Node.js, TypeScript, Python',
    background: 'Passionate about building fast user interfaces and AI integrations.',
  });
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form state
  const [recipientEmail, setRecipientEmail] = useState('');
  const [purpose, setPurpose] = useState('');
  const [tone, setTone] = useState<'professional' | 'enthusiastic' | 'concise'>('professional');
  const [roleContext, setRoleContext] = useState('');
  const [companyContext, setCompanyContext] = useState('');

  // Output draft
  const [generatedDraft, setGeneratedDraft] = useState<{ subject: string; body: string } | null>(null);
  const [draftsHistory, setDraftsHistory] = useState<any[]>([]);

  useEffect(() => {
    // Fetch initial profile
    fetch('/api/profile?email=priya@example.com')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.profile) {
          setProfile(data.profile);
        }
      })
      .catch(err => console.log(err));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (data.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail) return;
    setLoading(true);
    setGeneratedDraft(null);

    try {
      const res = await fetch('/api/email/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: profile.email,
          recipientEmail,
          purpose,
          tone,
          roleContext,
          companyContext,
        }),
      });
      const data = await res.json();
      if (data.success && data.draft) {
        setGeneratedDraft({ subject: data.draft.subject, body: data.draft.body });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/drafts');
      const data = await res.json();
      if (data.success) {
        setDraftsHistory(data.drafts);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab]);

  const handleOpenGmail = () => {
    if (!generatedDraft) return;
    const base = 'https://mail.google.com/mail/?view=cm&fs=1';
    const url = `${base}&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent(generatedDraft.subject)}&body=${encodeURIComponent(generatedDraft.body)}`;
    window.open(url, '_blank');
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-[#center] justify-between items-center">
          <div className="flex items-center space-x-3">
            <Link href="/showcase" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-emerald-500/30 flex items-center justify-center bg-slate-900 shadow-lg shadow-emerald-500/10">
                <img src="/logo.png" alt="PitchLeaf Logo" className="w-8 h-8 object-contain" />
              </div>
              <div>
                <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-teal-200 to-indigo-300 group-hover:from-emerald-300 transition">
                  PitchLeaf
                </span>
                <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Extension & Web App
                </span>
              </div>
            </Link>
          </div>

          {/* Nav Tabs */}
          <nav className="flex space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-800 items-center">
            <Link
              href="/showcase"
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 transition border border-emerald-500/30 mr-1"
              title="View Google Stitch Landing Page (Light & Dark UI)"
            >
              <Globe className="w-4 h-4" />
              <span>Stitch Showcase</span>
            </Link>
            <button
              onClick={() => setActiveTab('compose')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'compose'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Composer</span>
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'profile'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Persona Profile</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Draft History</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-6 py-10 flex-1 w-full">
        {activeTab === 'compose' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Input Panel */}
            <div className="lg:col-span-6 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-400" />
                  Email Details & Context
                </h2>
                <p className="text-xs text-slate-400 mb-6">
                  Provide recipient and context to generate tailored AI emails using your persona.
                </p>

                <form onSubmit={handleGenerate} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Recipient Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="hiring@company.com"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                        Role Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. React Developer Intern"
                        value={roleContext}
                        onChange={(e) => setRoleContext(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                        Company Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Swiggy"
                        value={companyContext}
                        onChange={(e) => setCompanyContext(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                      Email Purpose / Specific Note
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Applying for summer software engineering internship role..."
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                      Tone Selection
                    </label>
                    <div className="flex gap-2">
                      {(['professional', 'enthusiastic', 'concise'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTone(t)}
                          className={`flex-1 py-2 text-xs font-semibold capitalize rounded-xl border transition-all ${
                            tone === t
                              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-sm'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !recipientEmail}
                    className="w-full mt-6 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/25 flex items-center justify-center space-x-2 disabled:opacity-50 transition"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Crafting with Local AI...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>Generate Email Draft</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>

            {/* Preview Panel */}
            <div className="lg:col-span-6 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-violet-400" />
                  Live Preview & Output
                </h2>
                <p className="text-xs text-slate-400 mb-6">
                  Review and edit your generated email before launching directly into Gmail.
                </p>

                {generatedDraft ? (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        Subject Line
                      </label>
                      <input
                        type="text"
                        value={generatedDraft.subject}
                        onChange={(e) => setGeneratedDraft({ ...generatedDraft, subject: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-indigo-300 font-medium focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                        Email Body
                      </label>
                      <textarea
                        rows={10}
                        value={generatedDraft.body}
                        onChange={(e) => setGeneratedDraft({ ...generatedDraft, body: e.target.value })}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-200 leading-relaxed focus:outline-none focus:border-indigo-500 font-mono"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="h-64 border-2 border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center text-slate-500 p-6 text-center">
                    <Sparkles className="w-10 h-10 mb-3 text-slate-700 animate-pulse" />
                    <p className="text-sm font-medium">No draft generated yet</p>
                    <p className="text-xs text-slate-600 mt-1 max-w-xs">
                      Fill in the recipient and click "Generate Email Draft" to preview.
                    </p>
                  </div>
                )}
              </div>

              {generatedDraft && (
                <div className="pt-6 border-t border-slate-800/80 flex gap-3 mt-6">
                  <button
                    onClick={handleOpenGmail}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/20 transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>Open in Gmail</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto bg-slate-900/60 border border-slate-800 rounded-2xl p-8 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
              <User className="w-6 h-6 text-indigo-400" />
              Your PitchLeaf Persona Profile
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              This information is injected into AI prompts so emails naturally sound like your real profile.
            </p>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Current Status / Target Role
                </label>
                <input
                  type="text"
                  value={profile.status}
                  onChange={(e) => setProfile({ ...profile, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Top Skills
                </label>
                <input
                  type="text"
                  value={profile.skills}
                  onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Background Summary Bio
                </label>
                <textarea
                  rows={4}
                  value={profile.background}
                  onChange={(e) => setProfile({ ...profile, background: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between pt-4">
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 px-6 rounded-xl flex items-center space-x-2 shadow-lg shadow-indigo-600/20 transition"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Persona</span>
                </button>

                {saveSuccess && (
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <Check className="w-4 h-4" /> Saved to local database!
                  </span>
                )}
              </div>
            </form>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="max-w-4xl mx-auto bg-slate-900/60 border border-slate-800 rounded-2xl p-8 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
              <History className="w-6 h-6 text-indigo-400" />
              Generated Draft History
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Past emails stored in your PitchLeaf SQLite database.
            </p>

            {draftsHistory.length === 0 ? (
              <div className="py-12 text-center text-slate-500">No past drafts found.</div>
            ) : (
              <div className="space-y-4">
                {draftsHistory.map((d) => (
                  <div key={d.id} className="bg-slate-950 border border-slate-800/80 rounded-xl p-5 hover:border-slate-700 transition">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">To: {d.recipientEmail}</span>
                        <h3 className="text-base font-semibold text-slate-200 mt-0.5">{d.subject}</h3>
                      </div>
                      <span className="text-xs px-2 py-1 bg-slate-900 rounded border border-slate-800 text-slate-400 capitalize">{d.tone}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-3 font-mono bg-slate-900/50 p-3 rounded-lg border border-slate-900">{d.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
